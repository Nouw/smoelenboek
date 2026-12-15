import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { EventStoreModule } from '../event-store/event-store.module';
import { MediaModule } from '../media/media.module';
import { VcpEntity } from './vcp.entity';
import {
  ChangeVcpImageHandler,
  CreateVcpHandler,
  DeleteVcpHandler,
  ListVcpsHandler,
  UpdateVcpHandler,
} from './vcp.handlers';
import { VcpImageController } from './vcp-image.controller';
import { VcpProjector } from './vcp.projector';
import { VcpRepository } from './vcp.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([VcpEntity]),
    AuthModule,
    EventStoreModule,
    MediaModule,
  ],
  controllers: [VcpImageController],
  providers: [
    VcpRepository,
    VcpProjector,
    ListVcpsHandler,
    CreateVcpHandler,
    UpdateVcpHandler,
    DeleteVcpHandler,
    ChangeVcpImageHandler,
  ],
})
export class VcpModule {}
