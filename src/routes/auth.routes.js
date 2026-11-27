import express from 'express';
import { signIn, signOut, signUp } from '#controllers/auth.controller.js';
import { authenticate } from '#middleware/auth.middleware.js';
import { ROLE_PERMISSIONS, normalizeRole } from '#utils/roles.js';

const router = express.Router();

router.get('/', (req, res) => {
  res.status(200).json({
    message: 'Authentication API is working',
    endpoints: [
      'POST /api/auth/sign-up',
      'POST /api/auth/sign-in',
      'POST /api/auth/sign-out',
    ],
  });
});

router.post('/sign-up', signUp);

router.post('/sign-in', signIn);

router.post('/sign-out', signOut);

router.get('/permissions', authenticate, (req, res) => {
  const role = normalizeRole(req.user.role);
  return res.status(200).json({
    role,
    permissions: ROLE_PERMISSIONS[role] || [],
  });
});

export default router;
