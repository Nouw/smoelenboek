import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import {
  VcpCreatedEvent,
  VcpDeletedEvent,
  VcpImageChangedEvent,
  VcpUpdatedEvent,
} from './vcp.events';
import { VcpEntity } from './vcp.entity';

type VcpEvent =
  | VcpCreatedEvent
  | VcpUpdatedEvent
  | VcpImageChangedEvent
  | VcpDeletedEvent;

@EventsHandler(
  VcpCreatedEvent,
  VcpUpdatedEvent,
  VcpImageChangedEvent,
  VcpDeletedEvent,
)
export class VcpProjector implements IEventHandler<VcpEvent> {
  constructor(private readonly dataSource: DataSource) {}

  async handle(event: VcpEvent): Promise<void> {
    const repository = this.dataSource.getRepository(VcpEntity);
    if (event instanceof VcpDeletedEvent) {
      await repository.delete({ id: event.payload.id });
    } else if (event instanceof VcpCreatedEvent) {
      // Replaying creation must preserve any picture already projected.
      await repository.upsert(event.payload, ['id']);
    } else {
      // Details and pictures are separate patches, so concurrent edits cannot
      // overwrite each other's fields or resurrect a deleted contact.
      await repository.update({ id: event.payload.id }, event.payload);
    }
  }
}
