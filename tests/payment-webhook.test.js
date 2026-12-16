import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { signAccessToken } from '../packages/shared/src/auth.js';
import { createPaymentApp } from '../services/payment-service/src/app.js';
import { createRazorpayProvider } from '../services/payment-service/src/providers/razorpayProvider.js';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/safetrue_test_payments';
const JWT_SECRET = 'test-payment-secret';
const KEY_SECRET = 'test_rzp_key_secret';
const WEBHOOK_SECRET = 'test_rzp_webhook_secret';

describe('Phase 2 Payment Signature, Webhook Idempotency, PDF Invoice & Refunds', () => {
  let app;
  let customerToken;
  let financeToken;
  let bookingStatusUpdates = [];

  beforeAll(async () => {
    await mongoose.connect(MONGO_URI);
    await mongoose.connection.dropDatabase();

    const provider = createRazorpayProvider({
      keyId: 'rzp_test_unit',
      keySecret: KEY_SECRET,
      webhookSecret: WEBHOOK_SECRET,
      mode: 'sandbox',
    });

    app = createPaymentApp({
      jwtSecret: JWT_SECRET,
      notificationServiceUrl: null,
      paymentProvider: provider,
      fetchQuotation: async (quotationId) => ({
        quotation: {
          _id: quotationId,
          bookingId: 'bk-101',
          customerId: 'cust-1',
          quotationNumber: 'QT-101',
          baseAmount: 20000,
          serviceCharges: 0,
          taxAmount: 3600,
          discountAmount: 0,
          totalAmount: 23600,
          currency: 'INR',
          status: 'ACCEPTED',
          snapshot: {
            lineItems: [{ description: 'Security Guard Services', quantity: 1, unitPrice: 20000 }],
          },
        },
        booking: {
          _id: 'bk-101',
          referenceCode: 'BK-101',
          customerName: 'Ramesh Dash',
          customerEmail: 'ramesh@example.com',
        },
      }),
      syncBookingPayment: async (bookingId, body) => {
        bookingStatusUpdates.push({ bookingId, body });
      },
    }).app;

    customerToken = signAccessToken(
      { sub: 'cust-1', email: 'ramesh@example.com', role: 'CUSTOMER', fullName: 'Ramesh Dash' },
      JWT_SECRET
    );
    financeToken = signAccessToken(
      { sub: 'fin-1', email: 'finance@safetrue.local', role: 'FINANCE_MANAGER', fullName: 'Finance' },
      JWT_SECRET
    );
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('computes amount server-side, verifies HMAC signature, processes idempotent webhook, serves PDF invoice, and processes refund', async () => {
    // 1. Create order (ignores any frontend amount)
    const orderRes = await request(app)
      .post('/orders')
      .set('authorization', `Bearer ${customerToken}`)
      .send({ bookingId: 'bk-101', quotationId: 'qt-101', amount: 1 });

    expect(orderRes.status).toBe(201);
    expect(orderRes.body.data.amount).toBe(23600);
    expect(orderRes.body.data.amountPaise).toBe(2360000);
    const { paymentId, orderId } = orderRes.body.data;

    // 2. Tampered signature must fail
    const badVerify = await request(app)
      .post('/verify')
      .set('authorization', `Bearer ${customerToken}`)
      .send({
        paymentId,
        razorpayOrderId: orderId,
        razorpayPaymentId: 'pay_sbx_123',
        razorpaySignature: 'invalid_sig',
      });
    expect(badVerify.status).toBe(400);

    // Reset order for valid signature test
    const order2Res = await request(app)
      .post('/orders')
      .set('authorization', `Bearer ${customerToken}`)
      .send({ bookingId: 'bk-101', quotationId: 'qt-101' });
    const payment2Id = order2Res.body.data.paymentId;
    const order2Id = order2Res.body.data.orderId;
    const rzpPayId = 'pay_sbx_valid_001';
    const validSig = crypto.createHmac('sha256', KEY_SECRET).update(`${order2Id}|${rzpPayId}`).digest('hex');

    const verifyRes = await request(app)
      .post('/verify')
      .set('authorization', `Bearer ${customerToken}`)
      .send({
        paymentId: payment2Id,
        razorpayOrderId: order2Id,
        razorpayPaymentId: rzpPayId,
        razorpaySignature: validSig,
        method: 'upi',
      });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.payment.status).toBe('AUTHORIZED');
    expect(verifyRes.body.data.awaitingWebhookConfirmation).toBe(true);

    // 3. Verified Razorpay webhook settles CAPTURED + generates Invoice
    const webhookBody = JSON.stringify({
      event: 'payment.captured',
      event_id: 'evt_sbx_001',
      payload: {
        payment: {
          entity: { id: rzpPayId, order_id: order2Id, method: 'upi' },
        },
      },
    });
    const webhookSig = crypto.createHmac('sha256', WEBHOOK_SECRET).update(webhookBody).digest('hex');

    const wh1 = await request(app)
      .post('/webhooks/razorpay')
      .set('content-type', 'application/json')
      .set('x-razorpay-signature', webhookSig)
      .set('x-razorpay-event-id', 'evt_sbx_001')
      .send(webhookBody);
    expect(wh1.status).toBe(200);
    expect(wh1.body.data.status).toBe('CAPTURED');
    expect(bookingStatusUpdates.length).toBe(1);

    // 4. Duplicate webhook must be ignored idempotently
    const whDup = await request(app)
      .post('/webhooks/razorpay')
      .set('content-type', 'application/json')
      .set('x-razorpay-signature', webhookSig)
      .set('x-razorpay-event-id', 'evt_sbx_001')
      .send(webhookBody);
    expect(whDup.status).toBe(200);
    expect(whDup.body.data.duplicate).toBe(true);
    expect(bookingStatusUpdates.length).toBe(1);

    // 5. Invoice & PDF download
    const invList = await request(app)
      .get('/invoices/my')
      .set('authorization', `Bearer ${customerToken}`);
    expect(invList.status).toBe(200);
    expect(invList.body.data).toHaveLength(1);
    const invoiceId = invList.body.data[0]._id;

    const pdfRes = await request(app)
      .get(`/invoices/${invoiceId}/pdf`)
      .set('authorization', `Bearer ${customerToken}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');

    // 6. Customer requests refund -> Finance Manager approves
    const rfdReq = await request(app)
      .post('/refunds/request')
      .set('authorization', `Bearer ${customerToken}`)
      .send({ paymentId: payment2Id, reason: 'Schedule postponed by client.' });
    expect(rfdReq.status).toBe(201);
    const refundId = rfdReq.body.data._id;

    const rfdApprove = await request(app)
      .post(`/admin/refunds/${refundId}/approve`)
      .set('authorization', `Bearer ${financeToken}`)
      .send({ decision: 'APPROVE', note: 'Approved per policy' });
    expect(rfdApprove.status).toBe(200);
    expect(rfdApprove.body.data.status).toBe('PROCESSED');
  });
});
