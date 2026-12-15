import { z } from 'zod';

export const userJoinedOutputSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  joined: z.iso.datetime(),
});

export type UserJoined = z.infer<typeof userJoinedOutputSchema>;

export const toUsersJoinedDto = (row: {
  id: string;
  name: string;
  createdAt: Date;
}): UserJoined => ({
  id: row.id,
  name: row.name,
  joined: row.createdAt.toISOString(),
});
