#!/bin/sh
set -e

LISTEN_PORT="${PORT:-80}"

mkdir -p /tmp/thesisflow/db \
         /tmp/thesisflow/storage/framework/cache/data \
         /tmp/thesisflow/storage/framework/sessions \
         /tmp/thesisflow/storage/framework/views \
         /tmp/thesisflow/storage/logs \
         /tmp/nginx/client_body \
         /tmp/nginx/proxy \
         /tmp/nginx/fastcgi \
         /tmp/nginx/uwsgi \
         /tmp/nginx/scgi

if [ ! -f /tmp/thesisflow/db/database.sqlite ]; then
    cp /var/www/html/database/prebuilt.sqlite /tmp/thesisflow/db/database.sqlite
fi

chown -R www-data:www-data /tmp/thesisflow
chmod -R 775 /tmp/thesisflow
chmod -R 777 /tmp/nginx

if [ -z "${APP_KEY}" ]; then
    APP_KEY="base64:$(php -r 'echo base64_encode(hash("sha256", "thesisflow-container-default-key", true));')"
    export APP_KEY
fi

export APP_NAME="${APP_NAME:-ThesisFlow}"
export APP_ENV="${APP_ENV:-production}"
export APP_DEBUG="${APP_DEBUG:-false}"
export APP_STORAGE_PATH="${APP_STORAGE_PATH:-/tmp/thesisflow/storage}"
export VIEW_COMPILED_PATH="${VIEW_COMPILED_PATH:-/tmp/thesisflow/storage/framework/views}"
export DB_CONNECTION="${DB_CONNECTION:-sqlite}"
export DB_DATABASE="${DB_DATABASE:-/tmp/thesisflow/db/database.sqlite}"
export SESSION_DRIVER="${SESSION_DRIVER:-cookie}"
export CACHE_STORE="${CACHE_STORE:-file}"
export LOG_CHANNEL="${LOG_CHANNEL:-stderr}"

sed "s/__PORT__/${LISTEN_PORT}/g" /var/www/html/docker/nginx.conf.template > /tmp/nginx/nginx.conf

php-fpm -D
exec nginx -c /tmp/nginx/nginx.conf -g "daemon off;"
