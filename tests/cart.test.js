import { jest } from '@jest/globals';
import request from 'supertest';

const cartServiceMock = {
  GUEST_CART_COOKIE: 'guest_cart_id',
  ensureCartIdentity: jest.fn((req, res) => {
    res.cookie('guest_cart_id', 'guest-123');
    return { userId: null, guestId: 'guest-123' };
  }),
  getCart: jest.fn(async () => ({
    id: 1,
    items: [],
    itemCount: 0,
    subtotal: '0.00',
  })),
  addCartItem: jest.fn(async () => ({
    id: 1,
    items: [],
    itemCount: 1,
    subtotal: '10.00',
  })),
  updateCartItem: jest.fn(async () => ({
    id: 1,
    items: [],
    itemCount: 1,
    subtotal: '10.00',
  })),
  removeCartItem: jest.fn(async () => ({
    id: 1,
    items: [],
    itemCount: 0,
    subtotal: '0.00',
  })),
  clearCart: jest.fn(async () => ({
    id: 1,
    items: [],
    itemCount: 0,
    subtotal: '0.00',
  })),
  mergeGuestCart: jest.fn(async () => ({
    id: 1,
    items: [],
    itemCount: 0,
    subtotal: '0.00',
  })),
};

jest.unstable_mockModule('#services/cart.service.js', () => cartServiceMock);

const { default: app } = await import('#src/app.js');

describe('Cart API', () => {
  it('returns a guest cart and sets a guest cookie', async () => {
    const response = await request(app).get('/api/cart').expect(200);
    expect(response.body.cart).toEqual(
      expect.objectContaining({ itemCount: 0, subtotal: '0.00' })
    );
    expect(response.headers['set-cookie'].join(';')).toContain('guest_cart_id');
  });

  it('adds a cart item with guest support', async () => {
    const response = await request(app)
      .post('/api/cart/items')
      .send({ productId: 12, quantity: 2 })
      .expect(200);
    expect(response.body).toHaveProperty('message', 'Cart item added');
  });

  it('requires authentication for explicit cart merge', async () => {
    await request(app).post('/api/cart/merge').expect(401);
  });
});
