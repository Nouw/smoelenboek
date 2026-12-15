import { z } from 'zod';

const descriptionSchema = z.string().trim().max(2000).nullable();

export const vcpDetailsSchema = z.object({
  description: descriptionSchema.transform((value) => value || null).optional(),
  name: z.string().trim().min(1).max(100),
  phone: z
    .string()
    .trim()
    .min(5)
    .max(40)
    .regex(/^\+?[0-9 ()\-.]+$/, 'Enter a valid phone number.')
    .refine(
      (value) => value.replace(/\D/g, '').length >= 5,
      'Enter a valid phone number.',
    ),
  email: z.string().trim().max(254).pipe(z.email()),
});

export type VcpDetails = z.infer<typeof vcpDetailsSchema>;

export const vcpOutputSchema = vcpDetailsSchema.extend({
  description: descriptionSchema,
  id: z.uuid(),
  imageUrl: z.string().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
