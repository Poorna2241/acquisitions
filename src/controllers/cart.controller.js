import logger from '#config/logger.js';
import { formatValidationError } from '#utils/format.js';
import {
  addCartItem,
  clearCart,
  ensureCartIdentity,
  getCart,
  removeCartItem,
  updateCartItem,
  mergeGuestCart,
} from '#services/cart.service.js';
import {
  addCartItemSchema,
  cartItemIdSchema,
  updateCartItemSchema,
} from '#validations/cart.validation.js';

const identityFor = (req, res) => ensureCartIdentity(req, res);

export const getCartHandler = async (req, res) => {
  try {
    const cart = await getCart(identityFor(req, res));
    return res
      .status(200)
      .json({ message: 'Cart retrieved successfully', cart });
  } catch (error) {
    logger.error('Failed to retrieve cart', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const addCartItemHandler = async (req, res) => {
  try {
    const validation = addCartItemSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: formatValidationError(validation.error),
      });
    }

    const cart = await addCartItem(identityFor(req, res), validation.data);
    return res.status(200).json({ message: 'Cart item added', cart });
  } catch (error) {
    if (
      error.message === 'Product not found' ||
      error.message === 'Product variant not found'
    ) {
      return res.status(404).json({ error: error.message });
    }
    if (
      error.message.includes('stock') ||
      error.message.includes('available')
    ) {
      return res.status(409).json({ error: error.message });
    }
    logger.error('Failed to add cart item', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateCartItemHandler = async (req, res) => {
  try {
    const paramValidation = cartItemIdSchema.safeParse(req.params);
    const bodyValidation = updateCartItemSchema.safeParse(req.body);
    if (!paramValidation.success || !bodyValidation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: formatValidationError(
          !paramValidation.success
            ? paramValidation.error
            : bodyValidation.error
        ),
      });
    }

    const cart = await updateCartItem(
      identityFor(req, res),
      paramValidation.data.itemId,
      bodyValidation.data.quantity
    );
    return res.status(200).json({ message: 'Cart item updated', cart });
  } catch (error) {
    if (error.message === 'Cart item not found') {
      return res.status(404).json({ error: error.message });
    }
    if (
      error.message.includes('stock') ||
      error.message.includes('available')
    ) {
      return res.status(409).json({ error: error.message });
    }
    logger.error('Failed to update cart item', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const removeCartItemHandler = async (req, res) => {
  try {
    const validation = cartItemIdSchema.safeParse(req.params);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: formatValidationError(validation.error),
      });
    }
    const cart = await removeCartItem(
      identityFor(req, res),
      validation.data.itemId
    );
    return res.status(200).json({ message: 'Cart item removed', cart });
  } catch (error) {
    if (error.message === 'Cart item not found') {
      return res.status(404).json({ error: error.message });
    }
    logger.error('Failed to remove cart item', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const clearCartHandler = async (req, res) => {
  try {
    const cart = await clearCart(identityFor(req, res));
    return res.status(200).json({ message: 'Cart cleared', cart });
  } catch (error) {
    logger.error('Failed to clear cart', { error });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const mergeCartHandler = async (req, res) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const guestId = req.cookies?.guest_cart_id;
    const cart = await mergeGuestCart(req.user.id, guestId);
    res.clearCookie('guest_cart_id');
    return res.status(200).json({ message: 'Guest cart merged', cart });
  } catch (error) {
    logger.error('Failed to merge guest cart', { error });
    return res.status(500).json({ error: 'Failed to merge guest cart' });
  }
};
