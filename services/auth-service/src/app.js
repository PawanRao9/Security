import crypto from 'node:crypto';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import {
  asyncHandler,
  BadRequestError,
  ConflictError,
  createErrorHandler,
  getDatabaseHealth,
  normalizeRole,
  notFoundHandler,
  NotFoundError,
  requestContextMiddleware,
  requireAuth,
  requireRole,
  sendCreated,
  sendSuccess,
  signAccessToken,
  signRefreshToken,
  UnauthorizedError,
  validateBody,
  verifyRefreshToken,
} from '@safetrue/shared';
import { createLogger, getServiceConfig, ROLE_LIST } from '@safetrue/config';
import {
  emailVerifySchema,
  forgotPasswordSchema,
  loginSchema,
  otpSendSchema,
  otpVerifySchema,
  registerSchema,
  resetPasswordSchema,
} from '@safetrue/validation';
import {
  AuthAuditEvent,
  AuthUser,
  RefreshToken,
  VerificationToken,
} from './models/AuthUser.js';
import { createOtpProvider } from './providers/otpProvider.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const REFRESH_COOKIE_NAME = 'safetrue_refresh_token';

function hashToken(raw) {
  return crypto.createHash('sha256').update(String(raw)).digest('hex');
}

function setRefreshCookie(res, token) {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

async function logAudit(actorId, action, resource, req, metadata = {}) {
  try {
    await AuthAuditEvent.create({
      actorId: actorId ? String(actorId) : null,
      action,
      resource,
      ipAddress: req.ip || '',
      correlationId: req.correlationId || '',
      metadata,
    });
  } catch {
    // Audit logging should not crash primary flow
  }
}

export function createAuthApp(overrides = {}) {
  const config = { ...getServiceConfig('auth-service', 5001), ...overrides };
  const logger = createLogger(config.serviceName);
  const otpProvider = overrides.otpProvider || createOtpProvider(logger);
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(requestContextMiddleware(config.serviceName, logger));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'test' ? 1000 : 40,
    standardHeaders: true,
    legacyHeaders: false,
  });

  async function issueSessionTokens(user, req, res, existingFamilyId = null) {
    const role = normalizeRole(user.role);
    const accessToken = signAccessToken(
      { sub: user._id.toString(), email: user.email, role, fullName: user.fullName },
      config.jwtSecret,
      config.jwtExpiresIn
    );
    const familyId = existingFamilyId || crypto.randomUUID();
    const refreshToken = signRefreshToken(
      { sub: user._id.toString(), familyId, jti: crypto.randomUUID() },
      config.jwtRefreshSecret,
      config.jwtRefreshExpiresIn
    );
    await RefreshToken.create({
      userId: user._id,
      familyId,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      userAgent: req.headers['user-agent'] || '',
      ipAddress: req.ip || '',
    });
    setRefreshCookie(res, refreshToken);
    return { accessToken, refreshToken };
  }

  app.get('/health', (_req, res) => {
    const db = getDatabaseHealth();
    sendSuccess(res, {
      service: config.serviceName,
      status: db.status === 'up' ? 'healthy' : 'degraded',
      database: db,
      uptimeSeconds: Math.round(process.uptime()),
    });
  });

  app.post(
    '/register',
    authLimiter,
    validateBody(registerSchema),
    asyncHandler(async (req, res) => {
      const { fullName, email, phone, password, preferredLanguage } = req.validatedBody;
      const existing = await AuthUser.findOne({ email: email.toLowerCase() });
      if (existing) {
        throw new ConflictError('An account with this email already exists');
      }

      const passwordHash = await bcrypt.hash(password, 10);
      // Public registration always creates CUSTOMER role
      const user = await AuthUser.create({
        fullName,
        email: email.toLowerCase(),
        phone: phone || null,
        passwordHash,
        role: 'CUSTOMER',
        preferredLanguage: preferredLanguage || 'en',
      });

      const emailVerifyRaw = crypto.randomBytes(24).toString('hex');
      await VerificationToken.create({
        userId: user._id,
        target: user.email,
        purpose: 'EMAIL_VERIFY',
        tokenHash: hashToken(emailVerifyRaw),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      });

      const tokens = await issueSessionTokens(user, req, res);
      await logAudit(user._id, 'USER_REGISTERED', 'auth_user', req, { email: user.email });

      sendCreated(
        res,
        {
          token: tokens.accessToken,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          emailVerificationPreviewToken: process.env.NODE_ENV !== 'production' ? emailVerifyRaw : undefined,
          user: {
            id: user._id,
            fullName: user.fullName,
            email: user.email,
            phone: user.phone,
            role: normalizeRole(user.role),
            preferredLanguage: user.preferredLanguage,
            isEmailVerified: user.isEmailVerified,
            isPhoneVerified: user.isPhoneVerified,
          },
        },
        'Account registered successfully'
      );
    })
  );

  app.post(
    '/login',
    authLimiter,
    validateBody(loginSchema),
    asyncHandler(async (req, res) => {
      const { email, password } = req.validatedBody;
      const user = await AuthUser.findOne({ email: email.toLowerCase() });
      if (!user || !user.isActive) {
        throw new UnauthorizedError('Invalid email or password');
      }

      if (user.lockUntil && user.lockUntil > new Date()) {
        throw new UnauthorizedError('Account temporarily locked due to repeated failed attempts. Try again later.');
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
        if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
          user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
        }
        await user.save();
        await logAudit(user._id, 'LOGIN_FAILED', 'auth_user', req, { attempts: user.failedLoginAttempts });
        throw new UnauthorizedError('Invalid email or password');
      }

      user.failedLoginAttempts = 0;
      user.lockUntil = null;
      user.lastLoginAt = new Date();
      await user.save();

      const tokens = await issueSessionTokens(user, req, res);
      await logAudit(user._id, 'LOGIN_SUCCESS', 'auth_user', req);

      sendSuccess(
        res,
        {
          token: tokens.accessToken,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          user: {
            id: user._id,
            fullName: user.fullName,
            email: user.email,
            phone: user.phone,
            role: normalizeRole(user.role),
            preferredLanguage: user.preferredLanguage,
            isEmailVerified: user.isEmailVerified,
            isPhoneVerified: user.isPhoneVerified,
          },
        },
        'Login successful'
      );
    })
  );

  app.post(
    '/refresh',
    asyncHandler(async (req, res) => {
      const rawToken = req.body?.refreshToken || req.cookies?.[REFRESH_COOKIE_NAME];
      if (!rawToken) {
        throw new UnauthorizedError('Refresh token is required');
      }

      const decoded = verifyRefreshToken(rawToken, config.jwtRefreshSecret);
      const tokenHash = hashToken(rawToken);
      const stored = await RefreshToken.findOne({ tokenHash });

      if (!stored || stored.expiresAt < new Date()) {
        throw new UnauthorizedError('Refresh session expired or invalid');
      }

      // Reuse detection: if a previously rotated/revoked token is replayed, revoke entire token family
      if (stored.revokedAt) {
        await RefreshToken.updateMany({ familyId: stored.familyId }, { $set: { revokedAt: new Date() } });
        await logAudit(stored.userId, 'REFRESH_TOKEN_REUSE_DETECTED', 'refresh_token', req, {
          familyId: stored.familyId,
        });
        throw new UnauthorizedError('Refresh token reuse detected. Please sign in again.');
      }

      const user = await AuthUser.findById(decoded.sub);
      if (!user || !user.isActive) {
        throw new UnauthorizedError('Account inactive or unavailable');
      }

      const nextTokens = await issueSessionTokens(user, req, res, stored.familyId);
      stored.revokedAt = new Date();
      stored.replacedByHash = hashToken(nextTokens.refreshToken);
      await stored.save();

      sendSuccess(res, {
        token: nextTokens.accessToken,
        accessToken: nextTokens.accessToken,
        refreshToken: nextTokens.refreshToken,
      });
    })
  );

  app.post(
    '/logout',
    asyncHandler(async (req, res) => {
      const rawToken = req.body?.refreshToken || req.cookies?.[REFRESH_COOKIE_NAME];
      if (rawToken) {
        await RefreshToken.updateOne({ tokenHash: hashToken(rawToken) }, { $set: { revokedAt: new Date() } });
      }
      res.clearCookie(REFRESH_COOKIE_NAME, { path: '/' });
      sendSuccess(res, null, 'Signed out successfully');
    })
  );

  app.post(
    '/verify-email',
    validateBody(emailVerifySchema),
    asyncHandler(async (req, res) => {
      const tokenDoc = await VerificationToken.findOne({
        tokenHash: hashToken(req.validatedBody.token),
        purpose: 'EMAIL_VERIFY',
        consumedAt: null,
        expiresAt: { $gt: new Date() },
      });
      if (!tokenDoc) {
        throw new BadRequestError('Invalid or expired email verification token');
      }

      await AuthUser.updateOne({ _id: tokenDoc.userId }, { $set: { isEmailVerified: true } });
      tokenDoc.consumedAt = new Date();
      await tokenDoc.save();
      await logAudit(tokenDoc.userId, 'EMAIL_VERIFIED', 'auth_user', req);

      sendSuccess(res, { verified: true }, 'Email address verified');
    })
  );

  app.post(
    '/otp/send',
    authLimiter,
    validateBody(otpSendSchema),
    asyncHandler(async (req, res) => {
      const { phone } = req.validatedBody;
      const otp = otpProvider.generateOtp();

      await VerificationToken.updateMany(
        { target: phone, purpose: 'PHONE_OTP', consumedAt: null },
        { $set: { consumedAt: new Date() } }
      );

      await VerificationToken.create({
        target: phone,
        purpose: 'PHONE_OTP',
        tokenHash: hashToken(otp),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      });

      const delivery = await otpProvider.sendOtp({ phone, otp });
      sendSuccess(res, delivery, 'OTP sent to your mobile number');
    })
  );

  app.post(
    '/otp/verify',
    requireAuth(config.jwtSecret),
    validateBody(otpVerifySchema),
    asyncHandler(async (req, res) => {
      const { phone, otp } = req.validatedBody;
      const record = await VerificationToken.findOne({
        target: phone,
        purpose: 'PHONE_OTP',
        consumedAt: null,
        expiresAt: { $gt: new Date() },
      }).sort({ createdAt: -1 });

      if (!record) {
        throw new BadRequestError('OTP expired or not found');
      }

      if (record.attempts >= 5) {
        throw new BadRequestError('Maximum OTP verification attempts exceeded');
      }

      if (record.tokenHash !== hashToken(otp)) {
        record.attempts += 1;
        await record.save();
        throw new BadRequestError('Invalid OTP code');
      }

      record.consumedAt = new Date();
      await record.save();

      await AuthUser.updateOne({ _id: req.user.sub }, { $set: { phone, isPhoneVerified: true } });
      await logAudit(req.user.sub, 'PHONE_VERIFIED', 'auth_user', req, { phone });
      sendSuccess(res, { verified: true, phone }, 'Phone number verified');
    })
  );

  app.post(
    '/forgot-password',
    authLimiter,
    validateBody(forgotPasswordSchema),
    asyncHandler(async (req, res) => {
      const user = await AuthUser.findOne({ email: req.validatedBody.email.toLowerCase() });
      let previewToken;
      if (user && user.isActive) {
        const raw = crypto.randomBytes(24).toString('hex');
        await VerificationToken.create({
          userId: user._id,
          target: user.email,
          purpose: 'PASSWORD_RESET',
          tokenHash: hashToken(raw),
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        });
        if (process.env.NODE_ENV !== 'production') {
          previewToken = raw;
        }
        await logAudit(user._id, 'PASSWORD_RESET_REQUESTED', 'auth_user', req);
      }
      sendSuccess(
        res,
        { requested: true, previewResetToken: previewToken },
        'If an account exists for that email, a password reset instruction has been generated.'
      );
    })
  );

  app.post(
    '/reset-password',
    validateBody(resetPasswordSchema),
    asyncHandler(async (req, res) => {
      const tokenDoc = await VerificationToken.findOne({
        tokenHash: hashToken(req.validatedBody.token),
        purpose: 'PASSWORD_RESET',
        consumedAt: null,
        expiresAt: { $gt: new Date() },
      });
      if (!tokenDoc) {
        throw new BadRequestError('Invalid or expired password reset token');
      }

      const passwordHash = await bcrypt.hash(req.validatedBody.password, 10);
      await AuthUser.updateOne(
        { _id: tokenDoc.userId },
        { $set: { passwordHash, failedLoginAttempts: 0, lockUntil: null } }
      );
      await RefreshToken.updateMany(
        { userId: tokenDoc.userId, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );

      tokenDoc.consumedAt = new Date();
      await tokenDoc.save();
      await logAudit(tokenDoc.userId, 'PASSWORD_RESET_COMPLETED', 'auth_user', req);

      sendSuccess(res, { reset: true }, 'Password has been reset successfully');
    })
  );

  app.get(
    '/me',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const user = await AuthUser.findById(req.user.sub).select('-passwordHash').lean();
      if (!user || !user.isActive) {
        throw new UnauthorizedError('User account no longer active');
      }
      sendSuccess(res, { user: { ...user, role: normalizeRole(user.role) } });
    })
  );

  app.get(
    '/sessions',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const sessions = await RefreshToken.find({
        userId: req.user.sub,
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      })
        .select('familyId userAgent ipAddress createdAt expiresAt')
        .sort({ createdAt: -1 })
        .lean();
      sendSuccess(res, sessions);
    })
  );

  app.delete(
    '/sessions/:id',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const result = await RefreshToken.updateOne(
        { _id: req.params.id, userId: req.user.sub },
        { $set: { revokedAt: new Date() } }
      );
      if (result.matchedCount === 0) throw new NotFoundError('Session not found');
      sendSuccess(res, null, 'Session revoked');
    })
  );

  app.post(
    '/deactivate',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      await AuthUser.updateOne(
        { _id: req.user.sub },
        { $set: { isActive: false, deactivatedAt: new Date() } }
      );
      await RefreshToken.updateMany({ userId: req.user.sub }, { $set: { revokedAt: new Date() } });
      res.clearCookie(REFRESH_COOKIE_NAME, { path: '/' });
      await logAudit(req.user.sub, 'ACCOUNT_DEACTIVATED', 'auth_user', req);
      sendSuccess(res, { deactivated: true }, 'Account deactivated');
    })
  );

  // Admin / Super Admin RBAC user management
  app.get(
    '/admin/users',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN'),
    asyncHandler(async (_req, res) => {
      const users = await AuthUser.find().select('-passwordHash').sort({ createdAt: -1 }).limit(100).lean();
      sendSuccess(
        res,
        users.map((u) => ({ ...u, role: normalizeRole(u.role) }))
      );
    })
  );

  app.patch(
    '/admin/users/:id/role',
    requireAuth(config.jwtSecret),
    requireRole('SUPER_ADMIN', 'ADMIN'),
    asyncHandler(async (req, res) => {
      const nextRole = normalizeRole(req.body?.role);
      if (!ROLE_LIST.includes(nextRole)) {
        throw new BadRequestError('Invalid role specified');
      }
      const updated = await AuthUser.findByIdAndUpdate(
        req.params.id,
        { $set: { role: nextRole } },
        { new: true }
      )
        .select('-passwordHash')
        .lean();
      if (!updated) throw new NotFoundError('User not found');
      await logAudit(req.user.sub, 'USER_ROLE_UPDATED', 'auth_user', req, {
        targetUserId: req.params.id,
        nextRole,
      });
      sendSuccess(res, updated, 'User role updated');
    })
  );

  app.patch(
    '/admin/users/:id/status',
    requireAuth(config.jwtSecret),
    requireRole('SUPER_ADMIN', 'ADMIN'),
    asyncHandler(async (req, res) => {
      const isActive = Boolean(req.body?.isActive);
      const updated = await AuthUser.findByIdAndUpdate(
        req.params.id,
        { $set: { isActive, deactivatedAt: isActive ? null : new Date() } },
        { new: true }
      )
        .select('-passwordHash')
        .lean();
      if (!updated) throw new NotFoundError('User not found');
      await logAudit(req.user.sub, isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED', 'auth_user', req, {
        targetUserId: req.params.id,
      });
      sendSuccess(res, updated, 'User status updated');
    })
  );

  app.get(
    '/admin/audit-logs',
    requireAuth(config.jwtSecret),
    requireRole('SUPER_ADMIN', 'ADMIN'),
    asyncHandler(async (req, res) => {
      const filter = {};
      if (req.query.action) filter.action = String(req.query.action);
      const logs = await AuthAuditEvent.find(filter).sort({ createdAt: -1 }).limit(150).lean();
      sendSuccess(res, logs);
    })
  );

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));

  return { app, config, logger };
}

export async function bootstrapAdminUser(logger) {
  const email = process.env.ADMIN_BOOTSTRAP_EMAIL || 'admin@safetrue.local';
  const password = process.env.ADMIN_BOOTSTRAP_PASSWORD || 'Safetrue@Admin2026';
  const existing = await AuthUser.findOne({ email: email.toLowerCase() });
  if (!existing) {
    const passwordHash = await bcrypt.hash(password, 10);
    await AuthUser.create({
      fullName: 'SAFETRUE Super Administrator',
      email: email.toLowerCase(),
      passwordHash,
      role: 'SUPER_ADMIN',
      isEmailVerified: true,
    });
    logger?.info('admin_bootstrap_created', { email });
  }
}

export async function bootstrapSubmissionsAdminUser(logger) {
  const email = process.env.SUBMISSIONS_ADMIN_EMAIL || 'submissions.admin@safetrue.local';
  const password = process.env.SUBMISSIONS_ADMIN_PASSWORD || 'Safetrue@Submissions2026';
  const existing = await AuthUser.findOne({ email: email.toLowerCase() });
  if (!existing) {
    const passwordHash = await bcrypt.hash(password, 10);
    await AuthUser.create({
      fullName: 'SAFETRUE Submissions Admin',
      email: email.toLowerCase(),
      passwordHash,
      role: 'ADMIN',
      isEmailVerified: true,
    });
    logger?.info('submissions_admin_bootstrap_created', { email });
  }
}
