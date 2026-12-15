import { Logger, NotFoundException } from '@nestjs/common';
import {
  CommandHandler,
  ICommandHandler,
  IQueryHandler,
  QueryHandler,
} from '@nestjs/cqrs';
import { randomUUID } from 'node:crypto';
import { EventStorePublisher } from '../event-store/event-store.publisher';
import { MediaService } from '../media/media.service';
import {
  VcpCreatedEvent,
  VcpDeletedEvent,
  VcpImageChangedEvent,
  VcpUpdatedEvent,
} from './vcp.events';
import {
  ChangeVcpImageCommand,
  CreateVcpCommand,
  DeleteVcpCommand,
  ListVcpsQuery,
  UpdateVcpCommand,
} from './vcp.messages';
import { toVcpOutput, VcpRepository } from './vcp.repository';
import { vcpDetailsSchema } from './vcp.schema';

async function requireVcp(repository: VcpRepository, id: string) {
  const entity = await repository.findById(id);
  if (!entity) throw new NotFoundException('VCP not found.');
  return entity;
}

@QueryHandler(ListVcpsQuery)
export class ListVcpsHandler implements IQueryHandler<ListVcpsQuery> {
  constructor(private readonly repository: VcpRepository) {}
  async execute() {
    return (await this.repository.findAll()).map(toVcpOutput);
  }
}

@CommandHandler(CreateVcpCommand)
export class CreateVcpHandler implements ICommandHandler<CreateVcpCommand> {
  constructor(
    private readonly repository: VcpRepository,
    private readonly publisher: EventStorePublisher,
  ) {}
  async execute(command: CreateVcpCommand) {
    const id = randomUUID();
    await this.publisher.appendAndPublish(
      new VcpCreatedEvent(
        { id, ...vcpDetailsSchema.parse(command.details) },
        { source: 'manual', actorUserId: command.actorUserId },
      ),
    );
    return toVcpOutput(await requireVcp(this.repository, id));
  }
}

@CommandHandler(UpdateVcpCommand)
export class UpdateVcpHandler implements ICommandHandler<UpdateVcpCommand> {
  constructor(
    private readonly repository: VcpRepository,
    private readonly publisher: EventStorePublisher,
  ) {}
  async execute(command: UpdateVcpCommand) {
    await requireVcp(this.repository, command.id);
    await this.publisher.appendAndPublish(
      new VcpUpdatedEvent(
        { id: command.id, ...vcpDetailsSchema.parse(command.details) },
        { source: 'manual', actorUserId: command.actorUserId },
      ),
    );
    return toVcpOutput(await requireVcp(this.repository, command.id));
  }
}

@CommandHandler(DeleteVcpCommand)
export class DeleteVcpHandler implements ICommandHandler<DeleteVcpCommand> {
  private readonly logger = new Logger(DeleteVcpHandler.name);
  constructor(
    private readonly repository: VcpRepository,
    private readonly publisher: EventStorePublisher,
    private readonly media: MediaService,
  ) {}
  async execute(command: DeleteVcpCommand) {
    const existing = await requireVcp(this.repository, command.id);
    const result = await this.publisher.appendAndPublish(
      new VcpDeletedEvent(
        { id: command.id },
        { source: 'manual', actorUserId: command.actorUserId },
      ),
    );
    if (!result.dispatched) throw new Error('VCP deletion is pending.');
    await cleanupImage(this.media, existing.imageUrl, this.logger);
    return { id: command.id };
  }
}

@CommandHandler(ChangeVcpImageCommand)
export class ChangeVcpImageHandler
  implements ICommandHandler<ChangeVcpImageCommand>
{
  private readonly logger = new Logger(ChangeVcpImageHandler.name);
  constructor(
    private readonly repository: VcpRepository,
    private readonly publisher: EventStorePublisher,
    private readonly media: MediaService,
  ) {}
  async execute(command: ChangeVcpImageCommand) {
    const existing = await requireVcp(this.repository, command.id);
    const uploaded = command.file
      ? await this.media.uploadImage('vcp-images', command.id, command.file)
      : null;
    const imageUrl = uploaded?.imageUrl ?? null;
    // appendAndPublish can throw after committing the event. Keep the uploaded
    // object in that case: the event sweeper may still need it when retrying.
    await this.publisher.appendAndPublish(
      new VcpImageChangedEvent(
        { id: command.id, imageUrl },
        { source: 'manual', actorUserId: command.actorUserId },
      ),
    );
    const projected = await requireVcp(this.repository, command.id);
    if (projected.imageUrl !== imageUrl)
      throw new Error('VCP image projection is pending.');
    await cleanupImage(this.media, existing.imageUrl, this.logger);
    return { imageUrl };
  }
}

async function cleanupImage(
  media: MediaService,
  imageUrl: string | null,
  logger: Logger,
) {
  if (!imageUrl) return;
  try {
    await media.deleteObjectByUrl(imageUrl);
  } catch {
    logger.warn({ event: 'vcp_image_cleanup_failed', imageUrl });
  }
}
