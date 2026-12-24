# NREL Engine · System Document (สำหรับ Dev) · ฉบับภาษาไทย

English version: [SYSTEM-DOC.md](../SYSTEM-DOC.md)

เอกสารนี้อธิบายระบบตามแบบที่ออกแบบเสร็จแล้วใน prototype (repo นี้) ให้ Dev นำไปสร้างแอปจริง
อ่านคู่กับ prototype ที่รันได้ทันที เพราะหน้าตาและพฤติกรรมในเอกสารนี้อ้างอิงจาก prototype ทั้งหมด

- Prototype บนเว็บ: https://ditchaphon.github.io/engin-/
- รันในเครื่อง: `npm install`, `npm run build` แล้ว `node server.js` และเปิด http://127.0.0.1:5600/ (หรือดับเบิลคลิก `start-studio.bat` ซึ่ง build ให้เองตอนเปิดครั้งแรก)
- สร้างด้วย React + TypeScript (Vite) แบบย้ายทีละขั้น: ทุกหน้าของ Tournament Manager รวมถึง Match Controller เป็น React แล้ว รวมทั้ง Overlay Studio (แผงต่าง ๆ, เมนู, หน้าต่างโต้ตอบ, ตัวเลือกสี, จุดจับปรับขนาดและการแก้ข้อความบนแคนวาส) มีเพียงฉากบนแคนวาส (วาดด้วย overlay renderer ที่ใช้ร่วมกัน) และไม้บรรทัด (วาดบน canvas) ที่วาดนอก React หน้าจอและพฤติกรรมเหมือนเดิม
- เอกสารที่เกี่ยวข้อง: [INTEGRATION.md](INTEGRATION.md) (การเชื่อม Overlay Studio กับระบบหลัก), [UX-REVIEW.md](UX-REVIEW.md) (ผลรีวิว UX และเหตุผลของการออกแบบ), [CHANGELOG.md](CHANGELOG.md) (รายการสิ่งที่เปลี่ยน ใหม่สุดอยู่บน)
- อัปเดตล่าสุด: 21 Dec 2026

---

## 1. ขอบเขต: อะไรคือแบบ อะไรคือของจริง

Prototype นี้เป็น **งานออกแบบ** หน้าตา ลำดับขั้นตอน ข้อความ และกฎการทำงานในเอกสารนี้คือสิ่งที่ต้องทำตาม
แต่ข้อมูลหลายส่วนเป็นข้อมูลจำลอง (mock) Dev ต้องทำของจริงแทน

| ส่วน | ใน prototype | ที่ต้องทำในแอปจริง |
| --- | --- | --- |
| การบันทึกข้อมูลทัวร์นาเมนต์ | แก้ในหน่วยความจำเท่านั้น รีโหลดแล้วหาย (อ่านจากดิสก์ได้ แต่ยังไม่เขียนกลับ) | เขียนกลับลงโฟลเดอร์ทัวร์ (ข้อ 5) ทุกครั้งที่กด Save หรือบันทึกเกม |
| ทัวร์ตัวอย่าง Winter Cup (Sample) | สร้างจากโค้ด (`sampleTour()`) ไม่บันทึก overlay 10 scene (`buildSampleOverlay`) มี animation ของ layer ตอนเข้าและออก ไว้ให้เห็นว่า Output เล่น animation | ไม่ต้องมีในแอปจริง หรือมีเป็น demo แบบอ่านอย่างเดียว |
| ข้อมูลสดระหว่างแข่ง (Live data) | ถ้า Detection Studio ไม่ส่งข้อมูล จะใช้ข้อมูลจำลอง (`mockSnap()`) | อ่าน snapshot จริงจาก ROV Detect เท่านั้น ห้ามแสดงข้อมูลจำลองบนจอจริง ยกเว้น **Test data** ที่ผู้ใช้เปิดเองใน Match Controller (4.5) |
| คลิปตัวอย่างในหน้าต่างเลือกวิดีโอ | ถ้าอ่านโฟลเดอร์ไม่ได้ จะแสดงรูปฮีโร่ขยับ 4 แบบแทนคลิป | แสดงเฉพาะไฟล์จริง และขึ้น empty state ถ้าไม่มี |
| รายชื่อไฟล์ตอน Import | ถ้าอ่านโฟลเดอร์ไม่ได้ จะใช้รายชื่อตัวอย่าง (Aurora, Kael, Sable, Vex ฯลฯ) | อ่านจากโฟลเดอร์จริงเท่านั้น ถ้าอ่านไม่ได้ให้แจ้ง error |
| โปรไฟล์ Detection / Overlay | รายการคงที่ในโค้ด | อ่านจากโฟลเดอร์โปรไฟล์ของแต่ละแอป |

**หลักการออกแบบที่ต้องคงไว้**

1. ปุ่มทุกปุ่มมองเห็นได้ตลอด ไม่ซ่อนไว้ให้เอาเมาส์ชี้ก่อน (ยกเว้นวิดีโอที่เล่นเมื่อชี้)
2. ไม่มีแถบเตือนแบบ "ยังไม่เชื่อมต่อ" หรือ "หาไฟล์ไม่เจอ" ค้างบนหน้า เมื่อเกิดปัญหาจริง ให้แสดงตรงจุดที่เกิดพร้อมวิธีแก้ (ข้อ 4.10)
3. การเพิ่มข้อมูลจำนวนมากใช้ **Import** และต้องมีหน้า **ตรวจสอบก่อนยืนยัน** เสมอ ข้อมูลไม่เปลี่ยนจนกว่าจะกดยืนยัน
4. การแก้ข้อมูลทีมต้องกด **Save** (ข้อ 4.4) ส่วนการแก้ asset บันทึกทันที (มี "Saved ✓")
5. คำบนปุ่มเป็น sentence case ภาษาอังกฤษ ปุ่มบอกผลลัพธ์ที่จะเกิด เช่น "Import 132 videos", "Update 135 heroes + add 3 new"
6. การกระทำที่ย้อนไม่ได้ต้องถามยืนยัน (confirm) และบอกผลกระทบ เช่น "stays in old games"

---

## 2. แอปในระบบ

| แอป | ไฟล์ใน prototype | หน้าที่ |
| --- | --- | --- |
| **Tournament Manager (TM)** | `index.html` (`src/tm/`) | ศูนย์กลางข้อมูล: ทัวร์นาเมนต์ ทีม แมตช์ ผลเกม คลัง asset และ **Match Controller** ที่ใช้คุมเกมสด |
| **Overlay Studio** | `studio.html` (`src/studio/`) | เปิดเป็นหน้าต่างแยก ออกแบบกราฟิก overlay ทีละ scene ผูกข้อมูลจาก Detect |
| **Detection Studio** | (แอปแยก ไม่อยู่ใน repo) | อ่านภาพเกมแล้วส่ง snapshot JSON ให้ TM และ renderer |
| **Output / Player** | `output.html`, `player.html` (`src/output/`, `src/player/`), `renderer.js` (`src/shared/`) | หน้าแสดงผลสำหรับ OBS: แสดงเฉพาะ scene ที่ขึ้นจอ พื้นหลังตาม Settings |
| **Local server** | `server.js`, `pick.ps1` | เสิร์ฟหน้าที่ build แล้ว (`dist/`) และไฟล์ใน `asset/` กับ `project/` อ่านโฟลเดอร์ทัวร์และ asset เปิดหน้าต่างเลือกไฟล์ของ Windows |
| **Web version** | `public/sw.js`, `public/web.js` | ให้ prototype รันบน GitHub Pages ได้ โดยจำลอง API ด้วย Service Worker + IndexedDB build และ deploy ด้วย `.github/workflows/pages.yml` |

ความสัมพันธ์: TM เป็นเจ้าของข้อมูลทั้งหมด (ทีม ผู้เล่น คลังรูปและวิดีโอ) Overlay Studio ไม่เก็บ asset เอง แต่ได้รับจาก TM ผ่าน `OverlayRenderer.setAssets(heroes, items)` (ดู INTEGRATION.md)

---

## 3. โครงหน้าจอ TM

### 3.1 Layout

- **Sidebar ซ้าย** (เมื่ออยู่ในทัวร์): โลโก้, `‹ All tournaments`, แล้วแบ่งกลุ่ม
  - TOURNAMENT: Dashboard, Match, Teams
  - GAME: Match Controller
  - ASSETS: Detection Asset, Overlays Asset
  - STUDIO (opens separately): Overlay Studio ↗, Detection Studio ↗ (เปิดหน้าต่างใหม่)
  - Settings อยู่ล่างสุด
- **Header บน**: ปุ่ม ← (กลับหน้าแม่ ตามตาราง `PARENT`), ชื่อทัวร์สีเขียว (`S.tour.name`, ตัดด้วย … ถ้ายาว)
- **Live bar**: เมื่อมีเกมสด แสดงแถบ `Live · …` นาฬิกา และปุ่ม "Open controller" ทุกหน้า
- **Responsive**: ออกแบบสำหรับ 1440 × 900 และ 1280 × 800 และใช้บนแท็บเล็ตและมือถือได้
  - ≤ 1100 px: ขั้นของ Detection ขึ้นบรรทัดใหม่ได้ ใน Match Controller dock Scenes ขึ้นแถวเต็มเหนือ dock อีกสองอัน
  - ≤ 900 px: Sidebar กลายเป็นเมนูพับ เปิดด้วยปุ่ม **☰** บน Header (ปิดเมื่อเลือกหน้า คลิกข้างนอก หรือกด Esc) เนื้อหาใช้ความกว้างเต็มจอ
  - ≤ 640 px: คอลัมน์เดียว Preview และ Output เรียงลงมา (ลูกศรชี้ลง) dock ก็เรียงลงเช่นกัน แถวใน Settings เรียงลงมา การ์ดทีมแถวละ 2 ใบ Live bar เหลือแค่จุดกับปุ่ม **Open controller** ปุ่ม **Import folder** กับ **New tournament** บน Header หน้า Tournaments เหลือแค่ไอคอน (ชี้เพื่อดูชื่อ) ตารางกว้างเลื่อนซ้ายขวาได้

### 3.2 แผนที่หน้า

```
Tournaments (หน้าแรก, ไม่มี sidebar)
└─ [เปิดทัวร์] ─ Dashboard
                ├─ Match ─ Create match / Match detail ─ Game detail / Add result manually
                ├─ Teams ─ Team detail
                ├─ Match Controller (Create game → Live)
                ├─ Detection Asset
                ├─ Overlays Asset
                └─ Settings
```

| หน้า (`PAGES.*`) | ปุ่ม ← กลับไป |
| --- | --- |
| `tours` | — |
| `dashboard`, `match`, `teams`, `live`, `detasset`, `ovasset`, `settings` | — (เข้าจาก sidebar) |
| `newmatch`, `matchdetail`, `manual` | Match |
| `game` | Match detail (ถ้าเข้ามาจากที่นั่น) หรือ Match |
| `teamdetail` | Teams |

---

## 4. รายละเอียดแต่ละหน้า

### 4.1 Tournaments (หน้าแรก)

- หัว: "Your tournaments" + จำนวน, มีช่อง Search เมื่อมีทัวร์ตั้งแต่ 6 อันขึ้นไป
- การ์ดแบ่งเป็น **Now & upcoming** และ **Finished** (ตามวันจบ)
- การ์ดทัวร์: โลโก้ (หรือตัวย่อจากชื่อ เช่น Winter Cup → **WC**), ชื่อ (ขึ้นได้ 2 บรรทัด), เส้นเวลาวันเริ่ม–วันจบ, จำนวน Teams และ Matches
- **ไม่มี badge สถานะ** (ONGOING ฯลฯ) ถูกเอาออกตามแบบ
- ปุ่ม `···` บนการ์ด: Open · Edit · Show in folder · Remove from list (ถามยืนยัน "Its files stay in <โฟลเดอร์>", toast "Removed from list – files kept")
- ปุ่มบนขวา: **Import folder** (เพิ่มโฟลเดอร์ทัวร์ที่มีอยู่ ต้องมี `tournament.json`), **+ New tournament**
- ยังไม่มีทัวร์: empty state "No tournaments yet" พร้อม 2 ปุ่มเดียวกัน

**หน้าต่าง New tournament / Edit tournament**

| ช่อง | หมายเหตุ |
| --- | --- |
| Name | บังคับ ปุ่ม Create กดไม่ได้จนกว่าจะพิมพ์ |
| Start, End | ตัวเลือกวันที่ |
| Save in | เฉพาะตอนสร้าง: โฟลเดอร์ + **Change…** ข้อความใต้ช่องบอกผล เช่น "Saved to Documents\NREL Tournaments\Winter Cup" |

ปุ่ม: Cancel / **Create** (เปิดทัวร์ใหม่ทันที toast "Tournament created") หรือ **Save** ตอนแก้ไข

### 4.2 Dashboard

- แถวหัว: **Export data** (กดไม่ได้ถ้ายังไม่มีเกม) → ดาวน์โหลด `<ทัวร์> - rankings.xlsx` มี 3 ชีต (Team, Player, Hero ranking)
- แถวสรุป
  | กล่อง | เนื้อหา |
  | --- | --- |
  | Next match | ทีม + วันที่, **Set up game** (→ Match Controller) มีเกมสด: "● Live now", Game n, **Open controller** จบหมดแล้ว: "Every match is finished" + **+ New match** |
  | Matches | จบแล้ว / ทั้งหมด |
  | Games | ที่บันทึกแล้ว |
  | Teams | ในทัวร์นี้ |
- แท็บ **Team ranking / Player ranking / Hero ranking** + ช่อง Search
  | แท็บ | คอลัมน์ | เรียงตาม |
  | --- | --- | --- |
  | Team ranking | #, Team, Games, W, L, WR, Kills/g, Deaths/g, Gold/g | Win rate แล้วจำนวนชนะ |
  | Player ranking | #, Player, Team, Role, Games, WR, K/D/A, KDA, Score, Most played | Score เฉลี่ย |
  | Hero ranking | #, Hero, Picks, Win rate, Bans (15 อันดับแรก) | Picks แล้ว Bans |
- Hero ranking มีสวิตช์ **Full table**: ฮีโร่ทั้งหมด คอลัมน์ Σ, W, L, WR, %T (ถูกเลือกกี่ % ของเกม), Blue picks, Blue WR, Red picks, Red WR, Bans, Blue bans, Red bans คลิกหัวคอลัมน์เพื่อเรียง หัวตารางค้างอยู่ด้านบนเมื่อเลื่อนตาราง คอลัมน์ฝั่งน้ำเงินและฝั่งแดงใช้พื้นสีอ่อนของฝั่งและหัวคอลัมน์เป็นสีฝั่ง ส่วนตัวเลขใช้สีตัวอักษรปกติ (ตัวเลขสีแดงอ่านแล้วเหมือนค่าไม่ดี)
- ยังไม่มีเกม: "No saved games yet. Rankings fill in after the first game is saved." + **Create a game**

### 4.3 Match

- ตัวกรอง: All teams, Any picked hero, Any banned hero, Any date (หรือ Custom range…), **Clear all** และปุ่ม Export (Excel/CSV ของเกมในรายการ)
- ปุ่ม: **Add result manually**, **+ New match**
- ตาราง: ทีม A สกอร์ ทีม B, Format (BO3/BO5), Date (`18 Dec 2026` คลิกหัวเพื่อสลับลำดับ), Status (Not started / In progress สีฟ้า / Finished), ปุ่ม Open และ `···` (Remove match / Restore match แมตช์ที่ลบถูกซ่อน แต่เกมยังนับในอันดับ)
- แบ่งหน้า (Previous / 1 / 2 / Next)

#### 4.3.1 Create match (`newmatch`)

- ช่อง: **Team A** VS **Team B** (มีโลโก้ข้างช่อง ตัวเลือกแสดงเป็น `FS · FullSense` คือ ID ตามด้วยชื่อเต็ม), **Best of** 1 / 3 / 5 / 7 (ค่าเริ่มต้น 3), **Start date** (ช่องเลือกวัน มีวันที่แบบตัวหนังสืออยู่ข้างๆ เช่น `9 Dec 2026`)
- ข้อความแดงใต้ฟอร์ม: "Choose two different teams." (ปุ่มกดไม่ได้) · "This match already exists. Create opens it instead of making a second one." (ทีม วันที่ และรูปแบบซ้ำ)
- ปุ่ม: **Create & set up game 1** (→ Create game ใน Match Controller) / **Create only** (→ Match detail, toast "Match created")
- มีทีมไม่ถึง 2 ทีม: "Add at least two teams first." + **Go to Teams**

#### 4.3.2 Match detail (`matchdetail`)

- หัว: `BAC vs HN` + ชิปสถานะ (● Live · Game n / Finished / In progress / Not started)
- ปุ่ม: กำลังสด → **● Open controller**, ยังไม่จบ → **Add game by hand** + **Set up game n ›** (กดไม่ได้ และขึ้น "Another game is live" ถ้ามีเกมอื่นสดอยู่), จบแล้ว → ไม่มีปุ่ม
- `···`: Edit match · Remove match / Restore match
- กระดานสกอร์: โลโก้ 2 ทีม, สกอร์ `2 – 0`, ฝั่งแพ้จางลงเมื่อจบ ใต้กระดาน `BO3 · First to 2 wins · 2 Dec 2026`
- ตาราง **Games**: Game, Blue, Red, Draft (ไอคอนฮีโร่ 10 ตัว แต่ละฝั่งอยู่ในกล่องพื้นสีอ่อนของฝั่ง ขอบซ้ายสีน้ำเงิน / แดง และมีคำว่า `vs` คั่นกลาง), Winner (+ ป้าย "edited"), Time เกมที่ยังไม่มีผู้ชนะแสดง "Unfinished" / "Not counted" คลิกแถว → Game detail
- ยังไม่มีเกม: "No games played yet."
- หน้าต่าง **Edit match**: Best of (`BO3 · first to 2` ล็อกเมื่อเล่นไปแล้ว พร้อมข้อความ "The format is locked because N games have been played."), Date; Cancel / Save

#### 4.3.3 Game detail (`game`)

- หัว: `BAC vs HN · Game 1` + ป้าย "edited by hand" ถ้าแก้ด้วยมือ, **Edit all fields** (→ 4.3.4), `···` → Delete game (ถามยืนยัน "… is deleted for good. Rankings change.")
- บรรทัดสรุป: ผู้ชนะ · ความยาวเกม · วันที่ · BO
- 2 กล่อง (Blue, Red) ฝั่งชนะมีป้าย **Won** ไอคอนแบนอยู่หัวกล่อง
- ตาราง: ตำแหน่ง (Top / Jungle / Mid / Bot / Support), Player, Hero (ไอคอน + ชื่อ), K/D/A, Gold (`7.1k`), Score, Spell และ Ench. (แสดงเมื่อมีข้อมูล), Items (ไอคอน)

#### 4.3.4 Add result manually / Edit all fields (`manual`)

ฟอร์มเดียวใช้ 2 กรณี: กรอกผลเกมเอง และแก้ผลเกมที่บันทึกแล้ว

- **Cancel** และ **Save game** อยู่ในแถบบันทึกที่ติดมุมขวาล่าง ตำแหน่งเดียวกับปุ่ม Save changes ในหน้า Team detail ข้อความในแถบบอกผลของการบันทึก (`Not saved yet` / `Changes mark this game "edited by hand"`)
- กล่องบน
  | ช่อง | กรอกเอง | Edit all fields |
  | --- | --- | --- |
  | Match | dropdown แมตช์ | ล็อก 🔒 ("cannot be moved") |
  | Game | เลขอัตโนมัติ 🔒 | 🔒 |
  | Sides | ทีม BLUE ⇄ ทีม RED (สลับผู้เล่นและแบนไปด้วย) | เหมือนกัน |
  | Winner | dropdown (Choose…) | ล็อก 🔒 (อ่านจากเกม) |
  | Duration | `mm:ss` | ล็อก 🔒 |
  | Date | ตัวเลือกวันที่ | ตัวเลือกวันที่ |
- กล่องละฝั่ง: **Bans** (ช่องค้นหาฮีโร่ 4 ช่อง) แล้ว 5 แถว: Role, Name (เติมจากผู้เล่น main ของทีม), Hero, K, D, A, Gold, Score, Spell, Ench., Items (ช่องค้นหาไอเท็ม 6 ช่อง เรียง 2 แถว แถวละ 3 เพื่อให้ตารางพอดีจอ 1440 px โดยไม่ต้องเลื่อนแนวนอน)
- ช่องฮีโร่ แบน และไอเท็ม เป็น**ช่องค้นหา** พิมพ์เพื่อกรองรายการได้ ช่องฮีโร่และแบนมีไอคอนฮีโร่อยู่ข้างๆ ถ้าพิมพ์ชื่อที่ไม่มีในรายการ ระบบไม่รับ (toast `"Xyz" is not in the hero list`) และช่องกลับเป็นค่าเดิม ค่าที่บันทึกไว้แล้วต้องแสดงตามจริงเสมอ แม้ไม่อยู่ในรายการ (ห้ามแสดงเป็น "—" แล้วหายไปตอนบันทึก)
- กด Save โดยยังไม่เลือกผู้ชนะ: toast "Choose the winner"
- เกมที่บันทึกจากหน้านี้ถูกติดป้าย `edited` ("edited by hand") toast: "Game 3 saved" / 'Game updated – marked "edited by hand"'
- ยังไม่มีแมตช์: "Create a match first." + **+ New match**

### 4.4 Teams และ Team detail

**Teams**: การ์ดทีม (โลโก้หรือตัวย่อ, ชื่อ, ID, จำนวนผู้เล่นหลัก), การ์ด **+ New team**, ปุ่ม **Import teams…**, สวิตช์ **Show removed (N)** (แสดงเมื่อมีทีมที่ถูกลบ)

- คลิกการ์ด → Team detail
- เมนู `···` ของทีม: **Remove** (ถามยืนยัน ทีมยังอยู่ในเกมเก่า แต่เลือกในแมตช์ใหม่ไม่ได้ และ Restore ได้) ทีมที่ถูกลบมีแค่ **Restore** ไม่มี Edit เพราะคลิกการ์ดก็เปิดทีมได้
- **+ New team**: เปิดหน้า Team detail ว่างเป็น**แบบร่าง** ทีมยังไม่อยู่ในรายการ
  - เคอร์เซอร์อยู่ที่ช่อง Team name ทันที (placeholder "Team name") ช่อง ID มี placeholder "e.g. DRG"
  - ระบบเสนอ ID จากชื่อระหว่างพิมพ์ (Dragon Gate → `DG`, Bacon → `BAC` หรือ `BAC2` ถ้าซ้ำ) จนกว่าผู้ใช้จะแก้ ID เอง ID เป็นตัวพิมพ์ใหญ่
  - กล่อง Save: จุดส้ม `New team · not created yet` + **Cancel** (กลับหน้า Teams ไม่มีอะไรค้าง) และ **Create team** (กดไม่ได้จนกว่าจะมีชื่อและ ID)
  - Create team: ตรวจ ID ซ้ำ ("That ID is taken"), ตัดการ์ดสมาชิกว่าง, เพิ่มทีม, อยู่ที่หน้าทีมนั้นต่อ, toast "Dragon Gate created"
  - ออกจากหน้าหลังพิมพ์อะไรไปแล้ว: "Leave without saving?" "The new team Dragon Gate is not created yet." Cancel / Discard team ถ้ายังไม่ได้พิมพ์อะไรจะไม่ถาม
- ไม่มีหน้าต่างแยกของทีม การแก้ทีมทั้งหมดทำในหน้า Team detail

**Team detail**

- หัว: โลโก้ (คลิกเปลี่ยน), Team name, ID (ชื่อย่อที่ใช้ในแมตช์), สรุป `5 players · 1 sub · 1 coach · 2W 4L · 33% win rate`, ปุ่ม **Import players…**
- สมาชิกแบ่ง 3 กลุ่ม แต่ละกลุ่มมีการ์ดเพิ่มของตัวเอง
  | กลุ่ม | การ์ดเพิ่ม | หมายเหตุ |
  | --- | --- | --- |
  | Main players | Add player | ผู้เล่นตัวจริง 5 คน ใช้ในเกมและสถิติ |
  | Substitutes | Add substitute | มีตำแหน่งในเกมได้ |
  | Coach | Add coach | ไม่มีตำแหน่งในเกม ช่องชื่อเป็น "Nickname" รูปมีขอบสีทอง |
- **สเปกรูปผู้เล่น**: สี่เหลี่ยมจัตุรัส **600 × 600 px ขึ้นไป** PNG / JPG / WebP หน้าอยู่กลางรูป (ศีรษะถึงไหล่) บอกไว้ทุกจุดที่ใส่รูป รูปที่ไม่ใช่จัตุรัสจะแสดงส่วนบนเป็นหลัก (`background-position: 50% 20%`) เพราะหน้ามักอยู่ตรงนั้น
- **ใส่รูปที่การ์ดสมาชิก** จะเปิดหน้าต่าง **Frame the photo**: กรอบจัตุรัส 280 px มีวงกลมนำสายตา (เหมือนบนการ์ด) ลากเพื่อเลื่อน ใช้แถบเลื่อนหรือ mouse wheel เพื่อซูม (1–4 เท่า) มีภาพตัวอย่างวงกลมของการ์ด ชื่อไฟล์กับขนาด และเตือนเมื่อรูปเล็กกว่า 512 px กด **Use photo** บันทึกเป็นรูป 600 × 600 (PNG คงเป็น PNG เพื่อเก็บพื้นใส ที่เหลือเป็น JPEG 90 %) **Choose another…** เลือกไฟล์ใหม่ รูปแนวตั้งเริ่มที่ส่วนบนของรูป
- การ์ดสมาชิก: รูป (คลิกเปลี่ยน), In-game name, Real name, dropdown **สถานะในทีม** (Main player / Substitute / Coach, สีเทา) และ dropdown **ตำแหน่งในเกม** (Top / Jungle / Mid / Bot / Support, สีเขียว; ไม่มีสำหรับ Coach), ปุ่ม ✕ ลบ (ถามยืนยัน)
- เปลี่ยนสถานะ → การ์ดย้ายไปกลุ่มใหม่ทันที + toast "Kite moved to Substitutes"
- ลำดับข้อมูล: Main players อยู่ก่อนเสมอ (`sortSquad`) เพราะส่วนอื่นอ่าน 5 คนแรกเป็นตัวจริง

**การบันทึก (Save / Discard)**

- หน้านี้แก้ "สำเนา" ของทีม (`S.tdraft`) ข้อมูลจริงยังไม่เปลี่ยน
- กล่อง Save ชิดขวาล่าง ติดขอบล่างตอนเลื่อน
  - ไม่มีการแก้: แสดงเฉพาะ `✓ All changes saved`
  - มีการแก้: จุดส้ม `Unsaved changes` + ปุ่ม **Discard** และ **Save changes**
- Save: ตรวจ ID ซ้ำ, ถ้า ID เปลี่ยนให้แก้ ID ในแมตช์ทั้งหมด, ตัดการ์ดว่าง (ไม่มีชื่อ ชื่อจริง และรูป), toast "Saved"
- ออกจากหน้าโดยยังไม่ Save: ถาม "Leave without saving?" ปุ่ม Cancel / Discard changes
- ยกเว้น: Remove team และ Restore team มีผลทันที (ผ่าน confirm)

### 4.5 Match Controller (`live`)

มี 2 สถานะ: **Create game** (ยังไม่มีเกมสด) และ **Live** (มีเกมสดอยู่)

**Create game**

- ทั้งสามส่วนมีเลขขั้นตอน: **1 Choose the match**, **2 Check the sides**, **3 Scenes**
- คอลัมน์ซ้าย **1 Choose the match** (เฉพาะที่ยังไม่จบ): 2 ทีม, สกอร์ตอนนี้, `Game n · BO3` และ **+ New match** ด้านล่าง
- กล่องขวาของแมตช์ที่เลือก
  - มี autosave: แถบ "This game has an autosave at mm:ss." **Restore** / **Start fresh**
  - `Game 3 · BO3 · first to 2 wins · 18 Dec 2026`
  - การ์ด **Blue side** / **Red side**: โลโก้, ID, ชื่อเต็ม, จำนวนชนะในแมตช์นี้ และปุ่ม **⇄ Swap** ตรงกลาง ค่าเริ่มต้น: ทีม A เป็น Blue ในเกมคี่ เป็น Red ในเกมคู่
  - **Scenes** `· 4 of 5 selected` + `Overlay project <ชื่อ> Change ↻` (↻ = ดึง scene ล่าสุด) การ์ด scene แสดงภาพจริงขนาดย่อ คลิกเพื่อเปิด/ปิด ("Click a scene to turn it on or off for this game.")
  - ยังไม่มี scene: "No scenes yet · 1 Design and save scenes in Overlay Studio · 2 Import them here · 3 Pick the ones for this game" + **Import from Overlay Studio**
  - หน้าต่าง **Choose an Overlay Studio project**: รายการโปรเจกต์ + **+ Add scenes from a file…**
  - ปุ่มใหญ่ **Create game n** (กดไม่ได้ถ้าไม่ได้เลือก scene)
- ไม่มีแมตช์ค้าง: "No matches waiting" + **+ New match**

**Live: ส่วนหัว**

- `BAC vs HN`, `Game 3 · BO3 · 18 Dec 2026 · 12:48 (นาฬิกา) · ● Detecting / Waiting for detection / No data for N s · [Test data] · Autosaved 4s ago` (บันทึกสำรองทุก 10 วินาที)
- ปุ่ม **Test data** (ต่อจากสถานะ detection): ส่งเกมจำลองของแท็บ Live data (ฮีโร่ ban kill gold item เวลาในเกม) ไปทุก scene หน้าต่าง Clean output และ OBS เพื่อเช็คจอ Output ตอนมีข้อมูลครบก่อนเปิด ROV Detect ปิดอยู่ทุกครั้งที่เปิดแอป ระหว่างเปิด: ปุ่มเปลี่ยนเป็น **Stop test data** และมีแถบ "**Test data is on air.** The output shows a made-up game (heroes, kills, gold, items) until detection connects or you stop it." พร้อมปุ่ม **Stop test data** ปิดเองเมื่อ detection เชื่อมต่อ (toast "Detection connected – test data stopped, the real game is on air") และเปิดไม่ได้ระหว่างที่ detection ส่งข้อมูลจริงอยู่ (title "Detection is sending the real game") เมื่อปิด ค่าจำลองจะถูกล้างออกจากทุกจอ
- **นาฬิกาเกม** เดินเฉพาะตอนมีฉากขึ้นจอ: อยู่ที่ `00:00` จนกว่าจะกด **Output** ครั้งแรก หยุดเมื่อกด **Clear output** และเดินต่อจากเวลาเดิมเมื่อกด Output อีกครั้ง ส่วน Autosave ยังนับต่อแม้ไม่มีอะไรขึ้นจอ
- แถบหัว (รวมสถานะ On air และปุ่ม **End & save**) ค้างอยู่ด้านบนเมื่อเลื่อนหน้า
- กล่อง Scenes จัดแบบ Studio Mode ของ OBS (Preview | Output ▶ | Output แล้วตามด้วย dock Scenes · Scene transitions · Controls) และพอดีจอที่ 1280 × 800 จึงไม่มีอะไรตรึงไว้ขอบล่างของหน้าต่าง
- สถานะขึ้นจอ: `On air · <scene>` หรือ `Nothing on air` และปุ่ม **End & save**
- ปุ่ม **End & save** หน้าตาเป็นปุ่มขอบปกติ (ชี้แล้วเป็นสีแดง) และรอให้ Detection ถึงขั้น Summary (tooltip "Detection has not seen the Summary screen yet") ถ้ากดก่อนหน้านั้นจะถามก่อน: "End & save before the Summary screen?" (ยังไม่ได้กรอกผู้ชนะให้ Cancel / **End & save**) แล้วเปิดหน้าต่างตามปกติ เมื่อถึง Summary ขึ้น toast "Summary detected – End & save is unlocked" ปลดล็อกแล้วจะไม่ล็อกกลับจนจบเกม ถ้าโปรไฟล์ Detection ไม่มีฉาก Summary จะไม่ล็อกเลย
- ถ้า profile ที่เปิดอยู่ใน Detection / Overlay Studio ไม่ตรงกับของทัวร์: แถบ "Detection has X open, this tournament uses Y." **Switch**
- แท็บ **Controller** / **Live data**

**แท็บ Controller**

| ส่วน | เนื้อหา |
| --- | --- |
| Detection | **แสดงสถานะของ Detection Studio การเริ่ม/หยุดตรวจจับทำใน Detection Studio เอง** ไม่ใช่ที่นี่ แถบเต็มความกว้างเหนือ Scenes: ชื่อทางซ้าย ขั้นตอนเรียงแนวนอนมีเส้นเชื่อม สถานะทางขวา **แสดงสถานะอย่างเดียว ไม่มีปุ่ม** สถานะ (อ่านจากไฟล์สดของ Detection Studio ทุกวินาที): **● Detecting** (ไฟล์ถูกเขียนภายใน 5 วินาทีและเป็นหน้าจอเกม) · **Waiting for Detection Studio** (ยังไม่เห็นข้อมูลในเกมนี้ เปิดได้จาก sidebar) · **No data for N s** สีแดง (เคยส่งแล้วหยุด N นับขึ้น) ขั้นตอนจาก Detection Studio (ค่าเริ่มต้น: Ban / Pick → Gameplay (Battle Stats) → Summary) เดินตาม `scene` เสมอ (ไม่มีสวิตช์ AUTO กดขั้นตอนไม่ได้) ขั้นปัจจุบันขึ้น "Detecting now" ("Waiting for data" ตอนไม่มีข้อมูล ไม่ขึ้นอะไรก่อนข้อมูลแรก) ขั้นที่ผ่านแล้วมี ✓ เมื่อ Detection Studio ส่งข้อมูลครั้งแรกในเกม ระบบส่งชื่อทีมและผู้เล่นให้ (toast "Detection connected – team names and players sent" และ "Detection is back" เมื่อกลับมาหลังหลุด) วิธีส่งชื่อให้ Detection Studio ยังเป็นหัวข้อค้าง (หัวข้อ 10) |
| Layout | แบบ Studio Mode ของ OBS: **Preview** ซ้าย ลูกศร → ตรงกลาง **Output** ขวา (วางคู่กัน กว้างรวมไม่เกิน 1040 px) ด้านล่างมี 3 dock: **Scenes** · **Scene transitions** · **Controls** ที่ 1440 × 900 และ 1280 × 800 จอและ dock อยู่ในหน้าจอพร้อมกัน ต่ำกว่า 1100 px dock Scenes ขึ้นแถวเต็ม ต่ำกว่า 640 px เรียงลงทั้งหมด |
| จอ Monitor | Preview กับ Output แบ่งความกว้างสองข้างของลูกศร Preview แสดงเฟรมสุดท้ายของ scene (ไม่เล่น intro) Output เล่น intro **PREVIEW** / **OUTPUT** (ขึ้น "OUTPUT · ON AIR" สีแดงเมื่อออกอากาศ) ทั้งสองจอแสดง scene จริง ป้ายชื่อและชื่อ scene อยู่เหนือ scene เสมอ |
| Scenes dock | dock ซ้าย แบบรายการ Scenes ของ OBS: scene ละหนึ่งแถว (ไม่มีภาพย่อ) สองคอลัมน์ มีเลขปุ่ม **1–9** ข้างหน้า เลื่อนได้ถ้ารายการยาว คลิก = ใส่ Preview (ด้วย transition ที่ scene นั้นใช้ตอนเข้า) **ดับเบิลคลิก** = ใส่ Preview แล้วส่งขึ้นจอ แถวที่อยู่ใน Preview มีแถบเขียวและป้าย **Preview** แถวที่ออกอากาศมีแถบแดงและป้าย **On air** scene ที่มี In / Out ของตัวเองมีป้ายสีเทาเล็ก ๆ ต่อท้ายชื่อ (เช่น `Draft pick  Stinger / Fade`) |
| Output ▶ (Controls dock) | อยู่บนสุดของ dock Controls แบบปุ่ม Transition ของ OBS พร้อมส่ง: สีเขียว accent (`--acc` ตัวอักษรเข้ม) `Output ▶` In ของ scene ใน Preview (`Fade`) และ **Space** ส่ง Preview ขึ้นจอ เมื่อ Preview คือ scene ที่ออกอากาศอยู่: สีแดงทึบ (`--live` ตัวอักษรขาว จุดขาวกะพริบ) `● On air · Clear Esc` เอาลงจากจอ สีแดงใช้เฉพาะตอนออกอากาศ ถ้ายังไม่เปิด Clean output จะเปิดเต็มจอให้ก่อน |
| Scene transitions dock | dock ตรงกลาง แบบช่อง Scene Transitions ของ OBS แต่ **แต่ละ scene มี In (ขาเข้า) และ Out (ขาออก) ของตัวเอง** เล่นบน layer ของ scene นั้นเอง การ take จึงดูเป็นกราฟิกออกแล้วเข้า ไม่ใช่การเปลี่ยน scene ทั้งจอ **For**: **All scenes** (In / Out ที่ทุก scene ใช้) · **<scene ใน Preview> only** (In / Out ของ scene นั้นเอง แบบ Transition override ของ OBS ใช้ไม่ได้ถ้าไม่มี Preview) scene ที่ยังไม่มีของตัวเองขึ้น "Uses All scenes (…)." กับปุ่ม **Give <scene> its own** (เริ่มจากสำเนาของ All scenes) scene ที่มีแล้วแสดงการตั้งค่าและปุ่ม **Use All scenes** (ลบออก) ค่าของแต่ละ scene จำไว้ตามชื่อ scene ใน browser นี้ (`nrelTxScenes`) ใช้ได้ทุกเกม เรียงจากบนลงล่าง: **For** (เต็มความกว้าง), **Order** แล้วเป็นกรอบของฝั่งที่กำลังแก้: แท็บ **In · <style> | Out · <style>** (ตัวหนังสือ ฝั่งที่เลือกมีเส้นใต้สีเขียว) ใต้แท็บเป็นรายการ style (dropdown) กับปุ่ม **Properties** ข้างกัน ล่างสุดเป็นบรรทัดสรุป (บอกความยาวของแต่ละฝั่งด้วย) ปุ่ม **Properties** เปิดหน้าต่างแบบ "Properties for …" ของ OBS: หัว `Properties for 'In: Fade'` กับ All scenes / <scene> only, ภาพ preview ของการ take ด้วยค่าที่ตั้งและ Order ระหว่างตัวอักษร 2 ตัว **A** (แดง) และ **B** (เขียว): แต่ละรอบเล่นจากตัวที่อยู่บนจอไปอีกตัว (A → B แล้ว B → A …) จึงไม่ตัดกลับไป A ก่อน เล่นตอนเปิด (เห็น A ครู่หนึ่งก่อน) ทุกครั้งที่แก้ และเมื่อกด **Preview transition**, รายการ style, **Duration** (ช่องแสดง `400 ms` มีปุ่ม ▲ ▼ ทีละ 50 ms ช่วง 50–10000 ถ้าเป็น Cut ขึ้น "None" ถ้าเป็น Stinger ขึ้นจุด cut) **Scene animation** (animation ของ scene เองจาก Overlay Studio — event "When scene starts" / "When scene ends" และ keyframe — จะเล่นจังหวะไหนเทียบกับ transition ของฝั่งนี้ In: **With the transition** · **After the transition** (ค่าเริ่มต้น: transition เล่นก่อน แล้ว animation ของ scene จึงเล่น ระหว่างนั้น layer รออยู่ที่เฟรมแรกของ animation) · **Instead of it** (scene ที่มี animation ของตัวเองเข้าด้วย animation นั้นอย่างเดียวทันที scene ที่ไม่มีใช้ transition) Out: **Before the transition** (ขาออกของ scene เล่นก่อน transition เริ่มเมื่อขาออกจบ) · **With the transition** · **Instead of it** (layer ที่ไม่มี event "When scene ends" จะออกด้วย animation ของ "When scene starts" เล่นแบบขาออก) ค่าเริ่มต้น: **With the transition**), **Offset** (ms มีปุ่ม ▲ ▼ ทีละ 50 ms ช่วง −5000–5000 In: เลื่อน animation ของ scene ให้ช้าลง (+) หรือเร็วขึ้น (−) เทียบกับ transition Out: เลื่อน transition ซ่อนเมื่อเลือก Instead of it) และบรรทัดบอกจังหวะเป็นคำ เช่น "The scene's animation starts 150 ms after the transition starts; the transition takes 400 ms." ใน preview แถบสีขาวใต้ตัวอักษรแทน animation ของ scene และเล่นตามจังหวะนั้น และการตั้งค่าของ style ระหว่างที่ scene เดิมออก scene ที่กำลังเข้าจะซ่อนอยู่ layer ชั้นบนสุดที่หน้าตาเหมือนกันในทั้งสอง scene (ตำแหน่ง ขนาด หน้าตา และข้อมูลเดียวกัน รวม layer ข้างใน เช่น Scoreboard ที่อยู่ในสอง scene) จะอยู่นิ่ง ไม่เล่นทั้งขาออกและขาเข้า และเมื่อใช้ Out, then In layer เก่าจะหายไปหลังจาก layer ใหม่ขึ้นจอแล้วเท่านั้น จึงไม่กะพริบ take แบบนี้ไม่เล่น transition In และ Out (เพราะ transition ขยับทั้ง scene รวม layer ที่ใช้ร่วมด้วย) ทั้งสองฝั่งเล่นแบบ Instead of it ถ้าใช้ Instead of it scene ที่กำลังเข้าจะแสดงตั้งแต่เฟรมแรกของ animation ข้อมูลที่เปลี่ยนระหว่างที่ scene กำลังเข้าหรือออก (ROV Detect, นาฬิกา) จะขึ้นจอหลัง animation นั้นเล่นจบ animation จึงไม่ถูกตัด ปุ่ม **Defaults** (คืนค่าเริ่มต้นของ style นี้ รวม Duration และ Scene animation), **Preview transition**, **Cancel** (หรือ Esc หรือคลิกข้างนอก: ไม่บันทึก) และ **OK** (บันทึก) ระหว่างที่เปิดอยู่ ปุ่มลัดของ controller (1–9, Space, Esc) ใช้ไม่ได้ Style: **Cut** · **Fade** · **Fade to colour** (เลือกสี ค่าเริ่มต้นสีดำ; Out: จอค่อย ๆ เป็นสีนั้นและค้างไว้จน scene ถัดไปเข้า; In: จอเริ่มจากสีนั้นแล้วจางหาย) · **Slide** (Direction ← ↑ ↓ →: In เข้ามาจากด้านนั้นตามทิศลูกศร Out ออกไปตามทิศลูกศร) · **Wipe** (Shape: ขอบเลื่อน → ← ↓ ↑, ◯ วงกลมจากกลางจอ, ◎ วงกลมจากขอบ; **Softness** 0–100) · **Luma wipe** (Luma Wipe ของ OBS: **Pattern** 34 ลายตามชื่อใน OBS ตั้งแต่ Barndoor ถึง Zigzag มีรูปลายเล็ก ๆ ส่วนมืดมาก่อน; **Invert** Dark first / Bright first; **Softness** 0–100 ลายวาดขึ้นเองในแอป ไม่ได้ใช้รูปของ OBS) · **Stinger** (ไฟล์วิดีโอ, Cut at ms: scene โผล่ / หายตรงจุด cut) **Order** (อยู่ใต้ For เป็นของ scene ที่กำลังเข้า): **Out, then In** (ค่าเริ่มต้น: scene ที่ออกอากาศเล่น Out และขาออกของตัวเอง — event "When scene ends" หรือ intro ย้อนกลับ — จนจบ สูงสุด 5 วินาที แล้ว scene ใหม่จึงเข้า ของใหม่จึงไม่ขึ้นก่อน scene เดิมออกหมด) · **Together** (ออกและเข้าพร้อมกัน: layer ของ scene เดิมออกขณะที่ layer ของ scene ใหม่เข้า) บรรทัดสรุปเช่น `In Fade 400 ms · Out Slide 300 ms · Out, then In` การ take ใช้ In และ Order ของ scene ใหม่ กับ Out ของ scene ที่ออกอากาศอยู่ เล่นเหมือนกันทั้งจอ Output, หน้าต่าง Clean output และ OBS (ตัวเล่นตัวเดียว `src/shared/transitions.ts`) ค่าที่ตั้งส่งไปใน message `take` ถ้ากด take scene อื่นก่อนจบ ตัวใหม่เริ่มแบบสะอาด |
| Controls dock | dock ขวา แบบช่อง Controls ของ OBS: **Output ▶** (ด้านบน) และชิป **Clean output ▾** (ด้านล่าง) เอา scene ลงจากจอได้ด้วยปุ่ม **Output ▶** ตอนที่ขึ้น `On air · Clear` (เมื่อ Preview เป็น scene ที่ออกอากาศ) หรือกด **Esc** ได้ทุกเวลา |
| Clean output ▾ | อยู่ใน Controls dock ชิป `Clean output · Window / Display 2` หรือ `Clean output off` กล่องที่เปิด (เปิดขึ้นด้านบน)ขึ้น: Running / Not running, **Show as** In a window / Full screen, **Monitor** (เมื่อเต็มจอ), **OBS URL** พร้อม **Copy** (เฉพาะตอนเปิดผ่าน `server.js` ไม่มีในเวอร์ชันเว็บ), ขนาด · พื้นหลัง · **Change** (→ Settings), **Start clean output / Stop** |

**Clean output** = `output.html` หน้าต่างแยก ("NREL Engine – Clean output") แสดงเฉพาะ scene ที่ขึ้นจอ ให้ OBS จับด้วย Window Capture พื้นหลังและขนาดมาจาก Settings ถ้าเบราว์เซอร์บล็อกหน้าต่าง: toast "allow pop-ups for this page"

**OBS URL** = `output.html?remote=1` (เช่น `http://127.0.0.1:5600/output.html?remote=1`): ใส่ใน OBS ครั้งเดียวเป็น Browser Source ขนาดเท่า Clean output แสดง scene เดียวกับ Output ทุก TAKE และ transition โดยไม่ต้องเปิดหน้าต่าง Clean output พื้นหลังโปร่งใสเสมอ รับคำสั่งผ่าน `server.js` (`/api/onair`) จึงใช้ได้เฉพาะในเครื่องนี้ เมื่อ OBS เชื่อมต่อ (ใหม่) จะแสดง scene ที่ขึ้นจออยู่ก่อน ถ้า `server.js` รีสตาร์ต Match Controller ส่งสถานะขึ้นจอให้ใหม่ภายใน 5 วินาที Copy: toast "OBS URL copied"

**แท็บ Live data** (อัปเดตทุกวินาที)

- แถบตัวเลข: Scene, Phase, Game clock, Draft action, Draft timer, Acting (ผู้เล่นที่กำลังเลือก), Winner (MVP badge)
- แถบ kills และ gold: kills ฝั่งน้ำเงินกับแดง และ gold ของทีม
- ตารางละฝั่ง + ไอคอนแบน: ตำแหน่ง, Player (จากรายชื่อทีม), Hero (หรือ "picking"), K/D/A, Gold, Status (alive / dead พร้อมวินาทีเกิดใหม่), Items
- ท้าย: "Read from Detection Studio · <match id> · updated hh:mm:ss"

**End & save game n** (หน้าต่าง)

- **Detected matches** (เฉพาะเมื่อเจอ match id หลายตัว): รายการให้เลือก พร้อม "seen at mm:ss" ตัวสุดท้ายมีป้าย "latest"
- **Winner**: ปุ่มใหญ่ 2 ปุ่ม ฝั่งน้ำเงิน (ขอบน้ำเงิน) และฝั่งแดง (ขอบแดง) แต่ละปุ่มมีโลโก้ทีม `BLUE SIDE` / `RED SIDE` และ ID ปุ่มที่เลือกจะเต็มด้วยสีฝั่งและมีป้าย **Winner** เติมจาก MVP badge ถ้า Detect เห็นหน้า Summary ("Filled in from the MVP badge. Check it before saving.") ถ้าไม่เห็น: "Detection didn't see the Summary screen. Choose the winner."
- **Duration** (mm:ss แก้ได้)
- ปุ่ม: **Close without saving** (ตัวแดง ถามยืนยัน เก็บเป็น autosave ให้ Create game เสนอกู้คืน) · **Keep playing** · **Save game** (กดไม่ได้จนกว่าจะเลือกผู้ชนะ)
- Save: บันทึกเกมด้วยผู้เล่น main 5 คนแรกของแต่ละทีม, หยุด detect, → Match detail, toast "Game 3 saved – BAC wins"

### 4.6 Detection Asset

รูปที่ Detect ใช้เทียบ แบ่งเป็น bundle (เช่น Ban 30x30, Pick 45x45, Items 32x32, Digits 12x18)

**เชื่อมกับ ROV Detect**: bundle คือ asset groups ของ ROV Detect ใน `config/<profile>.json` (`asset_groups`) และตัวเลือก Detection profile แสดงไฟล์ profile ใน `config/` (ไม่รวม `roster.json` / `capture.json`)
- หาโฟลเดอร์ ROV Detect (โฟลเดอร์ที่มี `config/project.json`) จาก `ROV_DETECT` ถ้าไม่มีใช้ project ที่ Detection Studio รายงานล่าสุด ถ้าไม่มีอีกใช้ `rovdetect/` ในโฟลเดอร์ NREL Engine client บรรทัดใต้หัวข้อแสดงโฟลเดอร์ ถ้าไม่เจอจะมีชิป **ROV Detect not found** บอกว่าแสดง bundle ตัวอย่างและไม่บันทึก (เว็บเวอร์ชันเป็นแบบนี้เสมอ)
- ทุกการแก้เขียนลง profile นั้นทันที (Saved ✓): ชื่อ, ID, ชนิด (`image` / `glyphs`), compare size, ชื่อช่องว่าง, โฟลเดอร์ scene, region และ settings ในไฟล์คงเดิม ก่อนแก้ครั้งแรกของแต่ละรอบที่เปิดเซิร์ฟเวอร์ จะ copy ไฟล์ไว้ที่ `backup/<วันเวลา>/config/`
- รูปคือไฟล์รูปในโฟลเดอร์ของ bundle (รวมโฟลเดอร์ย่อยถ้า group เป็น recursive) **+ Add pictures** เขียนรูปลงโฟลเดอร์ capture ของ group (`capture_dir`) การลบรูปจะย้ายไฟล์ไปที่ `backup/<วันเวลา>/deleted/`
- ROV Detect อ่าน profile ตอนเปิด ต้องเปิด profile ใหม่ใน ROV Detect ถึงจะใช้ค่าที่แก้

- แถบบน (กรอบเดียว): ตัวเลือก **Detection profile** | แท็บ bundle เรียงแถวเดียว (ชื่อ, จำนวนรูป, `···` Duplicate bundle / Delete bundle — ถามยืนยัน ไฟล์รูปยังอยู่บนดิสก์) | **+ New bundle** ส่วนตั้งค่าและรูปของ bundle อยู่ด้านล่างเต็มความกว้าง
- กล่อง bundle: **Bundle name**, "Saved ✓" (บันทึกทันที)
- **Advanced** (พับไว้ แสดงสรุป `id · type · size`)
  | ช่อง | คำอธิบายใต้ช่อง |
  | --- | --- |
  | ID | The key Detection uses |
  | Type | Pictures or a digit font |
  | Compare size | Pictures are shrunk to this |
  | Empty-slot names | Names that mean "nothing here" (เช่น None, Empty) |
- **Folders**: **+ Add folder** แต่ละโฟลเดอร์แสดงชื่อ ที่อยู่เต็ม จำนวนรูป ปุ่ม **Open**, **Remove**
- **Pictures · N**: ช่อง Search pictures, **+ Add pictures** (คัดลอกเข้า bundle), แท็บกรองตามโฟลเดอร์ (All / แต่ละโฟลเดอร์) เมื่อมีหลายโฟลเดอร์
- รูปที่ชื่อใกล้กันมีเครื่องหมาย ⚠ ("close to …") ปุ่ม **⚠ N may be duplicates** กรองให้เห็นเฉพาะรูปเหล่านั้น

### 4.7 Overlays Asset

คลังรูปและวิดีโอที่ overlay ใช้ แบ่งเป็น **bundle** (ชุด) เช่น Default heroes (132), Hero cards (131), Items (116)

- แถบบน (กรอบเดียว): ตัวเลือก **Overlay Studio profile** | แท็บ bundle เรียงแถวเดียว (ชื่อ, จำนวน, `···` Duplicate bundle / Delete bundle) | **+ New bundle** ไม่แสดงสถานะถ้า Overlay Studio ที่เปิดอยู่ใช้ profile นี้แล้ว ถ้าไม่ตรงจะขึ้นป้ายส้ม "Overlay Studio has X open" + **Use X** ท้ายแถบ เนื้อหา bundle อยู่ด้านล่างเต็มความกว้าง
- ในแต่ละ bundle: Bundle name, ชนิด (HEROES / ITEMS), ช่องค้นหา, ตัวกรอง All / No image / No video, สลับ List / Grid
- ปุ่ม: **+ Add hero** (รอง, เพิ่มทีละตัว) และ **Import…** (หลัก, เพิ่มทีละมาก)
- ตาราง List: **Picture | Name | Video | ×**
  - Picture: คลิกเปลี่ยนรูป มี badge ▶ ถ้ามีวิดีโอ
  - Name + "Detected as" (ชื่อที่ Detect ใช้ ถ้าต่างจากชื่อแสดง)
  - Video: `+ Video` (จาง สว่างเมื่อชี้) หรือชิปชื่อไฟล์ ▶ `airi_pick.webm ▾` → เมนู Play preview / Replace… / Remove video
  - × ลบรายการ (ถามยืนยัน ไฟล์บนดิสก์ไม่ถูกลบ)
- Grid: การ์ดรูป ชื่อ ชิปวิดีโอ (ชื่อยาวตัดด้วย …)
- Bundle ว่าง: กรอบใหญ่ "Import a folder" + ปุ่ม Import…
- **รูปกับวิดีโอเก็บแยกช่อง**: layer ใน Overlay Studio ที่ตั้งเป็น Video ใช้วิดีโอ, layer ที่ตั้งเป็น Picture ใช้รูป, ถ้าตั้งเป็น Video แต่ไม่มีคลิปให้ใช้รูปแทน
- อยากได้หลายแบบต่อฮีโร่ (เช่น วิดีโอ Pick กับวิดีโอชนะ) ให้สร้างหลาย bundle แล้ว layer เลือก bundle เอง
- **บันทึกลงดิสก์ทุกครั้งที่แก้** (Saved ✓) แยกไฟล์ตาม Overlay Studio profile: `Documents/NREL Tournaments/Overlay assets/<profile>.json` (เปลี่ยนที่ได้ด้วย `ROV_OV_ASSETS` เว็บเวอร์ชันเก็บใน browser) เก็บ bundle ชื่อ และที่อยู่รูป/วิดีโอ ไม่ได้ copy ไฟล์สื่อ profile ที่ยังไม่เคยบันทึกเริ่มจากรูปที่มากับแอป ถ้าเขียนไฟล์ไม่ได้จะขึ้นข้อความแจ้ง และค่าที่แก้อยู่ได้จนกว่าจะ reload

**หน้าต่าง Add / Replace video (ทีละตัว)**

- ซ้าย: กรอบพรีวิวเล่นคลิปที่เลือก, ขวา: รายการคลิปในโฟลเดอร์ที่ชื่อเป็นของฮีโร่ตัวนั้น (ชื่อ, ชนิด, ความยาว, รูปย่อเล่นเมื่อชี้)
- ล่าง: `Folder: Hero videos (test) · Change…`, ปุ่ม **Choose a file…**, Cancel, Add video / Replace
- โฟลเดอร์ที่ใช้: ล่าสุดที่เลือก → ที่อยู่ของคลิปใน bundle → โฟลเดอร์เริ่มต้น
- ไม่มีคลิปของฮีโร่ตัวนี้: empty state "No clips named aoi_… in this folder" ปุ่ม Add ปิด

### 4.8 Settings

**Output**: หน้าตาของหน้าต่าง Clean output ที่ OBS เห็น (เปิด/ปิดจาก Match Controller)

| การตั้งค่า | ตัวเลือก |
| --- | --- |
| Background | **Black** (ดำล้วน ใช้กับกราฟิกเต็มจอหรือ Luma Key) · **Magenta** (ใส่ Color Key filter ใน OBS) · **Transparent** (เปิด "Allow transparency" ใน Window Capture ของ OBS) ข้อความใต้ปุ่มอธิบายตัวที่เลือก |
| Canvas size | 1920 × 1080 · 1280 × 720 · 2560 × 1440 · Custom (W × H, 320–7680 px) "Match your OBS canvas" |

หน้าต่าง Clean output ที่เปิดอยู่อัปเดตทันที

**Problem states** (Design preview): สวิตช์สำหรับดูหน้าจอเมื่อเกิดปัญหาแต่ละแบบใน prototype ดูข้อ 4.10 ไม่มีในแอปจริง

### 4.9 Overlay Studio (`studio.html`)

หน้าต่างแยกสำหรับออกแบบกราฟิก overlay ทีละ **scene** (เช่น Draft pick, In-game, Summary) แต่ละ scene มี **layer** ที่ผูกกับข้อมูลจาก Detect ได้
เปิดจาก TM: sidebar → Overlay Studio ↗ (`studio.html?tour=<id>`) ทัวร์หนึ่งมีโปรเจกต์ overlay ของตัวเอง
รายละเอียดเต็มอยู่ในบทที่ 12 รูปแบบไฟล์ layout และ renderer ดูใน [INTEGRATION.md](INTEGRATION.md)


### 4.10 หน้าจอเมื่อเกิดปัญหา

สิ่งที่แต่ละหน้าแสดงเมื่อเกิดปัญหา กฎ:

- แสดงปัญหา**ตรงจุดที่เกิด** ในตอนที่เกิด ไม่ขึ้นแถบเตือนทั้งหน้าไว้ล่วงหน้า
- บอก**เกิดอะไร อาจเกิดเพราะอะไร และต้องทำอะไร** โดยวิธีแก้เป็นปุ่ม
- **งานของผู้ใช้ไม่หาย**: ข้อมูลที่แก้ยังอยู่บนจอ เกมสดยังเดินต่อ และไม่ลบไฟล์บนดิสก์

ดูใน prototype ได้ที่ **Settings › Problem states (Design preview)** สวิตช์แต่ละตัวเปิดปัญหา 1 แบบ และ **Go to page ›** พาไปหน้าที่แสดงปัญหานั้น เบราว์เซอร์จำสวิตช์ไว้ ปิดสวิตช์เพื่อกลับเป็นปกติ สวิตช์นี้มีไว้ดูแบบเท่านั้น แอปจริงแสดงหน้าจอเหล่านี้เมื่อเกิดปัญหาจริง

| ปัญหา | ที่ไหน | ผู้ใช้เห็นอะไร | ปุ่ม |
| --- | --- | --- | --- |
| โฟลเดอร์ทัวร์หาย (ถูกย้าย เปลี่ยนชื่อ หรือไดรฟ์ไม่ได้เสียบ) | Tournaments | หมวด **Can't open** การ์ดสีแดง: ชื่อ, "Folder not found", สาเหตุที่เป็นไปได้, ที่อยู่เดิม | **Locate folder…** (เลือกโฟลเดอร์ ต้องมี `tournament.json`) · **Remove from list** (ถามยืนยัน ไม่แตะไฟล์บนดิสก์) |
| โฟลเดอร์ที่ Import ไม่ใช่ทัวร์ | Tournaments › Import folder | หน้าต่าง "This folder isn't a tournament": ไม่มี `tournament.json` ใน `<ที่อยู่>` ถ้า server แจ้งสาเหตุอื่นจะแสดงในกล่องแดง | Cancel · **New tournament** · **Choose another folder…** |
| บันทึกลงดิสก์ไม่ได้ (โฟลเดอร์อ่านอย่างเดียว ดิสก์เต็ม) | Team detail › Save | กล่อง Save เป็นสีแดง: `Couldn't save · the folder is read-only` (ชี้เพื่ออ่านเต็ม) ข้อมูลที่แก้ยังอยู่บนจอ | **Discard** · **Try again** |
| บันทึกลงดิสก์ไม่ได้ | Match Controller › End & save | กล่องแดงในหน้าต่าง: "Couldn't save game n. … The game is still running and its autosave is kept, so nothing is lost." | Close without saving · Keep playing · **Try again** |
| ไฟล์ asset ถูกย้ายหรือลบ | Overlays Asset | รูป: กรอบประแดงมี **!** (ชี้แล้วขึ้น "File not found: <ที่อยู่> · click to choose another") ชิปวิดีโอเป็นสีแดงมี **!** ตัวกรอง **⚠ Missing files N** | คลิกรูปเพื่อเลือกใหม่ · เมนูชิปวิดีโอ › Replace… / Remove video |
| โฟลเดอร์วิดีโอหาย | Add / Replace video | ท้ายหน้าต่าง `Folder: Hero videos · not found` รายการขึ้น "Can't open <โฟลเดอร์>. It may have been moved or renamed." พรีวิว "Folder not found" ปุ่ม Add กดไม่ได้ | **Change…** (โฟลเดอร์อื่น) · **Choose a file…** |
| โฟลเดอร์ที่ Import ไม่มีอะไรนำเข้าได้ | Overlays Asset › Import… › ขั้น 2 | กล่อง "No pictures or videos found": บอกโฟลเดอร์ และชนิดไฟล์ที่รองรับ ปุ่ม Next กดไม่ได้ | **‹ Back** (เลือกโฟลเดอร์อื่น) · Cancel |
| Detection หยุดส่งข้อมูล (Detection Studio ปิดหรือค้าง เกมไม่อยู่บนจอ) | Match Controller ขณะสด | หัว: จุดแดง "No data for N s" (วินาทีนับจากที่ Detection Studio เขียนไฟล์ครั้งล่าสุด) กล่อง Detection: สถานะสีแดง ขั้นปัจจุบันขึ้น "Waiting for data" scene ค้างไว้ตามเดิม กลับเป็น Detecting เองเมื่อข้อมูลกลับมา | ไม่มีปุ่มที่นี่: เปิด Detection Studio ใหม่ (sidebar) |

ที่มีอยู่แล้วใน prototype:

| ปัญหา | ผู้ใช้เห็นอะไร |
| --- | --- |
| หา Detection Studio ไม่เจอ (Detection Studio ↗, sidebar) | หน้าต่าง "Can't find Detection Studio" บอกที่อยู่ปกติ · Not now / **Choose file…** (จำไว้) |
| เบราว์เซอร์บล็อกหน้าต่าง Clean output | toast "The browser blocked the clean output window – allow pop-ups for this page" |
| Overlay Studio เขียนดิสก์ไม่ได้ | toast "Saved in this browser only. Run start-studio.bat to save to disk, or use Export." |
| ID ทีมซ้ำ | toast "That ID is taken" ปุ่ม Save / Create team ไม่ทำงาน |

ยังไม่ได้ออกแบบ (ให้ Dev ทำตามกฎด้านบน): ไฟล์ `tournament.json` หรือไฟล์เกมเสีย, อ่านไฟล์ snapshot จาก Detect ไม่ได้, ไฟล์โปรเจกต์ Overlay Studio หาย

---

## 5. Data model

### 5.1 โฟลเดอร์ทัวร์นาเมนต์

ค่าเริ่มต้น `Documents\NREL Tournaments\<ทัวร์>\`

```
tournament.json   ข้อมูลทัวร์
teams.json        Team[]
series.json       Series[] (แมตช์)
games\*.json      Game (ไฟล์ละ 1 เกม)
assets\           โลโก้ รูปผู้เล่น
```

**ชื่อฟิลด์บนดิสก์ต่างจากในแอปบางตัว** ตอนอ่านไฟล์ prototype แปลงไว้ใน `mapTour()` และ `mapGame()` แอปจริงต้องเขียนกลับด้วยชื่อบนดิสก์

| ในแอป | บนดิสก์ |
| --- | --- |
| `Series.a`, `Series.b`, `Series.bo` | `team_a`, `team_b`, `best_of` |
| `Tournament.created`, `detProfile`, `ovProfile` | `created_at`, `detect_profile`, `overlay_profile` |
| `Game.blue`, `Game.red` | `blue_team`, `red_team` (หรือ `blue.team`) ชื่อไฟล์เกม `<blue>_vs_<red>_game<n>.json` |
| `Player.k/d/a`, `ench` | `kda.kills/deaths/assists`, `enchantment` |
| `Member.squad` | **ยังไม่มีในไฟล์** ต้องเพิ่ม (ไม่มีค่า = `main`) |

### 5.2 Tournament

```js
{ id, name, game: 'ROV', start: 'YYYY-MM-DD', end: 'YYYY-MM-DD', logo, created,
  detProfile, ovProfile }          // โปรไฟล์ Detection / Overlay ที่ทัวร์นี้ใช้
```

### 5.3 Team และ Member

```js
Team   { tag, id, name, color, logo, logoPath, removed: false, members: Member[] }
Member { ign, name, role, squad, photo }
```

| ฟิลด์ | ค่า | หมายเหตุ |
| --- | --- | --- |
| `tag` / `id` | เช่น `BAC` | ID ที่แสดงในแมตช์ ต้องไม่ซ้ำในทัวร์ |
| `squad` | `main` \| `sub` \| `coach` | ไม่มีค่า = `main` |
| `role` | `top` \| `jungle` \| `mid` \| `bot` \| `support` \| `''` | Coach เป็น `''` เสมอ |
| ลำดับ `members` | main → sub → coach | 5 คนแรกของ main คือตัวจริงในเกม |

### 5.4 Series (แมตช์) และ Game

```js
Series { id, a, b, bo: 3 | 5, date, removed }      // a, b = Team.tag
Game   { id, sid, n, blue, red, win, dur: 'mm:ss', date, edited,
         bans:    { blue: [4 heroes], red: [4 heroes] },
         players: { blue: Player[5], red: Player[5] } }
Player { role, name, hero, k, d, a, gold, score, spell, ench, items: [6] }
```

- สถานะแมตช์คำนวณจากเกม: ไม่มีเกม = Not started, ชนะยังไม่ครบ `ceil(bo/2)` = In progress, ครบ = Finished
- `edited: true` เมื่อแก้ผลด้วยมือ (แสดงป้าย "edited by hand")

### 5.5 Overlay bundle

```js
Bundle { name, kind: 'heroes' | 'items', entries: Entry[] }
Entry  { key, label, image, video }    // key = ชื่อที่ Detect ใช้, label = ชื่อแสดง
```

`image` และ `video` เป็นที่อยู่ไฟล์ (คนละช่อง อิสระต่อกัน) ในแอปจริงของ Overlays Studio ฮีโร่มีช่อง `portrait`, `video`, `model`

---

## 6. Flow การนำเข้าข้อมูล (Import)

ทุก import มี 2 ขั้น: **1 · เลือกข้อมูล (โฟลเดอร์ หรือไฟล์) → 2 · ตรวจผล** และปุ่มยืนยันต้องบอกจำนวนที่จะเกิด

### 6.1 Import asset (Overlays Asset → Import…)

1. เลือกโฟลเดอร์ได้หลายโฟลเดอร์ (`+ Add another folder`, × เอาออก) รูปและวิดีโอจะอยู่โฟลเดอร์เดียวกันหรือแยกก็ได้
2. ระบบอ่านไฟล์ `.png .jpg .jpeg .webp` และ `.webm .mp4 .mov` แล้ว **จัดกลุ่มตามชื่อ**: `Aleister.png` + `aleister_pick.webm` = กลุ่มเดียว
3. หน้าตรวจผล
   - ป้ายสรุป: `✓ N heroes matched`, `N new or unknown names`
   - **New or unknown names**: แต่ละกลุ่มบอกว่ามี picture / video / picture + video และมี dropdown
     - `Use for <ฮีโร่> (suggested)` ถ้าชื่อใกล้เคียงฮีโร่ที่มี (ข้อ 7.2) พร้อมข้อความส้ม "Looks like …"
     - `+ Add as new hero` (ค่าเริ่มต้นเมื่อกลุ่มมีรูป)
     - `Skip` (ค่าเริ่มต้นเมื่อมีแต่คลิปและไม่ใกล้ใคร เช่น `tournament_opener.webm`)
     - เลือกฮีโร่ตัวอื่นเองได้
   - ฮีโร่ที่มีรูปหรือวิดีโออยู่แล้ว: **Replace them** / **Keep what they have**
   - `Matched heroes (N)` เปิดดูรายการจับคู่ได้ (รูปย่อจริง / คลิปเล่นเมื่อชี้)
   - ปุ่ม: Back / Cancel / `Update 135 heroes + add 3 new`
4. ถ้าฮีโร่มีหลายคลิป ใช้ `_pick` ก่อน แล้ว `_intro` แล้วอื่นๆ
5. หลัง import จำโฟลเดอร์วิดีโอไว้ใช้ในหน้าต่าง Add/Replace video

### 6.2 Import teams / players (Teams → Import teams…, Team detail → Import players…)

1. **Add file** (ขั้นตอน `1 · Add file → 2 · Check`) มีหัวตารางหรือไม่มีก็ได้ รับแถวจากไฟล์เท่านั้น ไม่มีช่องวางข้อความและไม่มีข้อมูลตัวอย่าง:
   - พื้นที่วางไฟล์ขนาดใหญ่: `Drop the .xlsx or .csv file here` · **Upload file…** · **Download template** ไฮไลต์ระหว่างลากไฟล์มาวาง
   - รับ template ที่กรอกแล้ว หรือชีตใดก็ได้ เป็น `.xlsx` (อ่านชีตแรก) หรือ `.csv`
   - อ่านแล้ว: พื้นที่นี้แสดงชื่อไฟล์และ `9 rows read` พร้อมปุ่ม **Change…** และ × (เอาออก) ปุ่ม **Next: check** กดไม่ได้จนกว่าจะมีไฟล์ที่มีแถว
   - ถ้าต้องแก้แถว ให้แก้ในไฟล์แล้วอัปโหลดใหม่
   - Teams page: `Team ID, Team name, In-game name, Real name, Position, Role`
   - Team detail: `In-game name, Real name, Position, Role`
   - **Download template** ได้ไฟล์ `.xlsx` เพื่อให้ชื่อภาษาไทยเปิดใน Excel ได้ถูกต้อง
   - ไฟล์ที่ไม่ใช่ `.xlsx` / `.csv` หรือไม่มีแถว: ขึ้น toast และไม่มีอะไรเปลี่ยน
   - Player photos (ไม่บังคับ) ตั้งชื่อรูปตาม in-game name เช่น `Raiden.png` (PNG, JPG หรือ WebP จัตุรัส 600 × 600 px ขึ้นไป): **Choose a folder…** หรือลากรูป / โฟลเดอร์มาวางที่ส่วนรูป ไฟล์อื่นถูกข้าม ใช้ตัวเลือกไฟล์ของ browser จึงใช้ได้ทั้ง Windows, Mac และเว็บ
   - แอปจริงต้อง copy รูปที่จับคู่ได้ไปไว้ในโฟลเดอร์ `assets\` ของทัวร์ตอนนำเข้า
   - **การจับคู่ชื่อผู้เล่น** (รูป ↔ ผู้เล่น และ "มีในทีมแล้ว" ↔ อัปเดต): เทียบ in-game name หลังแปลง Unicode NFKC ทำเป็นตัวพิมพ์เล็ก และตัดช่องว่างกับเครื่องหมายออก เก็บตัวอักษรทุกภาษา (ภาษาไทยรวมสระและวรรณยุกต์) และตัวเลขไว้ ดังนั้น `Kid1` ≠ `Kid2` และ `ไรเดน` ≠ `ไรเด้น` แต่ `Master Ton` = `master_ton.png` ส่วนชื่อฮีโร่ ไอเท็ม และคลิป ใช้วิธีจับคู่ของตัวเอง (ตัวอักษรอังกฤษเท่านั้น)
2. หน้าตรวจผล: แสดงชื่อไฟล์และจำนวนแถว จัดกลุ่มตามทีม แต่ละแถวมี checkbox, รูป, ชื่อ, สถานะในทีม, ตำแหน่ง, ผล
   - **รูปที่หาเจ้าของไม่เจอ** แสดงใต้รายการ (กล่องสีส้ม) พร้อมชื่อไฟล์และเมนู **Leave out** หรือเลือกผู้เล่นในไฟล์ เลือกแล้วผู้เล่นคนนั้นได้รูปนี้ (แทนรูปที่จับคู่ด้วยชื่อ) รูปยังอยู่ในรายการเพื่อเปลี่ยนใจได้ รูปจาก import ไม่ถูกครอบ แอปจริงควรให้ครอบทีหลังจากการ์ดสมาชิกได้
   - หน้า Teams ถ้ามีแถวที่ไม่มี Team ID (เช่น อัปโหลด template ของผู้เล่นมาที่หน้านี้): แสดงแถบสีส้ม `9 rows have no Team ID. This looks like the players template. Put them in [Choose a team… ▾]` รายการมีทุกทีม และ **New team…** (ช่อง Team ID + Team name ถ้า ID ซ้ำกับทีมที่มีอยู่ ขึ้น `That ID is taken – choose it from the list instead` และแถวยังไม่ถูกเลือก) เลือกแล้วแถวเหล่านั้นเข้าทีมนั้นและนำเข้าได้ แถวที่มี Team ID ของตัวเองยังใช้ ID เดิม
   - `New` / `Updates` (มีชื่อนี้ในทีมแล้ว → อัปเดต ไม่สร้างซ้ำ) / ป้าย `New team`
   - แถวสีส้ม = ต้องตรวจ: Role หรือ Position ไม่รู้จัก (ตำแหน่งตั้งเป็น `top (default)`), ไม่มีชื่อ หรือไม่มี Team ID (สองกรณีหลังนำเข้าไม่ได้)
   - คำบนปุ่มใช้คำเดียวกับสรุปด้านบน เช่น `Add 1 team, add 9 new members, update 1`
   - แถบขั้นตอน `1 · Add rows → 2 · Check` ยังแสดงในขั้นตรวจสอบ
3. จาก Team detail: ผลไปอยู่ในสำเนา ต้องกด Save changes (toast บอก "press Save to keep them")

---

## 7. กฎการจับคู่ชื่อ

### 7.1 การเทียบชื่อ (`normName`, `ignKey`)

**ฮีโร่ ไอเท็ม คลิป (`normName`)**: ตัวพิมพ์เล็ก ตัดทุกอย่างที่ไม่ใช่ตัวอักษร a–z: `Kil Groth`, `kil_groth`, `KilGroth` → `kilgroth`

**ผู้เล่น (`ignKey`)**: แปลง Unicode NFKC ทำเป็นตัวพิมพ์เล็ก แล้วเก็บตัวอักษรทุกภาษา (รวมสระและวรรณยุกต์) และตัวเลข: `Master Ton`, `master_ton` → `masterton`; `Kid1` ≠ `Kid2`; `ไรเดน` ≠ `ไรเด้น` ห้ามใช้ `normName` กับชื่อผู้เล่น เพราะตัดตัวเลขและภาษาไทยทิ้ง ผู้เล่นคนละคนจะถูกนับเป็นคนเดียวกัน
ชื่อคลิปตัดคำท้ายด้วย `CLIP_SUFFIX`: `_pick`, `_intro`, `_idle_loop`, `_loop`, `_showcase`, `_anim`, `_clip`

### 7.2 ชื่อใกล้เคียง (`nearEntry`)

- ใช้ edit distance (Levenshtein) ระหว่างชื่อที่ normalize แล้ว
- แนะนำได้เมื่อชื่อยาว ≥ 4 ตัว และระยะ ≤ `max(1, floor(ความยาว / 4))`
- ไม่แนะนำฮีโร่ที่ได้ไฟล์ชนิดเดียวกันจาก import ครั้งนี้แล้ว (รูปผิดชื่อไปหาฮีโร่ที่ยังไม่มีรูปในชุดนี้ได้)
- ชื่อกำกวม (เช่น `flowbornadc` ใกล้ทั้ง Flowborn ADC F และ M) จะไม่เดา

### 7.3 คำที่ยอมรับใน Import teams

| ช่อง | คำที่เข้าใจ |
| --- | --- |
| Position | top, dsl, clash → top · jungle, jg, jung, jungler → jungle · mid, middle → mid · bot, adc, carry, abyssal, farm lane → bot · support, sup, roam, roamer → support |
| Role | main, main player, starter, player, (ว่าง) → Main player · sub, substitute, reserve, bench → Substitute · coach, head coach, analyst → Coach |

---

## 8. API ของ local server (`server.js`, พอร์ต 5600, `ROV_STUDIO_PORT`)

| Route | Method | หน้าที่ |
| --- | --- | --- |
| `/api/tm/tours` | GET | รายการทัวร์จากโฟลเดอร์ทัวร์ พร้อม teams, series, games |
| `/api/tm/addtour` | POST `{path}` | เพิ่มโฟลเดอร์ทัวร์ที่มี `tournament.json` |
| `/api/tm/file?t=&p=` | GET | รูปในโฟลเดอร์ทัวร์ (โลโก้ รูปผู้เล่น) |
| `/api/tm/heroes` | GET | รายชื่อฮีโร่ ไอเท็ม และโฟลเดอร์รูป ถ้าไม่มี program pack (`<pack>/ASSET/…`) ใช้รูปที่มากับ repo ใน `asset/` (icon, card, pick, ban, item) แบบเดียวกับเว็บเวอร์ชัน |
| `/api/tm/pic?kind=&f=` | GET | รูปฮีโร่/ไอเท็มตามชนิด (icon, pick, ban, card, item) |
| `/api/tm/ls?path=&ext=` | GET | รายการโฟลเดอร์และไฟล์ (ใช้ใน import และตัวเลือกโฟลเดอร์ในแอป) |
| `/api/tm/media?p=` | GET | ไฟล์วิดีโอหรือรูปที่ผู้ใช้เลือก (เฉพาะ .webm .mp4 .mov .png .jpg .webp) |
| `/api/tm/pick` | POST `{kind, title, start, ext}` | เปิดหน้าต่างเลือกไฟล์/โฟลเดอร์ของ Windows (`pick.ps1`) |
| `/api/tm/reveal` | POST `{path}` | เปิดโฟลเดอร์ทัวร์ใน File Explorer |
| `/api/tm/detect` | GET | สถานะ Detection Studio (scenes, profile) จาก `NREL/control/detect_status.json` |
| `/api/tm/ovassets?profile=` | GET / PUT | bundle ของ Overlays Asset ของ Overlay Studio profile หนึ่ง (4.7) GET → `{format:'nrel-overlay-assets', version:1, profile, saved, bundles}` หรือ `{profile, bundles:null}` ถ้ายังไม่เคยบันทึก PUT `{bundles}` เขียนไฟล์ ชื่อ profile ใช้ A–Z a–z 0–9 เว้นวรรค _ . - |
| `/api/tm/detassets?profile=` | GET / PUT | Detection asset = asset groups ของ ROV Detect (4.6) GET → `{root, profile, profiles, groups:[{id, name, kind, dirs, recursive, capture_dir, size, empty_names, pics:[{file, folder}]}]}` หรือ `{root:null}` ถ้าไม่มี ROV Detect (`sw.js` เป็นแบบนี้เสมอ) PUT `{groups}` เขียน `asset_groups` ลง `config/<profile>` ส่วนอื่นของไฟล์คงเดิม |
| `/api/tm/detpic?profile=&group=` | GET / POST / DELETE | รูปหนึ่งรูปของ group: GET `&f=` แสดงรูป, POST `{name, data}` (data URL PNG/JPG/WebP) เพิ่มลง `capture_dir` (409 ถ้าชื่อซ้ำ), DELETE `&f=` ย้ายไป `backup/` ใช้ได้เฉพาะไฟล์ในโฟลเดอร์ของ group |
| `/api/onair` | POST `{type:'cfg'\|'take'\|'clear'\|'data'\|'assets'\|'snapshot', …}` (snapshot = Test data) · GET | Match Controller → OBS: message เดียวกับที่ส่งให้หน้าต่าง Clean output GET ได้ `{boot, followers, onAir, page}` เวอร์ชันเว็บตอบ 404 |
| `/api/onair/stream` | GET (server-sent events) | `output.html?remote=1` ต่อเข้ามา ได้ cfg, assets, data, snapshot และ scene ที่ขึ้นจออยู่ (แบบ cut) ก่อน แล้วตามด้วยทุก message ใหม่ |
| `/api/project`, `/api/tours`, `/api/snapshot`, `/api/asset`, `/api/convert`, `/api/ffmpeg`, `/api/program` | — | ของ Overlay Studio และ player ดู INTEGRATION.md |

หน้า: `/`, `/studio.html`, `/player.html` (หรือ `/player`, `/output`), `/output.html` และ `/renderer.js` มาจากไฟล์ที่ build แล้วใน `dist/` (`npm run build`) ส่วน `/asset/…`, `/project/…` และ `/tours/…` มาจากโฟลเดอร์ repo และโฟลเดอร์ทัวร์ URL ทั้งหมดเหมือนเดิมหลังย้ายไป React

**ที่ต้องเพิ่มในแอปจริง**: route เขียนข้อมูลทัวร์ (teams, series, games, tournament) และ asset bundle ลงดิสก์ ซึ่ง prototype ยังไม่มี
**ความปลอดภัย**: `/api/tm/media` ใน prototype อ่านไฟล์ได้ทุกที่ตามนามสกุล แอปจริงควรจำกัดเฉพาะโฟลเดอร์ที่ผู้ใช้เลือกไว้

---

## 9. Design system

### 9.1 สี (CSS variables)

| Token | ค่า | ใช้กับ |
| --- | --- | --- |
| `--bg` | `#232323` | พื้นหลักของหน้า |
| `--side` | `#161616` | sidebar |
| `--panel` | `#1b1b1b` | กล่อง, header |
| `--card` | `#2a2a2a` | การ์ด |
| `--field` / `--line` | `#3a3a3a` | ช่องกรอก, เส้น |
| `--ink` | `#f2f2f2` | ตัวอักษรหลัก |
| `--mute` | `#a8a8a8` | ตัวอักษรรอง สีเทาที่มีข้อมูลต้องมีความต่างสีกับพื้นอย่างน้อย 4.5:1 (บนพื้น `#1b1b1b` ต้องสว่างอย่างน้อย `#8f8f8f`) สีเทาเข้มกว่านั้นใช้กับเส้นและเส้นคั่นเท่านั้น |
| `--acc` | `#d2ff6a` | สีหลัก (ปุ่มหลัก, ตำแหน่งในเกม, ชื่อทัวร์, ปุ่ม Output ตอนพร้อม) |
| `--accInk` | `#141414` | ตัวอักษรบนสีหลัก |
| `--red` | `#ff5a5a` | ลบ, อันตราย |
| `--live` | `#e5383f` | สถานะสด, ปุ่ม Output ขณะออกอากาศ |
| `--blue` / `--redt` | `#9cc3ff` / `#ffa3ae` | ฝั่ง Blue / Red |
| ส้มเตือน | `#f3c26b` บนพื้น `#2a2213` | Unsaved changes, แถวที่ต้องตรวจ, Looks like … |

วันที่บนหน้าจอเขียนแบบ `18 Dec 2026` (วัน เดือนย่อ ปี) เสมอ ไฟล์ที่ส่งออกใช้ `dd/mm/yyyy` ได้

### 9.2 ตัวอักษร

`"Segoe UI", system-ui, sans-serif` · ชื่อทัวร์ 22–32 px (clamp) weight 800 · h2 22 px weight 800 sentence case · ปุ่ม weight 700 ไม่ตัวพิมพ์ใหญ่ทั้งหมด · Overlay ใช้ Barlow Condensed และ Kanit

### 9.3 Components

| Component | การใช้ |
| --- | --- |
| ปุ่ม `pri` (เขียว) | การกระทำหลัก 1 ปุ่มต่อพื้นที่ เช่น Import…, Save changes, Next |
| ปุ่ม `ghost` / `line` | การกระทำรอง เช่น Cancel, Back, + Add hero |
| ปุ่ม `txt` | ลิงก์ในบรรทัด เช่น Change…, Remove logo |
| ไอคอน × สีเทา | ลบรายการ (แดงเมื่อชี้) |
| Modal (`wide` สำหรับหน้าตรวจผล) | หัวข้อ, `1 · … → 2 · …` ถ้ามีหลายขั้น, ท้าย: Back ซ้าย, Cancel + ปุ่มหลักขวา |
| Confirm | หัวข้อคำถาม, คำอธิบายผลกระทบ, ปุ่มยืนยันบอกการกระทำ (สีแดงถ้าอันตราย) |
| Pop menu (`···`, ชิป ▾) | รายการคำสั่ง, คำสั่งอันตรายอยู่ล่างสุดคั่นด้วยเส้น |
| Toast | ผลลัพธ์สั้นๆ หลังทำงาน เช่น "120 videos imported" แสดงที่มุมซ้ายล่าง 2 วินาที ไม่บังปุ่มหรือส่วนควบคุมของหน้า |
| Seg (ปุ่มกลุ่ม) | เลือก 1 จากหลายทาง เช่น List/Grid, Replace/Keep |
| Chip สรุป (`vsum`) | ตัวเลขสรุปบนหน้าตรวจผล: เขียว = ปกติ, ส้ม = ต้องตรวจ |
| Pill select | dropdown ในการ์ดผู้เล่น (สถานะสีเทา, ตำแหน่งสีเขียว) |
| แถบบันทึก (Save bar) | ปุ่ม Save / Cancel ของฟอร์มทั้งหน้า ติดมุมขวาล่าง (Team detail, Add result manually) |
| ช่องค้นหา | เลือกจากรายการยาว (ฮีโร่, ไอเท็ม) พิมพ์เพื่อกรอง มีไอคอนข้างๆ ไม่รับชื่อที่ไม่มีในรายการ |
| Popover | กด Esc ปิด popover ที่เปิดอยู่ (Clean output) โดยไม่มีผลอย่างอื่น |

---

## 10. เรื่องที่ยังเปิดอยู่

| เรื่อง | สถานะ |
| --- | --- |
| ชื่อเรียกใน Overlay Studio ("Templates") | **ตัดสินใจแล้ว**: ใช้ชื่อเดิม |
| `+ Video` ในทุกแถวของ Overlays Asset | **ตัดสินใจแล้ว**: แสดงตลอด (จาง สว่างเมื่อชี้) |
| Detection Studio | **ตัดสินใจแล้ว**: ยังไม่อยู่ในงานออกแบบนี้ เชื่อมเฉพาะ asset groups (4.6) |
| หน้าจอแคบ (< ~600 px) | ตาราง Overlays เลื่อนแนวนอนเล็กน้อย, "Saved ✓" ทับป้ายชนิด bundle (ยอมรับได้สำหรับเดสก์ท็อป) |
| `Ban.png` ในโฟลเดอร์ไอคอน | ถูกเสนอเป็นฮีโร่ใหม่ตอน import ผู้ใช้ต้องเลือก Skip เอง |
| ทดสอบบนแท็บเล็ตและทดสอบกับผู้ใช้จริง | ยังไม่ได้ทำ (ดู [UX-REVIEW.md](UX-REVIEW.md)) |

---

## 11. Checklist สำหรับรับงาน

- [ ] แก้ทีมแล้วรีโหลดแอป ข้อมูลยังอยู่หลัง Save และหายถ้า Discard
- [ ] ออกจากหน้าทีมที่ยังไม่ Save ต้องถามก่อน
- [ ] กด + New team แล้วออกโดยไม่กด Create team ต้องไม่มีทีมค้างในรายการ
- [ ] Import asset จากโฟลเดอร์ ICON 300x300 + Hero videos (test): ได้ 131 ฮีโร่ matched, คลิปสะกดผิด (`amil_pick`) เข้า Amily
- [ ] Import teams ด้วยไฟล์ template `.xlsx` ที่กรอกแล้ว: Team ID แต่ละอันกลายเป็นทีม นับ main / sub / coach ถูก แถวที่ผิดเป็นสีส้ม
- [ ] Import players โดยในทีมมี `Kid1` อยู่แล้ว และในไฟล์มี `Kid2`: Kid2 ถูกเพิ่มเป็นคนใหม่ Kid1 ไม่เปลี่ยน ชื่อภาษาไทยที่ต่างกันแค่วรรณยุกต์ยังแยกกัน
- [ ] เกมที่บันทึกจาก Match Controller ใช้ผู้เล่น main 5 คนแรกของแต่ละทีม
- [ ] ไม่มีข้อมูลจำลองแสดงบนจอ Output จริง ยกเว้นตอนเปิด Test data (และมีแถบ Test data ขึ้นอยู่)
- [ ] ทุกหน้าตรวจผลไม่เปลี่ยนข้อมูลจนกว่าจะกดยืนยัน
- [ ] ปัญหาทุกแบบในข้อ 4.10 แสดงตรงจุดที่เกิด มีวิธีแก้ และงานของผู้ใช้ไม่หาย
- [ ] Overlay Studio: Save แล้วเปิดใหม่ได้ scene และ layer ครบ, Preview (Tab) ตรงกับหน้าต่าง Output ทุกพิกเซล

---

## 12. Overlay Studio (รายละเอียด)

### 12.1 Layout

```
┌ Top bar ─ Ov <ทัวร์> · File Edit Help · <ชื่อโปรเจกต์> ··· TOURNAMENT <แมตช์> ▾ · ● Sample data · Preview · Save ┐
├ Toolbar ─ เครื่องมือ (ซ้าย) · ตัวเลือกของเครื่องมือ / จัดแนว / Smart guides · Zoom (ขวา) ────────┤
├ Layers ─┬─ แท็บ scene  [+] ──────────────────────────┬─ Properties ──────────────────────┤
│ Search  │                                             │ (เปลี่ยนตามสิ่งที่เลือก)            │
│ tree    │   Canvas + ไม้บรรทัด                          │                                   │
│ ⧉ ⎘ 🗑  │                                             │                                   │
└─────────┴─────────────────────────────────────────────┴───────────────────────────────────┘
```

- คอลัมน์ซ้ายและขวาลากปรับความกว้างได้ (เส้นคั่น "Drag to resize") ขนาดถูกจำไว้ (`localStorage` คีย์ `rovStudio.ui3`)
- **Top bar**
  - ป้าย Tournament (เฉพาะตอนเปิด Studio จากทัวร์ `?tour=<id>`): `TOURNAMENT <แมตช์>` (เช่น `FS vs KS · Game 3 · 18 Dec`) จอออกแบบแสดงข้อมูลทัวร์ของแมตช์นั้น (ทัวร์ แมตช์ ทีม ผู้เล่น ตามคีย์ใน 12.7) ทับข้อมูลเกม เหมือนตอนออกอากาศ และรูปฮีโร่ การ์ด ไอเทมจาก Overlays Asset คลิก: เมนูเลือกเกมที่เปิดใน controller (`… (in controller)` อยู่บนสุด เป็นค่าเริ่มต้น), ทุกแมตช์ของทัวร์ (เกมถัดไป หรือเกมสุดท้ายถ้าจบแล้ว ฝั่งตามที่ controller ตั้ง ทีม A อยู่ฝั่ง blue ในเกมคี่) และ **Sample teams** (ข้อมูลตัวอย่างในแอป) จำตัวเลือกไว้ต่อทัวร์ใน browser นี้ และอัปเดตตาม Tournament Manager เมื่อข้อมูลเปลี่ยน
  - ป้ายแหล่งข้อมูล: `Sample data` (จุดเทา, ไม่มีเกม แสดงข้อมูลตัวอย่าง), `Live data` (จุดเขียว, รับข้อมูลจาก Detect), `File · <ชื่อไฟล์>` (พรีวิวจากไฟล์ snapshot, คลิกเพื่อ "Stop using file")
  - **Preview** (Tab): ดู scene แบบขึ้นจอจริง ซ่อนเครื่องมือทั้งหมด มีแถบล่างเลือก scene, แหล่งข้อมูล และปุ่ม Play animation (Space), Esc กลับ
  - **Save** (Ctrl+S): ไม่มีอะไรเปลี่ยนแสดงเป็น `Saved` (ปิด)
- **เปิดครั้งแรก (โปรเจกต์ว่าง)**: ขึ้นหน้าต่าง **Choose scenes** เลือก template ได้หลายอัน (ช่อง Selected ด้านขวา) ปุ่ม Skip / Create ก่อนเลือกอะไร ช่อง Selected ขึ้น `Nothing selected yet` (ไม่มีภาพตัวอย่าง) และมีข้อความใต้ปุ่มบอกให้เลือกอย่างน้อย 1 template หรือกด Skip ปุ่ม Create กดไม่ได้ เลือกแล้วจึงแสดงภาพตัวอย่างกับรายการที่เลือก และปุ่มเป็น `Create 2 scenes`

### 12.2 เมนู

| เมนู | รายการ |
| --- | --- |
| File | New scene… · Save (Ctrl+S) · Open… (Ctrl+O) · Export… (Ctrl+E) · Preview with File… · Revert |
| Edit | Undo (Ctrl+Z) · Redo (Ctrl+Shift+Z) · Cut · Copy · Paste · Duplicate (Ctrl+J) · Delete (Del) · Select all (Ctrl+A) · Deselect (Ctrl+D) |
| Help | Keyboard shortcuts… (?) · Quick start |

### 12.3 Scene (แท็บเหนือ canvas)

- แต่ละแท็บคือ 1 scene ตรงกับ scene ที่ Match Controller เลือกขึ้นจอ (ค่าเริ่มต้นของทัวร์ใหม่: Draft pick, In-game, Summary, Player stat, Player Key)
- ดับเบิลคลิกชื่อเพื่อเปลี่ยนชื่อ, ลากแท็บเพื่อเรียงลำดับ, `+` = New scene (เปิดหน้าต่าง template เพิ่ม scene โดยไม่ทับของเดิม) × (title "Delete scene") และคลิกขวา › **Delete scene** ลบ scene ออกจาก project หลังถามยืนยัน: "Delete scene “Draft pick”? Its 185 layers go with it. Undo (Ctrl+Z) brings it back until you close Overlay Studio." **Cancel** · **Delete scene** (สีแดง) toast "Deleted scene “Draft pick”" พร้อม Undo ลบ scene สุดท้ายไม่ได้ ("A project needs at least one scene.")
- **Overlay Studio ↗** เปิด project ที่บันทึกไว้ของทัวร์นาเมนต์ต่อจากที่ทำค้างไว้ หน้าต่าง template ขึ้นเองเฉพาะตอนที่ทัวร์ยังไม่มี project เพิ่ม scene ภายหลังได้ด้วย `+`, **File › New scene…** หรือคลิกขวาที่แท็บ › **New scene**
- **Template** (หน้าต่าง New scene): แท็บหมวด All / Draft pick / In-game / Summary / …, ช่องค้นหา, การ์ดพรีวิว
  | Template | หมวด |
  | --- | --- |
  | Blank scene (1920 × 1080) | — |
  | League lower third | Draft pick |
  | Bottom player cards | Draft pick |
  | Side player cards | Draft pick |
  | In-game top bar | In-game |
  | Summary board | Summary |
  | Player stat card | Player stat |
  | Key players | Player Key |
- เพิ่ม template ใหม่ในโค้ด: รายการ `{id, name, cat, build}` ใน `studio.html` (ส่วน templates)
- ไม่ได้เลือก layer: Properties แสดง **Scene** (ชื่อ) และ **Size** (ปุ่มเปิด Canvas size: 320–4096 × 180–2160 px)

### 12.4 เครื่องมือ (Toolbar)

| เครื่องมือ | ปุ่มลัด | การใช้ |
| --- | --- | --- |
| Move | V | คลิกเลือก group · ดับเบิลคลิกเข้าไปใน group · Ctrl+คลิก เลือก layer เดียว · Alt+ลาก = คัดลอก · Shift = เพิ่มในการเลือก |
| Rectangle | U / M | ลากวาด · Shift = สี่เหลี่ยมจัตุรัส · คลิกเดียว = ขนาดเริ่มต้น |
| Ellipse | O | ลากวาด · Shift = วงกลม |
| Text | T | คลิกหรือลากแล้วพิมพ์ · Enter จบ |
| Image / Video | Ctrl+Shift+P (Place) | ลากกรอบแล้วเลือกไฟล์ หรือวางไฟล์รูป/วิดีโอบน canvas ได้เลย |
| Progress bar | — | ลากวาด แล้วตั้ง Properties › Data › Use for: Bar fill |
| Hand | H / กด Space ค้าง | เลื่อน canvas |
| Zoom | Z | คลิกซูมเข้า · Alt+คลิก ซูมออก |

**แถบตัวเลือก (ขวาของเครื่องมือ)** เมื่อใช้ Move:
- **Auto-select**: `Group` (คลิกเลือกทั้ง group) / `Layer` (คลิกเลือก layer เดียว)
- **จัดแนว** (เมื่อเลือกแล้ว): ซ้าย กลาง ขวา บน กลาง ล่าง (เลือก 1 อัน = เทียบ canvas หรือ group), เลือก ≥ 3 อัน มี Distribute horizontally / vertically
- **Smart guides** (Ctrl+U): เส้นช่วยจัดแนวตอนลาก (กด Ctrl ค้างระหว่างลากเพื่อปิดชั่วคราว)
- **Zoom**: −, ช่องเปอร์เซ็นต์ (พิมพ์ได้), +, Fit on screen (Ctrl+0)

### 12.5 Layers (คอลัมน์ซ้าย)

- ช่อง Search กรองชื่อ layer, จำนวน layer แสดงที่หัว
- แต่ละแถว: ไอคอนชนิด, ชื่อ (ดับเบิลคลิกเปลี่ยนชื่อ), ปุ่มตา (ซ่อน/แสดง), ปุ่มกุญแจ (ล็อก ไม่ให้เลือกบน canvas) **แสดงตลอด ไม่ต้องชี้ก่อน**
- group พับ/ขยายได้, ลากเพื่อเรียงลำดับ
- ปุ่มล่าง: New group (Ctrl+G), Duplicate (Ctrl+J), Delete

### 12.6 Properties (คอลัมน์ขวา)

หัว: ไอคอนชนิด, ชื่อ layer, ตา, กุญแจ แล้วตามด้วยส่วนพับได้ (สถานะพับถูกจำไว้)

| ส่วน | ฟิลด์ | ใช้กับ |
| --- | --- | --- |
| Transform | X, Y, W, H (ปุ่มโซ่ = Keep proportions), Rotate °, Scale % · ลากตัวเลขเพื่อปรับ (Shift = ×10) | ทุก layer |
| Appearance | Opacity %, Stroke px + สี, Fill/Color, Drop shadow (สี, Blur, Y) | ทุกชนิดยกเว้น group |
| Character | Text, Font (Barlow Condensed ค่าเริ่มต้น), Weight, Size, Tracking, Left/Center/Right, All caps, Installed font, Load font file… | Text |
| Image / Video | Choose/Replace…, File, Scaling Fit/Fill, Loop (muted) สำหรับวิดีโอ | Image, Video, Rectangle ที่มีรูป |
| Bar | Fill when no data (%) | Progress bar |
| Data | การ์ดผูกข้อมูล (ข้อ 12.7), ปุ่ม + Add data คลิกตรงไหนของหัว Data ก็เพิ่มข้อมูลได้เช่นกัน (title "Add data") หมวดนี้จึงพับไม่ได้ | ทุก layer |
| Animation | การ์ด event (ข้อ 12.8), Pulse + Cycle (s) | layer เดียว |

- เลือกหลาย layer: แสดง "N layers selected" + Transform รวม (ค่าไม่เท่ากันแสดง "Mixed") + Animation
- **ตัวเลือกสี**: กางในส่วน Appearance เฉพาะตอนกดช่องสี กดช่องเดิมอีกครั้งหรือกด Esc เพื่อพับ (Esc ปิดตัวเลือกสีก่อนจะยกเลิกการเลือก layer) ค่าเริ่มต้นและตอนเปลี่ยน layer จะพับไว้ ส่วน Character และ Data จึงอยู่ใกล้ด้านบน Hue/Saturation, Brightness, Alpha, Hex, ดูดสีจากหน้าจอ (Pick from screen), ปุ่มคืนสีเดิม, **My colors** (บันทึกสีที่ใช้บ่อย ลบได้ด้วย × ที่แสดงตลอด)

### 12.7 การผูกข้อมูล (Data)

แต่ละ layer มีการ์ดผูกข้อมูลได้หลายใบ การ์ดหนึ่งใบ = "ข้อมูล → ใช้ทำอะไร"

| ช่อง | ตัวเลือก |
| --- | --- |
| Data | กลุ่ม Player / Team / Draft / Bans / Match / Custom (ตารางด้านล่าง) |
| Player | Blue 1–5, Red 1–5 (เมื่อเลือกข้อมูลของผู้เล่น) |
| Team | Blue / Red (เมื่อเลือกข้อมูลของทีม) |
| Bundle | เมื่อ Use for = Image กับข้อมูลฮีโร่ (hero, ban): bundle ฮีโร่ใน Overlays Asset ที่ใช้รูป เช่น Default heroes / Hero cards แสดงเมื่อคลังมี bundle ฮีโร่มากกว่า 1 ชุด |
| JSON key | เมื่อเลือก Custom: พิมพ์คีย์เอง เช่น `tournament.name` |
| Use for | Text · Show / hide · Bar fill · Image · Opacity |
| Show when | Has a value · Is empty · Yes · No · Is… · Is not… · Contains… (ไม่แสดงเมื่อ Use for = Opacity) |

| กลุ่ม | คีย์ |
| --- | --- |
| Player | name, photo, hero, hero_display, kda, kda.kills/deaths/assists, kills, deaths, assists, gold, alive, respawn_timer, is_active, is_next, pick_state, rating, damage_dealt, damage_taken, teamfight_participation, real_name, role, items[0–5] |
| Team | name, tag, logo, score, coach, kills, gold |
| Draft | seconds_remaining, action, enabled, timer_estimated, active_players, next_players |
| Bans | banned_heroes[0–7] |
| Match | match.time, match.duration_seconds, scene, phase, match_id, tournament.name, tournament.logo, tournament.dates, match.title, match.game, match.bo, match.date |

- ข้อความผูกข้อมูลใช้รูปแบบได้: `{0}` = ค่า เช่น `Game {0}`
- Use for: Image กับข้อมูลฮีโร่/ไอเท็ม → ดึงรูปจากคลัง Overlays Asset ของ TM (ตาม **Bundle** ของ layer) ใน Studio คลังรูปมาจาก Tournament Manager พร้อมข้อมูลทัวร์ (เมื่อเปิดจากทัวร์) จอออกแบบจึงเห็นรูปเดียวกับตอนออกอากาศ ถ้าไม่มี การ์ดข้อมูลจะขึ้น "image library not loaded"
- Use for: Image กับค่าที่เป็นที่อยู่รูป (`team.logo`, `player.photo`) → แสดงรูปนั้น
- **ค่าตอนขึ้นจอมาจากไหน**: Match Controller ส่งข้อมูลของทัวร์เข้าทุก scene: `tournament.name`, `tournament.logo`, `tournament.dates` (`1 Dec 2026 – 15 Jan 2027`), `match.title` (`Game 3 · BO3`), `match.game` (`3`), `match.bo` (`3`), `match.date` (`18 Dec 2026`), `team.name`, `team.tag`, `team.logo`, `team.score` (คะแนนในซีรีส์), `team.coach` (IGN ของโค้ช) และ `player.name` (IGN), `player.photo`, `player.real_name`, `player.role` (`Mid`) ของช่อง 1–5 (สมาชิกทีมตามลำดับ roster เหมือนแท็บ Live data) คีย์ที่ทัวร์ไม่มีค่า (ไม่มีโลโก้ ไม่มีโค้ช ฯลฯ) จะไม่ส่ง คีย์อื่นมาจาก ROV Detect ถ้าส่งคีย์เดียวกันมาทั้งคู่ ใช้ค่าของทัวร์ Overlay Studio แสดงค่าชุดเดียวกันได้ด้วยป้าย Tournament (12.1) รายละเอียด: docs/INTEGRATION.md
- Show / hide ใช้ซ่อน layer เมื่อไม่มีข้อมูล เช่น ซ่อนกรอบผู้เล่นที่ยังไม่ pick

### 12.8 Animation (Events)

- **Preset** เข้าแบบเร็ว: Fade in, From left, From right, From top, From bottom, Scale up, Pop
- **Event** (การ์ดต่อ layer, เรียงลำดับ, ปุ่ม ▶ ทดลองเล่นบน canvas, 🗑 ลบ)
  | ช่อง | ตัวเลือก |
  | --- | --- |
  | Event | When scene starts · When scene ends · When value changes · When value is empty · When other value changes · When other value is empty |
  | Watch layer | เมื่อเป็น "other …": เลือก layer ที่จะดู |
  | Play | In · Out · Out → In |
  | Transition | Fade · Slide · Pop · Scale · Wipe · Blur (Slide/Wipe มีทิศทาง) **Slide เลื่อนอย่างเดียว ไม่มี Fade** ถ้าอยากได้ทั้งสองอย่างให้เพิ่ม event Fade แยก ส่วน Scale และ Blur ยังมี Fade |
- scene ที่ไม่มี event "When scene ends" จะออกแบบเดียวกับตอนเข้า: keyframe ขาเข้าเล่นย้อนกลับ (ไม่เกิน 1 วินาที) และ event "When scene starts" เล่นแบบ Out
- ถ้าเลือกหลาย layer: **+ Fade in when scene starts (all selected)** ส่วนขาออกเพิ่มด้วย **+ Add event** (When: When scene ends)
- ตัวอย่าง: ชื่อฮีโร่เปลี่ยน (When value changes) → Out → In แบบ Slide
- Space = เล่น animation ของ scene, ปุ่ม Play ในแถบ Preview

### 12.9 การบันทึกและไฟล์

| คำสั่ง | ผล |
| --- | --- |
| Save | เขียน `project.json` ผ่าน `/api/project` (ของทัวร์: `tours/<id>/project.json`) และเก็บสำรองใน browser (`rovStudio.project`) ถ้าเขียนดิสก์ไม่ได้ แจ้ง "Saved in this browser only…" |
| Open… | เปิดไฟล์โปรเจกต์ |
| Export… | ดาวน์โหลด `overlay-layout.json` (`format: "rov-overlay-layout"`) ให้ระบบหลักใช้ |
| Preview with File… | พรีวิวด้วยไฟล์ snapshot ของ Detect แทนข้อมูลสด |
| Revert | กลับไปสถานะที่ Save ล่าสุด |

- TM อ่านรายชื่อ scene จากโปรเจกต์นี้ไปแสดงใน Create game (เมื่อ Save ใน Studio รายการใน TM อัปเดตตาม)
- ภาพบน Output / player ใช้ `renderer.js` ตัวเดียวกับ Studio จึงตรงกับที่ออกแบบทุกพิกเซล

### 12.10 ปุ่มลัด (Help › Keyboard shortcuts…)

| กลุ่ม | ปุ่ม |
| --- | --- |
| เครื่องมือ | V Move · U/M Rectangle · O Ellipse · T Text · Ctrl+Shift+P Place · H หรือ Space ค้าง Hand · Z Zoom |
| เลือก | คลิก = group/layer ตาม Auto-select · ดับเบิลคลิก = เข้า group · Ctrl+คลิก = layer เดียว · Shift+คลิก = เพิ่ม · Ctrl+A ทั้งหมด · Ctrl+D / Esc ยกเลิก · Ctrl+Shift+I กลับด้าน |
| ย้าย / ขนาด | ลูกศร 1 px · Shift+ลูกศร 10 px · Alt+ลาก คัดลอก · Shift+ลากมุม คงสัดส่วน · Alt+ลากมุม จากกึ่งกลาง · Ctrl ค้าง = ไม่ใช้ smart guides |
| แก้ไข | Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y · Ctrl+C/X/V (วางรูปจากแอปอื่นได้) · Ctrl+J · Del · Ctrl+G / Ctrl+Shift+G · Ctrl+] / Ctrl+[ · Ctrl+Shift+] / Ctrl+Shift+[ |
| มุมมอง | Tab Preview · Space เล่น animation · Ctrl+0 Fit · Ctrl++ / Ctrl+− ซูม · Ctrl+U Smart guides · Ctrl+S Save |
