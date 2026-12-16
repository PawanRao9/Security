import jwt from 'jsonwebtoken';
import { ROLE_PERMISSIONS } from '@safetrue/config';
import { ForbiddenError, UnauthorizedError } from './errors.js';

export function normalizeRole(role) {
  if (!role) return 'CUSTOMER';
  const upper = String(role).toUpperCase();
  return upper;
}

export function signAccessToken(payload, secret, expiresIn = '15m') {
  return jwt.sign({ ...payload, type: 'access' }, secret, { expiresIn });
}

export function signRefreshToken(payload, secret, expiresIn = '30d') {
  return jwt.sign({ ...payload, type: 'refresh' }, secret, { expiresIn });
}

export function verifyAccessToken(token, secret) {
  try {
    const decoded = jwt.verify(token, secret);
    if (decoded.type && decoded.type !== 'access') {
      throw new Error('Invalid token type');
    }
    return { ...decoded, role: normalizeRole(decoded.role) };
  } catch {
    throw new UnauthorizedError('Invalid or expired authentication token');
  }
}

export function verifyRefreshToken(token, secret) {
  try {
    const decoded = jwt.verify(token, secret);
    if (decoded.type !== 'refresh') {
      throw new Error('Invalid token type');
    }
    return { ...decoded, role: normalizeRole(decoded.role) };
  } catch {
    throw new UnauthorizedError('Invalid or expired refresh token');
  }
}

export function requireAuth(jwtSecret) {
  return (req, _res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new UnauthorizedError('Missing Bearer authorization header'));
    }
    const token = authHeader.slice(7).trim();
    req.user = verifyAccessToken(token, jwtSecret);
    return next();
  };
}

export function requireRole(...allowedRoles) {
  const normalizedAllowed = allowedRoles.map((r) => normalizeRole(r));
  return (req, _res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }
    const userRole = normalizeRole(req.user.role);
    if (!normalizedAllowed.includes(userRole) && userRole !== 'SUPER_ADMIN') {
      return next(new ForbiddenError('You do not have permission to access this resource'));
    }
    return next();
  };
}

export function requirePermission(...requiredPermissions) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }
    const userRole = normalizeRole(req.user.role);
    const grants = ROLE_PERMISSIONS[userRole] || [];
    if (grants.includes('*')) {
      return next();
    }
    const hasAll = requiredPermissions.every((perm) => grants.includes(perm));
    if (!hasAll) {
      return next(new ForbiddenError('Missing required permission for this action'));
    }
    return next();
  };
}

export function requireInternalKey(expectedKey) {
  return (req, _res, next) => {
    const provided = req.headers['x-internal-key'];
    if (!expectedKey || provided !== expectedKey) {
      return next(new ForbiddenError('Invalid internal service key'));
    }
    return next();
  };
}
