import { z } from 'zod';
import { addressDetailsSchema } from '#validations/address.validation.js';

export const checkoutSchema = z
  .object({
    shippingAddressId: z.coerce.number().int().positive().optional(),
    shippingAddress: addressDetailsSchema.optional(),
    billingAddressId: z.coerce.number().int().positive().optional(),
    billingAddress: addressDetailsSchema.optional(),
    tax: z.coerce.number().nonnegative().max(100000).default(0),
    shipping: z.coerce.number().nonnegative().max(100000).default(0),
  })
  .strict()
  .refine(data => Boolean(data.shippingAddressId || data.shippingAddress), {
    message: 'A shipping address or saved shipping address ID is required',
  });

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
