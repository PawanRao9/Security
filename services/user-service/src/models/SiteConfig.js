import mongoose from 'mongoose';
import { companyProfileDefaults } from '@safetrue/config';

const siteConfigSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'public_profile' },
    companyName: { type: String, default: companyProfileDefaults.companyName },
    shortName: { type: String, default: companyProfileDefaults.shortName },
    tagline: { type: String, default: companyProfileDefaults.tagline },
    phones: { type: [String], default: companyProfileDefaults.phones },
    whatsappNumber: { type: String, default: companyProfileDefaults.whatsappNumber },
    address: { type: mongoose.Schema.Types.Mixed, default: companyProfileDefaults.address },
    email: { type: String, default: null },
    officeHours: { type: String, default: null },
    registrations: { type: [mongoose.Schema.Types.Mixed], default: [] },
    socialLinks: { type: mongoose.Schema.Types.Mixed, default: companyProfileDefaults.socialLinks },
    verifiedStats: { type: [mongoose.Schema.Types.Mixed], default: [] },
    testimonials: { type: [mongoose.Schema.Types.Mixed], default: [] },
    teamMembers: { type: [mongoose.Schema.Types.Mixed], default: [] },
    cmsContent: { type: mongoose.Schema.Types.Mixed, default: {} },
    maintenanceMode: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const SiteConfig = mongoose.models.SiteConfig || mongoose.model('SiteConfig', siteConfigSchema);
