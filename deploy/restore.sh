#!/usr/bin/env bash
set -euo pipefail
if [[ $EUID -ne 0 || $# -ne 1 || ! -f $1 ]]; then
    echo 'Usage: sudo bash deploy/restore.sh PATH_TO_TRUSTED_CUSTOM_FORMAT_DUMP' >&2
    exit 1
fi
if systemctl is-active --quiet codearena.service; then
    echo 'Stop codearena.service before restoring a database.' >&2
    exit 1
fi
root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
env_file=${CODEARENA_ENV_FILE:-/etc/codearena/production.env}
compose=(docker compose --env-file "$env_file" -f "$root/deploy/compose.production.yaml")
"${compose[@]}" exec -T postgres pg_restore --list < "$1" > /dev/null
tables=$("${compose[@]}" exec -T postgres sh -c 'exec psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -X -A -t' <<'SQL'
SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public';
SQL
)
if [[ $tables != 0 ]]; then
    echo 'Restore refused: the destination is not empty. Existing data has been left untouched.' >&2
    exit 1
fi
"${compose[@]}" exec -T postgres sh -c 'exec pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --no-privileges --single-transaction --exit-on-error' < "$1"
echo 'Database restored. Start the backend to validate the schema before exposing the website.'
