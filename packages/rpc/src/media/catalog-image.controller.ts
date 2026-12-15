import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Logger,
  NotFoundException,
  Post,
  Req,
  UnauthorizedException,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { z } from 'zod';

import { AuthContextFactory } from '../auth/auth-context.factory';
import {
  CreateCommitteeCommand,
  UpdateCommitteeCommand,
} from '../committees/commands/committee.commands';
import {
  CreateTeamCommand,
  UpdateTeamCommand,
} from '../teams/commands/team.commands';
import { MediaService, type ImageUploadFile } from './media.service';

const fields = z.object({
  name: z.string().trim().min(1).max(100),
  id: z.uuid().optional(),
});
const catalogInput = z.discriminatedUnion('kind', [
  fields.extend({
    kind: z.literal('team'),
    category: z.enum(['men', 'women']),
  }),
  fields.extend({ kind: z.literal('committee') }),
]);

async function prepareBanner(file: ImageUploadFile): Promise<ImageUploadFile> {
  if (
    !file?.buffer.length ||
    !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(
      file.mimetype,
    )
  ) {
    throw new BadRequestException('Select a JPEG, PNG, WebP or GIF image.');
  }
  try {
    const image = sharp(file.buffer, { limitInputPixels: 50_000_000 });
    const metadata = await image.metadata();
    if ('image/' + metadata.format !== file.mimetype)
      throw new Error('Image type mismatch');
    const buffer = await image
      .rotate()
      .resize({
        width: 2400,
        height: 1600,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 88 })
      .toBuffer();
    return {
      buffer,
      size: buffer.length,
      originalname: 'banner.webp',
      mimetype: 'image/webp',
    };
  } catch {
    throw new BadRequestException(
      'Invalid image. Select a supported image up to 50 megapixels.',
    );
  }
}

@Controller('media/catalog-image')
export class CatalogImageController {
  private readonly logger = new Logger(CatalogImageController.name);

  constructor(
    private readonly auth: AuthContextFactory,
    private readonly media: MediaService,
    private readonly commands: CommandBus,
  ) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
        fields: 4,
        fieldSize: 1024,
      },
    }),
  )
  async save(
    @Req() request: Request,
    @Body() body: unknown,
    @UploadedFile() file: ImageUploadFile,
  ) {
    const { userId, role } = await this.auth.create(request);
    if (!userId) throw new UnauthorizedException();
    if (role !== 'admin') throw new ForbiddenException();
    const parsed = catalogInput.safeParse(body);
    if (!parsed.success)
      throw new BadRequestException('Invalid team or committee details.');
    const input = parsed.data;
    const { id, name, kind } = input;
    const ownerId = id ?? randomUUID();
    const { imageUrl, objectName } = await this.media.uploadImage(
      kind,
      ownerId,
      await prepareBanner(file),
    );

    try {
      if (input.kind === 'team') {
        return await this.commands.execute(
          id
            ? new UpdateTeamCommand(id, name, input.category, userId, imageUrl)
            : new CreateTeamCommand(
                name,
                input.category,
                userId,
                imageUrl,
                ownerId,
              ),
        );
      }
      return await this.commands.execute(
        id
          ? new UpdateCommitteeCommand(id, name, userId, imageUrl)
          : new CreateCommitteeCommand(name, userId, imageUrl, ownerId),
      );
    } catch (error) {
      // A projection error can follow a committed event. Only roll back known pre-append rejections.
      if (
        error instanceof ConflictException ||
        error instanceof NotFoundException
      ) {
        await this.media
          .deleteObjectByName(objectName)
          .catch(() =>
            this.logger.error({
              event: 'catalog_image_cleanup_failed',
              objectName,
            }),
          );
      } else {
        this.logger.warn({
          event: 'catalog_image_save_unconfirmed',
          objectName,
        });
      }
      throw error;
    }
  }
}
