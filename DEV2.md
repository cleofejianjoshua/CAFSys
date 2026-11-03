DEVELOPER 2 — FEEDBACK, CONCERN ENGINE & KEYWORD MATCHER (BACKEND)
Overview & Assigned Focus
You are Developer 2. Responsible for the core feedback submission pipeline, anonymity decoupling layers, multi-criteria concern search and filtering endpoints, single-vote tracking logic, and the NLP keyword matching algorithm. Read MASTERPLAN.md for further details and context.
Detailed Deliverables per Ticket
[DEV-06] Implement the Anonymous Feedback System
Deliverable: concerns and attachments PostgreSQL tables, multer file upload middleware, and POST /api/concerns API. Validates Category, Title, and Description lengths. Accepts optional file attachments (images/PDFs, max 5MB). Completely decouples user_id from the concern record in public endpoints.
[DEV-07] Implement the Concerns Management System
Deliverable: GET /api/concerns API. Executes dynamic SQL queries supporting parameterized text search (ILIKE), category filter, status filter (Pending, Ongoing, Resolved, Overdue), pagination, and sorting (by created_at or total votes).
[DEV-08] Implement Concern Details and Voting
Deliverable: GET /api/concerns/:id and POST /api/concerns/:id/vote APIs. Returns detail view graph (status stepper, admin history, match count). Creates votes join table with a compound unique constraint UNIQUE(user_id, concern_id) to enforce one upvote/downvote per student without revealing identity.
[DEV-09] Implement the Keyword Matching System
Deliverable: Custom Node.js utility (/utils/keywordMatcher.js) and matched_concerns join table. Preprocesses incoming titles/descriptions (lowercasing, punctuation stripping, stop-word removal), calculates term similarity scores against active concerns, and automatically links matches exceeding the threshold (e.g., 0.40 score).