#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

command -v docker >/dev/null 2>&1 || { echo "Docker Engine is required."; exit 1; }
docker compose version >/dev/null 2>&1 || { echo "Docker Compose v2 is required."; exit 1; }
command -v openssl >/dev/null 2>&1 || { echo "OpenSSL is required to generate secrets."; exit 1; }

if [[ ! -f .env ]]; then
  cp .env.example .env
  DB_PASSWORD="$(openssl rand -hex 32)"
  REDIS_PASSWORD="$(openssl rand -hex 32)"
  sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=${DB_PASSWORD}/" .env
  sed -i "s/^REDIS_PASSWORD=.*/REDIS_PASSWORD=${REDIS_PASSWORD}/" .env
  sed -i "s#^DATABASE_URL=.*#DATABASE_URL=postgresql://stargate:${DB_PASSWORD}@db:5432/stargate_duo?schema=public#" .env
  sed -i "s#^REDIS_URL=.*#REDIS_URL=redis://:${REDIS_PASSWORD}@redis:6379#" .env
  echo "Generated unique database and Redis secrets in .env."
else
  echo "Using existing .env; no secrets were overwritten."
fi

read -r -p "Public application URL [http://localhost:3000]: " app_url
app_url="${app_url:-http://localhost:3000}"
if [[ ! "$app_url" =~ ^https?:// ]]; then
  echo "URL must start with http:// or https://"
  exit 1
fi
if grep -q '^NEXT_PUBLIC_APP_URL=' .env; then
  sed -i "s#^NEXT_PUBLIC_APP_URL=.*#NEXT_PUBLIC_APP_URL=${app_url}#" .env
fi

read -r -p "Web port [3000]: " chosen_port
chosen_port="${chosen_port:-3000}"
if [[ ! "$chosen_port" =~ ^[0-9]{2,5}$ ]] || (( chosen_port < 1 || chosen_port > 65535 )); then
  echo "Invalid port."
  exit 1
fi
sed -i "s/^APP_PORT=.*/APP_PORT=${chosen_port}/" .env

echo "Building and starting Stargate Duo..."
docker compose up -d --build
echo
echo "Services:"
docker compose ps
echo
echo "Local health check: curl http://127.0.0.1:${chosen_port}/api/health"
echo "The installer does not configure TLS or a reverse proxy. Use HTTPS before allowing public accounts."
