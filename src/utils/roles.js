export const ROLES = Object.freeze({
  CUSTOMER: 'customer',
  VENDOR: 'vendor',
  ADMIN: 'admin',
});

export const ROLE_PERMISSIONS = Object.freeze({
  customer: Object.freeze([
    'products:read',
    'cart:manage',
    'orders:create',
    'orders:read',
    'orders:cancel',
    'users:read:self',
    'addresses:manage',
    'reviews:create',
    'reviews:read:self',
  ]),
  vendor: Object.freeze([
    'products:read',
    'vendor:products:read',
    'products:create',
    'products:update',
    'products:delete',
    'inventory:manage',
    'cart:manage',
    'orders:create',
    'orders:read',
    'orders:cancel',
    'users:read:self',
    'addresses:manage',
  ]),
  admin: Object.freeze(['*']),
});

export const normalizeRole = role => {
  if (role === 'user') return ROLES.CUSTOMER;
  if (role === 'seller') return ROLES.VENDOR;
  return role;
};

export const hasPermission = (role, permission) => {
  const permissions = ROLE_PERMISSIONS[normalizeRole(role)];
  return Boolean(
    permissions?.includes('*') || permissions?.includes(permission)
  );
};
