import { z } from 'zod';
import {
  AVAILABILITY_STATUSES,
  BOOKING_STATUSES,
  EMPLOYMENT_STATUSES,
  LEAVE_TYPES,
  ROLE_LIST,
  SHIFT_STATUSES,
} from '@safetrue/config/constants';

const phoneRegex = /^[6-9]\d{9}$/;

export const INQUIRY_CATEGORIES = [
  'general',
  'quotation',
  'security_audit',
  'complaint',
  'partnership',
  'careers',
];

export const SERVICE_SLUGS = [
  'security-guard-services',
  'cctv-installation-surveillance',
  'manpower-supply',
  'dog-squad-services',
  'advanced-security-solutions',
];

export const contactInquirySchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid 10-digit Indian mobile number'),
  email: z.string().trim().email('Enter a valid email address').optional().or(z.literal('')),
  organization: z.string().trim().max(150).optional().or(z.literal('')),
  category: z.enum(INQUIRY_CATEGORIES).default('general'),
  serviceSlug: z.string().trim().optional().or(z.literal('')),
  city: z.string().trim().max(100).optional().or(z.literal('')),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(2000),
  preferredLanguage: z.enum(['en', 'or', 'hi']).default('en'),
});

export const quoteRequestSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid 10-digit Indian mobile number'),
  email: z.string().trim().email('Enter a valid email address').optional().or(z.literal('')),
  organization: z.string().trim().min(2, 'Organization or site name is required').max(150),
  serviceSlug: z.enum(SERVICE_SLUGS),
  industry: z.string().trim().min(2, 'Please select an industry'),
  location: z.string().trim().min(2, 'Site location is required').max(150),
  personnelCount: z.coerce.number().int().min(1).max(5000).optional(),
  shiftRequirement: z.enum(['day', 'night', '24x7', 'custom']).default('24x7'),
  notes: z.string().trim().max(2000).optional().or(z.literal('')),
});

export const jobApplicationSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid 10-digit Indian mobile number'),
  email: z.string().trim().email('Enter a valid email address').optional().or(z.literal('')),
  positionId: z.string().trim().min(1, 'Please select a position'),
  positionTitle: z.string().trim().min(2).max(150),
  city: z.string().trim().min(2, 'City or district is required').max(100),
  experienceYears: z.coerce.number().min(0).max(50),
  qualifications: z.string().trim().min(2, 'Please mention your education or training').max(500),
  previousEmployer: z.string().trim().max(150).optional().or(z.literal('')),
  hasPoliceVerification: z.boolean().default(false),
  coverNote: z.string().trim().max(1500).optional().or(z.literal('')),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid 10-digit Indian mobile number').optional(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  preferredLanguage: z.enum(['en', 'or', 'hi']).default('en'),
  role: z.enum(ROLE_LIST).optional(),
});

export const otpSendSchema = z.object({
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid 10-digit Indian mobile number'),
});

export const otpVerifySchema = z.object({
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid 10-digit Indian mobile number'),
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, 'Reset token is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const emailVerifySchema = z.object({
  token: z.string().trim().min(10, 'Verification token is required'),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid 10-digit Indian mobile number').optional().or(z.literal('')),
  organization: z.string().trim().max(150).optional().or(z.literal('')),
  designation: z.string().trim().max(100).optional().or(z.literal('')),
  gstin: z.string().trim().max(20).optional().or(z.literal('')),
  preferredLanguage: z.enum(['en', 'or', 'hi']).default('en'),
});

export const addressSchema = z.object({
  label: z.string().trim().min(2).max(60),
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional().or(z.literal('')),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100).default('Odisha'),
  postalCode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
  landmark: z.string().trim().max(150).optional().or(z.literal('')),
  isDefault: z.boolean().default(false),
});

export const preferencesSchema = z.object({
  preferredLanguage: z.enum(['en', 'or', 'hi']).default('en'),
  notifyInApp: z.boolean().default(true),
  notifyEmail: z.boolean().default(true),
  notifySms: z.boolean().default(false),
  defaultShift: z.enum(['day', 'night', '24x7', 'custom']).default('24x7'),
});

export const reviewSchema = z.object({
  bookingId: z.string().trim().optional().or(z.literal('')),
  serviceSlug: z.enum(SERVICE_SLUGS),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(120),
  comment: z.string().trim().min(10).max(1000),
  organization: z.string().trim().max(120).optional().or(z.literal('')),
});

export const bookingCreateSchema = z.object({
  serviceSlug: z.enum(SERVICE_SLUGS),
  serviceCategory: z.string().trim().min(2).max(100),
  requirements: z.string().trim().min(10, 'Describe your requirements (min 10 chars)').max(2000),
  personnelCount: z.coerce.number().int().min(1).max(2000).optional(),
  cameraCount: z.coerce.number().int().min(1).max(2000).optional(),
  qualifications: z.string().trim().max(300).optional().or(z.literal('')),
  location: z.string().trim().min(2, 'Service location is required').max(250),
  addressId: z.string().trim().optional().or(z.literal('')),
  startDate: z.string().trim().min(4, 'Start date is required'),
  expectedDuration: z.string().trim().min(2, 'Expected duration is required').max(100),
  shiftRequirement: z.enum(['day', 'night', '24x7', 'custom']).default('24x7'),
  specialInstructions: z.string().trim().max(1500).optional().or(z.literal('')),
  attachments: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(150),
        mimeType: z.string().trim().max(100).optional(),
        sizeBytes: z.coerce.number().int().min(0).optional(),
        url: z.string().trim().max(500).optional(),
      })
    )
    .max(5)
    .optional(),
});

export const bookingTransitionSchema = z.object({
  status: z.enum(BOOKING_STATUSES),
  note: z.string().trim().max(1000).optional().or(z.literal('')),
  assignedStaffIds: z.array(z.string().trim()).optional(),
});

export const bookingModificationSchema = z.object({
  requestedChanges: z.string().trim().min(10).max(1500),
});

export const bookingCancelSchema = z.object({
  reason: z.string().trim().min(5, 'Please provide a cancellation reason').max(1000),
});

export const quotationCreateSchema = z.object({
  bookingId: z.string().trim().min(1),
  baseAmount: z.coerce.number().min(1, 'Base amount must be greater than 0'),
  serviceCharges: z.coerce.number().min(0).default(0),
  taxRate: z.coerce.number().min(0).max(50).default(18),
  discountAmount: z.coerce.number().min(0).default(0),
  termsAndConditions: z.string().trim().min(10).max(3000),
  validUntil: z.string().trim().min(4),
  lineItems: z
    .array(
      z.object({
        description: z.string().trim().min(2).max(200),
        quantity: z.coerce.number().min(1),
        unitPrice: z.coerce.number().min(0),
      })
    )
    .optional(),
});

export const quotationDecisionSchema = z.object({
  decision: z.enum(['ACCEPT', 'REJECT', 'REQUEST_MODIFICATION']),
  note: z.string().trim().max(1000).optional().or(z.literal('')),
});

export const paymentOrderSchema = z.object({
  bookingId: z.string().trim().min(1),
  quotationId: z.string().trim().min(1),
});

export const paymentVerifySchema = z.object({
  paymentId: z.string().trim().min(1),
  razorpayOrderId: z.string().trim().min(1),
  razorpayPaymentId: z.string().trim().min(1),
  razorpaySignature: z.string().trim().min(1),
  method: z.string().trim().optional(),
});

export const refundRequestSchema = z.object({
  paymentId: z.string().trim().min(1),
  reason: z.string().trim().min(5).max(1000),
});

export const refundDecisionSchema = z.object({
  decision: z.enum(['APPROVE', 'REJECT']),
  note: z.string().trim().max(500).optional(),
});

export const supportTicketCreateSchema = z.object({
  bookingId: z.string().trim().optional().or(z.literal('')),
  category: z.enum(['BOOKING', 'BILLING', 'SERVICE_QUALITY', 'TECHNICAL', 'GENERAL']),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
  subject: z.string().trim().min(5).max(200),
  message: z.string().trim().min(10).max(2000),
});

export const supportTicketReplySchema = z.object({
  body: z.string().trim().min(2).max(2000),
});

export const supportTicketUpdateSchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  assignedTo: z.string().trim().optional().nullable(),
  resolutionNote: z.string().trim().max(1000).optional(),
});

export const siteConfigUpdateSchema = z.object({
  email: z.string().trim().email().nullable().optional(),
  officeHours: z.string().trim().max(200).nullable().optional(),
  registrations: z
    .array(
      z.object({
        label: z.string().trim().min(2).max(80),
        value: z.string().trim().min(2).max(120),
        verified: z.boolean().default(true),
      })
    )
    .optional(),
  socialLinks: z
    .object({
      linkedin: z.string().url().nullable().optional(),
      facebook: z.string().url().nullable().optional(),
      instagram: z.string().url().nullable().optional(),
      x: z.string().url().nullable().optional(),
    })
    .optional(),
  verifiedStats: z
    .array(
      z.object({
        label: z.string().trim().min(2).max(80),
        value: z.string().trim().min(1).max(40),
        note: z.string().trim().max(160).optional(),
      })
    )
    .optional(),
  testimonials: z
    .array(
      z.object({
        clientName: z.string().trim().min(2).max(100),
        organization: z.string().trim().min(2).max(120),
        role: z.string().trim().max(80).optional(),
        quote: z.string().trim().min(10).max(600),
        serviceName: z.string().trim().max(100).optional(),
        verified: z.boolean().default(true),
      })
    )
    .optional(),
  teamMembers: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(100),
        designation: z.string().trim().min(2).max(100),
        department: z.string().trim().max(100).optional(),
        bio: z.string().trim().max(500).optional(),
      })
    )
    .optional(),
  cmsContent: z
    .object({
      heroHeadline: z.string().trim().max(200).optional(),
      heroSubheadline: z.string().trim().max(500).optional(),
      bannerText: z.string().trim().max(300).nullable().optional(),
      seoTitle: z.string().trim().max(160).optional(),
      seoDescription: z.string().trim().max(320).optional(),
    })
    .optional(),
  maintenanceMode: z.boolean().optional(),
});

export const bookingStatusSchema = z.object({
  status: z.enum(['new', 'in_review', 'quoted', 'scheduled', 'active', 'closed']),
  adminNotes: z.string().trim().max(1000).optional(),
});

// ==========================================================
// PHASE 3: EMPLOYEE, SCHEDULING, ATTENDANCE, CMS & ADMIN SCHEMAS
// ==========================================================

export const employeeCreateSchema = z.object({
  userId: z.string().trim().optional().or(z.literal('')),
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid 10-digit Indian mobile number'),
  designation: z.string().trim().min(2).max(100),
  department: z.string().trim().min(2).max(100).default('Physical Security Operations'),
  identityType: z.enum(['AADHAAR', 'PAN', 'VOTER_ID', 'PASSPORT']).default('AADHAAR'),
  identityLast4: z.string().trim().regex(/^\d{4}$/, 'Provide last 4 digits only for security'),
  skills: z.array(z.string().trim().min(1)).default([]),
  qualifications: z.string().trim().max(300).default(''),
  employmentStatus: z.enum(EMPLOYMENT_STATUSES).default('ACTIVE'),
  availabilityStatus: z.enum(AVAILABILITY_STATUSES).default('AVAILABLE'),
  assignedLocations: z.array(z.string().trim()).default([]),
  emergencyContact: z.object({
    name: z.string().trim().min(2).max(100),
    relation: z.string().trim().min(2).max(60),
    phone: z.string().trim().regex(phoneRegex),
  }),
  documents: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(120),
        docType: z.string().trim().min(2).max(60),
        verified: z.boolean().default(false),
      })
    )
    .default([]),
});

export const employeeUpdateSchema = employeeCreateSchema.partial();

export const shiftCreateSchema = z.object({
  bookingId: z.string().trim().optional().or(z.literal('')),
  title: z.string().trim().min(3).max(150),
  location: z.string().trim().min(2).max(200),
  startTime: z.string().trim().min(4),
  endTime: z.string().trim().min(4),
  requiredCount: z.coerce.number().int().min(1).max(200).default(1),
  assignedEmployeeIds: z.array(z.string().trim()).default([]),
  notes: z.string().trim().max(1000).optional().or(z.literal('')),
});

export const shiftUpdateSchema = z.object({
  title: z.string().trim().min(3).max(150).optional(),
  location: z.string().trim().min(2).max(200).optional(),
  startTime: z.string().trim().optional(),
  endTime: z.string().trim().optional(),
  requiredCount: z.coerce.number().int().min(1).max(200).optional(),
  assignedEmployeeIds: z.array(z.string().trim()).optional(),
  status: z.enum(SHIFT_STATUSES).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const shiftChangeRequestSchema = z.object({
  shiftId: z.string().trim().min(1),
  reason: z.string().trim().min(5).max(500),
  preferredAlternative: z.string().trim().max(300).optional().or(z.literal('')),
});

export const attendanceCheckInSchema = z.object({
  shiftId: z.string().trim().min(1),
  locationConsent: z.boolean().default(false),
  geo: z
    .object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
    })
    .optional(),
  note: z.string().trim().max(500).optional().or(z.literal('')),
});

export const attendanceCheckOutSchema = z.object({
  attendanceId: z.string().trim().min(1),
  note: z.string().trim().max(500).optional().or(z.literal('')),
});

export const leaveRequestSchema = z.object({
  leaveType: z.enum(LEAVE_TYPES),
  startDate: z.string().trim().min(4),
  endDate: z.string().trim().min(4),
  reason: z.string().trim().min(5).max(1000),
});

export const leaveDecisionSchema = z.object({
  decision: z.enum(['APPROVE', 'REJECT']),
  reviewNote: z.string().trim().max(500).optional().or(z.literal('')),
});

export const serviceAdminSchema = z.object({
  slug: z.string().trim().min(3).max(100),
  category: z.string().trim().min(2).max(100),
  title: z.string().trim().min(3).max(150),
  shortDescription: z.string().trim().min(10).max(400),
  description: z.string().trim().min(10).max(2000),
  image: z.string().trim().default('/images/service-guard.svg'),
  basePriceInr: z.coerce.number().min(0).default(0),
  features: z.array(z.string().trim()).default([]),
  benefits: z.array(z.string().trim()).default([]),
  industriesServed: z.array(z.string().trim()).default([]),
  translations: z
    .object({
      or: z.object({ title: z.string().optional(), shortDescription: z.string().optional() }).optional(),
      hi: z.object({ title: z.string().optional(), shortDescription: z.string().optional() }).optional(),
    })
    .optional(),
  isFeatured: z.boolean().default(true),
  isActive: z.boolean().default(true),
});

export const inquiryAdminUpdateSchema = z.object({
  status: z.enum(['new', 'in_review', 'quoted', 'scheduled', 'active', 'closed']).optional(),
  assignedTo: z.string().trim().optional().nullable(),
  adminNotes: z.string().trim().max(1000).optional(),
});

export const adminBroadcastNotificationSchema = z.object({
  targetRole: z.enum(['ALL', 'CUSTOMER', 'EMPLOYEE', 'ADMIN', 'MANAGER']).default('ALL'),
  type: z.string().trim().default('ANNOUNCEMENT'),
  title: z.string().trim().min(3).max(160),
  message: z.string().trim().min(5).max(1000),
  templateKey: z.string().trim().optional(),
  sendEmail: z.boolean().default(false),
});
