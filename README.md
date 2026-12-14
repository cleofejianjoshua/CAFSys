# CAFSys

CAFSys (CCS Anonymous Feedback System) is a web application for students and
administrators in the College of Computer Studies. Students can submit
confidential feedback, follow concerns raised by the college, vote on concerns,
receive updates, and submit teacher evaluations. Administrators review reports,
combine related reports into public concerns, and post responses and status
updates.

> **Privacy note:** feedback reports are confidential, not anonymous. A report
> is linked to the authenticated student in the database. The public concern
> feed and administrator report summaries do not expose the submitter's identity.

## How the system works

The system has a React web client and an Express API backed by PostgreSQL. The
client and API are maintained in separate repositories:

- **This repository** contains the API, database migrations, and operational
  scripts.
- **CAFSys-frontend** contains the Vite and React client for student and
  administrator pages.

The main feedback workflow has two stages:

1. A student signs in and submits a report with a category, title, description,
   and optional attachments. The report is visible to administrators for review.
2. An administrator reviews reports, uses keyword similarity matches to find
   related submissions, and promotes one or more reports into a concern. A
   concern is the item students can browse and vote on. Administrators can post
   responses, change its status, and attach supporting files.

The supported concern statuses are `Pending`, `Ongoing`, `Resolved`, and
`Overdue`. Normal transitions are `Pending` → `Ongoing` → `Resolved`; overdue
concerns can return to `Ongoing` or move to `Resolved`. Resolved concerns are
terminal.

Students can also submit teacher evaluations against the available evaluation
criteria. Administrators can manage teachers and review evaluation summaries.
Notifications keep students informed about concern updates and alert
administrators to new reports.

## Project layout

```text
backend/
  app.js                 Express app, API mounting, CORS, and health check
  server.js              Local HTTP server entry point
  config/                PostgreSQL connection pool
  routes/                API route definitions and role checks
  controllers/           HTTP request and response handling
  services/              Database operations and application workflows
  middleware/            Authentication and attachment upload handling
  validators/            Request validation
  migrations/            Ordered PostgreSQL schema migrations
  scripts/               Migration, roster, and maintenance commands
```

## Run locally

### Requirements

- Node.js and npm
- PostgreSQL, either local or hosted (for example, Supabase Database)
- The separate `CAFSys-frontend` repository to run the web UI

### 1. Configure and start the API

From this repository, install dependencies and create a backend environment
file from the example:

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env` and set `JWT_SECRET` and the PostgreSQL connection values.
Use either `DATABASE_URL` for a hosted connection or the `DB_HOST`, `DB_PORT`,
`DB_NAME`, `DB_USER`, and `DB_PASSWORD` values for a local PostgreSQL instance.
The database must exist before applying migrations.

Apply the schema and start the API:

```powershell
npm run migrate
npm run dev
```

The API listens on `http://localhost:5000` by default. Check that it can reach
the database at `http://localhost:5000/health`.

### 2. Configure and start the web client

In a separate terminal, from the cloned CAFSys-frontend repository:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

The example client configuration points to `http://localhost:5000/api`. Vite
prints the local client URL when it starts (typically
`http://localhost:5173`). Set `VITE_API_BASE_URL` in the frontend environment
file if the API runs elsewhere. If you change the client origin, add it to the
backend's comma-separated `CORS_ORIGINS` setting.

For a production client build, run `npm run build` in the frontend directory.
The backend can be started with `npm start` from `backend`.

## Configuration

The complete backend and frontend examples are in `backend/.env.example` in
this repository and `frontend/.env.example` in the `CAFSys-frontend` repository.

| Setting | Purpose |
| --- | --- |
| `JWT_SECRET` | Signs and verifies bearer access tokens. Required. |
| `DATABASE_URL` | Hosted PostgreSQL connection string. When absent, the backend uses the `DB_*` local connection settings. |
| `DB_SSL_REJECT_UNAUTHORIZED` | Controls certificate validation for hosted PostgreSQL TLS connections. |
| `CORS_ORIGINS` | Comma-separated list of allowed web client origins. |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_STORAGE_BUCKET` | Optional persistent private storage for uploaded files. Keep the secret key on the server. |
| `VITE_API_BASE_URL` | API base URL used by the web client; defaults to `http://localhost:5000/api`. |
| `GOOGLE_CLASSROOM_COURSE_ID`, `GOOGLE_CLASSROOM_ACCESS_TOKEN` | Optional inputs for synchronizing the allowed student email roster. |

When Supabase Storage is configured, uploaded attachments are stored in a
private bucket and downloaded through authenticated API routes. For local
development without Storage, files use local disk. Hosted deployments such as
Vercel need persistent storage configured for uploads.

## API overview

API routes are available under `/api`. The same routes are also mounted without
the `/api` prefix. Protected requests use
`Authorization: Bearer <token>`.

| Area | Routes | Purpose |
| --- | --- | --- |
| Authentication | `/api/auth` | Register, log in/out, and retrieve the current account. |
| Student reports | `POST /api/feedback` | Submit confidential feedback with optional attachments. |
| Student concerns | `/api/concerns` | Browse concerns, view detail and responses, download attachments, and vote. |
| Notifications | `/api/notifications` | List notifications and mark them as read. |
| Teacher evaluations | `/api/evaluations` | List teachers and criteria, then submit an evaluation. |
| Administrator | `/api/admin` | Dashboard, reports, concern promotion and management, CSV export, teacher management, and evaluation review. |
| Health | `GET /health` | Check API availability and database connectivity. |

Student and administrator routes require bearer tokens with the appropriate
role. Registration validates student email addresses against the
`@adnu.edu.ph` domain. For request fields, response examples, validation rules,
and individual route behavior, see the route definitions in `backend/routes/`
and their controllers and validators.

## Database and maintenance commands

Migrations in `backend/migrations/` are applied in filename order by the
migration script. After migrations, it refreshes existing report keyword
matches.

```powershell
cd backend
npm run migrate
npm run refresh-keyword-matches
npm run sync-roster
```

`sync-roster` requires a Google Classroom course ID and access token in the
backend environment. The repository also includes evaluation maintenance and
data reset scripts; review their source before using them because they modify
or delete database data.

## Development notes

- The API uses Express and the `pg` PostgreSQL client. The client uses React,
  React Router, Axios, and Vite.
- The frontend attaches the saved bearer token to API requests. Expired or
  invalid sessions are cleared and redirected to the login page.
- Local frontend development leaves page-level authentication guards disabled;
  production builds enforce the student and administrator role checks in the
  client, while the API independently enforces authentication and roles.
- Uploaded report and administrator-response attachments are limited to JPEG,
  PNG, GIF, WebP, or PDF files, up to 5 MB each.
- Backend tests can be run with `npm test` from `backend`.
