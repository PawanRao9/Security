import mongoose from 'mongoose';
import { ROLE_LIST } from '@safetrue/config';

const authUserSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, trim: true, default: null, index: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: [...ROLE_LIST, 'customer', 'employee', 'admin'],
      default: 'CUSTOMER',
    },
    preferredLanguage: { type: String, enum: ['en', 'or', 'hi'], default: 'en' },
    isEmailVerified: { type: Boolean, default: false },
    isPhoneVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    deactivatedAt: { type: Date, default: null },
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const refreshTokenSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'AuthUser', required: true, index: true },
    familyId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, index: true },
    revokedAt: { type: Date, default: null },
    replacedByHash: { type: String, default: null },
    userAgent: { type: String, default: '' },
    ipAddress: { type: String, default: '' },
  },
  { timestamps: true }
);

const verificationTokenSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'AuthUser', default: null, index: true },
    target: { type: String, required: true, index: true },
    purpose: {
      type: String,
      enum: ['EMAIL_VERIFY', 'PASSWORD_RESET', 'PHONE_OTP'],
      required: true,
      index: true,
    },
    tokenHash: { type: String, required: true, index: true },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true, index: true },
    consumedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const authAuditEventSchema = new mongoose.Schema(
  {
    actorId: { type: String, default: null, index: true },
    action: { type: String, required: true, index: true },
    resource: { type: String, required: true },
    ipAddress: { type: String, default: '' },
    correlationId: { type: String, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const AuthUser = mongoose.models.AuthUser || mongoose.model('AuthUser', authUserSchema);
export const RefreshToken = mongoose.models.RefreshToken || mongoose.model('RefreshToken', refreshTokenSchema);
export const VerificationToken =
  mongoose.models.VerificationToken || mongoose.model('VerificationToken', verificationTokenSchema);
export const AuthAuditEvent =
  mongoose.models.AuthAuditEvent || mongoose.model('AuthAuditEvent', authAuditEventSchema);
