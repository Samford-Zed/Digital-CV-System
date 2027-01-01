# Implementation status — Phase 2

## Completed

- Phase 1 foundation and authentication remain in place.
- Student profile creation and editing, academic and professional fields, a selectable public-field allowlist, computed completeness, and private profile photo upload, download, and removal.
- Private local photo storage with upload size and MIME checks, signature detection, Sharp image decoding and re-encoding, and authenticated owner-only retrieval.
- Persistent CVs with education, experience, projects, skills, certifications, achievements, languages, references, and configurable section order and visibility.
- CV draft, publish, archive, duplicate, soft-delete, search, pagination, owner checks, revision snapshots, and optimistic version checks.
- Student dashboard, profile page, CV list, responsive CV builder, three A4 PDF templates, and an explicit owner-generated / not independently verified PDF label.
- Prisma migration `20261231180757_phase2_profiles_cvs` and focused phase 2 validation/PDF tests.

## Phase 2 limitations

- Publishing only makes a CV available to its owner's future sharing workflow. No public CV URL, recruiter access, claims, attestation, consent, QR, or verification is implemented.
- Profile photos use local private filesystem storage. An S3-compatible adapter can be added later without changing the profile controller contract.
- CV edits are represented by immutable JSON revision snapshots. No claims or attestations link to these revisions yet.
- The PDF renderer supports the three built-in templates and owner-provided CV data; it does not include attestation badges.
- Automated tests, lint, TypeScript checks, and production builds pass when commands have normal workspace filesystem access. Browser responsive inspection remains pending.

## Verification

- Backend and frontend TypeScript checks passed after Phase 2 changes.
- ESLint passed for both workspaces.
- Earlier live API checks against local PostgreSQL covered profile privacy, CV create/list/get, nested education create/update/order, duplicate, stale-version conflict, unauthorized access, revisions, soft deletion, and profile photo upload/download/delete. The photo tests before Sharp were superseded by Sharp validation and should be rerun.
- `npm run typecheck` — passed for backend and frontend.
- `npm run lint` — passed for backend and frontend.
- `npm test` — passed: backend 14 tests and frontend 6 tests (20 total).
- `npm run build` — passed for backend and frontend. Vite emits existing dependency annotation warnings and a 994 kB main-chunk warning.
- The initial sandboxed Vite/Vitest attempts could not resolve config paths; rerunning with normal workspace filesystem access succeeded.
- No Phase 3 work has been started.
