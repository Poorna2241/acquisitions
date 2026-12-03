import logger from '#config/logger.js';
import { formatValidationError } from '#utils/format.js';
import {
  checkout,
  getOrderById,
  getUserOrders,
  updateOrderStatus,
} from '#services/order.service.js';
import {
  checkoutSchema,
  orderIdSchema,
  orderStatusSchema,
} from '#validations/order.validation.js';

export const checkoutHandler = async (req, res) => {
  try {
    const validation = checkoutSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: formatValidationError(validation.error),
      });
    }

    const idempotencyKey =
      req.get('Idempotency-Key') || req.body.idempotencyKey || null;
    const order = await checkout(req.user.id, validation.data, idempotencyKey);
    return res.status(order.replayed ? 200 : 201).json({
      message: order.replayed
        ? 'Existing checkout returned'
        : 'Order created successfully',
      order,
    });
  } catch (error) {
    if (
      error.message === 'Shipping address not found' ||
      error.message === 'Billing address not found'
    ) {
      return res.status(404).json({ error: error.message });
    }
    if (error.message === 'Shipping address is required') {
      return res.status(400).json({ error: error.message });
    }
    if (
      error.message === 'Cart is empty' ||
      error.message.includes('out of stock') ||
      error.message.includes('Product') ||
      error.message.includes('stock')
    ) {
      return res.status(409).json({ error: error.message });
    }
    logger.error('Failed to checkout', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getOrdersHandler = async (req, res) => {
  try {
    const orders = await getUserOrders(req.user.id);
    return res.status(200).json({
      message: 'Orders retrieved successfully',
      orders,
    });
  } catch (error) {
    logger.error('Failed to retrieve orders', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getOrderHandler = async (req, res) => {
  try {
    const validation = orderIdSchema.safeParse(req.params);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: formatValidationError(validation.error),
      });
    }

    const order = await getOrderById(
      validation.data.id,
      req.user.id,
      req.user.role
    );
    if (!order) return res.status(404).json({ error: 'Order not found' });
    return res.status(200).json({
      message: 'Order retrieved successfully',
      order,
    });
  } catch (error) {
    logger.error('Failed to retrieve order', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateOrderStatusHandler = async (req, res) => {
  try {
    const params = orderIdSchema.safeParse(req.params);
    const body = orderStatusSchema.safeParse(req.body);
    if (!params.success || !body.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: formatValidationError(
          !params.success ? params.error : body.error
        ),
      });
    }

    const order = await updateOrderStatus(params.data.id, body.data.status);
    return res.status(200).json({
      message: 'Order status updated successfully',
      order,
    });
  } catch (error) {
    if (error.message === 'Order not found') {
      return res.status(404).json({ error: error.message });
    }
    if (error.message.includes('transition')) {
      return res.status(409).json({ error: error.message });
    }
    logger.error('Failed to update order status', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const cancelOrderHandler = async (req, res) => {
  try {
    const validation = orderIdSchema.safeParse(req.params);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: formatValidationError(validation.error),
      });
    }

    const order = await updateOrderStatus(
      validation.data.id,
      'cancelled',
      req.user.id,
      req.user.role
    );
    return res.status(200).json({
      message: 'Order cancelled successfully',
      order,
    });
  } catch (error) {
    if (error.message === 'Order not found') {
      return res.status(404).json({ error: error.message });
    }
    if (error.message.includes('transition')) {
      return res.status(409).json({ error: error.message });
    }
    logger.error('Failed to cancel order', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};
