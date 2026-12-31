# Production deployment on an Oracle Ubuntu VM

This deployment targets one **Ubuntu 24.04 Linux VM**, including an ARM Ampere A1 VM. The frontend is built into a Caddy image; Spring Boot runs as a dedicated systemd service on the host. PostgreSQL, RabbitMQ, and Redis run in Docker. The host backend can create isolated judge containers without mounting the Docker socket into an application container or breaking the judge's temporary-file bind mounts.

Only Caddy is publicly reachable. The API, PostgreSQL, RabbitMQ, Redis, and RabbitMQ management ports bind to `127.0.0.1`. Frontend and API share an HTTPS origin, preserving the existing `/api` calls and React deep links.

The judge shares two execution slots across sample runs and submitted solutions. Busy sample runs return 429; queued submissions wait for capacity. In the production profile, Redis rate-limit failures return 503 instead of allowing unlimited login or execution requests. Read-only caches can still fall back to PostgreSQL.

These files prepare deployment; they do not provision an Oracle account or VM. Run the server commands below on the VM, not on the development laptop. The production Compose project and volumes are separate, and the local `compose.override.yaml` is never used.

## 1. Create the VM

Follow Oracle's [Linux instance guide](https://docs.oracle.com/en-us/iaas/Content/Compute/tutorials/first-linux-instance/overview.htm).

- Create an Oracle Cloud account and select your home region carefully. Always Free compute must be in that region.
- Create a compute instance with **Ubuntu 24.04** and an **Always Free eligible** shape. For A1, select **2 OCPUs and 12 GB RAM**, provided your console marks the selected allocation free. Oracle's documented limits can change; check the [current Always Free allowance](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) before creating it. Choose an eligible boot volume within the account's free storage quota.
- Use a public subnet and assign a public IPv4 address. Keep the generated private SSH key on your own device.
- Allow inbound TCP **22 from your own IP**, plus **80 and 443 from the internet**, in the Oracle network rules and VM firewall. Do not open 8080, 5433, 5672, 6379, or 15672 publicly. Keep the existing Oracle OS networking rules intact.
- Point a DNS hostname at the VM's public IP. You can use your own domain or a free DNS hostname. The DNS record must resolve directly to this VM before certificate issuance.

The A1 shape is ARM, so use the matching Ubuntu image and ARM-compatible JDK/container images. Free shape availability is not guaranteed, and Oracle may reclaim idle instances. Keep database backups outside the VM.

Connect from PowerShell using the key saved during VM creation:

```powershell
ssh -i C:\path\to\your-private-key ubuntu@YOUR_VM_PUBLIC_IP
```

Never commit or paste the private key into this repository or chat.

## 2. Install prerequisites and upload the repository

Install Docker Engine and its Compose plugin using [Docker's Ubuntu instructions](https://docs.docker.com/engine/install/ubuntu/). Install **Temurin 25 JDK** using [Adoptium's Linux instructions](https://adoptium.net/installation/linux/). Confirm:

```bash
java --version
sudo docker version
sudo docker compose version
```

Clone the committed application repository to a directory owned by the SSH user, for example `~/online-code-editor`. Do not copy the local `.env`, machine-specific Compose override, Docker volumes, or `node_modules` to the VM. The frontend build runs inside Docker, so host Node.js is not required.

All following commands run from that repository root unless stated otherwise.

## 3. Generate production credentials

Replace the hostname and email below:

```bash
sudo bash deploy/init-env.sh codearena.YOUR_DOMAIN YOUR_EMAIL
sudo docker compose --env-file /etc/codearena/production.env -f deploy/compose.production.yaml config --quiet
```

The script creates `/etc/codearena/production.env` with root-only access and independent random database, RabbitMQ, Redis, and JWT credentials. It refuses to overwrite an existing file. `production.env.example` documents the settings. Do not print the expanded Compose configuration or commit actual secrets.

Start only the data services first:

```bash
sudo docker compose --env-file /etc/codearena/production.env -f deploy/compose.production.yaml up -d --wait postgres rabbitmq redis
sudo docker pull eclipse-temurin:21-jdk
```

Keep the secret file for subsequent deployments. Changing initialization passwords after volumes exist does not change the credentials already stored inside PostgreSQL or RabbitMQ.

## 4. Transfer the existing database

The production profile uses Hibernate **validate**, so it will not create or update tables automatically. Import the existing schema and data before starting it. This preserves your problems, users, submissions, progress, and workspaces. A new empty installation also needs an approved schema import; automatic schema migrations are not implemented yet.

Stop the local backend while exporting if you want an exact application-level cutover. On the development PC, create a PostgreSQL custom-format backup using your current Compose container:

```powershell
New-Item -ItemType Directory -Path backups -Force
docker exec codearena-postgres-1 pg_dump -U codearena -d codearena --format=custom --no-owner --no-privileges --file=/tmp/codearena-production.dump
docker cp codearena-postgres-1:/tmp/codearena-production.dump .\backups\codearena-production.dump
scp -i C:\path\to\your-private-key .\backups\codearena-production.dump ubuntu@YOUR_VM_PUBLIC_IP:~/codearena-production.dump
```

Using `docker cp` avoids binary-file corruption from PowerShell output redirection. Use a fresh backup rather than the earlier `pg_dumpall` file: a database-only archive does not replace the new production PostgreSQL role password with the local password.

On the VM, import into the empty production database:

```bash
chmod 600 ~/codearena-production.dump
sudo bash deploy/restore.sh ~/codearena-production.dump
```

The restore script checks the archive and refuses to overwrite a nonempty database. It restores in one transaction with errors treated as failures. No source database is modified.

## 5. Build and install the backend

Run the Maven wrapper as the SSH user with Java 25 selected:

```bash
cd backend
bash ./mvnw clean verify
cd ..
```

Create the dedicated runtime user and directories:

```bash
sudo useradd --system --user-group --home-dir /var/lib/codearena --shell /usr/sbin/nologin codearena
sudo usermod -aG docker codearena
sudo install -d -o root -g root -m 0755 /opt/codearena/backend
sudo install -d -o codearena -g codearena -m 0750 /var/lib/codearena
sudo install -m 0644 backend/target/online-code-editor-0.0.1-SNAPSHOT.jar /opt/codearena/backend/app.jar
sudo install -m 0644 deploy/codearena.service /etc/systemd/system/codearena.service
sudo systemctl daemon-reload
sudo systemctl enable --now codearena.service
sudo systemctl status codearena.service
```

Run `useradd` only on initial setup. The service requires Docker and the judge image. It runs Java with a 1 GB heap, keeps the API on loopback, forces Docker judge mode, and restarts on failure. Giving the backend Docker access is powerful; submitted programs only run inside the existing restricted, network-isolated judge containers.

Check the API locally before exposing the frontend:

```bash
curl -i http://127.0.0.1:8080/api/auth/me
sudo journalctl -u codearena.service -n 80 --no-pager
```

An unauthenticated `/api/auth/me` should return **401**, not a connection error. A schema validation error means the database does not match this release; investigate it rather than turning on automatic table updates.

## 6. Publish the frontend and HTTPS

Once the hostname resolves to the VM and the backend is working:

```bash
sudo docker compose --env-file /etc/codearena/production.env -f deploy/compose.production.yaml up -d --build web
sudo docker compose --env-file /etc/codearena/production.env -f deploy/compose.production.yaml ps
```

Caddy obtains TLS certificates automatically for the configured hostname and redirects HTTP to HTTPS. Its host networking is intentional for this Linux VM: it proxies to the host backend at `127.0.0.1:8080`. Database services keep their separate bridge networks and loopback-only published ports.

The [Caddy configuration](https://caddyserver.com/docs/caddyfile/patterns#single-page-apps-spas) serves React routes through `index.html`, keeps API responses uncached, and serves hashed assets with long-lived caching. It replaces forwarding headers so the backend can apply login and registration limits to the actual client IP. Do not expose the backend directly or put another proxy/CDN in front without updating the trusted-proxy configuration.

## 7. Verify before sharing the URL

Check HTTPS and deep links, then log in and verify both roles. Confirm the problem list, sample execution, a full judged submission, and saved workspace editing/recovery. Confirm an ordinary user cannot manage problems and an admin lands on the admin dashboard. On the VM, inspect listening ports with `sudo ss -lntp`: only SSH and the web entry points should accept public traffic.

This deployment does not by itself constitute a security audit or a high-availability setup. Schema migrations, monitoring/alerts, and a separate judge host remain follow-up production work. Keep the first release limited to a small demo audience until end-to-end checks and backup recovery have been exercised.

## Backups and updates

Before updating:

```bash
sudo bash deploy/backup.sh
```

Backups go to `/var/backups/codearena`, are checked with `pg_restore --list`, and contain sensitive account data. Keep an off-VM copy. Archive validation is not a substitute for testing a restore to a separate empty database.

Build the next backend with `bash ./mvnw clean verify`, back up the current installed JAR to a versioned location, stop the backend service, install the new JAR, and restart it. Rebuild the frontend with the production Compose command. Do not run `docker compose down -v`: that deletes Compose-managed database volumes. Do not change the service's `java.io.tmpdir` to a private namespace path that the Docker daemon cannot see.
