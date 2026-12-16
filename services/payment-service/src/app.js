import crypto from 'node:crypto';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import {
  asyncHandler,
  BadRequestError,
  createErrorHandler,
  ForbiddenError,
  getDatabaseHealth,
  notFoundHandler,
  NotFoundError,
  requestContextMiddleware,
  requireAuth,
  requireRole,
  sendCreated,
  sendSuccess,
  ServiceUnavailableError,
  validateBody,
} from '@safetrue/shared';
import { createLogger, getServiceConfig } from '@safetrue/config';
import {
  paymentOrderSchema,
  paymentVerifySchema,
  refundDecisionSchema,
  refundRequestSchema,
} from '@safetrue/validation';
import { Invoice, PaymentTransaction, RefundRecord, WebhookEvent } from './models/PaymentModels.js';
import { createRazorpayProvider } from './providers/razorpayProvider.js';
import { buildInvoicePdfBuffer } from './utils/invoicePdf.js';

function makeRef(prefix) {
  return `${prefix}-${Date.now().toString().slice(-6)}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

async function notifyService(url, key, payload, correlationId) {
  if (!url) return;
  try {
    await fetch(`${url}/internal/events`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-key': key,
        ...(correlationId ? { 'x-correlation-id': correlationId } : {}),
      },
      body: JSON.stringify(payload),
    });
  } catch {
    // Non-fatal
  }
}

async function fetchQuotationFromBookingService({ bookingServiceUrl, internalServiceKey, quotationId }) {
  const resp = await fetch(`${bookingServiceUrl}/internal/quotations/${quotationId}`, {
    headers: { 'x-internal-key': internalServiceKey },
  });
  if (!resp.ok) {
    if (resp.status === 404) throw new NotFoundError('Quotation not found');
    throw new ServiceUnavailableError('Unable to verify quotation with booking service');
  }
  const json = await resp.json();
  return json.data;
}

async function updateBookingPaymentStatus({ bookingServiceUrl, internalServiceKey, bookingId, body }) {
  try {
    await fetch(`${bookingServiceUrl}/internal/bookings/${bookingId}/payment-status`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-key': internalServiceKey,
      },
      body: JSON.stringify(body),
    });
  } catch {
    // Logged if needed; webhook reconciliation can retry
  }
}

export function createPaymentApp(overrides = {}) {
  const config = {
    ...getServiceConfig('payment-service', 5006),
    bookingServiceUrl: process.env.BOOKING_SERVICE_URL || 'http://localhost:5004',
    notificationServiceUrl: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:5005',
    ...overrides,
  };
  const logger = createLogger(config.serviceName);
  const provider = overrides.paymentProvider || createRazorpayProvider();
  const fetchQuotation =
    overrides.fetchQuotation ||
    ((quotationId) =>
      fetchQuotationFromBookingService({
        bookingServiceUrl: config.bookingServiceUrl,
        internalServiceKey: config.internalServiceKey,
        quotationId,
      }));
  const syncBookingPayment =
    overrides.syncBookingPayment ||
    ((bookingId, body) =>
      updateBookingPaymentStatus({
        bookingServiceUrl: config.bookingServiceUrl,
        internalServiceKey: config.internalServiceKey,
        bookingId,
        body,
      }));

  const app = express();

  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins, credentials: true }));
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        req.rawBody = buf.toString('utf8');
      },
    })
  );
  app.use(requestContextMiddleware(config.serviceName, logger));

  app.get('/health', (_req, res) => {
    const db = getDatabaseHealth();
    sendSuccess(res, {
      service: config.serviceName,
      status: db.status === 'up' ? 'healthy' : 'degraded',
      database: db,
      provider: provider.name,
      mode: provider.mode,
      uptimeSeconds: Math.round(process.uptime()),
    });
  });

  // Create Payment Order (NEVER trusts frontend amount; calculates strictly from server Quotation)
  app.post(
    '/orders',
    requireAuth(config.jwtSecret),
    validateBody(paymentOrderSchema),
    asyncHandler(async (req, res) => {
      const { bookingId, quotationId } = req.validatedBody;
      const { quotation, booking } = await fetchQuotation(quotationId);

      if (!quotation || String(quotation.bookingId) !== String(bookingId)) {
        throw new BadRequestError('Quotation does not match the specified booking');
      }
      if (quotation.customerId !== req.user.sub) {
        throw new ForbiddenError('You are not authorized to pay for this quotation');
      }
      if (quotation.status !== 'ACCEPTED') {
        throw new BadRequestError('Quotation must be accepted before creating a payment order');
      }

      const amountInr = Number(quotation.totalAmount);
      const amountPaise = Math.round(amountInr * 100);
      const txRef = makeRef('PAY');

      const order = await provider.createOrder({
        amountPaise,
        currency: quotation.currency || 'INR',
        receipt: txRef,
        notes: { bookingId, quotationId, customerId: req.user.sub },
      });

      const tx = await PaymentTransaction.create({
        transactionRef: txRef,
        bookingId,
        quotationId,
        customerId: req.user.sub,
        provider: provider.name,
        mode: provider.mode,
        providerOrderId: order.id,
        amount: amountInr,
        amountPaise,
        currency: quotation.currency || 'INR',
        status: 'CREATED',
        auditTrail: [
          {
            event: 'ORDER_CREATED',
            status: 'CREATED',
            actor: req.user.sub,
            meta: { bookingRef: booking?.referenceCode, quotationNumber: quotation.quotationNumber },
          },
        ],
      });

      sendCreated(
        res,
        {
          paymentId: tx._id,
          transactionRef: tx.transactionRef,
          provider: provider.name,
          mode: provider.mode,
          keyId: provider.keyId,
          orderId: order.id,
          amount: amountInr,
          amountPaise,
          currency: tx.currency,
        },
        'Payment order created'
      );
    })
  );

  // Verify Client Checkout Signature (Marks AUTHORIZED; final CAPTURED comes from verified webhook!)
  app.post(
    '/verify',
    requireAuth(config.jwtSecret),
    validateBody(paymentVerifySchema),
    asyncHandler(async (req, res) => {
      const { paymentId, razorpayOrderId, razorpayPaymentId, razorpaySignature, method } = req.validatedBody;

      const tx = await PaymentTransaction.findOne({ _id: paymentId, customerId: req.user.sub });
      if (!tx) throw new NotFoundError('Payment transaction not found');

      if (tx.providerOrderId !== razorpayOrderId) {
        throw new BadRequestError('Order ID mismatch');
      }

      const validSig = provider.verifyPaymentSignature({
        orderId: razorpayOrderId,
        paymentId: razorpayPaymentId,
        signature: razorpaySignature,
      });

      if (!validSig) {
        tx.status = 'FAILED';
        tx.failureReason = 'Invalid payment signature';
        tx.auditTrail.push({
          event: 'SIGNATURE_VERIFICATION_FAILED',
          status: 'FAILED',
          actor: req.user.sub,
        });
        await tx.save();
        throw new BadRequestError('Payment signature verification failed');
      }

      tx.providerPaymentId = razorpayPaymentId;
      tx.signatureVerified = true;
      if (method) tx.method = method;
      if (tx.status === 'CREATED' || tx.status === 'PENDING') {
        tx.status = 'AUTHORIZED';
      }
      tx.auditTrail.push({
        event: 'SIGNATURE_VERIFIED',
        status: tx.status,
        actor: req.user.sub,
        meta: { razorpayPaymentId },
      });
      await tx.save();

      sendSuccess(
        res,
        {
          payment: tx,
          awaitingWebhookConfirmation: tx.status !== 'CAPTURED',
        },
        'Payment signature verified. Awaiting webhook settlement confirmation.'
      );
    })
  );

  // Mark payment cancelled or failed from checkout dismissal
  app.post(
    '/:id/cancel',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const tx = await PaymentTransaction.findOne({ _id: req.params.id, customerId: req.user.sub });
      if (!tx) throw new NotFoundError('Payment transaction not found');
      if (tx.status === 'CAPTURED') {
        throw new BadRequestError('Captured payments cannot be cancelled; request a refund instead');
      }
      tx.status = 'CANCELLED';
      tx.auditTrail.push({ event: 'CHECKOUT_CANCELLED', status: 'CANCELLED', actor: req.user.sub });
      await tx.save();
      sendSuccess(res, tx, 'Payment marked as cancelled');
    })
  );

  // Verified Idempotent Razorpay Webhook Handler
  app.post(
    '/webhooks/razorpay',
    asyncHandler(async (req, res) => {
      const signature = req.headers['x-razorpay-signature'];
      const rawBody = req.rawBody || JSON.stringify(req.body || {});
      const eventId = req.headers['x-razorpay-event-id'] || req.body?.event_id || req.body?.payload?.payment?.entity?.id;

      if (!provider.verifyWebhookSignature({ rawBody, signature })) {
        throw new ForbiddenError('Invalid webhook signature');
      }
      if (!eventId) {
        throw new BadRequestError('Missing webhook event identifier');
      }

      const eventType = req.body?.event || 'payment.captured';
      const dedupeKey = `${eventId}:${eventType}`;
      const existingEvent = await WebhookEvent.findOne({ eventId: dedupeKey }).lean();
      if (existingEvent) {
        return sendSuccess(res, { duplicate: true, eventId: dedupeKey }, 'Duplicate webhook ignored safely');
      }

      await WebhookEvent.create({
        eventId: dedupeKey,
        provider: provider.name,
        eventType,
        payloadHash: crypto.createHash('sha256').update(rawBody).digest('hex'),
      });

      const paymentEntity = req.body?.payload?.payment?.entity || {};
      const orderId = paymentEntity.order_id;
      const tx = await PaymentTransaction.findOne({ providerOrderId: orderId });

      if (!tx) {
        return sendSuccess(res, { acknowledged: true, matched: false }, 'Webhook recorded');
      }

      if (eventType === 'payment.captured') {
        tx.status = 'CAPTURED';
        tx.webhookVerified = true;
        tx.providerPaymentId = paymentEntity.id || tx.providerPaymentId;
        tx.method = paymentEntity.method || tx.method;
        tx.auditTrail.push({ event: 'WEBHOOK_CAPTURED', status: 'CAPTURED', actor: 'RAZORPAY_WEBHOOK' });
        await tx.save();

        // Generate Invoice idempotently
        const existingInv = await Invoice.findOne({ paymentId: tx._id });
        if (!existingInv) {
          const { quotation, booking } = await fetchQuotation(tx.quotationId).catch(() => ({}));
          await Invoice.create({
            invoiceNumber: makeRef('INV'),
            paymentId: tx._id,
            bookingId: tx.bookingId,
            quotationId: tx.quotationId,
            customerId: tx.customerId,
            customerSnapshot: {
              name: booking?.customerName || tx.customerId,
              email: booking?.customerEmail || '',
            },
            lineItems: quotation?.snapshot?.lineItems || [
              { description: 'Security Service', quantity: 1, unitPrice: tx.amount },
            ],
            subtotal: quotation ? Number(quotation.baseAmount) + Number(quotation.serviceCharges || 0) : tx.amount,
            taxAmount: quotation?.taxAmount || 0,
            discountAmount: quotation?.discountAmount || 0,
            totalAmount: tx.amount,
            currency: tx.currency,
            status: 'PAID',
          });
        }

        await syncBookingPayment(tx.bookingId, {
          paymentStatus: 'CAPTURED',
          nextBookingStatus: 'CONFIRMED',
          note: `Payment ${tx.transactionRef} captured via Razorpay webhook.`,
        });

        await notifyService(
          config.notificationServiceUrl,
          config.internalServiceKey,
          {
            type: 'PAYMENT_SUCCESSFUL',
            title: `Payment Confirmed (${tx.transactionRef})`,
            message: `Payment of INR ${tx.amount} was captured and your booking is confirmed.`,
            audience: 'user',
            userId: tx.customerId,
            relatedEntity: { kind: 'payment', id: tx._id.toString() },
            referenceId: tx.transactionRef,
          },
          req.correlationId
        );
      } else if (eventType === 'payment.failed') {
        tx.status = 'FAILED';
        tx.webhookVerified = true;
        tx.failureReason = paymentEntity.error_description || 'Payment failed at gateway';
        tx.auditTrail.push({ event: 'WEBHOOK_FAILED', status: 'FAILED', actor: 'RAZORPAY_WEBHOOK' });
        await tx.save();

        await notifyService(
          config.notificationServiceUrl,
          config.internalServiceKey,
          {
            type: 'PAYMENT_FAILED',
            title: `Payment Failed (${tx.transactionRef})`,
            message: `Payment of INR ${tx.amount} failed. You may retry from your booking page.`,
            audience: 'user',
            userId: tx.customerId,
            relatedEntity: { kind: 'booking', id: tx.bookingId },
            referenceId: tx.transactionRef,
          },
          req.correlationId
        );
      }

      sendSuccess(res, { acknowledged: true, matched: true, status: tx.status }, 'Webhook processed');
    })
  );

  // Customer Payment & Invoice History
  app.get(
    '/payments/my',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const items = await PaymentTransaction.find({ customerId: req.user.sub }).sort({ createdAt: -1 }).lean();
      sendSuccess(res, items);
    })
  );

  app.get(
    '/invoices/my',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const items = await Invoice.find({ customerId: req.user.sub }).sort({ issuedAt: -1 }).lean();
      sendSuccess(res, items);
    })
  );

  app.get(
    '/invoices/:id/pdf',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const invoice = await Invoice.findById(req.params.id).lean();
      if (!invoice) throw new NotFoundError('Invoice not found');
      const staff = ['ADMIN', 'SUPER_ADMIN', 'FINANCE_MANAGER', 'MANAGER'];
      if (invoice.customerId !== req.user.sub && !staff.includes(req.user.role)) {
        throw new ForbiddenError('Cannot download another customer invoice');
      }
      const payment = await PaymentTransaction.findById(invoice.paymentId).lean();
      const pdfBuffer = await buildInvoicePdfBuffer(invoice, payment);
      res.setHeader('content-type', 'application/pdf');
      res.setHeader('content-disposition', `attachment; filename="${invoice.invoiceNumber}.pdf"`);
      return res.send(pdfBuffer);
    })
  );

  // Refunds
  app.post(
    '/refunds/request',
    requireAuth(config.jwtSecret),
    validateBody(refundRequestSchema),
    asyncHandler(async (req, res) => {
      const { paymentId, reason } = req.validatedBody;
      const tx = await PaymentTransaction.findOne({ _id: paymentId, customerId: req.user.sub });
      if (!tx) throw new NotFoundError('Payment transaction not found');
      if (tx.status !== 'CAPTURED') {
        throw new BadRequestError('Only captured payments can be refunded');
      }

      const refund = await RefundRecord.create({
        refundRef: makeRef('RFD'),
        paymentId: tx._id,
        bookingId: tx.bookingId,
        customerId: req.user.sub,
        amount: tx.amount,
        reason,
        status: 'REQUESTED',
      });

      tx.status = 'REFUND_PENDING';
      tx.auditTrail.push({ event: 'REFUND_REQUESTED', status: 'REFUND_PENDING', actor: req.user.sub });
      await tx.save();

      sendCreated(res, refund, 'Refund request submitted for review');
    })
  );

  app.get(
    '/refunds/my',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const items = await RefundRecord.find({ customerId: req.user.sub }).sort({ createdAt: -1 }).lean();
      sendSuccess(res, items);
    })
  );

  // Admin & Finance Manager Endpoints
  app.get(
    '/admin/payments',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'FINANCE_MANAGER'),
    asyncHandler(async (_req, res) => {
      const items = await PaymentTransaction.find().sort({ createdAt: -1 }).limit(100).lean();
      sendSuccess(res, items);
    })
  );

  app.get(
    '/admin/refunds',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'FINANCE_MANAGER'),
    asyncHandler(async (_req, res) => {
      const items = await RefundRecord.find().sort({ createdAt: -1 }).limit(100).lean();
      sendSuccess(res, items);
    })
  );

  app.post(
    '/admin/refunds/:id/approve',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'FINANCE_MANAGER'),
    validateBody(refundDecisionSchema),
    asyncHandler(async (req, res) => {
      const refund = await RefundRecord.findById(req.params.id);
      if (!refund) throw new NotFoundError('Refund record not found');
      if (refund.status !== 'REQUESTED') {
        throw new BadRequestError('Refund has already been processed');
      }

      const tx = await PaymentTransaction.findById(refund.paymentId);
      if (!tx) throw new NotFoundError('Payment transaction not found');

      if (req.validatedBody.decision === 'REJECT') {
        refund.status = 'REJECTED';
        refund.approvedBy = req.user.sub;
        refund.adminNote = req.validatedBody.note || '';
        await refund.save();

        tx.status = 'CAPTURED';
        tx.auditTrail.push({ event: 'REFUND_REJECTED', status: 'CAPTURED', actor: req.user.sub });
        await tx.save();
        return sendSuccess(res, refund, 'Refund rejected');
      }

      const gatewayRefund = await provider.createRefund({
        providerPaymentId: tx.providerPaymentId || tx.providerOrderId,
        amountPaise: tx.amountPaise,
        notes: { refundRef: refund.refundRef },
      });

      refund.status = 'PROCESSED';
      refund.providerRefundId = gatewayRefund.id;
      refund.approvedBy = req.user.sub;
      refund.adminNote = req.validatedBody.note || '';
      await refund.save();

      tx.status = 'REFUNDED';
      tx.auditTrail.push({ event: 'REFUND_PROCESSED', status: 'REFUNDED', actor: req.user.sub });
      await tx.save();

      await Invoice.updateOne({ paymentId: tx._id }, { $set: { status: 'REFUNDED' } });
      await syncBookingPayment(tx.bookingId, {
        paymentStatus: 'REFUNDED',
        nextBookingStatus: 'REFUNDED',
        note: `Refund ${refund.refundRef} processed.`,
      });

      await notifyService(
        config.notificationServiceUrl,
        config.internalServiceKey,
        {
          type: 'REFUND_UPDATE',
          title: `Refund Processed (${refund.refundRef})`,
          message: `Your refund of INR ${refund.amount} has been approved and processed.`,
          audience: 'user',
          userId: refund.customerId,
          relatedEntity: { kind: 'payment', id: tx._id.toString() },
          referenceId: refund.refundRef,
        },
        req.correlationId
      );

      sendSuccess(res, refund, 'Refund approved and processed');
    })
  );

  // ==========================================================
  // PHASE 3: REAL REVENUE ANALYTICS & FINANCIAL REPORTING
  // ==========================================================
  app.get(
    '/admin/analytics/revenue',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'FINANCE_MANAGER', 'MANAGER'),
    asyncHandler(async (req, res) => {
      const dateMatch = {};
      if (req.query.from || req.query.to) {
        dateMatch.createdAt = {};
        if (req.query.from) dateMatch.createdAt.$gte = new Date(String(req.query.from));
        if (req.query.to) dateMatch.createdAt.$lte = new Date(String(req.query.to));
      }

      const [transactions, refunds, monthlySeries] = await Promise.all([
        PaymentTransaction.find(dateMatch).lean(),
        RefundRecord.find(dateMatch).lean(),
        PaymentTransaction.aggregate([
          { $match: { ...dateMatch, status: 'CAPTURED' } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
              revenue: { $sum: '$amount' },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
          { $project: { _id: 0, month: '$_id', revenue: 1, count: 1 } },
        ]),
      ]);

      const totalPaymentsReceived = transactions
        .filter((t) => t.status === 'CAPTURED')
        .reduce((acc, t) => acc + Number(t.amount || 0), 0);

      const pendingPaymentsAmount = transactions
        .filter((t) => ['CREATED', 'PENDING', 'AUTHORIZED'].includes(t.status))
        .reduce((acc, t) => acc + Number(t.amount || 0), 0);

      const refundTotals = refunds
        .filter((r) => r.status === 'PROCESSED')
        .reduce((acc, r) => acc + Number(r.amount || 0), 0);

      const failedCount = transactions.filter((t) => t.status === 'FAILED').length;
      const capturedCount = transactions.filter((t) => t.status === 'CAPTURED').length;
      const paymentSuccessRatePct =
        transactions.length > 0 ? Math.round((capturedCount / transactions.length) * 1000) / 10 : 0;

      sendSuccess(res, {
        totalPaymentsReceived,
        pendingPaymentsAmount,
        refundTotals,
        netRevenue: Math.max(0, totalPaymentsReceived - refundTotals),
        transactionCount: transactions.length,
        capturedCount,
        failedCount,
        paymentSuccessRatePct,
        monthlyRevenue: monthlySeries,
      });
    })
  );

  app.get(
    '/admin/analytics/revenue/csv',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'FINANCE_MANAGER'),
    asyncHandler(async (_req, res) => {
      const transactions = await PaymentTransaction.find().sort({ createdAt: -1 }).limit(500).lean();
      const header = 'TransactionRef,BookingId,ProviderOrderId,AmountINR,Status,CreatedAt';
      const rows = transactions.map(
        (t) =>
          `${t.transactionRef},${t.bookingId},${t.providerOrderId},${t.amount},${t.status},${new Date(t.createdAt).toISOString()}`
      );
      res.setHeader('content-type', 'text/csv');
      res.setHeader('content-disposition', 'attachment; filename="safetrue-payments-report.csv"');
      return res.send([header, ...rows].join('\n'));
    })
  );

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));

  return { app, config, logger, provider };
}
