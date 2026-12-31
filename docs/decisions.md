# Decisions

- Use a modular monolith to keep deployment and solo development straightforward while preserving domain boundaries.
- Keep access tokens in memory and refresh credentials in HttpOnly cookies. Store only refresh token digests in the database.
- Use an opaque, one-time token for email verification and password reset; persist only SHA-256 digests.
- Require a matching Origin for refresh/logout cookie operations as a CSRF defense in addition to SameSite cookies.
- Public registration only creates student and recruiter roles. Seed data is development-only and generated credentials are printed once at seed time.
- Phase 1 provides navigation placeholders for future modules and does not invent business activity or dashboard metrics.
