import sys
from xml.sax.saxutils import quoteattr, escape

OUT = sys.argv[1]

S = {
    'page': 'rounded=1;whiteSpace=wrap;html=1;arcSize=18;fillColor=#F5F5F5;strokeColor=#9E9E9E;fontColor=#161616;',
    'hub': 'rounded=1;whiteSpace=wrap;html=1;arcSize=18;fillColor=#F1FADF;strokeColor=#4C7A00;strokeWidth=2;fontColor=#161616;',
    'live': 'rounded=1;whiteSpace=wrap;html=1;arcSize=18;fillColor=#FDECEC;strokeColor=#E5383F;strokeWidth=2;fontColor=#161616;',
    'win': 'rounded=1;whiteSpace=wrap;html=1;arcSize=18;fillColor=#FFFFFF;strokeColor=#4C7A00;strokeWidth=2;dashed=1;dashPattern=6 4;fontColor=#161616;',
    'ext': 'rounded=1;whiteSpace=wrap;html=1;arcSize=18;fillColor=#FFFFFF;strokeColor=#757575;strokeWidth=2;dashed=1;dashPattern=1 3;fontColor=#161616;',
    'start': 'rounded=1;whiteSpace=wrap;html=1;arcSize=50;fillColor=#D2FF6A;strokeColor=#4C7A00;strokeWidth=1.5;fontColor=#141414;',
    'end': 'rounded=1;whiteSpace=wrap;html=1;arcSize=50;fillColor=#FFFFFF;strokeColor=#161616;strokeWidth=2;fontColor=#161616;',
    'dec': 'rhombus;whiteSpace=wrap;html=1;fillColor=#FFF2CC;strokeColor=#D6B656;fontColor=#161616;',
    'err': 'rounded=1;whiteSpace=wrap;html=1;arcSize=18;fillColor=#FDECEC;strokeColor=#E5383F;strokeWidth=1.5;fontColor=#161616;',
    'note': 'text;html=1;align=left;verticalAlign=top;whiteSpace=wrap;fontColor=#5C5C58;fontSize=12;',
    'title': 'text;html=1;align=left;verticalAlign=middle;fontSize=22;fontStyle=1;fontColor=#161616;',
}
E = {
    'e': 'edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;endArrow=block;endFill=1;strokeColor=#424242;fontSize=11;fontColor=#5C5C58;labelBackgroundColor=#FFFFFF;',
    'g': 'edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;endArrow=block;endFill=1;strokeColor=#4C7A00;dashed=1;fontSize=11;fontColor=#4C7A00;labelBackgroundColor=#FFFFFF;',
    'r': 'edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;endArrow=block;endFill=1;strokeColor=#E5383F;dashed=1;fontSize=11;fontColor=#C8262D;labelBackgroundColor=#FFFFFF;',
}


def label(t, s=''):
    v = '<b>' + escape(t) + '</b>'
    if s:
        v += '<br><font style="font-size:11px" color="#5C5C58">' + escape(s) + '</font>'
    return v


class Page:
    def __init__(self, name, pid):
        self.name, self.pid, self.cells, self.n = name, pid, [], 0

    def nid(self):
        self.n += 1
        return f'{self.pid}-{self.n}'

    def node(self, kind, x, y, w, h, t, s='', raw=None):
        i = self.nid()
        v = raw if raw is not None else label(t, s)
        self.cells.append(f'<mxCell id="{i}" value={quoteattr(v)} style="{S[kind]}" vertex="1" parent="1"><mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/></mxCell>')
        return i

    def edge(self, a, b, lbl='', kind='e', extra='', pts=None):
        i = self.nid()
        p = ''
        if pts:
            p = '<Array as="points">' + ''.join(f'<mxPoint x="{x}" y="{y}"/>' for x, y in pts) + '</Array>'
        self.cells.append(f'<mxCell id="{i}" value={quoteattr(escape(lbl))} style="{E[kind]}{extra}" edge="1" parent="1" source="{a}" target="{b}"><mxGeometry relative="1" as="geometry">{p}</mxGeometry></mxCell>')

    def xml(self):
        return (f'<diagram id="{self.pid}" name={quoteattr(self.name)}><mxGraphModel dx="1400" dy="900" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1600" pageHeight="900" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>'
                + ''.join(self.cells) + '</root></mxGraphModel></diagram>')


pages = []

# ---------- Page 1: UI screen map ----------
p = Page('1 UI map', 'ui')
pages.append(p)
p.node('title', 20, 10, 900, 40, '', raw='NREL Engine · UI map (Tournament Manager + Overlay Studio)')
W, H = 200, 56
OY = 60
B = {
    'tours': ('page', 20, 380, 'Tournaments', 'หน้าแรก · ไม่มี sidebar'),
    'dash': ('hub', 280, 380, 'Dashboard', 'สรุป + ranking'),
    'match': ('page', 560, 100, 'Match', 'ตาราง match + filter'),
    'teams': ('page', 560, 260, 'Teams', 'การ์ดทีม · Import teams'),
    'live': ('page', 560, 380, 'Match Controller', 'Create game'),
    'det': ('page', 560, 470, 'Detection Asset', 'bundle รูปให้ Detect'),
    'ova': ('page', 560, 560, 'Overlays Asset', 'bundle รูป/วิดีโอ'),
    'set': ('page', 560, 650, 'Settings', 'Output · Problem states'),
    'new': ('page', 840, 20, 'Create match', 'newmatch'),
    'md': ('page', 840, 100, 'Match detail', 'matchdetail'),
    'man': ('page', 840, 180, 'Add result manually', 'manual'),
    'td': ('page', 840, 260, 'Team detail', 'draft → Save changes'),
    'lv': ('live', 840, 380, '● Live', 'Controller · Live data'),
    'os': ('win', 840, 560, 'Overlay Studio ↗', 'studio.html · หน้าต่างแยก'),
    'gd': ('page', 1120, 100, 'Game detail', 'game'),
    'ds': ('ext', 1120, 290, 'Detection Studio', 'แอปภายนอก'),
    'es': ('live', 1120, 380, 'End & save', 'dialog: ผู้ชนะ + เวลา'),
    'co': ('win', 1120, 470, 'Clean output', 'output.html'),
    'obs': ('ext', 1120, 560, 'OBS', 'Window Capture'),
}
I = {k: p.node(v[0], v[1], v[2] + OY, W, H, v[3], v[4]) for k, v in B.items()}
p.edge(I['tours'], I['dash'], 'Open')
for k in ['match', 'teams', 'live', 'det', 'ova', 'set']:
    p.edge(I['dash'], I[k], 'Sidebar' if k == 'match' else '', extra='exitX=1;exitY=0.5;entryX=0;entryY=0.5;')
for k, l in [('new', '+ New match'), ('md', 'Open'), ('man', 'Add result manually')]:
    p.edge(I['match'], I[k], l, extra='exitX=1;exitY=0.5;entryX=0;entryY=0.5;')
p.edge(I['teams'], I['td'], 'คลิกการ์ด / + New team')
p.edge(I['live'], I['lv'], 'Create game n')
p.edge(I['md'], I['gd'], 'คลิกแถวเกม')
p.edge(I['gd'], I['man'], 'Edit all fields', extra='exitX=0.5;exitY=1;entryX=1;entryY=0.5;')
p.edge(I['lv'], I['es'], 'End & save', 'r')
p.edge(I['es'], I['md'], 'Save game', extra='exitX=1;exitY=0.5;entryX=0.5;entryY=0;', pts=[(1350, 436 + OY - 0), (1350, 80 + OY), (940, 80 + OY)])
p.edge(I['ds'], I['lv'], 'snapshot JSON', 'g', extra='exitX=0;exitY=0.5;entryX=0.75;entryY=0;')
p.edge(I['ova'], I['os'], 'setAssets()', 'g')
p.edge(I['os'], I['lv'], 'scenes', 'g', extra='exitX=0.5;exitY=0;entryX=0.5;entryY=1;')
p.edge(I['lv'], I['co'], 'Output ▶ Space', 'r', extra='exitX=0.75;exitY=1;entryX=0;entryY=0.5;')
p.edge(I['co'], I['obs'], 'capture', 'g')
# legend
lx, ly = 20, 800
for i, (k, t) in enumerate([('page', 'หน้าใน Tournament Manager'), ('hub', 'Hub (Dashboard)'), ('live', 'สถานะ Live'), ('win', 'หน้าต่างแยก'), ('ext', 'แอปภายนอก')]):
    p.node(k, lx + i * 220, ly, 200, 40, t)

# ---------- Page 2: Match Controller states ----------
p = Page('2 Match Controller flow', 'mc')
pages.append(p)
p.node('title', 20, 10, 900, 40, '', raw='Match Controller: Create game → Live → End &amp; save')
w, h = 210, 60
n = {
    'a': p.node('start', 20, 100, w, h, '1 · Create game', 'เลือก match ที่ยังไม่จบ'),
    'b': p.node('page', 290, 100, w, h, '2 · ตั้งค่าเกม', 'ฝั่ง Blue/Red ⇄ · เลือก scenes'),
    'c': p.node('live', 560, 100, w, h, '3 · Live', 'Controller · Live data'),
    'd': p.node('live', 830, 100, w, h, '4 · End & save', 'ผู้ชนะ · เวลา'),
    'e': p.node('end', 1100, 100, w, h, '5 · Match detail', 'toast “Game 3 saved”'),
    'f': p.node('win', 830, 270, w, h, 'Autosave', 'ทุก 10 วินาที'),
    'g': p.node('page', 290, 270, w, h, 'Restore / Start fresh', 'banner ตอน Create game'),
}
p.edge(n['a'], n['b'])
p.edge(n['b'], n['c'], 'Create game n')
p.edge(n['c'], n['d'], 'End & save', 'r')
p.edge(n['d'], n['e'], 'Save game')
p.edge(n['d'], n['c'], 'Keep playing', extra='exitX=0.5;exitY=0;entryX=0.5;entryY=0;', pts=[(935, 60), (665, 60)])
p.edge(n['d'], n['f'], 'Close without saving', 'g')
p.edge(n['c'], n['f'], 'ทุก 10 วิ', 'g', extra='exitX=0.5;exitY=1;entryX=0;entryY=0.5;')
p.edge(n['f'], n['g'], 'เปิดครั้งหน้า', 'g', extra='exitX=0.5;exitY=1;entryX=0.5;entryY=1;', pts=[(935, 370), (395, 370)])
p.edge(n['g'], n['b'], '', 'g')
p.node('note', 20, 400, 1200, 60, '', raw='Create game ใช้ไม่ได้จนกว่าจะเลือก scene อย่างน้อย 1 อัน · Save game ใช้ไม่ได้จนกว่าจะเลือกผู้ชนะ (เติมให้จาก MVP badge ถ้า Detect เห็นหน้า Summary) · คีย์ 1–9 โหลด scene เข้า Preview, Space ขึ้นจอ, Esc เอาลง')

# ---------- User flows (grouped by area, stacked on one page per area) ----------
# node: (kind, title, sub[, branch])   branch: (label on main arrow, label down, kind, title, sub, back-to index or None)
G = [
 ('ทัวร์นาเมนต์ & Dashboard', [
  ('สร้างหรือเปิดทัวร์นาเมนต์', 'Create ใช้ไม่ได้จนกว่าจะใส่ชื่อ · ช่อง Save in มี Change… และบอก path ปลายทาง · toast “Tournament created”',
   [('start', 'เปิดแอป', 'Tournaments'),
    ('dec', 'มีทัวร์ฯ อยู่แล้ว?', '', ('ใช่', 'ยังไม่มี', 'page', '+ New tournament', 'ชื่อ · Start/End · Save in', 4)),
    ('page', 'คลิกการ์ดทัวร์ฯ', '··· › Open ก็ได้'),
    ('dec', 'เปิดโฟลเดอร์ได้?', '', ('ได้', 'ไม่ได้', 'err', 'Can’t open · Folder not found', 'Locate folder… / Remove from list', 2)),
    ('end', 'Dashboard', 'sidebar พร้อมใช้')]),
  ('นำเข้าโฟลเดอร์ทัวร์นาเมนต์ที่มีอยู่', 'โฟลเดอร์ต้องมี tournament.json · เหตุผลอื่นจากเซิร์ฟเวอร์แสดงในกล่องแดงของ dialog',
   [('start', 'Tournaments', ''),
    ('page', 'Import folder', 'เปิดตัวเลือกโฟลเดอร์'),
    ('page', 'เลือกโฟลเดอร์', ''),
    ('dec', 'มี tournament.json?', '', ('มี', 'ไม่มี', 'err', '“This folder isn’t a tournament”', 'Choose another folder… / New tournament', 2)),
    ('end', 'ทัวร์ฯ อยู่ในรายการ', '')]),
  ('แก้ไข / เปิดโฟลเดอร์ / เอาทัวร์ฯ ออกจากรายการ', 'Remove from list ไม่ลบไฟล์บนดิสก์ · ไม่มี status badge บนการ์ด (ตัดออกโดยตั้งใจ)',
   [('start', 'Tournaments', ''),
    ('page', '··· บนการ์ด', 'Open · Edit · Show in folder · Remove'),
    ('dec', 'เลือกคำสั่ง', '', ('Edit', 'Remove from list', 'page', 'ยืนยัน “Its files stay in …”', 'toast “Removed from list – files kept”', None)),
    ('page', 'Edit tournament', 'ชื่อ · Start · End'),
    ('end', 'Save', 'การ์ดอัปเดต')]),
  ('ตัวเลือกโฟลเดอร์ / ไฟล์ในแอป', 'ใช้กับทุกปุ่มที่ให้เลือกตำแหน่ง เช่น Import folder, Change…, Choose file… · อ่านโฟลเดอร์ผ่านเซิร์ฟเวอร์ในเครื่อง (api/tm/ls)',
   [('start', 'ปุ่มที่เปิด picker', 'Import folder · Change… · Choose file…'),
    ('dec', 'เซิร์ฟเวอร์รันอยู่?', '', ('รันอยู่', 'ไม่ได้รัน', 'err', '“Cannot read folders – is the NREL Engine server running?”', 'รัน node server.js / start-studio.bat', 1)),
    ('page', 'Places · Drives', 'โฟลเดอร์ทัวร์ฯ มีป้าย Tournament'),
    ('page', 'เปิดโฟลเดอร์', ''),
    ('dec', 'เปิดได้?', '', ('ได้', 'ไม่ได้', 'err', '“Cannot open that folder”', 'เลือกที่อื่น', 3)),
    ('end', 'เลือก', 'ส่ง path กลับไปที่ปุ่ม')]),
  ('ดู ranking และ Export ข้อมูล', 'Team ranking เรียงตาม Win rate · Player ตามคะแนนเฉลี่ย · Hero ตาม Picks แล้ว Bans · Export ใช้ไม่ได้ถ้ายังไม่มีเกม',
   [('start', 'Dashboard', ''),
    ('dec', 'มีเกมที่บันทึกแล้ว?', '', ('มี', 'ยังไม่มี', 'page', '“No saved games yet…”', 'Create a game → Match Controller', None)),
    ('page', 'เลือกแท็บ', 'Team / Player / Hero ranking'),
    ('page', 'ค้นหา / Full table', 'Hero: คลิกหัวคอลัมน์เพื่อเรียง'),
    ('page', 'Export data', ''),
    ('end', 'rankings.xlsx', '3 sheets: Team · Player · Hero')]),
  ('เริ่มเกมถัดไปจาก Dashboard', 'กล่อง Next match เปลี่ยนตามสถานะ: มีเกมสด = “● Live now” + Open controller · จบทุก match = “Every match is finished” + New match',
   [('start', 'Dashboard', 'กล่อง Next match'),
    ('dec', 'มีเกม Live อยู่?', '', ('ไม่มี', 'มี', 'page', 'Open controller', 'กลับไปหน้า Live', None)),
    ('dec', 'ยังมี match ค้าง?', '', ('มี', 'จบหมดแล้ว', 'page', '+ New match', 'Create match', None)),
    ('page', 'Set up game', ''),
    ('end', 'Match Controller', 'Create game')]),
 ]),
 ('ทีมและผู้เล่น', [
  ('สร้างทีมใหม่', 'ทีมใหม่เปิดเป็น draft ยังไม่อยู่ในรายการ · ID เดาจากชื่อ (Dragon Gate → DG, ซ้ำ → BAC2) · การ์ดสมาชิกที่ว่างถูกตัดทิ้งตอนสร้าง',
   [('start', 'Teams', ''),
    ('page', '+ New team', 'draft · “New team · not created yet”'),
    ('page', 'ใส่ชื่อทีม + ID', 'ID เป็นตัวพิมพ์ใหญ่'),
    ('page', 'เพิ่มสมาชิก', 'Add player / substitute / coach'),
    ('page', 'Create team', 'ปิดจนกว่าจะมีชื่อและ ID'),
    ('dec', 'ID ซ้ำ?', '', ('ไม่ซ้ำ', 'ซ้ำ', 'err', '“That ID is taken”', 'แก้ ID', 2)),
    ('end', 'อยู่หน้าทีมนั้น', 'toast “Dragon Gate created”')]),
  ('นำเข้าหลายทีมจาก Excel', 'คอลัมน์: Team ID, Team name, In-game name, Real name, Position, Role · มี Paste a sample และ Download template · รูปผู้เล่นใส่เป็นโฟลเดอร์ตั้งชื่อตาม IGN ได้',
   [('start', 'Teams', ''),
    ('page', 'Import teams…', '1 · วางข้อมูล (TSV/CSV)'),
    ('page', '2 · Review', 'จัดกลุ่มตามทีม · New / Updates / New team'),
    ('dec', 'มีแถวสีส้ม?', '', ('ไม่มี', 'มี', 'err', 'Role/Position ไม่รู้จัก · ไม่มีชื่อ / Team ID', 'แก้หรือติ๊กออก', 3)),
    ('end', 'Import 10 members and 1 team', '')]),
  ('นำเข้าผู้เล่นเข้าทีมเดียว', 'ชื่อที่มีอยู่แล้วในทีม = อัปเดต ไม่สร้างซ้ำ · ผลลัพธ์เข้า draft ต้องกด Save changes',
   [('start', 'Team detail', ''),
    ('page', 'Import players…', '1 · วางข้อมูล 4 คอลัมน์'),
    ('page', '2 · Review', ''),
    ('dec', 'มีแถวต้องตรวจ?', '', ('ไม่มี', 'มี', 'err', 'แถวสีส้ม', 'แก้หรือติ๊กออก', 3)),
    ('page', 'Import N members', 'toast “… press Save to keep them”'),
    ('end', 'Save changes', '')]),
  ('แก้ไขทีมและบันทึก', 'แก้บน draft (S.tdraft) · ถ้าเปลี่ยน ID ระบบแก้ ID ในทุก match ให้ · Main players อยู่ลำดับแรกเสมอ เพราะ 5 คนแรกคือตัวจริง',
   [('start', 'Team detail', ''),
    ('page', 'แก้ข้อมูล', 'โลโก้ · ชื่อ · ID · การ์ดสมาชิก'),
    ('page', 'เปลี่ยน team role', 'การ์ดย้ายกลุ่มทันที · toast “Kite moved to Substitutes”'),
    ('dec', 'Save หรือ Discard?', '', ('Save changes', 'Discard', 'end', 'กลับเป็นข้อมูลเดิม', '', None)),
    ('dec', 'บันทึกได้?', '', ('ได้', 'ไม่ได้', 'err', 'Couldn’t save · read-only', 'Try again / Discard · แก้ไขยังอยู่', 4)),
    ('end', '✓ All changes saved', 'toast “Saved”')]),
  ('ลบสมาชิก', 'การลบสมาชิกเป็นการแก้ draft ต้องกด Save changes ถึงจะมีผล',
   [('start', 'Team detail', ''),
    ('page', '✕ บนการ์ดสมาชิก', ''),
    ('dec', 'ยืนยัน?', '', ('ยืนยัน', 'ยกเลิก', 'end', 'การ์ดยังอยู่', '', None)),
    ('page', 'การ์ดหายไป', 'Unsaved changes'),
    ('end', 'Save changes', '')]),
  ('ออกจากหน้าโดยยังไม่บันทึก', 'Draft ที่ยังไม่ได้พิมพ์อะไรออกได้เลยโดยไม่ถาม · ทีมใหม่จะถามว่า “The new team … is not created yet.”',
   [('start', 'Team detail', 'มีการแก้ค้าง'),
    ('page', 'กดออก', '← · sidebar · ลิงก์อื่น'),
    ('page', '“Leave without saving?”', ''),
    ('dec', 'เลือก', '', ('Cancel', 'Discard changes', 'end', 'ออกจากหน้า', 'ข้อมูลไม่เปลี่ยน', None)),
    ('end', 'อยู่หน้าเดิม', 'แก้ต่อได้')]),
  ('เอาทีมออกและกู้คืน', 'Remove/Restore มีผลทันทีหลังยืนยัน · ทีมที่เอาออกยังอยู่ในเกมเก่า แต่เลือกใส่ match ใหม่ไม่ได้',
   [('start', 'Teams', ''),
    ('page', '··· › Remove', ''),
    ('dec', 'ยืนยัน?', '', ('ยืนยัน', 'ยกเลิก', 'end', 'ไม่มีอะไรเปลี่ยน', '', None)),
    ('page', 'ทีมถูกซ่อน', 'สวิตช์ Show removed (N)'),
    ('page', '··· › Restore', 'เมนูมีคำสั่งเดียว'),
    ('end', 'ทีมกลับมาเลือกได้', '')]),
 ]),
 ('Match และผลเกม', [
  ('สร้าง match', 'Match ซ้ำ (ทีม วัน format เดียวกัน) จะเปิดอันเดิมแทนการสร้างใหม่',
   [('start', 'Match', ''),
    ('dec', 'มี ≥ 2 ทีม?', '', ('ใช่', 'ไม่ถึง', 'err', '“Add at least two teams first.”', 'Go to Teams', None)),
    ('page', '+ New match', ''),
    ('page', 'Team A vs Team B', 'Best of 1/3/5/7 · Start date'),
    ('dec', 'สองทีมต่างกัน?', '', ('ใช่', 'ซ้ำ', 'err', '“Choose two different teams.”', 'ปุ่มถูกปิด', 3)),
    ('dec', 'เล่นเลย?', '', ('Create & set up game 1', 'Create only', 'end', 'Match detail', 'toast “Match created”', None)),
    ('end', 'Match Controller', 'Create game 1')]),
  ('แก้ไข match', 'Format ถูกล็อกเมื่อเล่นไปแล้ว: “The format is locked because N games have been played.”',
   [('start', 'Match detail', ''),
    ('page', '··· › Edit match', ''),
    ('dec', 'มีเกมแล้ว?', '', ('ยังไม่มี', 'มี', 'page', 'Best of ถูกล็อก', 'แก้ได้เฉพาะวันที่', 4)),
    ('page', 'แก้ Best of', ''),
    ('page', 'แก้ Date', ''),
    ('end', 'Save', '')]),
  ('เอา match ออกและกู้คืน', 'Match ที่เอาออกถูกซ่อน แต่เกมในนั้นยังนับใน ranking',
   [('start', 'Match / Match detail', ''),
    ('page', '··· › Remove match', ''),
    ('page', 'ซ่อนจากรายการ', 'เกมยังนับใน ranking'),
    ('page', '··· › Restore match', ''),
    ('end', 'กลับมาในรายการ', '')]),
  ('กรองและ Export รายการเกม', 'สถานะ match คำนวณจากเกม: Not started · In progress · Finished · คลิกหัวคอลัมน์ Date เพื่อสลับลำดับ',
   [('start', 'Match', ''),
    ('page', 'ตั้ง filter', 'ทีม · hero ที่ pick / ban · วันที่ / Custom range…'),
    ('page', 'ดูตารางที่กรองแล้ว', 'Clear all ล้าง filter · เปลี่ยนหน้า'),
    ('page', 'Export', 'Excel / CSV'),
    ('end', 'ไฟล์เกมตาม filter', '')]),
  ('ดูผลเกม', 'เกมที่ไม่มีผู้ชนะแสดง “Unfinished / Not counted”',
   [('start', 'Match', ''),
    ('page', 'Open', 'Match detail · scoreboard'),
    ('page', 'คลิกแถวเกม', ''),
    ('end', 'Game detail', 'Blue / Red · bans · K/D/A · items')]),
  ('กรอกผลเกมเองทั้งเกม', 'หมายเลขเกมเรียงให้อัตโนมัติ · ⇄ สลับฝั่งพาผู้เล่นและ bans ไปด้วย · ชื่อผู้เล่นเติมจากตัวจริงของทีม',
   [('start', 'Match', ''),
    ('page', 'Add result manually', 'หรือ Add game by hand ใน Match detail'),
    ('dec', 'มี match?', '', ('มี', 'ไม่มี', 'err', '“Create a match first.”', '+ New match', None)),
    ('page', 'เลือก Match · Sides', 'Game n อัตโนมัติ'),
    ('page', 'Bans + ผู้เล่น 5 คน/ฝั่ง', 'Hero · K/D/A · Gold · Score · Items'),
    ('page', 'Winner · Duration · Date', ''),
    ('page', 'Save game', ''),
    ('dec', 'เลือกผู้ชนะแล้ว?', '', ('แล้ว', 'ยัง', 'err', 'toast “Choose the winner”', '', 5)),
    ('end', 'บันทึกแล้ว', '“Game 3 saved” · ป้าย edited')]),
  ('แก้ผลเกมที่บันทึกแล้ว', 'Match, Winner, Duration ถูกล็อก · เกมที่แก้ขึ้นป้าย “edited by hand”',
   [('start', 'Game detail', ''),
    ('dec', 'แก้หรือลบ?', '', ('Edit all fields', '··· Delete game', 'end', 'ยืนยัน · เกมหายถาวร', 'ranking เปลี่ยน', None)),
    ('page', 'แก้ bans / ผู้เล่น / items', 'วันที่แก้ได้'),
    ('end', 'Save game', 'toast “Game updated – marked edited by hand”')]),
 ]),
 ('Match Controller (ระหว่างเกม)', [
  ('ถ่ายทอดสดหนึ่งเกม (flow หลัก)', 'autosave ทุก 10 วิ · ปุ่ม Set up game ถูกปิดเมื่อมีเกมอื่น Live อยู่',
   [('start', 'Match Controller', 'Create game'),
    ('dec', 'มี match ค้าง?', '', ('มี', 'ไม่มี', 'err', '“No matches waiting”', '+ New match', None)),
    ('page', 'เลือก match', 'ฝั่ง Blue/Red ⇄'),
    ('dec', 'มี autosave?', '', ('ไม่มี', 'มี', 'page', 'Restore / Start fresh', '', 4)),
    ('dec', 'มี scene?', '', ('มี', 'ไม่มี', 'page', 'Import from Overlay Studio', '', 4)),
    ('page', 'Create game n', 'เข้าสถานะ Live'),
    ('dec', 'เจอ Detection Studio?', '', ('เจอ', 'ไม่เจอ', 'err', '“Can’t find Detection Studio”', 'Not now / Choose file…', 6)),
    ('page', 'เลือก scene 1–9', 'โหลดเข้า Preview'),
    ('page', 'Output ▶ Space', 'On air · Esc เอาลง'),
    ('page', 'End & save', 'ผู้ชนะ · เวลา'),
    ('dec', 'บันทึกได้?', '', ('ได้', 'ไม่ได้', 'err', 'Couldn’t save game n', 'Try again · Keep playing', 9)),
    ('end', 'Match detail', '“Game 3 saved – BAC wins”')]),
  ('เลือกและอัปเดต scenes', 'คลิกการ์ด scene เพื่อเปิด/ปิดสำหรับเกมนี้ · ↻ ดึง scene ล่าสุดหลัง Save ใน Studio',
   [('start', 'Create game', 'กล่อง Scenes'),
    ('page', 'Overlay project · Change', ''),
    ('dec', 'มีโปรเจกต์ในรายการ?', '', ('มี', 'ไม่มี', 'page', '+ Add scenes from a file…', '', 4)),
    ('page', 'เลือกโปรเจกต์', ''),
    ('page', 'คลิก scene เปิด/ปิด', '“4 of 5 selected”'),
    ('end', 'Create game n', 'ปิดถ้าไม่มี scene ที่เลือก')]),
  ('เพิ่ม scene จากไฟล์', 'ชื่อ scene ที่ซ้ำจะต่อท้ายด้วย (2), (3) · scene ที่เพิ่มถูกเลือกให้เกมนี้อัตโนมัติ',
   [('start', 'Create game', 'Overlay project · Change'),
    ('page', 'Choose an Overlay Studio project', 'dialog'),
    ('page', '+ Add scenes from a file…', 'ไฟล์ .json จากที่ไหนก็ได้'),
    ('page', 'เลือกไฟล์', ''),
    ('dec', 'เป็นไฟล์โปรเจกต์?', '', ('ใช่', 'ไม่ใช่', 'err', '“That file is not an Overlay Studio project”', 'เลือกไฟล์อื่น', 3)),
    ('dec', 'มี scene ในไฟล์?', '', ('มี', 'ไม่มี', 'err', '“No scenes found in that file”', 'เลือกไฟล์อื่น', 3)),
    ('page', 'รวมกับโปรเจกต์เดิม', 'ชื่อ “… + added scenes”'),
    ('end', '“N scenes added from file.json”', '')]),
  ('↻ ดึง scene ล่าสุดจาก Overlay Studio', 'ตอนเปิดหน้า Match Controller ระบบดึงให้เองแบบเงียบ ๆ · ปุ่ม ↻ แจ้งผลทุกครั้ง',
   [('start', 'Create game', 'กล่อง Scenes'),
    ('page', '↻', 'อ่านโปรเจกต์ล่าสุด'),
    ('dec', 'อ่านโปรเจกต์ได้?', '', ('ได้', 'ไม่ได้', 'err', '“Could not read the Overlay Studio project”', 'scene เดิมยังใช้ได้', None)),
    ('dec', 'scene เปลี่ยนไหม?', '', ('เปลี่ยน', 'ไม่เปลี่ยน', 'end', '“Scenes are up to date”', '', None)),
    ('end', '“Scenes updated · N from <project>”', 'scene ใหม่ถูกเลือกให้')]),
  ('เปิด Clean output ให้ OBS', 'ถ้า Clean output ยังไม่เปิด ปุ่ม Output จะเปิดเต็มจอก่อน · พื้นหลังและขนาดมาจาก Settings',
   [('start', 'Live › Controller', ''),
    ('page', 'Clean output ▾', 'In a window / Full screen · Monitor'),
    ('page', 'Start clean output', ''),
    ('dec', 'เบราว์เซอร์บล็อก pop-up?', '', ('ไม่', 'บล็อก', 'err', 'toast “allow pop-ups for this page”', '', 2)),
    ('page', 'OBS Window Capture', '“NREL Engine – Clean output”'),
    ('end', 'Stop', 'chip “Clean output off”')]),
  ('สลับ scene และตั้ง Transition', 'Transition: Cut · Fade · Fade to black · Slide (ทิศทาง) · Stinger (ไฟล์วิดีโอ + Cut at ms) · ความยาวเป็น ms',
   [('start', 'Live › Controller', ''),
    ('page', 'Transition ▾', 'เลือกแบบ + ความยาว'),
    ('page', 'คลิก scene / กด 1–9', 'โหลดเข้า PREVIEW'),
    ('page', 'Output ▶ Space', 'OUTPUT · ON AIR'),
    ('end', 'Clear Esc', 'Nothing on air')]),
  ('คุมขั้นตอนการตรวจจับ', 'ขั้นตอน: Ban / Pick → Gameplay (Battle Stats) → Summary · Refresh ส่งชื่อทีมและผู้เล่นใหม่ นาฬิกาเดินต่อ',
   [('start', 'Live › Detection', ''),
    ('dec', 'AUTO เปิด?', '', ('เปิด', 'ปิด', 'page', 'คลิก step', '“Held here” · AUTO ปิด', 3)),
    ('page', 'ตามหน้าจอเกม', '“Detecting now” · ✓ ขั้นที่ผ่าน'),
    ('page', '↻ Refresh detection', 'ยืนยัน'),
    ('end', 'Stop detect', '● Detect off')]),
  ('Detection หยุดส่งข้อมูล', 'สาเหตุ: Detection Studio ปิดหรือค้าง หรือเกมไม่อยู่บนจอ · scene บนจอคงเดิม เกมยังเดินต่อ',
   [('start', 'Live', ''),
    ('err', '“No data for 14 s”', 'จุดแดงที่ header'),
    ('page', '“Waiting for data”', 'กล่องแดงอธิบายสาเหตุ'),
    ('page', 'Restart detection', 'ส่งชื่อและผู้เล่นใหม่'),
    ('dec', 'ข้อมูลกลับมา?', '', ('กลับมา', 'ยัง', 'err', 'เช็ก Detection Studio / จอเกม', '', 3)),
    ('end', '● Detecting', 'นาฬิกาไม่หยุด')]),
  ('Profile ไม่ตรงกับทัวร์นาเมนต์', 'เกิดเมื่อ Detection หรือ Overlay Studio เปิด profile ต่างจากที่ทัวร์ฯ ใช้',
   [('start', 'Live', ''),
    ('err', '“Detection has X open, this tournament uses Y.”', 'banner'),
    ('page', 'Switch', ''),
    ('end', 'profile ตรงกัน', '')]),
  ('เปิด Detection Studio จาก sidebar', 'ใช้การตรวจเดียวกับตอนกด Start detect · เลือกไฟล์ครั้งเดียวแล้วจำไว้',
   [('start', 'Sidebar', 'Detection Studio ↗'),
    ('dec', 'รู้ที่อยู่ rovdetect.exe?', '', ('รู้', 'ไม่รู้', 'err', '“Can’t find Detection Studio”', 'Not now / Choose file…', 2)),
    ('end', 'เปิดในหน้าต่างของตัวเอง', 'toast “Detection Studio opens in its own window”')]),
  ('ออกจากทัวร์ฯ ระหว่างเกม Live', 'กดโลโก้หรือ ‹ All tournaments ขณะมีเกม Live ไม่ได้ ต้องจบเกมก่อน · ถ้าทีมมีการแก้ค้างจะถาม Leave without saving? ก่อน',
   [('start', 'หน้าใดก็ได้ในทัวร์ฯ', ''),
    ('page', 'โลโก้ / ‹ All tournaments', ''),
    ('dec', 'มีเกม Live?', '', ('มี', 'ไม่มี', 'end', 'Tournaments', '', None)),
    ('err', '“End or close the live game first”', 'toast · อยู่หน้าเดิม'),
    ('page', 'End & save / Close without saving', 'ใน Match Controller'),
    ('end', 'ออกไป Tournaments ได้', '')]),
  ('ดูข้อมูลสด', 'รีเฟรชทุก 1 วิ · ชื่อผู้เล่นมาจาก roster ของทีม',
   [('start', 'Live', ''),
    ('page', 'แท็บ Live data', ''),
    ('page', 'Stat strip', 'Scene · Phase · Clock · Draft · Winner (MVP)'),
    ('page', 'Kills + Gold bar', ''),
    ('end', 'ตารางแต่ละฝั่ง', 'Hero · K/D/A · Gold · alive/dead · Items')]),
  ('จบเกมแบบไม่บันทึก', 'เกมถูกเก็บเป็น autosave · Create game ครั้งหน้าจะเสนอ Restore',
   [('start', 'End & save', ''),
    ('dec', 'เห็นหลาย match id?', '', ('ไม่', 'ใช่', 'page', 'เลือก Detected match', 'ล่าสุดถูกทำเครื่องหมาย', 2)),
    ('dec', 'เลือก', '', ('Close without saving', 'Keep playing', 'end', 'กลับไปเล่นต่อ', '', None)),
    ('page', 'ยืนยัน', ''),
    ('end', 'เก็บเป็น autosave', '')]),
 ]),
 ('Asset & Settings', [
  ('นำเข้ารูปและวิดีโอฮีโร่', 'จับกลุ่มไฟล์ตามชื่อ (Aleister.png + aleister_pick.webm) · หลายคลิปเลือก _pick ก่อน แล้ว _intro · ไม่มีอะไรเปลี่ยนจนกว่าจะยืนยัน',
   [('start', 'Overlays Asset', 'เลือก bundle'),
    ('page', 'Import…', '1 · เลือกโฟลเดอร์ (หลายโฟลเดอร์ได้)'),
    ('dec', 'เจอไฟล์?', '', ('เจอ', 'ไม่เจอ', 'err', '“No pictures or videos found”', '‹ Back', 1)),
    ('page', '2 · Review', '✓ matched · new or unknown'),
    ('dec', 'มีชื่อที่ไม่รู้จัก?', '', ('ไม่มี', 'มี', 'page', 'Use for / Add new / Skip', '“Looks like …”', 5)),
    ('page', 'Replace them / Keep', 'ฮีโร่ที่มีไฟล์แล้ว'),
    ('end', 'Update 135 heroes + add 3 new', 'จำโฟลเดอร์วิดีโอ')]),
  ('เพิ่มฮีโร่ทีละตัว', 'Asset บันทึกทันที (Saved ✓) · รูปกับวิดีโอเป็นคนละช่อง',
   [('start', 'Overlays Asset', ''),
    ('page', '+ Add hero', ''),
    ('page', 'คลิกรูปเพื่อเลือกไฟล์', ''),
    ('page', 'ตั้งชื่อ', 'Detected as = ชื่อที่ Detect ใช้'),
    ('end', '+ Video (ถ้ามี)', '')]),
  ('เพิ่ม / เปลี่ยนวิดีโอ', 'โฟลเดอร์ที่ใช้: อันล่าสุด → โฟลเดอร์ของคลิปใน bundle → โฟลเดอร์เริ่มต้น · chip ▾ มี Play preview / Remove video ด้วย',
   [('start', 'Overlays Asset', ''),
    ('page', '+ Video / chip ▾ Replace…', ''),
    ('dec', 'เปิดโฟลเดอร์ได้?', '', ('ได้', 'ไม่ได้', 'err', '“Can’t open <folder>”', 'Change… / Choose a file…', 3)),
    ('dec', 'มีคลิปของฮีโร่นี้?', '', ('มี', 'ไม่มี', 'err', '“No clips named aoi_…”', 'Change… / Choose a file…', 4)),
    ('page', 'เลือกคลิป', 'preview ทางซ้าย'),
    ('end', 'Add video / Replace', '')]),
  ('แก้ไฟล์ที่หาย', 'ไฟล์ถูกย้ายหรือลบ: รูปเป็นกรอบประแดงมี ! · chip วิดีโอเป็นสีแดง',
   [('start', 'Overlays Asset', ''),
    ('page', '⚠ Missing files N', 'กรองเฉพาะที่หาย'),
    ('dec', 'รูปหรือวิดีโอ?', '', ('รูป', 'วิดีโอ', 'page', 'chip ▾ Replace… / Remove video', '', 4)),
    ('page', 'คลิกรูป', 'เลือกไฟล์ใหม่'),
    ('end', 'กลับเป็นปกติ', '')]),
  ('จัดการ bundle และรายการ', 'ใช้ได้ทั้ง Overlays Asset และ Detection Asset · ลบ bundle หรือ × รายการไม่ลบไฟล์บนดิสก์',
   [('start', 'Asset page', ''),
    ('dec', 'ทำอะไร', '', ('+ New bundle', '··· / ×', 'page', 'Duplicate · Delete bundle · × รายการ', 'ยืนยันก่อนลบ', None)),
    ('page', 'ตั้งชื่อ bundle', 'Saved ✓'),
    ('page', 'List / Grid · ค้นหา', 'All / No image / No video'),
    ('end', 'bundle พร้อมใช้', '')]),
  ('เลือก profile ของ asset', 'แถบ PROFILE อยู่บนหน้า Detection Asset และ Overlays Asset · chip เขียว “… uses this profile” เมื่อตรงกัน',
   [('start', 'Detection / Overlays Asset', 'แถบ PROFILE'),
    ('dec', 'แอปเปิด profile อื่นอยู่?', '', ('ไม่', 'ใช่', 'page', 'chip “… has X open” › Use X', 'toast “Using the open profile”', None)),
    ('page', 'เลือก profile จาก dropdown', ''),
    ('dec', 'Open profiles folder…?', '', ('เลือก profile', 'ใช่', 'end', 'เปิดโฟลเดอร์ profiles', '', None)),
    ('end', '“Profile switched – the open app reloads”', '')]),
  ('ตั้งค่า Detection bundle', 'ใช้ bundle แยกขนาด เช่น Ban 30x30, Pick 45x45, Items 32x32, Digits 12x18',
   [('start', 'Detection Asset', ''),
    ('page', '+ New bundle', 'Bundle name'),
    ('page', 'Advanced', 'ID · Type · Compare size · Empty-slot names'),
    ('page', '+ Add folder', 'Open · Remove'),
    ('page', '+ Add pictures', 'คัดลอกเข้า bundle'),
    ('dec', 'มีชื่อใกล้กัน?', '', ('ไม่มี', 'มี', 'err', '⚠ N may be duplicates', 'กรองดู “close to …”', 6)),
    ('end', 'พร้อมให้ Detect ใช้', '')]),
  ('ตั้งค่า Output', 'Black ใช้กับกราฟิกเต็มจอหรือ Luma Key · Magenta ใช้ Color Key ใน OBS · Transparent เปิด Allow transparency ใน Window Capture',
   [('start', 'Settings', ''),
    ('page', 'Background', 'Black · Magenta · Transparent'),
    ('page', 'Canvas size', '1080p · 720p · 1440p · Custom 320–7680'),
    ('end', 'Clean output อัปเดตทันที', '')]),
  ('ดู Problem states (design preview)', 'สวิตช์จำไว้ในเบราว์เซอร์ · ใช้เฉพาะ prototype ไม่อยู่ในแอปจริง',
   [('start', 'Settings', ''),
    ('page', 'Problem states', ''),
    ('page', 'เปิดสวิตช์', ''),
    ('page', 'Go to page ›', 'ดูหน้าที่เกิดปัญหา'),
    ('end', 'ปิดสวิตช์', 'กลับเป็นปกติ')]),
 ]),
 ('Overlay Studio', [
  ('เปิด Studio ครั้งแรก', 'แต่ละทัวร์ฯ มีโปรเจกต์ของตัวเอง · scene เริ่มต้น: Draft pick, In-game, Summary, Player stat, Player Key',
   [('start', 'Sidebar › Overlay Studio ↗', ''),
    ('page', 'หน้าต่างใหม่', 'studio.html?tour=<id>'),
    ('dec', 'โปรเจกต์ว่าง?', '', ('ว่าง', 'มี scene', 'end', 'เปิด scene tabs', '', None)),
    ('page', 'Choose scenes', 'เลือกได้หลาย template'),
    ('dec', 'Create หรือ Skip', '', ('Create', 'Skip', 'end', 'โปรเจกต์ว่าง', '', None)),
    ('end', 'scene tabs พร้อมแก้', '')]),
  ('เพิ่มและจัด scene', 'ไม่ได้เลือกอะไร Properties จะแสดง Scene (ชื่อ) และ Size (320–4096 × 180–2160)',
   [('start', 'Scene tabs', ''),
    ('page', '+ (New scene)', 'File › New scene…'),
    ('page', 'เลือก template', 'หมวด · ค้นหา · Blank scene'),
    ('page', 'ดับเบิลคลิกชื่อ', 'เปลี่ยนชื่อ · ลากเรียง · × ปิด'),
    ('end', 'Canvas size', '')]),
  ('สร้างและจัด layer', 'Auto-select: Group/Layer · Align เมื่อเลือก · Distribute เมื่อ ≥ 3 · Ctrl+U Smart guides',
   [('start', 'Canvas', ''),
    ('page', 'เลือก tool', 'V · U · O · T · Place · Progress bar'),
    ('page', 'วาด / ลากไฟล์ลง', ''),
    ('page', 'Properties', 'Transform · Appearance · Character · Image/Video'),
    ('page', 'Layers', 'ซ่อน · ล็อก · Group · ลากเรียง'),
    ('end', 'Align / Distribute', '')]),
  ('ผูกข้อมูลจาก Detect', 'ข้อความใช้รูปแบบ {0} ได้ เช่น Game {0} · Use for: Image ดึงรูปจาก Overlays Asset',
   [('start', 'เลือก layer', ''),
    ('page', 'Data › + Add data', ''),
    ('dec', 'Custom?', '', ('ไม่', 'ใช่', 'page', 'พิมพ์ JSON key', 'เช่น tournament.name', 4)),
    ('page', 'Data group', 'Player · Team · Draft · Bans · Match'),
    ('page', 'Use for', 'Text · Show/hide · Bar fill · Image · Opacity'),
    ('page', 'Show when', 'Has a value · Is empty · Is… · Contains…'),
    ('end', 'ดูผลด้วยข้อมูล', 'Sample · Live · File')]),
  ('ใส่ Animation', 'ตัวอย่าง: ชื่อฮีโร่เปลี่ยน (When value changes) → Out → In แบบ Slide · มี Pulse + Cycle (s) ด้วย',
   [('start', 'เลือก layer', ''),
    ('dec', 'ใช้ preset?', '', ('ใช่', 'ไม่', 'page', '+ Event', 'When scene starts / ends / value changes…', 3)),
    ('page', 'Fade in · From left · Pop …', ''),
    ('page', 'Play · Transition', 'In/Out · Fade/Slide/Pop/Scale/Wipe/Blur'),
    ('end', '▶ ทดสอบ / Space', '')]),
  ('Preview, Save และ Export', 'Save เขียน tours/<id>/project.json + สำรองในเบราว์เซอร์ · Export ได้ overlay-layout.json · Revert กลับไปที่บันทึกล่าสุด',
   [('start', 'Top bar', ''),
    ('page', 'Preview (Tab)', 'เลือก scene · data source · Play'),
    ('page', 'Esc กลับ', ''),
    ('page', 'Save (Ctrl+S)', ''),
    ('dec', 'เขียนดิสก์ได้?', '', ('ได้', 'ไม่ได้', 'err', '“Saved in this browser only…”', 'start-studio.bat หรือ Export', 3)),
    ('end', 'TM เห็น scene ใหม่', 'Create game')]),
  ('Preview ด้วยไฟล์ snapshot', 'pill บน top bar บอกแหล่งข้อมูล: Sample data (เทา) · Live data (เขียว) · File · <ชื่อไฟล์>',
   [('start', 'File menu', ''),
    ('page', 'Preview with File…', ''),
    ('page', 'pill “File · name”', ''),
    ('end', 'Stop using file', 'กลับไปใช้ Sample / Live')]),
 ]),
]

NW, NH, DH, GAP = 170, 64, 96, 50
fn = 0
for gi, (gname, flows) in enumerate(G):
    p = Page(f'{gi + 3} Flows · {gname}', f'g{gi}')
    pages.append(p)
    oy = 10
    for name, note, nodes in flows:
        fn += 1
        p.node('title', 20, oy, 1600, 34, '', raw=escape(f'Flow {fn}: {name}'))
        p.node('note', 20, oy + 32, 1700, 36, '', raw=escape(note))
        MY = oy + 90 + (DH - NH) / 2
        BY = MY + NH + 90
        ids, cx = [], []
        for i, nd in enumerate(nodes):
            x = 20 + i * (NW + GAP)
            hh = DH if nd[0] == 'dec' else NH
            ids.append(p.node(nd[0], x, MY + (NH - hh) / 2, NW, hh, nd[1], nd[2]))
            cx.append(x + NW / 2)
        depth = 0
        hasb = False
        for i, nd in enumerate(nodes):
            br = nd[3] if len(nd) > 3 else None
            if i < len(nodes) - 1:
                p.edge(ids[i], ids[i + 1], br[0] if br else '', extra='exitX=1;exitY=0.5;entryX=0;entryY=0.5;')
            if br:
                hasb = True
                yes, no, k, t, s, to = br
                b = p.node(k, cx[i] - NW / 2, BY, NW, NH, t, s)
                ek = 'r' if k == 'err' else 'e'
                p.edge(ids[i], b, no, ek, extra='exitX=0.5;exitY=1;entryX=0.5;entryY=0;')
                if to is not None:
                    ly = BY + NH + 28 + depth * 20
                    depth += 1
                    if to == i:
                        p.edge(b, ids[i], 'ลองอีกครั้ง' if k == 'err' else 'แล้วกลับมา', ek,
                               extra='exitX=0.8;exitY=0;entryX=0.8;entryY=1;')
                    elif len(nodes[to]) > 3:
                        lx = cx[to] - NW / 2 - 18
                        p.edge(b, ids[to], 'กลับไป' if to < i else 'ไปต่อ', ek,
                               extra='exitX=0.5;exitY=1;entryX=0;entryY=0.5;',
                               pts=[(cx[i], ly), (lx, ly), (lx, MY + NH / 2)])
                    else:
                        off = 12 if to < i else -12
                        p.edge(b, ids[to], 'กลับไป' if to < i else 'ไปต่อ', ek,
                               extra=f'exitX=0.5;exitY=1;entryX={0.5 + off / NW};entryY=1;',
                               pts=[(cx[i], ly), (cx[to] + off, ly)])
        bottom = (BY + NH + 28 + depth * 20) if hasb else (MY + NH)
        oy = bottom + 60

print('flows', fn)
# ---------- Page 9: data flow Tournament -> Overlays (commit 269cdd8) ----------
p = Page('9 Data flow · Tournament → Overlays', 'df')
pages.append(p)
p.node('title', 20, 10, 1200, 40, '', raw='Data flow: ข้อมูลทัวร์ + ROV Detect → Overlays (player.html / output.html)')
w, h = 250, 70
n = {
    'tour': p.node('page', 20, 90, w, h, 'Tournament · Teams · Match', 'ชื่อทัวร์ ทีม โลโก้ roster คะแนนซีรีส์'),
    'ova': p.node('page', 20, 210, w, h, 'Overlays Asset', 'bundle รูปฮีโร่ / ไอเทม'),
    'det': p.node('ext', 20, 400, w, h, 'ROV Detect / Detection Studio', 'เขียน Live/snapshot.json'),
    'os': p.node('win', 20, 520, w, h, 'Overlay Studio ↗', 'Save → tours/<id>/project.json'),
    'lv': p.node('live', 340, 130, w, 110, '● Match Controller', 'ovData() · ovAssets() · ovSync() เช็กทุก 1 วิ ส่งเมื่อเปลี่ยน + ทุกครั้งที่ frame โหลด (ovFeed)'),
    'srv': p.node('page', 340, 450, w, h, 'server.js / sw.js (web)', 'api/snapshot · tours/<id>/project.json'),
    'fr': p.node('win', 660, 90, w, h, 'player.html ใน Match Controller', 'Preview · Output · ปุ่ม scene'),
    'co': p.node('win', 660, 290, w, h, 'Clean output', 'output.html · เก็บ data/assets ล่าสุด'),
    'mg': p.node('hub', 980, 90, w + 30, 90, 'player.html: รวมข้อมูล', 'snapshot ⊕ data (คีย์ซ้ำ ค่าทัวร์ชนะ) → renderer.js วาด · assets → setAssets()'),
    'cl': p.node('win', 980, 290, w + 30, h, 'player.html (layer ใน Clean output)', 'scene ที่ TAKE · รวมข้อมูลแบบเดียวกัน'),
    'obs': p.node('ext', 1320, 290, 200, h, 'OBS', 'Window Capture'),
}
p.edge(n['tour'], n['lv'], 'S.tour · team() · score()', extra='exitX=1;exitY=0.5;entryX=0;entryY=0.25;')
p.edge(n['ova'], n['lv'], 'OV_BUNDLES', extra='exitX=1;exitY=0.5;entryX=0;entryY=0.75;')
p.edge(n['lv'], n['fr'], "{type:'data'} + {type:'assets'}", 'g', extra='exitX=1;exitY=0.25;entryX=0;entryY=0.5;')
p.edge(n['lv'], n['co'], "coSend: cfg · take · data · assets", 'r', extra='exitX=1;exitY=0.75;entryX=0;entryY=0.5;')
p.edge(n['fr'], n['mg'], '')
p.edge(n['co'], n['cl'], 'ส่งต่อทุก layer (ตอนนี้ + TAKE ทีหลัง)', 'g')
p.edge(n['cl'], n['obs'], 'capture', 'g')
p.edge(n['det'], n['srv'], 'snapshot.json', 'g', extra='exitX=1;exitY=0.5;entryX=0;entryY=0.25;')
p.edge(n['os'], n['srv'], 'project.json', 'g', extra='exitX=1;exitY=0.5;entryX=0;entryY=0.75;')
p.edge(n['srv'], n['fr'], 'layout + poll api/snapshot ทุก 1 วิ', 'g', extra='exitX=1;exitY=0.25;entryX=0.5;entryY=1;', pts=[(785, 467)])
p.edge(n['srv'], n['cl'], 'layout + snapshot', 'g', extra='exitX=1;exitY=0.75;entryX=0.5;entryY=1;', pts=[(1125, 502)])
p.node('note', 20, 620, 1500, 200, '', raw=(
    '<b>คีย์ที่ Match Controller ส่ง</b> (ovData): tournament.name · match.title (Game 3 · BO3) · team.blue/red.name · .tag · .logo (URL) · .score (คะแนนซีรีส์) · '
    'player.blue1–red5.name (IGN 5 คนแรกตาม roster) · .photo (URL)<br>'
    '<b>คีย์จาก ROV Detect</b> (snapshot): hero · kda · gold · items · bans · draft · team kills/gold · match.time …<br>'
    '<b>คลังรูป</b> (ovAssets): bundle "Default heroes" = profile Default · bundle ฮีโร่อื่นใช้ชื่อ bundle · "Items" = items · Image layer ที่ผูกกับ URL (team.logo, player.photo) แสดงรูปนั้นตรงๆ<br>'
    '<b>ไม่มี mock บนจอ</b>: mockSnap() ใช้แค่แท็บ Live data · frame อ่าน api/snapshot จริงเท่านั้น<br>'
    '<b>ยังไม่ทำ</b>: ตัวสำรองลงเล่น (ใช้ลำดับ roster) · วิดีโอใน Overlays Asset · การส่งชื่อทีม/ผู้เล่นให้ Detection Studio (placeholder)'))

# ---------- Page 10: Output -> OBS URL (output.html?remote=1, commit ba3869f) ----------
p = Page('10 Output → OBS URL', 'ob')
pages.append(p)
p.node('title', 20, 10, 1400, 40, '', raw='กด Output → สร้าง URL → ขึ้นจอใน OBS (output.html?remote=1)')
w, h = 240, 70
n = {
    'go': p.node('start', 20, 90, w, h, 'กด Output ▶ / Space', 'Match Controller · scene ใน Preview'),
    'air': p.node('live', 300, 90, w, h, 'goAir(L, p)', 'L.program = p · ทำ take {page, src, kind, ms}'),
    'src': p.node('page', 300, 230, w, 80, 'สร้าง URL ของ scene', 'coSrc(p) → frameSrc(p)'),
    'cs': p.node('hub', 580, 90, w, h, 'coSend(m)', 'ส่ง message เดียวกัน 2 ทาง'),
    'win': p.node('win', 860, 90, w, h, 'หน้าต่าง Clean output', 'coWinSend · postMessage (ถ้าเปิดอยู่)'),
    'dec': p.node('dec', 600, 220, 200, 110, 'ONAIR_ON?', 'เปิดผ่าน server.js'),
    'web': p.node('err', 580, 400, w, h, 'github.io: ไม่ส่ง', 'sw.js ตอบ 404 · เมนูไม่มี OBS URL'),
    'post': p.node('page', 860, 240, w, h, 'POST /api/onair', 'onairPost · คิวทีละอันตามลำดับ'),
    'srv': p.node('page', 1140, 240, w, h, 'server.js · ONAIR', 'เก็บ cfg · assets · data · take · clear → take = null'),
    'sse': p.node('page', 1140, 400, w, h, 'GET /api/onair/stream', 'SSE: สถานะล่าสุดก่อน (take แบบ cut) แล้วทุก message ใหม่'),
    'out': p.node('win', 1420, 400, w, h, 'output.html?remote=1', 'OBS Browser Source · EventSource → take()'),
    'ply': p.node('win', 1420, 560, w, h, 'player.html (layer ใหม่)', 'โหลด URL จาก src · transition'),
    'obs': p.node('ext', 1420, 720, w, h, 'OBS', 'ภาพขึ้นสตรีม'),
    'chk': p.node('win', 860, 560, w, 80, 'onairCheck() ทุก 5 วิ', 'boot เปลี่ยน = server รีสตาร์ต → ส่ง cfg · data · assets · take ใหม่'),
    'sync': p.node('page', 580, 560, w, 80, 'ovSync() ทุก 1 วิ', 'cfg (เมื่อเปลี่ยน) · data · assets → coSend'),
}
p.edge(n['go'], n['air'])
p.edge(n['air'], n['src'], 'src', extra='exitX=0.5;exitY=1;entryX=0.5;entryY=0;')
p.edge(n['air'], n['cs'], "{type:'take'}")
p.edge(n['cs'], n['win'], 'postMessage', 'g')
p.edge(n['cs'], n['dec'], '', extra='exitX=0.5;exitY=1;entryX=0.5;entryY=0;')
p.edge(n['dec'], n['post'], 'ใช่', extra='exitX=1;exitY=0.5;entryX=0;entryY=0.5;')
p.edge(n['dec'], n['web'], 'ไม่ (เว็บ)', 'r', extra='exitX=0.5;exitY=1;entryX=0.5;entryY=0;')
p.edge(n['post'], n['srv'])
p.edge(n['srv'], n['sse'], 'ส่งต่อทุก follower', 'g', extra='exitX=0.5;exitY=1;entryX=0.5;entryY=0;')
p.edge(n['sse'], n['out'], 'server-sent events', 'g')
p.edge(n['out'], n['ply'], 'สร้าง layer จาก src', extra='exitX=0.5;exitY=1;entryX=0.5;entryY=0;')
p.edge(n['ply'], n['obs'], 'capture', 'g', extra='exitX=0.5;exitY=1;entryX=0.5;entryY=0;')
p.edge(n['sync'], n['cs'], 'cfg · data · assets', 'g', extra='exitX=0.5;exitY=0;entryX=0.25;entryY=1;', pts=[(700, 520), (640, 520)])
p.edge(n['chk'], n['post'], 'ส่งใหม่', 'r', extra='exitX=0.5;exitY=0;entryX=0.5;entryY=1;')
p.node('note', 20, 380, 540, 330, '', raw=(
    '<b>URL ที่ระบบสร้าง</b><br><br>'
    '<b>1. URL ของ scene</b> (src ใน take) · coSrc(p) → frameSrc(p)<br>'
    'player.html?tour=&lt;ovFrom หรือ tour id&gt;&amp;page=&lt;scene&gt;&amp;data=api/snapshot&amp;poll=1000<br>'
    'โปรเจกต์ตัวอย่างในหน่วยความจำ: player.html?layout=none&amp;page=&lt;scene&gt; (layout มากับ cfg)<br><br>'
    '<b>2. OBS URL</b> · OBS_URL() = new URL(\'output.html?remote=1\', location.href)<br>'
    '→ http://127.0.0.1:5600/output.html?remote=1<br>'
    'แสดงใน Clean output ▾ › OBS URL + Copy (เฉพาะตอนเปิดผ่าน server.js)<br>'
    'ใส่ใน OBS เป็น Browser Source ครั้งเดียว · ขนาดเท่า Clean output · พื้นโปร่งใสเสมอ<br><br>'
    '<b>3. ทางรับของ OBS</b> · api/onair/stream (relative กับ output.html)<br><br>'
    '<b>Esc</b> = clearAir → coSend({type:\'clear\'}) → server ตั้ง take = null → OBS เฟดออก<br>'
    '<b>เปิด OBS ทีหลัง</b> → stream ส่ง cfg · assets · data · take ปัจจุบัน (cut) ให้ก่อน'))

with open(OUT, 'w', encoding='utf-8') as f:
    f.write('<mxfile host="app.diagrams.net" agent="Claude" version="24.0.0">' + ''.join(pg.xml() for pg in pages) + '</mxfile>')
print(OUT, len(pages), 'pages')
