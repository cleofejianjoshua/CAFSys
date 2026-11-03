DEVELOPER 1 — AUTHENTICATION & SECURITY (BACKEND)
Overview & Assigned Focus
You are Developer 1. Responsible for backend project initialization, database driver setup, user schema migrations, student @ccs email verification logic, credential hashing, session management, and Express Role-Based Access Control (RBAC) middleware. Read MASTERPLAN.md for further details and context.
Detailed Deliverables per Ticket
[DEV-01] Set Up the Development Environment
Deliverable: Working Node.js / Express repository with folder structure (/config, /controllers, /middleware, /routes, /services), configured .env file, and functional PostgreSQL connection pool (/config/db.js).
[DEV-02] Implement the Registration Functionality
Deliverable: User database table migration and POST /api/auth/register API. Currently validates that email ends strictly with @adnu.edu.ph, with roster cross-check deferred until Google Classroom authorization is available. Includes duplicate check and bcrypt password hashing (10+ rounds).
[DEV-03] Implement the Login Functionality
Deliverable: POST /api/auth/login and POST /api/auth/logout APIs. Validates user credentials against PostgreSQL, returns signed JWT access tokens (containing id, email, role), handles token deletion/invalidation on logout, and handles error responses.
[DEV-04] Implement Student Authentication and Access Control
Deliverable: verifyStudent Express middleware. Decodes incoming JWTs, attaches student payload to req.user, blocks unauthenticated/non-student traffic with HTTP 401/403, and guards student API routes.
[DEV-05] Implement Admin Authentication and Role-Based Access
Deliverable: verifyAdmin Express middleware. Checks token payload for role === 'admin', blocks non-admin traffic with HTTP 403, and guards administrative routes.