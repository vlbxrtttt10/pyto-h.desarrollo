# syntax=docker/dockerfile:1
#
# Imagen del backend de Aleri (Laravel 12 + Reverb).
# Una sola imagen sirve para todos los roles: API (Nginx + PHP-FPM), Reverb,
# migraciones y el poll de Telegram. El rol se elige con el comando o con
# variables de entorno (ver docker/entrypoint.sh y docker/supervisord.conf).

# ---------- Etapa 1: dependencias de Composer ----------
FROM composer:2 AS vendor

WORKDIR /app

# Primero solo los manifiestos: si no cambian, Docker reutiliza esta capa en cache
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-interaction --no-progress --no-scripts \
        --no-autoloader --prefer-dist --ignore-platform-reqs

COPY . .
RUN composer dump-autoload --no-dev --optimize --no-scripts


# ---------- Etapa 2: imagen de ejecucion ----------
FROM php:8.2-fpm-alpine AS runtime

# Extensiones de PHP que pide el proyecto (MySQL, Excel, Reverb) + Nginx y Supervisor
COPY --from=mlocati/php-extension-installer:2 /usr/bin/install-php-extensions /usr/local/bin/
RUN install-php-extensions pdo_mysql zip gd intl bcmath pcntl opcache \
    && apk add --no-cache nginx supervisor

WORKDIR /var/www/html

COPY --from=vendor --chown=www-data:www-data /app /var/www/html
COPY docker/nginx.conf /etc/aleri/nginx.conf.template
COPY docker/supervisord.conf /etc/aleri/supervisord.conf
COPY docker/php.ini /usr/local/etc/php/conf.d/zz-aleri.ini
COPY docker/php-fpm.conf /usr/local/etc/php-fpm.d/zz-aleri.conf
COPY docker/wait-for-db.php /etc/aleri/wait-for-db.php
COPY docker/entrypoint.sh /usr/local/bin/aleri-entrypoint

RUN chmod +x /usr/local/bin/aleri-entrypoint \
    && rm -f .env \
    && mkdir -p storage/app/public storage/framework/cache/data storage/framework/sessions \
        storage/framework/views storage/logs bootstrap/cache \
    && php artisan package:discover --ansi \
    && chown -R www-data:www-data storage bootstrap/cache

# Valores por defecto pensados para el contenedor; se sobrescriben en docker-compose.yml o en Render
ENV APP_ENV=production \
    APP_DEBUG=false \
    LOG_CHANNEL=stderr \
    DB_CONNECTION=mysql \
    BROADCAST_CONNECTION=reverb \
    QUEUE_CONNECTION=sync \
    PORT=8080 \
    RUN_MIGRATIONS=false \
    SEED_DEMO=true \
    RUN_REVERB=true \
    RUN_TELEGRAM_POLL=false \
    REVERB_SERVER_HOST=127.0.0.1 \
    REVERB_SERVER_PORT=8081 \
    REVERB_HOST=127.0.0.1 \
    REVERB_PORT=8081 \
    REVERB_SCHEME=http

# Usuario sin privilegios: ni Nginx ni PHP corren como root
USER www-data

EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=5s --start-period=60s --retries=5 \
    CMD wget -qO- "http://127.0.0.1:${PORT}/up" > /dev/null || exit 1

ENTRYPOINT ["aleri-entrypoint"]
CMD ["supervisord", "-c", "/etc/aleri/supervisord.conf"]
