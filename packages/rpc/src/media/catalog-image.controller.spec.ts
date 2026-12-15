import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { ConflictException, type NestInterceptor } from '@nestjs/common';
import { INTERCEPTORS_METADATA } from '@nestjs/common/constants';
import type { Request as ExpressRequest } from 'express';
import { Readable } from 'node:stream';
import sharp from 'sharp';
import { CatalogImageController } from './catalog-image.controller';
import type { ImageUploadFile } from './media.service';

describe('catalog image multipart saves', () => {
  let png: Buffer;
  const id = '521ccf21-351e-41bd-a06b-8da3af4599d4';
  const create = jest.fn<() => Promise<unknown>>();
  const execute =
    jest.fn<(command: { id: string; imageUrl: string }) => Promise<unknown>>();
  const uploadImage =
    jest.fn<
      (scope: string, owner: string, file: ImageUploadFile) => Promise<unknown>
    >();
  const deleteObjectByName = jest.fn<(key: string) => Promise<void>>();
  const imageUrl = 'https://rpc.example/media/objects/team/example.webp';
  const controller = new CatalogImageController(
    { create } as never,
    { uploadImage, deleteObjectByName } as never,
    { execute } as never,
  );

  beforeAll(async () => {
    png = await sharp({
      create: { width: 10, height: 6, channels: 3, background: 'blue' },
    })
      .png()
      .toBuffer();
  });
  beforeEach(() => {
    jest.clearAllMocks();
    create.mockResolvedValue({ role: 'admin', userId: 'actor' });
    execute.mockImplementation(async (command) => ({
      id: command.id,
      imageUrl: command.imageUrl,
    }));
    uploadImage.mockResolvedValue({ imageUrl, objectName: 'team/test.webp' });
    deleteObjectByName.mockResolvedValue(undefined);
  });

  // Exercise the route's actual Multer limits without binding a TCP socket.
  async function save(
    fields: Record<string, string> = {},
    bytes: Buffer | null = png,
    filename = 'photo.png',
  ) {
    const form = new FormData();
    for (const [key, value] of Object.entries({
      kind: 'committee',
      name: ' Example ',
      ...fields,
    }))
      form.set(key, value);
    if (bytes)
      form.set(
        'file',
        new Blob([new Uint8Array(bytes)], {
          type: filename.endsWith('.jpg') ? 'image/jpeg' : 'image/png',
        }),
        filename,
      );
    const body = new Response(form);
    const data = Buffer.from(await body.arrayBuffer());
    const req = Object.assign(Readable.from([data]), {
      headers: {
        'content-type': body.headers.get('content-type'),
        'content-length': String(data.length),
      },
    }) as unknown as ExpressRequest & { file: ImageUploadFile };
    const [Interceptor] = Reflect.getMetadata(
      INTERCEPTORS_METADATA,
      controller.save,
    ) as [new () => NestInterceptor];
    await new Interceptor().intercept(
      {
        switchToHttp: () => ({
          getRequest: () => req,
          getResponse: () => ({}),
        }),
      } as never,
      { handle: jest.fn() } as never,
    );
    return controller.save(req, req.body, req.file);
  }

  it.each(['team', 'committee'])(
    'creates and edits one %s with the right owner and actor',
    async (kind) => {
      for (const editing of [false, true]) {
        const response = await save({
          kind,
          ...(kind === 'team' ? { category: 'women' } : {}),
          ...(editing ? { id } : {}),
        });
        const [scope, owner, file] = uploadImage.mock.calls.at(-1)!;
        expect(scope).toBe(kind);
        expect(owner).toBe(editing ? id : response.id);
        expect(owner).toMatch(/^[a-f0-9-]{36}$/);
        expect((await sharp(file.buffer).metadata()).format).toBe('webp');
        const command = execute.mock.calls.at(-1)![0];
        expect(command.constructor.name).toBe(
          (editing ? 'Update' : 'Create') +
            (kind === 'team' ? 'Team' : 'Committee') +
            'Command',
        );
        expect(command).toMatchObject({
          name: 'Example',
          id: owner,
          actorUserId: 'actor',
          imageUrl,
        });
        if (kind === 'team')
          expect(command).toMatchObject({ category: 'women' });
      }
    },
  );

  it('rejects anonymous and ordinary members before storage', async () => {
    create
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ role: 'member', userId: 'member' });
    await expect(save()).rejects.toMatchObject({ status: 401 });
    await expect(save()).rejects.toMatchObject({ status: 403 });
    expect(uploadImage).not.toHaveBeenCalled();
    expect(execute).not.toHaveBeenCalled();
  });

  it('rejects missing, spoofed, oversized and misdirected uploads', async () => {
    await expect(save({}, null)).rejects.toMatchObject({ status: 400 });
    await expect(save({}, Buffer.from('bad'))).rejects.toMatchObject({
      status: 400,
    });
    await expect(save({}, png, 'photo.jpg')).rejects.toMatchObject({
      status: 400,
    });
    await expect(
      save({}, Buffer.alloc(5 * 1024 * 1024 + 1)),
    ).rejects.toMatchObject({ status: 413 });
    await expect(save({ kind: 'team' })).rejects.toMatchObject({ status: 400 });
    await expect(save({ id: 'bad' })).rejects.toMatchObject({ status: 400 });
    expect(uploadImage).not.toHaveBeenCalled();
    expect(execute).not.toHaveBeenCalled();
  });

  it('does not dispatch on storage failure or discard a possibly committed image', async () => {
    uploadImage.mockRejectedValueOnce(new Error('offline'));
    await expect(save()).rejects.toThrow('offline');
    expect(execute).not.toHaveBeenCalled();
    execute.mockRejectedValueOnce(new Error('projection failed'));
    await expect(save()).rejects.toThrow('projection failed');
    expect(deleteObjectByName).not.toHaveBeenCalled();
  });

  it('cleans up only the fresh upload on a duplicate name', async () => {
    execute.mockRejectedValueOnce(new ConflictException());
    await expect(save()).rejects.toMatchObject({ status: 409 });
    expect(deleteObjectByName).toHaveBeenCalledWith('team/test.webp');
  });
});
