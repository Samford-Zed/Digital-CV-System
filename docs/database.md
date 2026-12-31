# Database

Phase 1 schema is in `backend/prisma/schema.prisma`. `User.email` is stored normalized to lowercase and unique. Roles are normalized into `Role` and `UserRole`; a composite key prevents duplicate assignments. Refresh sessions store SHA-256 token digests, family IDs, expiry, revocation, and replacement linkage. Email verification and password reset tokens are stored as digests, expire, and are marked single-use. Audit events record security actions without token or password values.

The initial PostgreSQL migration is committed under `backend/prisma/migrations`. Apply with `npm run db:migrate`. Development roles are created by the seed script. Never use the seed command in production.
