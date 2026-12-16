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
    'customers:manage',
    'employees:read',
    'employees:manage',
    'services:manage',
    'cms:manage',
    'careers:manage',
    'config:manage',
    'bookings:read_all',
    'bookings:manage',
    'quotations:manage',
    'shifts:manage',
    'attendance:manage',
    'payments:read_all',
    'refunds:approve',
    'tickets:manage',
    'reviews:moderate',
    'notifications:send',
    'analytics:read',
    'reports:export',
    'audit:read',
  ],
  MANAGER: [
    'customers:manage',
    'employees:read',
    'employees:manage',
    'services:manage',
    'careers:manage',
    'bookings:read_all',
    'bookings:manage',
    'quotations:manage',
    'shifts:manage',
    'attendance:manage',
    'tickets:manage',
    'reviews:moderate',
    'notifications:send',
    'analytics:read',
    'reports:export',
  ],
  FINANCE_MANAGER: [
    'bookings:read_all',
    'quotations:manage',
    'payments:read_all',
    'refunds:approve',
    'analytics:read',
    'reports:export',
  ],
  SUPPORT_AGENT: ['bookings:read_all', 'tickets:manage', 'customers:manage'],
  EMPLOYEE: ['bookings:read_assigned', 'shifts:self', 'attendance:self', 'leaves:self'],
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

export const EMPLOYMENT_STATUSES = ['ACTIVE', 'ON_LEAVE', 'SUSPENDED', 'TERMINATED'];
export const AVAILABILITY_STATUSES = ['AVAILABLE', 'ON_DUTY', 'UNAVAILABLE'];
export const SHIFT_STATUSES = ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
export const LEAVE_TYPES = ['CASUAL', 'SICK', 'EARNED', 'EMERGENCY'];
