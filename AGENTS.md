# AGENTS.md: guide for AI coding assistants

Read this first. It tells you what this repo is, where things are, and the rules to keep.

## What this repo is

A **clickable design prototype** of NREL Engine, a toolkit for running ROV (Arena of Valor) tournament broadcasts. It is **not the production app**.

- Screens, step order, wording and behaviour rules are final. Most data is sample or mock data.
- **[SYSTEM-DOC.md](SYSTEM-DOC.md) is the specification.** When it and the prototype disagree, the document wins. When the document is silent, follow the prototype.
- Section 1 of SYSTEM-DOC lists what is mock data and what the real app must do for real (for example: saving to disk, live data from ROV Detect). Do not treat mock behaviour as a requirement.
- Out of scope: Detection Studio (a separate app).

## Read in this order

1. [SYSTEM-DOC.md](SYSTEM-DOC.md): every page, the data model (section 5), import flows (6), name matching (7), local server API (8), design system (9), acceptance checklist (11), Overlay Studio (12). The Thai version, [docs/SYSTEM-DOC.th.md](docs/SYSTEM-DOC.th.md), has the same headings.
2. [docs/CHANGELOG.md](docs/CHANGELOG.md): latest changes, newest first.
3. [docs/INTEGRATION.md](docs/INTEGRATION.md): how Overlay Studio output plugs into the main system (`player.html`, `renderer.js`, events). Written in Thai.
4. [docs/UX-REVIEW.md](docs/UX-REVIEW.md): why the design is the way it is (numbered items, referenced from the changelog). Written in Thai.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Tournament Manager + Match Controller. One file (~2,800 lines, ~310 KB): CSS, HTML, then one `<script>` |
| `studio.html` | Overlay Studio editor (~1,800 lines, ~220 KB). Same single-file layout |
| `renderer.js` | Overlay renderer shared by Studio, `output.html` and `player.html` (exposed as `window.OverlayRenderer`) |
| `output.html`, `player.html` | Clean on-air output for OBS (Browser Source) |
| `server.js` | Local Node server (no dependencies), port 5600: serves files and the `api/...` routes in SYSTEM-DOC section 8 |
| `sw.js`, `web.js` | Web version (GitHub Pages): `sw.js` is a service worker that answers the same `api/...` calls inside the browser (IndexedDB); `web.js` registers it only when the page is not served by `server.js` |
| `pick.ps1`, `start-studio.bat` | Windows-only helpers: native file picker, double-click launcher |
| `asset/` | Hero, item, ban and card pictures (`asset/heroes.json` lists them) |
| `project/program.json` | Sample on-air state used by the player |

The big HTML files are not split into modules. **Find code by searching for these names, not by line number** (line numbers change):

**`index.html`**
- State and navigation: `const S = {`, `const D = ()` (current tournament), `function go(`, `function render(`, `const PAGES = {}`
- One function per page: `PAGES.tours`, `PAGES.dashboard`, `PAGES.match`, `PAGES.newmatch`, `PAGES.matchdetail`, `PAGES.game`, `PAGES.manual`, `PAGES.teams`, `PAGES.teamdetail`, `PAGES.detasset`, `PAGES.ovasset`, `PAGES.settings`, `PAGES.live` (Match Controller)
- UI helpers: `function modal(`, `function closeModal(`, `function toast(`
- Name matching: `const normName` (heroes, items, clips), `const ignKey` (players), `function nearEntry(`, `CLIP_SUFFIX`
- Team / player import: `function openTeamImport(`, `async function teamImportReview(`, `async function readXlsx(`, `function photoSet(`, `function xlsx(` (writes the template), `TEAM_SAMPLE`
- Player photos: `function cropPhoto(` (frame + save 600 × 600), `PHOTO_HINT`
- Mock data (never on air in the real app): `function mockSnap(`, `function sampleTour(`

**`studio.html`** (sections start with `// ----------` comments)
- State: `const S={pages:` ; templates: `const TEMPLATES=` ; first-open dialog: `function startWith(`
- Panels: `function renderStage(`, `function renderIns(` (Properties), `// ---------- layers panel`, `// ---------- element transitions with events` (`EVFX`)
- Colour picker: `// ---------- colour picker`, `function mountInlineCP(`
- Save / load: `async function save(`, `async function boot(`

**`renderer.js`**: `function fxFrames(` (event transitions), `applyAnim`, `resolve` (data binding), exported object at the end of the file.

## Run and check

```
node server.js            # then open http://127.0.0.1:5600/  (Overlay Studio: /studio.html)
```

- Node.js only; there is no `npm install`, no build step and no test suite.
- Hero pictures come from `asset/`. Start with `ROV_PACK="$PWD" node server.js` so the server finds them from the repo folder.
- Other settings: `ROV_STUDIO_PORT` (port), `ROV_TOURS` (tournament folders, default `./tours`, git-ignored).
- Quick syntax check after editing a page script:
  `node -e "const s=require('fs').readFileSync('index.html','utf8');new Function(s.match(/<script>([\s\S]*)<\/script>\s*<\/body>/)[1]);console.log('ok')"`
- Then check in a browser at 1440 × 900 (and 1280 × 800): no console errors, nothing overflows, the flow you changed works end to end. SYSTEM-DOC section 11 is the acceptance checklist.
- On GitHub Pages the app runs through `sw.js`. Test locally with `server.js`.

## Rules to keep

- **Docs move with the UI.** Any change to screens, wording or behaviour updates `SYSTEM-DOC.md` **and** `docs/SYSTEM-DOC.th.md` (keep the headings identical), adds a line to `docs/CHANGELOG.md`, and, for a UX decision, a numbered row in `docs/UX-REVIEW.md`.
- **API changes go in two places:** `server.js` and `sw.js` answer the same `api/...` routes. Change both, and SYSTEM-DOC section 8.
- **Never use `normName` for player names.** It keeps only a–z, so `Kid1` = `Kid2` and every Thai name is the same. Use `ignKey`.
- **Design principles** (SYSTEM-DOC section 1): every button is always visible (nothing appears only on hover, except videos playing); no persistent "not connected" banners; problems are shown where they happen with a way to fix them; review steps change no data until the user confirms; nothing mock ever shows on the real output.
- **On-screen text is English**; dates on screen are written `18 Dec 2026` (exports may use `dd/mm/yyyy`).
- Use the colours, type and components in SYSTEM-DOC section 9 (CSS variables); do not add new colours ad hoc.
- Keep it dependency-free plain HTML/CSS/JS unless the team decides otherwise.
