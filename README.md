# Pilote

Pilote is a driving-school management app: student files and documents, online and in-person payments with receipt verification, lesson requests and a planner with a double-booking check, exams, reminders, a French completion certificate, support tickets, and editable role permissions. It works in English, French and Arabic (right to left), in light and dark mode.

It is a portfolio project: a Laravel REST API in `backend/` and a React app (Vite, JavaScript) in `frontend/`, served from one site.

> **Demo data only.** The school "Auto-école Atlas (démo)", its students, CINs, payments and files are all invented. Do not upload real identity documents or personal data to the demo. Hours, prices and rules are editable settings, not official figures. The certificate is marked "Document de démonstration, non officiel".

- **Live demo:** not deployed yet
- **Design (Figma):** https://www.figma.com/design/rsPk0wOnJQhgZtz18f0KV1
- **API reference:** [docs/api.md](docs/api.md)

## Screenshots

| | |
|---|---|
| ![Sign in](docs/screenshots/login.png) | ![Secretary payment queue](docs/screenshots/secretary-payment-queue.png) |
| Sign in | Secretary: payment verification queue |
| ![Planner](docs/screenshots/planner.png) | ![Permissions](docs/screenshots/permissions.png) |
| Planner with lesson requests | Admin: roles and permissions |
| ![Certificate](docs/screenshots/certificate.png) | ![Support ticket](docs/screenshots/support-ticket.png) |
| Student: certificate preview | Secretary: support ticket |
| ![Dark mode](docs/screenshots/dark-mode.png) | |
| Admin dashboard in dark mode | |

Student screens on a phone:

<p>
  <img src="docs/screenshots/student-dashboard.png" alt="Student dashboard in English" width="260">
  <img src="docs/screenshots/student-dashboard-ar.png" alt="Student dashboard in Arabic, right to left" width="260">
  <img src="docs/screenshots/student-payment.png" alt="Student online payment with receipt upload" width="260">
</p>

## Stack

| Part | Choice |
|---|---|
| Front end | React 19, Vite, JavaScript (JSX), Tailwind CSS 4 with design tokens in `@theme`, react-router, i18next |
| Back end | Laravel 13 REST API, PHP 8.3+ |
| Auth | Laravel Sanctum, cookie-based SPA login on the same origin |
| Permissions | spatie/laravel-permission (editable) plus Laravel Policies for "own record" rules |
| Database | MySQL / MariaDB in production, SQLite for local runs and tests |
| PDF | barryvdh/laravel-dompdf (certificate and payment receipts, French) |
| Tests | Pest (API), Vitest and React Testing Library (UI), Playwright (end to end) |
| CI | GitHub Actions on every push: Pint, Pest, lint, Vitest, build, Playwright |

## Roles and permissions

Four roles: admin, secretary, instructor, student. The admin edits the permissions on the permissions screen; this is the default setup. "Own" rules are enforced by policies and cannot be edited. The admin cannot remove his own critical permissions.

| Action | Admin | Secretary | Instructor | Student |
|---|---|---|---|---|
| Manage users and roles | Yes | Create student accounts only | No | No |
| Edit settings (hours, prices, licence types, certificate template) | Yes | No | No | No |
| See student files | All | All | His own students | His own |
| Verify documents | Yes | Yes | No | No |
| Upload documents | Yes | Yes | No | His own |
| Verify payments | Yes | Yes | No | No |
| Record an in-person payment | Yes | Yes | No | No |
| Upload a payment receipt | No | No | No | His own |
| Approve or refuse lesson requests | Yes | Yes | No | No |
| Request a lesson slot | No | No | No | Yes |
| See schedule | All | All | His own | His own |
| Manage vehicles and instructors | Yes | No | No | No |
| Record exam results | Yes | Yes | No | No |
| Generate the certificate | Yes | Yes | No | His own, when eligible |
| Answer support tickets | Yes | Yes | No | No |
| See dashboard and pass rate | Yes | No | No | No |
| See audit log | Yes | No | No | No |

Payment verification, permission and role changes, and certificate generation are written to an audit log with the user, time, and old and new values.

## Main rules

- Every upload (documents, receipts) is at most 300 KB, JPG, PNG or PDF, checked on the server, stored on a private disk with a random name and downloaded only through a policy-checked route.
- Balance = licence price minus valid payments only. A payment larger than the remaining balance is refused with the remaining amount. Money is stored as integer centimes.
- Lesson approval runs in a transaction with row locks and refuses double booking of an instructor, a vehicle or a student.
- The certificate is available only when the required theory and practice hours are done and the file is complete.
- Reminders (exam date, unpaid balance, lesson and payment decisions, missing documents) go to in-app notifications and email. SMS and WhatsApp are shown as disabled options only.

## Run it locally

Requirements: PHP 8.3+, Composer, Node 22.

```bash
# API
cd backend
cp .env.example .env
# quick local run with SQLite: set DB_CONNECTION=sqlite, APP_URL=http://localhost:8000,
# SANCTUM_STATEFUL_DOMAINS=localhost:8000,localhost:5173, SESSION_SECURE_COOKIE=false, MAIL_MAILER=log
touch database/database.sqlite
composer install
php artisan key:generate
php artisan migrate:fresh --seed
php artisan serve                 # http://localhost:8000

# React, in another terminal (dev server with a proxy to the API)
cd frontend
npm ci
npm run dev                       # http://localhost:5173
# or build it into backend/public/spa and open http://localhost:8000
npm run build
```

Demo accounts, password `password` (demo only): `admin@demo.pilote`, `secretary@demo.pilote`, `instructor@demo.pilote`, `student@demo.pilote` (Salma Bennani), `youssef@demo.pilote` (eligible for the certificate), `anas@demo.pilote` (must change the password at first login).

More details on the API side: [backend/README.md](backend/README.md).

## Tests

```bash
cd backend && php artisan test                  # 277 Pest feature tests
cd frontend && npm test && npm run lint         # 103 Vitest tests
```

### End-to-end tests

Playwright tests in `e2e/` sign in with each role, pay online with a receipt, approve a lesson request (and hit the double-booking check) and switch to Arabic. They start Laravel on port 8001 with a fresh seeded SQLite database, so build the React app first:

```bash
cd frontend && npm ci && npm run build
cd ../e2e && npm ci && npx playwright install chromium
npx playwright test
# If the Playwright browser download is blocked, use a local Chrome instead:
E2E_CHROME=/usr/bin/google-chrome npx playwright test
```

## Not done yet

- Deployment to alwaysdata (live demo link, mail check on the host). Steps: [docs/deploy-alwaysdata.md](docs/deploy-alwaysdata.md).
- Lighthouse scores have not been measured yet.
- Not yet run against a real MySQL / MariaDB database (tests use SQLite).
- The Arabic translations need review by a native speaker.

## Context

Similar tools already exist (for example WimDrive in Morocco, and Klaxo, Colibri or EasyWeek in France). In Morocco the licence process goes through NARSA and its rules are being reformed, which is why hours, prices and required documents are settings in this app.
