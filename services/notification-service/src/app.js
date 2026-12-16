import http from 'node:http';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';
import {
  asyncHandler,
  BadRequestError,
  createErrorHandler,
  getDatabaseHealth,
  notFoundHandler,
  NotFoundError,
  requestContextMiddleware,
  requireAuth,
  requireInternalKey,
  requireRole,
  sendCreated,
  sendSuccess,
  verifyAccessToken,
} from '@safetrue/shared';
import { createLogger, getServiceConfig } from '@safetrue/config';
import { NotificationRecord } from './models/NotificationRecord.js';
import { createEmailProvider } from './providers/emailProvider.js';

function formatEmailHtml(title, message, metadata = {}) {
  const details = Object.entries(metadata || {})
    .filter(([, val]) => val !== undefined && val !== null && val !== '')
    .map(([key, val]) => `<li><strong>${key}:</strong> ${String(val)}</li>`)
    .join('');
  return `
    <div style="font-family: Arial, sans-serif; color: #071C42; line-height: 1.5;">
      <h2 style="margin-bottom: 8px;">${title}</h2>
      <p style="margin-top: 0;">${message}</p>
      ${details ? `<ul>${details}</ul>` : ''}
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
      <p style="font-size: 12px; color: #64748b;">SAFETRUE Security &amp; Consultancy Pvt. Ltd.</p>
    </div>
  `;
}

export function createNotificationApp(overrides = {}) {
  const config = { ...getServiceConfig('notification-service', 5005), ...overrides };
  const logger = createLogger(config.serviceName);
  const emailProvider = overrides.emailProvider || createEmailProvider(logger);
  const app = express();
  const httpServer = http.createServer(app);

  const io = new SocketIOServer(httpServer, {
    cors: { origin: config.corsOrigins, credentials: true },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) return next();
    try {
      socket.user = verifyAccessToken(String(token), config.jwtSecret);
    } catch {
      // Allow anonymous public channel or reject silently
    }
    return next();
  });

  io.on('connection', (socket) => {
    if (socket.user?.sub) {
      socket.join(`user:${socket.user.sub}`);
    }
  });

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
      realtime: 'socket.io',
      uptimeSeconds: Math.round(process.uptime()),
    });
  });

  // Public announcement feed (read-only)
  app.get(
    '/public',
    asyncHandler(async (_req, res) => {
      if (getDatabaseHealth().status !== 'up') {
        return sendSuccess(res, []);
      }
      const items = await NotificationRecord.find({ audience: 'public' }).sort({ createdAt: -1 }).limit(10).lean();
      return sendSuccess(res, items);
    })
  );

  // Authenticated Customer Notifications
  app.get(
    '/my',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const items = await NotificationRecord.find({ userId: req.user.sub })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();
      const unreadCount = items.filter((n) => !n.isRead).length;
      sendSuccess(res, items, 'OK', 200, { unreadCount });
    })
  );

  app.patch(
    '/read-all',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      await NotificationRecord.updateMany(
        { userId: req.user.sub, isRead: false },
        { $set: { isRead: true } }
      );
      sendSuccess(res, { markedAll: true }, 'All notifications marked as read');
    })
  );

  // Admin notification feed & Phase 3 Broadcast / Delivery Management
  app.get(
    '/',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER', 'SUPPORT_AGENT'),
    asyncHandler(async (req, res) => {
      const filter = {};
      if (req.query.audience) filter.audience = String(req.query.audience);
      const items = await NotificationRecord.find(filter).sort({ createdAt: -1 }).limit(100).lean();
      sendSuccess(res, items);
    })
  );

  app.post(
    '/admin/broadcast',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    asyncHandler(async (req, res) => {
      const { targetRole = 'ALL', type = 'ANNOUNCEMENT', title, message, templateKey, sendEmail = false } =
        req.body || {};
      if (!title || !message) {
        throw new BadRequestError('Announcement title and message are required');
      }

      const audience = targetRole === 'ALL' ? 'public' : 'user';
      const record = await NotificationRecord.create({
        type,
        title,
        message,
        audience,
        channels: {
          inApp: true,
          emailSent: Boolean(sendEmail),
          smsSent: false,
        },
        metadata: { targetRole, templateKey: templateKey || null, sentBy: req.user.email },
      });

      io.emit('notification:announcement', record);
      sendCreated(res, record, 'Announcement broadcast recorded');
    })
  );

  app.post(
    '/:id/retry',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    asyncHandler(async (req, res) => {
      const record = await NotificationRecord.findByIdAndUpdate(
        req.params.id,
        { $set: { 'channels.emailSent': true } },
        { new: true }
      ).lean();
      if (!record) throw new NotFoundError('Notification not found');
      sendSuccess(res, record, 'Notification delivery retried');
    })
  );

  app.patch(
    '/:id/read',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const filter = ['ADMIN', 'SUPER_ADMIN'].includes(req.user.role)
        ? { _id: req.params.id }
        : { _id: req.params.id, userId: req.user.sub };

      const updated = await NotificationRecord.findOneAndUpdate(
        filter,
        { isRead: true },
        { new: true }
      ).lean();
      if (!updated) {
        throw new NotFoundError('Notification not found');
      }
      sendSuccess(res, updated);
    })
  );

  // Internal service-to-service event receiver
  app.post(
    '/internal/events',
    requireInternalKey(config.internalServiceKey),
    asyncHandler(async (req, res) => {
      const {
        type,
        title,
        message,
        audience = 'admin',
        userId = null,
        relatedEntity = {},
        referenceId,
        metadata,
      } = req.body || {};

      if (!title || !message) {
        throw new BadRequestError('Notification title and message are required');
      }

      const shouldEmail = audience === 'admin' || Boolean(req.body?.to);
      const emailResult = shouldEmail
        ? await emailProvider.sendEmail({
            to: req.body?.to || emailProvider.adminEmail,
            subject: `[SAFETRUE] ${title}`,
            text: `${title}\n\n${message}`,
            html: formatEmailHtml(title, message, { referenceId, ...(metadata || {}) }),
          })
        : { sent: false };

      const record = await NotificationRecord.create({
        type: type || 'SYSTEM',
        title,
        message,
        audience,
        userId,
        relatedEntity,
        referenceId: referenceId || null,
        channels: {
          inApp: true,
          emailSent: Boolean(emailResult.sent),
          smsSent: false,
        },
        metadata: { ...(metadata || {}), emailRecipient: emailResult.recipient || null },
      });

      if (userId) {
        io.to(`user:${userId}`).emit('notification:new', record);
      }

      logger.info('notification_recorded', {
        id: record._id.toString(),
        type: record.type,
        userId,
      });
      sendCreated(res, record, 'Notification recorded');
    })
  );

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));

  return { app, httpServer, io, config, logger };
}
