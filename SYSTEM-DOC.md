# NREL Engine · System Document (สำหรับ Dev)

เอกสารนี้อธิบายระบบตามแบบที่ออกแบบเสร็จแล้วใน prototype (repo นี้) ให้ Dev นำไปสร้างแอปจริง
อ่านคู่กับ prototype ที่รันได้ทันที เพราะหน้าตาและพฤติกรรมในเอกสารนี้อ้างอิงจาก prototype ทั้งหมด

- Prototype บนเว็บ: https://ditchaphon.github.io/engin-/
- รันในเครื่อง: `node server.js` แล้วเปิด http://127.0.0.1:5600/ (หรือดับเบิลคลิก `start-studio.bat`)
- เอกสารที่เกี่ยวข้อง: [INTEGRATION.md](INTEGRATION.md) (การเชื่อม Overlay Studio กับระบบหลัก), [UX-REVIEW.md](UX-REVIEW.md) (ผลรีวิว UX และเหตุผลของการออกแบบ)

---

## 1. ขอบเขต: อะไรคือแบบ อะไรคือของจริง

Prototype นี้เป็น **งานออกแบบ** หน้าตา ลำดับขั้นตอน ข้อความ และกฎการทำงานในเอกสารนี้คือสิ่งที่ต้องทำตาม
แต่ข้อมูลหลายส่วนเป็นข้อมูลจำลอง (mock) Dev ต้องทำของจริงแทน

| ส่วน | ใน prototype | ที่ต้องทำในแอปจริง |
| --- | --- | --- |
| การบันทึกข้อมูลทัวร์นาเมนต์ | แก้ในหน่วยความจำเท่านั้น รีโหลดแล้วหาย (อ่านจากดิสก์ได้ แต่ยังไม่เขียนกลับ) | เขียนกลับลงโฟลเดอร์ทัวร์ (ข้อ 5) ทุกครั้งที่กด Save หรือบันทึกเกม |
| ทัวร์ตัวอย่าง Winter Cup (Sample) | สร้างจากโค้ด (`sampleTour()`) ไม่บันทึก | ไม่ต้องมีในแอปจริง หรือมีเป็น demo แบบอ่านอย่างเดียว |
| ข้อมูลสดระหว่างแข่ง (Live data) | ถ้า Detection Studio ไม่ส่งข้อมูล จะใช้ข้อมูลจำลอง (`mockSnap()`) | อ่าน snapshot จริงจาก ROV Detect เท่านั้น ห้ามแสดงข้อมูลจำลองบนจอจริง |
| คลิปตัวอย่างในหน้าต่างเลือกวิดีโอ | ถ้าอ่านโฟลเดอร์ไม่ได้ จะแสดงรูปฮีโร่ขยับ 4 แบบแทนคลิป | แสดงเฉพาะไฟล์จริง และขึ้น empty state ถ้าไม่มี |
| รายชื่อไฟล์ตอน Import | ถ้าอ่านโฟลเดอร์ไม่ได้ จะใช้รายชื่อตัวอย่าง (Aurora, Kael, Sable, Vex ฯลฯ) | อ่านจากโฟลเดอร์จริงเท่านั้น ถ้าอ่านไม่ได้ให้แจ้ง error |
| โปรไฟล์ Detection / Overlay | รายการคงที่ในโค้ด | อ่านจากโฟลเดอร์โปรไฟล์ของแต่ละแอป |

**หลักการออกแบบที่ต้องคงไว้**

1. ปุ่มทุกปุ่มมองเห็นได้ตลอด ไม่ซ่อนไว้ให้เอาเมาส์ชี้ก่อน (ยกเว้นวิดีโอที่เล่นเมื่อชี้)
2. ไม่มีแถบเตือนแบบ "ยังไม่เชื่อมต่อ" หรือ "หาไฟล์ไม่เจอ" ค้างบนหน้า ให้ใช้ empty state หรือ toast แทน
3. การเพิ่มข้อมูลจำนวนมากใช้ **Import** และต้องมีหน้า **ตรวจสอบก่อนยืนยัน** เสมอ ข้อมูลไม่เปลี่ยนจนกว่าจะกดยืนยัน
4. การแก้ข้อมูลทีมต้องกด **Save** (ข้อ 4.4) ส่วนการแก้ asset บันทึกทันที (มี "Saved ✓")
5. คำบนปุ่มเป็น sentence case ภาษาอังกฤษ ปุ่มบอกผลลัพธ์ที่จะเกิด เช่น "Import 132 videos", "Update 135 heroes + add 3 new"
6. การกระทำที่ย้อนไม่ได้ต้องถามยืนยัน (confirm) และบอกผลกระทบ เช่น "stays in old games"

---

## 2. แอปในระบบ

| แอป | ไฟล์ใน prototype | หน้าที่ |
| --- | --- | --- |
| **Tournament Manager (TM)** | `index.html` | ศูนย์กลางข้อมูล: ทัวร์นาเมนต์ ทีม แมตช์ ผลเกม คลัง asset และ **Match Controller** ที่ใช้คุมเกมสด |
| **Overlay Studio** | `studio.html` | เปิดเป็นหน้าต่างแยก ออกแบบกราฟิก overlay ทีละ scene ผูกข้อมูลจาก Detect |
| **Detection Studio** | (แอปแยก ไม่อยู่ใน repo) | อ่านภาพเกมแล้วส่ง snapshot JSON ให้ TM และ renderer |
| **Output / Player** | `output.html`, `player.html`, `renderer.js` | หน้าแสดงผลสำหรับ OBS: แสดงเฉพาะ scene ที่ขึ้นจอ พื้นหลังตาม Settings |
| **Local server** | `server.js`, `pick.ps1` | เสิร์ฟไฟล์ อ่านโฟลเดอร์ทัวร์และ asset เปิดหน้าต่างเลือกไฟล์ของ Windows |
| **Web version** | `sw.js`, `web.js` | ให้ prototype รันบน GitHub Pages ได้ โดยจำลอง API ด้วย Service Worker + IndexedDB |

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

- การ์ดทัวร์: โลโก้ (หรือตัวย่อจากชื่อ เช่น Winter Cup → **WC**), ชื่อ (ขึ้นได้ 2 บรรทัด), เส้นเวลาวันเริ่ม–วันจบ, จำนวน Teams และ Matches
- **ไม่มี badge สถานะ** (ONGOING ฯลฯ) ถูกเอาออกตามแบบ
- ปุ่ม `···` บนการ์ด: เมนูของทัวร์นั้น
- ปุ่มบนขวา: **Import folder** (เพิ่มโฟลเดอร์ทัวร์ที่มีอยู่ ต้องมี `tournament.json`), **+ New tournament**

### 4.2 Dashboard

กล่องสรุป: Next match / Live now (คลิกไป Match Controller), Matches finished, Games saved, Teams

### 4.3 Match

- ตัวกรอง: All teams, Any picked hero, Any banned hero, Any date และปุ่ม Export (Excel/CSV ของเกมในรายการ)
- ปุ่ม: **Add result manually**, **+ New match**
- ตาราง: ทีม A สกอร์ ทีม B, Format (BO3/BO5), Date, Status (Not started / In progress สีฟ้า / Finished), ปุ่ม Open และ `···`
- แบ่งหน้า (Previous / 1 / 2 / Next)

### 4.4 Teams และ Team detail

**Teams**: การ์ดทีม (โลโก้หรือตัวย่อ, ชื่อ, ID, จำนวนผู้เล่นหลัก), การ์ด + New team, ปุ่ม **Import teams…**, สวิตช์ Show removed
เมนู `···` ของทีม: Edit, Remove (ทีมที่ถูกลบยังอยู่ในเกมเก่า แต่เลือกในแมตช์ใหม่ไม่ได้ และ Restore ได้)

**Team detail**

- หัว: โลโก้ (คลิกเปลี่ยน), Team name, ID (ชื่อย่อที่ใช้ในแมตช์), สรุป `5 players · 1 sub · 1 coach · 2W 4L · 33% win rate`, ปุ่ม **Import players…**
- สมาชิกแบ่ง 3 กลุ่ม แต่ละกลุ่มมีการ์ดเพิ่มของตัวเอง
  | กลุ่ม | การ์ดเพิ่ม | หมายเหตุ |
  | --- | --- | --- |
  | Main players | Add player | ผู้เล่นตัวจริง 5 คน ใช้ในเกมและสถิติ |
  | Substitutes | Add substitute | มีตำแหน่งในเกมได้ |
  | Coach | Add coach | ไม่มีตำแหน่งในเกม ช่องชื่อเป็น "Nickname" รูปมีขอบสีทอง |
- การ์ดสมาชิก: รูป (คลิกเปลี่ยน), In-game name, Real name, dropdown **สถานะในทีม** (Main player / Substitute / Coach, สีเทา) และ dropdown **ตำแหน่งในเกม** (top / jungle / mid / bot / support, สีเขียว; ไม่มีสำหรับ Coach), ปุ่ม ✕ ลบ (ถามยืนยัน)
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

1. **Create game**: เลือกแมตช์ (เฉพาะที่ยังไม่จบ), สลับฝั่ง Blue/Red, เลือก scene ที่จะใช้ (จำชุดล่าสุดไว้), ปุ่มเริ่มติดขอบล่างของหน้าเสมอ
2. **Live**: สถานะ Detection (อ่านจาก `detect_status.json` ของ Detection Studio), รายการ Scenes (สลับ scene อัตโนมัติเมื่อข้อมูลจริงบอกช่วงเกม), Live data ของผู้เล่นทั้ง 10 คน, **Clean output** = หน้าต่างที่แสดงเฉพาะ scene ที่ขึ้นจอ ให้ OBS จับภาพ (เลือกจอที่จะเปิดเต็มจอได้)
3. **จบเกม**: Winner (เติมอัตโนมัติจาก MVP badge ถ้า Detect เห็นหน้า Summary), Duration, ถ้าเจอ match id หลายตัวให้เลือก
   - Save → บันทึกเกม (ข้อ 5.4) ไปหน้า Match detail
   - Close without saving → เก็บเป็น autosave ของเกมนั้น เปิดเกมเดิมใหม่จะถามกู้คืน
   - Keep playing → ปิดหน้าต่าง

### 4.6 Detection Asset

รายการกลุ่มรูปที่ Detect ใช้: Ban 30x30, Pick 45x45, Items 32x32, Digits 12x18 แต่ละกลุ่มแสดง Folders และ Pictures, เลือก Detection profile ด้านบน

### 4.7 Overlays Asset

คลังรูปและวิดีโอที่ overlay ใช้ แบ่งเป็น **bundle** (ชุด) เช่น Default heroes (132), Hero cards (131), Items (116)

- บนสุด: Overlay Studio profile + สถานะ "Overlay Studio uses this profile"
- รายการ bundle: ชื่อ, จำนวน, เมนู `···` (Duplicate bundle, Delete bundle), ปุ่ม **+ New bundle**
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

**หน้าต่าง Add / Replace video (ทีละตัว)**

- ซ้าย: กรอบพรีวิวเล่นคลิปที่เลือก, ขวา: รายการคลิปในโฟลเดอร์ที่ชื่อเป็นของฮีโร่ตัวนั้น (ชื่อ, ชนิด, ความยาว, รูปย่อเล่นเมื่อชี้)
- ล่าง: `Folder: Hero videos (test) · Change…`, ปุ่ม **Choose a file…**, Cancel, Add video / Replace
- โฟลเดอร์ที่ใช้: ล่าสุดที่เลือก → ที่อยู่ของคลิปใน bundle → โฟลเดอร์เริ่มต้น
- ไม่มีคลิปของฮีโร่ตัวนี้: empty state "No clips named aoi_… in this folder" ปุ่ม Add ปิด

### 4.8 Settings

Output: Background ของหน้าต่าง Output และ Canvas size (1920×1080 ฯลฯ หรือ Custom 320–7680 px) หน้าต่างที่เปิดอยู่อัปเดตทันที

### 4.9 Overlay Studio (`studio.html`)

หน้าต่างแยก เครื่องมือออกแบบแบบโปรแกรมกราฟิก: scene เป็นแท็บ, layers (lock, group, duplicate), เครื่องมือ Place, Smart guides, ตัวเลือกสี (เก็บ My colors ได้), animation/events ต่อ layer, Preview data (Tab), Save (Ctrl+S)
การผูกข้อมูล รูปแบบไฟล์ layout และ renderer ดูใน INTEGRATION.md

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

ทุก import มี 2 ขั้น: **1 · เลือก/วางข้อมูล → 2 · ตรวจผล** และปุ่มยืนยันต้องบอกจำนวนที่จะเกิด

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

1. วางแถวจาก Excel / Google Sheets (แยกด้วย Tab หรือ CSV) มีหัวตารางหรือไม่มีก็ได้
   - Teams page: `Team ID, Team name, In-game name, Real name, Position, Role`
   - Team detail: `In-game name, Real name, Position, Role`
   - ปุ่ม **Paste a sample**, **Download template** (CSV)
   - Player photos (ไม่บังคับ): โฟลเดอร์รูปชื่อตาม in-game name เช่น `Raiden.png`
2. หน้าตรวจผล: จัดกลุ่มตามทีม แต่ละแถวมี checkbox, รูป, ชื่อ, สถานะในทีม, ตำแหน่ง, ผล
   - `New` / `Updates` (มีชื่อนี้ในทีมแล้ว → อัปเดต ไม่สร้างซ้ำ) / ป้าย `New team`
   - แถวสีส้ม = ต้องตรวจ: Role หรือ Position ไม่รู้จัก (ตำแหน่งตั้งเป็น `top (default)`), ไม่มีชื่อ หรือไม่มี Team ID (สองกรณีหลังนำเข้าไม่ได้)
   - ปุ่ม `Import 10 members and 1 team`
3. จาก Team detail: ผลไปอยู่ในสำเนา ต้องกด Save changes (toast บอก "press Save to keep them")

---

## 7. กฎการจับคู่ชื่อ

### 7.1 การเทียบชื่อ (`normName`)

ตัวพิมพ์เล็ก ตัดทุกอย่างที่ไม่ใช่ตัวอักษร: `Kil Groth`, `kil_groth`, `KilGroth` → `kilgroth`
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
| `/api/tm/heroes` | GET | รายชื่อฮีโร่ ไอเท็ม และโฟลเดอร์รูป |
| `/api/tm/pic?kind=| `/api/tm/pic` | GET | รูปฮีโร่/ไอเท็มตามชนิด (icon, pick, ban, card, item) |f=` | GET | รูปฮีโร่/ไอเท็มตามชนิด (icon, pick, ban, card, item) |
| `/api/tm/ls?path=&ext=` | GET | รายการโฟลเดอร์และไฟล์ (ใช้ใน import และตัวเลือกโฟลเดอร์ในแอป) |
| `/api/tm/media?p=` | GET | ไฟล์วิดีโอหรือรูปที่ผู้ใช้เลือก (เฉพาะ .webm .mp4 .mov .png .jpg .webp) |
| `/api/tm/pick` | POST `{kind, title, start, ext}` | เปิดหน้าต่างเลือกไฟล์/โฟลเดอร์ของ Windows (`pick.ps1`) |
| `/api/tm/reveal` | POST `{path}` | เปิดโฟลเดอร์ทัวร์ใน File Explorer |
| `/api/tm/detect` | GET | สถานะ Detection Studio (scenes, profile) จาก `NREL/control/detect_status.json` |
| `/api/project`, `/api/tours`, `/api/snapshot`, `/api/asset`, `/api/convert`, `/api/ffmpeg`, `/api/program` | — | ของ Overlay Studio และ player ดู INTEGRATION.md |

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
| `--mute` | `#a8a8a8` | ตัวอักษรรอง |
| `--acc` | `#d2ff6a` | สีหลัก (ปุ่มหลัก, ตำแหน่งในเกม, ชื่อทัวร์) |
| `--accInk` | `#141414` | ตัวอักษรบนสีหลัก |
| `--red` | `#ff5a5a` | ลบ, อันตราย |
| `--live` | `#e5383f` | สถานะสด |
| `--blue` / `--redt` | `#9cc3ff` / `#ffa3ae` | ฝั่ง Blue / Red |
| ส้มเตือน | `#f3c26b` บนพื้น `#2a2213` | Unsaved changes, แถวที่ต้องตรวจ, Looks like … |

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
| Toast | ผลลัพธ์สั้นๆ หลังทำงาน เช่น "120 videos imported" |
| Seg (ปุ่มกลุ่ม) | เลือก 1 จากหลายทาง เช่น List/Grid, Replace/Keep |
| Chip สรุป (`vsum`) | ตัวเลขสรุปบนหน้าตรวจผล: เขียว = ปกติ, ส้ม = ต้องตรวจ |
| Pill select | dropdown ในการ์ดผู้เล่น (สถานะสีเทา, ตำแหน่งสีเขียว) |

---

## 10. เรื่องที่ยังเปิดอยู่

| เรื่อง | สถานะ |
| --- | --- |
| ชื่อเรียก Templates ใน Overlay Studio | ยังไม่ตัดสินใจ |
| ซ่อน `+ Video` ในแต่ละแถว | ยังไม่ตัดสินใจ (ตอนนี้แสดงแบบจาง) |
| หน้าจอแคบ (< ~600 px) | ตาราง Overlays เลื่อนแนวนอนเล็กน้อย, "Saved ✓" ทับป้ายชนิด bundle (ยอมรับได้สำหรับเดสก์ท็อป) |
| `Ban.png` ในโฟลเดอร์ไอคอน | ถูกเสนอเป็นฮีโร่ใหม่ตอน import ผู้ใช้ต้องเลือก Skip เอง |
| ทดสอบบนแท็บเล็ตและทดสอบกับผู้ใช้จริง | ยังไม่ได้ทำ (ดู UX-REVIEW.md) |

---

## 11. Checklist สำหรับรับงาน

- [ ] แก้ทีมแล้วรีโหลดแอป ข้อมูลยังอยู่หลัง Save และหายถ้า Discard
- [ ] ออกจากหน้าทีมที่ยังไม่ Save ต้องถามก่อน
- [ ] Import asset จากโฟลเดอร์ ICON 300x300 + Hero videos (test): ได้ 131 ฮีโร่ matched, คลิปสะกดผิด (`amil_pick`) เข้า Amily
- [ ] Import teams ด้วย sample: ได้ทีม DRG 7 คน (5 main, 1 sub, 1 coach), แถวที่ผิดเป็นสีส้ม
- [ ] เกมที่บันทึกจาก Match Controller ใช้ผู้เล่น main 5 คนแรกของแต่ละทีม
- [ ] ไม่มีข้อมูลจำลองแสดงบนจอ Output จริง
- [ ] ทุกหน้าตรวจผลไม่เปลี่ยนข้อมูลจนกว่าจะกดยืนยัน
