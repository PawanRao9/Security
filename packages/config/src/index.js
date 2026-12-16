import dotenv from 'dotenv';
import path from 'node:path';
import { existsSync } from 'node:fs';

/**
 * Loads environment variables from the nearest .env file without overriding
 * already-set process environment values.
 */
export function loadEnv(customDir) {
  const candidates = [
    customDir ? path.resolve(customDir, '.env') : null,
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '../../.env'),
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      dotenv.config({ path: candidate });
      break;
    }
  }
}

export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  MANAGER: 'MANAGER',
  CUSTOMER: 'CUSTOMER',
  EMPLOYEE: 'EMPLOYEE',
  FINANCE_MANAGER: 'FINANCE_MANAGER',
  SUPPORT_AGENT: 'SUPPORT_AGENT',
};

export const ROLE_LIST = Object.values(ROLES);

export const ROLE_PERMISSIONS = {
  SUPER_ADMIN: ['*'],
  ADMIN: [
    'users:read',
    'users:manage',
    'config:manage',
    'bookings:read_all',
    'bookings:manage',
    'quotations:manage',
    'payments:read_all',
    'refunds:approve',
    'tickets:manage',
    'reviews:moderate',
  ],
  MANAGER: [
    'bookings:read_all',
    'bookings:manage',
    'quotations:manage',
    'tickets:manage',
    'reviews:moderate',
  ],
  FINANCE_MANAGER: [
    'bookings:read_all',
    'quotations:manage',
    'payments:read_all',
    'refunds:approve',
  ],
  SUPPORT_AGENT: ['bookings:read_all', 'tickets:manage'],
  EMPLOYEE: ['bookings:read_assigned'],
  CUSTOMER: [
    'profile:self',
    'bookings:self',
    'quotations:self',
    'payments:self',
    'tickets:self',
    'reviews:self',
  ],
};

export const BOOKING_STATUSES = [
  'PENDING',
  'UNDER_REVIEW',
  'QUOTE_SENT',
  'AWAITING_PAYMENT',
  'CONFIRMED',
  'ASSIGNED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'REJECTED',
  'REFUND_PENDING',
  'REFUNDED',
];

export const BOOKING_TRANSITIONS = {
  PENDING: ['UNDER_REVIEW', 'QUOTE_SENT', 'REJECTED', 'CANCELLED'],
  UNDER_REVIEW: ['QUOTE_SENT', 'REJECTED', 'CANCELLED'],
  QUOTE_SENT: ['AWAITING_PAYMENT', 'UNDER_REVIEW', 'REJECTED', 'CANCELLED'],
  AWAITING_PAYMENT: ['CONFIRMED', 'CANCELLED', 'REJECTED'],
  CONFIRMED: ['ASSIGNED', 'IN_PROGRESS', 'REFUND_PENDING', 'CANCELLED'],
  ASSIGNED: ['IN_PROGRESS', 'REFUND_PENDING', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'REFUND_PENDING'],
  COMPLETED: ['REFUND_PENDING'],
  CANCELLED: [],
  REJECTED: [],
  REFUND_PENDING: ['REFUNDED', 'CONFIRMED'],
  REFUNDED: [],
};

export const PAYMENT_STATES = [
  'CREATED',
  'PENDING',
  'AUTHORIZED',
  'CAPTURED',
  'FAILED',
  'CANCELLED',
  'REFUND_PENDING',
  'PARTIALLY_REFUNDED',
  'REFUNDED',
];

/**
 * Centralized SAFETRUE brand and design system tokens.
 */
export const brandTokens = {
  company: {
    name: 'SAFETRUE Security & Consultancy Pvt. Ltd.',
    shortName: 'SAFETRUE',
    tagline: 'Your Trust, Our Responsibility.',
  },
  colors: {
    primaryNavy: '#071C42',
    secondaryBlue: '#123D78',
    accentYellow: '#F5C928',
    background: '#F7FAFF',
    white: '#FFFFFF',
    accentTeal: '#19A7A0',
    slate900: '#0F172A',
    slate600: '#475569',
    slate200: '#E2E8F0',
  },
  breakpoints: {
    sm: '640px',
    md: '768px',
    lg: '1024px',
    xl: '1280px',
    '2xl': '1536px',
  },
};

/**
 * Confirmed company facts supplied in the business specification.
 * Unconfirmed fields default to null/empty and are editable via Admin Portal.
 */
export const companyProfileDefaults = {
  companyName: 'SAFETRUE Security & Consultancy Pvt. Ltd.',
  shortName: 'SAFETRUE',
  tagline: 'Your Trust, Our Responsibility.',
  phones: ['9205535973', '8260543220'],
  whatsappNumber: '919205535973',
  address: {
    line1: 'Charampa',
    city: 'Bhadrak',
    state: 'Odisha',
    postalCode: '756101',
    country: 'India',
    full: 'Charampa, Bhadrak, Odisha, 756101, India',
    coordinates: { lat: 21.0695, lng: 86.4956 },
  },
  email: null,
  officeHours: null,
  registrations: [],
  socialLinks: {
    linkedin: null,
    facebook: null,
    instagram: null,
    x: null,
  },
  verifiedStats: [],
  testimonials: [],
  teamMembers: [],
  maintenanceMode: false,
};

/**
 * Structured JSON logger for consistent observability across services.
 */
export function createLogger(serviceName = 'safetrue-service') {
  const format = (level, message, meta = {}) =>
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level,
      service: serviceName,
      message,
      ...meta,
    });

  return {
    info(message, meta) {
      console.log(format('info', message, meta));
    },
    warn(message, meta) {
      console.warn(format('warn', message, meta));
    },
    error(message, meta) {
      console.error(format('error', message, meta));
    },
    debug(message, meta) {
      if (process.env.NODE_ENV !== 'production') {
        console.debug(format('debug', message, meta));
      }
    },
  };
}

export function getServiceConfig(serviceName, defaultPort) {
  loadEnv();
  return {
    serviceName,
    nodeEnv: process.env.NODE_ENV || 'development',
    port: Number(process.env[`${serviceName.toUpperCase().replace(/-/g, '_')}_PORT`] || process.env.PORT || defaultPort),
    mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/safetrue',
    jwtSecret: process.env.JWT_SECRET || 'safetrue-dev-jwt-secret-change-in-production-2026',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
    jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'safetrue-dev-refresh-secret-change-in-production-2026',
    jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
    internalServiceKey: process.env.INTERNAL_SERVICE_KEY || 'safetrue-internal-service-key-2026',
    corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:5173,http://localhost:5174,http://localhost:5175,http://localhost:8080,http://localhost:8081')
      .split(',')
      .map((s) => s.trim()),
  };
}
