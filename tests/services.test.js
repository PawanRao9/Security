import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createCatalogApp } from '../services/service-catalog-service/src/app.js';
import { createUserApp } from '../services/user-service/src/app.js';
import { createBookingApp } from '../services/booking-service/src/app.js';

describe('Microservice endpoints & confirmed-data integrity', () => {
  const { app: catalogApp } = createCatalogApp();
  const { app: userApp } = createUserApp();
  const { app: bookingApp } = createBookingApp();

  it('returns all 5 required core services from service-catalog-service', async () => {
    const res = await request(catalogApp).get('/services');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(5);
    const slugs = res.body.data.map((s) => s.slug);
    expect(slugs).toContain('security-guard-services');
    expect(slugs).toContain('cctv-installation-surveillance');
    expect(slugs).toContain('manpower-supply');
    expect(slugs).toContain('dog-squad-services');
    expect(slugs).toContain('advanced-security-solutions');
  });

  it('returns all 10 required industries from service-catalog-service', async () => {
    const res = await request(catalogApp).get('/industries');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(10);
  });

  it('returns confirmed company defaults without invented email or credentials', async () => {
    const res = await request(userApp).get('/config/public');
    expect(res.status).toBe(200);
    expect(res.body.data.companyName).toBe('SAFETRUE Security & Consultancy Pvt. Ltd.');
    expect(res.body.data.phones).toEqual(['9205535973', '8260543220']);
    expect(res.body.data.address.postalCode).toBe('756101');
    expect(res.body.data.email).toBeNull();
    expect(res.body.data.officeHours).toBeNull();
    expect(res.body.data.registrations).toEqual([]);
    expect(res.body.data.testimonials).toEqual([]);
  });

  it('rejects invalid contact inquiry payload with 422 validation error', async () => {
    const res = await request(bookingApp).post('/inquiries').send({
      fullName: 'A',
      phone: '123',
      message: 'hi',
    });
    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('protects admin analytics endpoint with 401 when unauthenticated', async () => {
    const res = await request(bookingApp).get('/analytics/summary');
    expect(res.status).toBe(401);
  });
});
