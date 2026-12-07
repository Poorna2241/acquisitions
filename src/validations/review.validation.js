import { z } from 'zod';

export const createReviewSchema = z
  .object({
    rating: z.number().int().min(1).max(5),
    title: z.string().trim().min(1).max(150).optional(),
    body: z.string().trim().min(1).max(5000),
  })
  .strict();

export const updateReviewSchema = createReviewSchema
  .partial()
  .strict()
  .refine(data => Object.keys(data).length > 0, {
    message: 'At least one review field must be provided',
  });

export const reviewProductIdSchema = z.object({
  productId: z.coerce.number().int().positive(),
});

export const reviewIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const reviewListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const moderationListQuerySchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']).default('pending'),
});

export const moderationSchema = z.object({
  status: z.enum(['approved', 'rejected']),
});
