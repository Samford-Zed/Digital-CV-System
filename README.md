# CrediCV

Consent-Aware, Revocable, and Evidence-Based Digital CV Attestation and Verification System — ASTU CSE capstone project. Phase 1 provides the project foundation and secure authentication. Phase 2 adds student profiles and private digital CV management. Claims, evidence review, attestations, sharing, QR, and verification are later phases and are not available yet.

## Requirements

- Node.js 20.19+ or 22.12+ and npm 10+
- PostgreSQL 15+ (or Docker Desktop for the included Compose setup)

## Setup (Windows PowerShell)

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

Replace both JWT secrets in `backend/.env` with separate random values of at least 32 characters. Email verification is disabled in development by default (`EMAIL_VERIFICATION_REQUIRED=false`) and required in production by default; set the variable to `true` or `false` to override. The provided database values match the development Compose service. Start PostgreSQL and Mailpit:

```powershell
docker compose up -d postgres mailpit adminer
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Frontend: `http://localhost:5173` (Vite may select the next port if busy). API: `http://localhost:4000/api/v1/health`; Mailpit inbox: `http://localhost:8025`; Adminer: `http://localhost:8081`.

In Adminer, select **PostgreSQL** as the system, use `postgres` as the server, `credicv` as the username and database, and the development password `credicv_dev_only`. These credentials are only for the local Compose database.

Set `VITE_PRODUCT_NAME` in `frontend/.env` to change the displayed product name. `VITE_API_URL` configures the backend base URL.

After signing in as a student, use the student dashboard to manage the academic/professional profile and its privacy allowlist, create multiple CVs, and build education, experience, projects, skills, certifications, achievements, languages, and references. The builder supports three A4 PDF templates. PDFs are labeled owner-generated and not independently verified. Publishing a CV does not create a public link.

For seed accounts, optionally set `SEED_PASSWORD` in `backend/.env` (at least 12 characters). Otherwise the seed generates temporary credentials and prints them once. Seeded account emails are `student@credicv.local`, `supervisor@credicv.local`, `examiner@credicv.local`, `recruiter@credicv.local`, and `admin@credicv.local`. Never use development seeds in production.

## Commands

```powershell
npm run dev
npm run build
npm run lint
npm run typecheck
npm run test
npm run db:migrate
npm run db:seed
```

`npm run db:migrate` applies committed Prisma migrations. To create a migration after a schema change, use `npx prisma migrate dev --schema backend/prisma/schema.prisma --name describe_change` with the database running.

If Vite or Vitest reports `Cannot read directory "../../../..": Access is denied` before loading its config, run the same npm command from a terminal with read access to the complete workspace path. This is a tool-process filesystem restriction and occurs before the app code or tests run.

## Architecture and API

See [architecture](docs/architecture.md), [database](docs/database.md), [API](docs/api.md), [implementation status](docs/implementation-status.md), [decisions](docs/decisions.md), and [roadmap](docs/roadmap.md). Backend routes use `/api/v1`; browser access tokens stay in memory and refresh cookies are HttpOnly.

# Digital-CV-System
