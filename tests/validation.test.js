import { describe, expect, it } from 'vitest';
import {
  contactInquirySchema,
  jobApplicationSchema,
  quoteRequestSchema,
  siteConfigUpdateSchema,
} from '../packages/validation/src/index.js';

describe('@safetrue/validation schemas', () => {
  it('validates a valid contact inquiry payload', () => {
    const res = contactInquirySchema.safeParse({
      fullName: 'Ramesh Dash',
      phone: '9205535973',
      category: 'quotation',
      serviceSlug: 'security-guard-services',
      message: 'Need 4 security guards for our commercial building in Bhadrak.',
      preferredLanguage: 'or',
    });
    expect(res.success).toBe(true);
  });

  it('rejects invalid 10-digit Indian mobile numbers', () => {
    const res = contactInquirySchema.safeParse({
      fullName: 'Ramesh Dash',
      phone: '12345',
      message: 'Need security inquiry details for campus.',
    });
    expect(res.success).toBe(false);
  });

  it('validates a quote request payload', () => {
    const res = quoteRequestSchema.safeParse({
      fullName: 'Anita Mohanty',
      phone: '8260543220',
      organization: 'Bhadrak Diagnostic Center',
      serviceSlug: 'cctv-installation-surveillance',
      industry: 'Hospitals',
      location: 'Charampa, Bhadrak',
      personnelCount: 16,
      shiftRequirement: '24x7',
    });
    expect(res.success).toBe(true);
  });

  it('validates a job application payload', () => {
    const res = jobApplicationSchema.safeParse({
      fullName: 'Suresh Nayak',
      phone: '9876543210',
      positionId: 'ST-SEC-01',
      positionTitle: 'Security Guard (Day / Night Shift)',
      city: 'Bhadrak',
      experienceYears: 2,
      qualifications: '12th Pass with security training',
      hasPoliceVerification: true,
    });
    expect(res.success).toBe(true);
  });

  it('allows nullable unconfirmed fields in siteConfigUpdateSchema', () => {
    const res = siteConfigUpdateSchema.safeParse({
      email: null,
      officeHours: null,
      maintenanceMode: false,
    });
    expect(res.success).toBe(true);
  });
});
