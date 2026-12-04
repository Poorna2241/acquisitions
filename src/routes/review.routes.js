import express from 'express';
import { authenticate } from '#middleware/auth.middleware.js';
import { requirePermission } from '#middleware/role.middleware.js';
import {
  createReviewHandler,
  deleteReviewHandler,
  getProductReviewsHandler,
  getReviewsForModerationHandler,
  getUserReviewsHandler,
  moderateReviewHandler,
  updateReviewHandler,
} from '#controllers/review.controller.js';

const router = express.Router();

router.get('/products/:productId/reviews', getProductReviewsHandler);
router.post(
  '/products/:productId/reviews',
  authenticate,
  requirePermission('reviews:create'),
  createReviewHandler
);
router.get(
  '/reviews/mine',
  authenticate,
  requirePermission('reviews:read:self'),
  getUserReviewsHandler
);
router.get(
  '/reviews/moderation',
  authenticate,
  requirePermission('reviews:moderate'),
  getReviewsForModerationHandler
);
router.patch(
  '/reviews/:id/moderation',
  authenticate,
  requirePermission('reviews:moderate'),
  moderateReviewHandler
);
router.patch(
  '/reviews/:id',
  authenticate,
  requirePermission('reviews:create'),
  updateReviewHandler
);
router.delete(
  '/reviews/:id',
  authenticate,
  requirePermission('reviews:create'),
  deleteReviewHandler
);

export default router;
