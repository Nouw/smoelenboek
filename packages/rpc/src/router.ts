import type { CommandBus, QueryBus } from '@nestjs/cqrs';

import { createCommitteeRouter } from './committees/trpc/committee.router';
import { createDocumentsRouter } from './documents/trpc/documents.router';
import { createSeasonRouter } from './seasons/trpc/season.router';
import { createProtototoRouter } from './protototo/trpc/protototo.router';
import { createPollsRouter } from './polls/trpc/polls.router';
import { createSponsorhengelRouter } from './sponsorhengel/trpc/sponsorhengel.router';
import { createTeamRouter } from './teams/trpc/team.router';
import { router } from './trpc/init';
import { createUserRouter } from './users/trpc/user.router';
import { createDataRouter } from './data/trpc/data.router';
import { createVcpRouter } from './vcp/vcp.router';

export type RouterDependencies = {
  commandBus: CommandBus;
  queryBus: QueryBus;
};

export function createAppRouter(dependencies: RouterDependencies) {
  return router({
    vcp: createVcpRouter(dependencies),
    committees: createCommitteeRouter(dependencies),
    documents: createDocumentsRouter(dependencies),
    polls: createPollsRouter(dependencies),
    protototo: createProtototoRouter(dependencies),
    seasons: createSeasonRouter(dependencies),
    sponsorhengel: createSponsorhengelRouter(dependencies),
    teams: createTeamRouter(dependencies),
    user: createUserRouter(dependencies),
    data: createDataRouter(dependencies),
  });
}

export type AppRouter = ReturnType<typeof createAppRouter>;
