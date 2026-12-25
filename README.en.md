# BestNav Dashboard

A modern NAS navigation and system monitoring dashboard. Built with React + Node.js and deployed via Docker, supporting mainstream NAS devices and soft routers.

English | [简体中文](README.md)

## Features

- **System monitoring**: CPU / memory / load / uptime / temperature / network traffic
- **Docker container management**: status, resource usage, start / stop / restart
- **Service monitoring**: health checks, SSL certificate expiry alerts, port scanning, WOL wake-on-LAN
- **Storage**: disk usage overview
- **Network info**: public / private IP, ISP, geolocation
- **Weather**: real-time weather + 3-day forecast (QWeather API supported)
- **Visitor analytics**: visit records and trends
- **Bookmarks / countdown / notes / token usage / stocks** and other extension cards
- **Personalization**: gradient backgrounds + custom image upload + image carousel, dark / light themes, Chinese / English UI

## Quick Start (Docker)

```bash
docker compose up -d
```

Open `http://NAS-IP:8080`, default account `admin`, password `admin123` (**change it immediately**).

> Custom port: `PORT=9000 docker compose up -d`

## Why Docker

BestNav's Docker management relies on `docker.sock`, and system monitoring reads the host's `/proc` and disk information. **Docker is therefore required** — every NAS platform is deployed via Docker; no native non-Docker packages are provided.

## NAS Platform Deployment

The generic [`docker-compose.yml`](docker-compose.yml) works on all platforms. Below are the data directory conventions for each platform — copy the matching compose file to your NAS and run it.

### fnOS (Feiniu)

fnOS includes the [`fpk-project/`](fpk-project/best-nav) packaging structure; install it via the fnOS App Center, or deploy with the generic Docker method.

### Synology (DSM 7+ Container Manager)

Use [`deploy/synology/docker-compose.yml`](deploy/synology/docker-compose.yml), data stored at `/volume1/docker/bestnav/data`:

```bash
# SSH into Synology first
sudo mkdir -p /volume1/docker/bestnav
cd /volume1/docker/bestnav
# Upload deploy/synology/docker-compose.yml to this directory
sudo docker compose up -d
```

You can also paste the compose content in "Container Manager → Project" to create it.

### QNAP (Container Station)

Use [`deploy/qnap/docker-compose.yml`](deploy/qnap/docker-compose.yml), data stored at `/share/Container/bestnav/data`. Create it in Container Station "Applications", or via SSH:

```bash
mkdir -p /share/Container/bestnav
cd /share/Container/bestnav
# Upload deploy/qnap/docker-compose.yml
docker compose up -d
```

### UGREEN UGOS Pro (Docker Management)

Use [`deploy/ugreen/docker-compose.yml`](deploy/ugreen/docker-compose.yml), data stored at `/ugreen/docker/bestnav/data`:

```bash
mkdir -p /ugreen/docker/bestnav
cd /ugreen/docker/bestnav
# Upload deploy/ugreen/docker-compose.yml
docker compose up -d
```

### Soft Routers (OpenWrt / iStoreOS, arm64 / x86_64)

Use [`deploy/router/docker-compose.yml`](deploy/router/docker-compose.yml). Requires at least 512 MB RAM (1 GB+ recommended); ARMv7 and low-memory routers are not supported.

```bash
mkdir -p /mnt/sata1/bestnav   # persistent directory, adjust to your storage
cd /mnt/sata1/bestnav
docker compose up -d
```

> If Docker is not installed on the router: search "Docker" in the iStoreOS app store, or install `dockerd` and `docker-compose` on OpenWrt.

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `8080` | External HTTP port (compose mapping) |
| `ENABLE_HTTPS` | `false` | Set to `true` to enable HTTPS (requires certificates) |
| `CORS_ORIGINS` | empty | Allowed origins for public deployments, comma-separated |
| `QWEATHER_KEY` | empty | QWeather API key (free tier: 1000 calls/day) |
| `TZ` | `Asia/Shanghai` | Time zone |
| `DATA_DIR` | `/app/data` | Data directory (inside the container) |

## Enabling HTTPS

1. Prepare certificate files `cert.pem` and `key.pem`
2. Edit `docker-compose.yml`:
   - Uncomment the `443` port mapping
   - Uncomment the certificate mount `- ./ssl:/etc/nginx/ssl:ro`
   - Set `ENABLE_HTTPS=true`
3. `docker compose up -d`

HTTP will automatically redirect (301) to HTTPS.

## Volume Mounts

| Host path | Container path | Purpose |
|---|---|---|
| (named volume) `best-nav-data` | `/app/data` | Persistent data: accounts, config, uploaded images, logs, backups |
| `/var/run/docker.sock` | same | Docker container management (**read/write required**) |
| `/proc` | `/host-proc` (ro) | Host CPU / memory / network / temperature |
| `/` | `/host-disk` (ro) | Disk usage, hostname |

> Without `/proc` and `/` mounts, system monitoring falls back to container-local data; other features are unaffected.

## Password Reset

```bash
docker exec -it best-nav node /app/server/reset-password.js
```

## Project Structure

```
bestnav/
├── src/                 # Frontend source (React + TypeScript + Vite)
├── server/              # Backend source (Node.js + Express), authoritative copy
├── public/              # Frontend static assets
├── nginx/               # nginx config (HTTP by default / HTTPS optional)
│   ├── nginx.conf
│   ├── nginx-https.conf
│   └── locations.conf
├── scripts/
│   ├── start.sh         # Container entrypoint
│   └── build-multiarch.sh  # Multi-arch image build
├── deploy/              # Per-platform NAS deployment configs
├── fpk-project/         # fnOS packaging structure
├── .github/             # CI and Issue / PR templates
├── Dockerfile           # Multi-stage build
├── docker-compose.yml   # Generic deployment
├── eslint.config.js     # ESLint config
├── CONTRIBUTING.md      # Contributing guide
├── CHANGELOG.md         # Changelog
└── package.json         # Frontend dependencies
```

## Development

```bash
npm install            # frontend dependencies
cd server && npm install  # backend dependencies
npm run dev            # frontend dev server (:3000, proxies /api to :3001)
cd server && npm run dev  # backend dev server (:3001)

npm run lint           # ESLint (0 errors required)
npm test               # frontend unit tests (Vitest)
npm run build          # type check + frontend build
```

## Building Multi-Arch Images

```bash
scripts/build-multiarch.sh
```

Builds and pushes `linux/amd64` + `linux/arm64` images (run `docker buildx create --use` first).

## Pro Edition

This repository is the open-source edition of BestNav (Node.js implementation, MIT license), suited for lightweight self-hosting. The official **BestNav Pro** offers a fuller feature set (Go backend + React frontend, single-image deployment, aimed at power users and teams).

### Open Source vs. Pro

| Capability | Open Source (this repo) | Pro |
|---|---|---|
| UI templates | Classic style | Seven templates: Classic / Magazine / Minimal Mist (free); Console / Desktop / Components / Aurora (Pro) |
| Navigation & search | Bookmarks, search | NavPack (15 official curated packs, 527 sites) one-click import, 12-category aggregate search, custom API sources (Pro) |
| Docker management | Container start/stop & status | Container monitoring (15s refresh), batch start/stop, streaming logs, web terminal |
| System monitoring | Basic monitoring | Real-time charts & history trends, threshold alerts with multi-channel notifications |
| Productivity toolbox | — | 8 modules, 50+ engines (PDF / image / OCR / document conversion / AI photo editing) + open API |
| Multi-user | Single admin | Admin / member / guest RBAC, login device management, live config sync |
| Backup & integrations | Local backup | WebDAV remote backup, 17 native third-party integrations (Jellyfin / Emby / Immich / qBittorrent / Transmission / Aria2 / Home Assistant, etc.) |

The official full edition also includes an AI relay (aggregate multiple provider accounts into an OpenAI-compatible endpoint with automatic fallback and a token usage dashboard — included in the base edition).

### Get Pro

- Website: <https://nav.bestu.top>
- Pro guide: <https://nav.bestu.top/pro/>
- Deployment docs: <https://nav.bestu.top/docs/install>

> Pro is a commercial closed-source component. After subscribing you receive a license key; paste it into the panel to unlock Pro — existing data stays intact. Licenses are bound to the device hardware fingerprint. This open-source edition can be deployed and modified independently and does not rely on the Pro license service.

## License

[MIT License](LICENSE)
