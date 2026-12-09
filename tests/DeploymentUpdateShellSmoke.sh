#!/usr/bin/env bash
set -euo pipefail
source_root="$(cd "$(dirname "$0")/.." && pwd)"
temporary="$(mktemp -d)"
trap 'rm -rf "$temporary"' EXIT
export TEST_FIXTURES="$temporary/fixtures"
export TEST_REVISION=bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
mkdir -p "$temporary/bin" "$TEST_FIXTURES/source/deploy"
printf 'new compose\n' > "$TEST_FIXTURES/source/deploy/compose.yaml"
printf 'new proxy\n' > "$TEST_FIXTURES/source/deploy/Caddyfile"
printf '#!/usr/bin/env bash\nexit 0\n' > "$TEST_FIXTURES/source/deploy/install-updater.sh"
tar -czf "$TEST_FIXTURES/source.tar.gz" -C "$TEST_FIXTURES/source" .
printf 'image fixture' | gzip > "$TEST_FIXTURES/polarisport-linux-amd64.tar.gz"
(cd "$TEST_FIXTURES" && sha256sum polarisport-linux-amd64.tar.gz > SHA256SUMS)
jq -n --arg revision "$TEST_REVISION" '{
  draft:false,prerelease:false,tag_name:("deploy-"+$revision),
  assets:(["polarisport-linux-amd64.tar.gz","SHA256SUMS"] | map({
    name:.,size:100,browser_download_url:("https://github.com/Peng199420/Polarisport/releases/download/deploy-"+$revision+"/"+.)
  }))
}' > "$TEST_FIXTURES/release.json"

printf '%s\n' '#!/usr/bin/env bash
set -euo pipefail
output=""
url=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    -o) output="$2"; shift ;;
    https://*) url="$1" ;;
  esac
  shift
done
case "$url" in
  */releases/latest) file=release.json ;;
  */polarisport-linux-amd64.tar.gz) file=polarisport-linux-amd64.tar.gz ;;
  */SHA256SUMS) file=SHA256SUMS ;;
  */tarball/*) file=source.tar.gz ;;
  */api/v1/guest/comm/config)
    [[ "${TEST_FAILURE:-}" != health ]] || exit 22
    if [[ "${TEST_FAILURE:-}" == health_payload ]]; then
      printf "{\"data\":{\"app_name\":\"Polarisport\"}}\n"
    else
      printf "{\"status\":\"success\",\"data\":{\"is_email_verify\":1,\"app_description\":\"Polarisport\"}}\n"
    fi
    exit 0 ;;
  *) exit 2 ;;
esac
if [[ -n "$output" ]]; then cp "$TEST_FIXTURES/$file" "$output"; else cat "$TEST_FIXTURES/$file"; fi
' > "$temporary/bin/curl"
printf '%s\n' '#!/usr/bin/env bash
set -euo pipefail
case "$1" in
  info) echo x86_64 ;;
  image) echo "$TEST_REVISION" ;;
  load) cat >/dev/null ;;
  compose)
    for argument in "$@"; do
      if [[ "$argument" == run ]]; then
        echo migrated > "$POLARISPORT_ROOT/data/database/marker"
        [[ "${TEST_FAILURE:-}" != migration ]] || exit 51
      fi
      if [[ "$argument" == up && "${TEST_FAILURE:-}" == startup ]] &&
        grep -q "polarisport:$TEST_REVISION" "$POLARISPORT_ROOT/deploy.env"; then exit 52; fi
    done ;;
  *) exit 3 ;;
esac
' > "$temporary/bin/docker"
chmod +x "$temporary/bin/"*
export PATH="$temporary/bin:$PATH"

for failure in none migration startup health health_payload; do
    export TEST_FAILURE="$failure"
    export POLARISPORT_ROOT="$temporary/$failure"
    mkdir -p "$POLARISPORT_ROOT/data/database" "$POLARISPORT_ROOT/source"
    printf 'old compose\n' > "$POLARISPORT_ROOT/compose.yaml"
    printf 'POLARISPORT_IMAGE=old-image\n' > "$POLARISPORT_ROOT/deploy.env"
    printf 'fixture environment\n' > "$POLARISPORT_ROOT/.env"
    printf 'original\n' > "$POLARISPORT_ROOT/data/database/marker"
    printf 'old source\n' > "$POLARISPORT_ROOT/source/marker"
    if bash "$source_root/deploy/update.sh" --latest > "$temporary/$failure.log" 2>&1; then
        [[ "$failure" == none ]]
        jq -e '.state == "success"' "$POLARISPORT_ROOT/data/updates/status.json" >/dev/null
        [[ "$(cat "$POLARISPORT_ROOT/data/database/marker")" == migrated ]]
        [[ -L "$POLARISPORT_ROOT/source" ]]
    else
        if [[ "$failure" == none ]]; then cat "$temporary/$failure.log"; exit 1; fi
        jq -e '.state == "failed" and .recovered == true' "$POLARISPORT_ROOT/data/updates/status.json" >/dev/null
        [[ "$(cat "$POLARISPORT_ROOT/data/database/marker")" == original ]]
        [[ "$(cat "$POLARISPORT_ROOT/source/marker")" == "old source" ]]
        [[ "$(cat "$POLARISPORT_ROOT/deploy.env")" == POLARISPORT_IMAGE=old-image ]]
    fi
done
export POLARISPORT_ROOT="$temporary/none"
printf 'existing worker\n' > "$POLARISPORT_ROOT/data/updates/worker.json"
exec 9>"$POLARISPORT_ROOT/private/updates/update.lock"
flock 9
bash "$source_root/deploy/update.sh" --requested
[[ "$(cat "$POLARISPORT_ROOT/data/updates/worker.json")" == "existing worker" ]]
flock -u 9
exec 9>&-
echo "Deployment shell passed: installation, migration/startup/HTTPS rollback, and concurrent worker exclusion."
