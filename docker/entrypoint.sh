#!/bin/sh
# Starts the demo: a fresh SQLite database with the invented demo data on every boot,
# so the public demo resets itself whenever the container restarts.
set -e
cd /var/www/backend

# Public URL: set APP_URL by hand, or let the host provide it
# (Render: RENDER_EXTERNAL_URL, Hugging Face Spaces: SPACE_HOST).
if [ -n "$SPACE_HOST" ]; then
  export APP_URL="${APP_URL:-https://$SPACE_HOST}"
  export SANCTUM_STATEFUL_DOMAINS="${SANCTUM_STATEFUL_DOMAINS:-$SPACE_HOST}"
  # The Space page shows the app in an iframe on huggingface.co: allow the session cookie there.
  export SESSION_SAME_SITE="${SESSION_SAME_SITE:-none}"
fi
export APP_URL="${APP_URL:-${RENDER_EXTERNAL_URL:-http://localhost:${PORT}}}"
# Without SANCTUM_STATEFUL_DOMAINS, Sanctum trusts the request's own host (same-origin SPA).
if [ -n "$RENDER_EXTERNAL_HOSTNAME" ]; then
  export SANCTUM_STATEFUL_DOMAINS="${SANCTUM_STATEFUL_DOMAINS:-$RENDER_EXTERNAL_HOSTNAME}"
fi
export FRONTEND_URL="${FRONTEND_URL:-$APP_URL}"

# Accept a random base64 value (such as Render's generateValue) as the app key.
if [ -z "$APP_KEY" ]; then
  export APP_KEY="base64:$(head -c 32 /dev/urandom | base64)"
elif [ "${APP_KEY#base64:}" = "$APP_KEY" ]; then
  export APP_KEY="base64:$APP_KEY"
fi

if [ "${DB_CONNECTION:-sqlite}" = "sqlite" ]; then
  export DB_CONNECTION=sqlite
  export DB_DATABASE="${DB_DATABASE:-/var/www/backend/database/demo.sqlite}"
  rm -f "$DB_DATABASE" && touch "$DB_DATABASE"
fi

php artisan migrate:fresh --seed --force
php artisan optimize

# Reminders (exam, balance, documents) while the container is awake.
php artisan schedule:work > /dev/null 2>&1 &

# Apache's run, lock and log folders live in /tmp so an unprivileged user can create them.
mkdir -p /tmp/apache2/run /tmp/apache2/lock /tmp/apache2/log

exec apache2-foreground
