import {
  fetchAllUsers,
  getUserById,
  updateUser,
  deleteUser,
} from '#controllers/user.controller.js';
import { authenticate } from '#middleware/auth.middleware.js';
import { requirePermission } from '#middleware/role.middleware.js';
import express from 'express';

const router = express.Router();

router.get(
  '/',
  authenticate,
  requirePermission('users:read:any'),
  fetchAllUsers
);
router.get('/:id', authenticate, getUserById);
router.put('/:id', authenticate, updateUser);
router.delete('/:id', authenticate, deleteUser);

export default router;
