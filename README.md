# CAFSys API contract

Requests use the `/api` prefix; the same routes are also available without it.
Protected routes use `Authorization: Bearer <token>`.

## Registration

`POST /api/auth/register` accepts JSON:

```json
{"email":"student@adnu.edu.ph","password":"correct-horse-battery","studentId":"2024-12345","program":"BS Computer Science","yearLevel":2}
```

Validation: email must end in `@adnu.edu.ph`; password is at least 8
characters; studentId is unique, 2–32 characters, and uses only letters,
numbers, or hyphens; program is required and at most 100 characters; yearLevel
is an integer from 1 through 8. Invalid input is `400`; duplicate email or
student ID is `409`.

The `201` response is `{"user":{"id":42,"email":"student@adnu.edu.ph","role":"student","studentId":"2024-12345","program":"BS Computer Science","yearLevel":2,"created_at":"2026-11-30T00:00:00.000Z"}}`.
Login returns `200` with `{"token":"<jwt>","user":{...}}` using the same
user fields.

## Reports and concern detail

`POST /api/feedback` requires a student token and creates a report. It is
confidential, not anonymous: the authenticated student is stored in
`concern_submissions`, while student identity is excluded from public
responses. Reports are not public concerns until an administrator promotes one
or more reports. It accepts
`multipart/form-data` with required `category`, `title`, and
`description`, plus optional `attachments` files. Category is 1–50
characters, title 5–150, description 20–5000, and each file is at most 5 MB.
Attachment files are stored in a private Supabase Storage bucket; the database
keeps their metadata and object paths. Configure `SUPABASE_URL`,
`SUPABASE_SECRET_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`), and
`SUPABASE_STORAGE_BUCKET` in the backend environment. Create the bucket in
Supabase Storage with a 5 MB file limit and allow JPEG, PNG, GIF, WebP, and PDF.
Keep the secret key on the backend only. When Storage is configured, newly
uploaded files are copied there and downloaded through the authenticated CAFSys
API. Without Storage configuration, local development continues to use disk;
uploads on Vercel require Supabase Storage.
The `201` response is:

```json
{"report":{"id":42,"category":"Facilities","title":"Broken projector","description":"The projector in room 204 has not worked this week.","status":"Pending","created_at":"2026-11-30T00:00:00.000Z"},"attachments":[{"name":"photo.jpg","mime_type":"image/jpeg","size_bytes":18432}]}
```

`GET /api/concerns/:id` requires a student token and returns `200`, or
`400`/ `404` for an invalid or missing concern:

```json
{"concern":{"id":42,"category":"Facilities","title":"Broken projector","description":"The projector in room 204 has not worked this week.","status":"Ongoing","created_at":"2026-11-30T00:00:00.000Z","updated_at":"2026-11-30T01:00:00.000Z","upvotes":8,"downvotes":1,"total_votes":9,"vote_totals":{"upvotes":8,"downvotes":1,"total":9},"current_user_vote":"upvote"},"attachments":[{"id":7,"original_name":"photo.jpg","mime_type":"image/jpeg","size_bytes":18432,"created_at":"2026-11-30T00:00:00.000Z"}],"responses":[{"id":3,"response_text":"A replacement was ordered.","previous_status":"Pending","new_status":"Ongoing","created_at":"2026-11-30T01:00:00.000Z"}]}
```

## Voting

All vote routes require a student token. `PUT /api/concerns/:id/vote` accepts
`{"vote":"upvote"}` or `{"vote":"downvote"}`, creates or replaces the
student's one vote, and returns `200`:

```json
{"vote":{"upvotes":9,"downvotes":1,"total":10,"current_user_vote":"upvote"}}
```

`GET /api/concerns/:id/vote` returns the same shape and retrieves the current
user's vote. `DELETE /api/concerns/:id/vote` removes it and returns the same
shape with `current_user_vote:null`. Invalid IDs or vote values return
`400`; a missing concern returns `404`.

## Notifications

`GET /api/notifications` and `PATCH /api/notifications/mark-read` are
available to students and admins. Students receive concern status and admin
response updates. Admins receive a notification when a student submits a
report (`type: "new_report"`). Every notification contains `id`,
`concern_id`, `message`, `type`, `is_read`, and `created_at`.
The list shape is `{"notifications":[],"unreadCount":1,"pagination":{"page":1,"limit":20,"total":1,"totalPages":1}}`.
`PATCH /api/notifications/mark-read` accepts `{"all":true}` or
`{"ids":[11,12]}` and returns `{"updated":1,"unreadCount":0}`.
Apply the notification type migration with `cd backend && npm run migrate`.

## Admin concerns

These routes require an admin token: `GET /api/admin/concerns`,
`GET /api/admin/concerns/:id`, `POST /api/admin/concerns`, and
`POST /api/admin/concerns/:id/response`. The detail response is
`{"concern":{...},"attachments":[],"allowedStatuses":[],"responses":[]}`.
Attachment objects are `{id, original_name, mime_type, size_bytes}`.

`POST /api/admin/concerns/:id/response` accepts `multipart/form-data` with a
required `response` text field and optional `attachments` files. Attachments
must be JPEG, PNG, GIF, WebP, or PDF, up to 5 files and 5 MB each. The `201`
response includes the response record and saved attachment metadata. Response
history objects are
`{id,response_text,previous_status,new_status,created_at,attachments}`. An
attachment can be downloaded by an admin or a student viewing the concern at
`/api/admin/concerns/:id/responses/:responseId/attachments/:attachmentId` or
`/api/concerns/:id/responses/:responseId/attachments/:attachmentId`.

Status changes use `PATCH /api/admin/concerns/:id/status` with
`{"status":"Ongoing","response":"Optional accompanying note"}`. Allowed
transitions are `Pending → Ongoing`, `Ongoing → Resolved`, and
`Overdue → Ongoing|Resolved`; Resolved is terminal. Success is `200`.
Malformed input is `400`, non-admin access is `403`, missing concern is
`404`, and disallowed transitions are `409`.

`POST /api/admin/concerns` creates a concern from one or more reports. It
requires `{"reportIds":[42,43]}` and accepts optional `category`, `title`, and
`description` fields for the administrator's summary. Missing summary fields
are copied from the first report. The response is `201` with the new `concern`
and its linked `reports`. A report can only be promoted once.

## Reports

`GET /api/admin/reports` returns unpromoted student reports with
`id, category, title, description, submission_description, status, created_at,
upvotes, downvotes, total_votes, vote_breakdown, matched_reports,
matching_report_ids, matching_concern_ids,` and `attachments`. Each attachment
includes `id, original_name, mime_type, size_bytes`. Admins can download an
attachment with `GET /api/admin/reports/:id/attachments/:attachmentId`, where
`:id` is the report's public ID or numeric database ID. Reports are concern
<<<<<<< HEAD
records. Keyword similarity matches are stored in `report_keyword_matches`;
matching IDs include their score, such as `C-00000 (67%)` and
`R-00001 (88%)`. Reports match when either their title or description similarity reaches 20%;
`matched_reports` counts other reports meeting that threshold.
=======
records. Keyword similarity matches between reports are stored in
`report_keyword_matches`; `matching_report_ids` includes each report's score,
such as `R-00001 (88%)`. Matching normalizes common plural forms and filters
generic filler words before comparing report text. `matching_concern_ids` lists
the public IDs of concerns that explicitly include the report, without a
similarity score.
`matched_reports` counts other reports scoring above 50%.
After changing the matching rules, recompute existing match records with
`cd backend && npm run refresh-keyword-matches`.
>>>>>>> 79a2e3e4c08c8eb700690a098cc6a746cf9fdcaa

`DELETE /api/admin/reports/:id` permanently deletes a report by its public ID
or numeric database ID. It removes the report's linked database records and
attachments. The endpoint requires an admin token and returns `404` when the
ID does not identify a report.

```json
{"id":42,"public_id":"R-00042","category":"Facilities","title":"Broken projector","description":"The projector in room 204 has not worked this week.","submission_description":"The projector in room 204 has not worked this week.","status":"Pending","created_at":"2026-11-30T00:00:00.000Z","upvotes":8,"downvotes":1,"total_votes":9,"vote_breakdown":{"upvotes":8,"downvotes":1,"total":9},"matched_reports":1,"matching_report_ids":["R-00041 (88%)"],"matching_concern_ids":["C-00000"]}
```

## Status names

The API and frontend use exactly these status values: `Pending`, `Ongoing`,
`Resolved`, and `Overdue`. No alternate display status names are part of the
contract.
