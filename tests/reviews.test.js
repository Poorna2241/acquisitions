import { jest } from '@jest/globals';
import request from 'supertest';

const reviewServiceMock = {
  getProductReviews: jest.fn(async () => ({
    reviews: [],
    pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
  })),
  getUserReviews: jest.fn(async () => []),
  createReview: jest.fn(async (_userId, productId, data) => ({
    id: 1,
    productId,
    ...data,
    verifiedPurchase: true,
    status: 'pending',
  })),
  updateReview: jest.fn(async (_userId, id, data) => ({
    id,
    ...data,
    status: 'pending',
  })),
  deleteReview: jest.fn(async () => true),
  getReviewsForModeration: jest.fn(async () => []),
  moderateReview: jest.fn(async (_adminId, id, status) => ({
    id,
    status,
  })),
};

jest.unstable_mockModule(
  '#services/review.service.js',
  () => reviewServiceMock
);

const { default: app } = await import('#src/app.js');
const { jwttoken } = await import('#utils/jwt.js');
const { createReviewSchema } =
  await import('#validations/review.validation.js');

describe('Product reviews API', () => {
  const tokenFor = (id, role) =>
    jwttoken.sign({ id, email: `${role}@example.com`, role });
  const customerToken = tokenFor(20, 'customer');
  const vendorToken = tokenFor(21, 'vendor');
  const adminToken = tokenFor(1, 'admin');
  const review = { rating: 5, title: 'Excellent', body: 'Works very well.' };

  it('lists only public approved reviews without authentication', async () => {
    const response = await request(app)
      .get('/api/products/12/reviews?page=1&limit=5')
      .expect(200);

    expect(response.body.reviews).toEqual([]);
    expect(reviewServiceMock.getProductReviews).toHaveBeenCalledWith(12, {
      page: 1,
      limit: 5,
    });
  });

  it('requires a customer account and a valid 1-5 star review to submit', async () => {
    await request(app)
      .post('/api/products/12/reviews')
      .send(review)
      .expect(401);

    await request(app)
      .post('/api/products/12/reviews')
      .set('Authorization', `Bearer ${vendorToken}`)
      .send(review)
      .expect(403);

    await request(app)
      .post('/api/products/12/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ ...review, rating: 6 })
      .expect(400);

    expect(
      createReviewSchema.safeParse({
        ...review,
        verifiedPurchase: true,
      }).success
    ).toBe(false);
  });

  it('creates pending reviews and supports owner review management', async () => {
    const response = await request(app)
      .post('/api/products/12/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(review)
      .expect(201);

    expect(response.body.review).toMatchObject({
      productId: 12,
      verifiedPurchase: true,
      status: 'pending',
    });
    expect(reviewServiceMock.createReview).toHaveBeenCalledWith(20, 12, review);

    await request(app)
      .get('/api/reviews/mine')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);
    await request(app)
      .patch('/api/reviews/1')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 4 })
      .expect(200);
    await request(app)
      .delete('/api/reviews/1')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(204);
  });

  it('restricts moderation to admins', async () => {
    await request(app)
      .get('/api/reviews/moderation')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);

    await request(app)
      .patch('/api/reviews/1/moderation')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved' })
      .expect(200);

    expect(reviewServiceMock.moderateReview).toHaveBeenCalledWith(
      1,
      1,
      'approved'
    );
  });
});
