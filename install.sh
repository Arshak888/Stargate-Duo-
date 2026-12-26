#!/usr/bin/env bash
set -Eeuo pipefail

REPO_URL="https://github.com/Arshak888/Stargate-Duo-.git"
INSTALL_DIR="${STARGATE_DUO_DIR:-/opt/stargate-duo}"

if [[ $EUID -ne 0 ]]; then
  echo "Run with sudo so Docker and the installation directory can be configured."
  echo "Example: curl -fsSL https://raw.githubusercontent.com/Arshak888/Stargate-Duo-/main/install.sh | sudo bash"
  exit 1
fi

command -v git >/dev/null 2>&1 || { echo "Git is required."; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "Docker Engine is required. Install Docker first."; exit 1; }
docker compose version >/dev/null 2>&1 || { echo "Docker Compose v2 is required."; exit 1; }

if [[ -d "$INSTALL_DIR/.git" ]]; then
  echo "Updating existing checkout in $INSTALL_DIR..."
  git -C "$INSTALL_DIR" pull --ff-only
elif [[ -e "$INSTALL_DIR" ]]; then
  echo "Install path exists and is not a Git checkout: $INSTALL_DIR"
  echo "Set STARGATE_DUO_DIR to another empty path and retry."
  exit 1
else
  git clone --branch main --depth 1 "$REPO_URL" "$INSTALL_DIR"
fi

cd "$INSTALL_DIR"
bash scripts/install.sh
