import crypto from 'node:crypto';
import { NotFoundError, ValidationError } from './errors.js';

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function sendSuccess(res, data = null, message = 'OK', statusCode = 200, meta = undefined) {
  const payload = {
    success: true,
    message,
    data,
  };
  if (meta) payload.meta = meta;
  return res.status(statusCode).json(payload);
}

export function sendCreated(res, data = null, message = 'Created') {
  return sendSuccess(res, data, message, 201);
}

export function requestContextMiddleware(serviceName, logger) {
  return (req, res, next) => {
    const correlationId = req.headers['x-correlation-id'] || crypto.randomUUID();
    req.correlationId = correlationId;
    res.setHeader('x-correlation-id', correlationId);

    const start = Date.now();
    res.on('finish', () => {
      if (logger) {
        logger.info('http_request', {
          correlationId,
          service: serviceName,
          method: req.method,
          path: req.originalUrl,
          statusCode: res.statusCode,
          durationMs: Date.now() - start,
        });
      }
    });
    next();
  };
}

export function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new ValidationError('Request validation failed', issues));
    }
    req.validatedBody = parsed.data;
    return next();
  };
}

export function notFoundHandler(req, _res, next) {
  next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`));
}

export function createErrorHandler(logger) {
  return (err, req, res, _next) => {
    const statusCode = err.statusCode || 500;
    const code = err.code || 'INTERNAL_ERROR';
    const message = err.isOperational ? err.message : 'An unexpected server error occurred';

    if (logger) {
      logger.error('request_error', {
        correlationId: req?.correlationId,
        statusCode,
        code,
        error: err.message,
        stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined,
      });
    }

    res.status(statusCode).json({
      success: false,
      error: {
        code,
        message,
        details: err.details || null,
      },
      correlationId: req?.correlationId || null,
    });
  };
}
