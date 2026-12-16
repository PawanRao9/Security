import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import { createGatewayApp } from '../apps/api-gateway/src/app.js';

describe('API Gateway routing & health aggregation', () => {
  let mockCatalogServer;
  let mockCatalogUrl;
  let gatewayApp;

  beforeAll(async () => {
    const mockCatalog = express();
    mockCatalog.get('/health', (_req, res) => {
      res.json({ success: true, data: { service: 'catalog-service', status: 'healthy' } });
    });
    mockCatalog.get('/services', (req, res) => {
      res.json({
        success: true,
        data: [{ slug: 'security-guard-services', correlationId: req.headers['x-correlation-id'] }],
      });
    });

    await new Promise((resolve) => {
      mockCatalogServer = mockCatalog.listen(0, () => {
        const { port } = mockCatalogServer.address();
        mockCatalogUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    gatewayApp = createGatewayApp({
      services: {
        auth: 'http://127.0.0.1:59991',
        users: 'http://127.0.0.1:59992',
        catalog: mockCatalogUrl,
        bookings: 'http://127.0.0.1:59994',
        notifications: 'http://127.0.0.1:59995',
      },
    }).app;
  });

  afterAll(async () => {
    await new Promise((resolve) => mockCatalogServer.close(resolve));
  });

  it('forwards /api/v1/catalog/services to catalog-service with correlation ID', async () => {
    const res = await request(gatewayApp).get('/api/v1/catalog/services');
    expect(res.status).toBe(200);
    expect(res.headers['x-correlation-id']).toBeTruthy();
    expect(res.body.data[0].slug).toBe('security-guard-services');
    expect(res.body.data[0].correlationId).toBe(res.headers['x-correlation-id']);
  });

  it('returns 503 when an upstream microservice is unreachable', async () => {
    const res = await request(gatewayApp).get('/api/v1/auth/me');
    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('SERVICE_UNAVAILABLE');
  });

  it('aggregates downstream service health on GET /health', async () => {
    const res = await request(gatewayApp).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.data.gateway).toBe('up');
    expect(res.body.data.services.catalog.status).toBe('up');
    expect(res.body.data.services.auth.status).toBe('down');
  });
});
