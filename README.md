# Pilote

Driving-school management app. Laravel REST API in `backend/`, React (Vite, JavaScript) in `frontend/`.

**Demo data only.** The school, students and all data are invented.

Design (Figma): https://www.figma.com/design/rsPk0wOnJQhgZtz18f0KV1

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

## End-to-end tests

Playwright tests in `e2e/` sign in with each role, pay online with a receipt, approve a lesson request (and hit the double-booking check) and switch to Arabic. They start Laravel on port 8001 with a fresh seeded SQLite database, so build the React app first:

```bash
cd frontend && npm ci && npm run build
cd ../e2e && npm ci && npx playwright install chromium
npx playwright test
# If the Playwright browser download is blocked, use a local Chrome instead:
E2E_CHROME=/usr/bin/google-chrome npx playwright test
```
