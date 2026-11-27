import logger from '#config/logger.js';
import { cookies } from '#utils/cookies.js';
import { jwttoken } from '#utils/jwt.js';
import { normalizeRole } from '#utils/roles.js';

export const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.split(' ')[1]
        : null;
    const token = cookies.get(req, 'token') || bearerToken;

    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const user = jwttoken.verify(token);
    req.user = { ...user, role: normalizeRole(user.role) };
    return next();
  } catch (error) {
    logger.warn('Authentication failed', { error });
    return res
      .status(401)
      .json({ error: 'Invalid or expired authentication token' });
  }
};

export const optionalAuthenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.split(' ')[1]
        : null;
    const token = cookies.get(req, 'token') || bearerToken;
    if (token) {
      const user = jwttoken.verify(token);
      req.user = { ...user, role: normalizeRole(user.role) };
    }
  } catch {
    req.user = null;
  }
  return next();
};
