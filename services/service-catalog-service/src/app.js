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
import { createLogger, getServiceConfig } from '@safetrue/config';
import { serviceAdminSchema } from '@safetrue/validation';
import { FaqItem, IndustryItem, JobOpening, ServiceItem } from './models/CatalogModels.js';
import { DEFAULT_FAQS, DEFAULT_INDUSTRIES, DEFAULT_JOBS, DEFAULT_SERVICES } from './seed/catalogData.js';

export async function seedCatalogIfEmpty(logger) {
  const serviceCount = await ServiceItem.countDocuments();
  if (serviceCount === 0) {
    await ServiceItem.insertMany(DEFAULT_SERVICES);
    logger?.info('catalog_services_seeded', { count: DEFAULT_SERVICES.length });
  }
  const industryCount = await IndustryItem.countDocuments();
  if (industryCount === 0) {
    await IndustryItem.insertMany(DEFAULT_INDUSTRIES);
    logger?.info('catalog_industries_seeded', { count: DEFAULT_INDUSTRIES.length });
  }
  const faqCount = await FaqItem.countDocuments();
  if (faqCount === 0) {
    await FaqItem.insertMany(DEFAULT_FAQS);
    logger?.info('catalog_faqs_seeded', { count: DEFAULT_FAQS.length });
  }
  const jobCount = await JobOpening.countDocuments();
  if (jobCount === 0) {
    await JobOpening.insertMany(DEFAULT_JOBS);
    logger?.info('catalog_jobs_seeded', { count: DEFAULT_JOBS.length });
  }
}

export function createCatalogApp(overrides = {}) {
  const config = { ...getServiceConfig('catalog-service', 5003), ...overrides };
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
    '/services',
    asyncHandler(async (req, res) => {
      const dbUp = getDatabaseHealth().status === 'up';
      const { category, search, includeInactive } = req.query;
      const filter = includeInactive === 'true' ? {} : { isActive: true };
      let items = dbUp ? await ServiceItem.find(filter).sort({ order: 1 }).lean() : DEFAULT_SERVICES;

      if (category && category !== 'all') {
        items = items.filter((s) => s.category.toLowerCase() === String(category).toLowerCase());
      }
      if (search) {
        const q = String(search).toLowerCase();
        items = items.filter(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.shortDescription.toLowerCase().includes(q) ||
            s.industriesServed.some((ind) => ind.toLowerCase().includes(q))
        );
      }

      sendSuccess(res, items);
    })
  );

  app.get(
    '/services/:slug',
    asyncHandler(async (req, res) => {
      const dbUp = getDatabaseHealth().status === 'up';
      const item = dbUp
        ? await ServiceItem.findOne({ slug: req.params.slug, isActive: true }).lean()
        : DEFAULT_SERVICES.find((s) => s.slug === req.params.slug);

      if (!item) {
        throw new NotFoundError('Service not found');
      }
      sendSuccess(res, item);
    })
  );

  app.get(
    '/industries',
    asyncHandler(async (_req, res) => {
      const dbUp = getDatabaseHealth().status === 'up';
      const items = dbUp ? await IndustryItem.find().sort({ order: 1 }).lean() : DEFAULT_INDUSTRIES;
      sendSuccess(res, items);
    })
  );

  app.get(
    '/faqs',
    asyncHandler(async (req, res) => {
      const dbUp = getDatabaseHealth().status === 'up';
      let items = dbUp ? await FaqItem.find().sort({ order: 1 }).lean() : DEFAULT_FAQS;
      if (req.query.category && req.query.category !== 'all') {
        items = items.filter((f) => f.category.toLowerCase() === String(req.query.category).toLowerCase());
      }
      sendSuccess(res, items);
    })
  );

  app.get(
    '/careers',
    asyncHandler(async (req, res) => {
      const dbUp = getDatabaseHealth().status === 'up';
      const filter = req.query.includeClosed === 'true' ? {} : { isOpen: true };
      const items = dbUp ? await JobOpening.find(filter).lean() : DEFAULT_JOBS;
      sendSuccess(res, items);
    })
  );

  // ==========================================================
  // PHASE 3: ADMIN SERVICE, FAQ & CAREER MANAGEMENT
  // ==========================================================
  app.post(
    '/admin/services',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    validateBody(serviceAdminSchema),
    asyncHandler(async (req, res) => {
      const existing = await ServiceItem.findOne({ slug: req.validatedBody.slug });
      if (existing) throw new ConflictError('A service with this slug already exists');
      const created = await ServiceItem.create(req.validatedBody);
      sendCreated(res, created, 'Service created');
    })
  );

  app.patch(
    '/admin/services/:id',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    validateBody(serviceAdminSchema.partial()),
    asyncHandler(async (req, res) => {
      const updated = await ServiceItem.findByIdAndUpdate(
        req.params.id,
        { $set: req.validatedBody },
        { new: true }
      ).lean();
      if (!updated) throw new NotFoundError('Service not found');
      sendSuccess(res, updated, 'Service updated');
    })
  );

  app.delete(
    '/admin/services/:id',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN'),
    asyncHandler(async (req, res) => {
      const archived = await ServiceItem.findByIdAndUpdate(
        req.params.id,
        { $set: { isActive: false } },
        { new: true }
      ).lean();
      if (!archived) throw new NotFoundError('Service not found');
      sendSuccess(res, archived, 'Service archived');
    })
  );

  app.post(
    '/admin/faqs',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    asyncHandler(async (req, res) => {
      const { category, question, answer, order = 0 } = req.body || {};
      const created = await FaqItem.create({ category, question, answer, order });
      sendCreated(res, created, 'FAQ created');
    })
  );

  app.delete(
    '/admin/faqs/:id',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    asyncHandler(async (req, res) => {
      const removed = await FaqItem.findByIdAndDelete(req.params.id).lean();
      if (!removed) throw new NotFoundError('FAQ not found');
      sendSuccess(res, null, 'FAQ deleted');
    })
  );

  app.post(
    '/admin/careers',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    asyncHandler(async (req, res) => {
      const created = await JobOpening.create(req.body);
      sendCreated(res, created, 'Job opening created');
    })
  );

  app.patch(
    '/admin/careers/:id',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    asyncHandler(async (req, res) => {
      const updated = await JobOpening.findByIdAndUpdate(
        req.params.id,
        { $set: req.body },
        { new: true }
      ).lean();
      if (!updated) throw new NotFoundError('Job opening not found');
      sendSuccess(res, updated, 'Job opening updated');
    })
  );

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));

  return { app, config, logger };
}
