# SAFETRUE Enterprise API Reference (Phase 1 & Phase 2)

Base URL (via API Gateway): `http://localhost:5000/api/v1`

## 1. Authentication & RBAC (`auth-service`)
- `POST /auth/register` — Register a `CUSTOMER` account, returns short-lived `accessToken` + rotating `refreshToken` (cookie + body).
- `POST /auth/login` — Authenticate with brute-force lockout protection (5 failed attempts -> 15 min lock).
- `POST /auth/refresh` — Rotate refresh token (with family reuse detection).
- `POST /auth/logout` — Revoke refresh token and clear cookie.
- `POST /auth/verify-email` — Verify email token.
- `POST /auth/otp/send` & `POST /auth/otp/verify` — Send and verify 6-digit phone OTP via modular OTP provider.
- `POST /auth/forgot-password` & `POST /auth/reset-password` — Password recovery flow.
- `GET /auth/sessions` & `DELETE /auth/sessions/:id` — Manage active refresh sessions.
- `POST /auth/deactivate` — Deactivate account and revoke all sessions.
- `GET /auth/admin/users` & `PATCH /auth/admin/users/:id/role` — Role management (`SUPER_ADMIN`, `ADMIN`).

## 2. Customer Profile, Addresses, Preferences & Reviews (`user-service`)
- `GET /config/public` & `PATCH /config/public` — Public company profile & admin-configurable unconfirmed fields.
- `GET /profile` & `PUT /profile` — Customer profile management.
- `GET /addresses`, `POST /addresses`, `PATCH /addresses/:id`, `DELETE /addresses/:id` — Saved service/billing addresses.
- `GET /preferences` & `PUT /preferences` — Language (`en`, `or`, `hi`) & notification channel preferences.
- `GET /reviews`, `GET /reviews/my`, `POST /reviews`, `PATCH /reviews/:id/verify` — Customer reviews & moderation.

## 3. Dynamic Bookings, Quotations & Support (`booking-service`)
- `POST /bookings` — Create dynamic booking (`PENDING`).
- `GET /bookings/my` & `GET /bookings/:id` — Customer booking history & detail timeline.
- `POST /bookings/:id/modify` & `POST /bookings/:id/cancel` — Customer modification and cancellation requests.
- `GET /admin/bookings` & `PATCH /bookings/:id/status` — Staff state-machine transitions (`BOOKING_TRANSITIONS`).
- `POST /quotations` — Admin/Manager creates quotation with immutable `snapshot` -> `QUOTE_SENT`.
- `GET /quotations/my` & `POST /quotations/:id/respond` — Customer `ACCEPT` (`AWAITING_PAYMENT`), `REJECT`, or `REQUEST_MODIFICATION`.
- `POST /tickets`, `GET /tickets/my`, `GET /tickets/:id`, `POST /tickets/:id/messages` — Support ticket threads.
- `GET /admin/tickets` & `PATCH /admin/tickets/:id` — Support agent / admin ticket management.

## 4. Payments, Webhooks, Invoices & Refunds (`payment-service`)
- `POST /payments/orders` — Server-side order creation from accepted `Quotation` (never trusts frontend amount).
- `POST /payments/verify` — Verifies Razorpay HMAC-SHA256 signature (`AUTHORIZED`; awaits webhook for `CAPTURED`).
- `POST /payments/:id/cancel` — Mark abandoned checkout as `CANCELLED`.
- `POST /payments/webhooks/razorpay` — Verifies `x-razorpay-signature` and processes `payment.captured` / `payment.failed` idempotently (`WebhookEvent.eventId`).
- `GET /payments/my`, `GET /invoices/my`, `GET /invoices/:id/pdf` — History and downloadable `pdfkit` PDF receipts.
- `POST /refunds/request`, `GET /refunds/my`, `GET /admin/refunds`, `POST /admin/refunds/:id/approve` — Refund workflow.

## 5. Notifications (`notification-service`)
- `GET /notifications/my`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` — In-app notification center + Socket.IO `notification:new` real-time push.
- `POST /notifications/admin/broadcast` & `POST /notifications/:id/retry` — Role-targeted announcements & delivery retry.

## 6. Employee Management, Scheduling, Attendance, Leaves & BI Analytics (`user-service`, `booking-service`, `payment-service`, `auth-service`)
- `GET/POST/PATCH /employees`, `GET /employees/me`, `PATCH /employees/me/availability` — Employee directory, masked ID storage (`identityLast4`), emergency contact & self-service availability.
- `GET/POST/PATCH /shifts`, `GET /shifts/my`, `POST /shifts/change-request`, `GET/PATCH /admin/shifts/change-requests` — Shift scheduling with backend overlap conflict detection (`409`).
- `POST /attendance/check-in`, `POST /attendance/check-out`, `GET /attendance/my`, `GET /admin/attendance` — Assignment-validated attendance with optional geolocation consent.
- `POST /leaves`, `GET /leaves/my`, `GET /admin/leaves`, `PATCH /admin/leaves/:id` — Employee leave requests & approvals.
- `GET /analytics/summary`, `GET /analytics/export/csv`, `GET /analytics/export/pdf` — Real MongoDB operational aggregations (completion rate = `completed / total`, conversion rate = `acceptedQuotes / totalQuotes`, unfilled shifts = `assigned < requiredCount`).
- `GET /admin/analytics/revenue`, `GET /admin/analytics/revenue/csv` — Real payment aggregations (`netRevenue = totalPaymentsReceived - refundTotals`, `paymentSuccessRatePct = captured / total`).
- `GET /auth/admin/audit-logs`, `PATCH /auth/admin/users/:id/status` — System audit trail & account status control.
