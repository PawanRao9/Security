import mongoose from 'mongoose';

const contactInquirySchema = new mongoose.Schema(
  {
    referenceCode: { type: String, required: true, unique: true },
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, default: '' },
    organization: { type: String, default: '' },
    category: { type: String, default: 'general' },
    serviceSlug: { type: String, default: '' },
    city: { type: String, default: '' },
    message: { type: String, required: true },
    preferredLanguage: { type: String, default: 'en' },
    status: {
      type: String,
      enum: ['new', 'in_review', 'quoted', 'scheduled', 'active', 'closed'],
      default: 'new',
    },
    adminNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

const quoteBookingSchema = new mongoose.Schema(
  {
    referenceCode: { type: String, required: true, unique: true },
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, default: '' },
    organization: { type: String, required: true },
    serviceSlug: { type: String, required: true },
    industry: { type: String, required: true },
    location: { type: String, required: true },
    personnelCount: { type: Number, default: null },
    shiftRequirement: { type: String, default: '24x7' },
    notes: { type: String, default: '' },
    status: {
      type: String,
      enum: ['new', 'in_review', 'quoted', 'scheduled', 'active', 'closed'],
      default: 'new',
    },
    adminNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

const jobApplicationSchema = new mongoose.Schema(
  {
    referenceCode: { type: String, required: true, unique: true },
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, default: '' },
    positionId: { type: String, required: true },
    positionTitle: { type: String, required: true },
    city: { type: String, required: true },
    experienceYears: { type: Number, required: true },
    qualifications: { type: String, required: true },
    previousEmployer: { type: String, default: '' },
    hasPoliceVerification: { type: Boolean, default: false },
    coverNote: { type: String, default: '' },
    status: {
      type: String,
      enum: ['new', 'shortlisted', 'interviewing', 'hired', 'archived'],
      default: 'new',
    },
  },
  { timestamps: true }
);

export const ContactInquiry =
  mongoose.models.ContactInquiry || mongoose.model('ContactInquiry', contactInquirySchema);
export const QuoteBooking =
  mongoose.models.QuoteBooking || mongoose.model('QuoteBooking', quoteBookingSchema);
export const JobApplication =
  mongoose.models.JobApplication || mongoose.model('JobApplication', jobApplicationSchema);
