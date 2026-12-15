import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VcpEntity } from './vcp.entity';

@Injectable()
export class VcpRepository {
  constructor(
    @InjectRepository(VcpEntity)
    private readonly repository: Repository<VcpEntity>,
  ) {}

  findAll(): Promise<VcpEntity[]> {
    return this.repository.find({ order: { name: 'ASC', id: 'ASC' } });
  }

  findById(id: string): Promise<VcpEntity | null> {
    return this.repository.findOneBy({ id });
  }
}

export function toVcpOutput(entity: VcpEntity) {
  return {
    id: entity.id,
    name: entity.name,
    phone: entity.phone,
    email: entity.email,
    description: entity.description,
    imageUrl: entity.imageUrl,
    createdAt: entity.createdAt.toISOString(),
    updatedAt: entity.updatedAt.toISOString(),
  };
}
