# NREL Engine · System Document (for developers)

This document describes the system as designed in the finished prototype (this repo), so developers can build the real app.
Read it alongside the prototype: every screen and behavior described here is taken from it.

- Prototype on the web: https://ditchaphon.github.io/engin-/
- Run locally: `npm install`, `npm run build`, then `node server.js` and open http://127.0.0.1:5600/ (or double-click `start-studio.bat`, which builds on first start)
- Built with React + TypeScript (Vite). The move is staged: every Tournament Manager page, the Match Controller included, is React, and so is Overlay Studio (panels, menus, dialogs, colour picker, selection handles and text editing on the canvas); only the scene on the canvas (drawn by the shared overlay renderer) and the rulers (drawn on a canvas) are drawn outside React. Screens and behaviour are unchanged
- Related documents: [INTEGRATION.md](docs/INTEGRATION.md) (how Overlay Studio connects to the main system), [UX-REVIEW.md](docs/UX-REVIEW.md) (UX review results and design rationale), [CHANGELOG.md](docs/CHANGELOG.md) (what changed, newest first)
- Last updated: 21 Dec 2026
- Thai version: [SYSTEM-DOC.th.md](docs/SYSTEM-DOC.th.md)

---

## 1. Scope: what is design, what must be built for real

This prototype is **design work**. The screens, step order, wording and behavior rules in this document are what to build.
Many data sources, however, are mock data. Developers must replace them with the real thing.

| Area | In the prototype | In the real app |
| --- | --- | --- |
| Saving tournament data | Edited in memory only; lost on reload (reads from disk, but never writes back) | Write back to the tournament folder (section 5) on every Save or saved game |
| Winter Cup (Sample) tournament | Generated in code (`sampleTour()`), never saved. Its 10 overlay scenes (`buildSampleOverlay`) come in and go out with layer animations, to show Output playing them | Not needed, or a read-only demo |
| Live match data | If Detection Studio sends nothing, mock data is used (`mockSnap()`) | Read real snapshots from ROV Detect only. Never show mock data on air, except **Test data**, which the user turns on in the Match Controller (4.5) |
| Sample clips in the video picker | If the folder can't be read, 4 animated hero pictures stand in for clips | Show real files only; show an empty state when there are none |
| File list during Import | If the folder can't be read, sample names are used (Aurora, Kael, Sable, Vex, …) | Read the real folder only; show an error if it can't be read |
| Detection / Overlay profiles | Fixed list in code | Read from each app's profile folder |

**Design principles to keep**

1. Every button is always visible. Nothing is hidden until hover (except videos, which play on hover).
2. No persistent "not connected" or "file not found" banners. When a real problem happens, show it where it happens with a way to fix it (section 4.10).
3. Adding a lot of data uses **Import**, and Import always has a **review step before confirming**. Nothing changes until the user confirms.
4. Team edits require **Save** (section 4.4). Asset edits save immediately (shown as "Saved ✓").
5. Button labels are English sentence case and state the result, e.g. "Import 132 videos", "Update 135 heroes + add 3 new".
6. Irreversible actions ask for confirmation and state the consequence, e.g. "stays in old games".

---

## 2. Apps in the system

| App | Prototype file | Role |
| --- | --- | --- |
| **Tournament Manager (TM)** | `index.html` (`src/tm/`) | Data hub: tournaments, teams, matches, game results, asset library, and the **Match Controller** used to run live games |
| **Overlay Studio** | `studio.html` (`src/studio/`) | Opens in its own window. Designs overlay graphics scene by scene and binds them to Detect data |
| **Detection Studio** | (separate app, not in this repo) | Reads the game screen and sends snapshot JSON to TM and the renderer |
| **Output / Player** | `output.html`, `player.html` (`src/output/`, `src/player/`), `renderer.js` (`src/shared/`) | Display pages for OBS: show only the on-air scene, background per Settings |
| **Local server** | `server.js`, `pick.ps1` | Serves the built pages (`dist/`) and the `asset/` and `project/` files, reads tournament and asset folders, opens Windows file pickers |
| **Web version** | `public/sw.js`, `public/web.js` | Lets the prototype run on GitHub Pages by emulating the API with a Service Worker + IndexedDB. Built and deployed by `.github/workflows/pages.yml` |

Relationship: TM owns all data (teams, players, picture and video library). Overlay Studio stores no assets of its own; it receives them from TM through `OverlayRenderer.setAssets(heroes, items)` (see [INTEGRATION.md](docs/INTEGRATION.md)).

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
- **Responsive**: designed for 1440 × 900 and 1280 × 800, and also works on tablets and phones
  - ≤ 1100 px: the Detection steps wrap onto a second line; in the Match Controller the Scenes dock takes a full row above the other two docks
  - ≤ 900 px: the sidebar becomes a drawer opened by **☰** in the header (closes on a page pick, a click outside, or Esc); the page uses the full width
  - ≤ 640 px: one column. Preview and Output stack (the arrow points down), and so do the docks; Settings rows stack; team cards are two per row; the live bar shows only the dot and **Open controller**; on the Tournaments header, **Import folder** and **New tournament** show only their icons (name on hover); wide tables scroll sideways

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

- Header: "Your tournaments" + count; a Search box appears when there are 6 or more tournaments
- Cards are split into **Now & upcoming** and **Finished** (by end date)
- Tournament card: logo (or initials from the name, e.g. Winter Cup → **WC**), name (up to 2 lines), start–end date timeline, number of Teams and Matches
- **No status badge** (ONGOING etc.); removed by design
- `···` on a card: Open · Edit · Show in folder · Remove from list (confirm: "Its files stay in <folder>"; toast "Removed from list – files kept")
- Top-right buttons: **Import folder** (add an existing tournament folder; must contain `tournament.json`), **+ New tournament**
- No tournaments: empty state "No tournaments yet" with the same two buttons

**New tournament / Edit tournament dialog**

| Field | Notes |
| --- | --- |
| Name | Required; Create stays disabled until it has text |
| Start, End | Date pickers |
| Save in | New only: folder + **Change…**; hint below shows the result, e.g. "Saved to Documents\NREL Tournaments\Winter Cup" |

Buttons: Cancel / **Create** (opens the new tournament, toast "Tournament created") or **Save** when editing.

### 4.2 Dashboard

- Title row: **Export data** (disabled with no games) → downloads `<tournament> - rankings.xlsx` with 3 sheets (Team, Player, Hero ranking)
- Summary row
  | Box | Content |
  | --- | --- |
  | Next match | Teams + date, **Set up game** (→ Match Controller). Live game: "● Live now", Game n, **Open controller**. All finished: "Every match is finished" + **+ New match** |
  | Matches | finished / total |
  | Games | saved |
  | Teams | in this tournament |
- Tabs **Team ranking / Player ranking / Hero ranking** + Search box
  | Tab | Columns | Order |
  | --- | --- | --- |
  | Team ranking | #, Team, Games, W, L, WR, Kills/g, Deaths/g, Gold/g | Win rate, then wins |
  | Player ranking | #, Player, Team, Role, Games, WR, K/D/A, KDA, Score, Most played | Average score |
  | Hero ranking | #, Hero, Picks, Win rate, Bans (top 15) | Picks, then bans |
- Hero ranking has a **Full table** switch: all heroes with Σ, W, L, WR, %T (picked in % of games), Blue picks, Blue WR, Red picks, Red WR, Bans, Blue bans, Red bans; click a header to sort. The header row stays visible while the table scrolls. Blue and red columns get a light side tint and a coloured header; the numbers stay in the normal text colour (red numbers read as "bad")
- No games yet: "No saved games yet. Rankings fill in after the first game is saved." + **Create a game**

### 4.3 Match

- Filters: All teams, Any picked hero, Any banned hero, Any date (or Custom range…), **Clear all**, and an Export button (Excel/CSV of the games in the list)
- Buttons: **Add result manually**, **+ New match**
- Table: Team A, score, Team B, Format (BO3/BO5), Date (`18 Dec 2026`, click the header to change the order), Status (Not started / In progress in blue / Finished), Open button and `···` (Remove match / Restore match; a removed match is hidden but its games stay in the rankings)
- Pagination (Previous / 1 / 2 / Next)

#### 4.3.1 Create match (`newmatch`)

- Fields: **Team A** VS **Team B** (logo next to each; options read `FS · FullSense`, ID then full name), **Best of** 1 / 3 / 5 / 7 (default 3), **Start date** (date picker, with the date written out next to it, e.g. `9 Dec 2026`)
- Red notes under the form: "Choose two different teams." (buttons disabled) · "This match already exists. Create opens it instead of making a second one." (same teams, date and format)
- Buttons: **Create & set up game 1** (→ Create game in Match Controller) / **Create only** (→ Match detail, toast "Match created")
- Fewer than 2 teams: "Add at least two teams first." + **Go to Teams**

#### 4.3.2 Match detail (`matchdetail`)

- Title: `BAC vs HN` + status chip (● Live · Game n / Finished / In progress / Not started)
- Actions: live → **● Open controller**; not finished → **Add game by hand** + **Set up game n ›** (disabled with the tooltip "Another game is live" while another game runs); finished → none
- `···`: Edit match · Remove match / Restore match
- Scoreboard: both logos, score `2 – 0`, the losing side dimmed once finished; under it `BO3 · First to 2 wins · 2 Dec 2026`
- **Games** table: Game, Blue, Red, Draft (hero icons of all 10 picks; each side in its own tinted box with a blue / red left edge, `vs` between them), Winner (+ "edited" tag), Time. A game without a winner shows "Unfinished" / "Not counted". Click a row → Game detail
- No games: "No games played yet."
- **Edit match** dialog: Best of (`BO3 · first to 2`; locked once a game is played, with the note "The format is locked because N games have been played."), Date; Cancel / Save

#### 4.3.3 Game detail (`game`)

- Title: `BAC vs HN · Game 1` + "edited by hand" tag when edited; **Edit all fields** (→ 4.3.4); `···` → Delete game (confirm "… is deleted for good. Rankings change.")
- Summary line: winner · duration · date · BO
- Two boxes (Blue, Red), the winner marked **Won**, ban icons in the box header
- Table: role (Top / Jungle / Mid / Bot / Support), Player, Hero (icon + name), K/D/A, Gold (`7.1k`), Score, Spell and Ench. (only when any player has them), Items (icons)

#### 4.3.4 Add result manually / Edit all fields (`manual`)

One form for both: entering a game by hand, and correcting a saved game.

- **Cancel** and **Save game** sit in a save bar fixed to the bottom-right, the same place as Save changes on Team detail. The bar's text says what saving does (`Not saved yet` / `Changes mark this game "edited by hand"`)
- Top box
  | Field | Add manually | Edit all fields |
  | --- | --- | --- |
  | Match | Dropdown of matches | Locked 🔒 ("cannot be moved") |
  | Game | Numbered automatically 🔒 | 🔒 |
  | Sides | BLUE team ⇄ RED team (swap moves players and bans too) | same |
  | Winner | Dropdown (Choose…) | Locked 🔒 (read from the game) |
  | Duration | `mm:ss` | Locked 🔒 |
  | Date | Date picker | Date picker |
- One box per side: **Bans** (4 hero search fields), then 5 rows with Role, Name (pre-filled from the team's main players), Hero, K, D, A, Gold, Score, Spell, Ench., Items (6 item search fields in 2 rows of 3, so the table fits a 1440 px screen without scrolling sideways)
- Hero, ban and item fields are **search fields**: type to filter the list. Hero and ban fields show the hero icon. A name that isn't in the list is refused (toast `"Xyz" is not in the hero list`) and the field goes back to its old value. A saved value is always shown as it is, even if it isn't in the list (it must never show as "—" and get lost on save)
- Save without a winner: toast "Choose the winner"
- Saved games are marked `edited` ("edited by hand"). Toasts: "Game 3 saved" / 'Game updated – marked "edited by hand"'
- No match exists: "Create a match first." + **+ New match**

### 4.4 Teams and Team detail

**Teams**: team cards (logo or initials, name, ID, number of main players), a **+ New team** card, **Import teams…** button, **Show removed (N)** switch (only when a team was removed)

- Click a card → Team detail
- Team `···` menu: **Remove** (confirm: the team stays in old games but can't be picked for new matches; can be restored). A removed team's menu has only **Restore**. There is no Edit item: clicking the card opens the team
- **+ New team**: opens an empty Team detail as a **draft**; the team is not in the list yet
  - Team name field is focused (placeholder "Team name"); ID placeholder "e.g. DRG"
  - ID is suggested from the name as the user types (Dragon Gate → `DG`, Bacon → `BAC`, or `BAC2` if taken) until the user edits the ID; IDs are upper case
  - Save box: orange dot `New team · not created yet` + **Cancel** (back to Teams, nothing kept) and **Create team** (disabled until name and ID are filled)
  - Create team: checks the ID isn't taken ("That ID is taken"), drops empty member cards, adds the team, stays on its page, toast "Dragon Gate created"
  - Leaving after typing anything: "Leave without saving?" "The new team Dragon Gate is not created yet." Cancel / Discard team. Leaving an untouched draft asks nothing
- No team has a window of its own: all team editing happens on Team detail

**Team detail**

- Header: logo (click to change), Team name, ID (short name used in matches), summary `5 players · 1 sub · 1 coach · 2W 4L · 33% win rate`, **Import players…** button
- Members are split into 3 groups, each with its own add card
  | Group | Add card | Notes |
  | --- | --- | --- |
  | Main players | Add player | The 5 starters, used in games and stats |
  | Substitutes | Add substitute | Can have an in-game position |
  | Coach | Add coach | No in-game position; the name field is "Nickname"; photo has a gold ring |
- **Player photo spec**: square, **600 × 600 px or larger**, PNG / JPG / WebP, face in the middle (head and shoulders). Shown wherever a photo can be added. Pictures that are not square are shown from their upper part (`background-position: 50% 20%`), where faces usually are
- **Adding a photo on a member card** opens **Frame the photo**: a 280 px square with a round guide (as on the card); drag to move, slider or mouse wheel to zoom (1–4×); a small preview of the card circle; the file name and size; a warning when the picture is under 512 px. **Use photo** saves a 600 × 600 picture (PNG stays PNG for transparency, others JPEG 90 %). **Choose another…** picks a different file. A tall picture starts framed near the top
- Member card: photo (click to change), In-game name, Real name, **team role** dropdown (Main player / Substitute / Coach, grey) and **in-game position** dropdown (Top / Jungle / Mid / Bot / Support, green; not shown for Coach), ✕ remove button (asks to confirm)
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

Two states: **Create game** (no game running) and **Live** (a game is running).

**Create game**

- The three parts are numbered: **1 Choose the match**, **2 Check the sides**, **3 Scenes**
- Left column **1 Choose the match** (unfinished only): both teams, current score, `Game n · BO3`; **+ New match** below
- Right box for the chosen match
  - Autosave found: banner "This game has an autosave at mm:ss." **Restore** / **Start fresh**
  - `Game 3 · BO3 · first to 2 wins · 18 Dec 2026`
  - Side cards **Blue side** / **Red side**: logo, ID, full name, wins in this match; **⇄ Swap** between them. Default: team A is Blue in odd games, Red in even games
  - **Scenes** `· 4 of 5 selected` + `Overlay project <name> Change ↻` (↻ = get the latest scenes). Scene cards show a live thumbnail; click to turn on/off ("Click a scene to turn it on or off for this game.")
  - No scenes yet: "No scenes yet · 1 Design and save scenes in Overlay Studio · 2 Import them here · 3 Pick the ones for this game" + **Import from Overlay Studio**
  - **Choose an Overlay Studio project** dialog: list of projects + **+ Add scenes from a file…**
  - **Create game n** (large, disabled with no scenes selected)
- No unfinished match: "No matches waiting" + **+ New match**

**Live: header**

- `BAC vs HN`, `Game 3 · BO3 · 18 Dec 2026 · 12:48 (clock) · ● Detecting / Waiting for detection / No data for N s · [Test data] · Autosaved 4s ago` (a copy is saved every 10 s)
- **Test data** (button after the detection state): sends the made-up game of the Live data tab (heroes, bans, kills, gold, items, game time) to every scene, the Clean output window and OBS, so the output can be checked with full data before ROV Detect runs. Off whenever the app starts. While on: the button reads **Stop test data** and a banner "**Test data is on air.** The output shows a made-up game (heroes, kills, gold, items) until detection connects or you stop it." with **Stop test data**. It stops by itself when detection connects (toast "Detection connected – test data stopped, the real game is on air"), and it cannot be turned on while detection is live (title "Detection is sending the real game"). Stopping it clears the made-up values from every output
- **Game clock** runs only while a scene is on air: it stays at `00:00` until the first **Output**, pauses on **Clear output**, and carries on from the same time on the next Output. Autosave keeps counting while nothing is on air
- The header (with On air status and **End & save**) stays at the top while the page scrolls
- The Scenes box follows OBS Studio Mode (Preview | Output ▶ | Output, then the Scenes · Scene transitions · Controls docks) and fits on screen at 1280 × 800, so nothing is pinned to the bottom of the window
- On-air status: `On air · <scene>` or `Nothing on air`; **End & save** button
- **End & save** looks like a normal outline button (red on hover) and waits for detection to reach the Summary step (tooltip "Detection has not seen the Summary screen yet"). Clicked before that, it asks first: "End & save before the Summary screen?" (the winner is not filled in; Cancel / **End & save**), then opens the dialog as usual. A toast says "Summary detected – End & save is unlocked". It stays unlocked for the rest of the game. If the detection profile has no Summary scene, it is never locked
- If the open Detection / Overlay Studio profile differs from the tournament's: banner "Detection has X open, this tournament uses Y." **Switch**
- Tabs **Controller** / **Live data**

**Controller tab**

| Area | Content |
| --- | --- |
| Detection | **Shows Detection Studio's status; detection is started and stopped in Detection Studio itself**, not here. A full-width bar above Scenes: title on the left, the steps in a row joined by a line, the status on the right. **Status only: no buttons.** Status (from Detection Studio's live file, checked every second): **● Detecting** (the file was written in the last 5 s and shows a game screen) · **Waiting for Detection Studio** (not seen in this game yet; open it from the sidebar) · red **No data for N s** (it was sending and stopped; N counts up). Steps from Detection Studio (default: Ban / Pick → Gameplay (Battle Stats) → Summary) always follow its `scene` (no AUTO switch, steps cannot be clicked): current step "Detecting now" ("Waiting for data" while no data, nothing before the first data), done steps ✓. When Detection Studio first sends in a game, the team names and players are sent to it (toast "Detection connected – team names and players sent"; "Detection is back" after a gap). How the names reach Detection Studio is still open (section 10) |
| Layout | Like OBS Studio Mode: **Preview** on the left, an arrow → in the middle, **Output** on the right (side by side, up to 1040 px wide together); under them three docks: **Scenes** · **Scene transitions** · **Controls**. At 1440 × 900 and 1280 × 800 the monitors and docks fit on screen together. Below 1100 px the Scenes dock takes a full row; below 640 px everything stacks |
| Monitors | Preview and Output share the width either side of the arrow. Preview shows the scene's finished frame (no intro animation); Output plays the intro. **PREVIEW** / **OUTPUT** (shows "OUTPUT · ON AIR" in red when live), both render the real scene. The labels and scene name are always drawn above the scene |
| Scenes dock | Left dock, like OBS's Scenes list: one row per selected scene (no thumbnails), two columns, key number **1–9** in front, scrolls when the list is long. Click = load into Preview (with the transition that scene comes in with); **double-click** = load and put on air. The Preview row has a green bar and **Preview** tag, the on-air row a red bar and **On air** tag. A scene with its own In / Out shows a small grey tag after its name (e.g. `Draft pick  Stinger / Fade`) |
| Output ▶ (Controls dock) | At the top of the Controls dock, like OBS's Transition button. Ready: accent green (`--acc`, dark text) `Output ▶`, the In of the Preview scene (`Fade`) and **Space**; puts Preview on air. When Preview is the scene on air: solid red (`--live`, white text, pulsing white dot) `● On air · Clear Esc` takes it off. Red is used only while on air. If Clean output isn't running, it opens full screen first. |
| Scene transitions dock | Middle dock, like OBS's Scene Transitions dock, but **each scene has an In (how it comes in) and an Out (how it goes out)**, played on that scene's own layer, so a take looks like graphics going out and coming in, not a whole-screen scene change. **For**: **All scenes** (the In / Out every scene uses) · **<Preview scene> only** (that scene's own In / Out, like OBS's Transition override; disabled with no Preview). A scene without its own shows "Uses All scenes (…)." and **Give <scene> its own** (starts from a copy of All scenes); one with its own shows the settings and **Use All scenes** (removes it). Own settings are kept by scene name in this browser (`nrelTxScenes`) for every game. Top to bottom: **For** (full width), **Order** (below), then a framed box for one side: **In · <style> | Out · <style>** tabs (text with a green underline on the side being edited), under them the style list (dropdown) with **Properties** beside it; last the summary line (which also shows each side's length). **Properties** opens a dialog like OBS's "Properties for …": title `Properties for 'In: Fade'` and All scenes / <scene> only; a preview of the take with these settings and the Order, between two letters, **A** (red) and **B** (green): each play goes from the letter on screen to the other one (A → B, then B → A, …), so it never cuts back to A first; it plays on opening (after a short look at A), after every change and with **Preview transition**; the style list, **Duration** (a field showing `400 ms` with ▲ ▼ buttons, 50 ms a step, 50–10000; "None" for Cut, the cut point for Stinger) **Scene animation** (how the scene's own animation from Overlay Studio — its "When scene starts" / "When scene ends" events and keyframes — lines up with this side's transition. In: **With the transition** · **After the transition** (default: the transition plays first, then the scene's own animation; until then its layers wait in the first frame of their animation) · **Instead of it** (a scene with its own animation comes in with that alone, at once; a scene without one uses the transition). Out: **Before the transition** (the exit plays first, the transition starts when it ends) · **With the transition** · **Instead of it** (a layer with no "When scene ends" event goes out with its "When scene starts" animation played out). Default: **With the transition**), **Offset** (ms, ▲ ▼ 50 ms a step, −5000–5000; In: moves the scene's animation later (+) or earlier (−) against the transition; Out: moves the transition; hidden with Instead of it) and a line that says the timing in words, e.g. "The scene's animation starts 150 ms after the transition starts; the transition takes 400 ms."; in the preview a white bar under each letter stands for the scene's animation and plays at that time; and the style's settings. While the scene on air leaves, the scene coming in stays hidden. A top layer that looks the same in both scenes (same place, size, look and data, layers inside included, e.g. a Scoreboard in two scenes) stays still: it plays neither its exit nor its entrance, and with Out, then In the old layer goes only once the new one is on screen, so it never blinks. Such a take plays no In or Out transition (they move a whole scene, shared layers included): both sides play as Instead of it. With Instead of it the scene coming in shows from the first frame of its animation. Data that changes while a scene comes in or goes out (ROV Detect, the clock) is drawn once that animation has played, so it never cuts the animation short; **Defaults** (resets the settings of this style, Duration and Scene animation included), **Preview transition**, **Cancel** (or Esc, or a click outside: nothing is saved) and **OK** (saves). While it is open the controller keys (1–9, Space, Esc to clear) do nothing. Styles: **Cut** · **Fade** · **Fade to colour** (Colour picker, default black; Out: the screen fades to the colour, which stays until the next scene comes in; In: the screen starts at the colour, which fades away) · **Slide** (Direction ← ↑ ↓ →: In comes from that side moving that way, Out leaves that way) · **Wipe** (Shape: an edge moving → ← ↓ ↑, ◯ circle from the centre, ◎ circle from the edges; **Softness** 0–100) · **Luma wipe** (OBS's Luma Wipe: **Pattern** list with OBS's 34 names, from Barndoor to Zigzag, with a small picture; dark parts first; **Invert** Dark first / Bright first; **Softness** 0–100. The patterns are drawn by the app, not OBS's pictures) · **Stinger** (Video file, Cut at ms: the scene appears / goes at the cut point). **Order** (under For, belongs to the scene coming in): **Out, then In** (default: the scene on air plays its Out and its own exit — its "When scene ends" events, or its intro backwards — to the end, up to 5 s, then the new scene comes in, so nothing new shows before the old scene is gone) · **Together** (both at once: the layers of the old scene go out while those of the new one come in). A summary line reads `In Fade 400 ms · Out Slide 300 ms · Out, then In`. A take uses the new scene's In and Order and the on-air scene's Out. The same plays on the Output monitor, the Clean output window and OBS (one shared player, `src/shared/transitions.ts`); the settings travel in the `take` message. Taking another scene before a take ends starts the new one cleanly |
| Controls dock | Right dock, like OBS's Controls: **Output ▶** (above) and the **Clean output ▾** chip (below). To take the scene off air: **Output ▶** while it reads `On air · Clear` (when Preview is the scene on air), or **Esc** at any time |
| Clean output ▾ | In the Controls dock. Chip `Clean output · Window / Display 2` or `Clean output off`. Popover (opens upward): Running / Not running, **Show as** In a window / Full screen, **Monitor** (full screen), **OBS URL** with **Copy** (only when served by `server.js`, not in the web version), size · background · **Change** (→ Settings), **Start clean output / Stop** |

**Clean output** = `output.html`, a separate window ("NREL Engine – Clean output") that shows only the on-air scene for OBS Window Capture. Background and size come from Settings. If the browser blocks the window: toast "allow pop-ups for this page".

**OBS URL** = `output.html?remote=1` (e.g. `http://127.0.0.1:5600/output.html?remote=1`): add it to OBS once as a Browser Source at the Clean output size. It shows the same scenes as Output, with every TAKE and transition, without the Clean output window being open, and its background is always see-through. It gets the messages through `server.js` (`/api/onair`), so it works on this computer only. When OBS (re)connects it first shows what is on air; when `server.js` restarts, the Match Controller sends the on-air state again within 5 seconds. Copy: toast "OBS URL copied".

**Live data tab** (refreshes every second)

- Stat strip: Scene, Phase, Game clock, Draft action, Draft timer, Acting (players picking now), Winner (MVP badge)
- Kills and gold bar: Blue kills vs Red kills, team gold
- One table per side + ban icons: role, Player (from the team's roster), Hero (or "picking"), K/D/A, Gold, Status (alive / dead with respawn seconds), Items
- Footer: "Read from Detection Studio · <match id> · updated hh:mm:ss"

**End & save game n** (dialog)

- **Detected matches** (only when several match ids were seen): radio list with "seen at mm:ss", the last marked "latest"
- **Winner**: two big buttons, Blue side (blue border) and Red side (red border), each with the team logo, `BLUE SIDE` / `RED SIDE` and the ID. The chosen one fills with its side colour and shows a **Winner** label. Filled from the MVP badge when Detect saw the Summary screen ("Filled in from the MVP badge. Check it before saving."), otherwise "Detection didn't see the Summary screen. Choose the winner."
- **Duration** (mm:ss, editable)
- Buttons: **Close without saving** (red text, confirm; kept as an autosave that Create game offers to restore) · **Keep playing** · **Save game** (disabled until a winner is chosen)
- Save: the game is written with the first 5 main players of each team, detection stops, → Match detail, toast "Game 3 saved – BAC wins"

### 4.6 Detection Asset

Pictures Detect compares against, organized in bundles (e.g. Ban 30x30, Pick 45x45, Items 32x32, Digits 12x18).

**Linked to ROV Detect**: the bundles are ROV Detect's asset groups in `config/<profile>.json` (`asset_groups`), and the Detection profile picker lists the profile files in `config/` (not `roster.json` / `capture.json`).
- ROV Detect's folder (the one with `config/project.json`) is found from `ROV_DETECT`, else the project Detection Studio last reported, else `rovdetect/` in the NREL Engine client folder. The line under the title shows the folder; without it a **ROV Detect not found** chip says the page shows sample bundles and saves nothing (always so in the web version)
- Every change is written into that profile at once (Saved ✓): name, ID, type (`image` / `glyphs`), compare size, empty-slot names, folders. Scenes, regions and settings in the file are kept. Before the first change of a run, the file is copied to `backup/<date-time>/config/`
- Pictures are the image files in the bundle's folders (subfolders too when the group is recursive). **+ Add pictures** writes the picture into the group's capture folder (`capture_dir`); deleting moves the file to `backup/<date-time>/deleted/`
- ROV Detect reads its profile when it opens it: reopen the profile in ROV Detect to use the changes

- Top bar (one box): **Detection profile** picker | bundle tabs in a row (name, picture count, `···` Duplicate bundle / Delete bundle — confirm: picture files stay on disk) | **+ New bundle**. The bundle's settings and pictures fill the width below
- Bundle box: **Bundle name**, "Saved ✓" (saves immediately)
- **Advanced** (collapsed, summary shows `id · type · size`)
  | Field | Hint |
  | --- | --- |
  | ID | The key Detection uses |
  | Type | Pictures or a digit font |
  | Compare size | Pictures are shrunk to this |
  | Empty-slot names | Names that mean "nothing here" (e.g. None, Empty) |
- **Folders**: **+ Add folder**; each folder shows its name, full path, picture count, **Open**, **Remove**
- **Pictures · N**: Search pictures, **+ Add pictures** (copied into the bundle), folder filter tabs (All / per folder) when there are several folders
- Near-duplicate names are flagged ⚠ ("close to …"); the **⚠ N may be duplicates** button filters to them

### 4.7 Overlays Asset

Library of pictures and videos used by overlays, organized in **bundles**, e.g. Default heroes (132), Hero cards (131), Items (116)

- Top bar (one box): **Overlay Studio profile** picker | bundle tabs in a row (name, count, `···` Duplicate bundle / Delete bundle) | **+ New bundle**. No status when the open Overlay Studio already uses the profile; otherwise an orange "Overlay Studio has X open" chip + **Use X** at the right end. The bundle fills the width below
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
- **Saved to disk on every change** (Saved ✓), one file per Overlay Studio profile: `Documents/NREL Tournaments/Overlay assets/<profile>.json` (`ROV_OV_ASSETS` moves it; the web version keeps it in the browser). It holds the bundles, names and picture / video paths, not the media files. A profile never saved starts from the pictures that ship with the app. If the write fails, a message says so and the changes stay until reload

**Add / Replace video window (one at a time)**

- Left: preview frame playing the selected clip. Right: list of clips in the folder whose name belongs to this hero (name, type, duration, thumbnail plays on hover)
- Bottom: `Folder: Hero videos (test) · Change…`, **Choose a file…** button, Cancel, Add video / Replace
- Folder used: the last one chosen → the folder of a clip already in the bundle → the default folder
- No clips for this hero: empty state "No clips named aoi_… in this folder"; the Add button is disabled

### 4.8 Settings

**Output**: how the Clean output window looks to OBS (started and stopped in Match Controller).

| Setting | Options |
| --- | --- |
| Background | **Black** (plain; fine for full-screen graphics or a Luma Key) · **Magenta** (add a Color Key filter in OBS) · **Transparent** (turn on "Allow transparency" in OBS Window Capture). The hint under the buttons explains the selected one |
| Canvas size | 1920 × 1080 · 1280 × 720 · 2560 × 1440 · Custom (W × H, 320–7680 px). "Match your OBS canvas" |

The open Clean output window updates right away.

**Problem states** (Design preview): switches that show each problem state in the prototype; see 4.10. Not part of the real app.

### 4.9 Overlay Studio (`studio.html`)

A separate window for designing overlay graphics one **scene** at a time (e.g. Draft pick, In-game, Summary). Each scene has **layers** that can be bound to Detect data.
Opened from TM: sidebar → Overlay Studio ↗ (`studio.html?tour=<id>`). Each tournament has its own overlay project.
Full details are in section 12. Layout file format and renderer: see [INTEGRATION.md](docs/INTEGRATION.md).


### 4.10 Problem states

What each screen shows when something goes wrong. Rules:

- The problem is shown **where it happens**, at the moment it happens, never as a page-wide banner ahead of time
- It says **what happened, why it may have happened, and what to do**, with the fix as a button
- **Nothing the user did is lost**: edits stay on screen, a live game keeps running, files on disk are never deleted

To review them in the prototype: **Settings › Problem states (Design preview)**. Each switch turns one state on, and **Go to page ›** opens the page that shows it. The switches are remembered in the browser; turn them off to get back to normal. They are design only: the real app shows these states when the real problem happens.

| Problem | Where | What the user sees | Actions |
| --- | --- | --- | --- |
| Tournament folder missing (moved, renamed, drive not connected) | Tournaments | Section **Can't open** with a red card: name, "Folder not found", reason, the old path | **Locate folder…** (picker; folder must have `tournament.json`) · **Remove from list** (confirm; nothing on disk changes) |
| Imported folder isn't a tournament | Tournaments › Import folder | Dialog "This folder isn't a tournament": no `tournament.json` in `<path>`; any other reason from the server shown in a red box | Cancel · **New tournament** · **Choose another folder…** |
| Can't save to disk (read-only folder, disk full) | Team detail › Save | Save box turns red: `Couldn't save · the folder is read-only` (full text on hover). The edits stay on screen | **Discard** · **Try again** |
| Can't save to disk | Match Controller › End & save | Red box in the dialog: "Couldn't save game n. … The game is still running and its autosave is kept, so nothing is lost." | Close without saving · Keep playing · **Try again** |
| Asset file moved or deleted | Overlays Asset | Picture: red dashed tile with **!** (tooltip "File not found: <path> · click to choose another"). Video chip: red with **!**. Filter **⚠ Missing files N** | Click the picture to choose another · video chip menu › Replace… / Remove video |
| Videos folder missing | Add / Replace video | Footer `Folder: Hero videos · not found`; list "Can't open <folder>. It may have been moved or renamed."; preview "Folder not found"; Add disabled | **Change…** (another folder) · **Choose a file…** |
| Import folder has nothing to import | Overlays Asset › Import… › step 2 | Box "No pictures or videos found": which folders, and the supported file types. Next is disabled | **‹ Back** (choose other folders) · Cancel |
| Detection stops sending (Detection Studio closed or crashed, game not on screen) | Match Controller, live | Header: red dot "No data for N s" (seconds since Detection Studio last wrote). Detection box: status in red, current step "Waiting for data"; scenes stay as they are. Back to Detecting by itself when data comes back | None here: reopen Detection Studio (sidebar) |

Already in the prototype elsewhere:

| Problem | What the user sees |
| --- | --- |
| Detection Studio not found (Detection Studio ↗, sidebar) | Dialog "Can't find Detection Studio" with where it usually is · Not now / **Choose file…** (remembered) |
| Browser blocks the Clean output window | Toast "The browser blocked the clean output window – allow pop-ups for this page" |
| Overlay Studio can't write to disk | Toast "Saved in this browser only. Run start-studio.bat to save to disk, or use Export." |
| Team ID already used | Toast "That ID is taken"; Save / Create team does nothing |

Not designed yet (the developer decides, following the rules above): a corrupt `tournament.json` or game file, the snapshot file from Detect being unreadable, Overlay Studio project file missing.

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

Every import has 2 steps: **1 · Choose the data (folders, or a file) → 2 · Review**, and the confirm button states how many items will change.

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

1. **Add file** (step `1 · Add file → 2 · Check`), with or without a header row. Rows come only from a file; there is no paste box and no sample:
   - A large drop area: `Drop the .xlsx or .csv file here` · **Upload file…** · **Download template**. It highlights while a file is dragged over it
   - Accepts the filled-in template or any sheet as `.xlsx` (the first sheet is read) or `.csv`
   - After reading: the area shows the file name and `9 rows read`, with **Change…** and × (remove). **Next: check** is disabled until a file with rows is loaded
   - To fix a row, fix it in the spreadsheet and upload again
   - Teams page: `Team ID, Team name, In-game name, Real name, Position, Role`
   - Team detail: `In-game name, Real name, Position, Role`
   - **Download template** gives `.xlsx`, so Thai names open correctly in Excel
   - A file that isn't `.xlsx` / `.csv`, or has no rows: toast, nothing changes
   - Player photos (optional), each picture named after the in-game name, e.g. `Raiden.png` (PNG, JPG or WebP; square, 600 × 600 px or larger): **Choose a folder…**, or drop pictures / a folder on the photos area. Other files are ignored. Uses the browser's own file picker, so it works on Windows, Mac and the web version
   - The real app copies the matched photos into the tournament's `assets\` folder on import
   - **Matching player names** (photo ↔ player, and "already in the team" ↔ update): compare in-game names after Unicode NFKC, lower case, and removing spaces and symbols. Letters of every script (Thai with its vowel and tone marks) and digits are kept, so `Kid1` ≠ `Kid2` and `ไรเดน` ≠ `ไรเด้น`, while `Master Ton` = `master_ton.png`. Hero, item and clip names keep their own matching (Latin letters only)
2. Review step: shows the file name and row count; grouped by team; each row has a checkbox, photo, name, team role, position and result
   - **Photos that matched no player** are listed under the rows (orange box) with their file name and a menu: **Leave out** or a player from the file. Choosing a player gives them that photo (replacing a name-matched one); the photo stays in the list so the choice can be changed. Imported photos are not cropped; the real app should offer the same framing step later from the member card
   - `New` / `Updates` (name already in the team → update, no duplicate) / `New team` label
   - Teams page, rows without a Team ID (e.g. the players template uploaded here): an orange bar `9 rows have no Team ID. This looks like the players template. Put them in [Choose a team… ▾]`. The list has every team plus **New team…** (Team ID + Team name fields; an ID already in use shows `That ID is taken – choose it from the list instead` and the rows stay off). After a choice the rows join that team and become importable; rows that have their own Team ID keep it
   - Orange row = needs checking: unknown Role or Position (position set to `top (default)`), missing name, or missing Team ID (the last two can't be imported)
   - The button uses the same words as the summary above it, e.g. `Add 1 team, add 9 new members, update 1`
   - The step line `1 · Add rows → 2 · Check` stays on the review step
3. From Team detail: results go into the draft copy; the user must press Save changes (toast says "press Save to keep them")

---

## 7. Name-matching rules

### 7.1 Comparing names (`normName`, `ignKey`)

**Heroes, items, clips (`normName`)**: lowercase, strip everything that isn't a letter a–z: `Kil Groth`, `kil_groth`, `KilGroth` → `kilgroth`

**Players (`ignKey`)**: Unicode NFKC, lowercase, then keep letters of every script (with their marks) and digits: `Master Ton`, `master_ton` → `masterton`; `Kid1` ≠ `Kid2`; `ไรเดน` ≠ `ไรเด้น`. Never use `normName` for player names: it drops digits and Thai, so different players would count as one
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
| `/api/tm/heroes` | GET | Hero and item names and picture folders. Without a program pack (`<pack>/ASSET/…` missing), the pictures that ship in the repo's `asset/` (icon, card, pick, ban, item), as the web version does |
| `/api/tm/pic?kind=&f=` | GET | Hero/item picture by kind (icon, pick, ban, card, item) |
| `/api/tm/ls?path=&ext=` | GET | Folder and file listing (used by import and the in-app folder picker) |
| `/api/tm/media?p=` | GET | Video or picture file the user chose (only .webm .mp4 .mov .png .jpg .webp) |
| `/api/tm/pick` | POST `{kind, title, start, ext}` | Opens the Windows file/folder picker (`pick.ps1`) |
| `/api/tm/reveal` | POST `{path}` | Opens the tournament folder in File Explorer |
| `/api/tm/detect` | GET | Detection Studio status (scenes, profile) from `NREL/control/detect_status.json` |
| `/api/tm/ovassets?profile=` | GET / PUT | Overlays Asset bundles of one Overlay Studio profile (4.7). GET → `{format:'nrel-overlay-assets', version:1, profile, saved, bundles}`, or `{profile, bundles:null}` when never saved. PUT `{bundles}` writes the file. Profile names: A–Z a–z 0–9 space _ . - |
| `/api/tm/detassets?profile=` | GET / PUT | Detection asset = ROV Detect's asset groups (4.6). GET → `{root, profile, profiles, groups:[{id, name, kind, dirs, recursive, capture_dir, size, empty_names, pics:[{file, folder}]}]}`, or `{root:null}` without ROV Detect (always in `sw.js`). PUT `{groups}` writes `asset_groups` into `config/<profile>`, keeping the rest of the file |
| `/api/tm/detpic?profile=&group=` | GET / POST / DELETE | One picture of a group: GET `&f=` shows it, POST `{name, data}` (PNG/JPG/WebP data URL) adds it to `capture_dir` (409 if the name exists), DELETE `&f=` moves it to `backup/`. Only files inside the group's folders |
| `/api/onair` | POST `{type:'cfg'\|'take'\|'clear'\|'data'\|'assets'\|'snapshot', …}` (snapshot = Test data) · GET | Match Controller → OBS: the same messages as the Clean output window; GET gives `{boot, followers, onAir, page}`. The web version answers 404 |
| `/api/onair/stream` | GET (server-sent events) | Followed by `output.html?remote=1`; replays cfg, assets, data, snapshot and the scene on air (as a cut), then every new message |
| `/api/project`, `/api/tours`, `/api/snapshot`, `/api/asset`, `/api/convert`, `/api/ffmpeg`, `/api/program` | — | Used by Overlay Studio and the player; see [INTEGRATION.md](docs/INTEGRATION.md) |

Pages: `/`, `/studio.html`, `/player.html` (also `/player`, `/output`), `/output.html` and `/renderer.js` come from the build in `dist/` (`npm run build`); `/asset/…`, `/project/…` and `/tours/…` come from the repo and tournament folders. The URLs did not change with the move to React.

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
| `--mute` | `#a8a8a8` | Secondary text. Any grey that carries information must reach 4.5:1 on its background (at least `#8f8f8f` on `#1b1b1b`); darker greys only for lines and dividers |
| `--acc` | `#d2ff6a` | Accent (primary buttons, in-game position, tournament name, Output button when ready) |
| `--accInk` | `#141414` | Text on the accent color |
| `--red` | `#ff5a5a` | Delete, danger |
| `--live` | `#e5383f` | Live status, Output button while on air |
| `--blue` / `--redt` | `#9cc3ff` / `#ffa3ae` | Blue / Red side |
| Warning orange | `#f3c26b` on `#2a2213` | Unsaved changes, rows needing review, Looks like … |

Dates on screen are always written `18 Dec 2026` (day, short month, year). Exports may use `dd/mm/yyyy`.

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
| Toast | Short result after an action, e.g. "120 videos imported". Bottom-left corner, 2 s, never covers the page's controls |
| Seg (button group) | Choose 1 of several, e.g. List/Grid, Replace/Keep |
| Summary chip (`vsum`) | Counts on review steps: green = fine, orange = needs review |
| Pill select | Dropdowns on player cards (role grey, position green) |
| Save bar | Save / Cancel for a page form, fixed to the bottom-right (Team detail, Add result manually) |
| Search field | Picks from a long list (heroes, items): type to filter, icon beside it, refuses names not in the list |
| Popovers | Esc closes an open popover (Clean output) without other effects |

---

## 10. Open issues

| Issue | Status |
| --- | --- |
| Naming in Overlay Studio ("Templates") | **Decided**: keep the current names |
| `+ Video` on each row of Overlays Asset | **Decided**: always shown (muted, brightens on hover) |
| Detection Studio | **Decided**: not part of this design yet. Only its asset groups are linked (4.6) |
| Narrow screens (< ~600 px) | Overlays table scrolls slightly sideways; "Saved ✓" overlaps the bundle type label (acceptable for desktop) |
| `Ban.png` in the icon folder | Proposed as a new hero during import; the user must choose Skip |
| Tablet testing and testing with real users | Not done yet (see [UX-REVIEW.md](docs/UX-REVIEW.md)) |

---

## 11. Acceptance checklist

- [ ] Edit a team and reload the app: data is kept after Save and gone after Discard
- [ ] Leaving a team page with unsaved changes asks first
- [ ] + New team then leaving without Create team leaves no team behind
- [ ] Import assets from the ICON 300x300 + Hero videos (test) folders: 131 heroes matched; misspelled clip (`amil_pick`) goes to Amily
- [ ] Import teams with the downloaded `.xlsx` template filled in: each Team ID becomes a team, main / sub / coach counted correctly; bad rows shown orange
- [ ] Import players with `Kid1` already in the team and `Kid2` in the file: Kid2 is added as new, Kid1 is unchanged; Thai names that differ only by a tone mark stay separate
- [ ] Games saved from Match Controller use the first 5 main players of each team
- [ ] No mock data appears on the real Output screen unless Test data is on (and then the Test data banner shows)
- [ ] No review step changes data before the user confirms
- [ ] Each problem in 4.10 shows where it happens, offers the fix, and loses none of the user's work
- [ ] Overlay Studio: after Save and reopen, all scenes and layers are back; Preview (Tab) matches the Output window pixel for pixel

---

## 12. Overlay Studio (details)

### 12.1 Layout

```
┌ Top bar ─ Ov <tournament> · File Edit Help · <project name> ··· TOURNAMENT <match> ▾ · ● Sample data · Preview · Save ┐
├ Toolbar ─ tools (left) · tool options / align / Smart guides · Zoom (right) ──────────────────────┤
├ Layers ─┬─ scene tabs  [+] ──────────────────────────────┬─ Properties ──────────────────────────┤
│ Search  │                                                 │ (changes with the selection)          │
│ tree    │   Canvas + rulers                               │                                       │
│ ⧉ ⎘ 🗑  │                                                 │                                       │
└─────────┴─────────────────────────────────────────────────┴───────────────────────────────────────┘
```

- Left and right columns can be resized by dragging (divider "Drag to resize"); sizes are remembered (`localStorage` key `rovStudio.ui3`)
- **Top bar**
  - Tournament pill (only when the studio was opened from a tournament, `?tour=<id>`): `TOURNAMENT <match>` (e.g. `FS vs KS · Game 3 · 18 Dec`). The canvas shows that match's tournament data (tournament, match, teams, players; the keys in 12.7) on top of the game data, as on air, and the hero, card and item pictures of Overlays Asset. Click: a menu of the game in the controller (`… (in controller)`, first, picked by default), every match of the tournament (its next game, or its last game when finished; sides as the controller sets them, team A blue in odd games) and **Sample teams** (the built-in sample). The choice is kept per tournament in this browser; it follows the Tournament Manager when its data changes
  - Data source pill: `Sample data` (grey dot, no game, shows sample data), `Live data` (green dot, receiving from Detect), `File · <file name>` (previewing a snapshot file; click for "Stop using file")
  - **Preview** (Tab): shows the scene as it will look on air with all tools hidden; a bottom bar picks the scene, shows the data source, and has Play animation (Space); Esc returns
  - **Save** (Ctrl+S): shows `Saved` (disabled) when there is nothing to save
- **First open (empty project)**: the **Choose scenes** window opens; several templates can be picked (Selected column on the right); buttons Skip / Create. Before anything is picked, the Selected column shows `Nothing selected yet` (no preview) and a note under the buttons says to choose at least one template or Skip; Create stays disabled. After picking, it shows the preview and the numbered list, and Create reads `Create 2 scenes`

### 12.2 Menus

| Menu | Items |
| --- | --- |
| File | New scene… · Save (Ctrl+S) · Open… (Ctrl+O) · Export… (Ctrl+E) · Preview with File… · Revert |
| Edit | Undo (Ctrl+Z) · Redo (Ctrl+Shift+Z) · Cut · Copy · Paste · Duplicate (Ctrl+J) · Delete (Del) · Select all (Ctrl+A) · Deselect (Ctrl+D) |
| Help | Keyboard shortcuts… (?) · Quick start |

### 12.3 Scenes (tabs above the canvas)

- Each tab is one scene, matching the scenes Match Controller puts on air (defaults for a new tournament: Draft pick, In-game, Summary, Player stat, Player Key)
- Double-click a name to rename, drag tabs to reorder, `+` = New scene (opens the template window; it adds scenes and keeps the others). × (title "Delete scene") and right-click › **Delete scene** delete the scene from the project, after a confirm: "Delete scene “Draft pick”? Its 185 layers go with it. Undo (Ctrl+Z) brings it back until you close Overlay Studio." **Cancel** · **Delete scene** (red). Toast "Deleted scene “Draft pick”" with Undo. The last scene cannot be deleted ("A project needs at least one scene.")
- **Overlay Studio ↗** opens the tournament's saved project where it was left; the template window opens by itself only when the tournament has no project yet. To add scenes later: `+`, **File › New scene…** or right-click a tab › **New scene**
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
| Data | Data binding cards (12.7), + Add data button. A click anywhere on the Data header adds data too (title "Add data"); this section does not fold | All layers |
| Animation | Event cards (12.8), Pulse + Cycle (s) | Single layer |

- Multiple layers selected: shows "N layers selected" + combined Transform (differing values show "Mixed") + Animation
- **Color picker**: opens inside Appearance only when a colour swatch is clicked; clicking the same swatch again or pressing Esc closes it (Esc closes the picker before it deselects the layer). Closed by default and when the selection changes, so Character and Data stay near the top. Hue/Saturation, Brightness, Alpha, Hex, Pick from screen, reset to original, **My colors** (saved frequently used colors, removable with an always-visible ×)

### 12.7 Data binding (Data)

Each layer can have several binding cards. One card = "data → what it's used for"

| Field | Options |
| --- | --- |
| Data | Groups Player / Team / Draft / Bans / Match / Custom (table below) |
| Player | Blue 1–5, Red 1–5 (when player data is chosen) |
| Team | Blue / Red (when team data is chosen) |
| Bundle | When Use for = Image with hero data (hero, ban): the Overlays Asset hero bundle the picture comes from, e.g. Default heroes / Hero cards. Shown when the library has more than one hero bundle |
| JSON key | When Custom is chosen: type a key, e.g. `tournament.name` |
| Use for | Text · Show / hide · Bar fill · Image · Opacity |
| Show when | Has a value · Is empty · Yes · No · Is… · Is not… · Contains… (hidden when Use for = Opacity) |

| Group | Keys |
| --- | --- |
| Player | name, photo, hero, hero_display, kda, kda.kills/deaths/assists, kills, deaths, assists, gold, alive, respawn_timer, is_active, is_next, pick_state, rating, damage_dealt, damage_taken, teamfight_participation, real_name, role, items[0–5] |
| Team | name, tag, logo, score, coach, kills, gold |
| Draft | seconds_remaining, action, enabled, timer_estimated, active_players, next_players |
| Bans | banned_heroes[0–7] |
| Match | match.time, match.duration_seconds, scene, phase, match_id, tournament.name, tournament.logo, tournament.dates, match.title, match.game, match.bo, match.date |

- Bound text supports a format: `{0}` = the value, e.g. `Game {0}`
- Use for: Image with hero/item data → pulls the picture from TM's Overlays Asset library (the layer's **Bundle**). In the studio, the library comes from the Tournament Manager with the tournament data (opened from a tournament), so the canvas shows the same pictures as on air; without it the data card shows "image library not loaded"
- Use for: Image with a value that is a picture address (`team.logo`, `player.photo`) → shows that picture
- **Where the values come from on air**: the Match Controller sends the tournament's own data to every scene: `tournament.name`, `tournament.logo`, `tournament.dates` (`1 Dec 2026 – 15 Jan 2027`), `match.title` (`Game 3 · BO3`), `match.game` (`3`), `match.bo` (`3`), `match.date` (`18 Dec 2026`), `team.name`, `team.tag`, `team.logo`, `team.score` (series score), `team.coach` (the coach's IGN), and `player.name` (IGN), `player.photo`, `player.real_name`, `player.role` (`Mid`) for slots 1–5 (team members in roster order, as in Live data). A key with no value in the tournament (no logo, no coach…) is not sent. The other keys come from ROV Detect. When both send the same key, the tournament's value wins. Overlay Studio previews the same values with the Tournament pill (12.1). Details: docs/INTEGRATION.md
- Show / hide hides a layer when there's no data, e.g. hide a player frame until the hero is picked

### 12.8 Animation (Events)

- Quick-entry **presets**: Fade in, From left, From right, From top, From bottom, Scale up, Pop
- **Events** (cards per layer, in order; ▶ plays the event on the canvas, 🗑 removes it)
  | Field | Options |
  | --- | --- |
  | Event | When scene starts · When scene ends · When value changes · When value is empty · When other value changes · When other value is empty |
  | Watch layer | For "other …" events: the layer to watch |
  | Play | In · Out · Out → In |
  | Transition | Fade · Slide · Pop · Scale · Wipe · Blur (Slide/Wipe have a direction). **Slide only moves the layer, with no fade**; add a separate Fade event if both are wanted. Scale and Blur still fade |
- A scene with no "When scene ends" event leaves the way it came in: its intro keyframes play backwards (at most 1 s) and its "When scene starts" events play Out
- With several layers selected: **+ Fade in when scene starts (all selected)**. An exit is added with **+ Add event** (When: When scene ends)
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
