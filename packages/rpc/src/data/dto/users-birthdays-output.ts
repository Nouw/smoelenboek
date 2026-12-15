import { z } from 'zod';

export const userBirthdayOutputSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  // Validate against a leap year so 29 February remains a valid birthday.
  monthDay: z
    .string()
    .refine((value) => z.iso.date().safeParse(`2000-${value}`).success),
});

export type UserBirthday = z.infer<typeof userBirthdayOutputSchema>;
