import express from 'express';
import { authenticate } from '#middleware/auth.middleware.js';
import { requireAdmin } from '#middleware/role.middleware.js';
import {
  cancelOrderHandler,
  checkoutHandler,
  getOrderHandler,
  getOrdersHandler,
  updateOrderStatusHandler,
} from '#controllers/order.controller.js';

const router = express.Router();

router.post('/checkout', authenticate, checkoutHandler);
router.get('/', authenticate, getOrdersHandler);
router.get('/:id', authenticate, getOrderHandler);
router.post('/:id/cancel', authenticate, cancelOrderHandler);
router.patch(
  '/:id/status',
  authenticate,
  requireAdmin,
  updateOrderStatusHandler
);

export default router;
