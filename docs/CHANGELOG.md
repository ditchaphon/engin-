# Changelog

What changed in the prototype, newest first. Each entry says what to build differently in the real app.
Details of each screen are in [SYSTEM-DOC.md](../SYSTEM-DOC.md); the reasons are in [UX-REVIEW.md](UX-REVIEW.md) (item numbers in brackets).

## 2026-12-24

### Overlay Studio: the Data header adds data (SYSTEM-DOC 12) (91)
- A click anywhere on the **Data** header in Properties adds data, like its + button (UX-REVIEW 89). The Data section no longer folds; other sections still do.

### Overlay Studio: deleting a scene asks first (SYSTEM-DOC 12) (90)
- The × on a scene tab was titled "Close scene" but deleted the scene. It is now titled **Delete scene** and, like right-click › Delete scene, asks to confirm (UX-REVIEW 88). Toast "Deleted scene “…”" with Undo.

### Match Controller: scene transitions play by default (SYSTEM-DOC 4.5) (89)
- **Scene animation** now defaults to **After the transition** on the In side and **With the transition** on the Out side (both were Instead of it, UX-REVIEW 87): the transitions set for the scene play, the scene going out plays its own exit with its Out, and the scene coming in plays its own animation once its In has finished. Until then its layers wait in the first frame of their animation. A scene override saved earlier keeps its own setting.
- A take between scenes that share a layer (e.g. a Scoreboard) plays no In or Out transition, so the shared layer stays still: both sides play as Instead of it. The player's `out` reply now carries `shared` (docs/INTEGRATION.md).

### Overlay Studio: Fade out when scene ends buttons removed (SYSTEM-DOC 12) (88)
- Removed **+ Fade out when scene ends** and **+ Fade out when scene ends (all selected)** from Animation (UX-REVIEW 86). An exit is added with **+ Add event**, When: When scene ends. Existing events stay as they are.

## 2026-12-22

### Match Controller: Test data (SYSTEM-DOC 1, 4.5, 8) (87)
- New **Test data** button after the detection state: sends the made-up game (heroes, bans, kills, gold, items, game time) to every scene, the Clean output window and OBS, so the output can be checked with full data before ROV Detect runs. A banner shows while it is on; it stops by itself when detection connects and cannot be turned on while detection is live. Off at every start.
- `/api/onair` accepts `snapshot` and replays it to OBS followers that connect later.

### Fixed: data cut scene animations short (SYSTEM-DOC 4.5) (86)
- When data changed while a scene was coming in (ROV Detect picks, team names, the clock), the scene redrew and its layers jumped straight to their last frame. The player now holds new data until the scene's entrance or exit has played, then draws it once. "When value changes" events still play for changes after that.

### Transitions: Out, then In by default (SYSTEM-DOC 4.5) (85)
- Order now defaults to **Out, then In** again (it was Together since item 82): the new scene comes in only once the scene on air has gone out, so nothing new shows while the old scene is still leaving. Scene animation stays **Instead of it**; shared layers still stay still.

### Transitions: shared layers stay still, the new scene from its first frame (SYSTEM-DOC 4.5) (84)
- A top layer that looks the same in the scene going out and the one coming in (e.g. Scoreboard in Bottom player cards and Side player cards) no longer slides out and back in at the same time: it stays still. With Out, then In the old layer goes only once the new one is on screen.
- With Scene animation Instead of it, the scene coming in shows from the first frame of its animation (before, its first 30–50 ms were missed), and the old layer goes 50 ms after its exit, so its last frames are not cut.
- player.html: `show` takes `keep` (the scene before) and `hold`, new message `play`; `hide` takes `keep` (the scene after). Renderer: `sharedLayers()`, `play()`.

### Overlay Studio: Fade out when scene ends (SYSTEM-DOC 12) (83)
- Animation gains **+ Fade out when scene ends** for a layer with no exit event, and **+ Fade out when scene ends (all selected)** for several layers (layers that already have one are skipped).
- Fixed: **+ Fade in when scene starts (all selected)** did nothing (an error in the console).

### Transitions: smoothest by default (SYSTEM-DOC 4.5) (82)
- New defaults: Scene animation **Instead of it** for In and Out, and Order **Together**. Scenes with their own Overlay Studio animation cross over (the old scene's layers go out while the new scene's come in) without a whole-screen fade; scenes without one cross-fade with the transition. Scenes that already have their own transition keep their settings.

### Transitions: Scene animation timing (SYSTEM-DOC 4.5) (81)
- Properties gains **Scene animation** and **Offset** for In and Out: the scene's own Overlay Studio animation plays with the transition, after it (In) / before it (Out), or instead of it, moved by an offset in ms. A line says the timing in words; the preview plays a bar for the scene's animation at that time.
- player.html: `show` takes `delay` (ms before the scene's animation starts) and `shown` answers `ms` (how long it plays); the renderer's `show()` takes `delay` and sets `inMs`. `take` carries `anim` / `animMs`.
- Fixed: with Out, then In, the scene coming in could show fully for a moment while the scene on air was still leaving.

### Sample overlay scenes are animated (SYSTEM-DOC 1) (80)
- The 10 overlay scenes of Winter Cup (Sample) have "when scene starts" and "when scene ends" events on every layer (slide, wipe, pop, scale, fade, staggered), so pressing Output in the Match Controller shows the Overlay Studio animations playing. Built in code (`buildSampleOverlay`); the web version has them too.

### Detection Asset is linked to ROV Detect (SYSTEM-DOC 4.6, 8) (79)
- The page reads ROV Detect's asset groups from `config/<profile>.json` with the real pictures in each group's folders, and writes every change back (name, ID, type, compare size, empty-slot names, folders), keeping scenes, regions and settings. The profile picker lists ROV Detect's profile files.
- + Add pictures writes into the group's capture folder; deleting a picture moves it to ROV Detect's `backup/`. The profile file is copied to `backup/` before the first change of a run.
- Without ROV Detect (web version, a developer machine) a "ROV Detect not found" chip says the sample bundles are not saved. `ROV_DETECT` points the server at the folder.
- New API `/api/tm/detassets` and `/api/tm/detpic` in `server.js`; `sw.js` answers that there is no ROV Detect.

### Overlays Asset is saved to disk (SYSTEM-DOC 4.7, 8) (78)
- Every change on the Overlays Asset page (pictures, videos, names, Detected as, new / renamed / duplicated / deleted bundles, Import) is written to `Documents/NREL Tournaments/Overlay assets/<profile>.json`, one file per Overlay Studio profile, so it is still there after reload. Before, "Saved ✓" showed but everything was lost on reload.
- Switching the Overlay Studio profile shows that profile's bundles; a profile never saved starts from the pictures that ship with the app.
- New API `/api/tm/ovassets?profile=` (GET / PUT) in `server.js` and `sw.js` (the web version keeps it in the browser). A failed write shows a message instead of "Saved ✓".

### Overlay Studio: Overlays Asset pictures while designing (SYSTEM-DOC 12.1, 12.7, 8) (77)
- Opened from a tournament, the studio gets the Overlays Asset library (hero, card and item pictures by bundle) with the tournament data, so Image layers bound to heroes, bans and items show the real pictures on the canvas instead of an empty frame.
- New **Bundle** field on a data card (Use for = Image, hero data): which hero bundle the picture comes from (e.g. Default heroes / Hero cards). The renderer gains `assetProfiles()`.
- `server.js`: `/api/tm/heroes` and `/api/tm/pic` fall back to the repo's `asset/` pictures when there is no program pack, as the web version (`sw.js`) already did.
- Fixed: changing any field on a data card threw "liveText is not defined", so the canvas did not update until something else redrew it.

### Overlay Studio: tournament data while designing; more tournament keys (SYSTEM-DOC 12.1, 12.7) (76)
- Opened from a tournament, the studio has a **Tournament** pill in the top bar: the canvas shows the chosen match's tournament, teams and players (on top of the sample / live / file game data, as on air). The menu lists the game in the controller, every match of the tournament and **Sample teams**; the choice is kept per tournament.
- New keys, sent on air by the Match Controller and listed in the Data picker: `tournament.logo`, `tournament.dates`, `match.game`, `match.bo`, `match.date`, `team.coach`, `player.real_name`, `player.role`. Keys with no value in the tournament are not sent.
- The Tournament Manager answers the studio's `tour-data-req` message with `tour-data` and sends it again when the data changes (docs/INTEGRATION.md).

### Match Controller: Clear button removed (SYSTEM-DOC 4) (75)
- **Clear** is gone from the Controls dock. Take the scene off air with **Output ▶** while it reads `On air · Clear`, or **Esc** at any time.

### Match Controller: Properties preview plays on from the letter on screen (SYSTEM-DOC 4) (74)
- The A / B preview in the Properties dialog plays from the letter on screen to the other (A → B, then B → A), so it no longer cuts back to A before each play.

### Match Controller: Duration moves into Properties (SYSTEM-DOC 4) (73)
- **Duration** (with ▲ ▼) left the Scene transitions dock and is in the Properties dialog under Style; it is saved with OK, and Defaults resets it too. The summary line under the dock still shows each length. The dialog's buttons wrap on narrow screens.

### Match Controller: Scene transitions dock reordered (SYSTEM-DOC 4) (72)
- For (full width) → Order → a framed box with the **In / Out** tabs (underlined, like page tabs), the style list with **Properties** beside it, and Duration → summary.

### Match Controller: Quick removed (SYSTEM-DOC 4) (71)
- **Quick** (Cut, Fade · 300 ms) is gone from the Controls dock; every take uses the scenes' In / Out. For a quick cut, set the scene's In to Cut.

### Match Controller: ⋮ menu removed from Scene transitions (SYSTEM-DOC 4) (70)
- The **⋮** menu is gone: its items repeated **Properties** and the dialog's **Defaults**.

### Match Controller: Output ▶ and Quick in the Controls dock (SYSTEM-DOC 4) (69)
- **Output ▶** and **Quick** (Cut, Fade · 300 ms) moved from between the monitors to the top of the Controls dock; an arrow → is left between Preview and Output. The key hint line is gone (the keys are on the buttons and the scene numbers).

### Match Controller: Scene transitions dock and Properties like OBS (SYSTEM-DOC 4) (68)
- Dock: style list, **Duration** field with ▲ ▼ (50 ms a step), and a button row **⋮** (In / Out properties…, Reset to defaults) · **Properties**. The ⚙ popover is gone.
- **Properties** dialog like OBS's "Properties for …": A → B preview of the take with these settings (plays on opening and after each change), the settings, **Defaults**, **Preview transition**, **Cancel**, **OK**. Changes are saved only with OK; controller keys are off while it is open.

### Match Controller: In and Out per scene (SYSTEM-DOC 4) (67)
- Each scene (or All scenes) has an **In** and an **Out**, picked with In / Out tabs in the Scene transitions dock (Cut, Fade, Fade to colour, Slide, Wipe, Luma wipe, Stinger; Swipe left out, as it is the same as Slide on one scene). Each plays on that scene's own layer, so a take no longer looks like a whole-screen scene change.
- **Order** moved into the dock: **Out, then In** (new default: the on-air scene goes out completely, then the new one comes in) or **Together**. A take uses the new scene's In and Order and the on-air scene's Out. Quick Cut / Fade · 300 ms use their style both ways, together.
- The `take` message gains `out` (the on-air scene's Out); with it output.html plays In / Out. Takes without `out` still mix the two scenes as before. Fade to colour as an Out leaves the colour up until the next In; Clear removes it.

### Scenes leave as well as come in (SYSTEM-DOC 4, 12) (66)
- Fix: on a scene change the old scene vanished at once (the player hid it on `hide` when it had no "When scene ends" event), so only the new scene's entrance was seen. Hosts now send `{type:'hide', stay:true}`: the player plays the exit and the transition takes the layer away.
- Transitions now take the old scene out too, as OBS mixes two scenes: Fade cross-fades, Swipe in and ◯ fade the old scene out, Wipe and Luma wipe give the old scene the other side of the edge. With Cut the old scene plays its exit over the new one, then goes.
- A scene with no "When scene ends" event leaves the way it came in: intro keyframes backwards (at most 1 s) and "When scene starts" events played Out. Its length is in the player's `out` answer, so Out first waits for it.
- Match Controller monitors: scene layers are see-through, as on the real output, so both scenes show during a transition.

### Match Controller: OBS Studio Mode layout (SYSTEM-DOC 4) (65)
- Scenes box laid out like OBS Studio Mode: Preview | **Output ▶** column | Output, then three docks: **Scenes** (a list with keys 1–9 instead of thumbnails; double-click puts a scene on air) · **Scene transitions** (For, transition list, **⚙** properties, **Duration**) · **Controls** (**Clear Esc**, Clean output).
- New **Quick** transitions under Output ▶: **Cut** and **Fade · 300 ms** put Preview on air with that transition, whatever the transition is set to (OBS Quick transitions). `goAir` takes an optional transition for this.
- The pinned bottom Transition / Output row is gone: the whole controller fits at 1280 × 800.

### Match Controller: Luma wipe transition (SYSTEM-DOC 4) (64)
- New style **Luma wipe**, the one OBS transition we did not have (checked against OBS 33): **Pattern** (OBS's 34 pattern names, with a small picture), **Invert** (Dark first / Bright first), **Softness**, **Length**. Same maths as OBS: a grey pattern decides where the new scene shows first.
- The patterns are drawn from formulas in `src/shared/transitions.ts` (`LUMA_PATTERNS`, `lumaMap`), not copied from OBS's pictures (OBS is GPL). The `take` message gains `luma` and `invert` (added fields only).

### Match Controller: Out first and per-scene transitions (SYSTEM-DOC 4) (63)
- **Order** in Transition: **Together** (as before) or **Out first**: the old scene plays its "When scene ends" events to the end, then the transition and the new scene start. The player now answers `hide` with `{event:'out', ms}`.
- **For: All scenes / <scene> only**: a scene can have its own transition (OBS Transition override), kept by scene name in this browser. Scene buttons with one show a small tag; the Transition button shows what the Preview scene comes in with.
- output.html now sends `hide` to the old scene on every take, so "When scene ends" events also play in Clean output and OBS; a take made while another is still running ends with only the newest scene on screen.

### Match Controller: OBS-style transition settings (SYSTEM-DOC 4) (62)
- **Fade to black → Fade to colour**: colour + **Switch at** (% of the length). New **Swipe** (Direction, Swipe in / Swipe out) and **Wipe** (edge → ← ↓ ↑, circle ◯ / ◎, Softness). Slide's row is now **Direction** (it was "From", but the arrows always gave the way the scenes move).
- One transition player for the Match Controller monitors and output.html (`src/shared/transitions.ts`), so Output, Clean output and OBS match. The `take` message gains `color`, `point`, `swipeIn`, `shape`, `soft` (added fields only; `kind:'fadeblack'` keeps its name).
- Fix: a take made before the last transition ended could leave a mask or layer order on the reused scene.

### Match Controller: no AUTO switch on the Detection bar (SYSTEM-DOC 4) (61)
- Removed **AUTO** and clicking a step. The steps always follow Detection Studio.
- **End & save** before the Summary screen now asks "End & save before the Summary screen?" instead of refusing, because clicking the Summary step was the only way to unlock it when detection missed that screen.

### Match Controller: Detection bar is status only (SYSTEM-DOC 4) (60)
- Removed **Open Detection Studio ↗**, **↻** and the red "No data" box from the bar. It shows the steps and one status: **● Detecting** · **Waiting for Detection Studio** · red **No data for N s**. Detection Studio opens from the sidebar.

### Match Controller: Detection bar shows Detection Studio's status (SYSTEM-DOC 4, problem states)
- **Start detect / Stop detect removed.** Detection is started in Detection Studio; the bar follows it. Status from its live file: **● Detecting** · **Waiting for Detection Studio** with **Open Detection Studio ↗** · red **No data for N s** (seconds since it last wrote). The steps light up by themselves from its `scene`, even before anyone presses anything. (59)
- "Detecting" needs the file written in the last 5 s **and** a game screen, so an idle file does not count; Ban / Pick counts before any hero is picked.
- Team names and players are sent when Detection Studio first sends in a game (toast); **↻** sends them again. The "No data" box offers **Open Detection Studio ↗** instead of Restart detection. AUTO and holding a step stay.
- Real app: read the same live file (or `detect_status.json`) for the status; the format for sending names to Detection Studio is still open (section 10).

### OBS Browser Source URL (SYSTEM-DOC 4 Match Controller, 8; docs/INTEGRATION.md)
- **`output.html?remote=1` can stay in OBS as a Browser Source.** It shows the same scenes as Output (every TAKE, transition and clear) without the Clean output window being open, with a see-through background. The Clean output popover shows the URL with **Copy** when the app runs on `server.js`. (58)
- **New routes in `server.js`**: `POST /api/onair` (the Match Controller sends the Clean output messages there too), `GET /api/onair` (`{boot, followers, onAir, page}`) and `GET /api/onair/stream` (server-sent events with the current state first). `sw.js` answers 404: the web version has no server to pass messages to OBS.
- When OBS connects late it gets what is on air; when `server.js` restarts, the Match Controller sends the on-air state again within 5 seconds.
- Real app: the same relay, or a local WebSocket, between the controller and the OBS page.

## 2026-12-21

### Tournament data on the overlays (SYSTEM-DOC 12.7, docs/INTEGRATION.md)
- **The Match Controller now sends the tournament's own data to every scene** (previews, Output and the clean output window): tournament name, `Game N · BOx`, team names, tags, logos, series score, and player names and photos for slots 1–5. Before, the overlays only had what ROV Detect sent, so team names and the series score stayed empty.
- **The hero and item pictures of Overlays Asset are sent too** (`{type:'assets'}`), so Image layers bound to heroes or items show the picture on air, not only in the Studio.
- **`player.html` keeps `data` on top of each new snapshot** (before, every snapshot wiped it); the tournament's value wins when both send a key. New message `{type:'assets'}`; `output.html` passes `data` and `assets` on to its scenes. Existing messages and URLs are unchanged.
- **Overlay Studio**: new keys `team.tag`, `team.logo`, `player.photo`; an Image layer bound to a picture address shows it.
- Real app: send the same keys from the real tournament data when a game starts and whenever names, roster or score change.

### Repo: React + TypeScript (Vite)
- **The prototype is now built with React + TypeScript and Vite.** Screens, wording, CSS and behaviour are unchanged; page URLs (`/`, `studio.html`, `player.html`, `output.html`, `renderer.js`), query parameters, `postMessage` messages and `api/...` calls are the same.
- **Staged move**: React draws the Tournament Manager shell (sidebar, header, live bar, ☰ drawer, modal layer, toast), the Tournament list page, the Overlay Studio frame, the player and the clean output window. The other pages and the Studio editor still run as the previous page code (`src/tm/legacy.js`, `src/studio/legacy.js`) inside React, to be converted page by page.
- **More pages in React**: Dashboard, Match, Create match, Match detail, Game, Add result manually, Teams, Team page, Detection asset, Overlays asset and Settings are now React components (`src/tm/pages/`), each checked against the old page (same DOM and behaviour). The Match Controller followed (`pages/Live.tsx`): Create game, the controller, Clean output and Live data; scene previews are still kept loaded and reused (parked while not shown), and transitions, keys and the clean output window are unchanged. The Overlay Studio panels followed (`src/studio/panels.tsx`): top bar, tools, options bar, scene tabs, Layers, Properties and the preview bar; then the rest of the Studio (`src/studio/overlays.tsx`): menus, toast, Keyboard shortcuts / Quick start / Canvas size / templates dialogs, the colour picker (in Properties and as a pop-up, with My colors), selection boxes, handles and guides on the canvas, the text editor on the canvas and renaming scenes and layers. Only the scene on the canvas and the rulers are drawn outside React. The unused Library panel and status bar code was removed. Nothing to change in the real app.
- **Removed unused code**: 23 functions and constants that nothing called (`src/tm/legacy.js`, `src/studio/legacy.js`) and about 230 CSS selectors for classes no page uses (`src/tm/styles.css`, `src/studio/styles.css`). Every page was checked before and after at 1440 × 900 and 375 × 812: the computed style of every element is the same. Nothing to change in the real app.
- **Fixed (Overlay Studio)**: with several layers selected, Properties did not change to "N layers selected" (an error stopped it, and the align / distribute buttons did not appear); it now shows the combined Transform and Animation as section 12 describes.
- **Run**: `npm install`, `npm run build`, then `node server.js` (serves `dist/`). `npm run dev` gives hot reload and sends `api/` to `server.js`. `start-studio.bat` builds on first start.
- **Web version**: GitHub Pages is now built and deployed by `.github/workflows/pages.yml`; set Pages › Source to GitHub Actions once. `sw.js` and `web.js` moved to `public/`.
- **Other systems** that load `renderer.js` with a `<script>` tag get the same `window.OverlayRenderer` from the build.

### Tournaments header (SYSTEM-DOC 3.1)
- **Narrow screens**: at 640 px and below, **Import folder** and **New tournament** in the header show only their icons, with the name as a tooltip and accessible label, so they no longer crowd the title. (57)

## 2026-12-18

### Match Controller (SYSTEM-DOC 4.5)
- **Game clock follows the output**: it stays at `00:00` until the first Output, pauses on Clear output and resumes on the next Output. Autosave has its own counter, so "Autosaved …s ago" keeps updating while nothing is on air. (45)
- **Detection bar is a placeholder**: kept as designed, but the link to Detection Studio (files, start/stop, scene list) waits for Detection Studio's own design. Do not build that link from the prototype's behaviour.
- **Detection is a horizontal bar above Scenes** instead of a left column: title + AUTO, steps in a row, Start/Stop and ↻ on the right; Restart detection sits in the "No data" box. Scenes get the full width; the monitors size to the screen height so the tab still fits 1440 × 900 and 1280 × 800 with one row of scenes. (47)
- **Scenes box rearranged**: Clean output chip top-right, the Output button (one line) at the right end of the Transition row, which stays pinned to the bottom of the window, Preview / Output monitors always fill the box width (bigger; on short screens the page scrolls instead of shrinking them), Transition at the bottom (opens upward). (48)
- **Responsive layout**: the sidebar becomes a ☰ drawer at 900 px and below; phones (640 px and below) get one column, stacked monitors, a full-width Output button, two team cards per row and sideways-scrolling tables. The Detection steps wrap at 1100 px. Desktop is unchanged. (56)
- **Asset pages: profile and bundles in one bar**: on Detection Asset and Overlays Asset the profile picker and the bundle list are one box at the top, bundles as tabs in a row with + New bundle; the bundle itself fills the width below. (54)
- **Profile bar is quieter**: Detection Asset and Overlays Asset no longer show the green "… uses this profile" chip; only the orange chip + Use button appears when the open app has a different profile. (53)
- **Hover colours**: Start detect turns green on hover; Stop detect and End & save turn red. End & save no longer looks greyed out while locked; clicking it before the Summary is detected shows a toast instead. (52)
- **Scene buttons wrap as before** and scroll with the monitors (not pinned); the monitors always keep the full box width. Only the Transition / Output row is pinned to the bottom of the window. (51)
- **Preview never stays black**: Preview shows the scene's finished frame at once (intro animations play on Output only). After every redraw, any monitor with no transition running is cleared of leftover fade layers and hidden states, and the Preview frame is told to show its scene again. Monitor frames rescale whenever the monitor changes size, not only on a window resize. (50)
- **Start detect is an outline button**, so Output is the only green button on the Controller. Scene button names are a little smaller (12 px). (49)
- **End & save waits for the Summary screen**: the button is disabled until detection reaches the Summary step (or the operator clicks that step). Profiles without a Summary scene are not locked. (46)

## 2026-12-14

### Repo
- `AGENTS.md` (and `CLAUDE.md`) added: a guide for AI coding assistants with a code map, how to run and check, and the rules to keep.

### Player photos (SYSTEM-DOC 4.4, 6.2)
- **Frame the photo**: adding a photo on a member card opens a crop step (drag, zoom, card preview) and saves a square 600 × 600 picture. (41)
- **Photo size is stated** wherever a photo can be added: square, 600 × 600 px or larger, face in the middle. Pictures under 512 px get a warning. (42)
- **Photos that match no player** are listed in the import review; pick who each belongs to, or leave it out. (43)
- Non-square photos are shown from their upper part instead of the centre. (44)

### Import teams / players (SYSTEM-DOC 6.2, 7.1)
- **Rows come from a file only.** Upload or drop an `.xlsx` or `.csv` file. The paste box, "Paste a sample" and the sample rows are gone. The template download is now `.xlsx`. (34, 36)
- **Step 1 is "Add file".** The drop area shows the file name and how many rows were read, with Change… and ×. Next stays disabled until rows are read. Back from the review keeps the file. (36)
- **Photos:** choose a folder or drop pictures/a folder. "Choose photos…" (single files) is gone. (34, 36)
- **Rows without a Team ID** (the players template) get an orange bar: pick an existing team or make a new one (ID + name). A taken ID is refused with a hint to pick it from the list. Import stays disabled until every row has a team. (35)
- **Player names are matched with their own rule (`ignKey`):** digits and letters of every script, including Thai vowel and tone marks, are kept, so `Kid1` ≠ `Kid2` and `ไรเดน` ≠ `ไรเด้น`. Case, spaces and symbols are still ignored. Used for photo ↔ player and for "already in the team". Hero, item and clip names keep `normName`. (40)

### Overlay Studio (SYSTEM-DOC 12.1, 12.6, 12.8)
- **Event transition Slide only moves the layer**; it no longer fades. Add a Fade event as well if both are wanted. Scale and Blur still fade. (39)
- **Colour picker in Properties is closed until a colour swatch is clicked**; the same swatch or Esc closes it. It closes when the selection changes. (37)
- **Choose scenes:** shows "Nothing selected yet" before anything is picked, and a note saying why Create is disabled. (38)

### Tournament Manager, UX round 3 (PR #1)
- Match Controller: Output button states (ready / on air), labels above the monitors, sticky header, fits 1440 × 900, Esc closes popovers, winner buttons in side colours with logos. (18–23)
- Whole app: toasts bottom-left, darker grey text, dates written `18 Dec 2026` (exports may keep `dd/mm/yyyy`). (24–26)
- Add result manually / Edit all fields: searchable hero and item fields, no sideways scrolling. (27)
- Hero ranking full table: sticky header and side-coloured columns. (28)
- Match draft in side colours with "vs"; Create match team picker with logos; numbered steps in Create game. (29–31)
- Import wording and tournament count. (32–33)

## 2026-12-10

- Repo tidied: README front page; side documents moved into `docs/`.
