import logger from '#config/logger.js';
import { formatValidationError } from '#utils/format.js';
import {
  createReview,
  deleteReview,
  getProductReviews,
  getReviewsForModeration,
  getUserReviews,
  moderateReview,
  updateReview,
} from '#services/review.service.js';
import {
  createReviewSchema,
  moderationListQuerySchema,
  moderationSchema,
  reviewIdSchema,
  reviewListQuerySchema,
  reviewProductIdSchema,
  updateReviewSchema,
} from '#validations/review.validation.js';

const validationError = (res, error) =>
  res.status(400).json({
    error: 'Validation failed',
    details: formatValidationError(error),
  });

export const getProductReviewsHandler = async (req, res) => {
  const params = reviewProductIdSchema.safeParse(req.params);
  const query = reviewListQuerySchema.safeParse(req.query);
  if (!params.success || !query.success) {
    return validationError(res, !params.success ? params.error : query.error);
  }

  try {
    const result = await getProductReviews(params.data.productId, query.data);
    if (!result) return res.status(404).json({ error: 'Product not found' });
    return res.status(200).json({
      message: 'Product reviews retrieved successfully',
      ...result,
    });
  } catch (error) {
    logger.error('Failed to retrieve product reviews', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getUserReviewsHandler = async (req, res) => {
  try {
    const reviews = await getUserReviews(req.user.id);
    return res
      .status(200)
      .json({ message: 'Your reviews retrieved successfully', reviews });
  } catch (error) {
    logger.error('Failed to retrieve user reviews', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const createReviewHandler = async (req, res) => {
  const params = reviewProductIdSchema.safeParse(req.params);
  const body = createReviewSchema.safeParse(req.body);
  if (!params.success || !body.success) {
    return validationError(res, !params.success ? params.error : body.error);
  }

  try {
    const review = await createReview(
      req.user.id,
      params.data.productId,
      body.data
    );
    return res.status(201).json({
      message: 'Review submitted for moderation',
      review,
    });
  } catch (error) {
    if (error.message === 'Product not found') {
      return res.status(404).json({ error: error.message });
    }
    if (error.code === '23505' || error.message.includes('unique')) {
      return res
        .status(409)
        .json({ error: 'You have already reviewed this product' });
    }
    logger.error('Failed to create review', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateReviewHandler = async (req, res) => {
  const params = reviewIdSchema.safeParse(req.params);
  const body = updateReviewSchema.safeParse(req.body);
  if (!params.success || !body.success) {
    return validationError(res, !params.success ? params.error : body.error);
  }

  try {
    const review = await updateReview(req.user.id, params.data.id, body.data);
    if (!review) return res.status(404).json({ error: 'Review not found' });
    return res.status(200).json({
      message: 'Review updated and resubmitted for moderation',
      review,
    });
  } catch (error) {
    logger.error('Failed to update review', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteReviewHandler = async (req, res) => {
  const params = reviewIdSchema.safeParse(req.params);
  if (!params.success) return validationError(res, params.error);

  try {
    const deleted = await deleteReview(req.user.id, params.data.id);
    if (!deleted) return res.status(404).json({ error: 'Review not found' });
    return res.status(204).end();
  } catch (error) {
    logger.error('Failed to delete review', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getReviewsForModerationHandler = async (req, res) => {
  const query = moderationListQuerySchema.safeParse(req.query);
  if (!query.success) return validationError(res, query.error);

  try {
    const reviews = await getReviewsForModeration(query.data.status);
    return res
      .status(200)
      .json({ message: 'Reviews retrieved for moderation', reviews });
  } catch (error) {
    logger.error('Failed to retrieve reviews for moderation', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const moderateReviewHandler = async (req, res) => {
  const params = reviewIdSchema.safeParse(req.params);
  const body = moderationSchema.safeParse(req.body);
  if (!params.success || !body.success) {
    return validationError(res, !params.success ? params.error : body.error);
  }

  try {
    const review = await moderateReview(
      req.user.id,
      params.data.id,
      body.data.status
    );
    if (!review) return res.status(404).json({ error: 'Review not found' });
    return res
      .status(200)
      .json({ message: `Review ${body.data.status}`, review });
  } catch (error) {
    logger.error('Failed to moderate review', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};
