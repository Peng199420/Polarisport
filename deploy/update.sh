#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

root="${POLARISPORT_ROOT:-/opt/xboard}"
repository="Peng199420/Polarisport"
mode="${1:---latest}"
[[ "$mode" == --latest || "$mode" == --requested || "$mode" == --check ]] || {
    echo "Usage: $0 [--latest|--requested|--check]" >&2
    exit 2
}
[[ "$root" == /* && -f "$root/compose.yaml" && -f "$root/deploy.env" ]] || {
    echo "Deployment directory is incomplete: $root" >&2
    exit 1
}
for program in docker curl jq flock sha256sum tar gzip; do
    command -v "$program" >/dev/null
done
mkdir -p "$root/private/updates" "$root/releases"
chmod 700 "$root/private" "$root/private/updates"
exec 9>"$root/private/updates/update.lock"
flock -n 9 || exit 0
mkdir -p "$root/data/updates"
chown 1000:1000 "$root/data/updates"
chmod 770 "$root/data/updates"

write_json() {
    local destination="$1"
    shift
    local temporary
    temporary="$(mktemp "$root/private/updates/status.XXXXXX")"
    jq -n "$@" > "$temporary"
    chmod 644 "$temporary"
    mv -fT "$temporary" "$destination"
}
write_json "$root/data/updates/worker.json" --arg checked_at "$(date -u +%FT%TZ)" '{checked_at:$checked_at}'

request_id=""
requested_revision=""
if [[ "$mode" == --requested ]]; then
    [[ -f "$root/data/updates/request.json" ]] || exit 0
    request_id="$(jq -er '.id | select(test("^[a-f0-9]{32}$"))' "$root/data/updates/request.json")"
    requested_revision="$(jq -er '.revision | select(test("^[a-f0-9]{40}$"))' "$root/data/updates/request.json")"
fi
release="$(curl --fail --silent --show-error --location --retry 2 --connect-timeout 15 --max-time 60 \
    -H 'Accept: application/vnd.github+json' "https://api.github.com/repos/$repository/releases/latest")"
tag="$(jq -er 'select(.draft == false and .prerelease == false) | .tag_name' <<< "$release")"
[[ "$tag" =~ ^deploy-([a-f0-9]{40})$ ]] || { echo "Invalid published revision" >&2; exit 1; }
revision="${BASH_REMATCH[1]}"
[[ -z "$requested_revision" || "$revision" == "$requested_revision" ]] || {
    write_json "$root/data/updates/status.json" --arg state failed --arg id "$request_id" \
        --arg message "发布版本已变化，请重新检查更新。" '{state:$state,id:$id,message:$message}'
    mv "$root/data/updates/request.json" "$root/private/updates/rejected-$request_id.json"
    exit 1
}
if [[ "$mode" == --check ]]; then
    jq '{tag_name, published_at, html_url}' <<< "$release"
    exit 0
fi

timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
backup="$(mktemp -d "$root/private/updates/$timestamp-XXXXXX")"
stage="$backup/download"
mkdir "$stage"
exec > >(tee -a "$backup/update.log") 2>&1
stopped=false
source_replaced=false
data_backed_up=false
compose() {
    docker compose --project-directory "$root" -f "$root/compose.yaml" --env-file "$root/deploy.env" "$@"
}
rollback() {
    local code="$?"
    trap - ERR INT TERM
    set +e
    echo "Update failed. Details: $backup/update.log"
    local recovered=false
    local restored=true
    if [[ "$stopped" == true ]]; then
        compose stop || true
        if [[ "$data_backed_up" == true ]]; then
            mv "$root/data" "$backup/failed-data" && mv "$backup/data" "$root/data" || restored=false
        fi
        if [[ "$source_replaced" == true ]]; then
            if [[ -e "$root/source" || -L "$root/source" ]]; then
                mv "$root/source" "$backup/failed-source" || restored=false
            fi
            mv "$backup/source" "$root/source" || restored=false
        fi
        cp -p "$backup/compose.yaml" "$root/compose.yaml" || restored=false
        cp -p "$backup/deploy.env" "$root/deploy.env" || restored=false
        cp -p "$backup/application.env" "$root/.env" || restored=false
        if [[ "$restored" == true ]] && compose up -d --force-recreate --wait --wait-timeout 180; then
            recovered=true
        fi
    fi
    write_json "$root/data/updates/status.json" --arg state failed --arg revision "$revision" \
        --arg id "$request_id" --argjson recovered "$recovered" \
        --arg message "更新失败，请查看服务器更新日志。" \
        '{state:$state,revision:$revision,id:$id,recovered:$recovered,message:$message}'
    exit "${code:-1}"
}
trap rollback ERR INT TERM
if [[ -n "$request_id" ]]; then
    cp "$root/data/updates/request.json" "$backup/request.json"
    rm "$root/data/updates/request.json"
fi
write_json "$root/data/updates/status.json" --arg state running --arg revision "$revision" \
    --arg id "$request_id" '{state:$state,revision:$revision,id:$id}'

image_name="polarisport-linux-amd64.tar.gz"
download_url="https://github.com/$repository/releases/download/$tag"
for name in "$image_name" SHA256SUMS; do
    expected="$download_url/$name"
    jq -e --arg name "$name" --arg expected "$expected" \
        '.assets[] | select(.name == $name and .browser_download_url == $expected and .size > 0)' \
        <<< "$release" >/dev/null
    curl --fail --silent --show-error --location --retry 2 --connect-timeout 15 --max-time 1200 \
        "$expected" -o "$stage/$name"
done
[[ "$(wc -l < "$stage/SHA256SUMS")" -eq 1 ]]
[[ "$(awk '{print $2}' "$stage/SHA256SUMS")" == "$image_name" ]]
(cd "$stage" && sha256sum --strict --check SHA256SUMS)
[[ "$(docker info --format '{{.Architecture}}')" == x86_64 ]]
gzip -dc "$stage/$image_name" | docker load
image="polarisport:$revision"
[[ "$(docker image inspect "$image" --format '{{index .Config.Labels "org.opencontainers.image.revision"}}')" == "$revision" ]]

curl --fail --silent --show-error --location --retry 2 --connect-timeout 15 --max-time 180 \
    "https://api.github.com/repos/$repository/tarball/$revision" -o "$stage/source.tar.gz"
mkdir "$stage/source"
tar -xzf "$stage/source.tar.gz" -C "$stage/source" --strip-components=1
test -f "$stage/source/deploy/compose.yaml"
test -f "$stage/source/deploy/Caddyfile"
cp -p "$root/compose.yaml" "$backup/compose.yaml"
cp -p "$root/deploy.env" "$backup/deploy.env"
cp -p "$root/.env" "$backup/application.env"
stopped=true
compose stop
cp -a "$root/data" "$backup/data"
data_backed_up=true
mv "$stage/source" "$root/releases/$revision-$timestamp"
mv "$root/source" "$backup/source"
source_replaced=true
ln -s "$root/releases/$revision-$timestamp" "$root/source"
cp "$root/source/deploy/compose.yaml" "$root/compose.yaml"
awk '!/^POLARISPORT_IMAGE=/' "$backup/deploy.env" > "$backup/next.env"
printf 'POLARISPORT_IMAGE=%s\n' "$image" >> "$backup/next.env"
mv "$backup/next.env" "$root/deploy.env"
compose run --rm --no-deps --entrypoint php -e CACHE_DRIVER=array -e QUEUE_CONNECTION=sync \
    -e SESSION_DRIVER=array xboard /www/artisan migrate --force --no-interaction
compose up -d --force-recreate --wait --wait-timeout 180
curl --fail --silent --show-error --retry 3 --retry-delay 3 --connect-timeout 15 --max-time 30 \
    "${POLARISPORT_HEALTH_URL:-https://xg20m.mypeng.top:8469}/api/v1/guest/comm/config" \
    | jq -e '.status == "success" and (.data | type == "object") and (.data.is_email_verify | type == "number")' >/dev/null
bash "$root/source/deploy/install-updater.sh" "$root"
write_json "$root/data/updates/status.json" --arg state success --arg revision "$revision" \
    --arg id "$request_id" --arg finished_at "$(date -u +%FT%TZ)" \
    '{state:$state,revision:$revision,id:$id,finished_at:$finished_at}'
trap - ERR INT TERM
echo "Polarisport updated to $revision. Backup: $backup"
