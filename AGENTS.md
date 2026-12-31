# CrediCV contributor instructions

## Architecture and stack
- npm workspaces; React, Vite, strict TypeScript frontend; Express 5 modular monolith backend.
- PostgreSQL through Prisma. Business logic belongs in module services; repositories own Prisma access; controllers handle HTTP only.
- Zod validates all untrusted input. Keep modules focused and avoid cross-module implementation shortcuts.

## Security rules
- Never commit `.env`, credentials, JWTs, password hashes, or private keys. Never log secrets.
- Hash passwords with Argon2id. Store digests of refresh, verification, and reset tokens.
- Keep access tokens in memory and refresh tokens in HttpOnly cookies. Maintain CSRF defenses and role checks.
- Public registration may assign only STUDENT or RECRUITER. Privileged roles require an authorized provisioning path.
- Do not return internal credential or token data in API responses.

## Coding and phase rules
- Keep TypeScript strict and modules readable. Prefer small reusable components and explicit API types.
- Do not claim tests pass unless they ran. Record infrastructure blockers in `docs/implementation-status.md`.
- Follow `docs/roadmap.md`; do not implement later phases prematurely. Keep docs current for future sessions.
