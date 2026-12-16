import nodemailer from 'nodemailer';

const DEFAULT_ADMIN_EMAIL = 's.pawan1212bdk@gmail.com';

export function createEmailProvider(logger) {
  const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL || DEFAULT_ADMIN_EMAIL;
  const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const smtpSecure = process.env.SMTP_SECURE === 'true' || smtpPort === 465;
  const smtpUser = process.env.SMTP_USER || '';
  const smtpPass = process.env.SMTP_PASS || '';
  const fromAddress = process.env.SMTP_FROM || smtpUser || adminEmail;

  const isConfigured = Boolean(smtpUser && smtpPass);
  const transporter = isConfigured
    ? nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      })
    : null;

  async function sendEmail({ to, subject, text, html }) {
    const recipient = to || adminEmail;
    if (!transporter) {
      logger?.warn('email_smtp_not_configured', {
        to: recipient,
        subject,
        hint: 'Set SMTP_USER and SMTP_PASS (Gmail App Password) in .env to deliver live emails.',
      });
      return { sent: false, recipient, reason: 'SMTP_USER/SMTP_PASS not configured' };
    }

    try {
      const info = await transporter.sendMail({
        from: `"SAFETRUE Platform" <${fromAddress}>`,
        to: recipient,
        subject,
        text,
        html,
      });
      logger?.info('email_sent', { to: recipient, messageId: info.messageId });
      return { sent: true, recipient, messageId: info.messageId };
    } catch (err) {
      logger?.error('email_send_failed', { to: recipient, error: err.message });
      return { sent: false, recipient, reason: err.message };
    }
  }

  return { adminEmail, isConfigured, sendEmail };
}
