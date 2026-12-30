# MeHub

Personal execution hub: goals and projects → plan today → tasks, habits, and focus → reflect → review progress.

Phase 1 is a **responsive web app** for a single user, backed by a self-hosted Node server with SQLite on a home machine. No accounts, multi-user, or cloud sync.

## Requirements

- **Node.js 20+** (Apple Silicon macOS is fine)
- npm 10+ (comes with Node)

## Install

```bash
git clone <your-fork-or-this-repo> MeHub
cd MeHub
npm install
npm run build
```

`better-sqlite3` compiles a native addon during install. Xcode Command Line Tools are required on macOS.

## Start

```bash
npm start
```

Then open `http://127.0.0.1:8787` on this machine, or `http://<mac-lan-ip>:8787` from a phone on the same network (or via Tailscale).

### Environment

| Variable | Default | Meaning |
| --- | --- | --- |
| `MEHUB_HOST` | `0.0.0.0` | Bind address. `0.0.0.0` accepts LAN / Tailscale clients. |
| `MEHUB_PORT` | `8787` | HTTP port |
| `MEHUB_DATA_DIR` | `~/.mehub` | Directory for `mehub.sqlite` (outside the repo) |
| `MEHUB_ACCESS_TOKEN` | _(unset)_ | If set, require `Authorization: Bearer <token>` (SSE may pass `?token=`) |

Example:

```bash
export MEHUB_PORT=8787
export MEHUB_DATA_DIR="$HOME/.mehub"
export MEHUB_ACCESS_TOKEN="pick-a-long-random-string"
npm start
```

In the web UI, Settings → save the same access token for this browser.

## Seed (optional)

Default start uses an **empty** database. Demo data:

```bash
npm run seed
```

## Backup and export

- **Backup:** copy `$MEHUB_DATA_DIR/mehub.sqlite` (stop the server or checkpoint WAL first). Restore by copying the file back.
- **Export:** Settings → Export data, or `GET /api/export` — versioned JSON for portability, not a full backup/restore product.

## Run at login (macOS)

See [`scripts/mehub.plist.example`](scripts/mehub.plist.example). Adjust paths, copy to `~/Library/LaunchAgents/com.mehub.server.plist`, then:

```bash
launchctl load ~/Library/LaunchAgents/com.mehub.server.plist
```

## Develop

```bash
npm run build
# terminal A
MEHUB_DATA_DIR=/tmp/mehub-dev npm start
# or for UI hot reload: npm run dev -w @mehub/web (proxies /api to :8787)
```

## Test

```bash
npm test
npm run build && MEHUB_DATA_DIR=/tmp/mehub-e2e MEHUB_PORT=8787 npm start &
npx playwright install chromium
npm run test:e2e
```

## Docs

| Doc | Purpose |
| --- | --- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Layers, data, deployment, MCP extension points |
| [docs/PRD-phase-1.md](docs/PRD-phase-1.md) | Phase 1 product requirements |
| [docs/design/DESIGN-phase-1.md](docs/design/DESIGN-phase-1.md) | Phase 1 UX and Soft Sage mockups |
| [AGENTS.md](AGENTS.md) | Instructions for coding agents |

## Layout

```text
apps/web/          React SPA (Soft Sage)
apps/server/       Hono HTTP + SSE + static UI
packages/core/     Domain commands, queries, metrics
packages/db/       SQLite migrations and repositories
```
