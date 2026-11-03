Master Plan: CCS Anonymous Feedback System (CAFSys)
1. System Architecture & Tech Stack (PERN)
Frontend: React.js (Single Page Application, component-driven architecture, client-side routing, state management)
Backend: Node.js + Express.js (RESTful API, modular controllers/services, middleware validation, RBAC)
Database: PostgreSQL (Relational schema, SQL queries, relational integrity, unique constraints, performance indexing)
Authentication & Security: JWT (JSON Web Tokens) or HTTP-only Session Cookies, bcrypt password hashing
Deployment & Storage: Cloud hosting (Render / Vercel for backend & frontend, Supabase / Managed PostgreSQL for database, local storage or cloud bucket for file attachments)
                       PERN STACK SYSTEM ARCHITECTURE
                       
  +-----------------------------------------------------------------------+
  |                             REACT.JS CLIENT                           |
  |  +-----------------------------------+-----------------------------+  |
  |  |           Student Portal          |         Admin Portal        |  |
  |  |  - Auth (Register/Login)          |  - KPI Dashboard            |  |
  |  |  - Feedback Form & Attachments    |  - Review & Response Panel  |  |
  |  |  - Concerns Grid & Voting         |  - Filterable Reports       |  |
  |  |  - Teacher Evaluation             |  - CSV Export Engine        |  |
  |  +-----------------------------------+-----------------------------+  |
  +----------------------------------+------------------------------------+
                                     |  HTTPS Requests (JSON / Auth Header)
                                     v
  +-----------------------------------------------------------------------+
  |                         NODE.JS / EXPRESS.JS API                      |
  |  +-------------------+-------------------+-------------------------+  |
  |  | Auth & Security   | Concern Engine    | Admin & Analytics       |  |
  |  | - JWT Middleware  | - Anonymity Layer | - KPI Aggregations      |  |
  |  | - RBAC Guards     | - Keyword Matcher | - Status Stepper        |  |
  |  | - CCS Validator   | - Voting Control  | - Notification Triggers |  |
  |  +-------------------+-------------------+-------------------------+  |
  +----------------------------------+------------------------------------+
                                     |  Parameterized SQL Queries
                                     v
  +-----------------------------------------------------------------------+
  |                           POSTGRESQL DATABASE                         |
  |  +---------------+  +---------------+  +---------------+              |
  |  | users         |  | concerns      |  | votes         |              |
  |  |(id, email...) |  |(id, title...) |  |(user, concern)|              |
  |  +---------------+  +---------------+  +---------------+              |
  |  +---------------+  +---------------+  +---------------+              |
  |  | teachers      |  | evaluations   |  | notifications |              |
  |  | (id, name...) |  | (teacher_id..)|  | (user, msg...)|              |
  |  +---------------+  +---------------+  +---------------+              |
  +-----------------------------------------------------------------------+
2. Core Functional Modules & Requirements
Module 1: Authentication & Identity Verification
CCS Email Validation: Restrict registration strictly to CCS email addresses, verified through a list of allowed @adnu.edu.ph email addresses.
Verification Sources:
Primary: Official CCS Management Student List.
Secondary / Fallback: Harvested list from gclass [Students] DCS and InfoDept SY 2025-2026.
Security & Access Control: Password hashing via bcrypt, token-based session verification via JWT, and Express middleware enforcing Role-Based Access Control (RBAC) separating Student and Admin routes.
Module 2: Anonymous Feedback & Concern Engine
Submission Engine: Student feedback form accepting Category, Subject/Title, Description (with real-time word counter), and File Attachments.
Anonymity Protection: Decouple user_id from the public concern payload in PostgreSQL to ensure submitter identities remain untraceable from public views.
Directory & Filtering: Query API supporting search, category filtering, status filtering (Pending, Ongoing, Resolved, Overdue), and multi-criteria sorting.
Voting Engine: Upvote and downvote tracking with PostgreSQL compound unique index constraints (user_id, concern_id) to enforce one vote per account without exposing user identity.
Module 3: Algorithmic Keyword Matching & Aggregation
Text Preprocessing: Node.js utility for case normalization, punctuation stripping, and stop-word removal.
Similarity Scoring: Extract key terms and calculate similarity ratios between new submissions and active concerns.
Grouping & Relationships: Store matching references in PostgreSQL to link duplicate sub-reports to a main summarized concern.
Module 4: Admin Management, Overdue Tracking & Reporting
KPI Analytics Dashboard: SQL COUNT aggregations for Total, Pending, Ongoing, Resolved, and Overdue concerns.
Response & Stepper Panel: Administrative rich/plain text editor to publish official responses, advance resolution progress steppers, and record update history.
Overdue System: Automated flag logic for concerns exceeding response windows to ensure departmental accountability.
Reports & CSV Exporter: Structured data table rendering matched reports with filtering and a streaming CSV export endpoint.
Module 5: Teacher Evaluation System
Teacher Directory: Searchable directory filtered by academic department.
Rating Engine: Evaluation form collecting 1–5 star ratings per criterion, optional qualitative comment validation, and unique cycle constraints preventing duplicate submissions.
Module 6: Notification System
Event Triggers: Automated notification generation when a concern's status changes or an admin posts an official update.
Student Inbox: React UI supporting tabbed navigation (All, Unread, Updates), unread dot indicators, and "Mark All as Read" actions.
3. Work Breakdown Structure (WBS) & Sprint Schedule
                                  UI / UX DESIGN SCHEDULE
  Oct 15 (Day 1)          Oct 19 (Day 2)          Oct 20 (Day 3)          Oct 21 (Day 4)          Oct 22 (Day 5)
+-----------------------+-----------------------+-----------------------+-----------------------+-----------------------+
| [DES-01] Logo Assets  | [DES-06] Feedback Form| [DES-09] Notifications| [DES-13] Admin Reports| [DES-XX] Buffer /     |
| [DES-02] Registration | [DES-07] Concerns Grid| [DES-10] Teacher Eval | [DES-14] Clickable    |          Final Polish |
| [DES-03] Login Page   | [DES-08] Detail Page  | [DES-11] Admin Dash   |          Prototype    |                       |
| [DES-04] Student Nav  |                       | [DES-12] Admin Panel  |                       |                       |
| [DES-05] Admin Nav    |                       |                       |                       |                       |
+-----------------------+-----------------------+-----------------------+-----------------------+-----------------------+
UI/UX Design Timeline (October 15 – October 22)
Wednesday, October 15:
[DES-01] Design the Logo (Full logo, icon-only mark, light/dark variants).
[DES-02] Design the Registration page (Centered card, CCS Email, Password, Register button).
[DES-03] Design the Login page (Centered card, Student Email, Password, Login button, Register link).
[DES-04] Design the Student Navigation Bar (Logo, Home, Concerns, Submit Feedback, Teacher Evaluation, Notifications).
[DES-05] Design the Admin Navigation Bar (Logo, Dashboard, Concerns, Reports, Submit Feedback, Teacher Evaluation, Notifications).
Monday, October 19:
[DES-06] Design the Anonymous Feedback form (Category dropdown, Subject/Title, Description with word counter, Dropzone, Submit button).
[DES-07] Design the Concerns page (Filter bar: Search, Category, Status, Sort; Grid of concern cards with badges, votes, and report counts).
[DES-08] Design the Concern Detail page (Status progress stepper, Concern summary, Related reports count, Admin response timeline, Voting controls).
Tuesday, October 20:
[DES-09] Design the Notifications page (List with Mark all as read, All/Unread/Updates tabs, preview text, timestamp, unread dot).
[DES-10] Design the Teacher Evaluation screens (Directory with search/department filter, Evaluation form with 1–5 star ratings per criterion, comment box).
[DES-11] Design the Admin Dashboard (KPI cards: Total, Pending, Ongoing, Resolved, Overdue; Recent Concerns table).
[DES-12] Design the Admin Review & Response panel (Detail view with official response text editor, Post Update button).
Wednesday, October 21:
[DES-13] Design the Reports page (Data table: Category, Status, Date, Matched Reports/Concerns, filters, Export CSV button, pagination).
[DES-14] Build the Clickable Prototype (Figma linking Student and Admin flows with interactive micro-transitions).
Thursday, October 22:
[DES-XX] Buffer Day for design revisions, asset exports, and developer handoff review.
Backend & Frontend Development Assignments
Developer 1 – Authentication & User Management (Backend - Node.js / Express / PostgreSQL)
[DEV-01] Setup backend environment, Express app structure, PostgreSQL connection pool, and .env configuration.
[DEV-02] Create users PostgreSQL schema, validate CCS student email domain pattern, check duplicate emails, and implement bcrypt password hashing.
[DEV-03] Implement /api/auth/login and /api/auth/logout endpoints with JWT issuance and error handling.
[DEV-04] Construct Express authentication middleware (verifyStudent) to protect student routes.
[DEV-05] Construct Express admin role middleware (verifyAdmin) to secure administrative routes.
Developer 2 – Feedback & Concern Management (Backend - Node.js / Express / PostgreSQL)
[DEV-06] Create concerns and attachments PostgreSQL tables, build anonymous submission API with file upload middleware (multer), and validate fields.
[DEV-07] Implement query API for retrieving concerns with parameterized search, category/status filters, and sorting options.
[DEV-08] Implement individual concern detail retrieval, status history, admin response history, and single-vote-per-account voting endpoints (/upvote, /downvote).
[DEV-09] Develop keyword matching utility (lowercasing, stop-word removal, similarity score calculation) and return matching results with similarity scores.
Developer 3 – Notifications, Evaluations & Admin Engine (Backend - Node.js / Express / PostgreSQL)
[DEV-10] Create notifications PostgreSQL table, build notification dispatch triggers for status changes/admin responses, and implement "Mark as Read" endpoints.
[DEV-11] Create teachers and evaluations PostgreSQL schema, build searchable teacher directory API, and implement evaluation submission API with duplicate check logic.
[DEV-12] Implement /api/admin/dashboard analytics endpoint returning SQL aggregate counts for Total, Pending, Ongoing, Resolved, and Overdue concerns.
[DEV-13] Implement admin review API for updating concern statuses, storing official responses, and triggering user notifications.
[DEV-14] Create reports management API supporting search, column filtering, pagination, keyword match integration, and CSV data streaming export.
Developer 4 – Authentication & Student Interface (Frontend - React.js)
[FE-01] Initialize React frontend project, folder structure, centralized Axios instance, and shared CSS theme/styling baseline.
[FE-02] Implement Registration and Login page components with form validation, error banners, and authentication state redirects.
[FE-03] Implement Student Layout, Header Navigation bar, and route configurations using react-router-dom.
[FE-04] Build Anonymous Feedback Form component with Category dropdown, Subject input, real-time word counter, file dropzone, and submission alerts.
[FE-05] Build Concerns Page featuring search bar, filter/sort controls, and responsive grid of Concern Cards connected to backend APIs.
[FE-06] Build Concern Detail Page rendering status progress stepper, admin response timeline, summary cards, and interactive voting buttons with live state updates.
[FE-07] Build Teacher Evaluation UI featuring searchable Teacher Directory and criteria-based 1–5 star rating evaluation form.
Developer 5 – Admin Interface & Notifications (Frontend - React.js)
[FE2-01] Implement Admin Layout, Header Navigation bar, and route configurations for admin views.
[FE2-02] Build Notifications Page with status icons, preview text, timestamps, unread badges, tab filters (All, Unread, Updates), and "Mark All as Read" actions.
[FE2-03] Build Admin Dashboard view with KPI metric cards (status-coded colors) and Recent Concerns data table displaying report/vote counts.
[FE2-04] Build Admin Review & Response Panel featuring concern details, status dropdown selector, official response text editor, and post-update trigger.
[FE2-05] Build Reports Page data table featuring search filters, category/status selectors, pagination, matching report links, and Export CSV button.
[FE2-06] Develop Shared UI Component Library (Buttons, Modals, Inputs, Badges, Skeleton Loaders) with responsive layouts across mobile and desktop.
All Developers – Integration & Finalization
[DEV-15] Connect all React pages to Express backend API endpoints, verify PostgreSQL database transactions, test RBAC guards, validate keyword matching accuracy, and fix integration bugs.
[DEV-XX] Buffer Day for end-to-end QA testing, fixing UI bugs, auditing anonymity isolation, and finalizing deployment configuration for submission.

