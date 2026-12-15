import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';

import { toUsersJoinedDto, type UserJoined } from '../dto/users-joined-output';
import { UsersJoinedQuery } from './users-joined.query';

@QueryHandler(UsersJoinedQuery)
export class UsersJoinedHandler
  implements IQueryHandler<UsersJoinedQuery, UserJoined[]>
{
  constructor(private readonly dataSource: DataSource) {}

  async execute(): Promise<UserJoined[]> {
    const rows = await this.dataSource.query<
      { id: string; name: string; createdAt: Date }[]
    >(`
      SELECT u.id, u.name, u."createdAt"
      FROM user_information ui
      INNER JOIN users u ON u.id = ui."userId"
      WHERE ui."leaveDate" IS NULL AND NOT u.banned
      ORDER BY u."createdAt", u.name, u.id
    `);

    return rows.map(toUsersJoinedDto);
  }
}
