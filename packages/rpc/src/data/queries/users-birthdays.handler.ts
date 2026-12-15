import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';

import type { UserBirthday } from '../dto/users-birthdays-output';
import { UsersBirthdaysQuery } from './users-birthdays.query';

@QueryHandler(UsersBirthdaysQuery)
export class UsersBirthdaysHandler
  implements IQueryHandler<UsersBirthdaysQuery, UserBirthday[]>
{
  constructor(private readonly dataSource: DataSource) {}

  execute(): Promise<UserBirthday[]> {
    return this.dataSource.query<UserBirthday[]>(`
      SELECT u.id, u.name, to_char(ui."birthDate", 'MM-DD') AS "monthDay"
      FROM user_information ui
      INNER JOIN users u ON u.id = ui."userId"
      WHERE ui."leaveDate" IS NULL AND NOT u.banned AND ui."birthDate" IS NOT NULL
      ORDER BY "monthDay", u.name, u.id
    `);
  }
}
