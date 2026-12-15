import { describe, expect, it, jest } from '@jest/globals';
import {
  ChangeVcpImageHandler,
  CreateVcpHandler,
  DeleteVcpHandler,
  ListVcpsHandler,
  UpdateVcpHandler,
} from './vcp.handlers';
import {
  ChangeVcpImageCommand,
  CreateVcpCommand,
  DeleteVcpCommand,
  UpdateVcpCommand,
} from './vcp.messages';
import { VcpProjector } from './vcp.projector';
import {
  VcpCreatedEvent,
  VcpDeletedEvent,
  VcpImageChangedEvent,
  VcpUpdatedEvent,
} from './vcp.events';
import { VcpEntity } from './vcp.entity';
import { rehydrate } from '../event-store/domain-event-registry';

const actor = '521ccf21-351e-41bd-a06b-8da3af4599d4';
const details = {
  name: 'Contact Person',
  phone: '0612345678',
  email: 'vcp@example.org',
};
type Event =
  | VcpCreatedEvent
  | VcpDeletedEvent
  | VcpUpdatedEvent
  | VcpImageChangedEvent;

function setup() {
  const rows = new Map<string, VcpEntity>();
  const orm = {
    upsert: async (payload: { id: string }) => {
      rows.set(payload.id, {
        createdAt: new Date(),
        updatedAt: new Date(),
        description: null,
        imageUrl: null,
        ...rows.get(payload.id),
        ...payload,
      } as VcpEntity);
    },
    update: async ({ id }: { id: string }, patch: Partial<VcpEntity>) => {
      const current = rows.get(id);
      if (current)
        rows.set(id, { ...current, ...patch, updatedAt: new Date() });
    },
    delete: async ({ id }: { id: string }) => {
      rows.delete(id);
    },
  };
  const projector = new VcpProjector({ getRepository: () => orm } as never);
  const repository = {
    findAll: async () => [...rows.values()],
    findById: async (id: string) => rows.get(id) ?? null,
  };
  const publish = jest.fn<(event: Event) => Promise<{ dispatched: boolean }>>(
    async (event) => {
      await projector.handle(event);
      return { dispatched: true };
    },
  );
  const publisher = { appendAndPublish: publish };
  const cleanup = jest.fn<(url: string) => Promise<void>>(
    async () => undefined,
  );
  const upload = jest.fn<
    (...args: unknown[]) => Promise<{ imageUrl: string; objectName: string }>
  >(async () => ({
    imageUrl: 'new-image',
    objectName: 'vcp-images/id/new.png',
  }));
  const media = { uploadImage: upload, deleteObjectByUrl: cleanup };
  return {
    rows,
    publish,
    cleanup,
    upload,
    projector,
    create: new CreateVcpHandler(repository as never, publisher as never),
    update: new UpdateVcpHandler(repository as never, publisher as never),
    list: new ListVcpsHandler(repository as never),
    remove: new DeleteVcpHandler(
      repository as never,
      publisher as never,
      media as never,
    ),
    image: new ChangeVcpImageHandler(
      repository as never,
      publisher as never,
      media as never,
    ),
  };
}

describe('VCP command and projection lifecycle', () => {
  it('keeps multiline descriptions across older updates and lets admins clear them', async () => {
    const app = setup();
    const description = 'Bel gerust.\nOok in het weekend.';
    const { id } = await app.create.execute(
      new CreateVcpCommand(
        { ...details, description: '  ' + description },
        actor,
      ),
    );
    const update = (patch: { description?: string | null }) =>
      app.update.execute(
        new UpdateVcpCommand(id, { ...details, ...patch }, actor),
      );

    expect((await update({})).description).toBe(description);
    await update({ description: 'Nieuwe tekst' });
    expect(await app.list.execute()).toMatchObject([
      { description: 'Nieuwe tekst' },
    ]);
    expect((await update({ description: '  ' })).description).toBeNull();
    expect((await update({ description: null })).description).toBeNull();
  });

  it('creates, lists, changes contact details and deletes through stored events', async () => {
    const app = setup();
    const contact = await app.create.execute(
      new CreateVcpCommand(details, actor),
    );
    expect(await app.list.execute()).toEqual([contact]);
    expect(contact.imageUrl).toBeNull();
    const updated = await app.update.execute(
      new UpdateVcpCommand(contact.id, { ...details, name: 'New Name' }, actor),
    );
    expect(updated.name).toBe('New Name');
    await app.remove.execute(new DeleteVcpCommand(contact.id, actor));
    expect(await app.list.execute()).toEqual([]);
    for (const [event] of app.publish.mock.calls)
      expect(event.metadata.actorUserId).toBe(actor);
  });

  it('persists a new picture before deleting the previous object, and supports removal', async () => {
    const app = setup();
    const { id } = await app.create.execute(
      new CreateVcpCommand(details, actor),
    );
    app.rows.get(id)!.imageUrl = 'old-image';
    const file = {
      originalname: 'new.png',
      mimetype: 'image/png',
      size: 1,
      buffer: Buffer.from('x'),
    };
    await expect(
      app.image.execute(new ChangeVcpImageCommand(id, file, actor)),
    ).resolves.toEqual({ imageUrl: 'new-image' });
    expect(app.upload).toHaveBeenCalledWith('vcp-images', id, file);
    expect(app.rows.get(id)?.imageUrl).toBe('new-image');
    expect(app.cleanup).toHaveBeenCalledWith('old-image');
    await app.image.execute(new ChangeVcpImageCommand(id, null, actor));
    expect(app.rows.get(id)?.imageUrl).toBeNull();
    expect(app.cleanup).toHaveBeenCalledWith('new-image');
  });

  it('keeps details and pictures independent and does not resurrect deleted contacts', async () => {
    const app = setup();
    const { id } = await app.create.execute(
      new CreateVcpCommand(details, actor),
    );
    const metadata = { source: 'manual' as const, actorUserId: actor };
    await app.projector.handle(
      new VcpImageChangedEvent({ id, imageUrl: 'image' }, metadata),
    );
    await app.projector.handle(
      new VcpUpdatedEvent({ id, ...details, name: 'Edited' }, metadata),
    );
    expect(app.rows.get(id)).toMatchObject({
      name: 'Edited',
      imageUrl: 'image',
    });
    await app.remove.execute(new DeleteVcpCommand(id, actor));
    expect(app.cleanup).toHaveBeenCalledWith('image');
    await app.projector.handle(
      new VcpImageChangedEvent({ id, imageUrl: 'late-image' }, metadata),
    );
    await app.projector.handle(
      new VcpUpdatedEvent({ id, ...details }, metadata),
    );
    expect(app.rows.has(id)).toBe(false);
  });

  it('rejects missing records before upload or publishing', async () => {
    const app = setup();
    await expect(
      app.update.execute(new UpdateVcpCommand(actor, details, actor)),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      app.remove.execute(new DeleteVcpCommand(actor, actor)),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      app.image.execute(new ChangeVcpImageCommand(actor, null, actor)),
    ).rejects.toMatchObject({ status: 404 });
    expect(app.publish).not.toHaveBeenCalled();
    expect(app.upload).not.toHaveBeenCalled();
  });

  it('preserves image objects if dispatch fails after the event may be committed', async () => {
    const app = setup();
    const { id } = await app.create.execute(
      new CreateVcpCommand(details, actor),
    );
    app.rows.get(id)!.imageUrl = 'old-image';
    app.publish.mockRejectedValueOnce(new Error('Projection unavailable'));
    const file = {
      originalname: 'new.png',
      mimetype: 'image/png',
      size: 1,
      buffer: Buffer.from('x'),
    };
    await expect(
      app.image.execute(new ChangeVcpImageCommand(id, file, actor)),
    ).rejects.toThrow('Projection unavailable');
    expect(app.cleanup).not.toHaveBeenCalled();
    app.publish.mockResolvedValueOnce({ dispatched: false });
    await expect(
      app.remove.execute(new DeleteVcpCommand(id, actor)),
    ).rejects.toThrow('pending');
    expect(app.cleanup).not.toHaveBeenCalled();
  });

  it('can rehydrate every VCP event for sweeper retries', () => {
    const metadata = { source: 'manual' as const, actorUserId: actor };
    for (const event of [
      new VcpCreatedEvent({ id: actor, ...details }, metadata),
      new VcpUpdatedEvent({ id: actor, ...details }, metadata),
      new VcpImageChangedEvent({ id: actor, imageUrl: null }, metadata),
      new VcpDeletedEvent({ id: actor }, metadata),
    ]) {
      const restored = rehydrate(event.toRecord() as never);
      expect(restored).toBeInstanceOf(event.constructor);
      expect(restored?.payload).toEqual(event.payload);
    }
  });
});
