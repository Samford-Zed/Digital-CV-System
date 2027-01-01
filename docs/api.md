# API

All routes use `/api/v1`. Authenticated student routes require a Bearer access token and a STUDENT role. Responses use the existing success/error envelope. OpenAPI JSON is served at `/api/v1/openapi.json`; Swagger UI is at `/api/v1/docs`.

## Foundation and authentication

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/health` | Liveness |
| GET | `/health/ready` | Database readiness |
| POST | `/auth/register` | Public student/recruiter registration |
| POST | `/auth/login` | Sign in and set refresh cookie |
| POST | `/auth/logout` | Revoke current session |
| POST | `/auth/logout-all` | Revoke all sessions |
| POST | `/auth/refresh` | Rotate refresh cookie |
| POST | `/auth/verify-email` | Consume verification token |
| POST | `/auth/resend-verification` | Resend verification email |
| POST | `/auth/forgot-password` | Request reset email |
| POST | `/auth/reset-password` | Consume reset token |
| POST | `/auth/change-password` | Change password |
| GET | `/auth/me` | Current account |

## Student profile

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/profiles/me` | Get own profile and completeness |
| PUT | `/profiles/me` | Create or update own profile |
| POST | `/profiles/me/photo` | Upload validated JPEG, PNG, or WebP (5 MiB max) |
| GET | `/profiles/me/photo` | Retrieve own private photo |
| DELETE | `/profiles/me/photo` | Remove own photo |

## CVs

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/cvs/dashboard` | Real student dashboard counts, suggestions, recent CVs and activity |
| POST | `/cvs` | Create a draft CV |
| GET | `/cvs` | Search/filter/paginate own CVs |
| GET | `/cvs/:id` | Read own CV and entries |
| PATCH | `/cvs/:id` | Update metadata using `expectedVersion` |
| DELETE | `/cvs/:id` | Soft-delete/archive while retaining revisions |
| POST | `/cvs/:id/duplicate` | Duplicate CV and entries into a draft |
| POST | `/cvs/:id/archive` | Archive CV |
| POST | `/cvs/:id/publish` | Mark CV published for future owner sharing workflow |
| GET | `/cvs/:id/revisions` | Read revision history |
| PUT | `/cvs/:id/sections/order` | Update section visibility and ordering |

Nested section collections are `education`, `experience`, `projects`, `skills`, `certifications`, `achievements`, `languages`, and `references`:

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/cvs/:cvId/:collection` | List entries |
| POST | `/cvs/:cvId/:collection` | Add entry |
| PATCH | `/cvs/:cvId/:collection/:entryId` | Update entry |
| DELETE | `/cvs/:cvId/:collection/:entryId` | Remove entry |
| POST | `/cvs/:cvId/:collection/order` | Reorder entries |

Each nested write takes `expectedVersion` and updates the CV revision atomically. Every CV and entry lookup is constrained by authenticated owner. Missing foreign-owned resources return not found. Dates are ISO date strings; active study/work entries require `currentlyStudying` / `currentlyWorking` and no end date. Published does not make a CV publicly accessible.
