DEVELOPER 3 — ADMIN ENGINE, NOTIFICATIONS & EVALUATIONS (BACKEND)
Overview & Assigned Focus
You are Developer 3. Responsible for administrative backend operations, KPI analytics generation, official response publishing, overdue tracking logic, event-driven student notifications, teacher evaluation storage, and report CSV streaming. Read MASTERPLAN.md for further details and context.
Detailed Deliverables per Ticket
[DEV-10] Implement the Notification System
Deliverable: notifications PostgreSQL table (id, user_id, message, type, is_read, created_at), GET /api/notifications retrieval API, and PATCH /api/notifications/mark-read endpoint. Automatically generates notification records whenever concern status updates or admin responses are posted.
[DEV-11] Implement the Teacher Evaluation System
Deliverable: teachers and evaluations PostgreSQL schema, GET /api/evaluations/teachers API (with department filters and search), and POST /api/evaluations/submit API. Enforces 1–5 star ratings per criterion, optional comment validation, and unique constraints UNIQUE(teacher_id, user_id) preventing duplicate evaluations per cycle.
[DEV-12] Implement the Admin Dashboard Backend
Deliverable: GET /api/admin/dashboard API. Executes optimized SQL COUNT(*) FILTER (...) aggregations to return real-time metrics for Total, Pending, Ongoing, Resolved, and Overdue issues, along with recent concerns featuring vote and report counts.
[DEV-13] Implement the Admin Review and Response System
Deliverable: admin_responses schema and POST /api/admin/concerns/:id/response API. Persists response text, updates concern status (Pending -> Ongoing -> Resolved), updates timestamp, maintains response history, and triggers student notifications.
[DEV-14] Implement the Reports Management System
Deliverable: GET /api/admin/reports query API and GET /api/admin/reports/export-csv streaming API. Streams tabular database reports formatted directly as a downloadable CSV attachment (Content-Type: text/csv).