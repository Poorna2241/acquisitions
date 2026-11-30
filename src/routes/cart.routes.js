import express from 'express';
import {
  optionalAuthenticate,
  authenticate,
} from '#middleware/auth.middleware.js';
import { requirePermission } from '#middleware/role.middleware.js';
import {
  addCartItemHandler,
  clearCartHandler,
  getCartHandler,
  mergeCartHandler,
  removeCartItemHandler,
  updateCartItemHandler,
} from '#controllers/cart.controller.js';

const router = express.Router();

router.get(
  '/',
  optionalAuthenticate,
  requirePermission('cart:manage', { allowGuest: true }),
  getCartHandler
);
router.post(
  '/items',
  optionalAuthenticate,
  requirePermission('cart:manage', { allowGuest: true }),
  addCartItemHandler
);
router.post(
  '/add',
  optionalAuthenticate,
  requirePermission('cart:manage', { allowGuest: true }),
  addCartItemHandler
);
router.post(
  '/',
  optionalAuthenticate,
  requirePermission('cart:manage', { allowGuest: true }),
  addCartItemHandler
);
router.put(
  '/items/:itemId',
  optionalAuthenticate,
  requirePermission('cart:manage', { allowGuest: true }),
  updateCartItemHandler
);
router.patch(
  '/items/:itemId',
  optionalAuthenticate,
  requirePermission('cart:manage', { allowGuest: true }),
  updateCartItemHandler
);
router.put(
  '/update/:itemId',
  optionalAuthenticate,
  requirePermission('cart:manage', { allowGuest: true }),
  updateCartItemHandler
);
router.delete(
  '/items/:itemId',
  optionalAuthenticate,
  requirePermission('cart:manage', { allowGuest: true }),
  removeCartItemHandler
);
router.delete(
  '/remove/:itemId',
  optionalAuthenticate,
  requirePermission('cart:manage', { allowGuest: true }),
  removeCartItemHandler
);
router.delete(
  '/',
  optionalAuthenticate,
  requirePermission('cart:manage', { allowGuest: true }),
  clearCartHandler
);
router.post('/merge', authenticate, mergeCartHandler);

export default router;
