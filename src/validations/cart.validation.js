import { z } from 'zod';

export const addCartItemSchema = z
  .object({
    productId: z.coerce.number().int().positive(),
    variantId: z.coerce.number().int().positive().optional().nullable(),
    quantity: z.coerce.number().int().positive().max(100).default(1),
  })
  .strict();

export const updateCartItemSchema = z
  .object({
    quantity: z.coerce.number().int().positive().max(100),
  })
  .strict();

export const cartItemIdSchema = z.object({
  itemId: z.coerce.number().int().positive(),
});
