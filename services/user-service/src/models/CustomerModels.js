import mongoose from 'mongoose';

const customerProfileSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, default: '' },
    organization: { type: String, default: '' },
    designation: { type: String, default: '' },
    gstin: { type: String, default: '' },
    preferredLanguage: { type: String, enum: ['en', 'or', 'hi'], default: 'en' },
  },
  { timestamps: true }
);

const customerAddressSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    label: { type: String, required: true, trim: true },
    line1: { type: String, required: true, trim: true },
    line2: { type: String, default: '' },
    city: { type: String, required: true, trim: true },
    state: { type: String, default: 'Odisha' },
    postalCode: { type: String, required: true, trim: true },
    landmark: { type: String, default: '' },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const customerPreferenceSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    preferredLanguage: { type: String, enum: ['en', 'or', 'hi'], default: 'en' },
    notifyInApp: { type: Boolean, default: true },
    notifyEmail: { type: Boolean, default: true },
    notifySms: { type: Boolean, default: false },
    defaultShift: { type: String, enum: ['day', 'night', '24x7', 'custom'], default: '24x7' },
  },
  { timestamps: true }
);

const serviceReviewSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    authorName: { type: String, required: true },
    organization: { type: String, default: '' },
    bookingId: { type: String, default: null },
    serviceSlug: { type: String, required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, required: true, trim: true },
    comment: { type: String, required: true, trim: true },
    isVerified: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const CustomerProfile =
  mongoose.models.CustomerProfile || mongoose.model('CustomerProfile', customerProfileSchema);
export const CustomerAddress =
  mongoose.models.CustomerAddress || mongoose.model('CustomerAddress', customerAddressSchema);
export const CustomerPreference =
  mongoose.models.CustomerPreference || mongoose.model('CustomerPreference', customerPreferenceSchema);
export const ServiceReview =
  mongoose.models.ServiceReview || mongoose.model('ServiceReview', serviceReviewSchema);
