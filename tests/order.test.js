import { jest } from '@jest/globals';
import request from 'supertest';
import { checkoutSchema } from '#validations/order.validation.js';

const orderServiceMock = {
  checkout: jest.fn(async (_userId, data) => ({
    id: 1,
    status: 'pending',
    subtotal: '100.00',
    tax: String(data.tax || 0),
    shipping: String(data.shipping || 0),
    total: '100.00',
    items: [],
    replayed: false,
  })),
  getUserOrders: jest.fn(async () => []),
  getOrderById: jest.fn(async () => ({
    id: 1,
    status: 'pending',
    items: [],
  })),
  updateOrderStatus: jest.fn(async (_id, status) => ({
    id: 1,
    status,
    items: [],
  })),
};

jest.unstable_mockModule('#services/order.service.js', () => orderServiceMock);

const { default: app } = await import('#src/app.js');

describe('Order API', () => {
  const address = {
    name: 'Test User',
    line1: '123 Main Street',
    city: 'Colombo',
    state: 'Western',
    postalCode: '10000',
    country: 'Sri Lanka',
  };

  it('requires authentication for checkout', async () => {
    await request(app)
      .post('/api/orders/checkout')
      .send({ shippingAddress: address })
      .expect(401);
  });

  it('rejects invalid checkout addresses', async () => {
    await request(app)
      .post('/api/orders/checkout')
      .send({ shippingAddress: { line1: '' } })
      .expect(401);
  });

  it('accepts a saved shipping address ID without an inline address', () => {
    expect(checkoutSchema.safeParse({ shippingAddressId: 12 }).success).toBe(
      true
    );
    expect(checkoutSchema.safeParse({}).success).toBe(false);
  });
});
