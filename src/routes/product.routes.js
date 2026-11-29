import express from 'express';
import {
  createProductHandler,
  getProductsHandler,
  getVendorProductsHandler,
  getProductByIdOrSlugHandler,
  updateProductHandler,
  deleteProductHandler,
  createVariantHandler,
  updateVariantHandler,
  deleteVariantHandler,
} from '#controllers/product.controller.js';
import { authenticate } from '#middleware/auth.middleware.js';
import { requirePermission } from '#middleware/role.middleware.js';

const router = express.Router();

// Public routes
router.get('/', getProductsHandler);
router.get('/search', getProductsHandler);
router.get(
  '/mine',
  authenticate,
  requirePermission('vendor:products:read'),
  getVendorProductsHandler
);
router.get('/:identifier', getProductByIdOrSlugHandler);

router.post(
  '/',
  authenticate,
  requirePermission('products:create'),
  createProductHandler
);
router.put(
  '/:id',
  authenticate,
  requirePermission('products:update'),
  updateProductHandler
);
router.delete(
  '/:id',
  authenticate,
  requirePermission('products:delete'),
  deleteProductHandler
);

router.post(
  '/:id/variants',
  authenticate,
  requirePermission('inventory:manage'),
  createVariantHandler
);
router.put(
  '/:id/variants/:variantId',
  authenticate,
  requirePermission('inventory:manage'),
  updateVariantHandler
);
router.delete(
  '/:id/variants/:variantId',
  authenticate,
  requirePermission('inventory:manage'),
  deleteVariantHandler
);

export default router;
