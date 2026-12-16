import { create } from 'zustand';

const STORAGE_KEY = 'safetrue_admin_token';
const USER_KEY = 'safetrue_admin_user';

function readJson(key) {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const useAdminAuthStore = create((set) => ({
  token: typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null,
  user: readJson(USER_KEY),
  setSession: (token, user) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, token);
      if (user) window.localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
    set({ token, user });
  },
  clearSession: () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(USER_KEY);
    }
    set({ token: null, user: null });
  },
}));

const API_BASE = import.meta.env.VITE_ADMIN_API_BASE_URL || '/api/v1';

async function adminFetch(path, token, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error?.message || `Request failed (${res.status})`);
  }
  return json.data;
}

export async function downloadProtectedFile(path, token, filename) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Export failed');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const adminApi = {
  login: (creds) => adminFetch('/auth/login', null, { method: 'POST', body: JSON.stringify(creds) }),
  getAnalytics: (token, qs = '') => adminFetch(`/analytics/summary${qs}`, token),
  getRevenueAnalytics: (token, qs = '') => adminFetch(`/admin/analytics/revenue${qs}`, token),

  // Customers & Employees
  getCustomers: (token, search = '') =>
    adminFetch(`/admin/customers${search ? `?search=${encodeURIComponent(search)}` : ''}`, token),
  getCustomerDetail: (token, userId) => adminFetch(`/admin/customers/${userId}`, token),
  addCustomerNote: (token, userId, note) =>
    adminFetch(`/admin/customers/${userId}/notes`, token, { method: 'POST', body: JSON.stringify({ note }) }),
  getEmployees: (token, search = '') =>
    adminFetch(`/employees${search ? `?search=${encodeURIComponent(search)}` : ''}`, token),
  createEmployee: (token, body) =>
    adminFetch('/employees', token, { method: 'POST', body: JSON.stringify(body) }),
  updateEmployee: (token, id, body) =>
    adminFetch(`/employees/${id}`, token, { method: 'PATCH', body: JSON.stringify(body) }),

  // Services, FAQs, CMS & Careers
  getServices: () => adminFetch('/catalog/services?includeInactive=true', null),
  createService: (token, body) =>
    adminFetch('/admin/services', token, { method: 'POST', body: JSON.stringify(body) }),
  archiveService: (token, id) => adminFetch(`/admin/services/${id}`, token, { method: 'DELETE' }),
  getFaqs: () => adminFetch('/catalog/faqs', null),
  createFaq: (token, body) =>
    adminFetch('/admin/faqs', token, { method: 'POST', body: JSON.stringify(body) }),
  getCareers: () => adminFetch('/catalog/careers?includeClosed=true', null),
  createCareer: (token, body) =>
    adminFetch('/admin/careers', token, { method: 'POST', body: JSON.stringify(body) }),
  getApplications: (token) => adminFetch('/careers/applications', token),
  updateApplicationStatus: (token, id, status) =>
    adminFetch(`/careers/applications/${id}`, token, { method: 'PATCH', body: JSON.stringify({ status }) }),

  getPublicConfig: () => adminFetch('/config/public', null),
  updatePublicConfig: (token, payload) =>
    adminFetch('/config/public', token, { method: 'PATCH', body: JSON.stringify(payload) }),

  // Inquiries, Bookings, Quotations
  getInquiries: (token) => adminFetch('/inquiries', token),
  getUserSubmissions: (token, type = '') =>
    adminFetch(`/admin/user-submissions${type ? `?type=${encodeURIComponent(type)}` : ''}`, token),
  updateInquiry: (token, id, body) =>
    adminFetch(`/inquiries/${id}`, token, { method: 'PATCH', body: JSON.stringify(body) }),
  getQuotes: (token) => adminFetch('/quotes', token),
  getBookings: (token) => adminFetch('/admin/bookings', token),
  transitionBookingStatus: (token, bookingId, body) =>
    adminFetch(`/bookings/${bookingId}/status`, token, { method: 'PATCH', body: JSON.stringify(body) }),
  getQuotations: (token) => adminFetch('/admin/quotations', token),
  createQuotation: (token, body) =>
    adminFetch('/quotations', token, { method: 'POST', body: JSON.stringify(body) }),

  // Scheduling, Attendance, Leaves
  getShifts: (token, unfilled = false) => adminFetch(`/shifts${unfilled ? '?unfilled=true' : ''}`, token),
  createShift: (token, body) => adminFetch('/shifts', token, { method: 'POST', body: JSON.stringify(body) }),
  getShiftChangeRequests: (token) => adminFetch('/admin/shifts/change-requests', token),
  decideShiftChange: (token, id, decision) =>
    adminFetch(`/admin/shifts/change-requests/${id}`, token, {
      method: 'PATCH',
      body: JSON.stringify({ decision }),
    }),
  getAttendance: (token) => adminFetch('/admin/attendance', token),
  getLeaves: (token) => adminFetch('/admin/leaves', token),
  decideLeave: (token, id, decision, reviewNote = '') =>
    adminFetch(`/admin/leaves/${id}`, token, {
      method: 'PATCH',
      body: JSON.stringify({ decision, reviewNote }),
    }),

  // Payments, Refunds, Support, Notifications, System
  getPayments: (token) => adminFetch('/admin/payments', token),
  getRefunds: (token) => adminFetch('/admin/refunds', token),
  decideRefund: (token, refundId, decision, note = '') =>
    adminFetch(`/admin/refunds/${refundId}/approve`, token, {
      method: 'POST',
      body: JSON.stringify({ decision, note }),
    }),
  getTickets: (token) => adminFetch('/admin/tickets', token),
  replyTicket: (token, ticketId, body) =>
    adminFetch(`/tickets/${ticketId}/messages`, token, { method: 'POST', body: JSON.stringify({ body }) }),
  updateTicket: (token, ticketId, body) =>
    adminFetch(`/admin/tickets/${ticketId}`, token, { method: 'PATCH', body: JSON.stringify(body) }),
  getNotifications: (token) => adminFetch('/notifications', token),
  broadcastNotification: (token, body) =>
    adminFetch('/notifications/admin/broadcast', token, { method: 'POST', body: JSON.stringify(body) }),
  retryNotification: (token, id) =>
    adminFetch(`/notifications/${id}/retry`, token, { method: 'POST' }),
  getUsers: (token) => adminFetch('/auth/admin/users', token),
  updateUserRole: (token, userId, role) =>
    adminFetch(`/auth/admin/users/${userId}/role`, token, { method: 'PATCH', body: JSON.stringify({ role }) }),
  updateUserStatus: (token, userId, isActive) =>
    adminFetch(`/auth/admin/users/${userId}/status`, token, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),
  getAuditLogs: (token) => adminFetch('/auth/admin/audit-logs', token),
};
