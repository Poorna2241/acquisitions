import request from 'supertest';
import app from '#src/app.js';

describe('API Endpoints', () => {
  describe('GET /', () => {
    it('should serve the storefront', async () => {
      const response = await request(app).get('/').expect(200);

      expect(response.text).toContain('Everyday,');
      expect(response.text).toContain('/storefront.js');
    });
  });

  describe('GET /storefront.js', () => {
    it('should serve the storefront behavior', async () => {
      const response = await request(app).get('/storefront.js').expect(200);

      expect(response.text).toContain('/api/products');
    });
  });

  describe('GET /health', () => {
    it('should return health status', async () => {
      const response = await request(app).get('/health').expect(200);

      expect(response.body).toHaveProperty('status', 'OK');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('uptime');
    });
  });

  describe('GET /api', () => {
    it('should return API message', async () => {
      const response = await request(app).get('/api').expect(200);

      expect(response.body).toHaveProperty(
        'message',
        'Acquisitions API is running!'
      );
    });
  });

  describe('GET /api/auth/me', () => {
    it('should return null user when unauthenticated', async () => {
      const response = await request(app).get('/api/auth/me').expect(200);

      expect(response.body).toEqual({ user: null });
    });
  });

  describe('GET /nonexistent', () => {
    it('should return 404 for non-existent routes', async () => {
      const response = await request(app).get('/nonexsistent').expect(404);

      expect(response.body).toHaveProperty('error', 'Route not found');
    });
  });
});
