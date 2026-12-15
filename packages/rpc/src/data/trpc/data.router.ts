import type { QueryBus } from '@nestjs/cqrs';
import { z } from 'zod';

import { protectedProcedure, router } from '../../trpc/init';
import { userBirthdayOutputSchema } from '../dto/users-birthdays-output';
import { userJoinedOutputSchema } from '../dto/users-joined-output';
import { UsersBirthdaysQuery } from '../queries/users-birthdays.query';
import { UsersJoinedQuery } from '../queries/users-joined.query';

export type DataRouterDependencies = {
  queryBus: QueryBus;
};

export function createDataRouter({ queryBus }: DataRouterDependencies) {
  return router({
    birthdays: protectedProcedure
      .meta({
        name: 'Member birthdays',
        docs: {
          description:
            'List active members with a known birthday by month and day.',
          tags: ['Data'],
          auth: true,
        },
      })
      .output(z.array(userBirthdayOutputSchema))
      .query(() => queryBus.execute(new UsersBirthdaysQuery())),
    joined: protectedProcedure
      .meta({
        name: 'Membership duration',
        docs: {
          description:
            'List active members by registration date, earliest first.',
          tags: ['Data'],
          auth: true,
        },
      })
      .output(z.array(userJoinedOutputSchema))
      .query(() => queryBus.execute(new UsersJoinedQuery())),
  });
}
