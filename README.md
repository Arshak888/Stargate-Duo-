# Stargate Duo

A self-hosted social gaming platform for friends and communities.

> **Status: early development.** The current repository contains the first web UI, a relational data model, account/session APIs and starter social/room endpoints. It is not yet a complete or production-ready game platform.

## Implemented foundation

- Next.js App Router + TypeScript.
- Responsive dark dashboard and bilingual English/Persian authentication screens.
- Runtime language switching on the authentication screens and RTL/LTR layout.
- PostgreSQL data model for accounts, sessions, friendships, game catalog, rooms, room members, chat messages and invites.
- Password hashing with Node.js scrypt and opaque random session tokens stored as SHA-256 hashes.
- HTTP-only, SameSite=Lax session cookies.
- Registration, login, current-user and logout endpoints.
- Authenticated user search, friend requests, and public room discovery/creation/detail endpoints.
- Redis-backed rate limiting for account and selected API actions.
- Docker Compose services for web, PostgreSQL and Redis; database/cache ports are not published to the host.
- Initial Prisma migration, health endpoint and GitHub Actions CI.

## Not implemented yet

- WebSocket gateway and real-time presence.
- Room joining/invite redemption and live chat delivery.
- Playable game engines, matchmaking and authoritative score validation.
- Admin roles/panel, moderation/report workflows and account recovery.
- Voice/video (WebRTC + TURN).
- Automated backup/restore and domain/TLS provisioning.

## Requirements

- Docker Engine 24+
- Docker Compose v2
- OpenSSL
- Linux VPS recommended

## Install

Run the one-command bootstrap on a Linux VPS with Docker Engine and Compose v2 already installed:

```bash
curl -fsSL https://raw.githubusercontent.com/Arshak888/Stargate-Duo-/main/install.sh | sudo bash
```

The bootstrap clones the repository into `/opt/stargate-duo` (or `STARGATE_DUO_DIR` if set), generates database/cache secrets, asks for the public URL and web port, then starts the containers. For public access, configure a trusted HTTPS reverse proxy and firewall before sharing the service.

The installer creates strong random database and Redis secrets when it creates a new `.env`, asks for the public URL and web port, then builds and starts the stack. For public access, configure a trusted HTTPS reverse proxy and firewall before sharing the service.

## Local development

```bash
npm install
cp .env.example .env
npm run db:generate
npm run dev
```

Set `DATABASE_URL` and `REDIS_URL` in `.env` to reachable PostgreSQL and Redis instances. Apply migrations with `npm run db:dev` during development.

## Useful commands

```bash
docker compose ps
docker compose logs -f web
docker compose down
```

## API overview

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `GET /api/users/search?q=<username>`
- `GET|POST /api/friends/requests`
- `PATCH /api/friends/requests/:requestId` with `{"action":"accept"}` or `{"action":"decline"}`
- `GET|POST /api/rooms`
- `GET /api/rooms/:code`
- `GET /api/health`

## Security notes

Use HTTPS in production. Keep PostgreSQL and Redis private. Do not commit `.env`. Add monitoring, email verification, password reset, stronger abuse controls and a security review before opening registration to the public. Game outcomes must be computed and validated server-side.

## License

Proprietary project. All rights reserved unless a license is added by the owner.
