import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import request from 'supertest';
import { signAccessToken } from '../packages/shared/src/auth.js';
import { createNotificationApp } from '../services/notification-service/src/app.js';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/safetrue_test_notifications';
const JWT_SECRET = 'test-notif-secret';
const INTERNAL_KEY = 'test-internal-key';

describe('Phase 2 Notification Center & Read-State API', () => {
  let app;
  let customerToken;

  beforeAll(async () => {
    await mongoose.connect(MONGO_URI);
    await mongoose.connection.dropDatabase();
    app = createNotificationApp({
      jwtSecret: JWT_SECRET,
      internalServiceKey: INTERNAL_KEY,
    }).app;

    customerToken = signAccessToken(
      { sub: 'cust-99', email: 'cust99@example.com', role: 'CUSTOMER', fullName: 'Cust 99' },
      JWT_SECRET
    );
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('records internal notification events and supports mark-read & mark-all-read', async () => {
    const ev1 = await request(app)
      .post('/internal/events')
      .set('x-internal-key', INTERNAL_KEY)
      .send({
        type: 'BOOKING_SUBMITTED',
        title: 'Booking Submitted',
        message: 'Your booking is pending review.',
        audience: 'user',
        userId: 'cust-99',
        relatedEntity: { kind: 'booking', id: 'bk-99' },
      });
    expect(ev1.status).toBe(201);

    await request(app)
      .post('/internal/events')
      .set('x-internal-key', INTERNAL_KEY)
      .send({
        type: 'QUOTATION_GENERATED',
        title: 'Quotation Ready',
        message: 'Quotation QT-99 is ready.',
        audience: 'user',
        userId: 'cust-99',
      });

    const list1 = await request(app)
      .get('/my')
      .set('authorization', `Bearer ${customerToken}`);
    expect(list1.status).toBe(200);
    expect(list1.body.data).toHaveLength(2);
    expect(list1.body.meta.unreadCount).toBe(2);

    const markAll = await request(app)
      .patch('/read-all')
      .set('authorization', `Bearer ${customerToken}`);
    expect(markAll.status).toBe(200);

    const list2 = await request(app)
      .get('/my')
      .set('authorization', `Bearer ${customerToken}`);
    expect(list2.body.meta.unreadCount).toBe(0);
  });
});
