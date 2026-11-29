# CAFSys

## Backend API

The backend listens on port `5000` by default. API requests are available with
the `/api` prefix; the same routes are also exposed without that prefix.

| Route | Access | Purpose |
|---|---|---|
| `POST /api/auth/register` | Public | Register a student |
| `POST /api/auth/login` | Public | Sign in and receive a bearer token |
| `GET /api/auth/me` | Authenticated | Return the current user |
| `POST /api/auth/logout` | Bearer token | Revoke the current token |
| `GET, POST /api/concerns` | Student | List and submit concerns |
| `POST /api/feedback` | Student | Submit feedback with optional attachments |
| `GET /api/evaluations/teachers` | Student | List teachers available for evaluation |
| `GET /api/evaluations/criteria` | Student | List evaluation criteria |
| `POST /api/evaluations/submit` | Student | Submit a teacher evaluation |
| `GET /api/notifications` | Student | List notifications |
| `PATCH /api/notifications/mark-read` | Student | Mark notifications as read |
| `GET /api/admin/dashboard` | Admin | Load dashboard data |
| `GET /api/admin/concerns` | Admin | List concerns |
| `GET /api/admin/concerns/:id` | Admin | View a concern |
| `POST /api/admin/concerns/:id/response` | Admin | Respond to a concern |
| `GET /api/admin/reports` | Admin | List reports |
| `GET /api/admin/reports/export-csv` | Admin | Export reports as CSV |

Protected routes require `Authorization: Bearer <token>`. The feedback route
uses the concern submission flow and accepts the same multipart fields and
attachments.
