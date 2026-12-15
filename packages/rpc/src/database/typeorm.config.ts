import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import type { DataSourceOptions } from 'typeorm';

import { CommitteeMembershipEntity } from '../committees/entities/committee-membership.entity';
import { CommitteeEntity } from '../committees/entities/committee.entity';
import { StoredEventEntity } from '../event-store/entities/stored-event.entity';
import { EmailOutboxEntity } from '../email/entities/email-outbox.entity';
import { ContentAssetEntity } from '../documents/entities/content-asset.entity';
import { ContentCollectionEntity } from '../documents/entities/content-collection.entity';
import { ContentObjectCleanupEntity } from '../documents/entities/content-object-cleanup.entity';
import { ProtototoEntryEntity } from '../protototo/entities/protototo-entry.entity';
import { ProtototoMatchEntity } from '../protototo/entities/protototo-match.entity';
import { ProtototoPredictionEntity } from '../protototo/entities/protototo-prediction.entity';
import { ProtototoRoundEntity } from '../protototo/entities/protototo-round.entity';
import { PollEntity } from '../polls/entities/poll.entity';
import { PollOptionEntity } from '../polls/entities/poll-option.entity';
import { PollResponseEntity } from '../polls/entities/poll-response.entity';
import { PollSelectionEntity } from '../polls/entities/poll-selection.entity';
import { TeamMembershipEntity } from '../teams/entities/team-membership.entity';
import { TeamEntity } from '../teams/entities/team.entity';
import { SponsorhengelEntity } from '../sponsorhengel/entities/sponsorhengel.entity';
import { UserEntity } from '../users/entities/user.entity';
import { UserInformationEntity } from '../users/entities/user-information.entity';
import { VcpEntity } from '../vcp/vcp.entity';

export function getDatabaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  const databaseUrl = env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required for packages/rpc.');
  }

  return databaseUrl;
}

export function createDataSourceOptions(
  env: NodeJS.ProcessEnv = process.env,
): DataSourceOptions {
  return {
    type: 'postgres',
    url: getDatabaseUrl(env),
    entities: [
      VcpEntity,
      CommitteeEntity,
      CommitteeMembershipEntity,
      StoredEventEntity,
      EmailOutboxEntity,
      ContentAssetEntity,
      ContentCollectionEntity,
      ContentObjectCleanupEntity,
      ProtototoEntryEntity,
      ProtototoMatchEntity,
      ProtototoPredictionEntity,
      ProtototoRoundEntity,
      PollEntity,
      PollOptionEntity,
      PollResponseEntity,
      PollSelectionEntity,
      SponsorhengelEntity,
      TeamEntity,
      TeamMembershipEntity,
      UserInformationEntity,
      UserEntity,
    ],
    migrations: [`${__dirname}/migrations/*{.ts,.js}`],
    synchronize: false,
  };
}

export function createTypeOrmOptions(
  env: NodeJS.ProcessEnv = process.env,
): TypeOrmModuleOptions {
  return {
    ...createDataSourceOptions(env),
    autoLoadEntities: true,
  };
}
