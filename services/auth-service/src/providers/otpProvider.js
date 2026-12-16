import crypto from 'node:crypto';

/**
 * Modular OTP provider abstraction.
 * Sandbox provider generates deterministic-format 6-digit OTPs and logs/returns masked delivery metadata.
 */
export function createOtpProvider(logger) {
  const providerName = process.env.OTP_PROVIDER || 'sandbox';

  return {
    name: providerName,
    generateOtp() {
      return String(crypto.randomInt(100000, 999999));
    },
    async sendOtp({ phone, otp }) {
      logger?.info('otp_dispatched', {
        provider: providerName,
        phoneMasked: `******${String(phone).slice(-4)}`,
      });
      return {
        delivered: true,
        provider: providerName,
        devPreviewOtp: process.env.NODE_ENV !== 'production' ? otp : undefined,
      };
    },
  };
}
