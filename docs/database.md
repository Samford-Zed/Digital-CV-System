# Database

PostgreSQL is accessed with Prisma. Apply committed migrations using `npm run db:migrate`; generate the client after schema changes using `npm run db:generate`. Do not edit an already-applied migration; create a new migration.

## Identity and security (Phase 1)

`User.email` is normalized to lowercase and unique. Roles are normalized into `Role` and `UserRole`; a composite key prevents duplicate assignments. Refresh sessions store token digests, family IDs, expiry, revocation, and replacement linkage. Email verification and password reset tokens are stored as digests, expire, and are single-use. `AuditLog` records security actions without token or password values.

## Student profile and CV (Phase 2)

- `StudentProfile` has a one-to-one relation with `User`; its unique `studentId` is institutional/private. The `publicFields` allowlist only contains approved public profile fields. Date of birth and institutional details are never included in the public projection by default.
- `CV` belongs to `StudentProfile`. A student may own multiple CVs. Status is `DRAFT`, `PUBLISHED`, or `ARCHIVED`; published CVs remain private until a later sharing phase. `deletedAt` preserves historic CV data instead of cascading away entries.
- `Education`, `WorkExperience`, `Project`, `Skill`, `Certification`, `Achievement`, `Language`, and `Reference` belong to a CV and are independently addressable to support future versioned claim linkage.
- `CVSection` stores one section's visibility and ordering for a CV.
- `CVRevision` stores an immutable JSON snapshot keyed by CV/version. CV mutations increment the version and add the snapshot in one transaction. `expectedVersion` prevents lost updates.

Phase 2 migration: `backend/prisma/migrations/20261231180757_phase2_profiles_cvs`.

Development role accounts are created by `npm run db:seed`. Set `SEED_PASSWORD` in the ignored backend environment file to choose a local password; otherwise the seed generates and prints temporary credentials. Never use development seeds in production.
