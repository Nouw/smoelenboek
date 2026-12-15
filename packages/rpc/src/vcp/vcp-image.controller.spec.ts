import { describe, expect, it, jest } from '@jest/globals';
import { VcpImageController } from './vcp-image.controller';
import type { Request } from 'express';
import type { ImageUploadFile } from '../media/media.service';

const id = '521ccf21-351e-41bd-a06b-8da3af4599d4';
const file = {
  originalname: 'picture.png',
  mimetype: 'image/png',
  size: 1,
  buffer: Buffer.from('x'),
};
const request = {} as Request;
function setup(userId: string | null, role: string | null) {
  const execute = jest.fn<(input: unknown) => Promise<unknown>>(async () => ({
    imageUrl: 'image',
  }));
  return {
    execute,
    controller: new VcpImageController(
      { create: async () => ({ userId, role }) } as never,
      { execute } as never,
    ),
  };
}

describe('VCP image authorization', () => {
  it.each([
    [null, null, 401],
    [id, 'user', 403],
    [id, 'coach', 403],
  ])('blocks image changes for %s/%s', async (userId, role, status) => {
    const { controller, execute } = setup(
      userId as string | null,
      role as string | null,
    );
    await expect(controller.upload(request, id, file)).rejects.toMatchObject({
      status,
    });
    await expect(controller.remove(request, id)).rejects.toMatchObject({
      status,
    });
    expect(execute).not.toHaveBeenCalled();
  });

  it('dispatches admin upload and removal with the session actor', async () => {
    const { controller, execute } = setup(id, 'admin');
    await controller.upload(request, id, file);
    await controller.remove(request, id);
    expect(execute.mock.calls[0]?.[0]).toMatchObject({
      id,
      file,
      actorUserId: id,
    });
    expect(execute.mock.calls[1]?.[0]).toMatchObject({
      id,
      file: null,
      actorUserId: id,
    });
  });

  it('rejects a missing file instead of removing an existing picture', async () => {
    const { controller, execute } = setup(id, 'admin');
    await expect(
      controller.upload(request, id, undefined as unknown as ImageUploadFile),
    ).rejects.toMatchObject({ status: 400 });
    expect(execute).not.toHaveBeenCalled();
  });
});
