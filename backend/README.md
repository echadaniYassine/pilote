# Pilote API (Laravel)

REST API of Pilote, a driving-school management app. **Demo data only**: the school
"Auto-école Atlas (démo)" and every person, CIN and file in the seeders are invented.

- Endpoints and response shapes: [`../docs/api.md`](../docs/api.md)
- Laravel 13, PHP 8.3+, Sanctum (SPA cookie auth, same origin), spatie/laravel-permission, dompdf, Pest 4

## Run it locally

```bash
cp .env.example .env
# for a quick local run you can use SQLite instead of MySQL:
#   DB_CONNECTION=sqlite  (and touch database/database.sqlite)
#   APP_ENV=local APP_DEBUG=true APP_URL=http://localhost:8000 SANCTUM_STATEFUL_DOMAINS=localhost:8000
#   SESSION_SECURE_COOKIE=false MAIL_MAILER=log
composer install
php artisan key:generate
php artisan migrate:fresh --seed
php artisan serve
```

Demo accounts (password `password` for all of them, demo only):

| Role | Email |
|---|---|
| Admin | `admin@demo.pilote` |
| Secretary | `secretary@demo.pilote` |
| Instructor | `instructor@demo.pilote`, `instructor2@demo.pilote` |
| Student (main demo) | `student@demo.pilote` (Salma Bennani) |

Other demo students use `firstname@demo.pilote` (for example `youssef@demo.pilote`, who is eligible for the certificate).

## Tests and code style

```bash
php artisan test        # Pest feature tests, SQLite in memory
vendor/bin/pint         # Laravel Pint
```

## Production notes

- Database: MySQL / MariaDB (`.env.example`). Money is stored as integer centimes.
- Uploads (documents, receipts, certificate images) go to the private `local` disk
  (`storage/app/private`) with random names; they are only served through policy-checked routes.
- Mail: SMTP. If the host cannot send email, set `MAIL_MAILER=log`; reminders stay visible in the app.
- Scheduler: add a cron entry `* * * * * php /path/to/backend/artisan schedule:run` for the
  exam (daily), unpaid balance and missing document (weekly) reminders.
- The React build is served from `public/spa` by a fallback route (see `docs/api.md`).

## Structure

- `app/Actions`: one class per use case (`VerifyPaymentAction`, `ApproveLessonAction`, `GenerateCertificateAction`, ...); controllers only call them
- `app/Http/Requests`: validation (Form Requests), `app/Http/Resources`: every JSON response
- `app/Policies`: authorization, including the fixed "own record" rules; editable permissions use spatie/laravel-permission (`app/Support/Permissions.php` lists them)
- `app/Services`: `AuditLogger`, `SettingsService`, `LessonScheduler` (double-booking check and free slots), `Notifier`
