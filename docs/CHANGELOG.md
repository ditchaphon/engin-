# Changelog

What changed in the prototype, newest first. Each entry says what to build differently in the real app.
Details of each screen are in [SYSTEM-DOC.md](../SYSTEM-DOC.md); the reasons are in [UX-REVIEW.md](UX-REVIEW.md) (item numbers in brackets).

## 2026-12-18

### Match Controller (SYSTEM-DOC 4.5)
- **Game clock follows the output**: it stays at `00:00` until the first Output, pauses on Clear output and resumes on the next Output. Autosave has its own counter, so "Autosaved …s ago" keeps updating while nothing is on air. (45)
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
