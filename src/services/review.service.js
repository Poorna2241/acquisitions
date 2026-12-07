import { and, count, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '#config/database.js';
import { orders, orderItems } from '#models/order.model.js';
import { products } from '#models/product.model.js';
import { reviews } from '#models/review.model.js';
import { users } from '#models/user.model.js';

const verifiedOrderStatuses = ['paid', 'processing', 'shipped', 'delivered'];

const formatReview = review => {
  const publicFields = { ...review };
  delete publicFields.verifiedOrderId;
  delete publicFields.moderatedBy;
  return {
    ...publicFields,
    verifiedPurchase: Boolean(review.verifiedPurchase),
  };
};

const findVerifiedOrder = async (userId, productId) => {
  const [purchase] = await db
    .select({ id: orders.id })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .where(
      and(
        eq(orders.userId, userId),
        eq(orderItems.productId, productId),
        inArray(orders.status, verifiedOrderStatuses)
      )
    )
    .orderBy(desc(orders.createdAt))
    .limit(1);
  return purchase || null;
};

const refreshProductRating = async productId =>
  db
    .update(products)
    .set({
      averageRating: sql`(
        SELECT COALESCE(AVG(${reviews.rating}), 0)::numeric(3, 2)
        FROM ${reviews}
        WHERE ${reviews.productId} = ${productId}
          AND ${reviews.status} = 'approved'
      )`,
      reviewCount: sql`(
        SELECT COUNT(*)::int
        FROM ${reviews}
        WHERE ${reviews.productId} = ${productId}
          AND ${reviews.status} = 'approved'
      )`,
      updatedAt: new Date(),
    })
    .where(eq(products.id, productId));

export const getProductReviews = async (productId, { page, limit }) => {
  const [product] = await db
    .select({
      averageRating: products.averageRating,
      reviewCount: products.reviewCount,
    })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);
  if (!product) return null;

  const condition = and(
    eq(reviews.productId, productId),
    eq(reviews.status, 'approved')
  );
  const [totalResult] = await db
    .select({ total: count() })
    .from(reviews)
    .where(condition);
  const publicReviews = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      title: reviews.title,
      body: reviews.body,
      verifiedPurchase: reviews.verifiedPurchase,
      createdAt: reviews.createdAt,
    })
    .from(reviews)
    .where(condition)
    .orderBy(desc(reviews.createdAt))
    .limit(limit)
    .offset((page - 1) * limit);
  const total = Number(totalResult.total);

  return {
    reviews: publicReviews,
    averageRating: Number(product.averageRating || 0).toFixed(2),
    reviewCount: product.reviewCount,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getUserReviews = async userId =>
  db
    .select({
      id: reviews.id,
      productId: reviews.productId,
      productTitle: products.title,
      rating: reviews.rating,
      title: reviews.title,
      body: reviews.body,
      status: reviews.status,
      verifiedPurchase: reviews.verifiedPurchase,
      createdAt: reviews.createdAt,
      updatedAt: reviews.updatedAt,
    })
    .from(reviews)
    .innerJoin(products, eq(reviews.productId, products.id))
    .where(eq(reviews.userId, userId))
    .orderBy(desc(reviews.createdAt));

export const createReview = async (userId, productId, data) => {
  const [product] = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);
  if (!product) throw new Error('Product not found');

  const purchase = await findVerifiedOrder(userId, productId);
  const [review] = await db
    .insert(reviews)
    .values({
      userId,
      productId,
      ...data,
      verifiedOrderId: purchase?.id ?? null,
      verifiedPurchase: Boolean(purchase),
      status: 'pending',
    })
    .returning();
  return formatReview(review);
};

export const updateReview = async (userId, id, data) => {
  const [current] = await db
    .select()
    .from(reviews)
    .where(and(eq(reviews.id, id), eq(reviews.userId, userId)))
    .limit(1);
  if (!current) return null;

  const purchase = await findVerifiedOrder(userId, current.productId);
  const [review] = await db
    .update(reviews)
    .set({
      ...data,
      verifiedOrderId: purchase?.id ?? null,
      verifiedPurchase: Boolean(purchase),
      status: 'pending',
      moderatedBy: null,
      moderatedAt: null,
      updatedAt: new Date(),
    })
    .where(and(eq(reviews.id, id), eq(reviews.userId, userId)))
    .returning();
  await refreshProductRating(current.productId);
  return formatReview(review);
};

export const deleteReview = async (userId, id) => {
  const [deleted] = await db
    .delete(reviews)
    .where(and(eq(reviews.id, id), eq(reviews.userId, userId)))
    .returning({ id: reviews.id, productId: reviews.productId });
  if (!deleted) return false;
  await refreshProductRating(deleted.productId);
  return true;
};

export const getReviewsForModeration = async status =>
  db
    .select({
      id: reviews.id,
      productId: reviews.productId,
      productTitle: products.title,
      userId: reviews.userId,
      reviewerName: users.name,
      rating: reviews.rating,
      title: reviews.title,
      body: reviews.body,
      status: reviews.status,
      verifiedPurchase: reviews.verifiedPurchase,
      createdAt: reviews.createdAt,
    })
    .from(reviews)
    .innerJoin(products, eq(reviews.productId, products.id))
    .innerJoin(users, eq(reviews.userId, users.id))
    .where(eq(reviews.status, status))
    .orderBy(desc(reviews.createdAt));

export const moderateReview = async (adminId, id, status) => {
  const [review] = await db
    .update(reviews)
    .set({
      status,
      moderatedBy: adminId,
      moderatedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(reviews.id, id))
    .returning();
  if (!review) return null;
  await refreshProductRating(review.productId);
  return formatReview(review);
};
