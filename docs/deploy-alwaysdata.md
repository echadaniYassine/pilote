# Deploying Pilote to alwaysdata (free plan)

One site serves both parts: Laravel answers `/api`, and the React build in `backend/public/spa` is served for every other path.

Check these on the account before relying on them (sources disagree or nobody has tested them):

- The disk limit of the free plan (100 MB or 1 GB). `vendor/` without dev packages is about 40 to 60 MB.
- Whether the account can send email. New accounts can be in "restricted mode" until they are verified. If mail is blocked, set `MAIL_MAILER=log`: reminders still show in the app.

## 1. In the alwaysdata admin panel

1. **Databases → MySQL**: create a database and a user. Note the host (`mysql-<account>.alwaysdata.net`), name, user and password.
2. **Web → Sites → Add a site**: type **PHP**, address `<account>.alwaysdata.net`, root directory `/www/pilote/backend/public`, PHP version 8.3 or later.
3. **Remote access → SSH**: enable SSH for the account user.

## 2. Over SSH

```bash
ssh <account>@ssh-<account>.alwaysdata.net
cd ~/www
git clone https://github.com/echadaniYassine/pilote.git   # a private repo needs a deploy key or token
cd pilote/backend
composer install --no-dev --optimize-autoloader
cp .env.example .env
```

Edit `.env`:

```dotenv
APP_ENV=production
APP_DEBUG=false
APP_URL=https://<account>.alwaysdata.net
DB_CONNECTION=mysql
DB_HOST=mysql-<account>.alwaysdata.net
DB_DATABASE=<account>_pilote
DB_USERNAME=<account>
DB_PASSWORD=...
SESSION_DOMAIN=<account>.alwaysdata.net
SANCTUM_STATEFUL_DOMAINS=<account>.alwaysdata.net
SESSION_SECURE_COOKIE=true
MAIL_MAILER=smtp            # or log if the account cannot send mail
MAIL_HOST=smtp-<account>.alwaysdata.net
MAIL_PORT=587
MAIL_USERNAME=...
MAIL_PASSWORD=...
MAIL_FROM_ADDRESS=noreply@<account>.alwaysdata.net
```

Then:

```bash
php artisan key:generate
php artisan migrate --seed --force      # demo school and invented students
php artisan config:cache && php artisan route:cache && php artisan view:cache

cd ../frontend
npm ci && npm run build                 # writes backend/public/spa
rm -rf node_modules                     # saves disk space
```

If Node is not available or the disk is too small, build the front end on your computer (`npm run build`) and upload `backend/public/spa` with `scp -r`.

## 3. Scheduler

**Advanced → Scheduled tasks**: add a command every minute (or every hour, enough for the demo):

```
php ~/www/pilote/backend/artisan schedule:run
```

## 4. Check the live site

- Sign in with each demo account (`password`), including `anas@demo.pilote` (forced password change).
- Student pays with a small receipt, secretary validates it.
- Lesson request and approval.
- Switch to Arabic.
- Forgot password: check that the email arrives (or that it is written to `storage/logs/laravel.log` with `MAIL_MAILER=log`).
- Download a certificate PDF as `youssef@demo.pilote`.

To update later: `git pull`, `composer install --no-dev -o`, `php artisan migrate --force`, rebuild the front end, `php artisan optimize`.
