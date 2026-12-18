# Pilote API

Base URL: `/api`. JSON only. Authentication: Laravel Sanctum SPA cookies (same origin).
The client first calls `GET /sanctum/csrf-cookie`, then sends `X-XSRF-TOKEN` on every write
(axios-style; with `fetch`, read the `XSRF-TOKEN` cookie and send it as the header) and
`credentials: 'include'`.

The client sends `Accept-Language: en | fr | ar`. Server messages (validation, emails) use that locale.

## Conventions

- **Money** is always an integer number of centimes: `amount_cents`, `price_cents`, `balance_cents`. 1 MAD = 100.
- **Dates**: ISO 8601 strings (`2026-12-22T10:00:00+01:00`); date-only fields as `YYYY-MM-DD`.
- **Lists** are paginated: `{ "data": [...], "links": {...}, "meta": { "current_page", "last_page", "per_page", "total" } }`. Query `?page=` and `?per_page=` (max 100, default 15; 50 for lessons, vehicles and exams).
  Three small lists used for selects are **not** paginated and come back as a bare JSON array: `/licence-types`, `/instructors`, `/lessons/free-slots`.
- **Single resources** are returned as the plain object (no `data` wrapper), e.g. `GET /students/12` → `{ "id": 12, ... }`.
  Endpoints that return several things name them: `{ "user": ... }`, `{ "student": ..., "temporary_password": ... }`.
- **Status codes**: `201` on create, `204` (empty body) on delete, `200` otherwise.
- **Time zone**: the school's time zone (`APP_TIMEZONE`, default `Africa/Casablanca`). Date-times are sent with their offset.
- **Errors** always look like:
  ```json
  { "message": "Human readable message", "errors": { "field": ["Message"] } }
  ```
  `errors` is present on 422 only. Status codes: 401 not signed in, 403 not allowed, 404, 409 conflict (double booking), 422 validation, 429 rate limited.
  Business rule errors (overpayment, "only pending can be verified", not eligible...) are 422 with the message under `errors.<field>`.
  The 409 double-booking body is `{ "message", "conflicts": ["instructor"|"vehicle"|"student"], "details": ["translated sentence per conflict"] }`.
- **Files** (documents, payment receipts): multipart field `file`, max **300 KB**, types JPG, PNG, PDF (checked by MIME on the server). Stored on the private disk with random names. Downloads only through the routes below.

## Roles and permission names (spatie/laravel-permission)

Roles: `admin`, `secretary`, `instructor`, `student`.

| Permission | admin | secretary | instructor | student |
|---|---|---|---|---|
| `users.manage` | ✓ | | | |
| `students.create` | ✓ | ✓ | | |
| `settings.edit` | ✓ | | | |
| `students.view_all` | ✓ | ✓ | | |
| `students.view_own` (policy: instructor = his students, student = himself) | | | ✓ | ✓ |
| `documents.verify` | ✓ | ✓ | | |
| `documents.upload` (student: own only, policy) | ✓ | ✓ | | ✓ |
| `payments.verify` | ✓ | ✓ | | |
| `payments.record` (in person) | ✓ | ✓ | | |
| `payments.upload_receipt` (own) | | | | ✓ |
| `lessons.approve` | ✓ | ✓ | | |
| `lessons.request` | | | | ✓ |
| `schedule.view_all` | ✓ | ✓ | | |
| `schedule.view_own` | | | ✓ | ✓ |
| `vehicles.manage` (vehicles; instructor accounts are created with `POST /users`, which needs `users.manage`) | ✓ | | | |
| `exams.record` | ✓ | ✓ | | |
| `certificates.generate` (student: own, when eligible) | ✓ | ✓ | | ✓ |
| `tickets.answer` | ✓ | ✓ | | |
| `tickets.create` | | | | ✓ |
| `dashboard.view` | ✓ | | | |
| `audit.view` | ✓ | | | |
| `permissions.manage` | ✓ | | | |

Locked for the admin role (cannot be removed): `permissions.manage`, `users.manage`, `settings.edit`, `audit.view`.

## Resources (response shapes)

```jsonc
// UserResource
{ "id": 1, "name": "Salma Bennani", "email": "...", "locale": "fr", "role": "student",
  "permissions": ["documents.upload", "..."], "must_change_password": false, "created_at": "..." }

// StudentResource (a student = user + student_profile)
{ "id": 12, "user_id": 30, "name": "...", "email": "...", "cin": "AB123456", "phone": "0600000000",
  "licence_type": { "id": 2, "code": "B", "name": "Licence B" }, "status": "active",   // active | completed | archived
  "instructor": { "id": 5, "name": "..." } | null,
  "file_complete": true,
  "balance": { "price_cents": 350000, "paid_cents": 200000, "remaining_cents": 150000 },
  "hours": { "theory_done": 14, "theory_required": 20, "practice_done": 9, "practice_required": 20 }, // done = completed lessons, may be decimal (1.5)
  "created_at": "..." }

// DocumentResource
{ "id": 1, "student_id": 12, "type": "medical_certificate", "original_name": "medical.pdf", "size": 214000,
  "mime": "application/pdf", "status": "pending", // pending | valid | rejected
  "rejection_reason": null, "verified_by": { "id": 2, "name": "..." } | null, "verified_at": null,
  "download_url": "/api/documents/1/download", "created_at": "..." }

// PaymentResource
{ "id": 1, "student": { "id": 12, "name": "...", "cin": "..." }, "amount_cents": 100000,
  "method": "transfer", // transfer | cash
  "source": "online",   // online | in_person
  "status": "pending",  // pending | valid | rejected
  "rejection_reason": null, "has_receipt": true, "receipt_url": "/api/payments/1/receipt", // null without receipt
  "printable_url": null, // "/api/payments/1/printable" when status is valid
  "verified_by": { "id": 2, "name": "..." } | null, "verified_at": null, "created_at": "..." }

// LessonResource
{ "id": 1, "type": "practice", // theory | practice
  "status": "requested", // requested | approved | refused | completed | cancelled
  "starts_at": "...", "ends_at": "...", "duration_minutes": 60, "student": {"id","name"}, "instructor": {"id","name"} | null,
  "vehicle": {"id","name","plate"} | null, "note": null, "refusal_reason": null, "created_at": "..." }

// VehicleResource
{ "id": 1, "name": "Dacia Logan A", "plate": "12345-A-6", "licence_type_code": "B", "status": "active" } // active | maintenance | retired

// ExamResource
{ "id": 1, "student_id": 12, "type": "theory", // theory | practical
  "date": "2027-01-11", "result": "pending", // pending | passed | failed
  "attempt": 1 }

// TicketResource
{ "id": 1, "student": {"id","name"}, "subject": "...", "message": "...", "status": "open", // open | answered | closed
  "replies": [ { "id": 1, "author": {"id","name","role"} | null, "message": "...", "created_at": "..." } ], "created_at": "...", "updated_at": "..." }

// InstructorResource (for selects; an instructor is a user with the instructor role, id = user id)
{ "id": 5, "name": "...", "email": "..." }

// NotificationResource (title and body are rendered in the reader's current language)
{ "id": "uuid", "type": "payment_verified", "data": { "title": "...", "body": "...", "link": "/payments" }, "read_at": null, "created_at": "..." }
// type: exam_reminder | balance_reminder | lesson_approved | lesson_refused | payment_verified | payment_rejected
//       | document_rejected | documents_missing | ticket_answered
// link: /lessons | /payments | /documents | /exams | /support

// AuditLogResource
{ "id": 1, "user": {"id","name"} | null, "action": "payment.verified", "subject_type": "payment", "subject_id": 1,
  "old_values": {...}, "new_values": {...}, "created_at": "..." }
// action: payment.verified | payment.rejected | payment.recorded (in person) | user.role_changed | user.deleted
//         | role.permissions_changed | certificate.generated
// subject_type: payment | student | user | role
```

## Endpoints

### Auth
| Method | Path | Who | Notes |
|---|---|---|---|
| POST | `/login` | guest | `{email, password, remember}`. Rate limited 5/min per email+IP (429). Returns `{ user: UserResource }`. Wrong credentials: 422 on `email` |
| POST | `/logout` | auth | `{ message }` |
| GET | `/me` | auth | `{ user: UserResource }` |
| PUT | `/me/password` | auth | `{current_password, password, password_confirmation}` (min 8, different from current). Clears `must_change_password`. Returns `{ message, user }` |
| PUT | `/me/locale` | auth | `{locale}` (`en`, `fr`, `ar`). Returns `{ user }` |
| POST | `/forgot-password` | guest | `{email}`. Always 200 `{ message }` (no account enumeration). Rate limited (5/min per IP, 3/min per email). The email links to `/reset-password?token=...&email=...` on the SPA |
| POST | `/reset-password` | guest | `{token, email, password, password_confirmation}` → `{ message }`. Invalid or expired token: 422 on `email`. Same rate limit |

`must_change_password` is returned on the user; the SPA sends the user to the change-password screen. The API does not block other calls.

### Users and staff
| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/users?role=&q=` | `users.manage` | paginated UserResource; `q` matches name and email |
| POST | `/users` | `users.manage` | staff accounts `{name, email, role: admin|secretary|instructor, locale?}` → 201 `{ user, temporary_password }` (must change it at first login). Students are created with `POST /students` |
| PATCH | `/users/{id}` | `users.manage` | `{name?, email?, role?, locale?}` → UserResource. Role change is audited. 422 on `role` when an admin removes his own admin role or when the target is a student |
| DELETE | `/users/{id}` | `users.manage` | 204. Deleting yourself: 422 `{ message }` |
| GET | `/instructors` | staff (admin, secretary, instructor) | bare array of InstructorResource |

### Students and documents
| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/students?q=&status=&licence=` | `students.view_all`; `students.view_own` sees only his own (instructor: students assigned to him; student: himself) | paginated; `q` matches name, CIN, email; `licence` = code (`A`, `B`) or id |
| POST | `/students` | `students.create` | `{name, email, cin, phone?, licence_type_id, instructor_id?, locale?}`; creates the user with role student and `must_change_password=true` → 201 `{ student, temporary_password }`. CIN: 1–2 letters + digits, stored uppercase, unique |
| GET | `/students/{id}` | policy | student may only see himself, instructor only his students |
| PATCH | `/students/{id}` | `students.create` | `{name?, email?, cin?, phone?, licence_type_id?, instructor_id?, status?}` → StudentResource |
| GET | `/students/{id}/documents` | policy (same as the student file) | `{ data: [DocumentResource], required: [{type, label, status}] }`, required status = `valid` \| `pending` \| `rejected` \| `missing` |
| POST | `/students/{id}/documents` | `documents.upload` + policy (student: own file only) | multipart `{type, file}`; `type` must be one of the required document types → 201 DocumentResource (status pending) |
| GET | `/documents/{id}/download` | policy (who can see the student file) | streams the private file |
| POST | `/documents/{id}/verify` | `documents.verify` | `{status: valid|rejected, reason?}` (reason required when rejected); only pending documents (422 otherwise). Rejection notifies the student |
| GET | `/me/student` | student | the signed-in student's StudentResource; 404 `{message}` for accounts without a student file |

A file is complete (`file_complete`) when every required document type has an upload verified as `valid`.

### Settings and licences
| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/settings` | auth | `{ school: {name, city, address, phone}, required_documents: [{type, label}], certificate: {school_name, wording, stamp_text, has_logo, has_signature}, channels: {email, sms, whatsapp}, planning: {opening_hours: [["08:00","12:00"],["14:00","18:00"]], days: [1,2,3,4,5,6], lesson_minutes: 60} }` |
| PUT | `/settings` | `settings.edit` | same shape, every section and key optional (partial). `required_documents` replaces the list: `[{type: "snake_case", label?}]` (no label = translated default label for `id_card`, `medical_certificate`, `photos`, `proof_of_address`). `sms` and `whatsapp` stay `false` (need a paid provider). `days`: ISO weekdays 1 (Mon) – 7 (Sun). Returns the full settings |
| POST | `/settings/certificate/logo`, `/settings/certificate/signature` | `settings.edit` | multipart `{file}`: PNG or JPG, max 300 KB, private disk. Returns the full settings |
| GET | `/licence-types` | auth | bare array `[ {id, code, name, theory_hours, practice_hours, price_cents} ]` |
| PUT | `/licence-types/{id}` | `settings.edit` | `{name?, theory_hours?, practice_hours?, price_cents?}` → the licence type |

Hours and prices are demo settings, not official values.

### Payments
| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/payments?status=&student_id=` | `payments.verify` or `payments.record` see all; a student sees his own; others 403 | paginated; oldest first when `status=pending` (verification queue), newest first otherwise |
| POST | `/payments` | `payments.upload_receipt` (student, own file) | multipart `{amount_cents, method, file}` → 201, status pending. Blocked if amount > remaining balance (422 on `amount_cents`: "Remaining balance: X MAD") |
| POST | `/payments/in-person` | `payments.record` | `{student_id, amount_cents, method}` → 201, saved valid, verified by the current user. Same balance rule |
| POST | `/payments/{id}/verify` | `payments.verify` | `{status: valid|rejected, reason?}` (reason required when rejected); only pending payments (422 on `status`); balance rule re-checked on valid (422 on `amount_cents`); transaction + row lock; audit log; notifies the student |
| GET | `/payments/{id}/receipt` | staff with `payments.verify`/`payments.record`, or the paying student | streams the uploaded receipt; 404 when there is none |
| GET | `/payments/{id}/printable` | same | French PDF receipt; valid payments only (422 otherwise) |

Balance = licence price − sum(valid payments). Pending and rejected do not count. `method`: `transfer` | `cash`.

### Vehicles, lessons, planner
| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/vehicles?status=&licence=` | staff (admin, secretary, instructor) | paginated VehicleResource |
| POST | `/vehicles` | `vehicles.manage` | `{name, plate, licence_type_code, status?}` → 201 |
| PATCH | `/vehicles/{id}` | `vehicles.manage` | `{name?, plate?, licence_type_code?, status?}` |
| DELETE | `/vehicles/{id}` | `vehicles.manage` | 204; 422 when it has upcoming approved lessons (set it to `maintenance` or `retired` instead) |
| GET | `/lessons?from=&to=&status=&student_id=&instructor_id=` | `schedule.view_all` all; `schedule.view_own`: instructor his lessons, student his own | paginated (default 50), ordered by `starts_at`; `from`/`to` are dates (inclusive) |
| GET | `/lessons/free-slots?date=YYYY-MM-DD` | `lessons.request` (student) | bare array `[ {starts_at, ends_at, available} ]`: slots of `planning.lesson_minutes` inside the opening hours (default 08:00–12:00, 14:00–18:00, Mon–Sat). `available` = in the future, the student has nothing then, and at least one instructor and one in-service vehicle of his licence type are free. Closed day → `[]` |
| POST | `/lessons/requests` | `lessons.request` | `{starts_at, note?}` → 201, practice, one slot long, status requested. 422 on `starts_at` when in the past, not a slot start, or not available |
| POST | `/lessons` | `lessons.approve` | staff creates directly: `{student_id, type, starts_at, ends_at, instructor_id?, vehicle_id?, note?}` (instructor and vehicle required for practice) → 201 approved. Same double-booking check (409) |
| POST | `/lessons/{id}/approve` | `lessons.approve` | `{instructor_id, vehicle_id}` (both required for practice; vehicle must be active and of the student's licence type). Only requested lessons (422). 409 `{message, conflicts, details}` on double booking. Transaction + row locks. Notifies the student. The instructor becomes the student's instructor if he had none |
| POST | `/lessons/{id}/refuse` | `lessons.approve` | `{reason}`; only requested lessons. Notifies the student |
| POST | `/lessons/{id}/complete` | `lessons.approve` | only approved lessons; counts toward hours |
| POST | `/lessons/{id}/cancel` | `lessons.approve`, or the student for his own lesson while it is still requested | only requested or approved lessons (422 otherwise) |

Double booking: two `approved`/`completed` lessons may never overlap for the same instructor, vehicle or student (back-to-back is fine).

### Exams and dashboard
| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/students/{id}/exams` | policy (who can see the student file) | paginated ExamResource, newest first |
| POST | `/exams` | `exams.record` | `{student_id, type, date, result?}` (result defaults to pending); attempt computed per type → 201 |
| PATCH | `/exams/{id}` | `exams.record` | `{date?, result?}` |
| GET | `/dashboard` | `dashboard.view` | `{ students_count, active_students, verified_revenue_cents, lessons_this_week, pass_rate: {theory, practical, overall} (0–100, one decimal, or null), pending: {payments, documents, lessons, tickets} }`. `lessons_this_week` = approved + completed lessons Mon–Sun; `pending.tickets` = open tickets |

### Notifications
| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/notifications` | auth | paginated, newest first, plus `meta.unread_count` |
| POST | `/notifications/{id}/read` | auth (own only, 404 otherwise) | → NotificationResource |
| POST | `/notifications/read-all` | auth | → `{ unread_count: 0 }` |

Every notification is stored in-app and also emailed when `channels.email` is on. Reminders run from the scheduler (`php artisan schedule:run` every minute): exam reminder daily at 08:00 for exams in 3 days, unpaid balance weekly (Monday 09:00), missing or rejected documents weekly (Monday 09:30).

### Certificate
| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/students/{id}/certificate` | `certificates.generate` + policy (student: own) | `{ eligible: bool, missing: ["theory_hours"|"practice_hours"|"file_incomplete"], data: {student_name, cin, licence_code, licence_name, training_start, training_end, theory_hours, practice_hours, school_name, school_city, wording, stamp_text, issued_at} }` |
| GET | `/students/{id}/certificate/pdf` | same, eligible only (422 on `certificate` otherwise) | French PDF "Attestation de fin de formation", "Document de démonstration, non officiel". Audit log |

### Support
| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/tickets?status=` | `tickets.answer` all; student own | paginated, most recently updated first |
| POST | `/tickets` | `tickets.create` (student) | `{subject, message}` → 201, status open |
| GET | `/tickets/{id}` | `tickets.answer` or the owner | |
| POST | `/tickets/{id}/replies` | `tickets.answer` | `{message}` → status answered; notifies the student. 422 when the ticket is closed |
| POST | `/tickets/{id}/close` | owner or `tickets.answer` | → status closed |

### Permissions and audit
| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/permissions` | `permissions.manage` | `{ roles: ["admin",...], permissions: [{name, group}], matrix: {role: [permission]}, locked: {admin: [...]} }` |
| PUT | `/roles/{role}/permissions` | `permissions.manage` | `{permissions: [...]}` replaces the role's permissions; returns the same shape as GET. Locked admin permissions cannot be removed (422 on `permissions`); unknown role 404; audit log with old/new, added, removed |
| GET | `/audit-logs?action=&user_id=` | `audit.view` | paginated, newest first |

## Serving the SPA

The React build goes to `backend/public/spa/` (Vite `base: '/spa/'`, so assets load from `/spa/assets/...`).
Every path that is not `/api/*`, `/sanctum/*` or `/up` returns `public/spa/index.html` (404 when the build is missing),
so client routes such as `/reset-password` work on refresh.
