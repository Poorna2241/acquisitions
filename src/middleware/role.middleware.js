import logger from '#config/logger.js';
import { hasPermission, normalizeRole } from '#utils/roles.js';

export const authorize = (allowedRoles = ['admin']) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const role = normalizeRole(req.user.role);
    if (!allowedRoles.includes(role) && !allowedRoles.includes(req.user.role)) {
      logger.warn(
        `User ${req.user.email || req.user.id} with role ${req.user.role} attempted unauthorized access to ${req.originalUrl}`
      );
      return res
        .status(403)
        .json({ error: 'Access denied: Insufficient permissions' });
    }

    next();
  };
};

export const requireAdmin = authorize(['admin']);

export const requirePermission = (permission, { allowGuest = false } = {}) => {
  return (req, res, next) => {
    if (!req.user) {
      if (allowGuest) return next();
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!hasPermission(req.user.role, permission)) {
      logger.warn(
        `User ${req.user.email || req.user.id} with role ${req.user.role} lacks ${permission} permission for ${req.originalUrl}`
      );
      return res
        .status(403)
        .json({ error: 'Access denied: Insufficient permissions' });
    }

    return next();
  };
};
