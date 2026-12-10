# NREL Engine · System Document (for developers)

This document describes the system as designed in the finished prototype (this repo), so developers can build the real app.
Read it alongside the prototype: every screen and behavior described here is taken from it.

- Prototype on the web: https://ditchaphon.github.io/engin-/
- Run locally: `node server.js`, then open http://127.0.0.1:5600/ (or double-click `start-studio.bat`)
- Related documents: [INTEGRATION.md](INTEGRATION.md) (how Overlay Studio connects to the main system), [UX-REVIEW.md](UX-REVIEW.md) (UX review results and design rationale)
- Thai version: [SYSTEM-DOC.th.md](SYSTEM-DOC.th.md)

---

## 1. Scope: what is design, what must be built for real

This prototype is **design work**. The screens, step order, wording and behavior rules in this document are what to build.
Many data sources, however, are mock data. Developers must replace them with the real thing.

| Area | In the prototype | In the real app |
| --- | --- | --- |
| Saving tournament data | Edited in memory only; lost on reload (reads from disk, but never writes back) | Write back to the tournament folder (section 5) on every Save or saved game |
| Winter Cup (Sample) tournament | Generated in code (`sampleTour()`), never saved | Not needed, or a read-only demo |
| Live match data | If Detection Studio sends nothing, mock data is used (`mockSnap()`) | Read real snapshots from ROV Detect only. Never show mock data on air |
| Sample clips in the video picker | If the folder can't be read, 4 animated hero pictures stand in for clips | Show real files only; show an empty state when there are none |
| File list during Import | If the folder can't be read, sample names are used (Aurora, Kael, Sable, Vex, …) | Read the real folder only; show an error if it can't be read |
| Detection / Overlay profiles | Fixed list in code | Read from each app's profile folder |

**Design principles to keep**

1. Every button is always visible. Nothing is hidden until hover (except videos, which play on hover).
2. No persistent "not connected" or "file not found" banners. Use an empty state or a toast instead.
3. Adding a lot of data uses **Import**, and Import always has a **review step before confirming**. Nothing changes until the user confirms.
4. Team edits require **Save** (section 4.4). Asset edits save immediately (shown as "Saved ✓").
5. Button labels are English sentence case and state the result, e.g. "Import 132 videos", "Update 135 heroes + add 3 new".
6. Irreversible actions ask for confirmation and state the consequence, e.g. "stays in old games".

---

## 2. Apps in the system

| App | Prototype file | Role |
| --- | --- | --- |
| **Tournament Manager (TM)** | `index.html` | Data hub: tournaments, teams, matches, game results, asset library, and the **Match Controller** used to run live games |
| **Overlay Studio** | `studio.html` | Opens in its own window. Designs overlay graphics scene by scene and binds them to Detect data |
| **Detection Studio** | (separate app, not in this repo) | Reads the game screen and sends snapshot JSON to TM and the renderer |
| **Output / Player** | `output.html`, `player.html`, `renderer.js` | Display pages for OBS: show only the on-air scene, background per Settings |
| **Local server** | `server.js`, `pick.ps1` | Serves files, reads tournament and asset folders, opens Windows file pickers |
| **Web version** | `sw.js`, `web.js` | Lets the prototype run on GitHub Pages by emulating the API with a Service Worker + IndexedDB |

Relationship: TM owns all data (teams, players, picture and video library). Overlay Studio stores no assets of its own; it receives them from TM through `OverlayRenderer.setAssets(heroes, items)` (see INTEGRATION.md).

---

## 3. TM screen structure

### 3.1 Layout

- **Left sidebar** (inside a tournament): logo, `‹ All tournaments`, then groups
  - TOURNAMENT: Dashboard, Match, Teams
  - GAME: Match Controller
  - ASSETS: Detection Asset, Overlays Asset
  - STUDIO (opens separately): Overlay Studio ↗, Detection Studio ↗ (open a new window)
  - Settings at the bottom
- **Header**: ← button (goes to the parent page, per the `PARENT` table), tournament name in green (`S.tour.name`, truncated with … when long)
- **Live bar**: while a game is live, every page shows a `Live · …` bar with a clock and an "Open controller" button

### 3.2 Page map

```
Tournaments (home, no sidebar)
└─ [open a tournament] ─ Dashboard
                        ├─ Match ─ Create match / Match detail ─ Game detail / Add result manually
                        ├─ Teams ─ Team detail
                        ├─ Match Controller (Create game → Live)
                        ├─ Detection Asset
                        ├─ Overlays Asset
                        └─ Settings
```

| Page (`PAGES.*`) | ← goes back to |
| --- | --- |
| `tours` | — |
| `dashboard`, `match`, `teams`, `live`, `detasset`, `ovasset`, `settings` | — (reached from the sidebar) |
| `newmatch`, `matchdetail`, `manual` | Match |
| `game` | Match detail (if entered from there), otherwise Match |
| `teamdetail` | Teams |

---

## 4. Page details

### 4.1 Tournaments (home)

- Tournament card: logo (or initials from the name, e.g. Winter Cup → **WC**), name (up to 2 lines), start–end date timeline, number of Teams and Matches
- **No status badge** (ONGOING etc.); removed by design
- `···` on a card: menu for that tournament
- Top-right buttons: **Import folder** (add an existing tournament folder; must contain `tournament.json`), **+ New tournament**

### 4.2 Dashboard

Summary boxes: Next match / Live now (click to go to Match Controller), Matches finished, Games saved, Teams

### 4.3 Match

- Filters: All teams, Any picked hero, Any banned hero, Any date, plus an Export button (Excel/CSV of the games in the list)
- Buttons: **Add result manually**, **+ New match**
- Table: Team A, score, Team B, Format (BO3/BO5), Date, Status (Not started / In progress in blue / Finished), Open button and `···`
- Pagination (Previous / 1 / 2 / Next)

### 4.4 Teams and Team detail

**Teams**: team cards (logo or initials, name, ID, number of main players), a + New team card, **Import teams…** button, Show removed switch
Team `···` menu: Edit, Remove (a removed team stays in old games but can't be picked for new matches, and can be restored)

**Team detail**

- Header: logo (click to change), Team name, ID (short name used in matches), summary `5 players · 1 sub · 1 coach · 2W 4L · 33% win rate`, **Import players…** button
- Members are split into 3 groups, each with its own add card
  | Group | Add card | Notes |
  | --- | --- | --- |
  | Main players | Add player | The 5 starters, used in games and stats |
  | Substitutes | Add substitute | Can have an in-game position |
  | Coach | Add coach | No in-game position; the name field is "Nickname"; photo has a gold ring |
- Member card: photo (click to change), In-game name, Real name, **team role** dropdown (Main player / Substitute / Coach, grey) and **in-game position** dropdown (top / jungle / mid / bot / support, green; not shown for Coach), ✕ remove button (asks to confirm)
- Changing the role moves the card to the new group immediately + toast "Kite moved to Substitutes"
- Data order: Main players always first (`sortSquad`), because other parts read the first 5 as the starters

**Saving (Save / Discard)**

- This page edits a **draft copy** of the team (`S.tdraft`); the real data doesn't change yet
- The Save box sits bottom-right and sticks to the bottom edge while scrolling
  - No changes: shows only `✓ All changes saved`
  - Changes: orange dot `Unsaved changes` + **Discard** and **Save changes** buttons
- Save: checks for duplicate IDs; if the ID changed, updates the ID in all matches; drops empty cards (no name, real name or photo); toast "Saved"
- Leaving the page without saving: asks "Leave without saving?" with Cancel / Discard changes
- Exception: Remove team and Restore team take effect immediately (after a confirm)

### 4.5 Match Controller (`live`)

1. **Create game**: choose a match (unfinished only), swap Blue/Red sides, choose the scenes to use (the last set is remembered); the start button always sticks to the bottom of the page
2. **Live**: Detection status (read from Detection Studio's `detect_status.json`), Scenes list (switches scene automatically when real data reports the game phase), Live data for all 10 players, **Clean output** = a window showing only the on-air scene for OBS to capture (can choose which display to open full screen)
3. **End of game**: Winner (auto-filled from the MVP badge if Detect saw the Summary screen), Duration; if several match ids were seen, the user picks one
   - Save → saves the game (section 5.4) and goes to Match detail
   - Close without saving → kept as an autosave for that game; reopening the same game offers to restore it
   - Keep playing → closes the dialog

### 4.6 Detection Asset

Picture groups used by Detect: Ban 30x30, Pick 45x45, Items 32x32, Digits 12x18. Each group shows Folders and Pictures; Detection profile selector at the top.

### 4.7 Overlays Asset

Library of pictures and videos used by overlays, organized in **bundles**, e.g. Default heroes (132), Hero cards (131), Items (116)

- Top: Overlay Studio profile + status "Overlay Studio uses this profile"
- Bundle list: name, count, `···` menu (Duplicate bundle, Delete bundle), **+ New bundle** button
- Inside a bundle: Bundle name, type (HEROES / ITEMS), search box, filter All / No image / No video, List / Grid toggle
- Buttons: **+ Add hero** (secondary, one at a time) and **Import…** (primary, many at once)
- List table: **Picture | Name | Video | ×**
  - Picture: click to change; ▶ badge if it has a video
  - Name + "Detected as" (the name Detect uses, if different from the display name)
  - Video: `+ Video` (muted, brightens on hover) or a file chip ▶ `airi_pick.webm ▾` → menu Play preview / Replace… / Remove video
  - × removes the entry (asks to confirm; files on disk are not deleted)
- Grid: picture card, name, video chip (long names truncated with …)
- Empty bundle: large "Import a folder" box + Import… button
- **Picture and video are separate slots**: an Overlay Studio layer set to Video uses the video, a layer set to Picture uses the picture; a Video layer with no clip falls back to the picture
- Several variants per hero (e.g. a Pick video and a Win video): create several bundles and let each layer choose its bundle

**Add / Replace video window (one at a time)**

- Left: preview frame playing the selected clip. Right: list of clips in the folder whose name belongs to this hero (name, type, duration, thumbnail plays on hover)
- Bottom: `Folder: Hero videos (test) · Change…`, **Choose a file…** button, Cancel, Add video / Replace
- Folder used: the last one chosen → the folder of a clip already in the bundle → the default folder
- No clips for this hero: empty state "No clips named aoi_… in this folder"; the Add button is disabled

### 4.8 Settings

Output: background of the Output window and Canvas size (1920×1080 etc., or Custom 320–7680 px). Open windows update immediately.

### 4.9 Overlay Studio (`studio.html`)

A separate window for designing overlay graphics one **scene** at a time (e.g. Draft pick, In-game, Summary). Each scene has **layers** that can be bound to Detect data.
Opened from TM: sidebar → Overlay Studio ↗ (`studio.html?tour=<id>`). Each tournament has its own overlay project.
Full details are in section 12. Layout file format and renderer: see INTEGRATION.md.

---

## 5. Data model

### 5.1 Tournament folder

Default `Documents\NREL Tournaments\<tournament>\`

```
tournament.json   tournament info
teams.json        Team[]
series.json       Series[] (matches)
games\*.json      Game (one file per game)
assets\           logos, player photos
```

**Some field names on disk differ from the app.** When reading, the prototype maps them in `mapTour()` and `mapGame()`. The real app must write back using the on-disk names.

| In the app | On disk |
| --- | --- |
| `Series.a`, `Series.b`, `Series.bo` | `team_a`, `team_b`, `best_of` |
| `Tournament.created`, `detProfile`, `ovProfile` | `created_at`, `detect_profile`, `overlay_profile` |
| `Game.blue`, `Game.red` | `blue_team`, `red_team` (or `blue.team`); game file name `<blue>_vs_<red>_game<n>.json` |
| `Player.k/d/a`, `ench` | `kda.kills/deaths/assists`, `enchantment` |
| `Member.squad` | **Not in the files yet**; must be added (missing = `main`) |

### 5.2 Tournament

```js
{ id, name, game: 'ROV', start: 'YYYY-MM-DD', end: 'YYYY-MM-DD', logo, created,
  detProfile, ovProfile }          // Detection / Overlay profile this tournament uses
```

### 5.3 Team and Member

```js
Team   { tag, id, name, color, logo, logoPath, removed: false, members: Member[] }
Member { ign, name, role, squad, photo }
```

| Field | Values | Notes |
| --- | --- | --- |
| `tag` / `id` | e.g. `BAC` | ID shown in matches; must be unique within the tournament |
| `squad` | `main` \| `sub` \| `coach` | missing = `main` |
| `role` | `top` \| `jungle` \| `mid` \| `bot` \| `support` \| `''` | always `''` for Coach |
| `members` order | main → sub → coach | the first 5 main players are the in-game starters |

### 5.4 Series (match) and Game

```js
Series { id, a, b, bo: 3 | 5, date, removed }      // a, b = Team.tag
Game   { id, sid, n, blue, red, win, dur: 'mm:ss', date, edited,
         bans:    { blue: [4 heroes], red: [4 heroes] },
         players: { blue: Player[5], red: Player[5] } }
Player { role, name, hero, k, d, a, gold, score, spell, ench, items: [6] }
```

- Match status is computed from games: no games = Not started; fewer than `ceil(bo/2)` wins = In progress; reached = Finished
- `edited: true` when a result was edited by hand (shows the "edited by hand" label)

### 5.5 Overlay bundle

```js
Bundle { name, kind: 'heroes' | 'items', entries: Entry[] }
Entry  { key, label, image, video }    // key = name Detect uses, label = display name
```

`image` and `video` are file paths (separate slots, independent of each other). In the real Overlays Studio app, a hero has `portrait`, `video` and `model` slots.

---

## 6. Import flows

Every import has 2 steps: **1 · Choose / paste data → 2 · Review**, and the confirm button states how many items will change.

### 6.1 Asset import (Overlays Asset → Import…)

1. Choose one or more folders (`+ Add another folder`, × to remove). Pictures and videos may be in the same folder or separate ones.
2. The system reads `.png .jpg .jpeg .webp` and `.webm .mp4 .mov` files and **groups them by name**: `Aleister.png` + `aleister_pick.webm` = one group
3. Review step
   - Summary chips: `✓ N heroes matched`, `N new or unknown names`
   - **New or unknown names**: each group says whether it has a picture / video / picture + video, and has a dropdown
     - `Use for <hero> (suggested)` when the name is close to an existing hero (section 7.2), with an orange note "Looks like …"
     - `+ Add as new hero` (default when the group has a picture)
     - `Skip` (default when it has only clips and isn't close to anyone, e.g. `tournament_opener.webm`)
     - The user can pick any other hero manually
   - Heroes that already have a picture or video: **Replace them** / **Keep what they have**
   - `Matched heroes (N)` expands the list of matches (real thumbnails / clips play on hover)
   - Buttons: Back / Cancel / `Update 135 heroes + add 3 new`
4. If a hero has several clips, prefer `_pick`, then `_intro`, then others
5. After import, the video folder is remembered for the Add/Replace video window

### 6.2 Team / player import (Teams → Import teams…, Team detail → Import players…)

1. Paste rows from Excel / Google Sheets (tab-separated or CSV), with or without a header row
   - Teams page: `Team ID, Team name, In-game name, Real name, Position, Role`
   - Team detail: `In-game name, Real name, Position, Role`
   - Buttons **Paste a sample**, **Download template** (CSV)
   - Player photos (optional): a folder of photos named by in-game name, e.g. `Raiden.png`
2. Review step: grouped by team; each row has a checkbox, photo, name, team role, position and result
   - `New` / `Updates` (name already in the team → update, no duplicate) / `New team` label
   - Orange row = needs checking: unknown Role or Position (position set to `top (default)`), missing name, or missing Team ID (the last two can't be imported)
   - Button `Import 10 members and 1 team`
3. From Team detail: results go into the draft copy; the user must press Save changes (toast says "press Save to keep them")

---

## 7. Name-matching rules

### 7.1 Comparing names (`normName`)

Lowercase, strip everything that isn't a letter: `Kil Groth`, `kil_groth`, `KilGroth` → `kilgroth`
Clip names have their suffix removed via `CLIP_SUFFIX`: `_pick`, `_intro`, `_idle_loop`, `_loop`, `_showcase`, `_anim`, `_clip`

### 7.2 Close names (`nearEntry`)

- Uses edit distance (Levenshtein) between normalized names
- Suggests only when the name is ≥ 4 characters and the distance is ≤ `max(1, floor(length / 4))`
- Never suggests a hero that already received a file of the same type in this import (a misspelled picture can still go to a hero that has no picture in this batch)
- Ambiguous names (e.g. `flowbornadc`, close to both Flowborn ADC F and M) get no guess

### 7.3 Accepted words in team import

| Column | Understood as |
| --- | --- |
| Position | top, dsl, clash → top · jungle, jg, jung, jungler → jungle · mid, middle → mid · bot, adc, carry, abyssal, farm lane → bot · support, sup, roam, roamer → support |
| Role | main, main player, starter, player, (empty) → Main player · sub, substitute, reserve, bench → Substitute · coach, head coach, analyst → Coach |

---

## 8. Local server API (`server.js`, port 5600, `ROV_STUDIO_PORT`)

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/tm/tours` | GET | Tournaments from the tournament folder, with teams, series, games |
| `/api/tm/addtour` | POST `{path}` | Add a tournament folder that contains `tournament.json` |
| `/api/tm/file?t=&p=` | GET | Image inside a tournament folder (logos, player photos) |
| `/api/tm/heroes` | GET | Hero and item names and picture folders |
| `/api/tm/pic?kind=&f=` | GET | Hero/item picture by kind (icon, pick, ban, card, item) |
| `/api/tm/ls?path=&ext=` | GET | Folder and file listing (used by import and the in-app folder picker) |
| `/api/tm/media?p=` | GET | Video or picture file the user chose (only .webm .mp4 .mov .png .jpg .webp) |
| `/api/tm/pick` | POST `{kind, title, start, ext}` | Opens the Windows file/folder picker (`pick.ps1`) |
| `/api/tm/reveal` | POST `{path}` | Opens the tournament folder in File Explorer |
| `/api/tm/detect` | GET | Detection Studio status (scenes, profile) from `NREL/control/detect_status.json` |
| `/api/project`, `/api/tours`, `/api/snapshot`, `/api/asset`, `/api/convert`, `/api/ffmpeg`, `/api/program` | — | Used by Overlay Studio and the player; see INTEGRATION.md |

**Needed in the real app**: routes that write tournament data (teams, series, games, tournament) and asset bundles to disk. The prototype has none.
**Security**: in the prototype, `/api/tm/media` reads any file on the machine by extension. The real app should restrict it to folders the user has chosen.

---

## 9. Design system

### 9.1 Colors (CSS variables)

| Token | Value | Used for |
| --- | --- | --- |
| `--bg` | `#232323` | Page background |
| `--side` | `#161616` | Sidebar |
| `--panel` | `#1b1b1b` | Boxes, header |
| `--card` | `#2a2a2a` | Cards |
| `--field` / `--line` | `#3a3a3a` | Inputs, lines |
| `--ink` | `#f2f2f2` | Primary text |
| `--mute` | `#a8a8a8` | Secondary text |
| `--acc` | `#d2ff6a` | Accent (primary buttons, in-game position, tournament name) |
| `--accInk` | `#141414` | Text on the accent color |
| `--red` | `#ff5a5a` | Delete, danger |
| `--live` | `#e5383f` | Live status |
| `--blue` / `--redt` | `#9cc3ff` / `#ffa3ae` | Blue / Red side |
| Warning orange | `#f3c26b` on `#2a2213` | Unsaved changes, rows needing review, Looks like … |

### 9.2 Typography

`"Segoe UI", system-ui, sans-serif` · tournament name 22–32 px (clamp) weight 800 · h2 22 px weight 800 sentence case · buttons weight 700, never all caps · overlays use Barlow Condensed and Kanit

### 9.3 Components

| Component | Use |
| --- | --- |
| `pri` button (green) | The one primary action per area, e.g. Import…, Save changes, Next |
| `ghost` / `line` button | Secondary actions, e.g. Cancel, Back, + Add hero |
| `txt` button | Inline links, e.g. Change…, Remove logo |
| Grey × icon | Remove an item (red on hover) |
| Modal (`wide` for review steps) | Title, `1 · … → 2 · …` for multi-step flows; footer: Back on the left, Cancel + primary on the right |
| Confirm | Question as title, consequence as text, confirm button names the action (red if dangerous) |
| Pop menu (`···`, chip ▾) | Command list; dangerous commands last, after a divider |
| Toast | Short result after an action, e.g. "120 videos imported" |
| Seg (button group) | Choose 1 of several, e.g. List/Grid, Replace/Keep |
| Summary chip (`vsum`) | Counts on review steps: green = fine, orange = needs review |
| Pill select | Dropdowns on player cards (role grey, position green) |

---

## 10. Open issues

| Issue | Status |
| --- | --- |
| Naming of "Templates" in Overlay Studio | Not decided |
| Hiding `+ Video` on each row | Not decided (currently shown muted) |
| Narrow screens (< ~600 px) | Overlays table scrolls slightly sideways; "Saved ✓" overlaps the bundle type label (acceptable for desktop) |
| `Ban.png` in the icon folder | Proposed as a new hero during import; the user must choose Skip |
| Tablet testing and testing with real users | Not done yet (see UX-REVIEW.md) |

---

## 11. Acceptance checklist

- [ ] Edit a team and reload the app: data is kept after Save and gone after Discard
- [ ] Leaving a team page with unsaved changes asks first
- [ ] Import assets from the ICON 300x300 + Hero videos (test) folders: 131 heroes matched; misspelled clip (`amil_pick`) goes to Amily
- [ ] Import teams with the sample: team DRG with 7 members (5 main, 1 sub, 1 coach); bad rows shown orange
- [ ] Games saved from Match Controller use the first 5 main players of each team
- [ ] No mock data appears on the real Output screen
- [ ] No review step changes data before the user confirms
- [ ] Overlay Studio: after Save and reopen, all scenes and layers are back; Preview (Tab) matches the Output window pixel for pixel

---

## 12. Overlay Studio (details)

### 12.1 Layout

```
┌ Top bar ─ Ov <tournament> · File Edit Help · <project name> ······· ● Sample data · Preview · Save ┐
├ Toolbar ─ tools (left) · tool options / align / Smart guides · Zoom (right) ──────────────────────┤
├ Layers ─┬─ scene tabs  [+] ──────────────────────────────┬─ Properties ──────────────────────────┤
│ Search  │                                                 │ (changes with the selection)          │
│ tree    │   Canvas + rulers                               │                                       │
│ ⧉ ⎘ 🗑  │                                                 │                                       │
└─────────┴─────────────────────────────────────────────────┴───────────────────────────────────────┘
```

- Left and right columns can be resized by dragging (divider "Drag to resize"); sizes are remembered (`localStorage` key `rovStudio.ui3`)
- **Top bar**
  - Data source pill: `Sample data` (grey dot, no game, shows sample data), `Live data` (green dot, receiving from Detect), `File · <file name>` (previewing a snapshot file; click for "Stop using file")
  - **Preview** (Tab): shows the scene as it will look on air with all tools hidden; a bottom bar picks the scene, shows the data source, and has Play animation (Space); Esc returns
  - **Save** (Ctrl+S): shows `Saved` (disabled) when there is nothing to save
- **First open (empty project)**: the **Choose scenes** window opens; several templates can be picked (Selected column on the right); buttons Skip / Create

### 12.2 Menus

| Menu | Items |
| --- | --- |
| File | New scene… · Save (Ctrl+S) · Open… (Ctrl+O) · Export… (Ctrl+E) · Preview with File… · Revert |
| Edit | Undo (Ctrl+Z) · Redo (Ctrl+Shift+Z) · Cut · Copy · Paste · Duplicate (Ctrl+J) · Delete (Del) · Select all (Ctrl+A) · Deselect (Ctrl+D) |
| Help | Keyboard shortcuts… (?) · Quick start |

### 12.3 Scenes (tabs above the canvas)

- Each tab is one scene, matching the scenes Match Controller puts on air (defaults for a new tournament: Draft pick, In-game, Summary, Player stat, Player Key)
- Double-click a name to rename, drag tabs to reorder, × closes a scene, `+` = New scene (opens the template window)
- **Template** (New scene window): category tabs All / Draft pick / In-game / Summary / …, search box, preview cards
  | Template | Category |
  | --- | --- |
  | Blank scene (1920 × 1080) | — |
  | League lower third | Draft pick |
  | Bottom player cards | Draft pick |
  | Side player cards | Draft pick |
  | In-game top bar | In-game |
  | Summary board | Summary |
  | Player stat card | Player stat |
  | Key players | Player Key |
- Adding a template in code: an entry `{id, name, cat, build}` in `studio.html` (templates section)
- Nothing selected: Properties shows **Scene** (name) and **Size** (button opening Canvas size: 320–4096 × 180–2160 px)

### 12.4 Tools (toolbar)

| Tool | Shortcut | Use |
| --- | --- | --- |
| Move | V | Click selects a group · double-click goes inside a group · Ctrl+click selects one layer · Alt+drag copies · Shift adds to selection |
| Rectangle | U / M | Drag to draw · Shift = square · single click = default size |
| Ellipse | O | Drag to draw · Shift = circle |
| Text | T | Click or drag, then type · Enter finishes |
| Image / Video | Ctrl+Shift+P (Place) | Drag a box, then choose a file, or drop picture/video files straight onto the canvas |
| Progress bar | — | Drag to draw, then set Properties › Data › Use for: Bar fill |
| Hand | H / hold Space | Pan the canvas |
| Zoom | Z | Click to zoom in · Alt+click to zoom out |

**Options bar (right of the tools)** with Move:
- **Auto-select**: `Group` (click selects the whole group) / `Layer` (click selects one layer)
- **Align** (when something is selected): left, center, right, top, middle, bottom (1 item = relative to the canvas or its group); with ≥ 3 items, Distribute horizontally / vertically
- **Smart guides** (Ctrl+U): alignment guides while dragging (hold Ctrl while dragging to turn them off temporarily)
- **Zoom**: −, percentage field (editable), +, Fit on screen (Ctrl+0)

### 12.5 Layers (left column)

- Search box filters layer names; the layer count shows in the header
- Each row: type icon, name (double-click to rename), eye (hide/show), lock (can't be selected on the canvas); **always visible, not only on hover**
- Groups collapse/expand; drag to reorder
- Bottom buttons: New group (Ctrl+G), Duplicate (Ctrl+J), Delete

### 12.6 Properties (right column)

Header: type icon, layer name, eye, lock, followed by collapsible sections (collapsed state is remembered)

| Section | Fields | Applies to |
| --- | --- | --- |
| Transform | X, Y, W, H (chain button = Keep proportions), Rotate °, Scale % · drag a number to adjust (Shift = ×10) | All layers |
| Appearance | Opacity %, Stroke px + color, Fill/Color, Drop shadow (color, Blur, Y) | All types except group |
| Character | Text, Font (Barlow Condensed by default), Weight, Size, Tracking, Left/Center/Right, All caps, Installed font, Load font file… | Text |
| Image / Video | Choose/Replace…, File, Scaling Fit/Fill, Loop (muted) for video | Image, Video, Rectangle with a picture |
| Bar | Fill when no data (%) | Progress bar |
| Data | Data binding cards (12.7), + Add data button | All layers |
| Animation | Event cards (12.8), Pulse + Cycle (s) | Single layer |

- Multiple layers selected: shows "N layers selected" + combined Transform (differing values show "Mixed") + Animation
- **Color picker**: Hue/Saturation, Brightness, Alpha, Hex, Pick from screen, reset to original, **My colors** (saved frequently used colors, removable with an always-visible ×)

### 12.7 Data binding (Data)

Each layer can have several binding cards. One card = "data → what it's used for"

| Field | Options |
| --- | --- |
| Data | Groups Player / Team / Draft / Bans / Match / Custom (table below) |
| Player | Blue 1–5, Red 1–5 (when player data is chosen) |
| Team | Blue / Red (when team data is chosen) |
| JSON key | When Custom is chosen: type a key, e.g. `tournament.name` |
| Use for | Text · Show / hide · Bar fill · Image · Opacity |
| Show when | Has a value · Is empty · Yes · No · Is… · Is not… · Contains… (hidden when Use for = Opacity) |

| Group | Keys |
| --- | --- |
| Player | name, hero, hero_display, kda, kda.kills/deaths/assists, kills, deaths, assists, gold, alive, respawn_timer, is_active, is_next, pick_state, rating, damage_dealt, damage_taken, teamfight_participation, items[0–5] |
| Team | name, score, kills, gold |
| Draft | seconds_remaining, action, enabled, timer_estimated, active_players, next_players |
| Bans | banned_heroes[0–7] |
| Match | match.time, match.duration_seconds, scene, phase, match_id, tournament.name, match.title |

- Bound text supports a format: `{0}` = the value, e.g. `Game {0}`
- Use for: Image with hero/item data → pulls the picture from TM's Overlays Asset library (bundle per profile)
- Show / hide hides a layer when there's no data, e.g. hide a player frame until the hero is picked

### 12.8 Animation (Events)

- Quick-entry **presets**: Fade in, From left, From right, From top, From bottom, Scale up, Pop
- **Events** (cards per layer, in order; ▶ plays the event on the canvas, 🗑 removes it)
  | Field | Options |
  | --- | --- |
  | Event | When scene starts · When scene ends · When value changes · When value is empty · When other value changes · When other value is empty |
  | Watch layer | For "other …" events: the layer to watch |
  | Play | In · Out · Out → In |
  | Transition | Fade · Slide · Pop · Scale · Wipe · Blur (Slide/Wipe have a direction) |
- Example: hero name changes (When value changes) → Out → In with Slide
- Space plays the scene's animation; Play button in the Preview bar

### 12.9 Saving and files

| Command | Result |
| --- | --- |
| Save | Writes `project.json` via `/api/project` (per tournament: `tours/<id>/project.json`) and keeps a backup in the browser (`rovStudio.project`). If disk write fails: "Saved in this browser only…" |
| Open… | Opens a project file |
| Export… | Downloads `overlay-layout.json` (`format: "rov-overlay-layout"`) for the main system |
| Preview with File… | Previews with a Detect snapshot file instead of live data |
| Revert | Returns to the last saved state |

- TM reads the scene list from this project for Create game (after Save in Studio, TM's list updates)
- Output / player render with the same `renderer.js` as Studio, so they match the design pixel for pixel

### 12.10 Keyboard shortcuts (Help › Keyboard shortcuts…)

| Group | Keys |
| --- | --- |
| Tools | V Move · U/M Rectangle · O Ellipse · T Text · Ctrl+Shift+P Place · H or hold Space Hand · Z Zoom |
| Select | Click = group/layer per Auto-select · Double-click = enter group · Ctrl+click = one layer · Shift+click = add · Ctrl+A all · Ctrl+D / Esc deselect · Ctrl+Shift+I inverse |
| Move / size | Arrows 1 px · Shift+arrows 10 px · Alt+drag copies · Shift+drag handle keeps proportions · Alt+drag handle from center · hold Ctrl = no smart guides |
| Edit | Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y · Ctrl+C/X/V (paste images from other apps) · Ctrl+J · Del · Ctrl+G / Ctrl+Shift+G · Ctrl+] / Ctrl+[ · Ctrl+Shift+] / Ctrl+Shift+[ |
| View | Tab Preview · Space play animation · Ctrl+0 Fit · Ctrl++ / Ctrl+− zoom · Ctrl+U Smart guides · Ctrl+S Save |
