# NREL Engine · Design prototype

The finished UX/UI design for **NREL Engine**, a toolkit for running ROV (Arena of Valor) tournament broadcasts. It covers the **Tournament Manager** (teams, matches, results, assets, live Match Controller) and **Overlay Studio** (overlay graphics design).

This repo is a **clickable design prototype**, not the production app. Screens, flows, wording and rules are final; data is sample data.

| | |
| --- | --- |
| 🖥️ **Try the prototype** | https://ditchaphon.github.io/engin-/ |
| 📄 **System document (start here)** | [SYSTEM-DOC.md](SYSTEM-DOC.md) · AI-friendly: [raw](https://raw.githubusercontent.com/ditchaphon/engin-/main/SYSTEM-DOC.md) |
| 🇹🇭 Thai version | [docs/SYSTEM-DOC.th.md](docs/SYSTEM-DOC.th.md) |
| 🤖 Using an AI assistant? | Point it at [AGENTS.md](AGENTS.md) first (Claude Code reads it through `CLAUDE.md`) |
| 🆕 **What changed** | [docs/CHANGELOG.md](docs/CHANGELOG.md) (latest: 14 Dec 2026, player photo framing, file-only import, player-name matching, Overlay Studio fixes) |

## For developers

1. Read [SYSTEM-DOC.md](SYSTEM-DOC.md): every page, data model, import flows, API, design system, problem states and the acceptance checklist.
2. Click through the prototype. Overlay Studio opens from the left menu: **STUDIO › Overlay Studio ↗**.
3. To see what each screen shows when something goes wrong: **Settings › Problem states (Design preview)**.
4. When the document and the prototype disagree, the document wins; when the document is silent, follow the prototype.
5. Coming back later? [docs/CHANGELOG.md](docs/CHANGELOG.md) lists what changed since your last read.

Not in scope: Detection Studio (a separate app, not designed here).

## Run locally

Needs [Node.js](https://nodejs.org). Then:

```
npm install
npm run build
node server.js
```

`npm run dev` starts a hot-reload dev server (http://localhost:5173/) that sends `api/` calls to `node server.js`.

Open http://127.0.0.1:5600/ (or double-click `start-studio.bat` on Windows). Running locally reads real folders on your machine. The web version uses sample data instead.

## What's in this repo

| Path | What it is |
| --- | --- |
| `index.html`, `src/tm/` | Tournament Manager (React + TypeScript) |
| `studio.html`, `src/studio/` | Overlay Studio |
| `output.html`, `player.html`, `src/output/`, `src/player/`, `src/shared/renderer.js` | Clean output for OBS and the shared overlay renderer |
| `server.js`, `pick.ps1`, `start-studio.bat` | Local server: serves the built pages (`dist/`), reads folders, opens the Windows file picker |
| `public/sw.js`, `public/web.js`, `.github/workflows/pages.yml` | Lets the prototype run on GitHub Pages (no server); built and deployed by GitHub Actions |
| `asset/` | Hero, item, ban and card pictures used by the prototype |
| `project/` | Sample on-air state used by the player (`program.json`) |
| `SYSTEM-DOC.md` | System document for developers (English) |
| `docs/SYSTEM-DOC.th.md` | System document (Thai) |
| `docs/INTEGRATION.md` | How Overlay Studio connects to the main system |
| `docs/UX-REVIEW.md` | UX review notes and design rationale |
| `docs/CHANGELOG.md` | What changed, newest first |
| `AGENTS.md`, `CLAUDE.md` | Guide for AI coding assistants: where code lives, how to run, rules to keep |
