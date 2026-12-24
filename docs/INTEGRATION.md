# การเชื่อม Overlay Studio เข้ากับระบบหลัก

Overlay Studio (`studio.html`) มีหน้าที่ **ออกแบบกราฟิกและพรีวิว** ด้วยข้อมูลจาก ROV Detect เท่านั้น
การขึ้นจอจริง (TAKE/CUT, สตรีม, OBS) และการจัดการข้อมูล (ชื่อทีม, ผู้เล่น, คลังรูป) เป็นหน้าที่ของระบบหลัก

## ไฟล์ที่ระบบหลักใช้

| ไฟล์ | หน้าที่ |
| --- | --- |
| `renderer.js` | ตัววาดกราฟิกกลาง ใช้ร่วมกับ Designer ภาพบนจอจึงตรงกับที่ออกแบบทุกพิกเซล |
| `player.html` | หน้าแสดงผลสำเร็จรูป ใช้ใน OBS Browser Source หรือ iframe ได้ทันที |
| `project/project.json` หรือ `overlay-layout.json` | ไฟล์ layout จากปุ่ม Save หรือ Export ใน Designer |

## โปรเจกต์ต่อทัวร์ (Tournament Manager)

แต่ละทัวร์มีโฟลเดอร์ของตัวเอง `tours/<tour id>/` (ไฟล์ `project.json` + `assets/`) ตั้งที่อื่นได้ด้วย env `ROV_TOURS`

| ใช้ทำอะไร | URL |
| --- | --- |
| เปิด Overlays Studio ของทัวร์ (ปุ่ม OVERLAYS STUDIO / EDIT) | `http://127.0.0.1:5600/?tour=<id>` |
| แสดงผลของทัวร์ | `player.html?tour=<id>&page=Draft%20pick&data=/api/snapshot` |
| รายชื่อทัวร์ที่มีโปรเจกต์ | `GET /api/tours` |

`<id>` ใช้ได้เฉพาะ A–Z a–z 0–9 ช่องว่าง `_ . -` (ไม่เกิน 80 ตัว) ถ้าไม่ใส่ `tour` จะใช้โฟลเดอร์ `project/` เหมือนเดิม
ทัวร์ใหม่เริ่มด้วย 5 scene ตาม Match Controller: Draft pick, In-game, Summary, Player stat, Player Key

คลังรูปฮีโร่และไอเทมเป็นของ Tournament Manager (Overlays Asset) Studio ไม่เก็บเอง ระบบหลักส่งเข้า renderer ด้วย `OverlayRenderer.setAssets(heroes, items)`

## ข้อตกลง 3 ข้อ

1. **ไฟล์ layout**: `{width, height, pages:[{id, name, dur, els:[...]}]}`
   Designer เป็นคนเขียน ระบบหลักเป็นคนอ่าน (`format: "rov-overlay-layout"`, `formatVersion: 1`)
2. **ข้อมูลจาก Detect**: ส่ง snapshot JSON ตามที่ ROV Detect เขียนออกมาได้เลย renderer จะแปลงเป็นคีย์ เช่น `player.blue1.name`, `team.red.score`, `banned_heroes[0]` เอง
   ถ้าระบบหลักมีข้อมูลเพิ่ม (เช่น ชื่อผู้เล่นที่พิมพ์เอง) ให้ส่งเป็นคีย์แบบเดียวกันผ่าน `setData`
3. **ตัววาด**: ใช้ `renderer.js` ไฟล์เดียวกับ Designer ห้ามเขียนตัววาดแยก ไม่อย่างนั้นภาพจะไม่ตรงกัน

## วิธีที่ 1: เปิด `player.html` ผ่าน URL

```
player.html?layout=project/project.json&page=Bottom%20player%20cards&data=http://127.0.0.1:5600/api/snapshot&poll=250
```

`layout` = ไฟล์ layout · `page` = id หรือชื่อหน้า · `data` = URL ของ snapshot ที่จะอ่านซ้ำทุก `poll` มิลลิวินาที · `bg` = สีพื้นหลัง (ค่าเริ่มต้นโปร่งใส)

## วิธีที่ 2: คุม `player.html` ใน iframe ด้วย postMessage

```js
const f = document.querySelector('iframe#overlay').contentWindow;
f.postMessage({ type: 'layout', layout }, '*');                 // โหลด layout
f.postMessage({ type: 'snapshot', snapshot: detectJson }, '*'); // ข้อมูลใหม่จาก Detect
f.postMessage({ type: 'data', data: { 'team.blue.name': 'SSN' } }, '*'); // ข้อมูลที่แปลงเป็นคีย์แล้ว
f.postMessage({ type: 'show', page: 'Bottom player cards', animate: true }, '*'); // ขึ้นจอพร้อม animation
f.postMessage({ type: 'show', page: 'Bottom player cards', animate: true, delay: 150 }, '*'); // layer รอ 150 ms ในเฟรมแรกก่อนเริ่ม animation
f.postMessage({ type: 'show', page: 'Side player cards', keep: 'Bottom player cards', hold: true }, '*'); // keep: scene ก่อนหน้า (layer ที่เหมือนกันอยู่นิ่ง) · hold: รอในเฟรมแรก
f.postMessage({ type: 'play' }, '*');              // เริ่ม animation ของ scene ที่ show แบบ hold (ถ้าไม่ส่งมา เริ่มเองหลัง 1.5 วินาที)
f.postMessage({ type: 'hide' }, '*');              // เล่นขาออกแล้วซ่อน
f.postMessage({ type: 'hide', stay: true }, '*');  // เล่นขาออกแต่ไม่ซ่อนเอง (ผู้ส่งเอา layer ออกเอง เช่นระหว่าง scene transition)
f.postMessage({ type: 'hide', stay: true, keep: 'Side player cards' }, '*'); // keep: scene ถัดไป layer ที่เหมือนกันไม่เล่นขาออก
```

player จะส่งกลับ `{type:'overlay-player', event:'ready' | 'shown' | 'out' | 'error'}` · `shown` มี `ms` = เวลาที่ animation ขาเข้าของ scene เล่น (event "When scene starts" และ keyframe ไม่นับ `delay` 0 = ไม่มี) ใช้กับ Scene animation **Instead of it** · `out` ส่งทันทีหลัง `hide` พร้อม `ms` = เวลาที่ขาออกจะเล่น (0 = ไม่มี): event "When scene ends" หรือถ้าไม่มีก็คือ keyframe ขาเข้าเล่นย้อนกลับ (ไม่เกิน 1 วินาที) กับ event "When scene starts" แบบ Out ใช้กับ Order **Out first**, Scene animation **Before the transition** / **Instead of it** และ Cut · **`shared` (ใหม่)** ใน `out` = จำนวน layer ชั้นบนสุดที่ scene นี้ใช้ร่วมกับ scene ใน `keep` (0 = ไม่มี) ถ้ามากกว่า 0 take นั้นไม่เล่น transition ทั้ง scene (Out และ In) เพราะจะพา layer ที่ใช้ร่วมให้ขยับไปด้วย ใช้แบบ Instead of it ทั้งสองฝั่งแทน · message `take` ของ output.html มี `anim` / `animMs` ต่อฝั่ง (In ที่ระดับบน, Out ใน `out`) ตาม SYSTEM-DOC 4.5 (Scene transitions dock) · Match Controller กับ output.html ส่ง `hide` แบบ `stay:true` เพราะ transition เป็นตัวพา scene เก่าออก

ระหว่างที่ scene กำลังเล่นขาเข้า (หลัง `show`) หรือขาออก (หลัง `hide`) `data` / `snapshot` ที่ส่งมาจะเก็บไว้ก่อน แล้ววาดครั้งเดียวเมื่อ animation จบ (event "When value changes" ของค่าที่เปลี่ยนระหว่างนั้นจะไม่เล่น) หลัง `hide` แบบ `stay` จะไม่วาดใหม่อีกจนกว่าจะ `show` ครั้งถัดไป

`keep` ใช้กับ scene ที่อยู่ใน layout เดียวกัน: layer ชั้นบนสุดที่หน้าตาเหมือนกันทั้งสอง scene (ทุกค่ายกเว้น id, ชื่อ, event และ keyframe รวม layer ข้างใน) ไม่เล่น event และ keyframe ขาเข้า / ขาออก ใน renderer คือ `show(page, { keep, hold })`, `play()`, `hide({ stay, keep })` และ `OverlayRenderer.sharedLayers(pageA, pageB)` (คืน id ใน pageA)

- `data` จะ **ค้างอยู่บน snapshot ทุกอัน** จนกว่าจะส่ง `data` ใหม่มาแทน (ถ้าคีย์ซ้ำกัน ค่าจาก `data` ชนะ) เดิม snapshot ใหม่ทุกครั้งจะลบข้อมูลที่ส่งมาด้วย `data` ทิ้ง
- ส่งคลังรูปฮีโร่/ไอเทม: `f.postMessage({ type: 'assets', heroes: { profiles: [{ id: 'Default', name, entries: [{ key, label, src }] }] }, items: { entries: [...] } }, '*')`
- `output.html` (หน้าต่าง clean output) รับ `data` และ `assets` แบบเดียวกัน แล้วส่งต่อให้ทุก scene ที่ขึ้นจอ ทั้งตอนนี้และ scene ที่ TAKE ทีหลัง

## OBS Browser Source ที่ใส่ทิ้งไว้ได้ (`output.html?remote=1`)

ใส่ `http://127.0.0.1:5600/output.html?remote=1` ใน OBS เป็น Browser Source ครั้งเดียว (ขนาดเท่า Clean output เช่น 1920 × 1080) หน้านี้ทำงานเหมือนหน้าต่าง Clean output แต่รับคำสั่งจาก `server.js` แทนหน้าต่างที่เปิดมัน

- Match Controller ส่ง message ชุดเดียวกับหน้าต่าง Clean output (`cfg`, `take`, `clear`, `data`, `assets`, `snapshot`) ไปที่ `POST /api/onair` ทีละอันตามลำดับ · `snapshot` (ใหม่) = เกมจำลองตอนเปิด **Test data** (`{type:'snapshot', snapshot:{…}}` แบบเดียวกับไฟล์ของ ROV Detect, ปิดแล้วส่ง `snapshot:{}`) output.html เก็บไว้ส่งให้ทุก layer เหมือน `data`
- message `take`: `{type:'take', page, src, kind, ms, dir, cut, color, point, swipeIn, shape, soft, luma, invert}`, `outFirst`, `out` · **`out` (ใหม่)** = Out ของ scene ที่ออกอากาศอยู่ (ช่องเหมือนกัน: `kind`, `ms`, `dir`, `shape`, …) เมื่อมี `out` output.html เล่นแบบ In / Out: scene เก่าออกบน layer ของตัวเองด้วย `out` แล้ว scene ใหม่เข้าด้วยช่องหลัก (`kind`, `ms`, …) โดย `outFirst:true` = ออกจนจบก่อนแล้วค่อยเข้า, `false` = พร้อมกัน ถ้าไม่มี `out` จะผสมสอง scene แบบเดิม · · `kind` = `cut` · `fade` · `fadeblack` (Fade to colour) · `slide` · `swipe` · `wipe` · `luma` (Luma wipe: `luma` = ชื่อลายใน `LUMA_PATTERNS` เช่น `clock`, `invert` = สลับให้ส่วนสว่างมาก่อน, ใช้ `soft` ด้วย) · `stinger` ช่องอื่นไม่บังคับ (ค่าเริ่มต้นใน `TX_DEFAULTS` ของ `src/shared/transitions.ts`) ระบบเก่าที่ส่งแค่ `kind`/`ms`/`dir`/`cut` ยังใช้ได้เหมือนเดิม · `outFirst:true` = ส่ง `hide` ให้ scene เก่า รอจน `out` บอกว่าเล่นจบ แล้วค่อยเล่น transition · output.html ส่ง `hide` ให้ scene เก่าทุกครั้งที่ take (event "When scene ends" จึงเล่นใน Clean output และ OBS ด้วย เหมือนจอ Output)
- หน้า `?remote=1` ต่อ `GET /api/onair/stream` (server-sent events) ได้สถานะล่าสุดก่อน (cfg, assets, data, snapshot, scene ที่ขึ้นจออยู่แบบ cut) แล้วตามด้วยทุก message ใหม่ เชื่อมต่อใหม่เองถ้า server หลุด
- พื้นหลังโปร่งใสเสมอ (Browser Source ของ OBS รองรับ alpha) ไม่มีข้อความแนะนำบนจอ
- `server.js` รีสตาร์ต: `GET /api/onair` ให้ `boot` ใหม่ Match Controller เห็นแล้วส่งสถานะทั้งหมดให้ใหม่ (เช็กทุก 5 วินาที)
- ใช้ได้เฉพาะในเครื่องที่รัน `server.js` เวอร์ชันเว็บ (github.io) ไม่มี server กลาง `sw.js` ตอบ 404 และเมนู Clean output ไม่แสดง OBS URL

## ข้อมูลจาก Tournament Manager (ทำแล้ว)

Match Controller ส่งข้อมูลของทัวร์เข้าทุก iframe ของ `player.html` (จอพรีวิว, จอ Output, ปุ่ม scene) และหน้าต่าง clean output เอง
ส่งตอน frame โหลดเสร็จ และทุกครั้งที่ข้อมูลเปลี่ยน (เช็กทุก 1 วินาที) โค้ดอยู่ที่ `function ovData(`, `function ovAssets(`, `function ovSync(` ใน `src/tm/legacy.js`

| คีย์ | ค่า |
| --- | --- |
| `tournament.name` | ชื่อทัวร์ |
| `tournament.logo` | ที่อยู่รูปโลโก้ทัวร์ (URL เต็ม) |
| `tournament.dates` | `1 Dec 2026 – 15 Jan 2027` |
| `match.title` | `Game 3 · BO3` |
| `match.game`, `match.bo` | เกมที่ (`3`), BO (`3`) |
| `match.date` | วันแข่งของแมตช์ `18 Dec 2026` |
| `team.blue.name` / `team.red.name` | ชื่อทีมตามฝั่งของเกมนี้ |
| `team.<side>.tag`, `team.<side>.logo` | ตัวย่อทีม, ที่อยู่รูปโลโก้ (URL เต็ม) |
| `team.<side>.score` | คะแนนในซีรีส์ (จำนวนเกมที่ชนะแล้ว) |
| `team.<side>.coach` | IGN ของโค้ช (สมาชิก squad `coach`) |
| `player.blue1.name` … `player.red5.name` | IGN ของสมาชิก 5 คนแรกตามลำดับ roster (เหมือนแท็บ Live data) |
| `player.<slot>.photo` | ที่อยู่รูปผู้เล่น |
| `player.<slot>.real_name` | ชื่อจริง (`Member.name`) |
| `player.<slot>.role` | ตำแหน่ง `Top` `Jungle` `Mid` `Bot` `Support` |

คีย์ที่ทัวร์ไม่มีค่า (ไม่มีโลโก้ ไม่มีโค้ช ฯลฯ) จะไม่ส่ง โค้ดสร้างค่าอยู่ที่ `function tourData(`

**Overlay Studio ใช้ค่าชุดเดียวกันตอนออกแบบ**: Studio ที่เปิดจาก Tournament Manager (`studio.html?tour=<id>`, `window.opener`) ส่ง `{type:'tour-data-req', tour}` ไปหา Tournament Manager และได้ `{type:'tour-data', tour, name, games:[{key, label, data}], live, assets:{heroes, items}}` กลับมา (`assets` = คลัง Overlays Asset รูปแบบเดียวกับ message `assets` ที่ส่งให้ player Studio เรียก `OverlayRenderer.setAssets(heroes, items)`) (`data` = ค่าตามตารางนี้ของแต่ละแมตช์, `live` = `'live'` ถ้ามีเกมเปิดใน controller) Tournament Manager ส่งใหม่เองเมื่อข้อมูลเปลี่ยน (`function tourGames(`, `function studioSync(`, `studioAssets`) `OverlayRenderer.assetProfiles()` คืนรายการ bundle ฮีโร่ `[{id, name}]` ให้ช่อง Bundle ทั้งสองฝั่งเช็ก `origin` ว่าเป็นที่เดียวกัน

คลังรูป: bundle "Default heroes" ของ Overlays Asset เป็น profile `Default`, bundle ฮีโร่อื่นใช้ชื่อ bundle เป็น id, bundle "Items" เป็น `items`
Layer แบบ Image ที่ผูกกับค่าที่เป็นที่อยู่รูป (`http…`, `data:image/…`, `/…`, `asset/…`, `api/…`) จะแสดงรูปนั้นตรงๆ (ใช้กับ `team.logo`, `player.photo`)

## วิธีที่ 3: ใช้ `renderer.js` ในหน้าของระบบหลักเอง

```html
<script src="renderer.js"></script>
<script>
  const p = OverlayRenderer.createPlayer(document.getElementById('host'));
  p.setLayout(layout);
  p.setSnapshot(detectJson);
  p.show('Bottom player cards', { animate: true });
</script>
```

## Transition ตาม Event (`events` ในแต่ละ layer)

แต่ละ layer ใน layout มี `events` ได้หลายอัน ตัว player เล่นให้เอง ระบบหลักไม่ต้องทำอะไรเพิ่ม

```js
events: [{ on: 'change', other: '', play: 'outin', fx: 'slide', dir: 'right', dur: 0.5, delay: 0, dist: 120, ease: 'out' }]
```

- `on`: `change` (ค่าตัวเองเปลี่ยน), `otherChange` (ค่าของ layer `other` เปลี่ยน), `empty` (ค่าตัวเองว่าง), `otherEmpty` (ค่าของ layer `other` ว่าง), `start` (เริ่ม scene ตอน `show`), `end` (จบ scene ตอน `hide` หรือเปลี่ยนไป scene อื่น)
- `play`: `in`, `out`, `outin` (ค่าเก่าออกแล้วค่าใหม่เข้า)
- `fx`: `fade`, `slide`, `pop`, `scale`, `wipe`, `blur` (`slide` changes position only, opacity stays as it is)
- `dir`: `right`, `left`, `up`, `down`, `up-right`, `up-left`, `down-right`, `down-left` (ทิศที่เคลื่อนที่ไป; `wipe` ใช้แค่ 4 ทิศ)
- `hide()` จะรอให้ event `end` เล่นจบก่อนแล้วค่อยซ่อน ถ้าไม่มี event `end` จะเล่น keyframe ขาเข้าย้อนกลับ (ไม่เกิน 1 วินาที) และ event `start` แบบ Out แทน · `hide({stay:true})` เล่นขาออกแต่ไม่ซ่อน
