import type { ImageUploadFile } from '../media/media.service';
import type { VcpDetails } from './vcp.schema';

export class ListVcpsQuery {}
export class CreateVcpCommand {
  constructor(
    public readonly details: VcpDetails,
    public readonly actorUserId: string,
  ) {}
}
export class UpdateVcpCommand {
  constructor(
    public readonly id: string,
    public readonly details: VcpDetails,
    public readonly actorUserId: string,
  ) {}
}
export class DeleteVcpCommand {
  constructor(
    public readonly id: string,
    public readonly actorUserId: string,
  ) {}
}
export class ChangeVcpImageCommand {
  constructor(
    public readonly id: string,
    public readonly file: ImageUploadFile | null,
    public readonly actorUserId: string,
  ) {}
}
