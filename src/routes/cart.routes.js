import express from 'express';
import {
  optionalAuthenticate,
  authenticate,
} from '#middleware/auth.middleware.js';
import {
  addCartItemHandler,
  clearCartHandler,
  getCartHandler,
  mergeCartHandler,
  removeCartItemHandler,
  updateCartItemHandler,
} from '#controllers/cart.controller.js';

const router = express.Router();

router.get('/', optionalAuthenticate, getCartHandler);
router.post('/items', optionalAuthenticate, addCartItemHandler);
router.post('/add', optionalAuthenticate, addCartItemHandler);
router.post('/', optionalAuthenticate, addCartItemHandler);
router.put('/items/:itemId', optionalAuthenticate, updateCartItemHandler);
router.patch('/items/:itemId', optionalAuthenticate, updateCartItemHandler);
router.put('/update/:itemId', optionalAuthenticate, updateCartItemHandler);
router.delete('/items/:itemId', optionalAuthenticate, removeCartItemHandler);
router.delete('/remove/:itemId', optionalAuthenticate, removeCartItemHandler);
router.delete('/', optionalAuthenticate, clearCartHandler);
router.post('/merge', authenticate, mergeCartHandler);

export default router;
