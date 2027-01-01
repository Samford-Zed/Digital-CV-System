# Architecture

CrediCV uses an npm-workspaces monorepo. `frontend` is a React + TypeScript SPA; `backend` is an Express + TypeScript modular monolith. Backend business modules own routes, controllers, services, and repositories. Controllers parse inputs and shape HTTP responses, services enforce business rules, and repositories isolate data access. Shared middleware handles request IDs, authentication, authorization, validation errors, and centralized failures.

The browser keeps short-lived access tokens in memory. Rotating refresh tokens are HttpOnly, SameSite=Lax cookies scoped to `/api/v1/auth`; mutating cookie-authenticated endpoints check the exact configured frontend Origin. PostgreSQL is accessed through Prisma. Email actions use Nodemailer and the local Mailpit service.

Phase 2 adds `profiles` and `cvs` modules. Profile image bytes are decoded and re-encoded by Sharp, then stored behind the `PrivateStorage` interface in a local filesystem adapter. Photo requests are authenticated and owner-scoped; stored files are outside the public web root. The adapter can later be replaced by an S3-compatible implementation. CV mutations use owner-scoped repositories, a transaction, an `expectedVersion` concurrency check, and a JSON revision snapshot. Nested section endpoints share the same write path. Frontend pages use the existing auth/API client and student role layout; PDF output is generated in the browser with jsPDF and labeled as owner-generated and not independently verified.

CV publish is an owner-side state only. This phase does not expose CVs publicly and does not add claim, evidence, attestation, consent, QR, or recruiter verification workflows.

In development, CORS and the cookie Origin check also allow HTTP `localhost` and `127.0.0.1` on any port so Vite can fall back when its configured port is busy. Production continues to allow only `FRONTEND_URL`.
