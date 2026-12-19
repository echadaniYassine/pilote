# One image for the whole app: the React build is served by Laravel from public/spa.

# 1) Build the React app
FROM node:22-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build -- --outDir /app/spa --emptyOutDir

# 2) Install PHP dependencies (no dev packages)
FROM composer:2 AS vendor
WORKDIR /app
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --ignore-platform-reqs
COPY backend/ ./
RUN composer dump-autoload --optimize --no-dev

# 3) Runtime: PHP + Apache
FROM php:8.3-apache
RUN apt-get update && apt-get install -y --no-install-recommends libzip-dev libpng-dev libicu-dev libsqlite3-dev \
    && docker-php-ext-install pdo_mysql pdo_sqlite zip gd intl bcmath \
    && a2enmod rewrite headers \
    && rm -rf /var/lib/apt/lists/*
COPY docker/apache.conf /etc/apache2/sites-available/000-default.conf
COPY docker/php.ini /usr/local/etc/php/conf.d/pilote.ini
WORKDIR /var/www/backend
COPY --from=vendor /app ./
COPY --from=frontend /app/spa ./public/spa
COPY docker/entrypoint.sh /usr/local/bin/entrypoint
# Runs as an unprivileged user (uid 1000, as Hugging Face Spaces require); Apache listens on $PORT.
RUN chmod +x /usr/local/bin/entrypoint \
    && useradd -m -u 1000 pilote \
    && mkdir -p storage/app/private storage/framework/cache storage/framework/sessions storage/framework/views storage/logs \
    && : > /etc/apache2/ports.conf \
    && sed -i -e 's#/var/run/apache2#/tmp/apache2/run#g' -e 's#/var/lock/apache2#/tmp/apache2/lock#g' -e 's#/var/log/apache2#/tmp/apache2/log#g' /etc/apache2/envvars \
    && chown -R pilote:pilote storage bootstrap/cache database
USER pilote
ENV PORT=7860 \
    APACHE_RUN_USER=pilote \
    APACHE_RUN_GROUP=pilote \
    APP_ENV=production \
    APP_DEBUG=false \
    APP_LOCALE=fr \
    APP_FALLBACK_LOCALE=en \
    APP_TIMEZONE=Africa/Casablanca \
    LOG_CHANNEL=stderr \
    SESSION_DRIVER=database \
    SESSION_SECURE_COOKIE=true \
    CACHE_STORE=database \
    QUEUE_CONNECTION=sync \
    MAIL_MAILER=log \
    MAIL_FROM_ADDRESS=noreply@pilote.demo \
    MAIL_FROM_NAME=Pilote
EXPOSE 7860
ENTRYPOINT ["entrypoint"]
