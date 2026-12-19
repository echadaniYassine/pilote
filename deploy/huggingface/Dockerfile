# Hugging Face Space build: the same image as ../../Dockerfile, but the code is cloned from GitHub.
# A private repository needs a Space secret named GITHUB_TOKEN (read-only token for this repo).
# To deploy a newer commit: Space settings -> Factory rebuild.

# 0) Get the code
FROM alpine/git:latest AS src
RUN --mount=type=secret,id=GITHUB_TOKEN,mode=0444,required=false \
    if [ -s /run/secrets/GITHUB_TOKEN ]; then \
      git clone --depth 1 "https://x-access-token:$(cat /run/secrets/GITHUB_TOKEN)@github.com/echadaniYassine/pilote.git" /src; \
    else \
      git clone --depth 1 https://github.com/echadaniYassine/pilote.git /src; \
    fi \
    && rm -rf /src/.git

# 1) Build the React app
FROM node:22-alpine AS frontend
WORKDIR /app/frontend
COPY --from=src /src/frontend/package.json /src/frontend/package-lock.json ./
RUN npm ci
COPY --from=src /src/frontend/ ./
RUN npm run build -- --outDir /app/spa --emptyOutDir

# 2) Install PHP dependencies (no dev packages)
FROM composer:2 AS vendor
WORKDIR /app
COPY --from=src /src/backend/composer.json /src/backend/composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --ignore-platform-reqs
COPY --from=src /src/backend/ ./
RUN composer dump-autoload --optimize --no-dev

# 3) Runtime: PHP + Apache
FROM php:8.3-apache
RUN apt-get update && apt-get install -y --no-install-recommends libzip-dev libpng-dev libicu-dev libsqlite3-dev \
    && docker-php-ext-install pdo_mysql pdo_sqlite zip gd intl bcmath \
    && a2enmod rewrite headers \
    && rm -rf /var/lib/apt/lists/*
COPY --from=src /src/docker/apache.conf /etc/apache2/sites-available/000-default.conf
COPY --from=src /src/docker/php.ini /usr/local/etc/php/conf.d/pilote.ini
WORKDIR /var/www/backend
COPY --from=vendor /app ./
COPY --from=frontend /app/spa ./public/spa
COPY --from=src /src/docker/entrypoint.sh /usr/local/bin/entrypoint
# Runs as an unprivileged user (uid 1000, as Hugging Face Spaces require); Apache listens on $PORT.
RUN chmod +x /usr/local/bin/entrypoint \
    && useradd -m -u 1000 pilote \
    && mkdir -p storage/app/private storage/framework/cache storage/framework/sessions storage/framework/views storage/logs \
    && : > /etc/apache2/ports.conf \
    && chown -R pilote:pilote storage bootstrap/cache database /var/run/apache2 /var/lock/apache2 /var/log/apache2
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
