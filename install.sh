#!/usr/bin/env bash
# NGS CMS one-step install for a fresh Ubuntu 24.04 server (run as root).
# Installs Docker, writes /opt/ngs-cms with strong random secrets, starts Directus + PostgreSQL + Caddy,
# sets up nightly backups, and prints the admin login. Safe to run again: it never overwrites .env.
set -euo pipefail
CMS_DOMAIN="${CMS_DOMAIN:-cms.nextgenerationscheme.co.uk}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@nextgenerationscheme.co.uk}"
[ "$(id -u)" = 0 ] || { echo "Please run as root."; exit 1; }
export DEBIAN_FRONTEND=noninteractive
echo "== 1/6 Updating the server"
apt-get update -qq
apt-get install -y -qq ca-certificates curl gnupg ufw fail2ban unattended-upgrades openssl cron >/dev/null
echo "== 2/6 Installing Docker"
if ! command -v docker >/dev/null; then curl -fsSL https://get.docker.com | sh >/dev/null; fi
systemctl enable --now docker >/dev/null
echo "== 3/6 Firewall and swap"
ufw allow 22/tcp >/dev/null; ufw allow 80/tcp >/dev/null; ufw allow 443 >/dev/null; ufw --force enable >/dev/null
if [ ! -f /swapfile ]; then fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile && echo '/swapfile none swap sw 0 0' >> /etc/fstab; fi
echo "== 4/6 Writing /opt/ngs-cms"
mkdir -p /opt/ngs-cms/data/{db,uploads,extensions,caddy,caddy-config} /opt/ngs-cms/backups
cd /opt/ngs-cms
cat > docker-compose.yml <<'NGS_EOF_DC'
# NGS CMS: Directus + PostgreSQL + Caddy (automatic HTTPS).
# Lives in /opt/ngs-cms on the server. Secrets come from .env (written by install.sh, never in git).
services:
  db:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: directus
      POSTGRES_USER: directus
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - ./data/db:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U directus -d directus"]
      interval: 10s
      timeout: 5s
      retries: 10

  directus:
    image: directus/directus:${DIRECTUS_VERSION:-11.17.4}
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    env_file: .env
    environment:
      DB_CLIENT: pg
      DB_HOST: db
      DB_PORT: 5432
      DB_DATABASE: directus
      DB_USER: directus
      DB_PASSWORD: ${DB_PASSWORD}
      STORAGE_LOCATIONS: local
      STORAGE_LOCAL_ROOT: /directus/uploads
    volumes:
      - ./data/uploads:/directus/uploads
      - ./data/extensions:/directus/extensions

  caddy:
    image: caddy:2
    restart: unless-stopped
    depends_on: [directus]
    ports:
      - "80:80"
      - "443:443"
      - "443:443/udp"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - ./data/caddy:/data
      - ./data/caddy-config:/config
    environment:
      CMS_DOMAIN: ${CMS_DOMAIN}
NGS_EOF_DC
cat > Caddyfile <<'NGS_EOF_CF'
{$CMS_DOMAIN} {
	encode zstd gzip
	header {
		Strict-Transport-Security "max-age=31536000"
		X-Content-Type-Options nosniff
		Referrer-Policy strict-origin-when-cross-origin
		-Server
	}
	request_body {
		max_size 25MB
	}
	reverse_proxy directus:8055
}
NGS_EOF_CF
cat > env.template <<'NGS_EOF_ENV'
# NGS CMS settings. install.sh fills in the __PLACEHOLDERS__ with strong random values.
CMS_DOMAIN=__CMS_DOMAIN__
PUBLIC_URL=https://__CMS_DOMAIN__
DIRECTUS_VERSION=11.17.4
SECRET=__SECRET__
DB_PASSWORD=__DB_PASSWORD__

# First admin (only used the very first time Directus starts)
ADMIN_EMAIL=__ADMIN_EMAIL__
ADMIN_PASSWORD=__ADMIN_PASSWORD__

# Only the NGS website (and this CMS) may call the API from a browser
CORS_ENABLED=true
CORS_ORIGIN=array:https://nextgenerationscheme.co.uk,https://www.nextgenerationscheme.co.uk,https://__CMS_DOMAIN__
CORS_CREDENTIALS=true

# Rate limiting and login protection
RATE_LIMITER_ENABLED=true
RATE_LIMITER_STORE=memory
RATE_LIMITER_POINTS=60
RATE_LIMITER_DURATION=1
RATE_LIMITER_GLOBAL_ENABLED=true
RATE_LIMITER_GLOBAL_STORE=memory
RATE_LIMITER_GLOBAL_POINTS=600
RATE_LIMITER_GLOBAL_DURATION=1
AUTH_LOGIN_STALL_TIME=500
ACCESS_TOKEN_TTL=15m
REFRESH_TOKEN_TTL=7d
SESSION_COOKIE_TTL=1d
PASSWORD_RESET_URL_ALLOW_LIST=https://__CMS_DOMAIN__/admin/reset-password
USER_INVITE_URL_ALLOW_LIST=https://__CMS_DOMAIN__/admin/accept-invite

# Speed
CACHE_ENABLED=true
CACHE_STORE=memory
CACHE_TTL=1m
CACHE_AUTO_PURGE=true

# Uploads: pictures and PDFs only, 20 MB max
FILES_MAX_UPLOAD_SIZE=20mb
FILES_MIME_TYPE_ALLOW_LIST=image/jpeg,image/png,image/webp,image/gif,image/svg+xml,application/pdf

TELEMETRY=false
WEBSOCKETS_ENABLED=false
LOG_LEVEL=warn

# Email (for staff invites and password resets). Fill these in later from SiteGround > Email > Accounts,
# then run: cd /opt/ngs-cms && docker compose up -d
EMAIL_FROM=info@nextgenerationscheme.co.uk
EMAIL_TRANSPORT=smtp
EMAIL_SMTP_HOST=
EMAIL_SMTP_PORT=465
EMAIL_SMTP_SECURE=true
EMAIL_SMTP_USER=
EMAIL_SMTP_PASSWORD=
NGS_EOF_ENV
cat > backup.sh <<'NGS_EOF_BK'
#!/usr/bin/env bash
# Nightly backup of the database and uploads. Keeps 14 days. Run by cron at 03:15.
set -euo pipefail
cd /opt/ngs-cms
mkdir -p backups
D=$(date +%Y-%m-%d_%H%M)
docker compose exec -T db pg_dump -U directus -d directus --clean --if-exists | gzip > "backups/db-$D.sql.gz"
tar -czf "backups/uploads-$D.tar.gz" -C data uploads
find backups -type f -mtime +14 -delete
echo "Backup done: backups/db-$D.sql.gz and backups/uploads-$D.tar.gz"
NGS_EOF_BK
cat > restore.sh <<'NGS_EOF_RS'
#!/usr/bin/env bash
# Restore a backup. Usage: /opt/ngs-cms/restore.sh 2026-12-03_0315   (see: ls /opt/ngs-cms/backups)
set -euo pipefail
cd /opt/ngs-cms
D=${1:?Give the backup date, e.g. 2026-12-03_0315 (ls backups)}
[ -f "backups/db-$D.sql.gz" ] || { echo "No backups/db-$D.sql.gz"; exit 1; }
./backup.sh   # safety copy of the current state first
docker compose stop directus
gunzip -c "backups/db-$D.sql.gz" | docker compose exec -T db psql -q -U directus -d directus
if [ -f "backups/uploads-$D.tar.gz" ]; then rm -rf data/uploads.old; mv data/uploads data/uploads.old; tar -xzf "backups/uploads-$D.tar.gz" -C data; fi
docker compose up -d
echo "Restored $D. The previous uploads are in data/uploads.old (delete when happy)."
NGS_EOF_RS
cat > update.sh <<'NGS_EOF_UP'
#!/usr/bin/env bash
# Update Directus safely. Usage: /opt/ngs-cms/update.sh [version]   e.g. 11.18.0 (default: keep the pinned version, just pull fixes)
set -euo pipefail
cd /opt/ngs-cms
./backup.sh
if [ -n "${1:-}" ]; then sed -i "s/^DIRECTUS_VERSION=.*/DIRECTUS_VERSION=$1/" .env; fi
docker compose pull
docker compose up -d
docker image prune -f >/dev/null
sleep 15
curl -fsS "https://$(grep ^CMS_DOMAIN= .env | cut -d= -f2)/server/ping" && echo " Directus is up."
NGS_EOF_UP
chmod +x backup.sh restore.sh update.sh
chown -R 1000:1000 data/uploads data/extensions
if [ ! -f .env ]; then
  rnd(){ openssl rand -base64 48 | tr -dc 'A-Za-z0-9' | head -c "$1"; }
  ADMIN_PASSWORD="$(rnd 20)"
  sed -e "s|__CMS_DOMAIN__|$CMS_DOMAIN|g" -e "s|__SECRET__|$(rnd 64)|" -e "s|__DB_PASSWORD__|$(rnd 32)|" \
      -e "s|__ADMIN_EMAIL__|$ADMIN_EMAIL|" -e "s|__ADMIN_PASSWORD__|$ADMIN_PASSWORD|" env.template > .env
  chmod 600 .env
else
  ADMIN_PASSWORD="(unchanged: see ADMIN_PASSWORD in /opt/ngs-cms/.env)"
fi
echo "== 5/6 Starting Directus (first start takes 1-2 minutes)"
docker compose pull -q
docker compose up -d
for i in $(seq 1 60); do docker compose exec -T directus wget -qO- http://127.0.0.1:8055/server/ping >/dev/null 2>&1 && break; sleep 3; done
echo "== 6/6 Nightly backups at 03:15 (kept 14 days)"
( crontab -l 2>/dev/null | grep -v ngs-cms/backup.sh; echo "15 3 * * * /opt/ngs-cms/backup.sh >> /opt/ngs-cms/backups/backup.log 2>&1" ) | crontab -
IP=$(curl -fsS -4 https://api.ipify.org 2>/dev/null || hostname -I | awk '{print $1}')
DNS=$(getent ahostsv4 "$CMS_DOMAIN" | awk 'NR==1{print $1}')
echo
echo "=================== NGS CMS IS INSTALLED ==================="
echo " Address : https://$CMS_DOMAIN"
echo " Email   : $ADMIN_EMAIL"
echo " Password: $ADMIN_PASSWORD"
echo " Server  : $IP   DNS for $CMS_DOMAIN points to: ${DNS:-not set yet}"
docker compose ps --format ' {{.Service}}: {{.Status}}'
echo "============================================================"
