# Implementation status — Phase 1

## Implemented

- npm workspace monorepo with TypeScript React/Vite frontend and Express backend.
- PostgreSQL Prisma Phase 1 schema and migration for users, roles, sessions, verification/reset tokens, and audit logs.
- Argon2id authentication, JWT access tokens, rotating refresh cookie sessions, reuse-family revocation, email verification, password reset/change, logout, role checks, and auth audit events.
- Express hardening, request IDs, Pino redaction, Zod request validation, rate limits, CORS, health endpoints, and graceful shutdown.
- Public responsive landing page; registration, login, email verification, password recovery pages; role-gated workspace navigation and honest empty states.
- Development seed for each role; temporary credentials are generated unless `SEED_PASSWORD` is supplied.

## Remaining / limitations

- No CV, claim, evidence, verification, attestation, consent, QR, or revocation workflows; those belong to later roadmap phases.
- Role assignment for production privileged accounts needs an authenticated administrative provisioning workflow.
- Email delivery and database-backed integration checks need PostgreSQL and SMTP; Docker is unavailable in the current environment.
- Auth input validation tests are authored but could not execute because npm dependencies were not installable in this environment. Full database-backed authentication scenarios and browser/device responsive checks remain to be run with services available.

## Verification attempted

- `npm install` — blocked: npm cache access and package registry requests returned `EACCES` in the environment; no dependencies were installed.
- `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` — each attempted and stopped because the corresponding local CLI (`tsc`, `eslint`, or `vitest`) is unavailable without installed dependencies.
- `npm run db:migrate` — not run because PostgreSQL and Docker are unavailable (`psql` and `docker` are not installed).
- Browser inspection and app startup — not possible because dependencies and the database service are unavailable.
