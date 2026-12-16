# SAFETRUE Enterprise Web Platform

**Company:** SAFETRUE Security & Consultancy Pvt. Ltd.  
**Tagline:** Your Trust, Our Responsibility.  
**Location:** Charampa, Bhadrak, Odisha, 756101, India  
**Contact:** `9205535973` / `8260543220`  
**Admin Notification Email:** `s.pawan1212bdk@gmail.com`

---

## Architecture Overview

SAFETRUE is a full-stack enterprise monorepo built with **React 19**, **Vite**, **Tailwind CSS v4**, **Node.js / Express**, **MongoDB**, and **Socket.IO**.

### Frontend Applications (`apps/`)
| App | Workspace | Dev Port | Docker Port | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Customer Website & Portal** | `@safetrue/web` | `http://localhost:3000` | `http://localhost:8080` | Auth-first entry, public service showcase, interactive Deployment & Budget Estimator, Request Quote & Contact pages, and 17-page Customer Portal |
| **Admin Operations Portal** | `@safetrue/admin` | `http://localhost:5174` | `http://localhost:8081` | Operations dashboard, customer/employee management, scheduling, quotations, bookings, invoices, BI analytics, CMS, and system notifications |
| **Employee Portal** | `@safetrue/employee` | `http://localhost:5175` | `http://localhost:8082` | Guard & field-staff duties, geo-optional attendance check-in/out, leave requests, availability toggle, and announcements |

### Backend Services (`apps/api-gateway` & `services/`)
| Service | Default Port | Responsibility |
| :--- | :--- | :--- |
| `api-gateway` | `5000` | Central reverse proxy (`/api/v1/*`), CORS, rate limiting, and aggregated `/health` |
| `auth-service` | `5001` | JWT access + refresh token rotation, RBAC (`CUSTOMER`, `EMPLOYEE`, `ADMIN`, `SUPER_ADMIN`, `MANAGER`, `FINANCE_MANAGER`, `SUPPORT_AGENT`), account lockout, OTP & password reset |
| `user-service` | `5002` | Public site config, customer profiles, addresses, preferences, reviews, employee directory |
| `service-catalog-service` | `5003` | Services catalog, industries, FAQs, and careers listings |
| `booking-service` | `5004` | Contact inquiries, quotation requests, job applications, bookings, support tickets, shifts, attendance, leaves, and analytics |
| `notification-service` | `5005` | Real-time Socket.IO notifications, in-app notification feed, and `nodemailer` SMTP email delivery |
| `payment-service` | `5006` | Razorpay sandbox orders/verification, invoices, refunds, and revenue analytics |

### Shared Packages (`packages/`)
- `@safetrue/config`: Environment config loader, logger, RBAC `ROLES` & `ROLE_PERMISSIONS`
- `@safetrue/shared`: Express error/response helpers, JWT/auth middleware, MongoDB health helper
- `@safetrue/validation`: Shared Zod schemas for auth, inquiries, quotes, bookings, tickets, and payments
- `@safetrue/localization`: Multi-language (`en`, `or`, `hi`) translations and INR/date formatters
- `@safetrue/ui`: Shared React design system (`Navbar`, `Button`, `Card`, `Modal`, `ServiceCard`, `Toast`, `Table`, `Tabs`, etc.)

---

## Prerequisites
- **Node.js** `>= 20.0.0` (verified on v24.x)
- **npm** `>= 10.0.0`
- **MongoDB** running locally on `mongodb://localhost:27017` (or **Docker** + **Docker Compose**)

---

## Installation & Environment Setup

```bash
# 1. Clone the repository
git clone https://github.com/PawanRao9/Security.git
cd Security/safetrue   # or cd safetrue if already inside repo root

# 2. Copy environment configuration
cp .env.example .env

# 3. Install all workspace dependencies
npm install
```

### Configuring Gmail SMTP Email Delivery
Admin notifications for contact inquiries and quotation requests are delivered via `notification-service` to `ADMIN_NOTIFICATION_EMAIL` (default: `s.pawan1212bdk@gmail.com`).

1. Enable 2-Step Verification on your Google Account and generate a 16-character **App Password**.
2. In `.env`, set:
   ```env
   EMAIL_PROVIDER=smtp
   ADMIN_NOTIFICATION_EMAIL=s.pawan1212bdk@gmail.com
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=s.pawan1212bdk@gmail.com
   SMTP_PASS=<your-16-char-app-password>
   SMTP_FROM=s.pawan1212bdk@gmail.com
   ```
3. Restart `npm run dev` (or Docker Compose).

---

## Authentication & Role-Based Routing

- Opening `apps/web` (`http://localhost:3000`) prompts for authentication (`/login`, with links to `/register` and `/forgot-password`).
- Public registration (`/register`) creates `CUSTOMER` accounts.
- On login, users are automatically routed to their respective interface based on role:
  - **Customer (`CUSTOMER`)** → Main Customer Website & Portal (`http://localhost:3000`)
  - **Employee (`EMPLOYEE`)** → Employee Portal (`http://localhost:5175` / Docker `8082`)
  - **Admin / Staff (`SUPER_ADMIN`, `ADMIN`, `MANAGER`, `FINANCE_MANAGER`, `SUPPORT_AGENT`)** → Admin Portal (`http://localhost:5174` / Docker `8081`)
- Default development bootstrap admin (override in `.env`):
  - Email: `admin@safetrue.local`
  - Password: `Safetrue@Admin2026`

---

## Running Locally (Development)

Ensure MongoDB is running on `mongodb://localhost:27017`, then start all services and frontends:

```bash
npm run dev
```

Health check endpoint: `http://localhost:5000/health`

---

## Running with Docker Compose

```bash
docker compose up --build -d
```

- **Customer Website**: `http://localhost:8080`
- **Admin Portal**: `http://localhost:8081`
- **Employee Portal**: `http://localhost:8082`
- **API Gateway**: `http://localhost:5000`

Stop containers:
```bash
docker compose down
```

---

## Build, Lint & Test Commands

```bash
# Lint all backend services, shared packages, and frontend apps
npm run lint

# Run unit & integration test suite (Vitest)
npm test

# Build all frontend applications (web, admin, employee)
npm run build
```

---

## Additional Documentation
- [Architecture & Design Decisions](docs/architecture.md)
- [REST API Reference](docs/api.md)
- [Design System & Component Library](docs/design-system.md)
