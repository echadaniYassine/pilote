# Pilote API

Base URL: `/api`. JSON only. Authentication: Laravel Sanctum SPA cookies (same origin).
The client first calls `GET /sanctum/csrf-cookie`, then sends `X-XSRF-TOKEN` on every write
(axios-style; with `fetch`, read the `XSRF-TOKEN` cookie and send it as the header) and
`credentials: 'include'`.

The client sends `Accept-Language: en | fr | ar`. Server messages (validation, emails) use that locale.

## Conventions

- **Money** is always an integer number of centimes: `amount_cents`, `price_cents`, `balance_cents`. 1 MAD = 100.
- **Dates**: ISO 8601 strings (`2026-12-22T10:00:00+01:00`); date-only fields as `YYYY-MM-DD`.
- **Lists** are paginated: `{ "data": [...], "links": {...}, "meta": { "current_page", "last_page", "per_page", "total" } }`. Query `?page=` and `?per_page=` (max 100).
- **Errors** always look like:
  ```json
  { "message": "Human readable message", "errors": { "field": ["Message"] } }
  ```
  `errors` is present on 422 only. Status codes: 401 not signed in, 403 not allowed, 404, 409 conflict (double booking), 422 validation, 429 rate limited.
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
| `vehicles.manage` (vehicles and instructors) | ✓ | | | |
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
  "permissions": ["documents.upload", "..."], "must_change_password": false }

// StudentResource (a student = user + student_profile)
{ "id": 12, "user_id": 30, "name": "...", "email": "...", "cin": "AB123456", "phone": "0600000000",
  "licence_type": { "id": 2, "code": "B", "name": "Licence B" }, "status": "active",   // active | completed | archived
  "instructor": { "id": 5, "name": "..." } | null,
  "file_complete": true,
  "balance": { "price_cents": 350000, "paid_cents": 200000, "remaining_cents": 150000 },
  "hours": { "theory_done": 14, "theory_required": 20, "practice_done": 9, "practice_required": 20 },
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
  "rejection_reason": null, "has_receipt": true, "receipt_url": "/api/payments/1/receipt",
  "verified_by": { "id": 2, "name": "..." } | null, "verified_at": null, "created_at": "..." }

// LessonResource
{ "id": 1, "type": "practice", // theory | practice
  "status": "requested", // requested | approved | refused | completed | cancelled
  "starts_at": "...", "ends_at": "...", "student": {"id","name"}, "instructor": {"id","name"} | null,
  "vehicle": {"id","name","plate"} | null, "note": null, "refusal_reason": null }

// VehicleResource
{ "id": 1, "name": "Dacia Logan A", "plate": "12345-A-6", "licence_type_code": "B", "status": "active" } // active | maintenance | retired

// ExamResource
{ "id": 1, "student_id": 12, "type": "theory", // theory | practical
  "date": "2027-01-11", "result": "pending", // pending | passed | failed
  "attempt": 1 }

// TicketResource
{ "id": 1, "student": {"id","name"}, "subject": "...", "message": "...", "status": "open", // open | answered | closed
  "replies": [ { "id": 1, "author": {"id","name","role"}, "message": "...", "created_at": "..." } ], "created_at": "..." }

// NotificationResource
{ "id": "uuid", "type": "payment_verified", "data": { "title": "...", "body": "...", "link": "/payments" }, "read_at": null, "created_at": "..." }

// AuditLogResource
{ "id": 1, "user": {"id","name"}, "action": "payment.verified", "subject_type": "payment", "subject_id": 1,
  "old_values": {...}, "new_values": {...}, "created_at": "..." }
```

## Endpoints

### Auth
| Method | Path | Who | Notes |
|---|---|---|---|
| POST | `/login` | guest | `{email, password, remember}`. Rate limited 5/min per email+IP. Returns `{ user: UserResource }` |
| POST | `/logout` | auth | |
| GET | `/me` | auth | `{ user: UserResource }` |
| PUT | `/me/password` | auth | `{current_password, password, password_confirmation}`. Clears `must_change_password` |
| PUT | `/me/locale` | auth | `{locale}` |
| POST | `/forgot-password` | guest | `{email}`. Always 200 (no account enumeration). Rate limited |
| POST | `/reset-password` | guest | `{token, email, password, password_confirmation}` |

### Users and staff
| GET | `/users?role=&q=` | `users.manage` | |
| POST | `/users` | `users.manage` | staff accounts `{name,email,role}`; returns `{ user, temporary_password }` |
| PATCH | `/users/{id}` | `users.manage` | |
| DELETE | `/users/{id}` | `users.manage` | cannot delete self |
| GET | `/instructors` | auth staff | list for selects |

### Students and documents
| GET | `/students?q=&status=&licence=` | `students.view_all` or instructor (own) | q matches name, CIN, email |
| POST | `/students` | `students.create` | `{name,email,cin,phone,licence_type_id,instructor_id?}`; creates the user with role student and `must_change_password=true`; returns `{ student, temporary_password }` |
| GET | `/students/{id}` | policy | student may only see himself |
| PATCH | `/students/{id}` | `students.create` | |
| GET | `/students/{id}/documents` | policy | plus `required` list: `{ data: [DocumentResource], required: [{type,label,status}] }` |
| POST | `/students/{id}/documents` | `documents.upload` + policy | multipart `{type, file}` |
| GET | `/documents/{id}/download` | policy | streams the private file |
| POST | `/documents/{id}/verify` | `documents.verify` | `{status: valid|rejected, reason?}` (reason required when rejected) |
| GET | `/me/student` | student | the signed-in student's StudentResource |

### Settings and licences
| GET | `/settings` | auth | `{ school: {name, city, address, phone}, required_documents: [{type,label}], certificate: {school_name, wording, stamp_text, has_logo, has_signature}, channels: {email: true, sms: false, whatsapp: false} }` |
| PUT | `/settings` | `settings.edit` | same shape (partial) |
| POST | `/settings/certificate/logo`, `/settings/certificate/signature` | `settings.edit` | image upload |
| GET | `/licence-types` | auth | `[ {id, code, name, theory_hours, practice_hours, price_cents} ]` |
| PUT | `/licence-types/{id}` | `settings.edit` | |

### Payments
| GET | `/payments?status=&student_id=` | `payments.verify` sees all; student sees own | oldest first when `status=pending` |
| POST | `/payments` | `payments.upload_receipt` | student online payment, multipart `{amount_cents, method, file}` → status pending. Blocked if amount > remaining balance (422 on `amount_cents`: "Remaining balance: X MAD") |
| POST | `/payments/in-person` | `payments.record` | `{student_id, amount_cents, method}` → saved valid, verified by current user. Same balance rule |
| POST | `/payments/{id}/verify` | `payments.verify` | `{status: valid|rejected, reason?}`; only pending payments; balance rule re-checked on valid; transaction + row lock; audit log |
| GET | `/payments/{id}/receipt` | policy | streams the uploaded receipt |
| GET | `/payments/{id}/printable` | policy | PDF receipt, valid payments only |

Balance = licence price − sum(valid payments). Pending and rejected do not count.

### Vehicles, lessons, planner
| GET/POST | `/vehicles` | GET staff, POST `vehicles.manage` | |
| PATCH/DELETE | `/vehicles/{id}` | `vehicles.manage` | |
| GET | `/lessons?from=&to=&status=&student_id=` | `schedule.view_all` all; instructor/student own | |
| GET | `/lessons/free-slots?date=YYYY-MM-DD` | student | `[ {starts_at, ends_at, available: bool} ]` 1-hour slots inside opening hours (setting, default 08:00–12:00, 14:00–18:00, Mon–Sat) |
| POST | `/lessons/requests` | `lessons.request` | `{starts_at, note?}` practice, 1 hour, status requested |
| POST | `/lessons` | `lessons.approve` | staff creates directly: `{student_id, type, starts_at, ends_at, instructor_id?, vehicle_id?}` approved |
| POST | `/lessons/{id}/approve` | `lessons.approve` | `{instructor_id, vehicle_id}` (vehicle required for practice). 409 with `{message, conflicts: ["instructor"|"vehicle"|"student"]}` on double booking. Transaction + lock |
| POST | `/lessons/{id}/refuse` | `lessons.approve` | `{reason}` |
| POST | `/lessons/{id}/complete` | `lessons.approve` | counts toward hours |
| POST | `/lessons/{id}/cancel` | `lessons.approve` or own requested lesson | |

### Exams and dashboard
| GET | `/students/{id}/exams` | policy | |
| POST | `/exams` | `exams.record` | `{student_id, type, date, result}`; attempt computed per type |
| PATCH | `/exams/{id}` | `exams.record` | |
| GET | `/dashboard` | `dashboard.view` | `{ students_count, active_students, verified_revenue_cents, lessons_this_week, pass_rate: {theory, practical, overall} (0–100 or null), pending: {payments, documents, lessons, tickets} }` |

### Notifications
| GET | `/notifications` | auth | paginated, newest first, plus `meta.unread_count` |
| POST | `/notifications/{id}/read` · `/notifications/read-all` | auth | |

### Certificate
| GET | `/students/{id}/certificate` | `certificates.generate` + policy | `{ eligible: bool, missing: ["theory_hours"|"practice_hours"|"file_incomplete"], data: {...fields} }` |
| GET | `/students/{id}/certificate/pdf` | same, eligible only | French PDF "Attestation de fin de formation", "Document de démonstration, non officiel". Audit log |

### Support
| GET | `/tickets?status=` | `tickets.answer` all; student own | |
| POST | `/tickets` | `tickets.create` | `{subject, message}` |
| GET | `/tickets/{id}` | policy | |
| POST | `/tickets/{id}/replies` | `tickets.answer` | `{message}` → status answered |
| POST | `/tickets/{id}/close` | owner or `tickets.answer` | |

### Permissions and audit
| GET | `/permissions` | `permissions.manage` | `{ roles: ["admin",...], permissions: [{name, group}], matrix: {role: [permission]}, locked: {admin: [...]} }` |
| PUT | `/roles/{role}/permissions` | `permissions.manage` | `{permissions: [...]}`; locked admin permissions cannot be removed (422); audit log with old/new |
| GET | `/audit-logs?action=&user_id=` | `audit.view` | |
