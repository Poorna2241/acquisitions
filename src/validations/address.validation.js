import { z } from 'zod';

export const addressDetailsSchema = z
  .object({
    name: z.string().trim().min(1).max(255),
    line1: z.string().trim().min(1).max(255),
    line2: z.string().trim().max(255).optional(),
    city: z.string().trim().min(1).max(120),
    state: z.string().trim().min(1).max(120),
    postalCode: z.string().trim().min(1).max(20),
    country: z.string().trim().min(2).max(120),
    phone: z.string().trim().max(30).optional(),
  })
  .strict();

export const createAddressSchema = addressDetailsSchema
  .extend({
    type: z.enum(['shipping', 'billing']),
    isDefault: z.boolean().default(false),
  })
  .strict();

export const updateAddressSchema = addressDetailsSchema
  .partial()
  .extend({
    type: z.enum(['shipping', 'billing']).optional(),
    isDefault: z.boolean().optional(),
  })
  .strict()
  .refine(data => Object.keys(data).length > 0, {
    message: 'At least one address field must be provided',
  });

export const addressIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const addressQuerySchema = z.object({
  type: z.enum(['shipping', 'billing']).optional(),
});
