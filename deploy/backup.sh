#!/usr/bin/env bash
set -euo pipefail
umask 077
if [[ $EUID -ne 0 ]]; then echo 'Run this script with sudo.' >&2; exit 1; fi
root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
env_file=${CODEARENA_ENV_FILE:-/etc/codearena/production.env}
compose=(docker compose --env-file "$env_file" -f "$root/deploy/compose.production.yaml")
directory=/var/backups/codearena
install -d -m 0700 "$directory"
temporary=$(mktemp "$directory/.postgres-XXXXXXXX.dump")
trap 'rm -f -- "$temporary"' EXIT
"${compose[@]}" exec -T postgres sh -c 'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner --no-privileges' > "$temporary"
"${compose[@]}" exec -T postgres pg_restore --list < "$temporary" > /dev/null
file="$directory/$(date -u +%Y%m%dT%H%M%SZ)-$(basename "$temporary" .dump).dump"
mv -- "$temporary" "$file"
echo "Verified PostgreSQL backup: $file"
echo 'Copy this backup to storage outside the VM as well.'
