import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import request from 'supertest';
import { signAccessToken } from '../packages/shared/src/auth.js';
import { createBookingApp } from '../services/booking-service/src/app.js';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/safetrue_test_bookings';
const JWT_SECRET = 'test-booking-secret';

describe('Phase 2 Booking State Machine & Immutable Quotations', () => {
  let app;
  let customerToken;
  let adminToken;
  let otherCustomerToken;

  beforeAll(async () => {
    await mongoose.connect(MONGO_URI);
    await mongoose.connection.dropDatabase();
    app = createBookingApp({
      jwtSecret: JWT_SECRET,
      notificationServiceUrl: null,
    }).app;

    customerToken = signAccessToken(
      { sub: 'cust-1', email: 'cust1@example.com', role: 'CUSTOMER', fullName: 'Customer One' },
      JWT_SECRET
    );
    otherCustomerToken = signAccessToken(
      { sub: 'cust-2', email: 'cust2@example.com', role: 'CUSTOMER', fullName: 'Customer Two' },
      JWT_SECRET
    );
    adminToken = signAccessToken(
      { sub: 'admin-1', email: 'admin@safetrue.local', role: 'ADMIN', fullName: 'Admin' },
      JWT_SECRET
    );
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('creates booking, issues immutable quotation, enforces transitions, and blocks cross-customer access', async () => {
    const created = await request(app)
      .post('/bookings')
      .set('authorization', `Bearer ${customerToken}`)
      .send({
        serviceSlug: 'security-guard-services',
        serviceCategory: 'Physical Security',
        requirements: 'Need 4 trained security guards for hospital main gate.',
        personnelCount: 4,
        location: 'Charampa, Bhadrak, Odisha',
        startDate: '2026-12-20',
        expectedDuration: '12 Months',
        shiftRequirement: '24x7',
      });

    expect(created.status).toBe(201);
    const bookingId = created.body.data._id;
    expect(created.body.data.status).toBe('PENDING');

    // Cross-customer isolation
    const forbiddenView = await request(app)
      .get(`/bookings/${bookingId}`)
      .set('authorization', `Bearer ${otherCustomerToken}`);
    expect(forbiddenView.status).toBe(403);

    // Invalid state transition PENDING -> COMPLETED must fail
    const badTransition = await request(app)
      .patch(`/bookings/${bookingId}/status`)
      .set('authorization', `Bearer ${adminToken}`)
      .send({ status: 'COMPLETED' });
    expect(badTransition.status).toBe(400);

    // Admin issues quotation -> moves booking to QUOTE_SENT
    const quoteRes = await request(app)
      .post('/quotations')
      .set('authorization', `Bearer ${adminToken}`)
      .send({
        bookingId,
        baseAmount: 40000,
        serviceCharges: 2000,
        taxRate: 18,
        discountAmount: 2000,
        termsAndConditions: 'Monthly invoicing before 5th of each month.',
        validUntil: '2027-01-15',
      });
    expect(quoteRes.status).toBe(201);
    // (40000 + 2000 - 2000) = 40000 + 18% GST = 47200
    expect(quoteRes.body.data.totalAmount).toBe(47200);
    expect(quoteRes.body.data.snapshot.serviceSlug).toBe('security-guard-services');
    const quotationId = quoteRes.body.data._id;

    // Customer accepts quotation -> moves booking to AWAITING_PAYMENT
    const acceptRes = await request(app)
      .post(`/quotations/${quotationId}/respond`)
      .set('authorization', `Bearer ${customerToken}`)
      .send({ decision: 'ACCEPT' });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.quotation.status).toBe('ACCEPTED');
    expect(acceptRes.body.data.booking.status).toBe('AWAITING_PAYMENT');
  });
});
