import { DomainEventBase } from '../event-store/domain-event';
import type { VcpDetails } from './vcp.schema';

type Metadata = { source: 'manual'; actorUserId: string };

export const VCP_CREATED_EVENT = 'vcp.created';
export const VCP_UPDATED_EVENT = 'vcp.updated';
export const VCP_IMAGE_CHANGED_EVENT = 'vcp.image_changed';
export const VCP_DELETED_EVENT = 'vcp.deleted';

export class VcpCreatedEvent extends DomainEventBase<
  VcpDetails & { id: string },
  Metadata
> {
  readonly aggregateType = 'vcp';
  readonly eventType = VCP_CREATED_EVENT;
  readonly eventVersion = 1;
  get aggregateId() {
    return this.payload.id;
  }
}

export class VcpUpdatedEvent extends DomainEventBase<
  VcpDetails & { id: string },
  Metadata
> {
  readonly aggregateType = 'vcp';
  readonly eventType = VCP_UPDATED_EVENT;
  readonly eventVersion = 1;
  get aggregateId() {
    return this.payload.id;
  }
}

export class VcpImageChangedEvent extends DomainEventBase<
  { id: string; imageUrl: string | null },
  Metadata
> {
  readonly aggregateType = 'vcp';
  readonly eventType = VCP_IMAGE_CHANGED_EVENT;
  readonly eventVersion = 1;
  get aggregateId() {
    return this.payload.id;
  }
}

export class VcpDeletedEvent extends DomainEventBase<{ id: string }, Metadata> {
  readonly aggregateType = 'vcp';
  readonly eventType = VCP_DELETED_EVENT;
  readonly eventVersion = 1;
  get aggregateId() {
    return this.payload.id;
  }
}
