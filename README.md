# IndiHealth 360 — Interactive Prototype

A private monorepo for Indibiotek's connected healthcare concept: a cross-platform patient and pet-owner mobile app plus dedicated Doctor, Laboratory and Admin web workspaces.

**Current baseline:** v0.2.0  
**Platforms:** Android, iOS and Web  
**Branch:** `main`

The prototype uses fictional demo data and local device/browser persistence only.

## Requirements

- Node.js 20 LTS or a compatible current LTS release
- pnpm 9.15.4
- Expo Go compatible with the Expo SDK version pinned in `apps/mobile/package.json`, or native simulators/development builds

## First-time setup

```bash
git clone https://github.com/aayushmishra20/indihealth360.git
cd indihealth360
corepack enable
pnpm install
```

## Run the mobile application

```bash
pnpm dev:mobile
```

Scan the QR code with a compatible Expo Go app. For iOS Simulator press `i`; for Android Emulator press `a` (with the relevant SDK and emulator installed).

## Run the API (v0.7 foundation)

1. Start PostgreSQL: `docker compose up -d postgres`.
2. Copy `apps/api/.env.example` to `apps/api/.env` and set a unique `JWT_SECRET` (32+ characters). Optionally configure the first admin account.
3. Run `pnpm install`, `pnpm db:generate`, `pnpm db:push`, and `pnpm db:seed`.
4. Start with `pnpm dev:api`; health check: `http://localhost:4000/api/health`.

This development API is not yet connected to the mobile app or portals. Do not send real patient data to it.

## Run the web portals

```bash
pnpm dev:web
```

Open the local URL printed by Vite. The portal switcher provides three workspaces:

- **Doctor:** appointment queue, schedule and patient overview.
- **Laboratory:** diagnostic catalogue, bookings, sample pipeline and report status.
- **Admin:** platform metrics, provider verification and operations.

## Build the web portals

```bash
pnpm build:web
```

## Development update workflow

Always pull before starting a new development session:

```bash
git pull origin main
pnpm install
```

Run the relevant workspace:

```bash
pnpm dev:mobile
# or, in another terminal
pnpm dev:web
```

After making local changes, commit and push them to the shared repository:

```bash
git add .
git commit -m "feat: describe the change"
git push origin main
```

Keep commits focused and descriptive. Do not commit `node_modules`, `.expo`, build output, local environment files, API keys, certificates, signing credentials or real patient information.

## Demo behavior

- **Patient mobile app:** human, veterinary and diagnostics discovery; provider details; appointment slots; simulated booking; bookings; pet profiles.
- **Doctor portal:** appointment queue and schedule snapshot.
- **Laboratory portal:** test catalogue, bookings and sample/report workflow.
- **Admin portal:** user/provider overview, booking/payment metrics and verification queue.

Demo mutations are persisted locally on the device or in the browser and are not synchronized between users or portals.

## Prototype safety and production boundary

This is a UI/UX and workflow prototype, not a production healthcare system. Authentication, payments, video calls, prescriptions, clinical decisions, provider verification and medical-record storage are simulated or represented as interface elements only. Do not enter real patient or health information.

Before production use, implement a secure backend, server-side role-based authorization, consent management, audit trails, encryption, secure backups, provider credential verification, regulatory review and integration testing.

## Monorepo structure

```text
apps/
  mobile/       Expo React Native app (Android + iOS)
  portals/      React web app with Doctor, Lab and Admin workspaces
packages/
  shared/       Shared demo types, fixtures and design tokens
```
