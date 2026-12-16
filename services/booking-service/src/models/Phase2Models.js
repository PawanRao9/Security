import mongoose from 'mongoose';
import { BOOKING_STATUSES } from '@safetrue/config';

const timelineEntrySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    actorId: { type: String, default: null },
    actorRole: { type: String, default: 'SYSTEM' },
    note: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const serviceBookingSchema = new mongoose.Schema(
  {
    referenceCode: { type: String, required: true, unique: true, index: true },
    customerId: { type: String, required: true, index: true },
    customerEmail: { type: String, required: true },
    customerName: { type: String, required: true },
    serviceSlug: { type: String, required: true, index: true },
    serviceCategory: { type: String, required: true },
    requirements: { type: String, required: true },
    personnelCount: { type: Number, default: null },
    cameraCount: { type: Number, default: null },
    qualifications: { type: String, default: '' },
    location: { type: String, required: true },
    addressId: { type: String, default: '' },
    startDate: { type: Date, required: true },
    expectedDuration: { type: String, required: true },
    shiftRequirement: { type: String, enum: ['day', 'night', '24x7', 'custom'], default: '24x7' },
    specialInstructions: { type: String, default: '' },
    attachments: { type: [mongoose.Schema.Types.Mixed], default: [] },
    status: { type: String, enum: BOOKING_STATUSES, default: 'PENDING', index: true },
    timeline: { type: [timelineEntrySchema], default: [] },
    modificationRequests: {
      type: [
        {
          requestedChanges: String,
          requestedAt: { type: Date, default: Date.now },
          status: { type: String, default: 'PENDING_REVIEW' },
        },
      ],
      default: [],
    },
    cancellationReason: { type: String, default: '' },
    assignedStaffIds: { type: [String], default: [] },
    activeQuotationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quotation', default: null },
    paymentStatus: { type: String, default: 'UNPAID' },
  },
  { timestamps: true }
);

serviceBookingSchema.index({ customerId: 1, createdAt: -1 });

const quotationSchema = new mongoose.Schema(
  {
    quotationNumber: { type: String, required: true, unique: true, index: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceBooking', required: true, index: true },
    customerId: { type: String, required: true, index: true },
    version: { type: Number, default: 1 },
    baseAmount: { type: Number, required: true },
    serviceCharges: { type: Number, default: 0 },
    taxRate: { type: Number, default: 18 },
    taxAmount: { type: Number, required: true },
    discountAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    termsAndConditions: { type: String, required: true },
    validUntil: { type: Date, required: true },
    status: {
      type: String,
      enum: ['SENT', 'ACCEPTED', 'REJECTED', 'MODIFICATION_REQUESTED', 'EXPIRED'],
      default: 'SENT',
      index: true,
    },
    customerDecisionNote: { type: String, default: '' },
    acceptedAt: { type: Date, default: null },
    // Immutable historical snapshot preserved regardless of future catalog changes
    snapshot: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

const ticketMessageSchema = new mongoose.Schema(
  {
    senderId: { type: String, required: true },
    senderRole: { type: String, required: true },
    senderName: { type: String, default: '' },
    body: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const supportTicketSchema = new mongoose.Schema(
  {
    ticketNumber: { type: String, required: true, unique: true, index: true },
    customerId: { type: String, required: true, index: true },
    customerEmail: { type: String, default: '' },
    bookingId: { type: String, default: '' },
    category: {
      type: String,
      enum: ['BOOKING', 'BILLING', 'SERVICE_QUALITY', 'TECHNICAL', 'GENERAL'],
      required: true,
    },
    priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'], default: 'MEDIUM' },
    status: {
      type: String,
      enum: ['OPEN', 'IN_PROGRESS', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'],
      default: 'OPEN',
      index: true,
    },
    subject: { type: String, required: true },
    assignedTo: { type: String, default: null },
    messages: { type: [ticketMessageSchema], default: [] },
    resolutionNote: { type: String, default: '' },
  },
  { timestamps: true }
);

export const ServiceBooking =
  mongoose.models.ServiceBooking || mongoose.model('ServiceBooking', serviceBookingSchema);
export const Quotation = mongoose.models.Quotation || mongoose.model('Quotation', quotationSchema);
export const SupportTicket =
  mongoose.models.SupportTicket || mongoose.model('SupportTicket', supportTicketSchema);
