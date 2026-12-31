#!/usr/bin/env bash
set -euo pipefail
umask 077
if [[ $EUID -ne 0 || $# -ne 2 ]]; then
    echo 'Usage: sudo bash deploy/init-env.sh PUBLIC_HOSTNAME TLS_EMAIL' >&2
    exit 1
fi
site=$1
email=$2
if [[ ! $site =~ ^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$ || $site != *.* || $site == *example.* || $site =~ ^[0-9.]+$ || $email != *@*.* ]]; then
    echo 'Supply your real DNS hostname (without https:// or a port) and email.' >&2
    exit 1
fi
file=/etc/codearena/production.env
if [[ -e $file ]]; then
    echo "$file already exists; leaving all existing credentials unchanged." >&2
    exit 1
fi
command -v openssl >/dev/null
install -d -m 0700 /etc/codearena
db_password=$(openssl rand -hex 32)
rabbit_password=$(openssl rand -hex 32)
redis_password=$(openssl rand -hex 32)
jwt_secret=$(openssl rand -hex 48)
set -o noclobber
cat > "$file" <<EOF
SITE_ADDRESS=$site
TLS_EMAIL=$email
DB_NAME=codearena
DB_USERNAME=codearena
DB_PASSWORD=$db_password
DB_URL=jdbc:postgresql://127.0.0.1:5433/codearena
RABBIT_HOST=127.0.0.1
RABBIT_PORT=5672
RABBIT_USERNAME=codearena
RABBIT_PASSWORD=$rabbit_password
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=$redis_password
JWT_SECRET=$jwt_secret
EOF
chmod 0600 "$file"
echo "Created $file with new production credentials. No secrets were printed."
