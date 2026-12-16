import { useAuthStore } from '../stores/useAuthStore.js';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function rawFetch(path, options = {}, token = null) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });
  return res;
}

async function refreshSessionIfPossible() {
  const { refreshToken, setSession, clearSession } = useAuthStore.getState();
  if (!refreshToken) return null;
  try {
    const res = await rawFetch('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) {
      clearSession();
      return null;
    }
    const json = await res.json();
    setSession({
      accessToken: json.data.accessToken,
      refreshToken: json.data.refreshToken,
    });
    return json.data.accessToken;
  } catch {
    clearSession();
    return null;
  }
}

async function authRequest(path, options = {}) {
  let { accessToken } = useAuthStore.getState();
  let res = await rawFetch(path, options, accessToken);

  if (res.status === 401 && accessToken) {
    const nextToken = await refreshSessionIfPossible();
    if (nextToken) {
      res = await rawFetch(path, options, nextToken);
    }
  }

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error?.message || json?.message || `Request failed (${res.status})`);
  }
  return json.data;
}

export const portalApi = {
  // Auth
  login: (body) => authRequest('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  register: (body) => authRequest('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  logout: (refreshToken) =>
    authRequest('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) }),
  forgotPassword: (email) =>
    authRequest('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (body) =>
    authRequest('/auth/reset-password', { method: 'POST', body: JSON.stringify(body) }),
  verifyEmail: (token) =>
    authRequest('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) }),
  sendPhoneOtp: (phone) =>
    authRequest('/auth/otp/send', { method: 'POST', body: JSON.stringify({ phone }) }),
  verifyPhoneOtp: (body) =>
    authRequest('/auth/otp/verify', { method: 'POST', body: JSON.stringify(body) }),
  getSessions: () => authRequest('/auth/sessions'),
  revokeSession: (id) => authRequest(`/auth/sessions/${id}`, { method: 'DELETE' }),
  deactivateAccount: () => authRequest('/auth/deactivate', { method: 'POST' }),

  // Profile, Addresses, Preferences, Reviews
  getProfile: () => authRequest('/profile'),
  updateProfile: (body) => authRequest('/profile', { method: 'PUT', body: JSON.stringify(body) }),
  getAddresses: () => authRequest('/addresses'),
  createAddress: (body) => authRequest('/addresses', { method: 'POST', body: JSON.stringify(body) }),
  updateAddress: (id, body) =>
    authRequest(`/addresses/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteAddress: (id) => authRequest(`/addresses/${id}`, { method: 'DELETE' }),
  getPreferences: () => authRequest('/preferences'),
  updatePreferences: (body) =>
    authRequest('/preferences', { method: 'PUT', body: JSON.stringify(body) }),
  getMyReviews: () => authRequest('/reviews/my'),
  submitReview: (body) => authRequest('/reviews', { method: 'POST', body: JSON.stringify(body) }),

  // Bookings & Quotations
  createBooking: (body) => authRequest('/bookings', { method: 'POST', body: JSON.stringify(body) }),
  getMyBookings: (page = 1) => authRequest(`/bookings/my?page=${page}&limit=20`),
  getBookingDetail: (id) => authRequest(`/bookings/${id}`),
  requestBookingModification: (id, requestedChanges) =>
    authRequest(`/bookings/${id}/modify`, {
      method: 'POST',
      body: JSON.stringify({ requestedChanges }),
    }),
  cancelBooking: (id, reason) =>
    authRequest(`/bookings/${id}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) }),
  getMyQuotations: () => authRequest('/quotations/my'),
  respondToQuotation: (id, decision, note = '') =>
    authRequest(`/quotations/${id}/respond`, {
      method: 'POST',
      body: JSON.stringify({ decision, note }),
    }),

  // Payments, Invoices, Refunds
  createPaymentOrder: (body) =>
    authRequest('/payments/orders', { method: 'POST', body: JSON.stringify(body) }),
  verifyPayment: (body) =>
    authRequest('/payments/verify', { method: 'POST', body: JSON.stringify(body) }),
  cancelPayment: (id) => authRequest(`/payments/${id}/cancel`, { method: 'POST' }),
  getMyPayments: () => authRequest('/payments/my'),
  getMyInvoices: () => authRequest('/invoices/my'),
  downloadInvoicePdf: async (invoiceId, filename) => {
    const { accessToken } = useAuthStore.getState();
    const res = await fetch(`${API_BASE}/invoices/${invoiceId}/pdf`, {
      headers: { authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) throw new Error('Unable to download invoice PDF');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename || invoiceId}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  },
  requestRefund: (body) =>
    authRequest('/refunds/request', { method: 'POST', body: JSON.stringify(body) }),
  getMyRefunds: () => authRequest('/refunds/my'),

  // Notifications
  getMyNotifications: () => authRequest('/notifications/my'),
  markNotificationRead: (id) => authRequest(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => authRequest('/notifications/read-all', { method: 'PATCH' }),

  // Support Tickets
  getMyTickets: () => authRequest('/tickets/my'),
  getTicketDetail: (id) => authRequest(`/tickets/${id}`),
  createTicket: (body) => authRequest('/tickets', { method: 'POST', body: JSON.stringify(body) }),
  replyToTicket: (id, body) =>
    authRequest(`/tickets/${id}/messages`, { method: 'POST', body: JSON.stringify({ body }) }),
};
