import { jest } from '@jest/globals';

const databaseMock = {
  db: {
    select: jest.fn(),
    insert: jest.fn(),
  },
};

jest.unstable_mockModule('#config/database.js', () => databaseMock);

const { db } = databaseMock;
const { createReview } = await import('#services/review.service.js');

const selectResult = rows => {
  const query = {
    from: jest.fn(() => query),
    innerJoin: jest.fn(() => query),
    where: jest.fn(() => query),
    orderBy: jest.fn(() => query),
    limit: jest.fn(async () => rows),
  };
  return query;
};

describe('Review verified-purchase marking', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sets the verified badge only from a qualifying purchase returned by the order query', async () => {
    db.select
      .mockReturnValueOnce(selectResult([{ id: 8 }]))
      .mockReturnValueOnce(selectResult([{ id: 42 }]));
    const savedReview = {
      id: 3,
      productId: 8,
      userId: 15,
      verifiedOrderId: 42,
      verifiedPurchase: true,
      rating: 5,
      body: 'Excellent.',
      status: 'pending',
    };
    const returning = jest.fn(async () => [savedReview]);
    const values = jest.fn(() => ({ returning }));
    db.insert.mockReturnValue({ values });

    const result = await createReview(15, 8, {
      rating: 5,
      body: 'Excellent.',
    });

    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 15,
        productId: 8,
        verifiedOrderId: 42,
        verifiedPurchase: true,
        status: 'pending',
      })
    );
    expect(result).toMatchObject({ verifiedPurchase: true, status: 'pending' });
    expect(result).not.toHaveProperty('verifiedOrderId');
  });

  it('does not trust a client badge when there is no qualifying purchase', async () => {
    db.select
      .mockReturnValueOnce(selectResult([{ id: 8 }]))
      .mockReturnValueOnce(selectResult([]));
    const returning = jest.fn(async () => [
      {
        id: 4,
        productId: 8,
        userId: 15,
        verifiedOrderId: null,
        verifiedPurchase: false,
        rating: 4,
        body: 'Good.',
        status: 'pending',
      },
    ]);
    const values = jest.fn(() => ({ returning }));
    db.insert.mockReturnValue({ values });

    const result = await createReview(15, 8, {
      rating: 4,
      body: 'Good.',
      verifiedPurchase: true,
    });

    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        verifiedOrderId: null,
        verifiedPurchase: false,
      })
    );
    expect(result.verifiedPurchase).toBe(false);
  });
});
