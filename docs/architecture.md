# SAFETRUE Enterprise Architecture & Design Decisions

## 1. Monorepo Layout
SAFETRUE Security & Consultancy Pvt. Ltd. is organized as an npm workspaces monorepo (`safetrue/`):

- **`apps/web`**: Customer-facing multilingual public website (React + Vite + Tailwind CSS + TanStack Query + Zustand + RHF + Zod + i18next + Framer Motion).
- **`apps/admin`**: Internal administrative foundation portal (JWT-authenticated dashboard, Recharts analytics, inquiry/quote/application review, and dynamic public site configuration).
- **`apps/api-gateway`**: Single HTTP ingress (`:5000`) providing Helmet security headers, CORS, rate limiting, correlation ID injection (`x-correlation-id`), aggregated `/health` monitoring, and routing to downstream services under `/api/v1/*`.
- **`services/auth-service`** (`:5001`): User registration, login, bcrypt password hashing, JWT issuance, and role-based identity verification (`safetrue_auth` DB).
- **`services/user-service`** (`:5002`): Manages dynamic public company settings (`email`, `officeHours`, `registrations`, `testimonials`, `verifiedStats`, `teamMembers`) so unconfirmed business details remain editable without code edits (`safetrue_users` DB).
- **`services/service-catalog-service`** (`:5003`): Serves the 5 core service categories, 10 industries, FAQs, and career openings with idempotent startup seeding (`safetrue_catalog` DB).
- **`services/booking-service`** (`:5004`): Handles contact inquiries, service quotation requests, and job applications, generating reference codes (`INQ-*`, `QTE-*`, `APP-*`) and publishing internal events to `notification-service` (`safetrue_bookings` DB).
- **`services/notification-service`** (`:5005`): Stores and serves notifications and internal service-to-service event logs (`safetrue_notifications` DB).
- **`packages/*`**: Shared cross-cutting modules (`@safetrue/config`, `@safetrue/shared`, `@safetrue/validation`, `@safetrue/localization`, `@safetrue/ui`).

## 2. Key Architectural Decisions
1. **Shared Zod Schemas (`@safetrue/validation`)**: Form inputs on the React frontend and payload validation in Express services share the exact same Zod schemas, preventing contract drift.
2. **Honest Business-Data Guardrails**: Only confirmed facts (company name, tagline, phones `9205535973` / `8260543220`, Charampa, Bhadrak, Odisha `756101` address) are baked into defaults. Email, office hours, registration IDs, verified stats, and customer testimonials default to `null`/`[]` until published by an administrator via `user-service`.
3. **Graceful Catalog Fallback**: Public GET catalog endpoints fall back cleanly to confirmed baseline data when offline or during static frontend previews, while POST forms explicitly surface success/failure states with reference tracking.
4. **Correlation-ID Observability**: Every request entering `api-gateway` receives an `x-correlation-id` header propagated across downstream HTTP calls and structured JSON logs.
5. **Phase 2+ Readiness**: Service boundaries already isolate authentication, catalog, bookings, user configuration, and notifications—ready for customer/employee portals and payment/billing microservices in future phases.
