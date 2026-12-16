import mongoose from 'mongoose';
import { PAYMENT_STATES } from '@safetrue/config';

const paymentTransactionSchema = new mongoose.Schema(
  {
    transactionRef: { type: String, required: true, unique: true, index: true },
    bookingId: { type: String, required: true, index: true },
    quotationId: { type: String, required: true, index: true },
    customerId: { type: String, required: true, index: true },
    provider: { type: String, default: 'razorpay' },
    mode: { type: String, enum: ['sandbox', 'live'], default: 'sandbox' },
    providerOrderId: { type: String, required: true, unique: true, index: true },
    providerPaymentId: { type: String, default: null, index: true },
    amount: { type: Number, required: true },
    amountPaise: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    method: { type: String, default: null },
    status: { type: String, enum: PAYMENT_STATES, default: 'CREATED', index: true },
    signatureVerified: { type: Boolean, default: false },
    webhookVerified: { type: Boolean, default: false },
    failureReason: { type: String, default: null },
    auditTrail: {
      type: [
        {
          event: String,
          status: String,
          actor: String,
          timestamp: { type: Date, default: Date.now },
          meta: mongoose.Schema.Types.Mixed,
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

const webhookEventSchema = new mongoose.Schema(
  {
    eventId: { type: String, required: true, unique: true, index: true },
    provider: { type: String, required: true },
    eventType: { type: String, required: true },
    payloadHash: { type: String, required: true },
    processedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true, unique: true, index: true },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'PaymentTransaction', required: true, unique: true },
    bookingId: { type: String, required: true, index: true },
    quotationId: { type: String, required: true },
    customerId: { type: String, required: true, index: true },
    customerSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    lineItems: { type: [mongoose.Schema.Types.Mixed], default: [] },
    subtotal: { type: Number, required: true },
    taxAmount: { type: Number, required: true },
    discountAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    status: { type: String, enum: ['PAID', 'REFUNDED', 'PARTIALLY_REFUNDED'], default: 'PAID' },
    issuedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const refundRecordSchema = new mongoose.Schema(
  {
    refundRef: { type: String, required: true, unique: true, index: true },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'PaymentTransaction', required: true, index: true },
    bookingId: { type: String, required: true, index: true },
    customerId: { type: String, required: true, index: true },
    amount: { type: Number, required: true },
    reason: { type: String, required: true },
    status: {
      type: String,
      enum: ['REQUESTED', 'APPROVED', 'PROCESSED', 'REJECTED'],
      default: 'REQUESTED',
      index: true,
    },
    providerRefundId: { type: String, default: null },
    approvedBy: { type: String, default: null },
    adminNote: { type: String, default: '' },
  },
  { timestamps: true }
);

export const PaymentTransaction =
  mongoose.models.PaymentTransaction || mongoose.model('PaymentTransaction', paymentTransactionSchema);
export const WebhookEvent =
  mongoose.models.WebhookEvent || mongoose.model('WebhookEvent', webhookEventSchema);
export const Invoice = mongoose.models.Invoice || mongoose.model('Invoice', invoiceSchema);
export const RefundRecord =
  mongoose.models.RefundRecord || mongoose.model('RefundRecord', refundRecordSchema);
