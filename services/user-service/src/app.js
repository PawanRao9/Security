import crypto from 'node:crypto';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import {
  asyncHandler,
  ConflictError,
  createErrorHandler,
  getDatabaseHealth,
  notFoundHandler,
  NotFoundError,
  requestContextMiddleware,
  requireAuth,
  requireRole,
  sendCreated,
  sendSuccess,
  validateBody,
} from '@safetrue/shared';
import { companyProfileDefaults, createLogger, getServiceConfig } from '@safetrue/config';
import { AVAILABILITY_STATUSES } from '@safetrue/config/constants';
import {
  addressSchema,
  employeeCreateSchema,
  employeeUpdateSchema,
  preferencesSchema,
  profileUpdateSchema,
  reviewSchema,
  siteConfigUpdateSchema,
} from '@safetrue/validation';
import { SiteConfig } from './models/SiteConfig.js';
import {
  CustomerAddress,
  CustomerPreference,
  CustomerProfile,
  ServiceReview,
} from './models/CustomerModels.js';
import { CustomerAdminNote, EmployeeProfile } from './models/EmployeeModels.js';

function makeEmpCode() {
  return `EMP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export function createUserApp(overrides = {}) {
  const config = { ...getServiceConfig('user-service', 5002), ...overrides };
  const logger = createLogger(config.serviceName);
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(requestContextMiddleware(config.serviceName, logger));

  app.get('/health', (_req, res) => {
    const db = getDatabaseHealth();
    sendSuccess(res, {
      service: config.serviceName,
      status: db.status === 'up' ? 'healthy' : 'degraded',
      database: db,
      uptimeSeconds: Math.round(process.uptime()),
    });
  });

  app.get(
    '/config/public',
    asyncHandler(async (_req, res) => {
      const dbHealth = getDatabaseHealth();
      if (dbHealth.status !== 'up') {
        return sendSuccess(res, companyProfileDefaults, 'Default confirmed company configuration');
      }

      let profile = await SiteConfig.findOne({ key: 'public_profile' }).lean();
      if (!profile) {
        profile = await SiteConfig.create({ key: 'public_profile', ...companyProfileDefaults });
      }
      return sendSuccess(res, profile);
    })
  );

  app.patch(
    '/config/public',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN'),
    validateBody(siteConfigUpdateSchema),
    asyncHandler(async (req, res) => {
      const updated = await SiteConfig.findOneAndUpdate(
        { key: 'public_profile' },
        { $set: req.validatedBody },
        { new: true, upsert: true }
      ).lean();

      logger.info('public_config_updated', { adminEmail: req.user.email });
      sendSuccess(res, updated, 'Company configuration updated');
    })
  );

  // ==========================================================
  // CUSTOMER PROFILE, ADDRESSES, PREFERENCES, REVIEWS
  // ==========================================================
  app.get(
    '/profile',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      let profile = await CustomerProfile.findOne({ userId: req.user.sub }).lean();
      if (!profile) {
        profile = await CustomerProfile.create({
          userId: req.user.sub,
          email: req.user.email,
          fullName: req.user.fullName || 'Customer',
        });
      }
      sendSuccess(res, profile);
    })
  );

  app.put(
    '/profile',
    requireAuth(config.jwtSecret),
    validateBody(profileUpdateSchema),
    asyncHandler(async (req, res) => {
      const updated = await CustomerProfile.findOneAndUpdate(
        { userId: req.user.sub },
        { $set: { ...req.validatedBody, email: req.user.email } },
        { new: true, upsert: true }
      ).lean();
      sendSuccess(res, updated, 'Profile updated');
    })
  );

  app.get(
    '/addresses',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const items = await CustomerAddress.find({ userId: req.user.sub })
        .sort({ isDefault: -1, createdAt: -1 })
        .lean();
      sendSuccess(res, items);
    })
  );

  app.post(
    '/addresses',
    requireAuth(config.jwtSecret),
    validateBody(addressSchema),
    asyncHandler(async (req, res) => {
      if (req.validatedBody.isDefault) {
        await CustomerAddress.updateMany({ userId: req.user.sub }, { $set: { isDefault: false } });
      }
      const created = await CustomerAddress.create({
        userId: req.user.sub,
        ...req.validatedBody,
      });
      sendCreated(res, created, 'Address added');
    })
  );

  app.patch(
    '/addresses/:id',
    requireAuth(config.jwtSecret),
    validateBody(addressSchema.partial()),
    asyncHandler(async (req, res) => {
      if (req.validatedBody.isDefault) {
        await CustomerAddress.updateMany({ userId: req.user.sub }, { $set: { isDefault: false } });
      }
      const updated = await CustomerAddress.findOneAndUpdate(
        { _id: req.params.id, userId: req.user.sub },
        { $set: req.validatedBody },
        { new: true }
      ).lean();
      if (!updated) throw new NotFoundError('Address not found');
      sendSuccess(res, updated, 'Address updated');
    })
  );

  app.delete(
    '/addresses/:id',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const removed = await CustomerAddress.findOneAndDelete({
        _id: req.params.id,
        userId: req.user.sub,
      }).lean();
      if (!removed) throw new NotFoundError('Address not found');
      sendSuccess(res, null, 'Address removed');
    })
  );

  app.get(
    '/preferences',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      let prefs = await CustomerPreference.findOne({ userId: req.user.sub }).lean();
      if (!prefs) {
        prefs = await CustomerPreference.create({ userId: req.user.sub });
      }
      sendSuccess(res, prefs);
    })
  );

  app.put(
    '/preferences',
    requireAuth(config.jwtSecret),
    validateBody(preferencesSchema),
    asyncHandler(async (req, res) => {
      const updated = await CustomerPreference.findOneAndUpdate(
        { userId: req.user.sub },
        { $set: req.validatedBody },
        { new: true, upsert: true }
      ).lean();
      sendSuccess(res, updated, 'Preferences saved');
    })
  );

  app.get(
    '/reviews',
    asyncHandler(async (req, res) => {
      const filter = { isVerified: true };
      if (req.query.serviceSlug) filter.serviceSlug = String(req.query.serviceSlug);
      const items = await ServiceReview.find(filter).sort({ createdAt: -1 }).limit(50).lean();
      sendSuccess(res, items);
    })
  );

  app.get(
    '/reviews/my',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const items = await ServiceReview.find({ userId: req.user.sub }).sort({ createdAt: -1 }).lean();
      sendSuccess(res, items);
    })
  );

  app.post(
    '/reviews',
    requireAuth(config.jwtSecret),
    validateBody(reviewSchema),
    asyncHandler(async (req, res) => {
      const created = await ServiceReview.create({
        userId: req.user.sub,
        authorName: req.user.fullName || 'Verified Customer',
        ...req.validatedBody,
        isVerified: false,
      });
      sendCreated(res, created, 'Review submitted for verification');
    })
  );

  app.patch(
    '/reviews/:id/verify',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'MANAGER', 'SUPER_ADMIN'),
    asyncHandler(async (req, res) => {
      const updated = await ServiceReview.findByIdAndUpdate(
        req.params.id,
        { $set: { isVerified: Boolean(req.body?.isVerified ?? true) } },
        { new: true }
      ).lean();
      if (!updated) throw new NotFoundError('Review not found');
      sendSuccess(res, updated, 'Review verification updated');
    })
  );

  // ==========================================================
  // PHASE 3: ADMIN CUSTOMER MANAGEMENT
  // ==========================================================
  app.get(
    '/admin/customers',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER', 'SUPPORT_AGENT'),
    asyncHandler(async (req, res) => {
      const q = String(req.query.search || '').trim();
      const filter = q
        ? {
            $or: [
              { fullName: { $regex: q, $options: 'i' } },
              { email: { $regex: q, $options: 'i' } },
              { organization: { $regex: q, $options: 'i' } },
            ],
          }
        : {};
      const items = await CustomerProfile.find(filter).sort({ createdAt: -1 }).limit(100).lean();
      sendSuccess(res, items);
    })
  );

  app.get(
    '/admin/customers/:userId',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER', 'SUPPORT_AGENT'),
    asyncHandler(async (req, res) => {
      const profile = await CustomerProfile.findOne({ userId: req.params.userId }).lean();
      if (!profile) throw new NotFoundError('Customer profile not found');
      const [addresses, notes] = await Promise.all([
        CustomerAddress.find({ userId: req.params.userId }).lean(),
        CustomerAdminNote.find({ customerUserId: req.params.userId }).sort({ createdAt: -1 }).lean(),
      ]);
      sendSuccess(res, { profile, addresses, notes });
    })
  );

  app.post(
    '/admin/customers/:userId/notes',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER', 'SUPPORT_AGENT'),
    asyncHandler(async (req, res) => {
      const noteText = String(req.body?.note || '').trim();
      if (noteText.length < 3) throw new NotFoundError('Note must be at least 3 characters');
      const created = await CustomerAdminNote.create({
        customerUserId: req.params.userId,
        authorId: req.user.sub,
        authorEmail: req.user.email,
        note: noteText,
      });
      sendCreated(res, created, 'Customer note added');
    })
  );

  // ==========================================================
  // PHASE 3: EMPLOYEE MANAGEMENT & SELF-SERVICE PROFILE
  // ==========================================================
  app.get(
    '/employees/me',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const emp = await EmployeeProfile.findOne({
        $or: [{ userId: req.user.sub }, { email: req.user.email.toLowerCase() }],
      }).lean();
      if (!emp) throw new NotFoundError('Employee profile not found');
      sendSuccess(res, emp);
    })
  );

  app.patch(
    '/employees/me/availability',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const status = String(req.body?.availabilityStatus || '').toUpperCase();
      if (!AVAILABILITY_STATUSES.includes(status)) {
        throw new NotFoundError('Invalid availability status');
      }
      const updated = await EmployeeProfile.findOneAndUpdate(
        { $or: [{ userId: req.user.sub }, { email: req.user.email.toLowerCase() }] },
        { $set: { availabilityStatus: status } },
        { new: true }
      ).lean();
      if (!updated) throw new NotFoundError('Employee profile not found');
      sendSuccess(res, updated, 'Availability updated');
    })
  );

  app.get(
    '/employees',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    asyncHandler(async (req, res) => {
      const filter = {};
      if (req.query.status) filter.employmentStatus = String(req.query.status);
      if (req.query.availability) filter.availabilityStatus = String(req.query.availability);
      if (req.query.search) {
        const q = String(req.query.search).trim();
        filter.$or = [
          { fullName: { $regex: q, $options: 'i' } },
          { employeeCode: { $regex: q, $options: 'i' } },
          { designation: { $regex: q, $options: 'i' } },
        ];
      }
      const items = await EmployeeProfile.find(filter).sort({ createdAt: -1 }).limit(100).lean();
      sendSuccess(res, items);
    })
  );

  app.post(
    '/employees',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    validateBody(employeeCreateSchema),
    asyncHandler(async (req, res) => {
      const existing = await EmployeeProfile.findOne({ email: req.validatedBody.email.toLowerCase() });
      if (existing) throw new ConflictError('An employee with this email already exists');

      const emp = await EmployeeProfile.create({
        employeeCode: makeEmpCode(),
        ...req.validatedBody,
        email: req.validatedBody.email.toLowerCase(),
      });
      sendCreated(res, emp, 'Employee created');
    })
  );

  app.get(
    '/employees/:id',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    asyncHandler(async (req, res) => {
      const emp = await EmployeeProfile.findById(req.params.id).lean();
      if (!emp) throw new NotFoundError('Employee not found');
      sendSuccess(res, emp);
    })
  );

  app.patch(
    '/employees/:id',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    validateBody(employeeUpdateSchema),
    asyncHandler(async (req, res) => {
      const updated = await EmployeeProfile.findByIdAndUpdate(
        req.params.id,
        { $set: req.validatedBody },
        { new: true }
      ).lean();
      if (!updated) throw new NotFoundError('Employee not found');
      sendSuccess(res, updated, 'Employee updated');
    })
  );

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));

  return { app, config, logger };
}
