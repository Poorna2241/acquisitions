import { z } from 'zod';

const addressSchema = z
  .object({
    name: z.string().trim().min(1).max(255),
    line1: z.string().trim().min(1).max(255),
    line2: z.string().trim().max(255).optional(),
    city: z.string().trim().min(1).max(120),
    state: z.string().trim().min(1).max(120),
    postalCode: z.string().trim().min(1).max(20),
    country: z.string().trim().min(2).max(120),
  })
  .strict();

export const checkoutSchema = z
  .object({
    shippingAddress: addressSchema,
    billingAddress: addressSchema.optional(),
    tax: z.coerce.number().nonnegative().max(100000).default(0),
    shipping: z.coerce.number().nonnegative().max(100000).default(0),
  })
  .strict();

export const orderIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const orderStatusSchema = z.object({
  status: z.enum([
    'pending',
    'paid',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
    'refunded',
  ]),
});
