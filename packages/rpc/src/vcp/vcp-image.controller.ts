import {
  BadRequestException,
  Controller,
  Delete,
  ForbiddenException,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UnauthorizedException,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';
import { AuthContextFactory } from '../auth/auth-context.factory';
import type { ImageUploadFile } from '../media/media.service';
import { ChangeVcpImageCommand } from './vcp.messages';

@Controller('media/vcp')
export class VcpImageController {
  constructor(
    private readonly authContextFactory: AuthContextFactory,
    private readonly commandBus: CommandBus,
  ) {}

  @Post(':id/image')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    }),
  )
  async upload(
    @Req() request: Request,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: ImageUploadFile,
  ) {
    const actorUserId = await this.requireAdmin(request);
    if (!file) throw new BadRequestException('Image file is required.');
    return this.commandBus.execute(
      new ChangeVcpImageCommand(id, file, actorUserId),
    );
  }

  @Delete(':id/image')
  async remove(
    @Req() request: Request,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const actorUserId = await this.requireAdmin(request);
    return this.commandBus.execute(
      new ChangeVcpImageCommand(id, null, actorUserId),
    );
  }

  private async requireAdmin(request: Request) {
    const context = await this.authContextFactory.create(request);
    if (!context.userId)
      throw new UnauthorizedException('Authentication is required.');
    if (context.role !== 'admin')
      throw new ForbiddenException('Administrator access is required.');
    return context.userId;
  }
}
