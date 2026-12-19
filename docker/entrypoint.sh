#!/bin/sh
# Starts the demo: a fresh SQLite database with the invented demo data on every boot,
# so the public demo resets itself whenever the container restarts.
set -e
cd /var/www/backend

# Apache's ports.conf would also listen on 80; keep only $PORT.
: > /etc/apache2/ports.conf

# Render gives the public URL and host name; use them unless set by hand.
export APP_URL="${APP_URL:-${RENDER_EXTERNAL_URL:-http://localhost:${PORT}}}"
export SANCTUM_STATEFUL_DOMAINS="${SANCTUM_STATEFUL_DOMAINS:-${RENDER_EXTERNAL_HOSTNAME:-localhost:${PORT}}}"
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
chown -R www-data:www-data storage bootstrap/cache database
php artisan optimize

# Reminders (exam, balance, documents) while the container is awake.
su -s /bin/sh www-data -c "php artisan schedule:work" > /dev/null 2>&1 &

exec apache2-foreground
