import { create } from 'zustand';

const TOKEN_KEY = 'safetrue_emp_token';
const USER_KEY = 'safetrue_emp_user';

export const useEmployeeAuthStore = create((set) => ({
  token: typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_KEY) : null,
  user: (() => {
    if (typeof window === 'undefined') return null;
    try {
      const r = window.localStorage.getItem(USER_KEY);
      return r ? JSON.parse(r) : null;
    } catch {
      return null;
    }
  })(),
  setSession: (token, user) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(TOKEN_KEY, token);
      window.localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
    set({ token, user });
  },
  clearSession: () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(TOKEN_KEY);
      window.localStorage.removeItem(USER_KEY);
    }
    set({ token: null, user: null });
  },
}));

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function empFetch(path, token, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.message || `Request failed (${res.status})`);
  return json.data;
}

export const employeeApi = {
  login: (creds) => empFetch('/auth/login', null, { method: 'POST', body: JSON.stringify(creds) }),
  getMyProfile: (token) => empFetch('/employees/me', token),
  updateAvailability: (token, availabilityStatus) =>
    empFetch('/employees/me/availability', token, {
      method: 'PATCH',
      body: JSON.stringify({ availabilityStatus }),
    }),
  getMyShifts: (token) => empFetch('/shifts/my', token),
  requestShiftChange: (token, body) =>
    empFetch('/shifts/change-request', token, { method: 'POST', body: JSON.stringify(body) }),
  getMyAttendance: (token) => empFetch('/attendance/my', token),
  checkIn: (token, body) =>
    empFetch('/attendance/check-in', token, { method: 'POST', body: JSON.stringify(body) }),
  checkOut: (token, body) =>
    empFetch('/attendance/check-out', token, { method: 'POST', body: JSON.stringify(body) }),
  getMyLeaves: (token) => empFetch('/leaves/my', token),
  requestLeave: (token, body) =>
    empFetch('/leaves', token, { method: 'POST', body: JSON.stringify(body) }),
  getMyNotifications: (token) => empFetch('/notifications/my', token),
  getPublicAnnouncements: () => empFetch('/notifications/public', null),
};
