import mongoose from 'mongoose';
import { LEAVE_TYPES, SHIFT_STATUSES } from '@safetrue/config/constants';

const dutyShiftSchema = new mongoose.Schema(
  {
    shiftCode: { type: String, required: true, unique: true, index: true },
    bookingId: { type: String, default: '', index: true },
    title: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    startTime: { type: Date, required: true, index: true },
    endTime: { type: Date, required: true, index: true },
    requiredCount: { type: Number, default: 1 },
    assignedEmployeeIds: { type: [String], default: [], index: true },
    status: { type: String, enum: SHIFT_STATUSES, default: 'SCHEDULED', index: true },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

const shiftChangeRequestSchema = new mongoose.Schema(
  {
    shiftId: { type: mongoose.Schema.Types.ObjectId, ref: 'DutyShift', required: true, index: true },
    employeeId: { type: String, required: true, index: true },
    employeeName: { type: String, default: '' },
    reason: { type: String, required: true },
    preferredAlternative: { type: String, default: '' },
    status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING', index: true },
    reviewedBy: { type: String, default: null },
  },
  { timestamps: true }
);

const attendanceRecordSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, index: true },
    employeeEmail: { type: String, default: '' },
    shiftId: { type: mongoose.Schema.Types.ObjectId, ref: 'DutyShift', required: true, index: true },
    checkInAt: { type: Date, required: true, default: Date.now },
    checkOutAt: { type: Date, default: null },
    locationConsent: { type: Boolean, default: false },
    geo: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    status: { type: String, enum: ['CHECKED_IN', 'CHECKED_OUT'], default: 'CHECKED_IN' },
    note: { type: String, default: '' },
  },
  { timestamps: true }
);

const leaveRequestSchema = new mongoose.Schema(
  {
    leaveRef: { type: String, required: true, unique: true, index: true },
    employeeId: { type: String, required: true, index: true },
    employeeName: { type: String, default: '' },
    leaveType: { type: String, enum: LEAVE_TYPES, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    reason: { type: String, required: true },
    status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING', index: true },
    reviewedBy: { type: String, default: null },
    reviewNote: { type: String, default: '' },
  },
  { timestamps: true }
);

export const DutyShift = mongoose.models.DutyShift || mongoose.model('DutyShift', dutyShiftSchema);
export const ShiftChangeRequest =
  mongoose.models.ShiftChangeRequest || mongoose.model('ShiftChangeRequest', shiftChangeRequestSchema);
export const AttendanceRecord =
  mongoose.models.AttendanceRecord || mongoose.model('AttendanceRecord', attendanceRecordSchema);
export const LeaveRequest = mongoose.models.LeaveRequest || mongoose.model('LeaveRequest', leaveRequestSchema);
