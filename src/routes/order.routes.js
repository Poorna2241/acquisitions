import express from 'express';
import { authenticate } from '#middleware/auth.middleware.js';
import { requirePermission } from '#middleware/role.middleware.js';
import {
  cancelOrderHandler,
  checkoutHandler,
  getOrderHandler,
  getOrdersHandler,
  updateOrderStatusHandler,
} from '#controllers/order.controller.js';

const router = express.Router();

router.post(
  '/checkout',
  authenticate,
  requirePermission('orders:create'),
  checkoutHandler
);
router.get(
  '/',
  authenticate,
  requirePermission('orders:read'),
  getOrdersHandler
);
router.get(
  '/:id',
  authenticate,
  requirePermission('orders:read'),
  getOrderHandler
);
router.post(
  '/:id/cancel',
  authenticate,
  requirePermission('orders:cancel'),
  cancelOrderHandler
);
router.patch(
  '/:id/status',
  authenticate,
  requirePermission('orders:manage'),
  updateOrderStatusHandler
);

export default router;
