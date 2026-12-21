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

The pages are **React + TypeScript, built with Vite** (since 21 Dec 2026). The move is staged: every Tournament Manager page is React (Match Controller included), and so is Overlay Studio (panels, menus, dialogs, colour picker, selection overlay). `legacy.js` files still hold the state, data loading and event handling; the Studio scene on the canvas is drawn by the shared renderer into `#stage`, and the rulers on `<canvas>`.

| File | What it is |
| --- | --- |
| `index.html`, `studio.html`, `player.html`, `output.html` | Vite entry pages (head + `<div id="root">`). Same URLs as before |
| `src/tm/` | Tournament Manager + Match Controller. `main.tsx` (entry), `App.tsx` (sidebar, header, live bar, modal layer, toast), `store.ts` (state `S`, `bump()`, `lib`), `util.ts` (pure helpers), `pages/` (the pages, React components), `ui.tsx` (shared bits: team logo, hero/item chips, option lists, inputs that save on change), `legacy.js` (no pages: data loading, modals, import flows, the Match Controller's transitions, keys, clean output window and clock; ~1,190 lines), `styles.css` |
| `src/studio/` | Overlay Studio. `App.tsx` (the frame), `panels.tsx` (top bar, tools, options bar, scene tabs, Layers, Properties, preview bar), `overlays.tsx` (menus, toast, dialogs, colour picker, selection overlay, text editor), `store.ts` (`lib`, `ui`, `redraw()`), `legacy.js` (state, canvas pointer tools, keys, commands, save / load; ~950 lines), `styles.css` |
| `src/player/main.tsx`, `src/output/main.tsx` | Clean on-air output for OBS (Browser Source / Window Capture). React components |
| `src/shared/renderer.js` | Overlay renderer shared by Studio, output and player (ES module, typed by `renderer.d.ts`). The build also makes `dist/renderer.js`, a plain script that sets `window.OverlayRenderer` for other systems |
| `server.js` | Local Node server (no dependencies), port 5600: serves the built pages from `dist/`, `asset/` and `project/` from the repo folder, and the `api/...` routes in SYSTEM-DOC section 8 |
| `public/sw.js`, `public/web.js` | Web version (GitHub Pages): `sw.js` is a service worker that answers the same `api/...` calls inside the browser (IndexedDB); `web.js` registers it only when the page is not served by `server.js`. Copied as they are into `dist/` |
| `.github/workflows/pages.yml` | Builds and deploys the web version to GitHub Pages (with `asset/` and `project/program.json`) |
| `pick.ps1`, `start-studio.bat` | Windows-only helpers: native file picker, double-click launcher (builds the pages on first start) |
| `asset/` | Hero, item, ban and card pictures (`asset/heroes.json` lists them) |
| `project/program.json` | Sample on-air state used by the player |

**Find code by searching for these names, not by line number** (line numbers change):

**Tournament Manager (`src/tm/`)**
- State: `export const S` in `store.ts`. Change `S`, then call `render()` (legacy.js), which calls `bump()`; React then redraws the shell and the React pages from `S`
- Navigation: `function go(`, `function render(`, `function goBack(`, `function allTours(` (legacy.js); `const D = ()` (current tournament); `PARENT` (util.ts)
- React pages: `REACT_PAGES` in `pages/index.ts` (one file per page in `pages/`, e.g. `Dashboard.tsx`, `Match.tsx`, `TeamDetail.tsx`, `Live.tsx`). A React page has a `Body` and optional header `Actions`; an unknown page shows Match
- Match Controller: `pages/Live.tsx` (`SetupView`, `CtlView`, `Monitor`, `DataView`); transitions `async function runTx(`, `function goAir(`, `function clearAir(`, keys `addEventListener('keydown'`, clean output `function openCleanOutput(` (legacy.js)
- Scene previews: `FrameHost` (Live.tsx) puts an iframe from `function takeFrame(` (legacy.js) first in its element and gives it back with `function parkFrame(`, which keeps it loaded in `#framePark`. React never owns these iframes, so do not render `<iframe>` for scenes in JSX
- Legacy functions that React calls: pages import them from `legacy.js` (the `export { … }` list near the end of the file); the shell uses the `Lib` interface in `store.ts` (`Object.assign(lib, …)`)
- UI helpers: `function modal(`, `function closeModal(`, `function toast(`, `function pop(` (legacy.js)
- Name matching: `const normName` (heroes, items, clips), `const ignKey` (players), `function nearEntry(`, `CLIP_SUFFIX`
- Team / player import: `function openTeamImport(`, `async function teamImportReview(`, `async function readXlsx(`, `function photoSet(`, `function xlsx(` (writes the template), `TEAM_SAMPLE`
- Player photos: `function cropPhoto(` (frame + save 600 × 600), `PHOTO_HINT`
- Mock data (never on air in the real app): `function mockSnap(`, `function sampleTour(`

**Overlay Studio (`src/studio/legacy.js`)** (sections start with `// ----------` comments)
- State: `const S={pages:` ; templates: `const TEMPLATES=` ; first-open dialog: `function startWith(`
- Panels are React (`panels.tsx`: `Properties`/`InsBody`, `LayerTree`, `SceneTabs`, `Tools`, `OptsBar`, `BindCard`, `EvCard`). legacy.js changes the state, then calls `renderIns()`, `renderTree()`, ... which call `redraw('<panel>')`; the panel is built fresh from the state (like innerHTML was), and legacy.js still handles its clicks and typing with listeners on the panel element (`$('#ins').addEventListener(`). What the panels read is in `Object.assign(lib,{` near the end of legacy.js
- Menus, toast, dialogs: legacy.js sets `ui` (store.ts) and calls `redraw('menu' | 'toast' | 'dlg')`; `function openMenu(`, `function popAt(`, `function toast(`, `function showKeys(`, `function canvasDialog(`, `function browseTemplates(`. The components are in `overlays.tsx`
- Canvas: `function renderStage(` (scene, shared renderer), `function renderOverlay(` → `Overlay` in overlays.tsx (selection boxes, handles, guides), `function editText(` → `TextEdit`, `function onCvDown(`; transitions with events: `EVFX`
- Colour picker: `ColorPicker`, `CpInline` (Properties), `ColorPop` (pop-up) in overlays.tsx; legacy.js `function mountInlineCP(`, `function cpInline(`, `function openColor(`
- Renaming scenes / layers: `ui.ren` (store.ts), `RenameBox` in panels.tsx
- Save / load: `async function save(`, `async function boot(`

**`src/shared/renderer.js`**: `function fxFrames(` (event transitions), `applyAnim`, `resolve` (data binding), `export const OverlayRenderer` at the end of the file.

### Adding or changing a page

1. A page is `src/tm/pages/<Name>.tsx`, listed in `REACT_PAGES`. Read state from `S` with `useS()`; to change something, change `S`, then call `render()`. Functions from legacy.js come from its `export { … }` list.
2. Fields that save on `change` (Enter or leaving the field), like the rest of the app, use `ChangeInput` / `SyncInput` from `ui.tsx`; search fields are controlled inputs.
3. Check it in the browser: same look and wording as SYSTEM-DOC, no console errors.

## Run and check

```
npm install               # once
npm run build             # type-check, then build the pages into dist/
ROV_PACK="$PWD" node server.js   # then open http://127.0.0.1:5600/  (Overlay Studio: /studio.html)
```

- `npm run dev`: Vite dev server with hot reload at http://localhost:5173/; it sends `api/` and `tours/` to `server.js` (start that too, port 5600 or `ROV_STUDIO_PORT`).
- `server.js` serves `dist/`; without a build it answers "The pages are not built yet". Rebuild after every change you want to see on port 5600.
- Hero pictures come from `asset/`. Start with `ROV_PACK="$PWD" node server.js` so the server finds them from the repo folder.
- Other settings: `ROV_STUDIO_PORT` (port), `ROV_TOURS` (tournament folders, default `./tours`, git-ignored).
- `npm run typecheck` checks the TypeScript files. `legacy.js` files are not type-checked yet, and they are ES modules (strict mode): no implicit globals, no duplicate function names.
- Then check in a browser at 1440 × 900 (and 1280 × 800): no console errors, nothing overflows, the flow you changed works end to end. SYSTEM-DOC section 11 is the acceptance checklist.
- On GitHub Pages the app runs through `sw.js`. Test locally with `server.js`.

## Rules to keep

- **Docs move with the UI.** Any change to screens, wording or behaviour updates `SYSTEM-DOC.md` **and** `docs/SYSTEM-DOC.th.md` (keep the headings identical), adds a line to `docs/CHANGELOG.md`, and, for a UX decision, a numbered row in `docs/UX-REVIEW.md`.
- **API changes go in two places:** `server.js` and `sw.js` answer the same `api/...` routes. Change both, and SYSTEM-DOC section 8.
- **Never use `normName` for player names.** It keeps only a–z, so `Kid1` = `Kid2` and every Thai name is the same. Use `ignKey`.
- **Design principles** (SYSTEM-DOC section 1): every button is always visible (nothing appears only on hover, except videos playing); no persistent "not connected" banners; problems are shown where they happen with a way to fix them; review steps change no data until the user confirms; nothing mock ever shows on the real output.
- **On-screen text is English**; dates on screen are written `18 Dec 2026` (exports may use `dd/mm/yyyy`).
- Use the colours, type and components in SYSTEM-DOC section 9 (CSS variables); do not add new colours ad hoc.
- **React + TypeScript + Vite** (team decision, 21 Dec 2026). New UI is React components in `.tsx`; do not add new innerHTML pages to `legacy.js`. Keep runtime dependencies to `react` and `react-dom` unless the team decides otherwise; `server.js` stays dependency-free.
- `player.html`, `output.html` and `dist/renderer.js` are used by OBS and other systems: keep their URLs, query parameters and `postMessage` messages unchanged (docs/INTEGRATION.md).
