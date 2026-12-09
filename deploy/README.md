# Polarisport Deployment

Production runs in `/opt/xboard` on `xg20m.mypeng.top`.
The user portal is `https://xg20m.mypeng.top:8469/` and administration is at `/Management`.

## Source and publishing

The website repository is `https://github.com/Peng199420/Polarisport`.
The `main` branch includes the Laravel backend, Vue source, built user portal,
administration distribution and its custom theme. The upstream project is
`https://github.com/cedar2025/Xboard`, licensed under MIT.

Pushing `main` or manually running **Publish Polarisport** builds the frontend with its
frozen dependency lockfile, builds the Linux amd64 website image, validates PHP syntax,
and tests update requests. A successful run publishes a `deploy-{full commit SHA}` Release
with the Docker image and SHA-256 checksum. Source archives correspond to that same commit.
Release publication happens after both assets have been uploaded.

## Server setup

Docker, Docker Compose, curl, jq, flock, tar, gzip and sha256sum are required.
The production server is Linux x86_64. Update artifacts currently target this architecture.

The existing deployment uses `compose.yaml`, `deploy.env`, `.env`, `source/` and `data/`.
For a new deployment, copy `deploy/compose.yaml` to `/opt/xboard/compose.yaml`, copy
`deploy/deploy.env.example` to `/opt/xboard/deploy.env`, and configure `.env` through
the Xboard installer before enabling updates. Review `deploy/Caddyfile` for the hostname.

Install the update worker as root from the website source.

```sh
bash deploy/install-updater.sh /opt/xboard
```

The worker runs once a minute through `/etc/cron.d/polarisport-update`.
Its executable is `/usr/local/sbin/polarisport-update`.
Its heartbeat and status are in `/opt/xboard/data/updates`.
The web process queues a published commit. The host validates the queue against the latest
published Release and performs the installation.

## Updating

In administration, open the existing system update view, check for updates, then install.
The worker checks its heartbeat and prevents overlapping updates.
Installation starts within one minute. The site is briefly unavailable during the final
database migration and container restart.

A manual check or installation can also run as root.

```sh
POLARISPORT_ROOT=/opt/xboard /usr/local/sbin/polarisport-update --check
POLARISPORT_ROOT=/opt/xboard /usr/local/sbin/polarisport-update --latest
```

The updater downloads the released image, checks its checksum and embedded source revision,
then loads it before stopping services. It saves the current environment, Compose file,
source and persistent data under `/opt/xboard/private/updates/`. Next it installs the
matching source snapshot, migrates the database, recreates all three containers and checks
the HTTPS guest API.

If migration, startup or the HTTP check fails, it restores the previous source,
deployment configuration and data snapshot, then restarts the previous containers.
The deployment result records whether recovery succeeded.

## Operations and recovery

```sh
cd /opt/xboard
docker compose --env-file deploy.env ps
docker compose --env-file deploy.env logs --tail 100
cat data/updates/status.json
```

Each update directory contains `update.log`, `application.env`, `deploy.env`,
`compose.yaml`, a data snapshot and the prior source. On a failed update, recovered data
returns to `data/`, and the attempted data is kept in that update's `failed-data/`.
Review these files when manual recovery is needed.

Environment files, databases, credentials and backups belong in the deployment's private
directories. Repository ignore rules cover these runtime files.
Backups and previous images remain available for operator-managed retention.
