# API

All routes use `/api/v1`, JSON, and a response envelope `{ success, data, requestId }` or `{ success: false, error, requestId }`.

OpenAPI JSON is served at `/api/v1/openapi.json`; interactive Swagger UI is at `/api/v1/docs`.

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/health` | Liveness |
| GET | `/health/ready` | Database readiness |
| POST | `/auth/register` | Public student/recruiter registration |
| POST | `/auth/login` | Sign in; returns access token and sets refresh cookie |
| POST | `/auth/logout` | Revoke current cookie session |
| POST | `/auth/logout-all` | Revoke all sessions (Bearer token) |
| POST | `/auth/refresh` | Rotate refresh cookie and issue access token |
| POST | `/auth/verify-email` | Consume email verification token |
| POST | `/auth/resend-verification` | Resend verification email |
| POST | `/auth/forgot-password` | Request reset email |
| POST | `/auth/reset-password` | Consume one-time reset token |
| POST | `/auth/change-password` | Change password (Bearer token) |
| GET | `/auth/me` | Current account details (Bearer token) |

Authentication and registration endpoints are rate limited. Public registration accepts only `STUDENT` and `RECRUITER`; privileged roles are provisioned administratively or by development seed.
