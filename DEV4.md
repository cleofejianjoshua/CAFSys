DEVELOPER 4 — AUTHENTICATION & STUDENT INTERFACE (FRONTEND)
Overview & Assigned Focus
You are Developer 4. Responsible for setting up the React frontend architecture, client routing, Axios service layers, student auth views, feedback submission form with dynamic word counter/file dropzone, concerns directory, detail view, and faculty evaluation screens. Read MASTERPLAN.md for further details and context.
Detailed Deliverables per Ticket
[FE-01] Set Up the Frontend Development Environment
Deliverable: React repository structure (/components, /pages, /services, /context, /hooks), react-router-dom configuration, centralized Axios client instance (/services/api.js) with request/response interceptors, and Tailwind/CSS baseline theme.
[FE-02] Implement the Registration and Login Pages
Deliverable: RegisterPage.jsx [DES-02] and LoginPage.jsx [DES-03] components. Features card layouts, input field validation, error state alerts, authentication context state updates, and navigation redirects.
[FE-03] Implement Student Navigation and Routing
Deliverable: StudentNavbar.jsx [DES-04] and router setup. Header displaying logo and links (Home, Concerns, Submit Feedback, Teacher Evaluation, Notifications) with active state highlighting and protected student route guards.
[FE-04] Implement the Anonymous Feedback Form
Deliverable: FeedbackForm.jsx [DES-06] component. Features Category dropdown, Subject input, Description text area with real-time character/word counter, drag-and-drop file upload zone, post-submission modal alerts, and API integration.
[FE-05] Implement the Concerns Page
Deliverable: ConcernsPage.jsx [DES-07] component. Features filter bar (Search, Category dropdown, Status dropdown, Sort selector) and a responsive grid of Concern Cards rendering title, badges, vote counts, and report counts.
[FE-06] Implement the Concern Detail Page
Deliverable: ConcernDetailPage.jsx [DES-08] component. Displays visual Status Progress Stepper (Pending -> Ongoing -> Resolved), summary details, related reports count, admin response timeline, and upvote/downvote interactive buttons linked to API.
[FE-07] Implement the Teacher Evaluation Interface
Deliverable: TeacherEvaluationPage.jsx [DES-10] component. Features Teacher Directory with search input and department filter, leading to an evaluation card with 1–5 star rating selectors per criterion, comment box, and submission button.