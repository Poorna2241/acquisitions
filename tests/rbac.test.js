import { jest } from '@jest/globals';
import request from 'supertest';

const productServiceMock = {
  createProduct: jest.fn(async (_data, actor) => ({
    id: 1,
    vendorId: actor?.role === 'vendor' ? actor.id : null,
  })),
  getProducts: jest.fn(async filters => ({
    products: [],
    pagination: {
      page: filters.page || 1,
      limit: filters.limit || 20,
      total: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPrevPage: false,
    },
    filters,
  })),
  getProductById: jest.fn(),
  getProductBySlug: jest.fn(),
  updateProduct: jest.fn(),
  deleteProduct: jest.fn(),
  createProductVariant: jest.fn(),
  updateProductVariant: jest.fn(),
  deleteProductVariant: jest.fn(),
};

const cartServiceMock = {
  GUEST_CART_COOKIE: 'guest_cart_id',
  ensureCartIdentity: jest.fn(() => ({ guestId: 'guest-id' })),
  getCart: jest.fn(async () => ({
    id: 1,
    items: [],
    itemCount: 0,
    subtotal: '0.00',
  })),
  addCartItem: jest.fn(),
  updateCartItem: jest.fn(),
  removeCartItem: jest.fn(),
  clearCart: jest.fn(),
  mergeGuestCart: jest.fn(),
};

const orderServiceMock = {
  checkout: jest.fn(),
  getOrderById: jest.fn(),
  getUserOrders: jest.fn(async () => []),
  updateOrderStatus: jest.fn(),
};

jest.unstable_mockModule(
  '#services/product.service.js',
  () => productServiceMock
);
jest.unstable_mockModule('#services/cart.service.js', () => cartServiceMock);
jest.unstable_mockModule('#services/order.service.js', () => orderServiceMock);

const { default: app } = await import('#src/app.js');
const { jwttoken } = await import('#utils/jwt.js');
const { signUpSchema } = await import('#validations/auth.validation.js');
const { updateUserSchema } = await import('#validations/users.validation.js');
const { hasPermission, ROLE_PERMISSIONS } = await import('#utils/roles.js');

describe('Role-based access control', () => {
  const tokenFor = (id, role) =>
    jwttoken.sign({ id, email: `${role}@example.com`, role });
  const vendorToken = tokenFor(20, 'vendor');
  const customerToken = tokenFor(30, 'customer');
  const adminToken = tokenFor(1, 'admin');

  it('uses least-privilege role permissions and supports legacy user tokens', () => {
    expect(hasPermission('customer', 'orders:create')).toBe(true);
    expect(hasPermission('customer', 'products:create')).toBe(false);
    expect(hasPermission('vendor', 'inventory:manage')).toBe(true);
    expect(hasPermission('vendor', 'users:read:any')).toBe(false);
    expect(hasPermission('admin', 'users:read:any')).toBe(true);
    expect(hasPermission('user', 'orders:read')).toBe(true);
    expect(hasPermission('seller', 'inventory:manage')).toBe(true);
    expect(ROLE_PERMISSIONS).toHaveProperty('customer');
  });

  it('defaults sign-up to customer and rejects self-assigned privileged roles', () => {
    const base = {
      name: 'New Customer',
      email: 'customer@example.com',
      password: 'secure-password',
    };
    expect(signUpSchema.safeParse(base).data.role).toBe('customer');
    expect(signUpSchema.safeParse({ ...base, role: 'admin' }).success).toBe(
      false
    );
    expect(signUpSchema.safeParse({ ...base, role: 'vendor' }).success).toBe(
      false
    );
    expect(updateUserSchema.safeParse({ role: 'vendor' }).success).toBe(true);
    expect(updateUserSchema.safeParse({ role: 'seller' }).data.role).toBe(
      'vendor'
    );
  });

  it('blocks customers from vendor catalog mutations', async () => {
    await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({})
      .expect(403);
  });

  it('prevents customers from managing roles or reading other user records', async () => {
    await request(app)
      .put('/api/users/30')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ role: 'vendor' })
      .expect(403);
    await request(app)
      .get('/api/users/31')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);
  });

  it('returns the authenticated user permission set', async () => {
    const response = await request(app)
      .get('/api/auth/permissions')
      .set('Authorization', `Bearer ${vendorToken}`)
      .expect(200);
    expect(response.body.role).toBe('vendor');
    expect(response.body.permissions).toContain('inventory:manage');
    expect(response.body.permissions).not.toContain('users:read:any');
  });

  it('allows a vendor to create products and scopes vendor listing to their ID', async () => {
    await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${vendorToken}`)
      .send({
        title: 'Vendor product',
        description: 'A vendor-owned product',
        categoryId: 1,
        basePrice: 15,
        sku: 'VENDOR-1',
      })
      .expect(201);
    expect(productServiceMock.createProduct).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Vendor product' }),
      expect.objectContaining({ id: 20, role: 'vendor' })
    );

    await request(app)
      .get('/api/products/mine')
      .set('Authorization', `Bearer ${vendorToken}`)
      .expect(200);
    expect(productServiceMock.getProducts).toHaveBeenCalledWith(
      expect.objectContaining({ vendorId: 20, includeInactive: true })
    );
  });

  it('does not expose vendor inventory to customers and restricts order management to admins', async () => {
    await request(app)
      .get('/api/products/mine')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);
    await request(app)
      .patch('/api/orders/1/status')
      .set('Authorization', `Bearer ${vendorToken}`)
      .send({ status: 'shipped' })
      .expect(403);
  });

  it('keeps administrative product actions available to administrators', async () => {
    await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Admin product',
        description: 'An admin-owned catalog product',
        categoryId: 1,
        basePrice: 15,
        sku: 'ADMIN-1',
      })
      .expect(201);
  });
});
