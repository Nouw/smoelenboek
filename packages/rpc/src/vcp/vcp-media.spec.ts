import { describe, expect, it, jest } from '@jest/globals';
import { MediaService } from '../media/media.service';

describe('VCP private image storage validation', () => {
  it('rejects unsupported, oversized, empty and spoofed files before storage', async () => {
    const service = new MediaService();
    const detect = jest.spyOn(
      service as unknown as {
        detectFileType(
          buffer: Buffer,
        ): Promise<{ mime: string; ext: string } | undefined>;
      },
      'detectFileType',
    );
    const file = {
      originalname: 'picture.png',
      mimetype: 'image/png',
      size: 1,
      buffer: Buffer.from('x'),
    };
    await expect(
      service.uploadImage('vcp-images', 'id', {
        ...file,
        mimetype: 'text/html',
      }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      service.uploadImage('vcp-images', 'id', {
        ...file,
        size: 6 * 1024 * 1024,
      }),
    ).rejects.toMatchObject({ status: 400 });
    detect.mockResolvedValue(undefined);
    await expect(
      service.uploadImage('vcp-images', 'id', file),
    ).rejects.toMatchObject({ status: 400 });
    detect.mockResolvedValue({ mime: 'image/jpeg', ext: 'jpg' });
    await expect(
      service.uploadImage('vcp-images', 'id', file),
    ).rejects.toMatchObject({ status: 400 });
    detect.mockResolvedValue({ mime: 'image/png', ext: 'png' });
    await expect(
      service.uploadImage('vcp-images', 'id', {
        ...file,
        size: 0,
        buffer: Buffer.alloc(0),
      }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('accepts the private prefix and rejects traversal', () => {
    const service = new MediaService();
    expect(() =>
      service.assertAllowedObjectName('vcp-images/id/picture.png'),
    ).not.toThrow();
    expect(() =>
      service.assertAllowedObjectName('vcp-images/../secret'),
    ).toThrow();
  });
});
