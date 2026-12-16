import {
  FALLBACK_FAQS,
  FALLBACK_INDUSTRIES,
  FALLBACK_JOBS,
  FALLBACK_PUBLIC_CONFIG,
  FALLBACK_SERVICES,
} from './fallbackData.js';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'content-type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload?.error?.message || payload?.message || `Request failed (${response.status})`;
    const err = new Error(message);
    err.status = response.status;
    err.details = payload?.error?.details || null;
    throw err;
  }
  return payload.data;
}

async function withFallback(fn, fallbackValue) {
  try {
    return await fn();
  } catch {
    return fallbackValue;
  }
}

export const publicApi = {
  getPublicConfig: () => withFallback(() => request('/config/public'), FALLBACK_PUBLIC_CONFIG),
  getServices: () => withFallback(() => request('/catalog/services'), FALLBACK_SERVICES),
  getServiceBySlug: (slug) =>
    withFallback(
      () => request(`/catalog/services/${slug}`),
      FALLBACK_SERVICES.find((s) => s.slug === slug) || null
    ),
  getIndustries: () => withFallback(() => request('/catalog/industries'), FALLBACK_INDUSTRIES),
  getFaqs: () => withFallback(() => request('/catalog/faqs'), FALLBACK_FAQS),
  getCareers: () => withFallback(() => request('/catalog/careers'), FALLBACK_JOBS),
  getPublicNotifications: () => withFallback(() => request('/notifications/public'), []),

  submitContactInquiry: (data) =>
    request('/inquiries', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  submitQuoteRequest: (data) =>
    request('/quotes', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  submitJobApplication: (data) =>
    request('/careers/apply', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
