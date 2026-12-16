import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    order: { type: Number, default: 0 },
    category: { type: String, required: true },
    title: { type: String, required: true },
    shortDescription: { type: String, required: true },
    description: { type: String, required: true },
    image: { type: String, required: true },
    features: { type: [String], default: [] },
    benefits: { type: [String], default: [] },
    industriesServed: { type: [String], default: [] },
    isFeatured: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const industrySchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    order: { type: Number, default: 0 },
    name: { type: String, required: true },
    summary: { type: String, required: true },
    recommendedServices: { type: [String], default: [] },
    icon: { type: String, default: 'Building2' },
  },
  { timestamps: true }
);

const faqSchema = new mongoose.Schema(
  {
    order: { type: Number, default: 0 },
    category: { type: String, required: true },
    question: { type: String, required: true },
    answer: { type: String, required: true },
  },
  { timestamps: true }
);

const jobOpeningSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    department: { type: String, required: true },
    location: { type: String, required: true },
    employmentType: { type: String, default: 'Full-Time' },
    experience: { type: String, required: true },
    summary: { type: String, required: true },
    requirements: { type: [String], default: [] },
    isOpen: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const ServiceItem = mongoose.models.ServiceItem || mongoose.model('ServiceItem', serviceSchema);
export const IndustryItem = mongoose.models.IndustryItem || mongoose.model('IndustryItem', industrySchema);
export const FaqItem = mongoose.models.FaqItem || mongoose.model('FaqItem', faqSchema);
export const JobOpening = mongoose.models.JobOpening || mongoose.model('JobOpening', jobOpeningSchema);
