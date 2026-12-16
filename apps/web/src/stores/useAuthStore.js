import { create } from 'zustand';

const ACCESS_KEY = 'safetrue_access_token';
const REFRESH_KEY = 'safetrue_refresh_token';
const USER_KEY = 'safetrue_user';

function readJson(key) {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const useAuthStore = create((set) => ({
  accessToken: typeof window !== 'undefined' ? window.localStorage.getItem(ACCESS_KEY) : null,
  refreshToken: typeof window !== 'undefined' ? window.localStorage.getItem(REFRESH_KEY) : null,
  user: readJson(USER_KEY),

  setSession: ({ accessToken, refreshToken, user }) => {
    if (typeof window !== 'undefined') {
      if (accessToken) window.localStorage.setItem(ACCESS_KEY, accessToken);
      if (refreshToken) window.localStorage.setItem(REFRESH_KEY, refreshToken);
      if (user) window.localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
    set((state) => ({
      accessToken: accessToken ?? state.accessToken,
      refreshToken: refreshToken ?? state.refreshToken,
      user: user ?? state.user,
    }));
  },

  clearSession: () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(ACCESS_KEY);
      window.localStorage.removeItem(REFRESH_KEY);
      window.localStorage.removeItem(USER_KEY);
    }
    set({ accessToken: null, refreshToken: null, user: null });
  },
}));
