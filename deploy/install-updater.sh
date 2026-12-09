#!/usr/bin/env bash
set -euo pipefail
[[ "$(id -u)" == 0 ]] || { echo "Run as root." >&2; exit 1; }
root="${1:-/opt/xboard}"
[[ "$root" =~ ^/[a-zA-Z0-9/_-]+$ && -f "$root/compose.yaml" ]] || {
    echo "Invalid deployment directory." >&2
    exit 1
}
directory="$(cd "$(dirname "$0")" && pwd)"
temporary="$(mktemp /usr/local/sbin/.polarisport-update.XXXXXX)"
install -m 0750 "$directory/update.sh" "$temporary"
mv -f "$temporary" /usr/local/sbin/polarisport-update
install -d -m 0700 "$root/private" "$root/private/updates"
install -d -m 0770 -o 1000 -g 1000 "$root/data/updates"
printf '* * * * * root POLARISPORT_ROOT=%s /usr/local/sbin/polarisport-update --requested >> %s/private/updates/worker.log 2>&1\n' \
    "$root" "$root" > /etc/cron.d/polarisport-update
chmod 0644 /etc/cron.d/polarisport-update
POLARISPORT_ROOT="$root" /usr/local/sbin/polarisport-update --requested
echo "Polarisport update worker installed for $root."
