#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is required. Install Docker Engine and Compose v2, then run this script again."
  exit 1
fi
if ! docker compose version >/dev/null 2>&1; then
  echo "Docker Compose v2 is required."
  exit 1
fi

if [[ ! -f .env ]]; then
  cp .env.example .env
  echo "Created .env from the example template."
fi

if grep -q '^APP_PORT=3000$' .env; then
  read -r -p "Web port [3000]: " chosen_port
  chosen_port="${chosen_port:-3000}"
  if [[ ! "$chosen_port" =~ ^[0-9]{2,5}$ ]] || (( chosen_port < 1 || chosen_port > 65535 )); then
    echo "Invalid port."
    exit 1
  fi
  sed -i "s/^APP_PORT=.*/APP_PORT=$chosen_port/" .env
fi

echo "Building and starting Stargate Duo..."
docker compose up -d --build
echo
echo "Stargate Duo web service has been started."
echo "Check status: docker compose ps"
echo "Health check: curl http://127.0.0.1:${chosen_port:-3000}/api/health"
echo "This bootstrap does not configure a domain or TLS. Put the service behind a trusted HTTPS reverse proxy before public use."
