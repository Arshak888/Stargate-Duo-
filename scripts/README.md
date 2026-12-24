# Installation

From a Linux checkout of this repository:

```bash
cp .env.example .env
bash scripts/install.sh
```

The installer checks Docker and Compose v2, prepares the environment file and starts the web container. It does not yet provision a domain, TLS certificate, database, admin account or realtime services. Those are planned deployment stages; do not expose this early development build as a finished public service.
