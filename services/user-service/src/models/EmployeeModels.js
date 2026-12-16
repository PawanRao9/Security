import mongoose from 'mongoose';
import { AVAILABILITY_STATUSES, EMPLOYMENT_STATUSES } from '@safetrue/config/constants';

const employeeProfileSchema = new mongoose.Schema(
  {
    employeeCode: { type: String, required: true, unique: true, index: true },
    userId: { type: String, default: null, index: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, unique: true, index: true },
    phone: { type: String, required: true, trim: true },
    designation: { type: String, required: true, trim: true },
    department: { type: String, default: 'Physical Security Operations' },
    identityType: { type: String, enum: ['AADHAAR', 'PAN', 'VOTER_ID', 'PASSPORT'], default: 'AADHAAR' },
    identityLast4: { type: String, required: true },
    skills: { type: [String], default: [] },
    qualifications: { type: String, default: '' },
    employmentStatus: { type: String, enum: EMPLOYMENT_STATUSES, default: 'ACTIVE', index: true },
    availabilityStatus: { type: String, enum: AVAILABILITY_STATUSES, default: 'AVAILABLE', index: true },
    assignedLocations: { type: [String], default: [] },
    emergencyContact: {
      name: { type: String, required: true },
      relation: { type: String, required: true },
      phone: { type: String, required: true },
    },
    documents: {
      type: [
        {
          title: String,
          docType: String,
          verified: { type: Boolean, default: false },
          uploadedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

const customerAdminNoteSchema = new mongoose.Schema(
  {
    customerUserId: { type: String, required: true, index: true },
    authorId: { type: String, required: true },
    authorEmail: { type: String, default: '' },
    note: { type: String, required: true },
  },
  { timestamps: true }
);

export const EmployeeProfile =
  mongoose.models.EmployeeProfile || mongoose.model('EmployeeProfile', employeeProfileSchema);
export const CustomerAdminNote =
  mongoose.models.CustomerAdminNote || mongoose.model('CustomerAdminNote', customerAdminNoteSchema);
