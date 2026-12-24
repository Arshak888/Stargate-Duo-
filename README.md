# Stargate Duo

A self-hosted social gaming platform for friends and communities.

> **Project status:** foundation / active development. Authentication, realtime matchmaking, game sessions, chat persistence, moderation and production deployment are not implemented yet.

## Product direction

- Persian and English UI with runtime language switching and automatic RTL/LTR layout.
- Mobile-first, accessible dark interface with restrained motion and reduced-motion support.
- Social layer: profiles, friends, presence, invitations and private rooms.
- Realtime layer: matchmaking, authoritative game sessions, chat and reconnect handling.
- Self-hosted deployment with Docker Compose, backups and safe upgrades.

## Current foundation

- Next.js App Router + TypeScript.
- Responsive landing/dashboard shell with Persian/English toggle.
- Health endpoint for container checks.
- Docker-based local deployment foundation.

## Requirements

- Docker Engine 24+
- Docker Compose v2
- Linux VPS (recommended for deployment)

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Docker

```bash
cp .env.example .env
docker compose up -d --build
```

## Planned architecture

The UI is deliberately separated from the future realtime/game services. The next implementation stages add persistent accounts and sessions, PostgreSQL or MongoDB (decision after domain model), Redis for ephemeral presence/queues, WebSocket gateway, game engines and TURN-backed voice.

## Security notes

Do not expose database or cache ports publicly. Set strong secrets in `.env`, terminate TLS at a trusted reverse proxy, and keep game outcomes server-authoritative. Never treat client-reported scores as trusted.

## License

Proprietary project. All rights reserved unless a license is added by the owner.
