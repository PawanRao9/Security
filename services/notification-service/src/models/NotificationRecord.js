import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      default: 'SYSTEM',
      index: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    audience: { type: String, enum: ['public', 'admin', 'user'], default: 'admin', index: true },
    userId: { type: String, default: null, index: true },
    relatedEntity: {
      kind: { type: String, default: null },
      id: { type: String, default: null },
    },
    referenceId: { type: String, default: null },
    isRead: { type: Boolean, default: false, index: true },
    channels: {
      inApp: { type: Boolean, default: true },
      emailSent: { type: Boolean, default: false },
      smsSent: { type: Boolean, default: false },
    },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, createdAt: -1 });

export const NotificationRecord =
  mongoose.models.NotificationRecord || mongoose.model('NotificationRecord', notificationSchema);
