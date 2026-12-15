import type { CommandBus, QueryBus } from '@nestjs/cqrs';
import { z } from 'zod';
import { adminProcedure, protectedProcedure, router } from '../trpc/init';
import {
  CreateVcpCommand,
  DeleteVcpCommand,
  ListVcpsQuery,
  UpdateVcpCommand,
} from './vcp.messages';
import { vcpDetailsSchema, vcpOutputSchema } from './vcp.schema';

export function createVcpRouter(dependencies: {
  commandBus: CommandBus;
  queryBus: QueryBus;
}) {
  return router({
    list: protectedProcedure
      .output(z.array(vcpOutputSchema))
      .query(() => dependencies.queryBus.execute(new ListVcpsQuery())),
    create: adminProcedure
      .input(vcpDetailsSchema)
      .output(vcpOutputSchema)
      .mutation(({ ctx, input }) =>
        dependencies.commandBus.execute(
          new CreateVcpCommand(input, ctx.userId),
        ),
      ),
    update: adminProcedure
      .input(vcpDetailsSchema.extend({ id: z.uuid() }))
      .output(vcpOutputSchema)
      .mutation(({ ctx, input: { id, ...details } }) =>
        dependencies.commandBus.execute(
          new UpdateVcpCommand(id, details, ctx.userId),
        ),
      ),
    delete: adminProcedure
      .input(z.object({ id: z.uuid() }))
      .output(z.object({ id: z.uuid() }))
      .mutation(({ ctx, input }) =>
        dependencies.commandBus.execute(
          new DeleteVcpCommand(input.id, ctx.userId),
        ),
      ),
  });
}
