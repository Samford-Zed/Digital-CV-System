# Implementation status — Phase 1

## Implemented

- npm workspace monorepo with TypeScript React/Vite frontend and Express backend.
- PostgreSQL Prisma Phase 1 schema and migration for users, roles, sessions, verification/reset tokens, and audit logs.
- Argon2id authentication, JWT access tokens, rotating refresh cookie sessions, reuse-family revocation, optional email verification (disabled by default for local development), password reset/change, logout, role checks, and auth audit events.
- Express hardening, request IDs, Pino redaction, Zod request validation, rate limits, CORS, health endpoints, and graceful shutdown.
- Public responsive landing page; registration, login, email verification, password recovery pages; role-gated workspace navigation and honest empty states.
- Persistent light/dark mode toggle on the public landing page, authentication pages, and role workspaces.
- Development seed for each role; temporary credentials are generated unless `SEED_PASSWORD` is supplied.

## Remaining / limitations

- No CV, claim, evidence, verification, attestation, consent, QR, or revocation workflows; those belong to later roadmap phases.
- Role assignment for production privileged accounts needs an authenticated administrative provisioning workflow.
- Email delivery and database-backed integration checks need PostgreSQL and SMTP; Docker is unavailable in the current environment.
- Auth input validation tests pass. A seeded student account was also verified through the running API. Full database-backed auth scenarios and browser/device responsive checks remain to be added.

## Verification attempted

- `npm install --include=optional` — clean install completed; Windows Rollup and esbuild binaries are present. `package-lock.json` is committed.
- `npm run db:generate` — passed after Prisma engine access was available.
- `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` — passed after the Windows install fix. Vitest reports 3 files and 11 tests passed.
- After adding site-wide theme support, `npm run build` passed; Vite reports only its existing Zod annotation and bundle-size warnings.
- `npm run db:seed` — passed and emitted temporary credentials; a seeded student login returned success.
- API `/api/v1/health` returned `ok`; frontend returned HTTP 200. Vite selected port 5175 because ports 5173 and 5174 were already in use. CORS preflight and synthetic registration from port 5175 succeeded with `acceptedTerms`; two consecutive refresh rotations succeeded; an empty refresh returns 204; `/favicon.svg` returned HTTP 200. Detailed responsive browser checks remain to be done.
