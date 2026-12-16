import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import {
  asyncHandler,
  createErrorHandler,
  notFoundHandler,
  requestContextMiddleware,
  sendSuccess,
  ServiceUnavailableError,
} from '@safetrue/shared';
import { createLogger, getServiceConfig } from '@safetrue/config';

export function createGatewayApp(overrides = {}) {
  const baseConfig = getServiceConfig('api-gateway', 5000);
  const config = {
    ...baseConfig,
    services: {
      auth: process.env.AUTH_SERVICE_URL || 'http://localhost:5001',
      users: process.env.USER_SERVICE_URL || 'http://localhost:5002',
      catalog: process.env.CATALOG_SERVICE_URL || 'http://localhost:5003',
      bookings: process.env.BOOKING_SERVICE_URL || 'http://localhost:5004',
      notifications: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:5005',
      payments: process.env.PAYMENT_SERVICE_URL || 'http://localhost:5006',
      ...(overrides.services || {}),
    },
    ...overrides,
  };

  const logger = createLogger('api-gateway');
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins, credentials: true }));
  app.use(
    express.json({
      limit: '2mb',
      verify: (req, _res, buf) => {
        req.rawBody = buf.toString('utf8');
      },
    })
  );
  app.use(requestContextMiddleware('api-gateway', logger));

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api', apiLimiter);

  const forwardTo = (targetBaseUrl, stripPrefix) =>
    asyncHandler(async (req, res) => {
      const targetPath = req.originalUrl.replace(stripPrefix, '') || '/';
      const url = `${targetBaseUrl}${targetPath.startsWith('/') ? targetPath : `/${targetPath}`}`;

      const headers = {
        'x-correlation-id': req.correlationId,
      };
      if (req.headers.authorization) headers.authorization = req.headers.authorization;
      if (req.headers.cookie) headers.cookie = req.headers.cookie;
      if (req.headers['content-type']) headers['content-type'] = req.headers['content-type'];
      if (req.headers['x-razorpay-signature']) headers['x-razorpay-signature'] = req.headers['x-razorpay-signature'];
      if (req.headers['x-razorpay-event-id']) headers['x-razorpay-event-id'] = req.headers['x-razorpay-event-id'];

      const hasBody = !['GET', 'HEAD'].includes(req.method);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);

      let upstream;
      try {
        upstream = await fetch(url, {
          method: req.method,
          headers,
          body: hasBody ? req.rawBody || JSON.stringify(req.body ?? {}) : undefined,
          signal: controller.signal,
        });
      } catch (err) {
        clearTimeout(timeout);
        logger.error('gateway_upstream_error', { url, error: err.message, correlationId: req.correlationId });
        throw new ServiceUnavailableError('Requested service is temporarily unavailable');
      }
      clearTimeout(timeout);

      const setCookie = upstream.headers.get('set-cookie');
      if (setCookie) res.setHeader('set-cookie', setCookie);

      const contentType = upstream.headers.get('content-type') || '';
      if (contentType.includes('application/pdf')) {
        const disposition = upstream.headers.get('content-disposition');
        if (disposition) res.setHeader('content-disposition', disposition);
        res.setHeader('content-type', 'application/pdf');
        const arr = Buffer.from(await upstream.arrayBuffer());
        return res.status(upstream.status).send(arr);
      }
      if (contentType.includes('text/csv')) {
        const disposition = upstream.headers.get('content-disposition');
        if (disposition) res.setHeader('content-disposition', disposition);
        res.setHeader('content-type', 'text/csv');
        const text = await upstream.text();
        return res.status(upstream.status).send(text);
      }
      if (contentType.includes('application/json')) {
        const json = await upstream.json();
        return res.status(upstream.status).json(json);
      }
      const text = await upstream.text();
      return res.status(upstream.status).send(text);
    });

  app.get(
    '/health',
    asyncHandler(async (_req, res) => {
      const checks = await Promise.all(
        Object.entries(config.services).map(async ([name, baseUrl]) => {
          const started = Date.now();
          try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 2000);
            const r = await fetch(`${baseUrl}/health`, { signal: controller.signal });
            clearTimeout(timer);
            const body = await r.json().catch(() => ({}));
            return [name, { status: r.ok ? 'up' : 'degraded', latencyMs: Date.now() - started, details: body.data || null }];
          } catch (err) {
            return [name, { status: 'down', latencyMs: Date.now() - started, error: err.message }];
          }
        })
      );

      const downstream = Object.fromEntries(checks);
      const anyDown = Object.values(downstream).some((s) => s.status === 'down');
      sendSuccess(res, {
        gateway: 'up',
        status: anyDown ? 'degraded' : 'healthy',
        timestamp: new Date().toISOString(),
        services: downstream,
      });
    })
  );

  // Versioned REST API Routes (/api/v1/*)
  app.use('/api/v1/auth', forwardTo(config.services.auth, '/api/v1/auth'));

  app.use('/api/v1/config', forwardTo(config.services.users, '/api/v1'));
  app.use('/api/v1/users', forwardTo(config.services.users, '/api/v1/users'));
  app.use('/api/v1/profile', forwardTo(config.services.users, '/api/v1'));
  app.use('/api/v1/addresses', forwardTo(config.services.users, '/api/v1'));
  app.use('/api/v1/preferences', forwardTo(config.services.users, '/api/v1'));
  app.use('/api/v1/reviews', forwardTo(config.services.users, '/api/v1'));
  app.use('/api/v1/employees', forwardTo(config.services.users, '/api/v1'));
  app.use('/api/v1/admin/customers', forwardTo(config.services.users, '/api/v1'));

  app.use('/api/v1/catalog', forwardTo(config.services.catalog, '/api/v1/catalog'));
  app.use('/api/v1/admin/services', forwardTo(config.services.catalog, '/api/v1'));
  app.use('/api/v1/admin/faqs', forwardTo(config.services.catalog, '/api/v1'));
  app.use('/api/v1/admin/careers', forwardTo(config.services.catalog, '/api/v1'));

  app.use('/api/v1/inquiries', forwardTo(config.services.bookings, '/api/v1'));
  app.use('/api/v1/quotes', forwardTo(config.services.bookings, '/api/v1'));
  app.use('/api/v1/careers', forwardTo(config.services.bookings, '/api/v1'));
  app.use('/api/v1/analytics', forwardTo(config.services.bookings, '/api/v1'));
  app.use('/api/v1/bookings', forwardTo(config.services.bookings, '/api/v1'));
  app.use('/api/v1/quotations', forwardTo(config.services.bookings, '/api/v1'));
  app.use('/api/v1/tickets', forwardTo(config.services.bookings, '/api/v1'));
  app.use('/api/v1/shifts', forwardTo(config.services.bookings, '/api/v1'));
  app.use('/api/v1/attendance', forwardTo(config.services.bookings, '/api/v1'));
  app.use('/api/v1/leaves', forwardTo(config.services.bookings, '/api/v1'));
  app.use('/api/v1/admin/bookings', forwardTo(config.services.bookings, '/api/v1'));
  app.use('/api/v1/admin/quotations', forwardTo(config.services.bookings, '/api/v1'));
  app.use('/api/v1/admin/tickets', forwardTo(config.services.bookings, '/api/v1'));
  app.use('/api/v1/admin/shifts', forwardTo(config.services.bookings, '/api/v1'));
  app.use('/api/v1/admin/attendance', forwardTo(config.services.bookings, '/api/v1'));
  app.use('/api/v1/admin/leaves', forwardTo(config.services.bookings, '/api/v1'));
  app.use('/api/v1/admin/user-submissions', forwardTo(config.services.bookings, '/api/v1'));

  app.use('/api/v1/payments/my', forwardTo(config.services.payments, '/api/v1'));
  app.use('/api/v1/payments', forwardTo(config.services.payments, '/api/v1/payments'));
  app.use('/api/v1/invoices', forwardTo(config.services.payments, '/api/v1'));
  app.use('/api/v1/refunds', forwardTo(config.services.payments, '/api/v1'));
  app.use('/api/v1/admin/payments', forwardTo(config.services.payments, '/api/v1'));
  app.use('/api/v1/admin/refunds', forwardTo(config.services.payments, '/api/v1'));
  app.use('/api/v1/admin/analytics', forwardTo(config.services.payments, '/api/v1'));

  app.use('/api/v1/notifications', forwardTo(config.services.notifications, '/api/v1/notifications'));

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));

  return { app, config, logger };
}
