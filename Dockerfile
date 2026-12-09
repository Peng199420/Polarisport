ARG BASE_IMAGE=ghcr.io/cedar2025/xboard@sha256:493c71b7c991c40eb3e114ccc6cbeda89d42b31e5a6341dd3eb9d7929dd7c13f
FROM node:24-alpine AS frontend
WORKDIR /build/theme/Xboard/frontend
RUN npm install --global pnpm@10.30.3
COPY theme/Xboard/frontend/package.json theme/Xboard/frontend/pnpm-lock.yaml theme/Xboard/frontend/pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY theme/Xboard/frontend ./
RUN pnpm build

FROM ${BASE_IMAGE}
WORKDIR /www
ARG POLARISPORT_REVISION
ARG POLARISPORT_BUILD_DATE
ENV POLARISPORT_DEPLOYMENT=docker \
    POLARISPORT_REVISION=${POLARISPORT_REVISION} \
    POLARISPORT_BUILD_DATE=${POLARISPORT_BUILD_DATE}
LABEL org.opencontainers.image.source="https://github.com/Peng199420/Polarisport" \
      org.opencontainers.image.revision="${POLARISPORT_REVISION}"

COPY --chown=www:www app ./app
COPY --chown=www:www bootstrap ./bootstrap
COPY --chown=www:www config ./config
COPY --chown=www:www database ./database
COPY --chown=www:www public ./public
COPY --chown=www:www resources ./resources
COPY --chown=www:www routes ./routes
COPY --chown=www:www theme ./theme
COPY --chown=www:www plugins-core ./plugins-core
COPY --chown=www:www artisan composer.json composer.lock .env.example ./
COPY --from=frontend --chown=www:www /build/theme/Xboard/assets/stitch ./theme/Xboard/assets/stitch
COPY .docker/entrypoint.sh /entrypoint.sh
COPY .docker/supervisor/supervisord.conf /etc/supervisor/conf.d/supervisord.conf
COPY .docker/caddy/Caddyfile /etc/caddy/Caddyfile
COPY .docker/php/zz-xboard.ini /usr/local/etc/php/conf.d/zz-xboard.ini

RUN rm -rf /www/.git \
    && rm -f /www/.env /www/bootstrap/cache/*.php \
    && mkdir -p storage/app/public storage/app/updates storage/logs storage/theme storage/backup \
       storage/framework/cache/data storage/framework/sessions storage/framework/views bootstrap/cache plugins .docker/.data \
    && composer install --no-dev --no-interaction --optimize-autoloader \
    && chmod +x /entrypoint.sh \
    && composer check-platform-reqs --no-dev \
    && php -r '$lock = json_decode(file_get_contents("composer.lock"), true); $installed = json_decode(file_get_contents("vendor/composer/installed.json"), true); $versions = array_column($installed["packages"], "version", "name"); foreach ($lock["packages"] as $package) { if (($versions[$package["name"]] ?? null) !== $package["version"]) { fwrite(STDERR, "Dependency mismatch: ".$package["name"].PHP_EOL); exit(1); } }' \
    && mkdir -p public/theme/Xboard \
    && cp -a theme/Xboard/. public/theme/Xboard/ \
    && chown -R www:www bootstrap/cache storage .docker/.data
