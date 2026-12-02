#!/bin/sh
# Punto de entrada del contenedor del backend.
# Prepara la configuracion a partir de las variables de entorno y luego
# ejecuta el comando recibido (por defecto, Supervisor con Nginx + PHP-FPM + Reverb).
set -e

cd /var/www/html

# Certificado de la base de datos en la nube (Aiven exige SSL).
# Se recibe como texto en DB_CA_CERT para no tener que montar archivos.
if [ -n "$DB_CA_CERT" ]; then
    printf '%s\n' "$DB_CA_CERT" > /tmp/db-ca.pem
    export MYSQL_ATTR_SSL_CA=/tmp/db-ca.pem
fi

# Render genera APP_KEY como base64 de 32 bytes, pero Laravel exige el prefijo "base64:"
case "$APP_KEY" in
    base64:*|"") ;;
    *) [ "${#APP_KEY}" -eq 44 ] && APP_KEY="base64:$APP_KEY" && export APP_KEY ;;
esac

# En Render la URL publica llega en RENDER_EXTERNAL_URL
if [ -z "$APP_URL" ] && [ -n "$RENDER_EXTERNAL_URL" ]; then
    export APP_URL="$RENDER_EXTERNAL_URL"
fi

# Si no se definio APP_KEY (uso local con docker compose), se genera una sola vez
# y se guarda en storage/app, que es un volumen compartido entre los contenedores.
if [ -z "$APP_KEY" ]; then
    KEY_FILE=storage/app/.app_key
    if [ ! -s "$KEY_FILE" ]; then
        echo "base64:$(head -c 32 /dev/urandom | base64)" > "$KEY_FILE"
        echo "[aleri] APP_KEY generada y guardada en $KEY_FILE"
    fi
    APP_KEY="$(cat "$KEY_FILE")"
    export APP_KEY
fi

# Nginx escucha en $PORT (Render asigna su propio puerto) y reenvia /app a Reverb
sed -e "s/__PORT__/${PORT}/g" -e "s/__REVERB_PORT__/${REVERB_SERVER_PORT}/g" \
    /etc/aleri/nginx.conf.template > /tmp/nginx.conf

# Esperar a que la base de datos acepte conexiones
php /etc/aleri/wait-for-db.php

# Si el contenedor se reinicia, descartar la configuracion cacheada del arranque anterior
php artisan config:clear --no-ansi > /dev/null

# Migraciones y siembra ANTES de cachear la configuracion, con los eventos de tiempo
# real enviados al log: Reverb todavia no esta corriendo en este punto del arranque.
if [ "$RUN_MIGRATIONS" = "true" ]; then
    if [ "$MIGRATE_FRESH" = "true" ]; then
        echo "[aleri] MIGRATE_FRESH=true: se borra y se vuelve a crear la base de datos"
        BROADCAST_CONNECTION=log php artisan migrate:fresh --force --no-ansi
    else
        BROADCAST_CONNECTION=log php artisan migrate --force --no-ansi
    fi

    if [ "$SEED_DEMO" = "true" ]; then
        BROADCAST_CONNECTION=log php artisan aleri:seed-if-empty --demo --no-ansi
    else
        BROADCAST_CONNECTION=log php artisan aleri:seed-if-empty --no-ansi
    fi
fi

# Cachear configuracion y rutas con los valores reales de este entorno
php artisan config:cache --no-ansi > /dev/null
php artisan route:cache --no-ansi > /dev/null

exec "$@"
