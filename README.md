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
student-only. Admin notifications are not supported; admins use the admin
concern and dashboard routes. Every notification contains `id`,
`concern_id`, `message`, `type`, `is_read`, and `created_at`.
The list shape is `{"notifications":[],"unreadCount":1,"pagination":{"page":1,"limit":20,"total":1,"totalPages":1}}`.
`PATCH /api/notifications/mark-read` accepts `{"all":true}` or
`{"ids":[11,12]}` and returns `{"updated":1,"unreadCount":0}`.

## Admin concerns

These routes require an admin token: `GET /api/admin/concerns`,
`GET /api/admin/concerns/:id`, `POST /api/admin/concerns`, and
`POST /api/admin/concerns/:id/response`. The detail response is
`{"concern":{...},"attachments":[],"allowedStatuses":[],"responses":[]}`.
Attachment objects are `{id, original_name, mime_type, size_bytes}`.

The response request is `{"response":"A replacement was ordered.","status":"Ongoing"}`;
status is optional, and admin responses do not accept attachments. Response
history objects are
`{id,response_text,previous_status,new_status,created_at}`. Allowed
transitions are `Pending → Ongoing`, `Ongoing → Resolved`, and
`Overdue → Ongoing|Resolved`; Resolved is terminal. Omitting status records
the response without changing status. Success is `201` with
`{"concern":{"id":42,"status":"Ongoing","updated_at":"..."},"response":{...}}`.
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
matching_concern_ids,` and `matching_report_ids`. Reports are concern
records. Matching rows are stored in `concern_matches`.

```json
{"id":42,"category":"Facilities","title":"Broken projector","description":"The projector in room 204 has not worked this week.","submission_description":"The projector in room 204 has not worked this week.","status":"Pending","created_at":"2026-11-30T00:00:00.000Z","upvotes":8,"downvotes":1,"total_votes":9,"vote_breakdown":{"upvotes":8,"downvotes":1,"total":9},"matched_reports":1,"matching_concern_ids":[51],"matching_report_ids":[51]}
```

## Status names

The API and frontend use exactly these status values: `Pending`, `Ongoing`,
`Resolved`, and `Overdue`. No alternate display status names are part of the
contract.
#