import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import crypto from 'node:crypto';
import PDFDocument from 'pdfkit';
import {
  asyncHandler,
  BadRequestError,
  ConflictError,
  createErrorHandler,
  ForbiddenError,
  getDatabaseHealth,
  notFoundHandler,
  NotFoundError,
  requestContextMiddleware,
  requireAuth,
  requireInternalKey,
  requireRole,
  sendCreated,
  sendSuccess,
  validateBody,
} from '@safetrue/shared';
import { BOOKING_TRANSITIONS, createLogger, getServiceConfig } from '@safetrue/config';
import {
  attendanceCheckInSchema,
  attendanceCheckOutSchema,
  bookingCancelSchema,
  bookingCreateSchema,
  bookingModificationSchema,
  bookingStatusSchema,
  bookingTransitionSchema,
  contactInquirySchema,
  inquiryAdminUpdateSchema,
  jobApplicationSchema,
  leaveDecisionSchema,
  leaveRequestSchema,
  quotationCreateSchema,
  quotationDecisionSchema,
  quoteRequestSchema,
  shiftChangeRequestSchema,
  shiftCreateSchema,
  shiftUpdateSchema,
  supportTicketCreateSchema,
  supportTicketReplySchema,
  supportTicketUpdateSchema,
} from '@safetrue/validation';
import { ContactInquiry, JobApplication, QuoteBooking } from './models/BookingModels.js';
import { Quotation, ServiceBooking, SupportTicket } from './models/Phase2Models.js';
import {
  AttendanceRecord,
  DutyShift,
  LeaveRequest,
  ShiftChangeRequest,
} from './models/SchedulingModels.js';

function makeRef(prefix) {
  const token = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${Date.now().toString().slice(-6)}-${token}`;
}

async function dispatchNotification({ notificationServiceUrl, internalServiceKey, logger, payload, correlationId }) {
  if (!notificationServiceUrl) return;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    await fetch(`${notificationServiceUrl}/internal/events`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-key': internalServiceKey,
        ...(correlationId ? { 'x-correlation-id': correlationId } : {}),
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timer);
  } catch (err) {
    logger?.warn('notification_dispatch_skipped', { error: err.message });
  }
}

async function assertNoShiftOverlap({ employeeIds, startTime, endTime, excludeShiftId = null }) {
  if (!employeeIds || employeeIds.length === 0) return;
  const query = {
    assignedEmployeeIds: { $in: employeeIds },
    status: { $in: ['SCHEDULED', 'IN_PROGRESS'] },
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  };
  if (excludeShiftId) query._id = { $ne: excludeShiftId };

  const conflict = await DutyShift.findOne(query).lean();
  if (conflict) {
    throw new ConflictError(
      `Scheduling conflict detected: an assigned employee is already booked on shift ${conflict.shiftCode} (${conflict.title}).`
    );
  }
}

function buildAnalyticsPdfBuffer(report) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: 'A4' });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.rect(0, 0, doc.page.width, 84).fill('#071C42');
    doc.fillColor('#F5C928').fontSize(18).font('Helvetica-Bold').text('SAFETRUE ANALYTICS REPORT', 48, 28);
    doc.fillColor('#FFFFFF').fontSize(9).font('Helvetica').text(`Generated: ${new Date().toISOString()}`, 48, 54);

    doc.fillColor('#071C42').fontSize(12).font('Helvetica-Bold').text('Operational & Conversion Metrics', 48, 108);
    const lines = [
      `Total Bookings: ${report.totalBookings}`,
      `Active Bookings: ${report.activeBookings}`,
      `Pending Bookings: ${report.pendingBookings}`,
      `Completed Bookings: ${report.completedBookings}`,
      `Cancellation Rate: ${report.cancellationRatePct}%`,
      `Completion Rate: ${report.completionRatePct}%`,
      `Total Quotations: ${report.totalQuotations}`,
      `Quotation Conversion Rate: ${report.quotationConversionRatePct}%`,
      `Total Inquiries: ${report.totalInquiries}`,
      `Total Shifts: ${report.totalShifts} (Unfilled: ${report.unfilledShiftsCount})`,
      `Attendance Check-Ins: ${report.attendanceCount}`,
    ];
    let y = 135;
    doc.fontSize(10).font('Helvetica').fillColor('#1E293B');
    for (const line of lines) {
      doc.text(line, 48, y);
      y += 20;
    }
    doc.end();
  });
}

export function createBookingApp(overrides = {}) {
  const config = {
    ...getServiceConfig('booking-service', 5004),
    notificationServiceUrl: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:5005',
    ...overrides,
  };
  const logger = createLogger(config.serviceName);
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins, credentials: true }));
  app.use(express.json({ limit: '2mb' }));
  app.use(requestContextMiddleware(config.serviceName, logger));

  app.get('/health', (_req, res) => {
    const db = getDatabaseHealth();
    sendSuccess(res, {
      service: config.serviceName,
      status: db.status === 'up' ? 'healthy' : 'degraded',
      database: db,
      uptimeSeconds: Math.round(process.uptime()),
    });
  });

  // ==========================================================
  // PHASE 1 PUBLIC INTAKE ENDPOINTS
  // ==========================================================
  app.post(
    '/inquiries',
    validateBody(contactInquirySchema),
    asyncHandler(async (req, res) => {
      const inquiry = await ContactInquiry.create({
        referenceCode: makeRef('INQ'),
        ...req.validatedBody,
      });

      await dispatchNotification({
        notificationServiceUrl: config.notificationServiceUrl,
        internalServiceKey: config.internalServiceKey,
        logger,
        correlationId: req.correlationId,
        payload: {
          type: 'contact_inquiry',
          title: `New Contact Inquiry (${inquiry.referenceCode})`,
          message: `${inquiry.fullName} submitted a ${inquiry.category} inquiry.`,
          audience: 'admin',
          referenceId: inquiry.referenceCode,
          metadata: {
            fullName: inquiry.fullName,
            phone: inquiry.phone,
            email: inquiry.email,
            organization: inquiry.organization,
            category: inquiry.category,
            serviceSlug: inquiry.serviceSlug,
            city: inquiry.city,
            message: inquiry.message,
          },
        },
      });

      sendCreated(res, inquiry, 'Contact inquiry submitted');
    })
  );

  app.post(
    '/quotes',
    validateBody(quoteRequestSchema),
    asyncHandler(async (req, res) => {
      const quote = await QuoteBooking.create({
        referenceCode: makeRef('QTE'),
        ...req.validatedBody,
      });

      await dispatchNotification({
        notificationServiceUrl: config.notificationServiceUrl,
        internalServiceKey: config.internalServiceKey,
        logger,
        correlationId: req.correlationId,
        payload: {
          type: 'quote_request',
          title: `New Quotation Request (${quote.referenceCode})`,
          message: `${quote.organization} requested a quote for ${quote.serviceSlug}.`,
          audience: 'admin',
          referenceId: quote.referenceCode,
          metadata: {
            fullName: quote.fullName,
            phone: quote.phone,
            email: quote.email,
            organization: quote.organization,
            serviceSlug: quote.serviceSlug,
            industry: quote.industry,
            location: quote.location,
            personnelCount: quote.personnelCount,
            shiftRequirement: quote.shiftRequirement,
            notes: quote.notes,
          },
        },
      });

      sendCreated(res, quote, 'Quotation request submitted');
    })
  );

  app.post(
    '/careers/apply',
    validateBody(jobApplicationSchema),
    asyncHandler(async (req, res) => {
      const application = await JobApplication.create({
        referenceCode: makeRef('APP'),
        ...req.validatedBody,
      });

      await dispatchNotification({
        notificationServiceUrl: config.notificationServiceUrl,
        internalServiceKey: config.internalServiceKey,
        logger,
        correlationId: req.correlationId,
        payload: {
          type: 'job_application',
          title: `New Job Application (${application.referenceCode})`,
          message: `${application.fullName} applied for ${application.positionTitle}.`,
          audience: 'admin',
          referenceId: application.referenceCode,
        },
      });

      sendCreated(res, application, 'Job application submitted');
    })
  );

  // ==========================================================
  // PHASE 2: CUSTOMER DYNAMIC SERVICE BOOKINGS
  // ==========================================================
  app.post(
    '/bookings',
    requireAuth(config.jwtSecret),
    validateBody(bookingCreateSchema),
    asyncHandler(async (req, res) => {
      const data = req.validatedBody;
      const booking = await ServiceBooking.create({
        referenceCode: makeRef('BK'),
        customerId: req.user.sub,
        customerEmail: req.user.email,
        customerName: req.user.fullName || 'Customer',
        ...data,
        startDate: new Date(data.startDate),
        status: 'PENDING',
        timeline: [
          {
            status: 'PENDING',
            actorId: req.user.sub,
            actorRole: req.user.role,
            note: 'Service booking request submitted by customer.',
          },
        ],
      });

      await dispatchNotification({
        notificationServiceUrl: config.notificationServiceUrl,
        internalServiceKey: config.internalServiceKey,
        logger,
        correlationId: req.correlationId,
        payload: {
          type: 'BOOKING_SUBMITTED',
          title: `Booking Submitted (${booking.referenceCode})`,
          message: `Your request for ${booking.serviceSlug} has been received and is pending review.`,
          audience: 'user',
          userId: req.user.sub,
          relatedEntity: { kind: 'booking', id: booking._id.toString() },
          referenceId: booking.referenceCode,
        },
      });

      sendCreated(res, booking, 'Booking created successfully');
    })
  );

  app.get(
    '/bookings/my',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const page = Math.max(1, Number(req.query.page || 1));
      const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));
      const filter = { customerId: req.user.sub };
      if (req.query.status) filter.status = String(req.query.status);

      const [items, total] = await Promise.all([
        ServiceBooking.find(filter)
          .populate('activeQuotationId')
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        ServiceBooking.countDocuments(filter),
      ]);

      sendSuccess(res, items, 'OK', 200, { page, limit, total, totalPages: Math.ceil(total / limit) });
    })
  );

  app.get(
    '/bookings/:id',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const booking = await ServiceBooking.findById(req.params.id).populate('activeQuotationId').lean();
      if (!booking) throw new NotFoundError('Booking not found');

      const staffRoles = ['ADMIN', 'SUPER_ADMIN', 'MANAGER', 'FINANCE_MANAGER', 'SUPPORT_AGENT'];
      if (booking.customerId !== req.user.sub && !staffRoles.includes(req.user.role)) {
        throw new ForbiddenError('You cannot access another customer booking');
      }

      const quotations = await Quotation.find({ bookingId: booking._id }).sort({ version: -1 }).lean();
      sendSuccess(res, { booking, quotations });
    })
  );

  app.post(
    '/bookings/:id/modify',
    requireAuth(config.jwtSecret),
    validateBody(bookingModificationSchema),
    asyncHandler(async (req, res) => {
      const booking = await ServiceBooking.findOne({ _id: req.params.id, customerId: req.user.sub });
      if (!booking) throw new NotFoundError('Booking not found');

      if (['CANCELLED', 'REJECTED', 'COMPLETED', 'REFUNDED'].includes(booking.status)) {
        throw new BadRequestError(`Cannot request modification when booking is ${booking.status}`);
      }

      booking.modificationRequests.push({
        requestedChanges: req.validatedBody.requestedChanges,
      });
      booking.timeline.push({
        status: booking.status,
        actorId: req.user.sub,
        actorRole: req.user.role,
        note: `Modification requested: ${req.validatedBody.requestedChanges}`,
      });
      await booking.save();

      sendSuccess(res, booking, 'Modification request recorded');
    })
  );

  app.post(
    '/bookings/:id/cancel',
    requireAuth(config.jwtSecret),
    validateBody(bookingCancelSchema),
    asyncHandler(async (req, res) => {
      const booking = await ServiceBooking.findOne({ _id: req.params.id, customerId: req.user.sub });
      if (!booking) throw new NotFoundError('Booking not found');

      const nextStatus = ['CONFIRMED', 'ASSIGNED', 'IN_PROGRESS'].includes(booking.status)
        ? 'REFUND_PENDING'
        : 'CANCELLED';

      const allowed = BOOKING_TRANSITIONS[booking.status] || [];
      if (!allowed.includes(nextStatus)) {
        throw new BadRequestError(`Cannot cancel booking in status ${booking.status}`);
      }

      booking.status = nextStatus;
      booking.cancellationReason = req.validatedBody.reason;
      booking.timeline.push({
        status: nextStatus,
        actorId: req.user.sub,
        actorRole: req.user.role,
        note: `Cancellation requested: ${req.validatedBody.reason}`,
      });
      await booking.save();

      await dispatchNotification({
        notificationServiceUrl: config.notificationServiceUrl,
        internalServiceKey: config.internalServiceKey,
        logger,
        correlationId: req.correlationId,
        payload: {
          type: 'CANCELLATION_UPDATE',
          title: `Booking ${booking.referenceCode} ${nextStatus}`,
          message: `Your cancellation request has moved booking ${booking.referenceCode} to ${nextStatus}.`,
          audience: 'user',
          userId: booking.customerId,
          relatedEntity: { kind: 'booking', id: booking._id.toString() },
          referenceId: booking.referenceCode,
        },
      });

      sendSuccess(res, booking, 'Booking cancellation processed');
    })
  );

  app.get(
    '/admin/bookings',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER', 'FINANCE_MANAGER', 'SUPPORT_AGENT'),
    asyncHandler(async (req, res) => {
      const filter = {};
      if (req.query.status) filter.status = String(req.query.status);
      if (req.query.customerId) filter.customerId = String(req.query.customerId);
      const items = await ServiceBooking.find(filter)
        .populate('activeQuotationId')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();
      sendSuccess(res, items);
    })
  );

  app.patch(
    '/bookings/:id/status',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    validateBody(bookingTransitionSchema),
    asyncHandler(async (req, res) => {
      const booking = await ServiceBooking.findById(req.params.id);
      if (!booking) throw new NotFoundError('Booking not found');

      const { status: nextStatus, note, assignedStaffIds } = req.validatedBody;
      const allowed = BOOKING_TRANSITIONS[booking.status] || [];
      if (!allowed.includes(nextStatus)) {
        throw new BadRequestError(`Invalid booking transition from ${booking.status} to ${nextStatus}`);
      }

      booking.status = nextStatus;
      if (assignedStaffIds) booking.assignedStaffIds = assignedStaffIds;
      booking.timeline.push({
        status: nextStatus,
        actorId: req.user.sub,
        actorRole: req.user.role,
        note: note || `Status updated to ${nextStatus}`,
      });
      await booking.save();

      await dispatchNotification({
        notificationServiceUrl: config.notificationServiceUrl,
        internalServiceKey: config.internalServiceKey,
        logger,
        correlationId: req.correlationId,
        payload: {
          type: `BOOKING_${nextStatus}`,
          title: `Booking ${booking.referenceCode} is now ${nextStatus}`,
          message: note || `Your booking ${booking.referenceCode} status updated to ${nextStatus}.`,
          audience: 'user',
          userId: booking.customerId,
          relatedEntity: { kind: 'booking', id: booking._id.toString() },
          referenceId: booking.referenceCode,
        },
      });

      sendSuccess(res, booking, 'Booking status updated');
    })
  );

  // ==========================================================
  // PHASE 2: DYNAMIC QUOTATIONS
  // ==========================================================
  app.post(
    '/quotations',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER', 'FINANCE_MANAGER'),
    validateBody(quotationCreateSchema),
    asyncHandler(async (req, res) => {
      const payload = req.validatedBody;
      const booking = await ServiceBooking.findById(payload.bookingId);
      if (!booking) throw new NotFoundError('Target booking not found');

      const subtotal = Number(payload.baseAmount) + Number(payload.serviceCharges || 0);
      const taxable = Math.max(0, subtotal - Number(payload.discountAmount || 0));
      const taxAmount = Math.round(((taxable * Number(payload.taxRate || 0)) / 100) * 100) / 100;
      const totalAmount = Math.round((taxable + taxAmount) * 100) / 100;

      const previousCount = await Quotation.countDocuments({ bookingId: booking._id });
      const quotation = await Quotation.create({
        quotationNumber: makeRef('QT'),
        bookingId: booking._id,
        customerId: booking.customerId,
        version: previousCount + 1,
        baseAmount: payload.baseAmount,
        serviceCharges: payload.serviceCharges || 0,
        taxRate: payload.taxRate ?? 18,
        taxAmount,
        discountAmount: payload.discountAmount || 0,
        totalAmount,
        currency: 'INR',
        termsAndConditions: payload.termsAndConditions,
        validUntil: new Date(payload.validUntil),
        status: 'SENT',
        snapshot: {
          bookingReference: booking.referenceCode,
          serviceSlug: booking.serviceSlug,
          serviceCategory: booking.serviceCategory,
          location: booking.location,
          personnelCount: booking.personnelCount,
          cameraCount: booking.cameraCount,
          lineItems: payload.lineItems || [
            { description: `${booking.serviceCategory} (${booking.serviceSlug})`, quantity: 1, unitPrice: payload.baseAmount },
          ],
          capturedAt: new Date().toISOString(),
        },
      });

      booking.activeQuotationId = quotation._id;
      if (['PENDING', 'UNDER_REVIEW', 'QUOTE_SENT'].includes(booking.status)) {
        booking.status = 'QUOTE_SENT';
        booking.timeline.push({
          status: 'QUOTE_SENT',
          actorId: req.user.sub,
          actorRole: req.user.role,
          note: `Quotation ${quotation.quotationNumber} sent for INR ${totalAmount}.`,
        });
      }
      await booking.save();

      await dispatchNotification({
        notificationServiceUrl: config.notificationServiceUrl,
        internalServiceKey: config.internalServiceKey,
        logger,
        correlationId: req.correlationId,
        payload: {
          type: 'QUOTATION_GENERATED',
          title: `Quotation Ready (${quotation.quotationNumber})`,
          message: `A quotation of INR ${totalAmount} is ready for booking ${booking.referenceCode}.`,
          audience: 'user',
          userId: booking.customerId,
          relatedEntity: { kind: 'booking', id: booking._id.toString() },
          referenceId: quotation.quotationNumber,
        },
      });

      sendCreated(res, quotation, 'Quotation generated and sent');
    })
  );

  app.get(
    '/quotations/my',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const items = await Quotation.find({ customerId: req.user.sub }).sort({ createdAt: -1 }).lean();
      sendSuccess(res, items);
    })
  );

  app.get(
    '/admin/quotations',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER', 'FINANCE_MANAGER'),
    asyncHandler(async (_req, res) => {
      const items = await Quotation.find().sort({ createdAt: -1 }).limit(100).lean();
      sendSuccess(res, items);
    })
  );

  app.post(
    '/quotations/:id/respond',
    requireAuth(config.jwtSecret),
    validateBody(quotationDecisionSchema),
    asyncHandler(async (req, res) => {
      const quotation = await Quotation.findOne({ _id: req.params.id, customerId: req.user.sub });
      if (!quotation) throw new NotFoundError('Quotation not found');

      if (quotation.status === 'ACCEPTED') {
        throw new BadRequestError('Quotation has already been accepted');
      }
      if (quotation.validUntil < new Date()) {
        quotation.status = 'EXPIRED';
        await quotation.save();
        throw new BadRequestError('This quotation has expired');
      }

      const booking = await ServiceBooking.findById(quotation.bookingId);
      if (!booking) throw new NotFoundError('Associated booking not found');

      const { decision, note } = req.validatedBody;
      if (decision === 'ACCEPT') {
        quotation.status = 'ACCEPTED';
        quotation.acceptedAt = new Date();
        booking.status = 'AWAITING_PAYMENT';
      } else if (decision === 'REJECT') {
        quotation.status = 'REJECTED';
        booking.status = 'REJECTED';
      } else {
        quotation.status = 'MODIFICATION_REQUESTED';
        booking.status = 'UNDER_REVIEW';
      }

      quotation.customerDecisionNote = note || '';
      await quotation.save();

      booking.timeline.push({
        status: booking.status,
        actorId: req.user.sub,
        actorRole: req.user.role,
        note: `Customer ${decision.toLowerCase()} quotation ${quotation.quotationNumber}${note ? `: ${note}` : ''}`,
      });
      await booking.save();

      sendSuccess(res, { quotation, booking }, 'Quotation response recorded');
    })
  );

  app.get(
    '/internal/quotations/:id',
    requireInternalKey(config.internalServiceKey),
    asyncHandler(async (req, res) => {
      const quotation = await Quotation.findById(req.params.id).lean();
      if (!quotation) throw new NotFoundError('Quotation not found');
      const booking = await ServiceBooking.findById(quotation.bookingId).lean();
      sendSuccess(res, { quotation, booking });
    })
  );

  app.post(
    '/internal/bookings/:id/payment-status',
    requireInternalKey(config.internalServiceKey),
    asyncHandler(async (req, res) => {
      const booking = await ServiceBooking.findById(req.params.id);
      if (!booking) throw new NotFoundError('Booking not found');
      const { paymentStatus, nextBookingStatus, note } = req.body || {};

      if (paymentStatus) booking.paymentStatus = paymentStatus;
      if (nextBookingStatus && (BOOKING_TRANSITIONS[booking.status] || []).includes(nextBookingStatus)) {
        booking.status = nextBookingStatus;
        booking.timeline.push({
          status: nextBookingStatus,
          actorRole: 'PAYMENT_SYSTEM',
          note: note || `Payment status updated to ${paymentStatus}`,
        });
      }
      await booking.save();
      sendSuccess(res, booking);
    })
  );

  // ==========================================================
  // PHASE 3: DUTY & SHIFT SCHEDULING (CONFLICT VALIDATION)
  // ==========================================================
  app.post(
    '/shifts',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    validateBody(shiftCreateSchema),
    asyncHandler(async (req, res) => {
      const payload = req.validatedBody;
      const startTime = new Date(payload.startTime);
      const endTime = new Date(payload.endTime);
      if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime()) || endTime <= startTime) {
        throw new BadRequestError('Shift endTime must be after startTime');
      }

      await assertNoShiftOverlap({
        employeeIds: payload.assignedEmployeeIds,
        startTime,
        endTime,
      });

      const shift = await DutyShift.create({
        shiftCode: makeRef('SHF'),
        ...payload,
        startTime,
        endTime,
      });

      for (const empId of payload.assignedEmployeeIds || []) {
        await dispatchNotification({
          notificationServiceUrl: config.notificationServiceUrl,
          internalServiceKey: config.internalServiceKey,
          logger,
          correlationId: req.correlationId,
          payload: {
            type: 'SHIFT_ASSIGNED',
            title: `New Shift Assigned (${shift.shiftCode})`,
            message: `${shift.title} at ${shift.location}.`,
            audience: 'user',
            userId: empId,
            referenceId: shift.shiftCode,
          },
        });
      }

      sendCreated(res, shift, 'Duty shift created');
    })
  );

  app.get(
    '/shifts',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    asyncHandler(async (req, res) => {
      const filter = {};
      if (req.query.status) filter.status = String(req.query.status);
      if (req.query.unfilled === 'true') {
        filter.$expr = { $lt: [{ $size: '$assignedEmployeeIds' }, '$requiredCount'] };
      }
      const items = await DutyShift.find(filter).sort({ startTime: 1 }).limit(150).lean();
      sendSuccess(res, items);
    })
  );

  app.patch(
    '/shifts/:id',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    validateBody(shiftUpdateSchema),
    asyncHandler(async (req, res) => {
      const existing = await DutyShift.findById(req.params.id);
      if (!existing) throw new NotFoundError('Shift not found');

      const startTime = req.validatedBody.startTime ? new Date(req.validatedBody.startTime) : existing.startTime;
      const endTime = req.validatedBody.endTime ? new Date(req.validatedBody.endTime) : existing.endTime;
      const assignedEmployeeIds = req.validatedBody.assignedEmployeeIds ?? existing.assignedEmployeeIds;

      if (endTime <= startTime) throw new BadRequestError('Shift endTime must be after startTime');

      await assertNoShiftOverlap({
        employeeIds: assignedEmployeeIds,
        startTime,
        endTime,
        excludeShiftId: existing._id,
      });

      Object.assign(existing, req.validatedBody, { startTime, endTime, assignedEmployeeIds });
      await existing.save();
      sendSuccess(res, existing, 'Shift updated');
    })
  );

  // Employee self-service shift & attendance & leave endpoints
  app.get(
    '/shifts/my',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const items = await DutyShift.find({ assignedEmployeeIds: req.user.sub })
        .sort({ startTime: 1 })
        .lean();
      sendSuccess(res, items);
    })
  );

  app.post(
    '/shifts/change-request',
    requireAuth(config.jwtSecret),
    validateBody(shiftChangeRequestSchema),
    asyncHandler(async (req, res) => {
      const shift = await DutyShift.findOne({
        _id: req.validatedBody.shiftId,
        assignedEmployeeIds: req.user.sub,
      });
      if (!shift) throw new ForbiddenError('You are not assigned to this shift');

      const created = await ShiftChangeRequest.create({
        shiftId: shift._id,
        employeeId: req.user.sub,
        employeeName: req.user.fullName || req.user.email,
        reason: req.validatedBody.reason,
        preferredAlternative: req.validatedBody.preferredAlternative || '',
      });
      sendCreated(res, created, 'Shift change request submitted');
    })
  );

  app.get(
    '/admin/shifts/change-requests',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    asyncHandler(async (_req, res) => {
      const items = await ShiftChangeRequest.find().populate('shiftId').sort({ createdAt: -1 }).lean();
      sendSuccess(res, items);
    })
  );

  app.patch(
    '/admin/shifts/change-requests/:id',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    asyncHandler(async (req, res) => {
      const decision = String(req.body?.decision || '').toUpperCase();
      if (!['APPROVE', 'REJECT'].includes(decision)) {
        throw new BadRequestError('Decision must be APPROVE or REJECT');
      }
      const updated = await ShiftChangeRequest.findByIdAndUpdate(
        req.params.id,
        { $set: { status: decision === 'APPROVE' ? 'APPROVED' : 'REJECTED', reviewedBy: req.user.sub } },
        { new: true }
      ).lean();
      if (!updated) throw new NotFoundError('Shift change request not found');
      sendSuccess(res, updated, 'Shift change request reviewed');
    })
  );

  // Attendance Check-In / Check-Out (validates employee assignment!)
  app.post(
    '/attendance/check-in',
    requireAuth(config.jwtSecret),
    validateBody(attendanceCheckInSchema),
    asyncHandler(async (req, res) => {
      const { shiftId, locationConsent, geo, note } = req.validatedBody;
      const shift = await DutyShift.findOne({ _id: shiftId, assignedEmployeeIds: req.user.sub });
      if (!shift) {
        throw new ForbiddenError('Attendance rejected: you are not assigned to this duty shift');
      }

      const openRecord = await AttendanceRecord.findOne({
        employeeId: req.user.sub,
        shiftId,
        status: 'CHECKED_IN',
      });
      if (openRecord) {
        throw new ConflictError('You are already checked in for this shift');
      }

      const record = await AttendanceRecord.create({
        employeeId: req.user.sub,
        employeeEmail: req.user.email,
        shiftId,
        checkInAt: new Date(),
        locationConsent,
        geo: locationConsent && geo ? geo : { lat: null, lng: null },
        status: 'CHECKED_IN',
        note: note || '',
      });
      sendCreated(res, record, 'Checked in successfully');
    })
  );

  app.post(
    '/attendance/check-out',
    requireAuth(config.jwtSecret),
    validateBody(attendanceCheckOutSchema),
    asyncHandler(async (req, res) => {
      const record = await AttendanceRecord.findOne({
        _id: req.validatedBody.attendanceId,
        employeeId: req.user.sub,
        status: 'CHECKED_IN',
      });
      if (!record) throw new NotFoundError('Active attendance check-in not found');

      record.checkOutAt = new Date();
      record.status = 'CHECKED_OUT';
      if (req.validatedBody.note) record.note = req.validatedBody.note;
      await record.save();
      sendSuccess(res, record, 'Checked out successfully');
    })
  );

  app.get(
    '/attendance/my',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const items = await AttendanceRecord.find({ employeeId: req.user.sub })
        .populate('shiftId')
        .sort({ checkInAt: -1 })
        .limit(50)
        .lean();
      sendSuccess(res, items);
    })
  );

  app.get(
    '/admin/attendance',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    asyncHandler(async (_req, res) => {
      const items = await AttendanceRecord.find()
        .populate('shiftId')
        .sort({ checkInAt: -1 })
        .limit(100)
        .lean();
      sendSuccess(res, items);
    })
  );

  // Leave Requests & Approvals
  app.post(
    '/leaves',
    requireAuth(config.jwtSecret),
    validateBody(leaveRequestSchema),
    asyncHandler(async (req, res) => {
      const startDate = new Date(req.validatedBody.startDate);
      const endDate = new Date(req.validatedBody.endDate);
      if (endDate < startDate) throw new BadRequestError('Leave endDate cannot precede startDate');

      const leave = await LeaveRequest.create({
        leaveRef: makeRef('LVE'),
        employeeId: req.user.sub,
        employeeName: req.user.fullName || req.user.email,
        ...req.validatedBody,
        startDate,
        endDate,
      });
      sendCreated(res, leave, 'Leave request submitted');
    })
  );

  app.get(
    '/leaves/my',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const items = await LeaveRequest.find({ employeeId: req.user.sub }).sort({ createdAt: -1 }).lean();
      sendSuccess(res, items);
    })
  );

  app.get(
    '/admin/leaves',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    asyncHandler(async (_req, res) => {
      const items = await LeaveRequest.find().sort({ createdAt: -1 }).limit(100).lean();
      sendSuccess(res, items);
    })
  );

  app.patch(
    '/admin/leaves/:id',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    validateBody(leaveDecisionSchema),
    asyncHandler(async (req, res) => {
      const updated = await LeaveRequest.findByIdAndUpdate(
        req.params.id,
        {
          $set: {
            status: req.validatedBody.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED',
            reviewedBy: req.user.sub,
            reviewNote: req.validatedBody.reviewNote || '',
          },
        },
        { new: true }
      ).lean();
      if (!updated) throw new NotFoundError('Leave request not found');

      await dispatchNotification({
        notificationServiceUrl: config.notificationServiceUrl,
        internalServiceKey: config.internalServiceKey,
        logger,
        correlationId: req.correlationId,
        payload: {
          type: 'LEAVE_UPDATE',
          title: `Leave Request ${updated.status} (${updated.leaveRef})`,
          message: `Your ${updated.leaveType} leave request was ${updated.status.toLowerCase()}.`,
          audience: 'user',
          userId: updated.employeeId,
          referenceId: updated.leaveRef,
        },
      });

      sendSuccess(res, updated, 'Leave decision recorded');
    })
  );

  // ==========================================================
  // PHASE 2 & 3: SUPPORT TICKETS, INQUIRIES & CAREERS ADMIN
  // ==========================================================
  app.post(
    '/tickets',
    requireAuth(config.jwtSecret),
    validateBody(supportTicketCreateSchema),
    asyncHandler(async (req, res) => {
      const { bookingId, category, priority, subject, message } = req.validatedBody;
      const ticket = await SupportTicket.create({
        ticketNumber: makeRef('TKT'),
        customerId: req.user.sub,
        customerEmail: req.user.email,
        bookingId: bookingId || '',
        category,
        priority,
        subject,
        messages: [
          {
            senderId: req.user.sub,
            senderRole: req.user.role,
            senderName: req.user.fullName || 'Customer',
            body: message,
          },
        ],
      });
      sendCreated(res, ticket, 'Support ticket created');
    })
  );

  app.get(
    '/tickets/my',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const items = await SupportTicket.find({ customerId: req.user.sub }).sort({ updatedAt: -1 }).lean();
      sendSuccess(res, items);
    })
  );

  app.get(
    '/tickets/:id',
    requireAuth(config.jwtSecret),
    asyncHandler(async (req, res) => {
      const ticket = await SupportTicket.findById(req.params.id).lean();
      if (!ticket) throw new NotFoundError('Support ticket not found');
      const staff = ['ADMIN', 'SUPER_ADMIN', 'MANAGER', 'SUPPORT_AGENT'];
      if (ticket.customerId !== req.user.sub && !staff.includes(req.user.role)) {
        throw new ForbiddenError('Cannot access this support ticket');
      }
      sendSuccess(res, ticket);
    })
  );

  app.post(
    '/tickets/:id/messages',
    requireAuth(config.jwtSecret),
    validateBody(supportTicketReplySchema),
    asyncHandler(async (req, res) => {
      const ticket = await SupportTicket.findById(req.params.id);
      if (!ticket) throw new NotFoundError('Support ticket not found');
      const staff = ['ADMIN', 'SUPER_ADMIN', 'MANAGER', 'SUPPORT_AGENT'];
      const isStaff = staff.includes(req.user.role);
      if (ticket.customerId !== req.user.sub && !isStaff) {
        throw new ForbiddenError('Cannot reply to this support ticket');
      }

      ticket.messages.push({
        senderId: req.user.sub,
        senderRole: req.user.role,
        senderName: req.user.fullName || req.user.email,
        body: req.validatedBody.body,
      });
      if (isStaff && ticket.status === 'OPEN') ticket.status = 'IN_PROGRESS';
      await ticket.save();
      sendSuccess(res, ticket, 'Reply posted');
    })
  );

  app.get(
    '/admin/tickets',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER', 'SUPPORT_AGENT'),
    asyncHandler(async (_req, res) => {
      const items = await SupportTicket.find().sort({ updatedAt: -1 }).limit(100).lean();
      sendSuccess(res, items);
    })
  );

  app.patch(
    '/admin/tickets/:id',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER', 'SUPPORT_AGENT'),
    validateBody(supportTicketUpdateSchema),
    asyncHandler(async (req, res) => {
      const updated = await SupportTicket.findByIdAndUpdate(
        req.params.id,
        { $set: req.validatedBody },
        { new: true }
      ).lean();
      if (!updated) throw new NotFoundError('Support ticket not found');
      sendSuccess(res, updated, 'Support ticket updated');
    })
  );

  app.get(
    '/inquiries',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER', 'SUPPORT_AGENT'),
    asyncHandler(async (_req, res) => {
      const items = await ContactInquiry.find().sort({ createdAt: -1 }).limit(100).lean();
      sendSuccess(res, items);
    })
  );

  app.patch(
    '/inquiries/:id',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER', 'SUPPORT_AGENT'),
    validateBody(inquiryAdminUpdateSchema),
    asyncHandler(async (req, res) => {
      const updated = await ContactInquiry.findByIdAndUpdate(
        req.params.id,
        { $set: req.validatedBody },
        { new: true }
      ).lean();
      if (!updated) throw new NotFoundError('Inquiry not found');
      sendSuccess(res, updated, 'Inquiry updated');
    })
  );

  app.get(
    '/quotes',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER', 'FINANCE_MANAGER'),
    asyncHandler(async (_req, res) => {
      const items = await QuoteBooking.find().sort({ createdAt: -1 }).limit(100).lean();
      sendSuccess(res, items);
    })
  );

  app.patch(
    '/quotes/:id/status',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    validateBody(bookingStatusSchema),
    asyncHandler(async (req, res) => {
      const updated = await QuoteBooking.findByIdAndUpdate(
        req.params.id,
        { $set: req.validatedBody },
        { new: true }
      ).lean();
      if (!updated) throw new NotFoundError('Quote booking not found');
      sendSuccess(res, updated, 'Quote status updated');
    })
  );

  app.get(
    '/careers/applications',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    asyncHandler(async (_req, res) => {
      const items = await JobApplication.find().sort({ createdAt: -1 }).limit(100).lean();
      sendSuccess(res, items);
    })
  );

  app.patch(
    '/careers/applications/:id',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER'),
    asyncHandler(async (req, res) => {
      const status = req.body?.status;
      if (!['new', 'shortlisted', 'interviewing', 'hired', 'archived'].includes(status)) {
        throw new BadRequestError('Invalid application status');
      }
      const updated = await JobApplication.findByIdAndUpdate(
        req.params.id,
        { $set: { status } },
        { new: true }
      ).lean();
      if (!updated) throw new NotFoundError('Job application not found');
      sendSuccess(res, updated, 'Application status updated');
    })
  );

  // ==========================================================
  // PHASE 3: REAL AGGREGATED ANALYTICS & CSV/PDF EXPORTS
  // ==========================================================
  async function computeOperationalAnalytics({ from, to, serviceSlug } = {}) {
    const dateFilter = {};
    if (from || to) {
      dateFilter.createdAt = {};
      if (from) dateFilter.createdAt.$gte = new Date(from);
      if (to) dateFilter.createdAt.$lte = new Date(to);
    }
    const bookingFilter = { ...dateFilter };
    if (serviceSlug) bookingFilter.serviceSlug = String(serviceSlug);

    const [
      inquiriesCount,
      quotesCount,
      applicationsCount,
      bookings,
      quotations,
      openTicketsCount,
      shifts,
      attendanceCount,
      quotesByService,
    ] = await Promise.all([
      ContactInquiry.countDocuments(dateFilter),
      QuoteBooking.countDocuments(dateFilter),
      JobApplication.countDocuments(dateFilter),
      ServiceBooking.find(bookingFilter).lean(),
      Quotation.find(dateFilter).lean(),
      SupportTicket.countDocuments({ status: { $in: ['OPEN', 'IN_PROGRESS'] } }),
      DutyShift.find(dateFilter).lean(),
      AttendanceRecord.countDocuments(dateFilter),
      QuoteBooking.aggregate([
        { $match: dateFilter },
        { $group: { _id: '$serviceSlug', count: { $sum: 1 } } },
        { $project: { _id: 0, serviceSlug: '$_id', count: 1 } },
      ]),
    ]);

    const totalBookings = bookings.length;
    const activeBookings = bookings.filter((b) =>
      ['CONFIRMED', 'ASSIGNED', 'IN_PROGRESS'].includes(b.status)
    ).length;
    const pendingBookings = bookings.filter((b) =>
      ['PENDING', 'UNDER_REVIEW', 'QUOTE_SENT', 'AWAITING_PAYMENT'].includes(b.status)
    ).length;
    const completedBookings = bookings.filter((b) => b.status === 'COMPLETED').length;
    const cancelledBookings = bookings.filter((b) => ['CANCELLED', 'REJECTED'].includes(b.status)).length;

    const totalQuotations = quotations.length;
    const acceptedQuotations = quotations.filter((q) => q.status === 'ACCEPTED').length;
    const quotationConversionRatePct =
      totalQuotations > 0 ? Math.round((acceptedQuotations / totalQuotations) * 1000) / 10 : 0;
    const completionRatePct =
      totalBookings > 0 ? Math.round((completedBookings / totalBookings) * 1000) / 10 : 0;
    const cancellationRatePct =
      totalBookings > 0 ? Math.round((cancelledBookings / totalBookings) * 1000) / 10 : 0;

    const unfilledShiftsCount = shifts.filter(
      (s) => (s.assignedEmployeeIds?.length || 0) < (s.requiredCount || 1)
    ).length;

    // Group bookings by serviceSlug for popularity chart
    const servicePopularityMap = {};
    for (const b of bookings) {
      servicePopularityMap[b.serviceSlug] = (servicePopularityMap[b.serviceSlug] || 0) + 1;
    }
    const servicePopularity = Object.entries(servicePopularityMap).map(([slug, count]) => ({
      serviceSlug: slug,
      count,
    }));

    return {
      inquiriesCount,
      totalInquiries: inquiriesCount,
      quotesCount,
      applicationsCount,
      bookingsCount: totalBookings,
      totalBookings,
      activeBookings,
      pendingBookings,
      completedBookings,
      cancelledBookings,
      completionRatePct,
      cancellationRatePct,
      totalQuotations,
      acceptedQuotations,
      quotationConversionRatePct,
      openTicketsCount,
      totalShifts: shifts.length,
      unfilledShiftsCount,
      attendanceCount,
      quotesByService,
      servicePopularity,
    };
  }

  app.get(
    '/analytics/summary',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER', 'FINANCE_MANAGER'),
    asyncHandler(async (req, res) => {
      const report = await computeOperationalAnalytics(req.query);
      sendSuccess(res, report);
    })
  );

  app.get(
    '/analytics/export/csv',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER', 'FINANCE_MANAGER'),
    asyncHandler(async (req, res) => {
      const report = await computeOperationalAnalytics(req.query);
      const rows = [
        ['Metric', 'Value'],
        ['Total Bookings', report.totalBookings],
        ['Active Bookings', report.activeBookings],
        ['Pending Bookings', report.pendingBookings],
        ['Completed Bookings', report.completedBookings],
        ['Completion Rate (%)', report.completionRatePct],
        ['Cancellation Rate (%)', report.cancellationRatePct],
        ['Total Quotations', report.totalQuotations],
        ['Quotation Conversion Rate (%)', report.quotationConversionRatePct],
        ['Total Inquiries', report.totalInquiries],
        ['Total Shifts', report.totalShifts],
        ['Unfilled Shifts', report.unfilledShiftsCount],
        ['Attendance Check-Ins', report.attendanceCount],
      ];
      const csv = rows.map((r) => r.join(',')).join('\n');
      res.setHeader('content-type', 'text/csv');
      res.setHeader('content-disposition', 'attachment; filename="safetrue-analytics.csv"');
      return res.send(csv);
    })
  );

  app.get(
    '/analytics/export/pdf',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER', 'FINANCE_MANAGER'),
    asyncHandler(async (req, res) => {
      const report = await computeOperationalAnalytics(req.query);
      const pdf = await buildAnalyticsPdfBuffer(report);
      res.setHeader('content-type', 'application/pdf');
      res.setHeader('content-disposition', 'attachment; filename="safetrue-analytics.pdf"');
      return res.send(pdf);
    })
  );

  app.get(
    '/admin/user-submissions',
    requireAuth(config.jwtSecret),
    requireRole('ADMIN', 'SUPER_ADMIN', 'MANAGER', 'FINANCE_MANAGER', 'SUPPORT_AGENT'),
    asyncHandler(async (req, res) => {
      const limit = Math.min(200, Math.max(1, Number(req.query.limit || 50)));
      const type = req.query.type ? String(req.query.type).toLowerCase() : null;

      const [inquiries, quotes, applications, bookings, tickets] = await Promise.all([
        !type || type === 'inquiries'
          ? ContactInquiry.find()
              .select('referenceCode fullName phone email organization category serviceSlug city message preferredLanguage createdAt')
              .sort({ createdAt: -1 })
              .limit(limit)
              .lean()
          : [],
        !type || type === 'quotes'
          ? QuoteBooking.find()
              .select('referenceCode fullName phone email organization serviceSlug industry location personnelCount shiftRequirement notes createdAt')
              .sort({ createdAt: -1 })
              .limit(limit)
              .lean()
          : [],
        !type || type === 'applications'
          ? JobApplication.find()
              .select('referenceCode fullName phone email positionId positionTitle experienceYears location notes createdAt')
              .sort({ createdAt: -1 })
              .limit(limit)
              .lean()
          : [],
        !type || type === 'bookings'
          ? ServiceBooking.find()
              .select('referenceCode customerName customerEmail serviceSlug serviceCategory location shiftRequirement personnelCount expectedDuration notes createdAt')
              .sort({ createdAt: -1 })
              .limit(limit)
              .lean()
          : [],
        !type || type === 'tickets'
          ? SupportTicket.find()
              .select('ticketNumber customerName customerEmail category priority subject messages createdAt')
              .sort({ createdAt: -1 })
              .limit(limit)
              .lean()
          : [],
      ]);

      const sanitizedTickets = tickets.map((t) => ({
        ...t,
        messages: Array.isArray(t.messages)
          ? t.messages.filter((m) => String(m.senderRole || '').toUpperCase() === 'CUSTOMER')
          : [],
      }));

      sendSuccess(res, {
        counts: {
          inquiries: inquiries.length,
          quotes: quotes.length,
          applications: applications.length,
          bookings: bookings.length,
          tickets: sanitizedTickets.length,
        },
        inquiries,
        quotes,
        applications,
        bookings,
        tickets: sanitizedTickets,
      });
    })
  );

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));

  return { app, config, logger };
}
