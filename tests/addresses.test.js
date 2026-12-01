import { jest } from '@jest/globals';
import request from 'supertest';

const addressServiceMock = {
  getAddresses: jest.fn(async () => []),
  getAddressById: jest.fn(async () => null),
  getDefaultAddress: jest.fn(async () => null),
  createAddress: jest.fn(async (_userId, data) => ({ id: 1, ...data })),
  updateAddress: jest.fn(async (_userId, id, data) => ({ id, ...data })),
  deleteAddress: jest.fn(async () => true),
  setDefaultAddress: jest.fn(async (_userId, id) => ({ id, isDefault: true })),
};

jest.unstable_mockModule(
  '#services/address.service.js',
  () => addressServiceMock
);

const { default: app } = await import('#src/app.js');
const { jwttoken } = await import('#utils/jwt.js');

describe('Address book API', () => {
  const token = jwttoken.sign({
    id: 24,
    email: 'customer@example.com',
    role: 'customer',
  });
  const address = {
    type: 'shipping',
    name: 'Test Customer',
    line1: '123 Main Street',
    city: 'Colombo',
    state: 'Western',
    postalCode: '10000',
    country: 'Sri Lanka',
  };
  const authenticated = (method, path) =>
    request(app)[method](path).set('Authorization', `Bearer ${token}`);

  it('requires authentication to access saved addresses', async () => {
    await request(app).get('/api/addresses').expect(401);
  });

  it('lists addresses for the authenticated user and supports a type filter', async () => {
    await authenticated('get', '/api/addresses?type=billing').expect(200);

    expect(addressServiceMock.getAddresses).toHaveBeenCalledWith(24, 'billing');
  });

  it('validates and creates an address for the authenticated user', async () => {
    await authenticated('post', '/api/addresses')
      .send({ ...address, isDefault: true })
      .expect(201);

    expect(addressServiceMock.createAddress).toHaveBeenCalledWith(
      24,
      expect.objectContaining({ type: 'shipping', isDefault: true })
    );
    await authenticated('post', '/api/addresses')
      .send({ ...address, line1: '' })
      .expect(400);
  });

  it('supports address lookup, update, deletion, and setting a default', async () => {
    addressServiceMock.getAddressById.mockResolvedValueOnce({
      id: 7,
      ...address,
    });

    const response = await authenticated('get', '/api/addresses/7').expect(200);
    expect(response.body.address.id).toBe(7);
    expect(addressServiceMock.getAddressById).toHaveBeenCalledWith(24, 7);

    await authenticated('patch', '/api/addresses/7')
      .send({ city: 'Kandy' })
      .expect(200);
    expect(addressServiceMock.updateAddress).toHaveBeenCalledWith(24, 7, {
      city: 'Kandy',
    });

    await authenticated('put', '/api/addresses/7/default').expect(200);
    expect(addressServiceMock.setDefaultAddress).toHaveBeenCalledWith(24, 7);

    await authenticated('delete', '/api/addresses/7').expect(204);
    expect(addressServiceMock.deleteAddress).toHaveBeenCalledWith(24, 7);
  });

  it('rejects invalid address IDs and reports addresses outside the user account as not found', async () => {
    await authenticated('get', '/api/addresses/invalid').expect(400);
    await authenticated('get', '/api/addresses/8').expect(404);
  });
});
