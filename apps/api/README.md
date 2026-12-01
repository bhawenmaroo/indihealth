# IndiHealth 360 API — v0.7

Express + TypeScript + Prisma backend foundation.

## Setup

1. Run `pnpm install` from repository root.
2. Start PostgreSQL: `docker compose up -d postgres`.
3. Copy `.env.example` to `.env` inside `apps/api`. Set a unique JWT secret (32+ characters). Set a unique admin password (12+ characters).
4. Run `pnpm db:generate`, `pnpm db:push`, and `pnpm db:seed`.
5. Run `pnpm dev:api`. Health check: `GET http://localhost:4000/api/health`.

## Endpoints

- Patient register/login/current account: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`.
- Verified provider and diagnostic catalogue: `GET /api/providers`, `GET /api/diagnostic-tests`.
- Appointments: `GET/POST /api/appointments`, `PATCH /api/appointments/:id/status`.
- Pet records: `GET/POST /api/pets`.
- Admin provider onboarding/verification: `POST /api/admin/providers`, `PATCH /api/admin/providers/:id/verification`.
- Admin audit trail: `GET /api/audit`.

Protected routes require `Authorization: Bearer <token>`. Public registration can create PATIENT accounts only; staff roles are provisioned by an admin.

## Boundary

This is not production-ready and is not yet connected to mobile or portal clients. Do not use real patient data. Production requires HTTPS, managed secrets, refresh/session revocation, password reset/MFA, migrations and backups, monitoring, security testing, consent/retention controls, provider credential checks and regulatory review.


## v0.8 integration foundation

The shared workspace package now exports a typed API client from `@indihealth/shared`. It covers health, patient authentication, current-user lookup, verified providers, diagnostic tests, appointments and pet profiles. The default API origin is `http://localhost:4000`; call `configureApiBaseUrl()` at application startup to set the correct origin for a simulator, physical device or deployed environment. Never ship a production JWT secret or database credentials in a client application. Authentication tokens should be stored using platform-appropriate secure storage before enabling persistent sign-in.
