DEVELOPER 5 — ADMIN INTERFACE, NOTIFICATIONS & SHARED UI (FRONTEND)
Overview & Assigned Focus
You are Developer 5. Responsible for administrative frontend interfaces, navigation routing, KPI metrics dashboard, official response editor panel, filterable reports table with CSV download trigger, notifications center, and shared UI component library. Read MASTERPLAN.md for further details and context.
Detailed Deliverables per Ticket
[FE2-01] Implement Admin Navigation and Routing
Deliverable: AdminNavbar.jsx [DES-05] component and admin client router setup (react-router-dom). Header displaying logo and links (Dashboard, Concerns, Reports, Submit Feedback, Teacher Evaluation, Notifications) guarded by admin role checks.
[FE2-02] Implement the Notifications Page
Deliverable: NotificationsPage.jsx [DES-09] component. Features list item cards with status icons, preview text, timestamps, unread dot indicators, tab filters (All, Unread, Updates), and "Mark All as Read" API integration.
[FE2-03] Implement the Admin Dashboard
Deliverable: AdminDashboard.jsx [DES-11] component. Renders 5 KPI stat cards (Total, Pending, Ongoing, Resolved, Overdue) with status-coded background colors and a Recent Concerns data table showing report counts and vote aggregates.
[FE2-04] Implement the Admin Review and Response Panel
Deliverable: AdminResponsePanel.jsx [DES-12] component. Displays submitted concern details, status dropdown selector (Pending -> Ongoing -> Resolved), official response text editor box, "Post Update" button, and activity timeline stream connected to backend API.
[FE2-05] Implement the Reports Page
Deliverable: ReportsPage.jsx [DES-13] component. Data table displaying Category, Status, Date Submitted, and Matched Reports count. Includes search bar, column filter dropdowns, pagination controls, and an "Export CSV" action button that triggers the backend download stream.
[FE2-06] Implement Shared UI Components and Responsiveness
Deliverable: Reusable UI component library (Button.jsx, Badge.jsx, Modal.jsx, Table.jsx, SkeletonLoader.jsx) featuring layout responsiveness across mobile and desktop viewports, loading states, and error handling toasts.