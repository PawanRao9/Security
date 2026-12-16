import crypto from 'node:crypto';

/**
 * Modular Razorpay provider adapter.
 * Uses sandbox mode by default unless live merchant credentials are explicitly enabled.
 */
export function createRazorpayProvider({
  keyId = process.env.RAZORPAY_KEY_ID || 'rzp_test_safetrue_sandbox',
  keySecret = process.env.RAZORPAY_KEY_SECRET || 'rzp_test_secret_safetrue_sandbox',
  webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || 'whsec_safetrue_sandbox_2026',
  mode = process.env.PAYMENT_MODE || 'sandbox',
} = {}) {
  return {
    name: 'razorpay',
    mode,
    keyId,

    async createOrder({ amountPaise, currency = 'INR', receipt, notes = {} }) {
      // In sandbox without live API network calls, or when using test keys, generate a compliant order envelope.
      // When live Razorpay API is configured, call https://api.razorpay.com/v1/orders with Basic Auth.
      if (mode === 'live' && !keyId.startsWith('rzp_test_')) {
        const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        const resp = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            authorization: `Basic ${auth}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify({ amount: amountPaise, currency, receipt, notes }),
        });
        if (!resp.ok) {
          const text = await resp.text();
          throw new Error(`Razorpay order creation failed: ${text}`);
        }
        return await resp.json();
      }

      return {
        id: `order_sbx_${crypto.randomBytes(6).toString('hex')}`,
        entity: 'order',
        amount: amountPaise,
        currency,
        receipt,
        status: 'created',
        notes,
      };
    },

    verifyPaymentSignature({ orderId, paymentId, signature }) {
      const payload = `${orderId}|${paymentId}`;
      const expected = crypto.createHmac('sha256', keySecret).update(payload).digest('hex');
      const sigBuf = Buffer.from(String(signature || ''));
      const expBuf = Buffer.from(expected);
      if (sigBuf.length !== expBuf.length) return false;
      return crypto.timingSafeEqual(sigBuf, expBuf);
    },

    verifyWebhookSignature({ rawBody, signature }) {
      const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
      const sigBuf = Buffer.from(String(signature || ''));
      const expBuf = Buffer.from(expected);
      if (sigBuf.length !== expBuf.length) return false;
      return crypto.timingSafeEqual(sigBuf, expBuf);
    },

    async createRefund({ providerPaymentId, amountPaise, notes = {} }) {
      if (mode === 'live' && !keyId.startsWith('rzp_test_')) {
        const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        const resp = await fetch(`https://api.razorpay.com/v1/payments/${providerPaymentId}/refund`, {
          method: 'POST',
          headers: {
            authorization: `Basic ${auth}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify({ amount: amountPaise, notes }),
        });
        if (!resp.ok) {
          const text = await resp.text();
          throw new Error(`Razorpay refund failed: ${text}`);
        }
        return await resp.json();
      }

      return {
        id: `rfnd_sbx_${crypto.randomBytes(6).toString('hex')}`,
        entity: 'refund',
        amount: amountPaise,
        payment_id: providerPaymentId,
        status: 'processed',
      };
    },
  };
}
