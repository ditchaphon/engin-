// Overlay Studio: the page code from before the move to React (it was the <script> of studio.html). Not type-checked yet.
{
const OR=window.OverlayRenderer;
const {keyOf,evalB,fillMax,resolve,FPS,rt,AP,APD,EZ,EZN,kval,kfs,hasAnim,anyAnim,aval,pdur,animCSS,applyAnim,media,elHTML,pageHTML,flatten,findAsset,hasAssets}=OR;
OR.injectCSS();
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sv=(d,s=14)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC={eye:sv('<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>'),eyeOff:sv('<path d="M3 3l18 18"/><path d="M10.6 6.1A10 10 0 0 1 12 6c7 0 10 6 10 6a17 17 0 0 1-3.2 4.1M6.6 6.6C3.9 8.4 2 12 2 12s3 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/>'),
 lock:sv('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),unlock:sv('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>'),
 pin:sv('<path d="M12 17v5"/><path d="M9 3h6l-1 7 3 3H7l3-3z"/>'),link:sv('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',12)};
// ---------- mock live data (sample from the All STAR profile) ----------
const roster={blue:['JoaoPetro','LudDiaoNoEgo','LukTaeMai','SelenaGomid','Aekcaliburr'],red:['GongYuBinnn','Scoobydibidop','Tana','DreamSlick','29August']};
const heroes={blue:['Ryoma','Nakroth','Tulen','Laville','Arum'],red:['Florentino','Keera','Liliana','Capheny','Krizzix']};
const bansH=['Aya','Zuka','Murad','Elsu','Bijan','Ignis','Veres','Yena'];
const kda={blue:['3/1/5','5/2/3','4/1/6','2/3/7','0/2/11'],red:['2/4/3','4/3/2','1/3/5','2/2/4','0/2/6']};
const gold={blue:['9.8K','10.4K','9.6K','11.2K','7.2K'],red:['9.1K','10.2K','8.7K','11.0K','7.1K']};
let D={'tournament.name':'ROV ALL STAR 2026','match.title':'Grand Final · Game 2','match.time':'12:48','draft.seconds_remaining':'19','draft.action':'pick','draft.enabled':'true','team.blue.name':'SSNOxBBFC','team.red.name':'IBitzzCMU','team.blue.score':'1','team.red.score':'0','team.blue.kills':'14','team.red.kills':'9'};
bansH.forEach((h,i)=>D[`banned_heroes[${i}]`]=h);
for(const t of ['blue','red'])for(let i=0;i<5;i++){const p=`player.${t}${i+1}.`;const [k,d,a]=kda[t][i].split('/');Object.assign(D,{[p+'name']:roster[t][i],[p+'hero']:heroes[t][i],[p+'hero_display']:heroes[t][i],[p+'kda']:kda[t][i],[p+'gold']:gold[t][i],[p+'kills']:k,[p+'deaths']:d,[p+'assists']:a,[p+'alive']:'true',[p+'is_active']:t==='red'&&i===3?'true':'false',[p+'is_next']:t==='red'&&i===4?'true':'false'});}
const TARGETS=['Text','Visible','Fill','Asset','Opacity'];
const RULES=['Value','Empty','IsTrue','IsFalse','Equals','NotEquals','Contains'];
// Show when: only the choices that make sense for the kind of data
const BOOLF=['player.alive','player.is_active','player.is_next','draft.enabled','draft.timer_estimated'];
const NUMF=['player.kda.kills','player.kda.deaths','player.kda.assists','player.kills','player.deaths','player.assists','player.gold','player.respawn_timer','player.rating','player.damage_dealt','player.damage_taken','player.teamfight_participation','team.score','team.kills','team.gold','draft.seconds_remaining','match.duration_seconds'];
const fkind=f=>BOOLF.includes(f)?'bool':NUMF.includes(f)?'num':f==='custom.'?'any':'text';
const RULES_BY={bool:['IsTrue','IsFalse'],num:['Value','Empty','Equals'],text:['Value','Empty','Equals'],any:['Value','Empty','IsTrue','IsFalse','Equals']};
// values ROV Detect sends for fields with a fixed set: Value becomes a menu
const ENUMV={'phase':[['banpick','Ban / Pick'],['gameplay','Gameplay'],['summary','Summary']],
 'scene':[['Ban / Pick','Ban / Pick'],['Gameplay (Battle Stats)','Gameplay'],['Summary','Summary']],
 'draft.action':[['ban','Ban'],['pick','Pick'],['countdown','Countdown']],
 'player.pick_state':[['hovering','Choosing (hovering)'],['locked','Locked in']]};
const OTHERV='__other__';
function cmpField(b,i){const L=ENUMV[b.field],id=`b${i}-cmp`;if(!L)return `<label class="f">Value<input class="in" data-b="${i}" data-bk="cmp" id="${id}" value="${esc(b.cmp)}" placeholder="Type a value" spellcheck="false"></label>`;
 const known=L.some(([v])=>v===b.cmp);
 return `<label class="f">Value<select class="in" data-b="${i}" data-bk="cmp" id="${id}">${L.map(([v,l])=>opt(v,b.cmp,l)).join('')}${opt(OTHERV,known?'':OTHERV,'Other…')}</select></label>${known?'':`<label class="f">Other value<input class="in" data-b="${i}" data-bk="cmp" id="${id}-o" value="${esc(b.cmp)}" placeholder="Type a value" spellcheck="false"></label>`}`;}
const rulesFor=f=>RULES_BY[fkind(f)];
const MOCK={...D};OR.setData(D);
// sample match states for previewing without the game (Detect keys)
const SAMPLES=(()=>{const game={...MOCK,phase:'gameplay',scene:'Gameplay (Battle Stats)','draft.enabled':'false','player.blue1.is_active':'false','player.red4.is_active':'false','player.red5.is_next':'false','player.red2.alive':'false','player.red2.respawn_timer':'12','player.blue3.alive':'false','player.blue3.respawn_timer':'5'};
 const draft={...MOCK,phase:'banpick',scene:'Ban / Pick','draft.enabled':'true','draft.action':'pick','draft.seconds_remaining':'23','match.time':'00:00','team.blue.kills':'0','team.red.kills':'0'};
 for(const t of ['blue','red'])for(let i=1;i<=5;i++){const p=`player.${t}${i}.`;Object.assign(draft,{[p+'kda']:'0/0/0',[p+'kills']:'0',[p+'deaths']:'0',[p+'assists']:'0',[p+'gold']:''});if(t==='red'&&i>3){delete draft[p+'hero'];delete draft[p+'hero_display'];}}
 for(let i=4;i<8;i++)delete draft[`banned_heroes[${i}]`];
 const result={...MOCK,phase:'summary',scene:'Summary','draft.enabled':'false','match.time':'21:37','team.blue.score':'2','team.red.score':'0','team.blue.kills':'27','team.red.kills':'15'};
 return {game,draft,result};})();

// every field the original app offers, plus the ones ROV Detect sends today
const FIELDS={Player:['player.name','player.hero','player.hero_display','player.kda','player.kda.kills','player.kda.deaths','player.kda.assists','player.kills','player.deaths','player.assists','player.gold','player.alive','player.respawn_timer','player.is_active','player.is_next','player.pick_state','player.rating','player.damage_dealt','player.damage_taken','player.teamfight_participation',...[0,1,2,3,4,5].map(i=>`player.items[${i}]`)],
 Team:['team.name','team.score','team.kills','team.gold'],
 Draft:['draft.seconds_remaining','draft.action','draft.enabled','draft.timer_estimated','draft.active_players','draft.next_players'],
 Bans:[0,1,2,3,4,5,6,7].map(i=>`banned_heroes[${i}]`),
 Match:['match.time','match.duration_seconds','scene','phase','match_id','tournament.name','match.title'],
 Custom:['custom.']};
const PLAYERS=[...[1,2,3,4,5].map(i=>['blue'+i,'Blue '+i]),...[1,2,3,4,5].map(i=>['red'+i,'Red '+i])];
const FONTS=['(Default)','Segoe UI','Noto Sans Thai','Tahoma','Leelawadee UI','Arial'];
// ---------- layout model (stored top-left in canvas px; shown like the app: X/Y of the centre relative to the parent centre, Y up) ----------
let uid=0;
const NB=(target,field,o={})=>({target,field,player:'blue1',team:'blue',custom:'',rule:'Value',cmp:'',fmt:'{0}',miss:'—',fbMax:'30',banMax:'30',pickMax:'30',profile:'Default',...o});
function bindFrom(kind,key){const target=kind==='text'?'Text':kind==='progress'?'Fill':'Asset';let m;
 if((m=key.match(/^player\.(blue\d|red\d)\.(.+)$/)))return NB(target,'player.'+m[2],{player:m[1]});
 if((m=key.match(/^team\.(blue|red)\.(.+)$/)))return NB(target,'team.'+m[2],{team:m[1]});
 if(key.startsWith('draft.')||Object.values(FIELDS).flat().includes(key))return NB(target,key);
 return NB(target,'custom.',{custom:key});}
const E=o=>{const e={id:'e'+(++uid),parent:null,rot:0,sx:1,sy:1,op:1,vis:true,lock:false,binds:[],pulse:false,pc:.63,color:'#FFFFFF',ca:1,size:28,align:'center',text:'',font:'(Default)',fontCustom:'',fontFile:'',fontUrl:'',media:'solid',asset:'',src:'',keep:true,replace:true,loop:true,yaw:180,pitch:0,mzoom:1,anim:'',ufill:1,rad:0,sw:0,scol:'#FFFFFF',sca:1,sh:false,shc:'#000000',sha:.5,shb:12,shy:4,fw:700,ls:0,up:false,fit:'',kf:null,...o};
 if(o.fill){e.color=o.fill;delete e.fill;}if(o.fa!==undefined){e.ca=o.fa;delete e.fa;}
 if(o.tint){e.color={b:'#2F7BFF',r:'#FF3B4E',n:'#8A94A6'}[o.tint];delete e.tint;}
 if(e.kind==='image'&&!o.media)e.media='image';if(e.kind==='video'&&!o.media)e.media='video';
 if(o.bind){e.binds=[bindFrom(e.kind,o.bind)];delete e.bind;}
 return e;};
const kids=(els,g,list)=>list.forEach(c=>{c.parent=g.id;els.push(c);});
// layouts follow the real Overlay Studio pages (2048x1152 canvas scaled to 1920x1080)
const P=(o,par)=>{const e=E(o);if(par)e.parent=par.id;return e;};
function boxed(a,par,name,x,y,w,h,fill='#111827',fa=1){a.push(P({name:name+' border',kind:'panel',x,y,w,h,fill:'#3A4458',fa},par));const b=P({name,kind:'panel',x:x+2,y:y+2,w:w-4,h:h-4,fill,fa},par);a.push(b);return b;}
function banTray(a,t,x,y,w,h){const T=t==='blue'?'Blue':'Red';const g=E({name:`${T} bans`,kind:'group',x,y,w,h});a.push(g);
 boxed(a,g,'Ban tray',x,y,w,h);const pad=6,iw=(w-pad*5)/4;
 for(let i=0;i<4;i++){const bx=x+pad+i*(iw+pad);boxed(a,g,`${T} ban ${i+1}`,bx,y+pad,iw,h-2*pad);a.push(P({name:`${T} ban ${i+1}`,kind:'image',x:bx+2,y:y+pad+2,w:iw-4,h:h-2*pad-4,tint:t[0],bind:`banned_heroes[${(t==='blue'?0:4)+i}]`},g));}}
function card(a,t,i,x,y,w,h){const T=t==='blue'?'Blue':'Red',c=t==='blue'?'#2F7BFF':'#FF3B4E',pk=`${t}${i+1}`;
 const g=E({name:`${T} ${i+1} player card`,kind:'group',x,y,w,h});a.push(g);
 boxed(a,g,'Card',x,y,w,h);const nh=Math.round(Math.min(44,h*.3));
 a.push(P({name:'Hero portrait',kind:'image',x:x+6,y:y+6,w:w-12,h:h-nh-14,tint:t[0],bind:`player.${pk}.hero`},g));
 a.push(P({name:'Player name',kind:'text',x:x+6,y:y+h-nh-6,w:w-12,h:nh,text:'Player',size:Math.round(Math.min(nh*.72,w*.12)),bind:`player.${pk}.name`},g));
 a.push(P({name:'Team strip',kind:'panel',x,y,w,h:4,fill:c},g));
 const ab=P({name:'Active bar',kind:'panel',x,y:y+h-6,w,h:6,fill:'#F5A623'},g);ab.binds=[NB('Visible','player.is_active',{player:pk,rule:'IsTrue'})];a.push(ab);
 const tb=P({name:'Turn timer',kind:'progress',x:x+6,y:y+h-nh-12,w:w-12,h:5,fill:'#F5A623'},g);tb.binds=[NB('Fill','draft.seconds_remaining'),NB('Visible','player.is_active',{player:pk,rule:'IsTrue'})];a.push(tb);
 const nx=P({name:'Next pick marker',kind:'text',x:x+w-64,y:y+8,w:56,h:20,text:'NEXT',size:15,color:'#0B0F18',rad:3},g);nx.media='solid';
 const nxb=P({name:'Next pick tag',kind:'panel',x:x+w-64,y:y+8,w:56,h:20,fill:'#F5C451',rad:3},g);nxb.binds=[NB('Visible','player.is_next',{player:pk,rule:'IsTrue'})];nx.binds=[NB('Visible','player.is_next',{player:pk,rule:'IsTrue'})];a.push(nxb,nx);
 const dd=P({name:'Dead overlay',kind:'panel',x,y,w,h,fill:'#05070C',fa:.72},g);dd.binds=[NB('Visible','player.alive',{player:pk,rule:'IsFalse'})];a.push(dd);
 const rs=P({name:'Respawn timer',kind:'text',x,y:y+(h-nh)/2-Math.round(Math.min(56,w*.3))/2,w,h:Math.round(Math.min(56,w*.3)),text:'0',size:Math.round(Math.min(48,w*.26)),color:'#FFFFFF'},g);rs.binds=[NB('Text','player.respawn_timer',{player:pk}),NB('Visible','player.alive',{player:pk,rule:'IsFalse'})];a.push(rs);
 const hl=P({name:'Active player highlight',kind:'panel',x,y,w,h,fill:c,fa:.3,pulse:true},g);hl.binds=[NB('Visible','player.is_active',{player:pk,rule:'IsTrue'})];a.push(hl);}
function scoreboard(a,y){const x=651,w=618,h=97;const g=E({name:'Scoreboard',kind:'group',x,y,w,h});a.push(g);
 boxed(a,g,'Scoreboard background',x,y,w,h,'#070B14',.94);const iy=y+5,ih=h-10;
 [['Blue score',656,79,'0','team.blue.score',52,'#2F7BFF'],['Blue team',744,146,'TEAM','team.blue.name',22,'#FFFFFF'],['Timer',899,121,'0','draft.seconds_remaining',56,'#FFFFFF'],['Red team',1029,146,'TEAM','team.red.name',22,'#FFFFFF'],['Red score',1184,79,'0','team.red.score',52,'#FF3B4E']]
 .forEach(([n,cx,cw,tx,b,sz,col])=>{boxed(a,g,n+' box',cx,iy,cw,ih);a.push(P({name:n+'',kind:'text',x:cx+4,y:iy+(ih-sz)/2-2,w:cw-8,h:sz,text:tx,size:sz,color:col,bind:b},g));});
 const tp=P({name:'Timer progress',kind:'progress',x:905,y:iy+ih-10,w:109,h:6,fill:'#F5A623'},g);tp.binds=[NB('Fill','draft.seconds_remaining')];a.push(tp);}
// 01 - League lower third: full-width strip, bans on top corners, 5+5 cards, score box in the middle
function pLower(){const a=[];
 boxed(a,null,'Lower strip background',4,754,1912,325,'#070B14',.94);
 a.push(E({name:'Tournament name',kind:'text',x:660,y:768,w:600,h:60,text:'LEAGUE',size:50,color:'#F5C451',bind:'tournament.name'}));
 banTray(a,'blue',7,757,321,80);banTray(a,'red',1592,757,321,80);
 for(let i=0;i<5;i++){card(a,'blue',i,15+i*158,839,151,228);card(a,'red',i,1124+i*158,839,151,228);}
 const sc=E({name:'Score box',kind:'group',x:805,y:839,w:310,h:228});a.push(sc);
 boxed(a,sc,'Score panel',805,839,310,228);
 boxed(a,sc,'Draft timer box',911,856,97,66);
 a.push(P({name:'Draft timer',kind:'text',x:913,y:860,w:93,h:50,text:'19',size:46,bind:'draft.seconds_remaining'},sc));
 const tp=P({name:'Timer progress',kind:'progress',x:917,y:912,w:85,h:6,fill:'#F5A623'},sc);tp.binds=[NB('Fill','draft.seconds_remaining')];a.push(tp);
 boxed(a,sc,'Blue logo',820,942,68,68);a.push(P({name:'Blue logo',kind:'image',x:822,y:944,w:64,h:64,tint:'b'},sc));
 boxed(a,sc,'Blue score box',894,950,40,54);a.push(P({name:'Blue score',kind:'text',x:894,y:954,w:40,h:44,text:'0',size:40,color:'#2F7BFF',bind:'team.blue.score'},sc));
 a.push(P({name:'VS',kind:'text',x:935,y:960,w:50,h:34,text:'VS',size:28,color:'#8A94A6'},sc));
 boxed(a,sc,'Red score box',986,950,40,54);a.push(P({name:'Red score',kind:'text',x:986,y:954,w:40,h:44,text:'0',size:40,color:'#FF3B4E',bind:'team.red.score'},sc));
 boxed(a,sc,'Red logo',1032,942,68,68);a.push(P({name:'Red logo',kind:'image',x:1034,y:944,w:64,h:64,tint:'r'},sc));
 a.push(P({name:'Blue team',kind:'text',x:815,y:1030,w:140,h:28,text:'TEAM',size:22,align:'left',bind:'team.blue.name'},sc));
 a.push(P({name:'Red team',kind:'text',x:965,y:1030,w:140,h:28,text:'TEAM',size:22,align:'right',bind:'team.red.name'},sc));
 return a;}
// 02 - Bottom player cards: top scoreboard, bans above the cards, tall cards along the bottom
function pBottom(){const a=[];scoreboard(a,47);
 banTray(a,'blue',44,704,252,70);banTray(a,'red',1638,704,252,70);
 for(let i=0;i<5;i++){card(a,'blue',i,44+i*171,785,143,261);card(a,'red',i,1066+i*171,785,143,261);}
 return a;}
// 03 - Side player cards: top scoreboard, bans in the top corners, wide cards stacked left and right
function pSide(){const a=[];scoreboard(a,47);
 banTray(a,'blue',44,94,252,70);banTray(a,'red',1638,94,252,70);
 for(let i=0;i<5;i++){card(a,'blue',i,44,193+i*173,258,143);card(a,'red',i,1632,193+i*173,258,143);}
 return a;}
// ---------- scenes that match the Tournament Manager list: Draft pick / In-game / Summary / Player stat / Player Key ----------
const BLUE='#2F7BFF',RED='#FF3B4E',GOLD='#F5C451',MUTE='#8A94A6';
const TX=(a,g,name,x,y,w,h,text,size,o={})=>{const e=P({name,kind:'text',x,y,w,h,text,size,...o},g);a.push(e);return e;};
// In-game: top bar with team names, team kills and match time, team gold underneath
function pIngame(){const a=[];const g=E({name:'Top bar',kind:'group',x:560,y:16,w:800,h:126});a.push(g);
 boxed(a,g,'Top bar background',560,16,800,84,'#070B14',.94);
 a.push(P({name:'Blue strip',kind:'panel',x:560,y:16,w:6,h:84,fill:BLUE},g));a.push(P({name:'Red strip',kind:'panel',x:1354,y:16,w:6,h:84,fill:RED},g));
 TX(a,g,'Blue team',580,38,200,40,'TEAM',30,{align:'left',bind:'team.blue.name'});
 boxed(a,g,'Blue kills box',790,24,90,68);TX(a,g,'Blue kills',792,32,86,52,'0',48,{color:BLUE,bind:'team.blue.kills'});
 TX(a,g,'Match time',890,36,140,46,'00:00',40,{bind:'match.time'});
 boxed(a,g,'Red kills box',1040,24,90,68);TX(a,g,'Red kills',1042,32,86,52,'0',48,{color:RED,bind:'team.red.kills'});
 TX(a,g,'Red team',1140,38,200,40,'TEAM',30,{align:'right',bind:'team.red.name'});
 boxed(a,g,'Gold bar background',660,104,600,38,'#070B14',.9);
 TX(a,g,'Blue gold',676,110,220,26,'0',22,{align:'left',color:GOLD,bind:'team.blue.gold'});
 TX(a,g,'Gold label',900,112,120,22,'GOLD',16,{color:MUTE});
 TX(a,g,'Red gold',1024,110,220,26,'0',22,{align:'right',color:GOLD,bind:'team.red.gold'});
 return a;}
// Summary: end-of-game board, both teams with hero, player, K/D/A and gold
function pSummary(){const a=[];const g=E({name:'Summary board',kind:'group',x:160,y:110,w:1600,h:860});a.push(g);
 boxed(a,g,'Board background',160,110,1600,860,'#070B14',.94);
 TX(a,g,'Title',560,130,800,44,'MATCH SUMMARY',36,{color:GOLD,bind:'tournament.name'});
 TX(a,g,'Blue team',190,190,500,56,'TEAM',44,{align:'left',color:BLUE,bind:'team.blue.name'});
 TX(a,g,'Blue score',830,186,90,64,'0',56,{color:BLUE,bind:'team.blue.score'});
 TX(a,g,'Score dash',920,190,80,56,'-',44,{color:MUTE});
 TX(a,g,'Red score',1000,186,90,64,'0',56,{color:RED,bind:'team.red.score'});
 TX(a,g,'Red team',1230,190,500,56,'TEAM',44,{align:'right',color:RED,bind:'team.red.name'});
 TX(a,g,'Match time',860,252,200,30,'00:00',24,{color:MUTE,bind:'match.time'});
 for(const [t,x0] of [['blue',180],['red',980]]){const TT=t==='blue'?'Blue':'Red';
  TX(a,g,TT+' player heading',x0+120,294,260,22,'PLAYER',16,{align:'left',color:MUTE});TX(a,g,TT+' K/D/A heading',x0+390,294,180,22,'K / D / A',16,{color:MUTE});TX(a,g,TT+' gold heading',x0+580,294,160,22,'GOLD',16,{color:MUTE});
  for(let i=0;i<5;i++){const pk=`${t}${i+1}`,y=324+i*124;const r=E({name:`${TT} ${i+1} row`,kind:'group',x:x0,y,w:760,h:112});r.parent=g.id;a.push(r);
   boxed(a,r,'Row',x0,y,760,112);a.push(P({name:'Team strip',kind:'panel',x:x0,y,w:4,h:112,fill:t==='blue'?BLUE:RED},r));
   a.push(P({name:'Hero portrait',kind:'image',x:x0+8,y:y+6,w:100,h:100,tint:t[0],bind:`player.${pk}.hero`},r));
   TX(a,r,'Player name',x0+120,y+24,260,40,'Player',30,{align:'left',bind:`player.${pk}.name`});
   TX(a,r,'Hero name',x0+120,y+66,260,26,'Hero',20,{align:'left',color:MUTE,bind:`player.${pk}.hero`});
   TX(a,r,'K/D/A',x0+390,y+36,180,40,'0/0/0',30,{bind:`player.${pk}.kda`});
   TX(a,r,'Gold',x0+580,y+38,160,36,'0',28,{color:GOLD,bind:`player.${pk}.gold`});}}
 return a;}
// Player stat: one player's card with hero, K/D/A, gold, damage, teamfight and items
function pStat(){const a=[],pk='blue1';const g=E({name:'Player stat card',kind:'group',x:40,y:640,w:760,h:400});a.push(g);
 boxed(a,g,'Card background',40,640,760,400,'#070B14',.94);a.push(P({name:'Team strip',kind:'panel',x:40,y:640,w:760,h:4,fill:BLUE},g));
 a.push(P({name:'Hero portrait',kind:'image',x:48,y:652,w:260,h:380,tint:'b',bind:`player.${pk}.hero`},g));
 TX(a,g,'Player name',324,656,460,52,'Player',44,{align:'left',bind:`player.${pk}.name`});
 TX(a,g,'Hero name',324,710,460,30,'Hero',24,{align:'left',color:MUTE,bind:`player.${pk}.hero`});
 [['K / D / A','kda','0/0/0'],['Gold','gold','0'],['Damage','damage_dealt','0'],['Teamfight','teamfight_participation','0']].forEach(([l,k,tx],j)=>{const x=324+(j%2)*234,y=754+Math.floor(j/2)*92;
  boxed(a,g,l+' box',x,y,224,84);TX(a,g,l+' label',x+12,y+8,200,20,l.toUpperCase(),16,{align:'left',color:MUTE});TX(a,g,l,x+12,y+32,200,42,tx,34,{align:'left',color:k==='gold'?GOLD:'#FFFFFF',bind:`player.${pk}.${k}`});});
 for(let i=0;i<6;i++){boxed(a,g,`Item ${i+1} box`,324+i*78,946,70,70);a.push(P({name:`Item ${i+1}`,kind:'image',x:326+i*78,y:948,w:66,h:66,tint:'n',bind:`player.${pk}.items[${i}]`},g));}
 return a;}
// Player Key: head-to-head of the key player from each team
function pKey(){const a=[],b='blue1',r='red1';const g=E({name:'Key players',kind:'group',x:360,y:548,w:1200,h:492});a.push(g);
 boxed(a,g,'Title box',760,548,400,48,'#070B14',.94);TX(a,g,'Title',764,554,392,36,'KEY PLAYERS',30,{color:GOLD});
 boxed(a,g,'Panel background',360,600,1200,440,'#070B14',.94);
 a.push(P({name:'Blue hero portrait',kind:'image',x:368,y:608,w:280,h:424,tint:'b',bind:`player.${b}.hero`},g));
 a.push(P({name:'Red hero portrait',kind:'image',x:1272,y:608,w:280,h:424,tint:'r',bind:`player.${r}.hero`},g));
 a.push(P({name:'Blue strip',kind:'panel',x:648,y:600,w:4,h:440,fill:BLUE},g));a.push(P({name:'Red strip',kind:'panel',x:1268,y:600,w:4,h:440,fill:RED},g));
 TX(a,g,'Blue player name',668,620,290,44,'Player',36,{align:'left',color:BLUE,bind:`player.${b}.name`});
 TX(a,g,'Red player name',962,620,290,44,'Player',36,{align:'right',color:RED,bind:`player.${r}.name`});
 [['K / D / A','kda','0/0/0'],['Gold','gold','0'],['Damage','damage_dealt','0'],['Teamfight','teamfight_participation','0']].forEach(([l,k,tx],j)=>{const y=690+j*84;
  boxed(a,g,l+' row',664,y,592,72);
  TX(a,g,'Blue '+l,676,y+16,200,40,tx,32,{align:'left',bind:`player.${b}.${k}`});
  TX(a,g,l+' label',860,y+24,200,24,l.toUpperCase(),18,{color:MUTE});
  TX(a,g,'Red '+l,1044,y+16,200,40,tx,32,{align:'right',bind:`player.${r}.${k}`});});
 return a;}
// ---------- templates (add more here: {id, name, cat, build}) ----------
const TEMPLATES=[
 {id:'lower',name:'League lower third',cat:'Draft pick',build:pLower},
 {id:'bottom',name:'Bottom player cards',cat:'Draft pick',build:pBottom},
 {id:'side',name:'Side player cards',cat:'Draft pick',build:pSide},
 {id:'ingame',name:'In-game top bar',cat:'In-game',build:pIngame},
 {id:'summary',name:'Summary board',cat:'Summary',build:pSummary},
 {id:'stat',name:'Player stat card',cat:'Player stat',build:pStat},
 {id:'key',name:'Key players',cat:'Player Key',build:pKey}];
const S={pages:[{id:'p1',name:'Scene 1',els:[],dur:2}],
 cur:'p1',program:'p1',cw:1920,ch:1080,clean:false,sel:null,extra:[],pin:false,open:{},secOff:{},colorOpen:true,readable:true,hist:[],fut:[],dirty:false,saved:null};
S.saved=JSON.stringify(S.pages);
const page=()=>S.pages.find(p=>p.id===S.cur);
const byId=id=>page().els.find(e=>e.id===id);
const chain=e=>{const c=[];let p=e;while(p){c.unshift(p);p=p.parent?byId(p.parent):null;}return c;};
const desc=(els,id)=>{const out=[];const walk=pid=>els.forEach(e=>{if(e.parent===pid){out.push(e);walk(e.id);}});walk(id);return out;};
const sels=()=>[...new Set([S.sel,...S.extra])].filter(id=>id&&byId(id));
const typ={group:'GRP',panel:'PNL',text:'TXT',image:'IMG',video:'VID',model:'M3D',progress:'BAR'};
const tname={group:'Group',panel:'Panel',text:'Text',image:'Image',video:'Video',model:'Model',progress:'ProgressBar'};
// local coordinates like the app: centre relative to parent centre (root = canvas centre), Y up
const pbox=e=>{const p=e.parent&&byId(e.parent);return p?p:{x:0,y:0,w:S.cw,h:S.ch};};
const local=e=>{const p=pbox(e);return {x:e.x+e.w/2-(p.x+p.w/2),y:-(e.y+e.h/2-(p.y+p.h/2))};};
function moveBy(list,dx,dy){const set=new Set();list.forEach(e=>{set.add(e);desc(page().els,e.id).forEach(d=>set.add(d));});set.forEach(g=>{g.x+=dx;g.y+=dy;});}
function setLocal(e,lx,ly){const L=local(e);moveBy([e],lx-L.x,-(ly-L.y));}
// order helpers: array order = draw order (last is on top)
function chMap(p){const m={_:[]};p.els.forEach(e=>{const k=e.parent||'_';(m[k]=m[k]||[]).push(e);});return m;}
function rebuild(p,m){const out=[];const walk=k=>(m[k]||[]).forEach(e=>{out.push(e);walk(e.id);});walk('_');p.els=out;}
function reparent(e,np){const p=page();if(np&&(np===e.id||desc(p.els,e.id).some(d=>d.id===np)))return false;const L=local(e);
 const m=chMap(p),ok=e.parent||'_',nk=np||'_';m[ok]=m[ok].filter(x=>x!==e);(m[nk]=m[nk]||[]).push(e);e.parent=np||null;rebuild(p,m);setLocal(e,L.x,L.y);return true;}
function zMove(e,mode){const p=page(),m=chMap(p),a=m[e.parent||'_'];const i=a.indexOf(e);a.splice(i,1);a.splice(mode==='back'?Math.max(0,i-1):Math.min(a.length,i+1),0,e);rebuild(p,m);}
// ---------- history ----------
function snap(){S.hist.push(JSON.stringify({pages:S.pages,cur:S.cur}));if(S.hist.length>80)S.hist.shift();S.fut=[];}
function restore(str){const o=JSON.parse(str);S.pages=o.pages;S.cur=o.cur;if(S.sel&&!byId(S.sel)){S.sel=null;S.pin=false;}S.extra=S.extra.filter(id=>byId(id));}
function undo(){if(!S.hist.length)return;S.fut.push(JSON.stringify({pages:S.pages,cur:S.cur}));restore(S.hist.pop());changed();}
function redo(){if(!S.fut.length)return;S.hist.push(JSON.stringify({pages:S.pages,cur:S.cur}));restore(S.fut.pop());changed();}
function changed(){S.dirty=JSON.stringify(S.pages)!==S.saved;renderAll();}
function mutate(fn,msg){snap();const r=fn();changed();if(msg)toast(msg,undo);return r;}
let tt;function toast(msg,act){const t=$('#toast');t.innerHTML=esc(msg)+(act?'<button id="tAct">Undo</button>':'');t.style.opacity=1;t.style.pointerEvents='auto';if(act)$('#tAct').onclick=()=>{act();t.style.opacity=0;};clearTimeout(tt);tt=setTimeout(()=>{t.style.opacity=0;t.style.pointerEvents='none';},3400);}
// ---------- colour helpers ----------
const rgba=(h,a)=>{const n=parseInt(h.slice(1,7),16);return `rgba(${n>>16},${(n>>8)&255},${n&255},${a})`;};
const h2=n=>Math.round(n).toString(16).padStart(2,'0').toUpperCase();
function hsv(h){const n=parseInt(h.slice(1,7),16),r=(n>>16)/255,g=((n>>8)&255)/255,b=(n&255)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let H=0;if(d){H=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;H*=60;if(H<0)H+=360;}return [H,mx?d/mx:0,mx];}
function fromHsv(H,s,v){const f=k=>{const x=(k+H/60)%6;return v-v*s*Math.max(0,Math.min(x,4-x,1));};return '#'+h2(f(5)*255)+h2(f(3)*255)+h2(f(1)*255);}
// ---------- bindings ----------
function liveText(e,b){const r=evalB(b),R=resolve(e,[b]);
 if(b.target==='Asset'){if(!r.has||!R.akey)return `<span class="lvn">Empty · ${b.empty==='hide'?'hidden':'empty frame'}</span>`;const A=findAsset(R.acat,R.akey,R.aprof),nm=esc(R.label||r.raw);
  return A&&(A.src||A.video)?`<span class="lvimg">${A.src?`<img src="${esc(A.src)}" alt="">`:''}</span><b>${nm}</b>`:hasAssets(R.acat)?`<b class="lvwarn">No image for ${esc(r.raw)}</b>`:`<b>${nm}</b> · image library not loaded`;}
 if(!r.has)return '<span class="lvn">—</span>';if(b.target==='Fill'){const p=Math.round(R.pct*100);return `<span class="lvbar"><i style="width:${p}%"></i></span><b>${esc(r.raw)}</b>`;}const out=b.target==='Visible'?(R.show?'Shown':'Hidden'):b.target==='Opacity'?Math.round(R.op*100)+'%':r.val;return `<b>${esc(out)}</b>`;}
const opt=(v,cur,lab)=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(lab??v)}</option>`;
const r2=v=>Math.round(v*100)/100;
const sec=(id,title,body,meta='',act='')=>`<details class="sec" data-sec="${id}"${S.secOff[id]?'':' open'}><summary>${title}${meta?`<em>${meta}</em>`:''}${act}</summary>${body?`<div class="sb">${body}</div>`:''}</details>`;
/* keySel: see the later definition (the duplicate was removed: modules are strict) */
const TGL={Text:'Text',Visible:'Show / hide',Fill:'Bar fill',Asset:'Image',Opacity:'Opacity'};
const RLL={Value:'Has a value',Empty:'Is empty',IsTrue:'Yes',IsFalse:'No',Equals:'Is…',NotEquals:'Is not…',Contains:'Contains…'};
function bindCard(e,b,i){const isP=b.field.startsWith('player.'),isT=b.field.startsWith('team.'),isC=b.field==='custom.';
 const showRule=b.target!=='Opacity'&&(b.target==='Visible'||b.rule!=='Value');
 const who=isP?' · '+(PLAYERS.find(([v])=>v===b.player)||['',b.player])[1]:isT?' · '+(b.team==='red'?'Red':'Blue'):'';
 const ttl=esc((isC?(b.custom||'JSON key'):fl(b.field))+who+' → '+(TGL[b.target]||b.target));
 return `<div class="bcard"><header><span class="bt" title="${ttl}">${ttl}</span><button class="ib" data-cmd="rmb" data-i="${i}" title="Remove" aria-label="Remove">${ic('trash',14)}</button></header>
 <label class="f">Data${keySel(b,i)}</label>
 ${isC?`<label class="f">JSON key<input class="in" data-b="${i}" data-bk="custom" id="b${i}-custom" value="${esc(b.custom)}" spellcheck="false" placeholder="tournament.name"></label>`:''}
 ${isP?`<label class="f">Player<select class="in" data-b="${i}" data-bk="player" id="b${i}-player">${PLAYERS.map(([v,l])=>opt(v,b.player,l)).join('')}</select></label>`:''}
 ${isT?`<label class="f">Team<select class="in" data-b="${i}" data-bk="team" id="b${i}-team">${opt('blue',b.team,'Blue')}${opt('red',b.team,'Red')}</select></label>`:''}
 <label class="f">Use for<select class="in" data-b="${i}" data-bk="target" id="b${i}-target">${TARGETS.map(t=>opt(t,b.target,TGL[t])).join('')}</select></label>
 ${showRule?`<label class="f">Show when<select class="in" data-b="${i}" data-bk="rule" id="b${i}-rule">${(rulesFor(b.field).includes(b.rule)?rulesFor(b.field):[...rulesFor(b.field),b.rule]).map(r=>opt(r,b.rule,RLL[r])).join('')}</select></label>`:''}
 ${['Equals','NotEquals','Contains'].includes(b.rule)?cmpField(b,i):''}
 ${b.target==='Asset'?`<label class="f">When empty<select class="in" data-b="${i}" data-bk="empty" id="b${i}-empty">${opt('hide',b.empty,'Hide')}${opt('frame',b.empty==='hide'?'':'frame','Keep empty frame')}</select></label>`:''}
 ${b.target==='Text'?`<div class="f2"><label class="f">Show as<input class="in" data-b="${i}" data-bk="fmt" id="b${i}-fmt" value="${esc(b.fmt)}" spellcheck="false" title="{0} = the value"></label><label class="f">When empty<input class="in" data-b="${i}" data-bk="miss" id="b${i}-miss" value="${esc(b.miss)}"></label></div>`:''}
 ${b.target==='Fill'?`<div class="f2"><label class="f"><span class="sc">Full bar (s)</span><input class="in" type="number" data-b="${i}" data-bk="fbMax" value="${esc(b.fbMax)}"></label></div><details class="subd"><summary>Ban / pick</summary><div class="f2"><label class="f"><span class="sc">Ban (s)</span><input class="in" type="number" data-b="${i}" data-bk="banMax" value="${esc(b.banMax)}"></label><label class="f"><span class="sc">Pick (s)</span><input class="in" type="number" data-b="${i}" data-bk="pickMax" value="${esc(b.pickMax)}"></label></div></details>`:''}
 <div class="lv" data-lv="${i}">${liveText(e,b)}</div></div>`;}
// ================= Layouts workspace: Adobe-style editor (tools · layers · properties) =================
const ICN={move:'<path d="M5 3l13 8-6 1.5L9 19z"/>',rect:'<rect x="4" y="6" width="16" height="12" rx="1"/>',ellipse:'<ellipse cx="12" cy="12" rx="8.5" ry="6.5"/>',text:'<path d="M5 7V4h14v3M12 4v16M9 20h6"/>',
 image:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>',bar:'<rect x="3" y="9" width="18" height="6" rx="1"/><path d="M6 12h7"/>',
 video:'<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>',cube:'<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
 hand:'<path d="M8 13V5a1.5 1.5 0 0 1 3 0v6M11 10V4a1.5 1.5 0 0 1 3 0v6M14 10V5.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-1a6 6 0 0 1-4.6-2.2L3 14a1.5 1.5 0 0 1 2.3-2L8 14"/>',
 zoom:'<circle cx="10" cy="10" r="6"/><path d="M20 20l-5.5-5.5M8 10h4M10 8v4"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
 copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
 folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',kf:'<path d="M12 3l9 9-9 9-9-9z"/>',
 play:'<path d="M7 4l13 8-13 8z" fill="currentColor"/>',pause:'<path d="M8 5v14M16 5v14" stroke-width="3.5"/>',start:'<path d="M6 5v14M19 5L9 12l10 7z"/>',end:'<path d="M18 5v14M5 5l10 7-10 7z"/>',
 watch:'<circle cx="12" cy="14" r="7"/><path d="M12 14v-4M10 3h4M12 3v4"/>',prev:'<path d="M15 6l-6 6 6 6"/>',next:'<path d="M9 6l6 6-6 6"/>',chev:'<path d="M6 9l6 6 6-6"/>',
 fit:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
 al:'<path d="M4 3v18"/><rect x="7" y="6" width="11" height="4"/><rect x="7" y="14" width="6" height="4"/>',ac:'<path d="M12 3v18"/><rect x="6" y="6" width="12" height="4"/><rect x="8" y="14" width="8" height="4"/>',
 ar:'<path d="M20 3v18"/><rect x="6" y="6" width="11" height="4"/><rect x="11" y="14" width="6" height="4"/>',at:'<path d="M3 4h18"/><rect x="6" y="7" width="4" height="11"/><rect x="14" y="7" width="4" height="6"/>',
 am:'<path d="M3 12h18"/><rect x="6" y="6" width="4" height="12"/><rect x="14" y="8" width="4" height="8"/>',ab:'<path d="M3 20h18"/><rect x="6" y="6" width="4" height="11"/><rect x="14" y="11" width="4" height="6"/>',
 dh:'<path d="M4 3v18M20 3v18"/><rect x="9" y="7" width="6" height="10"/>',dv:'<path d="M3 4h18M3 20h18"/><rect x="7" y="9" width="10" height="6"/>',
 fade:'<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',sl:'<path d="M20 12H5M11 6l-6 6 6 6"/>',sr:'<path d="M4 12h15M13 6l6 6-6 6"/>',
 su:'<path d="M12 20V5M6 11l6-6 6 6"/>',sd:'<path d="M12 4v15M6 13l6 6 6-6"/>',scl:'<path d="M4 14v6h6M20 10V4h-6M4 20l7-7M20 4l-7 7"/>',
 pop:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>'};
const ic=(k,s=16)=>sv(ICN[k]||'',s);
const KI={group:'folder',text:'text',image:'image',panel:'rect',ellipse:'ellipse',progress:'bar',video:'video',model:'cube'};
const kic=k=>`<span class="ki ${k}">${ic(KI[k]||'rect',13)}</span>`;
// ---------- UI state (per viewer, kept in this browser) ----------
const UIK='rovStudio.ui3';let UI={pp:56,data:'game',bg:'game',snap:true,auto:'group',grid:false,safe:false,lp:'layers',lw:250,rw:300,ih:30,th:230};
try{UI={...UI,...JSON.parse(localStorage.getItem(UIK)||'{}')};}catch(_){}
const keepUI=()=>{try{localStorage.setItem(UIK,JSON.stringify(UI));}catch(_){}};
Object.assign(S,{tool:'move',hover:null,lockWH:false,clip:null,pasteN:0,focusTL:false,ap:{start:0,dur:.5,stag:.08,dist:120,ease:'out'}});
const V={z:.5,x:0,y:0,fit:true};
const T={t:null,play:false,raf:0,start:0,from:0,loop:false,sel:new Set(),open:{},zoom:1,pps:100};
let G=null,TE=null,spaceDown=false,spaceUsed=false,pend=false,fileMode='';
const FONTS2=['(Default)','Barlow Condensed','Inter',...FONTS.slice(1),'Bahnschrift','Impact'];
const WEIGHTS=[[400,'Regular'],[500,'Medium'],[600,'Semibold'],[700,'Bold'],[800,'Extra bold']];
// ---------- animation engine (keyframes on Position offset, Scale, Rotation, Opacity) ----------
const APN={pos:'Position',sc:'Scale',ro:'Rotation',op:'Opacity'};
const tnow=()=>{const d=pdur(page());return T.t==null?d:Math.max(0,Math.min(T.t,d));};
function setKey(e,p,t,v){e.kf=e.kf&&typeof e.kf==='object'?e.kf:{};const a=e.kf[p]=Array.isArray(e.kf[p])?e.kf[p]:[];t=rt(t);
 if(Array.isArray(v))v=v.map(x=>r2(x));else v=Math.round(v*1000)/1000;const k=a.find(k=>Math.abs(k.t-t)<1e-4);if(k)k.v=v;else{a.push({t,v,e:'linear'});a.sort((x,y)=>x.t-y.t);}}
function dropProp(e,p){if(!e.kf)return;delete e.kf[p];if(!AP.some(q=>kfs(e,q)))e.kf=null;}
// ---------- render overlay elements (nested: a group holds its layers, so group animation moves them) ----------
// ---------- canvas view: zoom and pan ----------
function fitZoom(){const cv=$('#cv'),W=cv.clientWidth,H=cv.clientHeight;if(!W||!H)return;const pad=S.clean?0:48;V.z=Math.max(.02,Math.min((W-pad)/S.cw,(H-pad)/S.ch));V.x=(W-S.cw*V.z)/2;V.y=(H-S.ch*V.z)/2;V.fit=!S.clean;}
function layoutStage(){if(S.clean||V.fit)fitZoom();const st=$('#stage');st.style.width=S.cw+'px';st.style.height=S.ch+'px';st.style.transform=`translate(${V.x}px,${V.y}px) scale(${V.z})`;st.className='stage bg-checker';renderOverlay();renderStatus();drawRulers();}
function zoomAt(f,cx,cy){const cv=$('#cv');if(cx==null){cx=cv.clientWidth/2;cy=cv.clientHeight/2;}const z=Math.max(.02,Math.min(8,V.z*f));V.x=cx-(cx-V.x)*z/V.z;V.y=cy-(cy-V.y)*z/V.z;V.z=z;V.fit=false;layoutStage();renderOpts();}
function zoomTo(z){zoomAt(z/V.z);}
const cvRect=()=>$('#cv').getBoundingClientRect();
const toW=ev=>{const r=cvRect();return {x:(ev.clientX-r.left-V.x)/V.z,y:(ev.clientY-r.top-V.y)/V.z};};
const toS=(x,y)=>({x:V.x+x*V.z,y:V.y+y*V.z});
function renderStage(){const p=page();$('#stage').innerHTML=pageHTML(p,S.clean);applyAnim($('#stage'),p,tnow());renderOverlay();}
// ---------- geometry helpers ----------
const unionBox=bs=>{const l=bs.filter(Boolean);if(!l.length)return {x:0,y:0,w:0,h:0};const x1=Math.min(...l.map(b=>b.x)),y1=Math.min(...l.map(b=>b.y)),x2=Math.max(...l.map(b=>b.x+b.w)),y2=Math.max(...l.map(b=>b.y+b.h));return {x:x1,y:y1,w:x2-x1,h:y2-y1};};
function wbox(e,t){let dx=0,dy=0;for(const c of chain(e)){if(kfs(c,'pos')){const v=aval(c,'pos',t);dx+=v[0];dy+=v[1];}}return {x:e.x+dx,y:e.y+dy,w:e.w,h:e.h};}
const rootsOf=ids=>{const set=new Set(ids);return ids.map(byId).filter(e=>e&&!chain(e).slice(0,-1).some(a=>set.has(a.id)));};
const locked=e=>chain(e).some(c=>c.lock);
function nextName(kind){const base={panel:'Rectangle',ellipse:'Ellipse',text:'Text',image:'Image',progress:'Bar',group:'Group',video:'Video',model:'Model'}[kind]||'Layer';let n=0;const re=new RegExp('^'+base+' (\\d+)$');S.pages.forEach(p=>p.els.forEach(e=>{const m=e.name.match(re);if(m)n=Math.max(n,+m[1]);}));return base+' '+(n+1);}
// ---------- selection overlay: boxes, handles, smart guides ----------
function boxGeom(e,t){const b=wbox(e,t),an=hasAnim(e);const s=an?aval(e,'sc',t):1;const w=b.w*(e.sx??1)*s*V.z,h=b.h*(e.sy??1)*s*V.z;const c=toS(b.x+b.w/2,b.y+b.h/2);return {l:c.x-w/2,t:c.y-h/2,w,h,r:(+e.rot||0)+(an?aval(e,'ro',t):0)};}
const boxDiv=(g,cls)=>`<div class="${cls}" style="left:${g.l}px;top:${g.t}px;width:${g.w}px;height:${g.h}px;${g.r?`transform:rotate(${g.r}deg)`:''}"></div>`;
function handlesHTML(g,rot){const H=[['nw',0,0],['n',.5,0],['ne',1,0],['e',1,.5],['se',1,1],['s',.5,1],['sw',0,1],['w',0,.5]];let h='';
 {const r=g.r||0,a=r*Math.PI/180,co=Math.cos(a),si=Math.sin(a),cx=g.l+g.w/2,cy=g.t+g.h/2,CUR=['ew','nwse','ns','nesw'];
  h+=H.map(([k,fx,fy])=>{const ox=(fx-.5)*g.w,oy=(fy-.5)*g.h,base=Math.atan2(fy-.5,fx-.5)*180/Math.PI;const cur=CUR[((Math.round((base+r)/45)%4)+4)%4];
   return `<div class="hdl" data-h="${k}" style="left:${cx+ox*co-oy*si}px;top:${cy+ox*si+oy*co}px;cursor:${cur}-resize${r?`;transform:rotate(${r}deg)`:''}"></div>`;}).join('');}
 if(rot){const cx=g.l+g.w/2,cy=g.t+g.h/2,a=(g.r||0)*Math.PI/180,d=g.h/2+24;const kx=cx+Math.sin(a)*d,ky=cy-Math.cos(a)*d;
  h+=`<div class="rotln" style="left:${cx}px;top:${cy-d}px;height:${d-g.h/2}px;transform-origin:0 ${d}px;transform:rotate(${g.r||0}deg)"></div><div class="hdl rot" data-h="rot" title="Rotate · Shift snaps 15°" style="left:${kx}px;top:${ky}px"></div>`;}
 return h;}
function renderOverlay(){const o=$('#ovl');if(!o)return;if(S.clean||S.tab!=='layouts'){o.innerHTML='';return;}const t=tnow(),ss=sels();let h=guidesHTML();
 if(false){const a=toS(0,0),W=S.cw*V.z,H=S.ch*V.z;if(UI.grid){const g=60*V.z;h+=`<div class="cgrid" style="left:${a.x}px;top:${a.y}px;width:${W}px;height:${H}px;background-size:${g}px ${g}px"></div>`;}
  if(UI.safe)[[.035,'act'],[.05,'ttl']].forEach(([m,c])=>h+=`<div class="safe ${c}" style="left:${a.x+W*m}px;top:${a.y+H*m}px;width:${W*(1-2*m)}px;height:${H*(1-2*m)}px"></div>`);
  if(UI.safe)h+=`<div class="safe cx" style="left:${a.x+W/2}px;top:${a.y}px;height:${H}px"></div><div class="safe cy" style="left:${a.x}px;top:${a.y+H/2}px;width:${W}px"></div>`;}
 if(S.hover&&!ss.includes(S.hover)&&byId(S.hover)&&!G)h+=boxDiv(boxGeom(byId(S.hover),t),'hov');
 if(ss.length===1){const e=byId(ss[0]),g=boxGeom(e,t);h+=boxDiv(g,'box'+(e.parent?' sub':''));if(!locked(e)&&!TE)h+=handlesHTML(g,true);
  if(G&&(G.mode==='resize'||G.mode==='move'))h+=`<div class="szt" style="left:${g.l+g.w/2}px;top:${g.t+g.h+8}px">${G.mode==='move'?`X ${Math.round(e.x)}  Y ${Math.round(e.y)}`:`${Math.round(e.w)} × ${Math.round(e.h)}`}</div>`;}
 else if(ss.length>1){ss.forEach(id=>h+=boxDiv(boxGeom(byId(id),t),'box multi'));const b=unionBox(rootsOf(ss).map(e=>wbox(e,t)));const p=toS(b.x,b.y);if(!rootsOf(ss).some(locked))h+=handlesHTML({l:p.x,t:p.y,w:b.w*V.z,h:b.h*V.z,r:0},false);}
 if(G&&G.guides)G.guides.forEach(gd=>{if(gd.v){const a=toS(gd.v,0),b=toS(gd.v,S.ch);h+=`<div class="gd v" style="left:${a.x}px;top:${a.y}px;height:${b.y-a.y}px"></div>`;}else{const a=toS(0,gd.h),b=toS(S.cw,gd.h);h+=`<div class="gd h" style="left:${a.x}px;top:${a.y}px;width:${b.x-a.x}px"></div>`;}});
 if(G&&(G.mode==='marquee'||G.mode==='draw')){const a=toS(Math.min(G.p0.x,G.p1.x),Math.min(G.p0.y,G.p1.y)),b=toS(Math.max(G.p0.x,G.p1.x),Math.max(G.p0.y,G.p1.y));h+=`<div class="${G.mode==='draw'?'drawg':'mq'}" style="left:${a.x}px;top:${a.y}px;width:${b.x-a.x}px;height:${b.y-a.y}px"></div>`;}
 o.innerHTML=h;}
// ---------- selection ----------
function selectSet(ids){ids=[...new Set(ids)].filter(id=>byId(id));S.sel=ids.at(-1)||null;S.extra=ids.slice(0,-1);S.pin=false;renderSel();}
function toggleSel(id){const s=sels();selectSet(s.includes(id)?s.filter(x=>x!==id):[...s,id]);}
function renderSel(){renderTree();renderOverlay();renderIns();renderOpts();}
// topmost layer under the pointer; layers hidden by live data (drawn faint) only when nothing else is there
function hitLeaf(ev){let faint=null;for(const n of document.elementsFromPoint(ev.clientX,ev.clientY)){if(!n.closest)continue;if(n.closest('#ovl .hdl'))return null;const el=n.closest('#stage .el[data-id]');
 if(el&&!el.classList.contains('g')){const e=byId(el.dataset.id);if(!e)continue;if(el.classList.contains('bh')){faint=faint||e;continue;}return e;}}return faint;}
function pickTarget(leaf,ev,keep=true){const ch=chain(leaf);if(ev.ctrlKey||ev.metaKey||UI.auto==='layer')return leaf;
 if(keep){const cur=sels().find(id=>ch.some(c=>c.id===id));if(cur)return byId(cur);}return ch[0];}
// ---------- layer operations ----------
function insertEl(e,anchorId){const p=page(),a=anchorId&&byId(anchorId);if(!a){e.parent=null;p.els.push(e);return;}
 const m=chMap(p),par=a.kind==='group'?a.id:a.parent;e.parent=par||null;const arr=m[par||'_']=m[par||'_']||[];if(a.kind==='group')arr.push(e);else arr.splice(arr.indexOf(a)+1,0,e);rebuild(p,m);}
function addEl(kind,box,extra={}){const p=page();if(p.els.length>=400){toast('A scene can hold up to 400 layers.');return null;}
 const base={panel:{color:'#2F3B52'},text:{text:'Text',size:48,color:'#FFFFFF',align:'left'},image:{media:'image',color:'#8A94A6'},video:{media:'video',color:'#8A94A6'},progress:{color:'#F5C451'},group:{}}[kind]||{};
 const e=E({kind,name:nextName(kind),...base,...box,...extra});['x','y','w','h'].forEach(k=>e[k]=Math.round(e[k]));
 mutate(()=>{insertEl(e,sels().length===1?S.sel:null);S.sel=e.id;S.extra=[];},`Added ${e.name}`);return e;}
function delSel(){const ss=sels();if(!ss.length)return;const p=page(),gone=new Set();ss.forEach(id=>{gone.add(id);desc(p.els,id).forEach(d=>gone.add(d.id));});
 mutate(()=>{p.els=p.els.filter(x=>!gone.has(x.id));S.sel=null;S.extra=[];},`Deleted ${gone.size} layer${gone.size>1?'s':''}`);}
function cloneTree(list){const map={};const out=[];list.forEach(s=>{const c=JSON.parse(JSON.stringify(s));c.id='e'+(++uid);map[s.id]=c.id;out.push(c);});out.forEach(c=>{if(map[c.parent])c.parent=map[c.parent];});return {out,map};}
function dupSel(msg=true){const p=page(),roots=rootsOf(sels());if(!roots.length)return [];const ids=[];
 mutate(()=>{roots.forEach(e=>{const src=[e,...desc(p.els,e.id)];const {out}=cloneTree(src);out[0].name=e.name+' copy';const i=p.els.indexOf(src.at(-1))+1;p.els.splice(i,0,...out);ids.push(out[0].id);});S.sel=ids.at(-1);S.extra=ids.slice(0,-1);},msg?`Duplicated ${roots.length} layer${roots.length>1?'s':''}`:null);return ids;}
function copySel(cut){const p=page(),roots=rootsOf(sels());if(!roots.length)return;S.clip=JSON.stringify(roots.flatMap(e=>[e,...desc(p.els,e.id)]));S.pasteN=0;if(cut)delSel();else toast(`Copied ${roots.length} layer${roots.length>1?'s':''}`);}
function paste(){if(!S.clip)return;const p=page(),list=JSON.parse(S.clip);const ids=new Set(list.map(e=>e.id));const {out}=cloneTree(list);S.pasteN++;const off=p.els.some(e=>list.some(l=>l.x===e.x&&l.y===e.y))?20*S.pasteN:0;
 mutate(()=>{out.forEach(c=>{c.x+=off;c.y+=off;if(!out.some(o=>o.id===c.parent))c.parent=null;});p.els.push(...out);const roots=out.filter(c=>!c.parent);S.sel=roots.at(-1)?.id||null;S.extra=roots.slice(0,-1).map(r=>r.id);},`Pasted ${list.length} layer${list.length>1?'s':''}`);void ids;}
function groupSel(){const p=page(),roots=rootsOf(sels());if(!roots.length){toast('Select layers to group.');return;}if(p.els.length>=400){toast('A scene can hold up to 400 layers.');return;}
 mutate(()=>{const m=chMap(p),ord=[...roots].sort((a,b)=>p.els.indexOf(a)-p.els.indexOf(b)),top=ord.at(-1),pk=top.parent||'_',b=unionBox(ord);
  const g=E({kind:'group',name:nextName('group'),x:b.x,y:b.y,w:b.w,h:b.h});g.parent=top.parent||null;m[pk].splice(m[pk].indexOf(top)+1,0,g);
  ord.forEach(e=>{const k=e.parent||'_';m[k]=m[k].filter(x=>x!==e);e.parent=g.id;});m[g.id]=ord;rebuild(p,m);S.sel=g.id;S.extra=[];S.open[g.id]=true;},`Grouped ${roots.length} layer${roots.length>1?'s':''}`);}
function ungroupSel(){const p=page(),gs=sels().map(byId).filter(e=>e&&e.kind==='group');if(!gs.length){toast('Select a group to ungroup.');return;}const out=[];
 mutate(()=>{gs.forEach(g=>{const m=chMap(p),pk=g.parent||'_',arr=m[pk],ch=m[g.id]||[];ch.forEach(c=>c.parent=g.parent||null);arr.splice(arr.indexOf(g),1,...ch);delete m[g.id];rebuild(p,m);out.push(...ch);});
  S.sel=out.at(-1)?.id||null;S.extra=out.slice(0,-1).map(c=>c.id);},'Ungrouped');}
function zOrder(mode){const p=page(),roots=rootsOf(sels());if(!roots.length)return;
 mutate(()=>{const m=chMap(p);const list=mode==='front'||mode==='fwd'?[...roots].reverse():roots;list.forEach(e=>{const a=m[e.parent||'_'],i=a.indexOf(e);a.splice(i,1);
  const j=mode==='front'?a.length:mode==='toback'?0:mode==='fwd'?Math.min(a.length,i+1):Math.max(0,i-1);a.splice(j,0,e);});rebuild(p,m);},{front:'Brought to front',fwd:'Brought forward',back:'Sent backward',toback:'Sent to back'}[mode]);}
function moveLayers(list,tg,zone){const p=page(),m=chMap(p);list.forEach(e=>{const k=e.parent||'_';m[k]=m[k].filter(x=>x!==e);});
 let par,idx;if(zone==='into'){par=tg.id;m[par]=m[par]||[];idx=m[par].length;}else{par=tg.parent||null;const a=m[par||'_'];const i=a.indexOf(tg);idx=zone==='before'?i+1:i;}
 const ord=[...list].sort((a,b)=>p.els.indexOf(a)-p.els.indexOf(b));m[par||'_'].splice(idx,0,...ord);ord.forEach(e=>e.parent=par||null);rebuild(p,m);}
// Align reference (like Illustrator's key object):
//  one layer in a group  -> the rest of its group (e.g. text centred on the box behind it)
//  one top-level layer   -> the canvas
//  several layers        -> the biggest of them, which stays put (e.g. rectangle + text: the text moves onto the rectangle)
function alignRef(roots){if(roots.length===1){const e=roots[0];if(e.parent){const sib=page().els.filter(x=>x.parent===e.parent&&x.id!==e.id&&x.kind!=='group');const p=byId(e.parent);return {box:sib.length?unionBox(sib):{x:p.x,y:p.y,w:p.w,h:p.h},label:'Aligned to group'};}return {box:{x:0,y:0,w:S.cw,h:S.ch},label:'Aligned to canvas'};}
 const key=[...roots].sort((a,b)=>b.w*b.h-a.w*a.h)[0];return {box:{x:key.x,y:key.y,w:key.w,h:key.h},label:'Aligned to '+key.name};}
function align(mode){const roots=rootsOf(sels());if(!roots.length)return;const one=roots.length===1,AR=alignRef(roots),ref=AR.box;
 if((mode==='dh'||mode==='dv')&&roots.length<3){toast('Select 3 or more layers to distribute.');return;}
 mutate(()=>{if(mode==='dh'||mode==='dv'){const k=mode==='dh'?['x','w']:['y','h'];const s=[...roots].sort((a,b)=>(a[k[0]]+a[k[1]]/2)-(b[k[0]]+b[k[1]]/2));const c0=s[0][k[0]]+s[0][k[1]]/2,c1=s.at(-1)[k[0]]+s.at(-1)[k[1]]/2,step=(c1-c0)/(s.length-1);
   s.forEach((e,i)=>{const d=c0+i*step-(e[k[0]]+e[k[1]]/2);moveBy([e],mode==='dh'?d:0,mode==='dv'?d:0);});return;}
  roots.forEach(e=>{let dx=0,dy=0;if(mode==='l')dx=ref.x-e.x;if(mode==='c')dx=ref.x+ref.w/2-(e.x+e.w/2);if(mode==='r')dx=ref.x+ref.w-(e.x+e.w);if(mode==='t')dy=ref.y-e.y;if(mode==='m')dy=ref.y+ref.h/2-(e.y+e.h/2);if(mode==='b')dy=ref.y+ref.h-(e.y+e.h);moveBy([e],Math.round(dx),Math.round(dy));});},AR.label);}
function nudge(dx,dy){const roots=rootsOf(sels()).filter(e=>!locked(e));if(!roots.length)return;const t=tnow();
 mutate(()=>roots.forEach(e=>{if(keying(e,'pos')){const v=aval(e,'pos',t);setKey(e,'pos',t,[v[0]+dx,v[1]+dy]);}else moveBy([e],dx,dy);}));}
function scaleSet(items,b0,nb,scaleText){const kx=b0.w?nb.w/b0.w:1,ky=b0.h?nb.h/b0.h:1;items.forEach(({e,o})=>{e.x=r2(nb.x+(o.x-b0.x)*kx);e.y=r2(nb.y+(o.y-b0.y)*ky);e.w=Math.max(1,r2(o.w*kx));e.h=Math.max(1,r2(o.h*ky));if(scaleText&&e.kind==='text')e.size=Math.max(4,r2(o.size*Math.min(kx,ky)));});}
const snapItems=roots=>{const p=page(),set=new Set();roots.forEach(e=>{set.add(e);desc(p.els,e.id).forEach(d=>set.add(d));});return [...set].map(e=>({e,o:{x:e.x,y:e.y,w:e.w,h:e.h,size:e.size}}));};
// ---------- smart guides ----------
function guideTargets(moving){const t=tnow(),skip=new Set();moving.forEach(e=>{skip.add(e.id);desc(page().els,e.id).forEach(d=>skip.add(d.id));chain(e).forEach(c=>skip.add(c.id));});
 const xs=[0,S.cw/2,S.cw],ys=[0,S.ch/2,S.ch];if(UI.guides){const g=gds();xs.push(...g.v);ys.push(...g.h);}page().els.forEach(e=>{if(skip.has(e.id)||!e.vis)return;const b=wbox(e,t);xs.push(b.x,b.x+b.w/2,b.x+b.w);ys.push(b.y,b.y+b.h/2,b.y+b.h);});return {xs,ys};}
function snapMove(b,dx,dy,tg){const th=6/V.z;let bx=null,by=null;const cx=[b.x+dx,b.x+dx+b.w/2,b.x+dx+b.w],cy=[b.y+dy,b.y+dy+b.h/2,b.y+dy+b.h];
 for(const L of tg.xs)for(const v of cx){const d=L-v;if(Math.abs(d)<th&&(bx==null||Math.abs(d)<Math.abs(bx)))bx=d;}
 for(const L of tg.ys)for(const v of cy){const d=L-v;if(Math.abs(d)<th&&(by==null||Math.abs(d)<Math.abs(by)))by=d;}
 if(bx!=null)dx+=bx;if(by!=null)dy+=by;const guides=[];
 if(bx!=null){const nx=[b.x+dx,b.x+dx+b.w/2,b.x+dx+b.w];tg.xs.forEach(L=>{if(nx.some(v=>Math.abs(v-L)<.5)&&!guides.some(g=>g.v===L))guides.push({v:L});});}
 if(by!=null){const ny=[b.y+dy,b.y+dy+b.h/2,b.y+dy+b.h];tg.ys.forEach(L=>{if(ny.some(v=>Math.abs(v-L)<.5)&&!guides.some(g=>g.h===L))guides.push({h:L});});}
 return {dx,dy,guides};}
// ---------- canvas pointer: select, move, marquee, resize, rotate, draw, pan, zoom ----------
const cap=(n,ev)=>{try{n.setPointerCapture(ev.pointerId);}catch(_){}};
function startPan(ev){G={mode:'pan',sx:ev.clientX,sy:ev.clientY,ox:V.x,oy:V.y};spaceUsed=true;$('#cv').classList.add('panning');cap($('#cv'),ev);}
function startMove(ev,p){let roots=rootsOf(sels());if(!roots.length)return;if(roots.some(locked)){toast('That layer is locked. Unlock it in the Layers panel.');return;}
 if(ev.altKey){dupSel(false);roots=rootsOf(sels());}const t=tnow();
 G={mode:'move',p0:p,roots,items:snapItems(roots.filter(e=>!keying(e,'pos'))),keys:roots.filter(e=>keying(e,'pos')).map(e=>({e,v:aval(e,'pos',t)})),b0:unionBox(roots.map(e=>wbox(e,t))),tg:UI.snap?guideTargets(roots):null,moved:false,sx:ev.clientX,sy:ev.clientY};cap($('#cv'),ev);}
function startTransform(ev,h,p){const roots=rootsOf(sels());if(!roots.length)return;
 if(h==='rot'){const e=roots[0],g=boxGeom(e,tnow()),r=cvRect();G={mode:'rotate',e,cx:r.left+g.l+g.w/2,cy:r.top+g.t+g.h/2,r0:g.r,a0:null,moved:false};cap($('#cv'),ev);return;}
 G={mode:'resize',h,p0:p,ang:roots.length===1?(boxGeom(roots[0],tnow()).r||0):0,b0:unionBox(roots.map(e=>({x:e.x,y:e.y,w:e.w,h:e.h}))),items:snapItems(roots),scaleText:roots.length>1||roots[0].kind==='group',moved:false};cap($('#cv'),ev);}
function finishDraw(shift){const {p0,p1}=G;let x=Math.min(p0.x,p1.x),y=Math.min(p0.y,p1.y),w=Math.abs(p1.x-p0.x),h=Math.abs(p1.y-p0.y);if(shift){const m=Math.max(w,h);w=h=m;}
 const kind={rect:'panel',ellipse:'panel',text:'text',image:'image',video:'video',bar:'progress'}[S.tool];const def={panel:[300,160],text:[400,60],image:[200,200],video:[480,270],progress:[300,10]}[kind];
 const tiny=w*V.z<6&&h*V.z<6;if(tiny){w=def[0];h=def[1];x=p0.x-(kind==='text'?0:w/2);y=p0.y-h/2;}
 const extra=kind==='text'&&!tiny?{size:Math.max(12,Math.round(h*.8))}:S.tool==='ellipse'?{shape:'ellipse',name:nextName('ellipse')}:{};const e=addEl(kind,{x,y,w,h},extra);setTool('move');
 if(e&&kind==='text')setTimeout(()=>editText(e),0);if(e&&(kind==='image'||kind==='video')){fileMode='media';$('#file').accept=acceptFor(kind);$('#file').click();}}
const cvEl=()=>$('#cv');
function onCvDown(ev){if(S.clean||ev.target.closest('.tedit'))return;closeMenu();commitText();S.focusTL=false;const p=toW(ev);
 if(ev.button===1||spaceDown||S.tool==='hand'){ev.preventDefault();startPan(ev);return;}if(ev.button!==0)return;
 if(S.tool==='zoom'){const r=cvRect();zoomAt(ev.altKey?1/1.6:1.6,ev.clientX-r.left,ev.clientY-r.top);return;}
 const hd=ev.target.closest('.hdl');if(hd){startTransform(ev,hd.dataset.h,p);return;}
 if(['rect','ellipse','text','image','video','bar'].includes(S.tool)){G={mode:'draw',p0:p,p1:p};cap(cvEl(),ev);return;}
 const leaf=hitLeaf(ev);
 if(!leaf){if(!ev.shiftKey&&sels().length)selectSet([]);G={mode:'marquee',p0:p,p1:p,base:ev.shiftKey?sels():[]};cap(cvEl(),ev);return;}
 const tg=pickTarget(leaf,ev);
 if(ev.shiftKey){toggleSel(tg.id);return;}
 if(!sels().includes(tg.id))selectSet([tg.id]);
 startMove(ev,p);}
function onCvMove(ev){const p=toW(ev);S.cursor=p;renderStatus(true);
 if(!G){if(S.tool==='move'&&!spaceDown){const leaf=hitLeaf(ev),tg=leaf?pickTarget(leaf,ev,false):null,id=tg?tg.id:null;if(id!==S.hover){S.hover=id;renderOverlay();}}return;}
 if(G.mode==='pan'){V.x=G.ox+ev.clientX-G.sx;V.y=G.oy+ev.clientY-G.sy;V.fit=false;layoutStage();return;}
 if(G.mode==='draw'||G.mode==='marquee'){G.p1=p;if(G.mode==='marquee'){const t=tnow(),a={x:Math.min(G.p0.x,p.x),y:Math.min(G.p0.y,p.y)},b={x:Math.max(G.p0.x,p.x),y:Math.max(G.p0.y,p.y)};
   const pool=UI.auto==='layer'?page().els.filter(e=>e.kind!=='group'&&e.vis):page().els.filter(e=>!e.parent&&e.vis);
   const hit=pool.filter(e=>{const w=wbox(e,t);return w.x<b.x&&w.x+w.w>a.x&&w.y<b.y&&w.y+w.h>a.y;}).map(e=>e.id);S.sel=null;S.extra=[];const ids=[...new Set([...G.base,...hit])];S.sel=ids.at(-1)||null;S.extra=ids.slice(0,-1);}
  renderOverlay();return;}
 if(G.mode==='move'){let dx=p.x-G.p0.x,dy=p.y-G.p0.y;if(!G.moved&&Math.hypot(ev.clientX-G.sx,ev.clientY-G.sy)<3)return;if(!G.moved){snap();G.moved=true;}
  if(ev.shiftKey){if(Math.abs(dx)>Math.abs(dy))dy=0;else dx=0;}G.guides=null;
  if(G.tg&&!ev.ctrlKey&&!ev.metaKey){const s=snapMove(G.b0,dx,dy,G.tg);if(!ev.shiftKey||dy===0)dx=s.dx;if(!ev.shiftKey||dx===0)dy=s.dy;G.guides=s.guides;}
  dx=Math.round(dx);dy=Math.round(dy);G.items.forEach(({e,o})=>{e.x=o.x+dx;e.y=o.y+dy;});const t=tnow();G.keys.forEach(({e,v})=>setKey(e,'pos',t,[v[0]+dx,v[1]+dy]));renderStage();return;}
 if(G.mode==='resize'){const b=G.b0,h=G.h,A=G.ang*Math.PI/180,co=Math.cos(A),si=Math.sin(A);let dx=p.x-G.p0.x,dy=p.y-G.p0.y;if(G.ang){const lx=dx*co+dy*si,ly=-dx*si+dy*co;dx=lx;dy=ly;}if(!G.moved){snap();G.moved=true;}let x1=b.x,y1=b.y,x2=b.x+b.w,y2=b.y+b.h;
  if(h.includes('w'))x1+=dx;if(h.includes('e'))x2+=dx;if(h.includes('n'))y1+=dy;if(h.includes('s'))y2+=dy;
  if(ev.altKey){if(h.includes('w'))x2-=dx;if(h.includes('e'))x1-=dx;if(h.includes('n'))y2-=dy;if(h.includes('s'))y1-=dy;}
  let w=Math.max(1,x2-x1),hh=Math.max(1,y2-y1);if(x2<x1)x1=x2-1;if(y2<y1)y1=y2-1;
  if(ev.shiftKey&&h.length===2){const k=Math.max(w/b.w,hh/b.h);w=b.w*k;hh=b.h*k;if(h.includes('w'))x1=(ev.altKey?b.x+b.w/2-w/2:b.x+b.w-w);else if(ev.altKey)x1=b.x+b.w/2-w/2;if(h.includes('n'))y1=(ev.altKey?b.y+b.h/2-hh/2:b.y+b.h-hh);else if(ev.altKey)y1=b.y+b.h/2-hh/2;}
  if(G.ang){const lx=x1+w/2-(b.x+b.w/2),ly=y1+hh/2-(b.y+b.h/2);x1=b.x+b.w/2+lx*co-ly*si-w/2;y1=b.y+b.h/2+lx*si+ly*co-hh/2;}
  scaleSet(G.items,b,{x:Math.round(x1),y:Math.round(y1),w:Math.round(w),h:Math.round(hh)},G.scaleText);renderStage();return;}
 if(G.mode==='rotate'){const a=Math.atan2(ev.clientY-G.cy,ev.clientX-G.cx)*180/Math.PI;if(G.a0==null){G.a0=a;return;}if(!G.moved){snap();G.moved=true;}
  let r=G.r0+(a-G.a0);if(ev.shiftKey)r=Math.round(r/15)*15;r=Math.round(((r+540)%360+360)%360-180);const e=G.e;if(keying(e,'ro'))setKey(e,'ro',tnow(),r-(+e.rot||0));else e.rot=r2(r-aval(e,'ro',tnow()));renderStage();}}
function onCvUp(ev){const g=G;G=null;$('#cv').classList.remove('panning');if(!g)return;
 if(g.mode==='draw'){G=g;finishDraw(ev.shiftKey);G=null;renderOverlay();return;}
 if(g.mode==='marquee'){renderSel();return;}
 if(g.mode==='pan'){renderOpts();return;}
 if(g.moved)changed();else renderOverlay();}
function onCvDbl(ev){if(S.tool!=='move')return;const leaf=hitLeaf(ev);if(!leaf){selectSet([]);return;}const ch=chain(leaf),i=ch.findIndex(c=>sels().includes(c.id));
 const nx=i<0?ch[0]:ch[Math.min(i+1,ch.length-1)];if(nx===leaf&&leaf.kind==='text'&&(i===ch.length-1||i===ch.length-2)){selectSet([leaf.id]);editText(leaf);return;}selectSet([nx.id]);}
// ---------- inline text editing (double-click a text layer) ----------
function editText(e){commitText();if(!e||e.kind!=='text'||locked(e))return;const g=boxGeom(e,tnow());const ta=document.createElement('textarea');ta.className='tedit';ta.value=e.text;ta.spellcheck=false;
 Object.assign(ta.style,{left:g.l+'px',top:g.t+'px',width:Math.max(40,g.w)+'px',height:g.h+'px',fontSize:e.size*V.z*(e.sx??1)+'px',textAlign:e.align||'center',fontFamily:'"Barlow Condensed","Kanit",sans-serif',lineHeight:g.h+'px'});
 $('#cv').appendChild(ta);TE={e,ta,orig:e.text};renderOverlay();ta.focus();ta.select();
 ta.oninput=()=>{e.text=ta.value.replace(/\n/g,' ');renderStage();};
 ta.onkeydown=k=>{k.stopPropagation();if(k.key==='Enter'&&!k.shiftKey){k.preventDefault();commitText();}else if(k.key==='Escape'){k.preventDefault();commitText(true);}};
 ta.onblur=()=>commitText();}
function commitText(cancel){if(!TE)return;const {e,ta,orig}=TE;TE=null;ta.remove();if(cancel||e.text===orig){e.text=orig;renderStage();return;}const now=e.text;e.text=orig;mutate(()=>e.text=now);}
// ---------- tools + options bar + status ----------
const TOOLS=[['move','Move','V'],['rect','Rectangle','U'],['ellipse','Ellipse','O'],['text','Text','T'],['image','Image',''],['video','Video',''],['bar','Progress bar',''],['-'],['hand','Hand','H · hold Space'],['zoom','Zoom','Z']];
const TIC={move:'move',rect:'rect',ellipse:'ellipse',text:'text',image:'image',video:'video',bar:'bar',hand:'hand',zoom:'zoom'};
function renderTools(){$('#tools').innerHTML=TOOLS.map(([k,l,s])=>k==='-'?'<hr>':`<button class="tool" data-tool="${k}" aria-pressed="${S.tool===k}" title="${l} Tool${s?` (${s.split(' ·')[0]})`:''}" aria-label="${l} Tool">${ic(TIC[k],18)}</button>`).join('')+`<div class="fsw" id="fsw"><button class="fsf" title="Fill" aria-label="Fill" data-fsb="color"></button><button class="fss" title="Stroke" aria-label="Stroke" data-fsb="scol"></button></div>`;renderFS();}
function setTool(k){S.tool=k;S.hover=null;renderTools();renderOpts();const cv=$('#cv');cv.classList.toggle('draw',['rect','ellipse','text','image','video','bar'].includes(k));cv.classList.toggle('pan',k==='hand');cv.classList.toggle('zoomt',k==='zoom');renderOverlay();renderStatus();}
const HINT={move:'Click selects a group · double-click goes inside · Ctrl+click picks one layer · Alt+drag copies · Shift adds to selection',rect:'Drag to draw a rectangle · Shift = square · click for default size',ellipse:'Drag to draw an ellipse · Shift = circle · click for default size',text:'Click or drag to add text, then type · Enter to finish',
 image:'Drag to draw an image box, then choose a file · or drop image / video files on the canvas',bar:'Drag to draw a bar · set Use for: Bar fill in Properties › Data',hand:'Drag to move around the canvas',zoom:'Click to zoom in · Alt+click to zoom out'};
function renderOpts(){const o=$('#opts');if(!o)return;const zf=o.querySelector('.zm');if(zf&&document.activeElement===zf)return;const n=rootsOf(sels()).length;const A=[['al','l','Align left'],['ac','c','Align horizontal centers'],['ar','r','Align right'],['at','t','Align top'],['am','m','Align vertical centers'],['ab','b','Align bottom'],['dh','dh','Distribute horizontally'],['dv','dv','Distribute vertically']];
 const left=S.tool==='move'?`<span class="lbl">Auto-select</span><div class="seg"><button data-o="auto" data-v="group" aria-pressed="${UI.auto==='group'}" title="Click selects the whole group">Group</button><button data-o="auto" data-v="layer" aria-pressed="${UI.auto==='layer'}" title="Click selects a single layer">Layer</button></div>
  ${n?`<span class="sep"></span><div class="algn">${A.filter((_,k)=>k<6||n>=3).map(([i,m,t],k)=>`${k===6?'<span class="sep"></span>':''}<button class="ib" data-align="${m}" title="${t}${k<6?(n===1?(rootsOf(sels())[0]?.parent?' (to group)':' (to canvas)'):' (to the biggest layer)'):''}">${ic(i,16)}</button>`).join('')}</div>`:''}
  <span class="sep"></span><label class="ck" title="Smart guides (Ctrl+U)"><input type="checkbox" data-o="snap"${UI.snap?' checked':''}>Smart guides</label>`:'';
 o.innerHTML=`${left}<span class="sp"></span>
  <span class="sep"></span><button class="ib" data-o="zout" title="Zoom out (Ctrl+−)">${ic('minus',15)}</button><input class="zm" data-o="zf" value="${Math.round(V.z*100)}%" aria-label="Zoom" title="Zoom" spellcheck="false"><button class="ib" data-o="zin" title="Zoom in (Ctrl++)">${ic('plus',15)}</button><button class="ib" data-o="fit" title="Fit on screen (Ctrl+0)">${ic('fit',15)}</button>`;}
let stT=0;function renderStatus(light){const s=$('#status');if(!s)return;if(light){const now=performance.now();if(now-stT<50)return;stT=now;}const c=S.cursor;
 if(!s.querySelector('.sdoc'))s.innerHTML=`<span>Doc: <b class="sdoc"></b></span><span class="sp"></span><span class="sxy"></span>`;
 s.querySelector('.sdoc').textContent=`${S.cw} × ${S.ch} px`;s.querySelector('.sxy').innerHTML=c?`X <b>${Math.round(c.x)}</b>&nbsp; Y <b>${Math.round(c.y)}</b>`:'';}
// ---------- pages panel ----------
function renderPages(){$('#pages').innerHTML=S.pages.map(p=>`<button class="pg${p.id===S.cur?' on':''}" role="tab" aria-selected="${p.id===S.cur}" data-page="${p.id}" draggable="true" title="${esc(p.name)}"><b>${esc(p.name)}</b><i>${p.els.length}</i>${S.pages.length>1?`<span class="pgx" role="button" data-close="${p.id}" title="Close scene" aria-label="Close ${esc(p.name)}">${ic('x',12)}</span>`:''}</button>`).join('');$('#delPage').disabled=S.pages.length<2;}
function openPage(id){if(id===S.cur)return;commitText();tlStop(true);S.cur=id;S.sel=null;S.extra=[];T.t=null;T.sel.clear();renderAll();autoSample();}
// sample data follows the scene: Draft pick -> draft, Summary -> result, everything else -> in game (a live game or a loaded file wins)
const sceneSample=n=>/draft|ban|pick/i.test(n)?'draft':/summary|result|mvp/i.test(n)?'result':'game';
const liveOk=()=>!!L.json&&!!L.lastNew&&Date.now()-L.lastNew<=(+S.cfg.staleSec||5)*1000;
function dataSrc(){return L.pasteJson?'file':liveOk()?'live':sceneSample(page().name);}
function autoSample(){if(dataSrc()!==L.src)applyData(true);renderPill();}
// ---------- layers panel (top layer first, like Photoshop) ----------
let layQ='',lastRow=null;
function layRows(){const p=page(),q=layQ.trim().toLowerCase();if(q)return p.els.slice().reverse().filter(e=>e.name.toLowerCase().includes(q)).map(e=>[e,0]);
 const out=[];const walk=(pid,d)=>p.els.filter(e=>e.parent===pid).slice().reverse().forEach(e=>{out.push([e,d]);if(S.open[e.id]&&p.els.some(c=>c.parent===e.id))walk(e.id,d+1);});walk(null,0);return out;}
function renderTree(){const p=page(),ss=sels();ss.forEach(id=>chain(byId(id)).slice(0,-1).forEach(c=>S.open[c.id]=true));
 $('#tree').innerHTML=layRows().map(([e,d])=>{const hasK=p.els.some(c=>c.parent===e.id);
  return `<div class="row${ss.includes(e.id)?' on':''}${e.vis?'':' off'}" data-id="${e.id}" draggable="true" role="treeitem" aria-selected="${ss.includes(e.id)}">
  <button class="vb" data-vis title="${e.vis?'Hide':'Show'} layer">${e.vis?IC.eye:IC.eyeOff}</button><span style="width:${d*14}px;flex:none"></span>
  <button class="car" data-tog style="visibility:${hasK?'visible':'hidden'}" aria-label="Expand">${S.open[e.id]?'▼':'▶'}</button>${kic(e.shape==='ellipse'&&e.kind==='panel'?'ellipse':e.kind)}<span class="nm" title="Double-click to rename">${esc(e.name)}</span>
  ${e.binds.length?`<span class="badge ln" data-jump role="button" title="${esc(e.binds.map(b=>(b.field==='custom.'?(b.custom||'JSON key'):fl(b.field))+' → '+(TGL[b.target]||b.target)).join('\n'))}">${IC.link}</span>`:''}${hasAnim(e)?`<span class="badge anim" title="Animated">${ic('kf',11)}</span>`:''}
  <button class="lb${e.lock?' on':''}" data-lock title="${e.lock?'Unlock':'Lock'} layer">${e.lock?IC.lock:IC.unlock}</button></div>`;}).join('')||'<p class="empty" style="margin-top:10px">No layers. Pick the Rectangle, Ellipse or Text tool and draw on the canvas.</p>';
 $('#layCount').textContent=p.els.length;}
// ---------- properties panel ----------
const numi=(k,l,v,o={})=>`<label class="fi"${o.tip?` title="${o.tip}"`:''}><span class="sc">${l}</span><input class="in" type="number" data-k="${k}" value="${v===''||v==null?'':r2(v)}"${o.step?` step="${o.step}"`:''}${o.min!=null?` min="${o.min}"`:''}${o.max!=null?` max="${o.max}"`:''}${o.ph?` placeholder="${o.ph}"`:''} aria-label="${o.tip||l}">${o.suf?`<i>${o.suf}</i>`:''}</label>`;
const num=(k,l,v,o={})=>`<label class="f"><span class="sc" title="Drag to change · Shift = ×10">${l}${o.btn||''}</span><input class="in${o.anim?' anim':''}" type="number" data-k="${k}" value="${v===''||v==null?'':r2(v)}"${o.step?` step="${o.step}"`:''}${o.min!=null?` min="${o.min}"`:''}${o.max!=null?` max="${o.max}"`:''}${o.ph?` placeholder="${o.ph}"`:''}></label>`;
const ALPHA={color:'ca',scol:'sca',shc:'sha'};
const colorRow=(e,k,lab)=>{const a=ALPHA[k],h=e[k]||'#FFFFFF',al=e[a]??1;const n=lab||"Shadow";return `<div class="cr">${lab?`<span class="crl">${lab}</span>`:""}<button type="button" class="swb" data-cpick="${k}" style="--c:${rgba(h,al)}" aria-label="${n} color"></button><input class="in" data-hex="${k}" value="${h}" spellcheck="false" aria-label="${n} hex"><label class="fi fa" title="Opacity of this color"><input class="in" type="number" min="0" max="100" data-alpha="${a}" value="${Math.round(al*100)}" aria-label="${n} opacity"><i>%</i></label></div>`;};
const FAVMAX=40;let FAVE=false,FAVFL=-1;function favs(){return (Array.isArray(UI.fav)?UI.fav:[]).filter(c=>/^#[0-9A-F]{6}$/i.test(c||'')).map(c=>c.toUpperCase()).slice(0,FAVMAX);}
function favHTML(){const f=favs(),fl=FAVFL;FAVFL=-1;return `<div class="favsw"><div class="favh"><span>My colors</span>${f.length?`<button type="button" data-favedit>${FAVE?'Done':'Edit'}</button>`:''}</div><div class="favl${FAVE?' edit':''}">${f.map((c,i)=>`<button type="button" data-fav="${i}"${i===fl?' class="flash"':''} style="--c:${c}" title="${FAVE?'Click to replace with the current colour':c+' · click to use'}" aria-label="${FAVE?'Replace '+c+' with the current colour':'Use '+c}"><i data-favdel="${i}" title="Remove" aria-label="Remove ${c}">×</i></button>`).join('')}${f.length<FAVMAX?`<button type="button" class="empty" data-favadd title="Save the current colour" aria-label="Save the current colour">+</button>`:''}</div>${FAVE?'<div class="favhint">Click a swatch to replace it with the current colour.</div>':f.length?'':'<div class="favhint">Press + to keep the current colour here.</div>'}</div>`;}
const favOk=c=>/^#[0-9A-F]{6}$/i.test(c||'');
function favClick(i,cur,apply){const f=favs();if(f[i]==null)return false;if(FAVE){if(!favOk(cur))return false;const c=cur.toUpperCase(),j=f.indexOf(c);if(j>=0&&j!==i){FAVFL=j;return true;}f[i]=c;UI.fav=f;keepUI();FAVFL=i;return true;}apply(f[i]);return false;}
function favAdd(cur){if(!favOk(cur))return false;const f=favs(),c=cur.toUpperCase(),j=f.indexOf(c);if(j>=0){FAVFL=j;return true;}if(f.length>=FAVMAX)return false;f.push(c);UI.fav=f;keepUI();FAVFL=f.length-1;return true;}
// one handler for every My colors control; returns true when the row must be redrawn
function favEvent(ev,cur,apply){const t=ev.target;
 const dl=t.closest('[data-favdel]');if(dl){favRemove(+dl.dataset.favdel);if(!favs().length)FAVE=false;return true;}
 if(t.closest('[data-favedit]')){FAVE=!FAVE;return true;}
 if(t.closest('[data-favadd]'))return favAdd(cur);
 const fv=t.closest('[data-fav]');if(fv)return favClick(+fv.dataset.fav,cur,apply);return null;}
function favRemove(i){const f=favs();f.splice(i,1);UI.fav=f;keepUI();}
function docSwatches(){return [...new Set(page().els.filter(x=>x.kind!=='group'&&/^#[0-9A-F]{6}$/i.test(x.color||'')).map(x=>x.color.toUpperCase()))].slice(0,16);}

const PRESETS=[['fade','fade','Fade in'],['left','sl','From left'],['right','sr','From right'],['top','su','From top'],['bottom','sd','From bottom'],['scale','scl','Scale up'],['pop','pop','Pop']];
// ---------- element transitions with events ----------
const EVFX=[['fade','Fade'],['slide','Slide'],['pop','Pop'],['scale','Scale'],['wipe','Wipe'],['blur','Blur']];
const EVDIRS=[['up-left','↖'],['up','↑'],['up-right','↗'],['left','←'],null,['right','→'],['down-left','↙'],['down','↓'],['down-right','↘']];
const evOther=ev=>ev.on==='otherChange'||ev.on==='otherEmpty';
function evTitle(e,ev){const o=evOther(ev)?byId(ev.other):null;const on=OR.EV_ON[ev.on]||ev.on;return (evOther(ev)?on.replace('other',o?'“'+o.name+'”':'another layer'):on);}
function evCard(e,ev,i){const play=OR.evPlay(ev),others=page().els.filter(x=>x.id!==e.id&&x.kind!=='group');
 const dirs=ev.fx==='slide'||ev.fx==='wipe';
 return `<div class="evc"><header><span class="n">${i+1}</span><span class="bt" title="${esc(evTitle(e,ev))}">${esc(evTitle(e,ev))}</span>
  <button class="ib" data-cmd="evtest" data-i="${i}" title="Play this event on the canvas" aria-label="Play this event">${ic('play',14)}</button>
  <button class="ib" data-cmd="evdel" data-i="${i}" title="Remove event" aria-label="Remove event">${ic('trash',14)}</button></header>
  <label class="f">Event<select class="in" data-ev="${i}" data-evk="on">${Object.entries(OR.EV_ON).map(([k,l])=>opt(k,ev.on,l)).join('')}</select></label>
  ${evOther(ev)?`<label class="f">Watch layer<select class="in" data-ev="${i}" data-evk="other"><option value="">Choose a layer…</option>${others.map(x=>opt(x.id,ev.other,x.name)).join('')}</select></label>`:''}
  <div class="f">Play<div class="seg">${Object.entries(OR.EV_PLAY).map(([k,l])=>`<button data-cmd="evset" data-i="${i}" data-evk="play" data-v="${k}" aria-pressed="${play===k}">${l}</button>`).join('')}</div></div>
  <div class="f">Transition<div class="evfx">${EVFX.map(([k,l])=>`<button data-cmd="evset" data-i="${i}" data-evk="fx" data-v="${k}" aria-pressed="${(ev.fx||'fade')===k}">${l}</button>`).join('')}</div></div>
  ${dirs?`<div class="evrow"><div class="f">Direction<div class="evdir">${EVDIRS.map(d=>d?`<button data-cmd="evset" data-i="${i}" data-evk="dir" data-v="${d[0]}" aria-pressed="${(ev.dir||'right')===d[0]}" title="${d[0]}"${ev.fx==='wipe'&&d[0].includes('-')?' disabled':''}>${d[1]}</button>`:'<i>●</i>').join('')}</div></div>
   ${ev.fx==='slide'?`<label class="f">Distance (px)<input class="in" type="number" step="10" min="0" data-ev="${i}" data-evk="dist" value="${+ev.dist||0}"></label>`:''}</div>`:''}
  <div class="f3"><label class="f">Duration (s)<input class="in" type="number" step=".05" min=".05" data-ev="${i}" data-evk="dur" value="${r2(+ev.dur||.5)}"></label>
  <label class="f">Delay (s)<input class="in" type="number" step=".05" min="0" data-ev="${i}" data-evk="delay" value="${r2(+ev.delay||0)}"></label>
  <label class="f">Easing<select class="in" data-ev="${i}" data-evk="ease">${Object.entries(EZN).map(([k,l])=>opt(k,ev.ease||'out',l)).join('')}</select></label></div></div>`;}
function animSec(n,more=''){
 if(n>1){const R=rootsOf(sels()).map(byId),cnt=R.reduce((a,e)=>a+(e.events||[]).length,0);
  return sec('an','Animation',`<p class="evnone">Events belong to one layer. Select a single layer to edit its events.${cnt?` The selection has ${cnt} event${cnt>1?'s':''}.`:''}</p>
   <button class="btn evadd" data-cmd="evaddall">+ Fade in when scene starts (all selected)</button>${cnt?'<button class="btn evadd" data-cmd="unanim">Remove all events</button>':''}`);}
 const e=byId(S.sel),L=e.events||[];
 return sec('an','Animation',(L.length?L.map((ev,i)=>evCard(e,ev,i)).join(''):`<p class="evnone">No events yet. Add one to play a transition when the scene starts or ends, or when this layer's data changes.</p>`)
  +`<button class="btn evadd" data-cmd="evadd">+ Add event</button>${more?'<div class="loopx">'+more+'</div>':''}`,L.length?String(L.length):'',`<button class="sadd" data-cmd="evadd" title="Add event" aria-label="Add event">+</button>`);}
// play events on the designer canvas
let evT=0;
function evRun(plan,ghosts){const st=$('#stage');clearTimeout(evT);const len=OR.runPlan(st,plan,ghosts||{});
 if(plan.some(x=>OR.evPlay(x.ev)!=='in'))evT=setTimeout(()=>{if(!T.play)renderStage();},len*1000+120);return len;}
function evTest(e,i){const ev=(e.events||[])[i];if(!ev)return;tlStop(true);renderStage();evRun([{id:e.id,ev}]);}
function evScene(kind){const p=page();const plan=OR.eventPlan(p,null,null,[kind]);if(!plan.length)return 0;renderStage();
 return evRun(kind==='end'?plan.map(x=>({id:x.id,ev:{...x.ev,play:'out'}})):plan);}
const hasEvents=p=>!!(p&&p.els.some(e=>(e.events||[]).length));
function renderIns(){renderFS();const box=$('#ins');if(!box)return;const ss=sels(),t=tnow();
 if(!ss.length){const p=page();box.innerHTML=`<div class="docp"><div class="dr"><span class="dl">Scene</span><input class="in" data-pg="name" value="${esc(p.name)}" aria-label="Scene name"></div><div class="dr"><span class="dl">Size</span><button class="btn dsz" data-cmd="canvas" title="Document setup">${S.cw} × ${S.ch}</button></div></div>`;return;}
 if(ss.length>1){const all=ss.map(byId),roots=rootsOf(ss),b=unionBox(roots),same=k=>all.every(x=>x[k]===all[0][k])?all[0][k]:'';
  box.innerHTML=`<div class="ihd">${kic('group')}<b style="flex:1;font-size:13px">${ss.length} layers selected</b></div>`+
  sec('tf','Transform',`<div class="f2">${numi('m.X','X',b.x)}${numi('m.Y','Y',b.y)}</div><div class="f2">${numi('m.W','W',b.w,{min:1})}${numi('m.H','H',b.h,{min:1})}</div><div class="f2">${numi('m.R','↻',same('rot'),{ph:'Mixed',suf:'°',tip:'Rotate'})}${numi('m.O','◐',same('op')===''?'':same('op')*100,{min:0,max:100,ph:'Mixed',suf:'%',tip:'Opacity'})}</div>`)+
  animSec(roots.length);return;}
 const e=byId(S.sel),an=hasAnim(e),pos=an?aval(e,'pos',t):[0,0],X=e.x+pos[0],Y=e.y+pos[1],R=(+e.rot||0)+(an?aval(e,'ro',t):0),SC=(e.sx??1)*(an?aval(e,'sc',t):1)*100,OP=e.op*(an?aval(e,'op',t):1)*100;
 let h=`<div class="ihd">${kic(e.shape==='ellipse'&&e.kind==='panel'?'ellipse':e.kind)}<input class="in nmin" data-k="name" value="${esc(e.name)}" aria-label="Layer name"><button class="itg" data-cmd="vis" aria-pressed="${e.vis}" title="${e.vis?'Hide':'Show'}">${e.vis?IC.eye:IC.eyeOff}</button><button class="itg" data-cmd="lock" aria-pressed="${e.lock}" title="${e.lock?'Unlock':'Lock'}">${e.lock?IC.lock:IC.unlock}</button></div>`;
 h+=sec('tf','Transform',`<div class="f2">${numi('X','X',X)}${numi('Y','Y',Y)}</div>
  <div class="f2l">${numi('W','W',e.w,{min:1})}${numi('H','H',e.h,{min:1})}<button class="sbtn${S.lockWH?' on':''}" data-cmd="lockwh" title="Keep proportions" aria-pressed="${!!S.lockWH}">${IC.link}</button></div>
  <div class="f2">${numi('R','↻',R,{suf:'°',tip:'Rotate'})}${numi('S','⤢',SC,{min:1,suf:'%',tip:'Scale'})}</div>`);
 const opF=numi('O','◐',OP,{min:0,max:100,suf:'%',tip:'Opacity'});let ap='';
 if(!['group','model'].includes(e.kind)&&!(e.kind!=='text'&&e.kind!=='progress'&&e.media!=='solid'))ap+=colorRow(e,'color',e.kind==='text'?'Color':'Fill');
 if(!['group','model'].includes(e.kind)){
  ap=`<div class="f2">${opF}${numi('sw','Stroke',e.sw||0,{min:0,suf:'px'})}</div>`+ap;
  if(e.sw>0)ap+=colorRow(e,'scol','Stroke');}
 if(!ap.startsWith('<div class="f2">'+opF))ap=`<div class="f2">${opF}<span></span></div>`+ap;
 ap+=`<label class="ck"><input type="checkbox" data-k="sh"${e.sh?' checked':''}>Drop shadow</label>`;
 if(e.sh)ap+=`<div class="subx">${colorRow(e,'shc','')}<div class="f2">${numi('shb','Blur',e.shb??12,{min:0,suf:'px'})}${numi('shy','Y',e.shy??4,{suf:'px',tip:'Distance Y'})}</div></div>`;
 if(ap.includes('data-cpick='))ap+='<div class="cpin"></div>';
 h+=sec('ap','Appearance',ap);
 if(e.kind==='text'){const hasT=e.binds.some(b=>b.target==='Text');
  h+=sec('tx','Character',`<label class="f">Text<textarea class="in" data-k="text">${esc(e.text)}</textarea></label>
  <div class="f2"><label class="f">Font<select class="in" data-k="font">${FONTS2.map(f=>opt(f,e.font||'(Default)',f==='(Default)'?'Barlow Condensed (default)':f)).join('')}</select></label><label class="f">Weight<select class="in" data-k="fw">${WEIGHTS.map(([v,l])=>opt(String(v),String(e.fw??700),l)).join('')}</select></label></div>
  <div class="f2">${num('size','Size',e.size,{min:1})}${num('ls','Tracking',e.ls||0,{step:.5})}</div>
  <div class="seg">${[['left','Left'],['center','Center'],['right','Right']].map(([k,l])=>`<button data-cmd="talign" data-v="${k}" aria-pressed="${(e.align||'center')===k}">${l}</button>`).join('')}</div>
  <label class="ck"><input type="checkbox" data-k="up"${e.up?' checked':''}>All caps</label>
  <label class="f">Installed font<input class="in" data-k="fontCustom" value="${esc(e.fontCustom||'')}" placeholder="Font name" spellcheck="false"></label>
  ${e.fontFile?`<p class="lv">Font file: <b>${esc(e.fontFile)}</b>${e.fontOk===false?' (could not be read)':''}</p><button class="btn" data-cmd="rmfont">Remove font file</button>`:`<button class="btn" data-cmd="upfont">Load font file…</button>`}`);}
 if(['panel','image','video'].includes(e.kind)&&e.media!=='solid'){const fit=e.fit||(e.keep?'contain':'fill');
  h+=sec('md',e.media==='video'?'Video':'Image',`
  ${e.media!=='solid'?`<button class="btn" data-cmd="upload">${e.src?'Replace':'Choose'} ${e.media==='video'?'video':'image'}…</button>
  <label class="f">File<input class="in" data-k="asset" value="${esc(e.asset)}" placeholder="${e.binds.some(b=>b.target==='Asset')?'From data':'No file'}" spellcheck="false"></label>
  <div class="f">Scaling<div class="seg">${[['contain','Fit'],['cover','Fill']].map(([k,l])=>`<button data-cmd="fit" data-v="${k}" aria-pressed="${fit===k}">${l}</button>`).join('')}</div></div>
  ${e.media==='video'?`<label class="ck"><input type="checkbox" data-k="loop"${e.loop?' checked':''}>Loop (muted)</label>`:''}`:''}`);}
 if(e.kind==='progress')h+=sec('pb','Bar',`<label class="f">Fill when no data: ${Math.round(e.ufill*100)}%<input type="range" min="0" max="100" data-k="ufill" data-pct value="${Math.round(e.ufill*100)}"></label>`);
 h+=sec('db','Data',e.binds.map((b,i)=>bindCard(e,b,i)).join(''),'',`<button class="sadd" data-cmd="addb" title="Add data" aria-label="Add data">+</button>`);
 h+=animSec(1,`<div class="f2"><label class="ck"><input type="checkbox" data-k="pulse"${e.pulse?' checked':''}>Pulse</label>${e.pulse?num('pc','Cycle (s)',e.pc,{step:.05,min:.05}):'<span></span>'}</div>`);
 const st=box.parentElement.scrollTop;box.innerHTML=h;box.parentElement.scrollTop=st;
 if(e.fontFile&&e.fontUrl&&e.fontOk===undefined){const fam='up'+e.id;new FontFace(fam,`url(${e.fontUrl})`).load().then(ff=>{document.fonts.add(ff);e.fontOk=true;renderStage();}).catch(()=>{e.fontOk=false;});}}
// property edits from the panel
// edits always change the layout; animation comes from presets
const keying=()=>false;
function setProp(e,k,v){const t=tnow();if(!isFinite(v))return;
 if(k==='X'||k==='Y'){const c=aval(e,'pos',t);if(keying(e,'pos'))setKey(e,'pos',t,k==='X'?[v-e.x,c[1]]:[c[0],v-e.y]);else moveBy([e],k==='X'?Math.round(v-e.x-c[0]):0,k==='Y'?Math.round(v-e.y-c[1]):0);}
 else if(k==='W'||k==='H'){v=Math.max(1,v);const b0={x:e.x,y:e.y,w:e.w,h:e.h};let w=k==='W'?v:e.w,h=k==='H'?v:e.h;if(S.lockWH){if(k==='W')h=e.h*v/e.w;else w=e.w*v/e.h;}
  if(e.kind==='group')scaleSet(snapItems([e]),b0,{x:e.x,y:e.y,w,h},true);else{e.w=r2(w);e.h=r2(h);}}
 else if(k==='R'){if(keying(e,'ro'))setKey(e,'ro',t,v-(+e.rot||0));else e.rot=r2(v-aval(e,'ro',t));}
 else if(k==='S'){const s=Math.max(.01,v/100);if(keying(e,'sc'))setKey(e,'sc',t,s/(e.sx||1));else{const a=aval(e,'sc',t)||1;e.sx=e.sy=r2(s/a);}}
 else if(k==='O'){const o=Math.max(0,Math.min(100,v))/100;if(keying(e,'op')){if(!e.op)e.op=1;setKey(e,'op',t,o/e.op);}else{const a=aval(e,'op',t);e.op=a>0?Math.min(1,o/a):o;}}}
function setMulti(k,v){const ss=sels().map(byId),roots=rootsOf(sels());if(!isFinite(v))return;const b=unionBox(roots);
 if(k==='X'||k==='Y')moveBy(roots,k==='X'?Math.round(v-b.x):0,k==='Y'?Math.round(v-b.y):0);
 else if(k==='W'||k==='H')scaleSet(snapItems(roots),b,{x:b.x,y:b.y,w:k==='W'?Math.max(1,v):b.w,h:k==='H'?Math.max(1,v):b.h},true);
 else if(k==='R')ss.forEach(e=>e.rot=v);else if(k==='O')ss.forEach(e=>e.op=Math.max(0,Math.min(100,v))/100);}
const SLIDES=['left','right','top','bottom'];
function animEl(e,i,kind,a){const st=rt(Math.max(0,+a.start||0)+i*(+a.stag||0)),du=Math.max(.05,+a.dur||.5),en=rt(st+du),ez=a.ease||'out',d=+a.dist||0;
  const K=(pp,list)=>{dropProp(e,pp);list.forEach(([t,v])=>setKey(e,pp,t,v));const ks=kfs(e,pp);ks.forEach((k,j)=>k.e=j<ks.length-1?ez:'linear');};
  const fade=()=>K('op',[[st,0],[en,1]]);
  if(kind==='fade')fade();
  else if(['left','right','top','bottom'].includes(kind)){const v={left:[-d,0],right:[d,0],top:[0,-d],bottom:[0,d]}[kind];K('pos',[[st,v],[en,[0,0]]]);fade();}
  else if(kind==='scale'){K('sc',[[st,.6],[en,1]]);fade();}
  else if(kind==='pop'){K('sc',[[st,0],[rt(st+du*.7),1.12],[en,1]]);K('op',[[st,0],[rt(st+du*.3),1]]);}
  e.an={k:kind,start:+a.start||0,dur:du,stag:+a.stag||0,dist:d,ease:ez};return en;}
function applyPreset(kind){const roots=rootsOf(sels());if(!roots.length){toast('Select layers to animate.');return;}const p=page();let end=0;
 mutate(()=>{roots.forEach((e,i)=>{end=Math.max(end,animEl(e,i,kind,S.ap));});},`Animation: ${PRESETS.find(x=>x[0]===kind)[2]}`);
 tlStop(true);tlPlay(0);}
// timing edits redo the layers' own preset right away
function retime(key,v){const roots=rootsOf(sels()),p=page();let end=0;if(!roots.some(e=>e.an))return false;
 roots.forEach((e,i)=>{if(e.an)end=Math.max(end,animEl(e,i,e.an.k,{...e.an,[key]:v}));});return true;}
function unanim(){const ss=sels().map(byId);if(!ss.some(x=>hasAnim(x)||(x.events||[]).length)){toast('The selection has no animation.');return;}mutate(()=>ss.forEach(e=>{e.kf=null;delete e.an;e.events=[];}),'Animation removed');}
function frame(){applyAnim($('#stage'),page(),tnow());renderOverlay();}
function setTime(t){const d=pdur(page());t=Math.max(0,Math.min(d,t));T.t=Math.abs(t-d)<1e-4?null:t;frame();}
function tlPlay(from){if(T.play){tlStop();return;}const d=pdur(page());if(!anyAnim(page())){if(hasEvents(page())){const n=evScene('start');if(!n)toast('No “scene starts” events in this scene. Use ▶ on an event to test it.');return;}toast('No animation in this scene');return;}if(from==null||from===0)evScene('start');
 let t0=from??tnow();if(t0>=d-1e-3)t0=0;commitText();T.play=true;T.from=t0;T.start=performance.now();syncPlay();
 const tick=now=>{if(!T.play)return;let t=T.from+(now-T.start)/1000;if(t>=d){if(T.loop){T.from=0;T.start=now;t=0;}else{T.t=null;tlStop();return;}}T.t=t;frame();T.raf=requestAnimationFrame(tick);};T.raf=requestAnimationFrame(tick);}
function tlStop(quiet){const was=T.play;T.play=false;cancelAnimationFrame(T.raf);syncPlay();if(was&&!quiet){frame();renderIns();}}
// ---------- menus ----------
const MENUS={file:[['New scene…','','newscene'],['-'],['Save','Ctrl+S','save'],['Open…','Ctrl+O','open'],['Export…','Ctrl+E','export'],['-'],['Preview with File…','','snapfile'],['-'],['Revert','','revert']],
 edit:[['Undo','Ctrl+Z','undo'],['Redo','Ctrl+Shift+Z','redo'],['-'],['Cut','Ctrl+X','cut'],['Copy','Ctrl+C','copy'],['Paste','Ctrl+V','paste'],['Duplicate','Ctrl+J','dup'],['Delete','Del','del'],['-'],['Select all','Ctrl+A','all'],['Deselect','Ctrl+D','none']],
 select:[['All','Ctrl+A','all'],['Deselect','Ctrl+D','none'],['Inverse','Ctrl+Shift+I','sinv']],
 object:[['Group','Ctrl+G','group'],['Ungroup','Ctrl+Shift+G','ungroup'],['-'],['Bring to front','Ctrl+Shift+]','front'],['Bring forward','Ctrl+]','fwd'],['Send backward','Ctrl+[','back'],['Send to back','Ctrl+Shift+[','toback'],['-'],['Hide / show','Ctrl+,','tvis'],['Lock / unlock','Ctrl+/','tlock'],['-'],['Remove animation','','unanim']],
 anim:[['Play animation','Space','play'],['Remove animation from selection','','unanim']],
 view:[['Preview','Tab','hide'],['Play animation','Space','play'],['-'],['Zoom in','Ctrl++','zin'],['Zoom out','Ctrl+−','zout'],['Fit on screen','Ctrl+0','fit'],['Actual size','Ctrl+1','z100'],['-'],['Smart guides','Ctrl+U','snap']],
 window:[['Layers','F7','wlayers'],['-'],['Reset Essentials','','reset']],
 help:[['Keyboard shortcuts…','?','keys'],['Quick start','','quick']]};
function openMenu(btn){const m=$('#tmenu'),k=btn.dataset.tm;if(m.dataset.k===k&&m.style.display!=='none'){closeMenu();return;}const n=sels().length;
 const dis={undo:!S.hist.length,redo:!S.fut.length,cut:!n,copy:!n,dup:!n,del:!n,paste:false,none:!n,group:!n,ungroup:!sels().some(id=>byId(id).kind==='group'),front:!n,fwd:!n,back:!n,toback:!n,tvis:!n,tlock:!n,unanim:!n,revert:!S.dirty,'':true};
 const chk={snap:UI.snap,grid:UI.grid,safe:UI.safe,rulers:UI.rulers,guides:UI.guides,wlayers:UI.lp==='layers'};
 m.innerHTML=MENUS[k].map(([l,s,c])=>l==='-'?'<hr>':`<button role="menuitem" data-cmd="${c}"${dis[c]?' disabled':''}><span>${c in chk?(chk[c]?'✓ ':'   '):''}${esc(l)}</span><kbd>${s}</kbd></button>`).join('');
 const r=btn.getBoundingClientRect();m.style.left=r.left+'px';m.style.top=r.bottom+2+'px';m.style.display='block';m.dataset.k=k;document.querySelectorAll('[data-tm]').forEach(b=>b.setAttribute('aria-expanded',b===btn));}
function popAt(items,x,y){const m=$('#tmenu');m.innerHTML=items.map(([l,c,on])=>l==='-'?'<hr>':`<button role="menuitem" data-cmd="${c}"><span>${on?'✓ ':'   '}${esc(l)}</span><kbd></kbd></button>`).join('');m.style.left=Math.min(x,innerWidth-250)+'px';m.style.top=Math.min(y,innerHeight-240)+'px';m.style.display='block';m.dataset.k='ctx';const r=m.getBoundingClientRect();if(r.bottom>innerHeight-4)m.style.top=Math.max(4,innerHeight-4-r.height)+'px';}
function closeMenu(){$('#tmenu').style.display='none';$('#tmenu').dataset.k='';document.querySelectorAll('[data-tm]').forEach(b=>b.setAttribute('aria-expanded',false));}
function showKeys(quick){const K=quick?[['Draw','U rectangle · T text · drop files to place'],['Select','Click = group · double-click = go inside · Ctrl+click = one layer'],['Move','Drag · arrows nudge 1 px · Shift+arrows 10 px · Alt+drag copies'],['Resize','Drag handles · Shift keeps proportions · Alt from center'],['Animate','Properties › Animation › pick a preset · Space previews'],['Preview','Tab: see the scene as it will look on air · Esc returns']]:
 [['Tools'],['V','Move'],['U / M','Rectangle'],['O','Ellipse'],['T','Text'],['Ctrl+Shift+P','Place image / video'],['H / hold Space','Hand (pan)'],['Z','Zoom'],
  ['Select'],['Click','Select (group or layer, see Auto-select)'],['Double-click','Go inside a group'],['Ctrl+click','Select one layer'],['Shift+click','Add to selection'],['Ctrl+A','Select all'],['Ctrl+D','Deselect'],['Ctrl+Shift+I','Inverse'],['Esc','Deselect'],
  ['Move & resize'],['Drag','Move'],['Alt+drag','Copy'],['Arrows','Nudge 1 px'],['Shift+arrows','Nudge 10 px'],['Hold Ctrl while dragging','Ignore smart guides'],['Shift+drag handle','Keep proportions'],['Alt+drag handle','Resize from center'],
  ['Edit'],['Ctrl+Z','Undo'],['Ctrl+Shift+Z / Ctrl+Y','Redo'],['Ctrl+C','Copy'],['Ctrl+X','Cut'],['Ctrl+V','Paste (layers, or images from other apps)'],['Ctrl+J','Duplicate'],['Del','Delete'],
  ['Layer'],['Ctrl+G','Group'],['Ctrl+Shift+G','Ungroup'],['Ctrl+]','Bring forward'],['Ctrl+[','Send backward'],['Ctrl+Shift+]','Bring to front'],['Ctrl+Shift+[','Send to back'],['Ctrl+,','Hide / show'],['Ctrl+/','Lock / unlock'],['F7','Layers'],
  ['View'],['Ctrl + / −','Zoom in / out'],['Ctrl+scroll','Zoom at pointer'],['Ctrl+0','Fit on screen'],['Ctrl+1','Actual size'],['Ctrl+U','Smart guides on / off'],
  ['Preview & file'],['Tab / F1','Preview on / off'],['Space (tap)','Play animation'],['Ctrl+S','Save'],['Ctrl+O','Open'],['Ctrl+E','Export'],['Drop files','Place on the canvas']];
 const d=document.createElement('div');d.className='modal';d.innerHTML=`<div role="dialog" aria-modal="true" aria-label="${quick?'Quick start':'Keyboard shortcuts'}"><div style="display:flex;align-items:center"><h2 style="flex:1">${quick?'Quick start':'Keyboard shortcuts'}</h2><button class="ib" data-x title="Close">${ic('x',16)}</button></div>${quick?`<div class="keys" style="margin-top:12px">${K.map(([k,v])=>`<kbd style="justify-self:start">${esc(k)}</kbd><span>${esc(v)}</span>`).join('')}</div>`:`<div class="kgrp">${K.reduce((h,[k,v])=>v===undefined?h+(h?'</div></section>':'')+`<section><h3>${esc(k)}</h3><div class="keys">`:h+`<kbd>${esc(k)}</kbd><span>${esc(v)}</span>`,'')}</div></section></div>`}</div>`;
 d.onclick=ev=>{if(ev.target===d||ev.target.closest('[data-x]'))d.remove();};d.onkeydown=ev=>{if(ev.key==='Escape')d.remove();};document.body.appendChild(d);d.querySelector('[data-x]').focus();}
// ---------- commands ----------
function run(c,el){if(c&&c.startsWith('tpl:')){useTemplate(c.slice(4));return;}if(c==='tplbrowse'){browseTemplates();return;}const e=S.sel&&byId(S.sel);
 switch(c){
  case 'save':save();break;case 'saveas':download('rov-overlay-project.json',JSON.stringify(projectObj(),null,1));toast('Project downloaded as rov-overlay-project.json');break;
  case 'open':pickFiles('.json,application/json').then(async([f])=>{if(!f)return;try{loadProject(JSON.parse(await f.text()));applyData(true);T.t=null;renderAll();S.setDirty=true;renderTop();toast(`Opened ${f.name}. Save to keep it as the project.`);log('Opened project '+f.name);}catch(er){toast('Cannot open: '+er.message);log('Open project: '+er.message,'error');}});break;
  case 'place':pickFiles(MEDIA_ACCEPT,{multiple:true}).then(fs=>placeFiles(fs.filter(isMedia),viewCenter()));break;case 'paste':if(S.clip)paste();else clipPaste();break;
  case 'revert':if(!S.dirty)break;mutate(()=>{S.pages=JSON.parse(S.saved);if(!S.pages.find(p=>p.id===S.cur))S.cur=S.pages[0].id;S.sel=null;S.extra=[];},'Reverted to the last save.');break;
  case 'undo':undo();break;case 'redo':redo();break;case 'cut':copySel(true);break;case 'copy':copySel(false);break;case 'dup':dupSel();break;case 'del':delSel();break;
  case 'all':selectSet(page().els.filter(x=>!x.parent).map(x=>x.id));break;case 'none':selectSet([]);break;
  case 'group':groupSel();break;case 'ungroup':ungroupSel();break;case 'front':case 'fwd':case 'back':case 'toback':zOrder(c);break;
  case 'tvis':{const l=sels().map(byId);const v=!l.every(x=>x.vis);mutate(()=>l.forEach(x=>x.vis=v));break;}
  case 'tlock':{const l=sels().map(byId);const v=!l.every(x=>x.lock);mutate(()=>l.forEach(x=>x.lock=v));break;}
  case 'play':tlPlay();break;
  case 'unanim':unanim();break;
  case 'evadd':if(e)mutate(()=>{e.events=[...(e.events||[]),OR.newEvent((e.events||[]).length?'change':'start')];},'Event added');break;
  case 'evaddall':mutate(()=>rootsOf(sels()).map(byId).forEach(x=>{x.events=[...(x.events||[]),OR.newEvent('start')];}),'Fade in added to the selection');break;
  case 'evdel':if(e)mutate(()=>{e.events.splice(+el.dataset.i,1);},'Event removed');break;
  case 'evtest':if(e)evTest(e,+el.dataset.i);break;
  case 'evset':if(e){const ev=e.events[+el.dataset.i];if(ev){mutate(()=>{ev[el.dataset.evk]=el.dataset.v;if(el.dataset.evk==='fx'&&ev.fx==='wipe'&&String(ev.dir).includes('-'))ev.dir='right';});if(el.dataset.evk!=='play')evTest(byId(S.sel),+el.dataset.i);}}break;case 'export':exportLayout();break;case 'canvas':canvasDialog();break;case 'snapfile':loadSnapFile();break;case 'dfile':stopFile();break;
  case 'zin':zoomAt(1.25);break;case 'zout':zoomAt(1/1.25);break;case 'fit':V.fit=true;layoutStage();renderOpts();break;case 'z100':zoomTo(1);break;
  case 'shape':if(e)mutate(()=>e.shape=el.dataset.v||'');break;case 'grid':UI.grid=!UI.grid;keepUI();renderOverlay();renderOpts();renderIns();break;case 'safe':UI.safe=!UI.safe;keepUI();renderOverlay();renderOpts();renderIns();break;case 'rulers':UI.rulers=!UI.rulers;keepUI();applyPanels();layoutStage();renderIns();break;case 'guides':UI.guides=!UI.guides;keepUI();applyPanels();renderOverlay();renderIns();break;case 'clrguides':if(gds().v.length+gds().h.length)mutate(()=>{page().guides={v:[],h:[]};},'Guides cleared');break;case 'lockgd':break;case 'pgnew':$('#addPage').click();break;case 'pgdup':$('#copyPage').click();break;case 'pgdel':$('#delPage').click();break;case 'pgren':{const t=document.querySelector(`.dtabs [data-page="${S.cur}"]`);if(t)t.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));break;}case 'reset':Object.assign(UI,{lw:250,rw:300,pp:56});keepUI();applyPanels();V.fit=true;layoutStage();break;case 'wlayers':setLP('layers');break;case 'sinv':{const top=page().els.filter(x=>!x.parent&&!sels().includes(x.id)).map(x=>x.id);selectSet(top);break;}case 'lpl':setLP('layers');break;
  case 'snap':UI.snap=!UI.snap;keepUI();renderOpts();renderIns();toast(UI.snap?'Smart guides on':'Smart guides off');break;
  case 'hide':setClean(true);break;
  case 'keys':showKeys(false);break;case 'quick':showKeys(true);break;case 'newscene':browseTemplates();break;
  case 'vis':mutate(()=>e.vis=!e.vis);break;case 'lock':mutate(()=>e.lock=!e.lock);break;
  case 'lockwh':S.lockWH=!S.lockWH;renderIns();break;
  case 'talign':mutate(()=>e.align=el.dataset.v);break;
  case 'media':mutate(()=>{e.media=el.dataset.m;});break;
  case 'fitm':mutate(()=>{e.fit=el.dataset.v;e.keep=el.dataset.v==='contain';});break;
  case 'upload':fileMode=e.kind==='model'?'model':'media';$('#file').accept=acceptFor(e.kind);$('#file').click();break;
  case 'upfont':fileMode='font';$('#file').accept='.ttf,.otf';$('#file').click();break;
  case 'rmfont':mutate(()=>{e.fontFile='';e.fontUrl='';e.fontOk=undefined;});break;
  case 'addb':mutate(()=>e.binds.push(NB(e.kind==='text'?'Text':e.kind==='progress'?'Fill':['image','video','model'].includes(e.kind)?'Asset':'Visible',e.kind==='text'?'player.name':e.kind==='progress'?'draft.seconds_remaining':'player.hero')));break;
  case 'rmb':mutate(()=>e.binds.splice(+el.dataset.i,1),'Binding removed');break;}}
function setClean(on){S.clean=on;document.body.classList.toggle('clean',on);commitText();tlStop(true);T.t=null;V.fit=true;layoutStage();renderStage();if(on){renderPvBar();renderDataSel();setTimeout(pvReplay,80);}}
// ---------- top bar ----------
function renderTop(){const dd=S.dirty||S.setDirty;const sb=$('#saveBtn');sb.className='btn'+(dd?' pri dirty':' done');sb.textContent=dd?'Save':'Saved';sb.title=dd?'Save (Ctrl+S) · unsaved changes':'All changes saved';renderPill();
 $('#docTxt').innerHTML=S.tab==='layouts'?`<b>${esc(page().name)}</b> · ${S.cw}×${S.ch}`:'';}
function renderAll(){if(S.tab!=='layouts'){renderTop();return;}renderTools();renderOpts();renderPages();renderTree();layoutStage();renderStage();renderIns();renderTop();}
// ---------- events: top bar, menus, tools, options ----------
document.querySelectorAll('[data-tm]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();openMenu(b);});
$('#tmenu').onclick=ev=>{const b=ev.target.closest('[data-cmd]');if(!b||b.disabled)return;const k=$('#tmenu').dataset.k;closeMenu();if(k==='ctx')ctxCmd(b.dataset.cmd);else run(b.dataset.cmd,b);};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#tmenu')&&!e.target.closest('[data-tm]'))closeMenu();});
$('#saveBtn').onclick=save;$('#pvBtn').onclick=()=>setClean(true);$('#pvExit').onclick=()=>setClean(false);
$('#tools').onclick=ev=>{const b=ev.target.closest('[data-tool]');if(b)setTool(b.dataset.tool);};
$('#opts').addEventListener('click',ev=>{const a=ev.target.closest('[data-align]');if(a&&!a.disabled){align(a.dataset.align);return;}const b=ev.target.closest('[data-o]');if(!b)return;const o=b.dataset.o;
 if(o==='auto'){UI.auto=b.dataset.v;keepUI();renderOpts();}else if(o==='zin')zoomAt(1.25);else if(o==='zout')zoomAt(1/1.25);else if(o==='fit'){V.fit=true;layoutStage();renderOpts();}});
$('#opts').addEventListener('keydown',ev=>{if(!ev.target.matches('.zm'))return;if(ev.key==='Enter')ev.target.blur();else if(ev.key==='Escape'){ev.target.value=Math.round(V.z*100)+'%';ev.target.blur();}ev.stopPropagation();});
$('#opts').addEventListener('focusin',ev=>{if(ev.target.matches('.zm'))setTimeout(()=>ev.target.select(),0);});
$('#opts').addEventListener('focusout',ev=>{if(ev.target.matches('.zm'))setTimeout(renderOpts,0);});
$('#opts').addEventListener('change',ev=>{const t=ev.target;if(t.matches('.zm')){const v=parseFloat(t.value);if(v>0)zoomTo(Math.max(2,Math.min(800,v))/100);t.blur();return;}if(t.dataset.o==='snap'){UI.snap=t.checked;keepUI();}else if(t.dataset.o==='grid'||t.dataset.o==='safe'){UI[t.dataset.o]=t.checked;keepUI();renderOverlay();}else if(t.dataset.o==='bg'){UI.bg=t.value;keepUI();layoutStage();}});
// pages
['addPage','copyPage','delPage'].forEach((id,i)=>$('#'+id).innerHTML=ic(['plus','copy','trash'][i],15));
$('#pages').onclick=e=>{const x=e.target.closest('[data-close]');if(x){e.stopPropagation();closePage(x.dataset.close);return;}const pg=e.target.closest('[data-page]');if(pg)openPage(pg.dataset.page);};
// drag a scene tab to change the scene order
{let dragPg=null;const clr=()=>document.querySelectorAll('#pages .pg').forEach(t=>t.classList.remove('dropL','dropR','drag'));
 const side=(t,ev)=>{const r=t.getBoundingClientRect();return ev.clientX<r.left+r.width/2?'L':'R';};
 $('#pages').addEventListener('dragstart',ev=>{const t=ev.target.closest('[data-page]');if(!t)return;dragPg=t.dataset.page;ev.dataTransfer.effectAllowed='move';ev.dataTransfer.setData('text/plain',dragPg);t.classList.add('drag');});
 $('#pages').addEventListener('dragover',ev=>{const t=ev.target.closest('[data-page]');if(!dragPg||!t)return;ev.preventDefault();ev.dataTransfer.dropEffect='move';document.querySelectorAll('#pages .pg').forEach(x=>x.classList.remove('dropL','dropR'));if(t.dataset.page!==dragPg)t.classList.add('drop'+side(t,ev));});
 $('#pages').addEventListener('drop',ev=>{const t=ev.target.closest('[data-page]');if(!dragPg||!t)return;ev.preventDefault();const from=S.pages.findIndex(p=>p.id===dragPg);const [p]=S.pages.splice(from,1);let to=S.pages.findIndex(x=>x.id===t.dataset.page);if(to<0){S.pages.splice(from,0,p);return;}if(side(t,ev)==='R')to++;S.pages.splice(to,0,p);dragPg=null;clr();markDirty();renderPages();});
 $('#pages').addEventListener('dragend',()=>{dragPg=null;clr();});}
$('#pages').addEventListener('auxclick',e=>{const pg=e.target.closest('[data-page]');if(pg&&e.button===1){e.preventDefault();closePage(pg.dataset.page);}});
function closePage(id){const p=S.pages.find(x=>x.id===id);if(!p)return;if(S.pages.length<2){toast('A project needs at least one scene.');return;}mutate(()=>{const i=S.pages.indexOf(p);S.pages.splice(i,1);if(S.cur===id){S.cur=S.pages[Math.max(0,i-1)].id;S.sel=null;S.extra=[];T.t=null;}if(S.program===id)S.program=S.cur;},`Closed “${p.name}”`);}
$('#pages').ondblclick=e=>{const pg=e.target.closest('[data-page]');if(!pg)return;const p=S.pages.find(x=>x.id===pg.dataset.page);const b=pg.querySelector('b');const i=document.createElement('input');i.value=p.name;b.replaceWith(i);i.focus();i.select();
 const done=ok=>{if(ok&&i.value.trim()&&i.value.trim()!==p.name)mutate(()=>p.name=i.value.trim());else renderPages();};i.onkeydown=k=>{if(k.key==='Enter')i.blur();if(k.key==='Escape'){i.onblur=null;renderPages();}};i.onblur=()=>done(true);};
$('#addPage').onclick=()=>browseTemplates();
const addBlank=()=>mutate(()=>{const p={id:'p'+Date.now(),name:'Scene '+(S.pages.length+1),els:[],dur:2};S.pages.push(p);S.cur=p.id;S.sel=null;S.extra=[];T.t=null;},'Scene added');
$('#copyPage').onclick=()=>{const p=page();mutate(()=>{const c=JSON.parse(JSON.stringify(p));c.id='p'+Date.now();c.name=p.name+' copy';const map={};c.els.forEach(x=>{const n='e'+(++uid);map[x.id]=n;x.id=n;});c.els.forEach(x=>{if(x.parent)x.parent=map[x.parent];});S.pages.splice(S.pages.indexOf(p)+1,0,c);S.cur=c.id;S.sel=null;S.extra=[];},`Duplicated “${p.name}”`);};
$('#delPage').onclick=()=>{if(S.pages.length<2){toast('A project needs at least one scene.');return;}const p=page();mutate(()=>{const i=S.pages.indexOf(p);S.pages.splice(i,1);S.cur=S.pages[Math.max(0,i-1)].id;if(S.program===p.id)S.program=S.cur;S.sel=null;S.extra=[];T.t=null;},`Deleted scene “${p.name}”`);};
// layers
['lGroup','lDup','lDel'].forEach((id,i)=>$('#'+id).innerHTML=ic(['folder','copy','trash'][i],15));
$('#lGroup').onclick=groupSel;$('#lDup').onclick=()=>dupSel();$('#lDel').onclick=delSel;
$('#laySearch').oninput=ev=>{layQ=ev.target.value;renderTree();};
$('#tree').addEventListener('click',ev=>{const r=ev.target.closest('[data-id]');if(!r)return;const e=byId(r.dataset.id);S.focusTL=false;
 if(ev.target.closest('[data-vis]')){mutate(()=>e.vis=!e.vis);return;}if(ev.target.closest('[data-lock]')){mutate(()=>e.lock=!e.lock);return;}
 if(ev.target.closest('[data-tog]')){S.open[e.id]=!S.open[e.id];renderTree();return;}
 if(ev.target.closest('[data-jump]')){selectSet([e.id]);S.secOff.db=false;renderIns();requestAnimationFrame(()=>{const d=$('#ins [data-sec="db"]');if(d){d.open=true;d.scrollIntoView({block:'start',behavior:'smooth'});d.classList.add('flash');setTimeout(()=>d.classList.remove('flash'),900);}});return;}
 if(ev.ctrlKey||ev.metaKey)toggleSel(e.id);else if(ev.shiftKey&&lastRow){const ids=layRows().map(x=>x[0].id),a=ids.indexOf(lastRow),b=ids.indexOf(e.id);if(a>=0&&b>=0)selectSet([...sels(),...ids.slice(Math.min(a,b),Math.max(a,b)+1)]);}
 else selectSet([e.id]);lastRow=e.id;});
$('#tree').addEventListener('dblclick',ev=>{const n=ev.target.closest('.nm');const r=ev.target.closest('[data-id]');if(!n||!r)return;const e=byId(r.dataset.id);const i=document.createElement('input');i.className='ren';i.value=e.name;n.replaceWith(i);i.focus();i.select();
 i.onkeydown=k=>{k.stopPropagation();if(k.key==='Enter')i.blur();if(k.key==='Escape'){i.onblur=null;renderTree();}};i.onblur=()=>{const v=i.value.trim();if(v&&v!==e.name)mutate(()=>e.name=v);else renderTree();};});
let dragIds=null;
$('#tree').addEventListener('dragstart',ev=>{const r=ev.target.closest('[data-id]');if(!r)return;const id=r.dataset.id;dragIds=sels().includes(id)?rootsOf(sels()).map(e=>e.id):[id];ev.dataTransfer.effectAllowed='move';ev.dataTransfer.setData('text/plain',id);});
const dzone=(ev,r,e)=>{const b=r.getBoundingClientRect(),y=(ev.clientY-b.top)/b.height;if(e.kind==='group'&&y>.28&&y<.72)return 'into';return y<.5?'before':'after';};
const badDrop=e=>dragIds.some(id=>id===e.id||desc(page().els,id).some(d=>d.id===e.id));
$('#tree').addEventListener('dragover',ev=>{const r=ev.target.closest('[data-id]');if(!r||!dragIds)return;const e=byId(r.dataset.id);document.querySelectorAll('.d-before,.d-after,.d-into').forEach(x=>x.classList.remove('d-before','d-after','d-into'));if(badDrop(e))return;ev.preventDefault();r.classList.add('d-'+dzone(ev,r,e));});
$('#tree').addEventListener('drop',ev=>{ev.preventDefault();const r=ev.target.closest('[data-id]');const ids=dragIds;dragIds=null;document.querySelectorAll('.d-before,.d-after,.d-into').forEach(x=>x.classList.remove('d-before','d-after','d-into'));if(!r||!ids)return;const tg=byId(r.dataset.id);if(ids.some(id=>id===tg.id||desc(page().els,id).some(d=>d.id===tg.id)))return;
 const z=dzone(ev,r,tg);mutate(()=>{moveLayers(ids.map(byId),tg,z);if(z==='into')S.open[tg.id]=true;});});
$('#tree').addEventListener('dragend',()=>{dragIds=null;document.querySelectorAll('.d-before,.d-after,.d-into').forEach(x=>x.classList.remove('d-before','d-after','d-into'));});
// canvas
$('#cv').addEventListener('pointerdown',onCvDown);$('#cv').addEventListener('pointermove',onCvMove);$('#cv').addEventListener('pointerup',onCvUp);$('#cv').addEventListener('pointercancel',()=>{G=null;renderOverlay();});
$('#cv').addEventListener('pointerleave',()=>{if(S.hover&&!G){S.hover=null;renderOverlay();}S.cursor=null;renderStatus();});
$('#cv').addEventListener('dblclick',onCvDbl);
$('#cv').addEventListener('wheel',ev=>{if(S.clean)return;ev.preventDefault();const r=cvRect();if(ev.ctrlKey||ev.metaKey||ev.altKey)zoomAt(Math.exp(-ev.deltaY*.0018),ev.clientX-r.left,ev.clientY-r.top);else{V.x-=ev.shiftKey?ev.deltaY:ev.deltaX;V.y-=ev.shiftKey?0:ev.deltaY;V.fit=false;layoutStage();renderOpts();}},{passive:false});
$('#cv').addEventListener('dragover',ev=>{if([...ev.dataTransfer.items||[]].some(i=>i.kind==='file')){ev.preventDefault();ev.dataTransfer.dropEffect='copy';}});
const acceptFor=k=>k==='image'?MEDIA_ACCEPT.split(',').filter(x=>!/video|mov/.test(x)).join(','):k==='video'?MEDIA_ACCEPT.split(',').filter(x=>/video|mov/.test(x)).join(','):MEDIA_ACCEPT,MEDIA_ACCEPT='image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif,video/mp4,video/quicktime,video/webm,.svg,.mov',isMedia=f=>/^(image|video)\//.test(f.type)||/\.(mov|mp4|webm|png|jpe?g|webp|gif|svg|avif)$/i.test(f.name);
$('#cv').addEventListener('drop',ev=>{const fs=[...ev.dataTransfer.files].filter(isMedia);if(!fs.length)return;ev.preventDefault();placeFiles(fs,toW(ev));});
// drop files anywhere in the window (not only on the canvas)
addEventListener('dragover',ev=>{if(!S.clean&&[...ev.dataTransfer.types].includes('Files')){ev.preventDefault();ev.dataTransfer.dropEffect='copy';}});
addEventListener('drop',ev=>{if(ev.defaultPrevented||![...ev.dataTransfer.types].includes('Files'))return;ev.preventDefault();if(S.clean)return;const fs=[...ev.dataTransfer.files].filter(isMedia);if(fs.length)placeFiles(fs,viewCenter());});
async function natSize(f,vid){const u=URL.createObjectURL(f);try{return await new Promise(ok=>{if(vid){const v=document.createElement('video');v.onloadedmetadata=()=>ok([v.videoWidth,v.videoHeight]);v.onerror=()=>ok([480,270]);v.src=u;}else{const i=new Image();i.onload=()=>ok([i.naturalWidth,i.naturalHeight]);i.onerror=()=>ok([200,200]);i.src=u;}});}finally{setTimeout(()=>URL.revokeObjectURL(u),3000);}}
async function placeFiles(fs,p){if(!fs.length)return;if(S.tab!=='layouts')return;const ids=[];for(let i=0;i<fs.length;i++){const f=fs[i],vid=/^video\//.test(f.type)||/\.(mov|mp4|webm)$/i.test(f.name);let [w,h]=await natSize(f,vid);const k=Math.min(1,800/w,600/h);w=Math.round(w*k)||200;h=Math.round(h*k)||200;
 const e=addEl(vid?'video':'image',{x:Math.round(p.x-w/2+i*20),y:Math.round(p.y-h/2+i*20),w,h},{name:f.lname||f.name.replace(/\.[^.]+$/,''),media:vid?'video':'image',keep:true,fit:'contain'});if(!e)return;ids.push(e.id);
 let u=await uploadFile(f,'assets/media');if(/\.mov$/i.test(f.name)&&u.path){try{u=await convertMov(u.path);}catch(er){log('FFmpeg failed: '+er.message,'error');}}
 const x=byId(e.id);if(x){x.src=u.src;x.asset=u.path||f.name;changed();}}if(ids.length>1)selectSet(ids);renderLP();toast(fs.length>1?`Placed ${fs.length} files`:`Placed ${fs[0].lname||fs[0].name}`);}
$('#file').onchange=ev=>{const f=ev.target.files[0],e=S.sel&&byId(S.sel);ev.target.value='';if(!f||!e)return;
 if(fileMode==='font'){const url=URL.createObjectURL(f),fam='up'+e.id;new FontFace(fam,`url(${url})`).load().then(ff=>{document.fonts.add(ff);e.fontOk=true;renderStage();renderIns();}).catch(()=>{e.fontOk=false;renderIns();toast('That font file could not be read.');});mutate(()=>{e.fontFile=f.name;e.fontUrl=url;e.fontOk=undefined;},'Font applied. Save to keep it.');return;}
 if(fileMode==='model'){mutate(()=>{e.asset=f.name;});return;}
 const vid=/^video\//.test(f.type)||/\.(mov|mp4|webm)$/i.test(f.name);
 uploadFile(f,'assets/media').then(async u=>{let msg=`Placed ${f.name}`;if(/\.mov$/i.test(f.name)&&u.path){try{u=await convertMov(u.path);msg='MOV converted with transparency.';}catch(er){msg='FFmpeg failed: '+er.message;log(msg,'error');}}
  mutate(()=>{e.src=u.src;e.asset=u.path||f.name;e.media=vid?'video':'image';if(e.kind==='panel'&&!e.fit){e.fit='cover';}
   const want=vid?'video':'image';if((e.kind==='image'||e.kind==='video')&&e.kind!==want){const old=e.kind;e.kind=want;if(new RegExp('^'+(old==='video'?'Video':'Image')+' \\d+$').test(e.name))e.name=nextName(want);}},msg);});};
// properties panel
const begin=()=>{if(!pend){snap();pend=true;}};
$('#ins').addEventListener('toggle',ev=>{const d=ev.target;if(d.dataset&&d.dataset.sec)S.secOff[d.dataset.sec]=!d.open;},true);
$('#ins').addEventListener('input',ev=>{const t=ev.target,ss=sels();
 if(t.dataset.pg){const p=page();begin();if(t.dataset.pg==='name'){p.name=t.value;renderPages();renderTop();}return;}
 const k=t.dataset.k;
 if(k&&k.startsWith('ap.')){const key=k.slice(3),v=t.type==='number'?+t.value:t.value;if(t.type==='number'&&isNaN(v))return;S.ap[key]=v;begin();if(retime(key,v)){T.t=null;frame();}return;}
 if(!ss.length)return;
 if(k&&k.startsWith('m.')){if(t.value==='')return;begin();setMulti(k.slice(2),+t.value);renderStage();return;}
 const e=byId(S.sel);
 if(t.dataset.b!==undefined){begin();const bb=e.binds[+t.dataset.b];bb[t.dataset.bk]=t.value===OTHERV?'':t.value;if((t.dataset.bk==='field'||t.dataset.bk==='target')&&(bb.target==='Visible'||bb.rule!=='Value')&&!rulesFor(bb.field).includes(bb.rule))bb.rule=rulesFor(bb.field)[0];if(['field','rule'].includes(t.dataset.bk)&&bb.rule==='Equals'&&ENUMV[bb.field]&&(t.dataset.bk==='field'?!ENUMV[bb.field].some(([v])=>v===bb.cmp):!bb.cmp))bb.cmp=ENUMV[bb.field][0][0];const lv=document.querySelector(`[data-lv="${t.dataset.b}"]`);if(lv)lv.innerHTML=liveText(e,e.binds[+t.dataset.b]);renderStage();return;}
 if(t.dataset.col){begin();e[t.dataset.col]=t.value.toUpperCase();const hx=$(`[data-hex="${t.dataset.col}"]`);if(hx)hx.value=e[t.dataset.col];t.parentElement.style.setProperty('--c',rgba(e[t.dataset.col],e[ALPHA[t.dataset.col]]??1));renderStage();return;}
 if(t.dataset.hex){const m=t.value.trim().match(/^#?([0-9a-f]{6})$/i);if(!m)return;begin();const c=t.dataset.hex;e[c]='#'+m[1].toUpperCase();const ci=$(`[data-cpick="${c}"]`);if(ci)ci.style.setProperty('--c',rgba(e[c],e[ALPHA[c]]??1));renderStage();return;}
 if(t.dataset.alpha){if(t.value==='')return;begin();const a=t.dataset.alpha;e[a]=Math.max(0,Math.min(100,+t.value))/100;const c=Object.keys(ALPHA).find(x=>ALPHA[x]===a);const ci=$(`[data-cpick="${c}"]`);if(ci)ci.style.setProperty('--c',rgba(e[c]||'#FFFFFF',e[a]));renderStage();return;}
 if(!k||k==='font'||k==='fw')return;
 let v=t.type==='checkbox'?t.checked:t.value;if(t.type==='number'||t.type==='range'){if(t.value==='')return;v=+v;}if(t.dataset.pct!==undefined)v=v/100;begin();
 if(['X','Y','W','H','R','S','O'].includes(k)){setProp(e,k,v);if(k==='O')document.querySelectorAll('#ins [data-k="O"]').forEach(x=>{if(x!==t)x.value=Math.round(v);});}
 else e[k]=v;
 if(k==='ufill')t.parentElement.firstChild.textContent=`Fill when no data: ${Math.round(v*100)}%`;
 if(k==='name'){renderTree();}renderStage();});
$('#ins').addEventListener('change',ev=>{const t=ev.target,e=S.sel&&byId(S.sel);pend=false;
 if(e&&(t.dataset.k==='font'||t.dataset.k==='fw')){mutate(()=>e[t.dataset.k]=t.dataset.k==='fw'?+t.value:t.value);return;}
 if(t.dataset.pg==='name'){changed();return;}
 if(t.dataset.k&&t.dataset.k.startsWith('ap.')){changed();return;}
 S.dirty=JSON.stringify(S.pages)!==S.saved;renderTop();renderTree();renderOverlay();
 if(t.dataset.bk&&(['target','rule','field','player','team','custom'].includes(t.dataset.bk)||(t.dataset.bk==='cmp'&&t.tagName==='SELECT')))renderIns();
 if(['pulse','loop','sh','up'].includes(t.dataset.k)||(e&&t.dataset.k==='sw'&&!!$('#ins [data-hex="scol"]')!==(e.sw>0)))renderIns();});
$('#ins').addEventListener('change',ev=>{const t=ev.target;if(t.dataset.ev===undefined)return;const e=S.sel&&byId(S.sel);if(!e||!e.events)return;const x=e.events[+t.dataset.ev];if(!x)return;
 const k=t.dataset.evk;let v=t.value;if(t.type==='number'){v=+v;if(!isFinite(v))return;if(k==='dur')v=Math.max(.05,v);else v=Math.max(0,v);}
 mutate(()=>{x[k]=v;if(k==='on'){x.play=OR.EV_DEF_PLAY[v];if(!evOther(x))x.other='';}});});
$('#ins').addEventListener('contextmenu',ev=>{const fv=ev.target.closest('[data-fav]');if(!fv)return;ev.preventDefault();favRemove(+fv.dataset.fav);if(!favs().length)FAVE=false;renderIns();});
$('#ins').addEventListener('click',ev=>{if(ev.target.closest('summary button')){ev.preventDefault();const d=ev.target.closest('details');if(d&&d.dataset.sec)S.secOff[d.dataset.sec]=false;}},true);
$('#ins').addEventListener('click',ev=>{const pr=ev.target.closest('[data-preset]');if(pr){applyPreset(pr.dataset.preset);return;}
 const al=ev.target.closest('[data-align]');if(al&&!al.disabled){align(al.dataset.align);return;}
 if(ev.target.closest('.favsw')&&S.sel){const e=byId(S.sel);if(favEvent(ev,e.color,c=>mutate(()=>e.color=c)))renderIns();return;}
 const b=ev.target.closest('[data-cmd]');if(!b||b.disabled)return;if(b.dataset.cmd==='fit'){run('fitm',b);return;}ev.preventDefault();run(b.dataset.cmd,b);});
// ---------- colour picker (Photoshop style): one widget, used inline in Properties and as a popover from the toolbar ----------
const CP={el:null,opt:null};
const hex2rgb=h=>{const n=parseInt(String(h||'#FFFFFF').slice(1,7),16)||0;return [n>>16&255,n>>8&255,n&255];};
const rgb2hex=(r,g,b)=>'#'+[r,g,b].map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,'0')).join('').toUpperCase();
function rgb2hsv(r,g,b){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;if(d){h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360;}return [h,mx?d/mx:0,mx];}
function hsv2rgb(h,s,v){const f=n=>{const k=(n+h/60)%6;return (v-v*s*Math.max(0,Math.min(k,4-k,1)))*255;};return [f(5),f(3),f(1)];}
const CP_EYE=`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3z"/></svg>`;
const cpFld=(k,lab,mx,t)=>`<label class="cp-f" title="${t}"><span>${lab}</span><input class="in" type="number" min="0" max="${mx}" data-cp="${k}" aria-label="${t}"></label>`;
const cpHTML=()=>`<div class="cp-main"><div class="cp-sb" title="Hue · Saturation"><b></b><i></i></div><div class="cp-vh" title="Brightness"><i></i></div><div class="cp-va" title="Alpha"><b></b><i></i></div>
 <div class="cp-side"><div class="cp-nc"><span>new</span><div class="cp-swp"><span class="cp-new"></span><button class="cp-cur" title="Back to the original colour" aria-label="Back to the original colour"></button></div><span>current</span></div>${window.EyeDropper?`<button class="ib cp-eye" title="Pick from screen" aria-label="Pick from screen">${CP_EYE}</button>`:''}</div></div>
 <div class="cp-nums">${cpFld('h','H',360,'Hue (°)')}${cpFld('s','S',100,'Saturation (%)')}${cpFld('bv','B',100,'Brightness (%)')}${cpFld('r','R',255,'Red')}${cpFld('g','G',255,'Green')}${cpFld('b','B',255,'Blue')}</div>
 <div class="cp-hexrow"><span>#</span><input class="in" data-cp="hex" spellcheck="false" maxlength="7" aria-label="Hex"><label class="cp-pc"><input class="in" type="number" min="0" max="100" data-cp="a" aria-label="Alpha"><span>%</span></label></div>
 ${favHTML()}`;
// builds the picker inside element d; opt.change(hex,alpha) on every move, opt.commit() when a gesture ends
function cpWidget(d,hex,alpha,opt){const st={h:0,s:0,v:1,a:alpha??1};
 const hexOf=()=>rgb2hex(...hsv2rgb(st.h,st.s,st.v));
 const set=hx=>{const [h,s,v]=rgb2hsv(...hex2rgb(hx));if(s>0&&v>0)st.h=h;st.s=s;st.v=v;};
 set(hex);st.o=opt.orig||{hex:hexOf(),a:st.a};d.innerHTML=cpHTML();
 const paint=()=>{const hx=hexOf(),[r,g,b]=hex2rgb(hx);
  const sb=d.querySelector('.cp-sb'),rad=st.h*Math.PI/180;sb.querySelector('b').style.opacity=1-st.v;Object.assign(sb.querySelector('i').style,{left:50+st.s*50*Math.sin(rad)+'%',top:50-st.s*50*Math.cos(rad)+'%',background:hx});
  const [fr,fg,fb]=hsv2rgb(st.h,st.s,1).map(Math.round),vh=d.querySelector('.cp-vh');vh.style.background=`linear-gradient(to bottom,rgb(${fr},${fg},${fb}),#000)`;vh.querySelector('i').style.top=(1-st.v)*100+'%';
  const al=d.querySelector('.cp-va');al.querySelector('b').style.background=`linear-gradient(to bottom,rgb(${r},${g},${b}),rgba(${r},${g},${b},0))`;al.querySelector('i').style.top=(1-st.a)*100+'%';
  d.querySelector('.cp-new').style.setProperty('--c',`rgba(${r},${g},${b},${st.a})`);
  const [or,og,ob]=hex2rgb(st.o.hex);d.querySelector('.cp-cur').style.setProperty('--c',`rgba(${or},${og},${ob},${st.o.a})`);
  const put=(k,v)=>{const f=d.querySelector(`[data-cp=${k}]`);if(f&&document.activeElement!==f)f.value=v;};
  put('h',Math.round(st.h)%360);put('s',Math.round(st.s*100));put('bv',Math.round(st.v*100));put('r',r);put('g',g);put('b',b);put('hex',hx.slice(1));put('a',Math.round(st.a*100));};
 const emit=()=>opt.change(hexOf(),st.a),commit=()=>{if(opt.commit)opt.commit();};
 const drag=(sel,fn)=>{const z=d.querySelector(sel);z.addEventListener('pointerdown',ev=>{ev.preventDefault();try{z.setPointerCapture(ev.pointerId);}catch(_){}
  const mv=e=>{const bx=z.getBoundingClientRect();fn(Math.max(0,Math.min(1,(e.clientX-bx.left)/bx.width)),Math.max(0,Math.min(1,(e.clientY-bx.top)/bx.height)));paint();emit();};
  mv(ev);z.onpointermove=mv;z.onpointerup=z.onpointercancel=()=>{z.onpointermove=null;z.onpointerup=z.onpointercancel=null;commit();};});};
 drag('.cp-sb',(x,y)=>{const dx=x-.5,dy=y-.5;st.s=Math.min(1,Math.hypot(dx,dy)*2);if(st.s>0.001)st.h=(Math.atan2(dx,-dy)*180/Math.PI+360)%360;if(st.v<0.05)st.v=1;});drag('.cp-vh',(x,y)=>{st.v=1-y;});drag('.cp-va',(x,y)=>{st.a=Math.round((1-y)*100)/100;});
 d.addEventListener('input',ev=>{const t=ev.target,k=t.dataset.cp;if(!k)return;
  if(k==='hex'){const m=t.value.trim().match(/^#?([0-9a-f]{6})$/i);if(!m)return;set('#'+m[1]);}
  else{if(t.value==='')return;const v=+t.value;
   if(k==='a')st.a=Math.max(0,Math.min(100,v))/100;else if(k==='h')st.h=Math.max(0,Math.min(360,v))%360;
   else if(k==='s'||k==='bv')st[k==='s'?'s':'v']=Math.max(0,Math.min(100,v))/100;
   else{const q=c=>+d.querySelector(`[data-cp=${c}]`).value||0;set(rgb2hex(q('r'),q('g'),q('b')));}}
  paint();emit();});
 d.addEventListener('change',ev=>{if(ev.target.dataset.cp)commit();});
 const favRe=()=>{const o=d.querySelector('.favsw');if(o)o.outerHTML=favHTML();if(opt.favChanged)opt.favChanged();};
 d.addEventListener('contextmenu',ev=>{const fv=ev.target.closest('[data-fav]');if(!fv)return;ev.preventDefault();ev.stopPropagation();favRemove(+fv.dataset.fav);if(!favs().length)FAVE=false;favRe();});
 d.addEventListener('click',async ev=>{if(ev.target.closest('.favsw')){if(favEvent(ev,hexOf(),c=>{set(c);paint();emit();commit();}))favRe();return;}
  if(ev.target.closest('.cp-cur')){set(st.o.hex);st.a=st.o.a;paint();emit();commit();return;}
  if(ev.target.closest('.cp-eye')){try{const res=await new EyeDropper().open();const v=res.sRGBHex;set(/^#/.test(v)?v:rgb2hex(...(v.match(/\d+/g)||[255,255,255]).map(Number)));paint();emit();commit();}catch(_){}}});
 paint();
 return {set:(hx,al)=>{set(hx);if(al!=null)st.a=al;paint();},hex:hexOf};}
function cpOutside(ev){if(CP.el&&!CP.el.contains(ev.target)&&!(CP.opt&&CP.opt.anchor.contains(ev.target)))closeColor();}
function closeColor(){if(!CP.el)return;CP.el.remove();CP.el=null;document.removeEventListener('pointerdown',cpOutside,true);const o=CP.opt;CP.opt=null;if(o&&o.done)o.done();}
function openColor(anchor,hex,alpha,opt){if(CP.el&&CP.opt&&CP.opt.anchor===anchor){closeColor();return;}closeColor();
 CP.opt={...opt,anchor};const d=document.createElement('div');d.className='cpop ps';d.setAttribute('role','dialog');d.setAttribute('aria-label','Colour');
 document.body.appendChild(d);CP.el=d;cpWidget(d,hex,alpha,{change:opt.change,favChanged:()=>{if(S.sel)renderIns();}});
 const r=anchor.getBoundingClientRect(),W=d.offsetWidth,H=d.offsetHeight;let x=r.left-W-10;if(x<8)x=Math.min(innerWidth-W-8,r.right+10);
 d.style.left=Math.max(8,x)+'px';d.style.top=Math.max(8,Math.min(r.top-8,innerHeight-H-8))+'px';
 d.addEventListener('keydown',ev=>{if(ev.key==='Escape'||ev.key==='Enter'){ev.preventDefault();ev.stopPropagation();const a=CP.opt&&CP.opt.anchor;closeColor();if(a)a.focus();}});
 setTimeout(()=>document.addEventListener('pointerdown',cpOutside,true));}
// inline picker in Properties › Appearance: always open, edits the colour chosen in its tabs (Fill / Stroke / Shadow)
let CPK='color',CPI=null,CPO=null,CPOPEN=false,CPSEL=null;
const cpLab=(k,e)=>k==='color'?(e.kind==='text'?'Color':'Fill'):k==='scol'?'Stroke':k==='shc'?'Shadow':k;
function mountInlineCP(){CPI=null;const box=$('#ins .cpin');if(!box||!S.sel)return;const e=byId(S.sel);if(!e)return;
 const ks=[...$('#ins').querySelectorAll('[data-cpick]')].map(b=>b.dataset.cpick);if(!ks.length){box.remove();return;}
 if(S.sel!==CPSEL){CPSEL=S.sel;CPOPEN=false;}
 if(!CPOPEN||!ks.includes(CPK)){CPOPEN=false;box.hidden=true;box.innerHTML='';$('#ins').querySelectorAll('[data-cpick]').forEach(b=>{b.classList.remove('on');b.setAttribute('aria-expanded','false');});return;}
 box.hidden=false;
 if(!ks.includes(CPK))CPK=ks[0];const k=CPK,a=ALPHA[k];
 $('#ins').querySelectorAll('[data-cpick]').forEach(b=>{b.classList.toggle('on',b.dataset.cpick===k);b.setAttribute('aria-expanded',String(b.dataset.cpick===k));});
 box.innerHTML=(ks.length>1?`<div class="cpk" role="tablist">${ks.map(x=>`<button type="button" role="tab" data-cpk="${x}" aria-selected="${x===k}" class="${x===k?'on':''}">${cpLab(x,e)}</button>`).join('')}</div>`:'')+'<div class="cpw"></div>';
 const sw=$(`#ins [data-cpick="${k}"]`),oid=S.sel+'|'+k;if(!CPO||CPO.id!==oid)CPO={id:oid,hex:String(e[k]||'#FFFFFF').toUpperCase(),a:e[a]??1};
 CPI=cpWidget(box.querySelector('.cpw'),e[k]||'#FFFFFF',e[a]??1,{orig:CPO,
  change:(hx,al)=>{begin();e[k]=hx;e[a]=al;const hi=$(`#ins [data-hex="${k}"]`);if(hi)hi.value=hx;const ai=$(`#ins [data-alpha="${a}"]`);if(ai)ai.value=Math.round(al*100);if(sw)sw.style.setProperty('--c',rgba(hx,al));renderStage();renderFS();},
  commit:()=>{pend=false;S.dirty=JSON.stringify(S.pages)!==S.saved;renderTop();renderTree();},
  favChanged:()=>{}});
 CPI.k=k;
 if(!box.dataset.w){box.dataset.w=1;
  box.addEventListener('click',ev=>{const t=ev.target.closest('[data-cpk]');if(t){CPK=t.dataset.cpk;mountInlineCP();}ev.stopPropagation();});
  ['input','change','contextmenu'].forEach(n=>box.addEventListener(n,ev=>ev.stopPropagation()));}}
{const _ri=renderIns;renderIns=function(){_ri();mountInlineCP();};}
// Esc closes the open colour picker first (before Esc deselects the layer)
addEventListener('keydown',ev=>{if(ev.key!=='Escape'||!CPOPEN||document.querySelector('.modal'))return;ev.preventDefault();ev.stopImmediatePropagation();CPOPEN=false;mountInlineCP();},true);
// colour chips in Properties: pick which colour the inline picker edits (popover only if there is no inline picker)
$('#ins').addEventListener('click',ev=>{const b=ev.target.closest('[data-cpick]');if(!b||!S.sel)return;const e=byId(S.sel);if(!e)return;const k=b.dataset.cpick,a=ALPHA[k];
 if($('#ins .cpin')){if(CPOPEN&&CPK===k)CPOPEN=false;else{CPOPEN=true;CPK=k;}mountInlineCP();return;}
 openColor(b,e[k]||'#FFFFFF',e[a]??1,{change:(hx,al)=>{begin();e[k]=hx;e[a]=al;const hi=$(`#ins [data-hex="${k}"]`);if(hi)hi.value=hx;const ai=$(`#ins [data-alpha="${a}"]`);if(ai)ai.value=Math.round(al*100);b.style.setProperty('--c',rgba(hx,al));renderStage();renderFS();},
  done:()=>{pend=false;S.dirty=JSON.stringify(S.pages)!==S.saved;renderTop();renderTree();}});});
// typing in the hex / % boxes of a colour row keeps the inline picker in step
$('#ins').addEventListener('input',ev=>{const t=ev.target;if(!CPI||(t.dataset.hex!==CPI.k&&t.dataset.alpha!==ALPHA[CPI.k]))return;
 setTimeout(()=>{const e=S.sel&&byId(S.sel);if(e&&CPI)CPI.set(e[CPI.k]||'#FFFFFF',e[ALPHA[CPI.k]]??1);});});
// scrubby number labels (drag the label left / right, like Adobe)
document.addEventListener('pointerdown',ev=>{const s=ev.target.closest('span.sc');if(!s||ev.target.closest('button'))return;const inp=s.parentElement.querySelector('input');if(!inp||inp.disabled)return;ev.preventDefault();
 const x0=ev.clientX,v0=+inp.value||0,step=+inp.step||1;let moved=false;s.setPointerCapture(ev.pointerId);
 const mv=e=>{const d=Math.round((e.clientX-x0)/2);if(!d&&!moved)return;moved=true;let v=v0+d*step*(e.shiftKey?10:1);if(inp.min!=='')v=Math.max(+inp.min,v);if(inp.max!=='')v=Math.min(+inp.max,v);inp.value=r2(v);inp.dispatchEvent(new Event('input',{bubbles:true}));};
 const up=()=>{s.removeEventListener('pointermove',mv);s.removeEventListener('pointerup',up);if(moved)inp.dispatchEvent(new Event('change',{bubbles:true}));else inp.focus();};
 s.addEventListener('pointermove',mv);s.addEventListener('pointerup',up);});
function ctxCmd(c){run(c);}
// keyboard (Adobe-style shortcuts)
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&$('#tmenu').style.display!=='none'){closeMenu();ev.preventDefault();return;}if(OUT||TE||document.querySelector('.modal'))return;const ae=document.activeElement,typing=/INPUT|TEXTAREA|SELECT/.test(ae.tagName)||ae.isContentEditable;const c=ev.ctrlKey||ev.metaKey,k=ev.key,lk=k.toLowerCase();
 if(c&&lk==='s'){ev.preventDefault();save();return;}
 if(c&&!ev.shiftKey&&(lk==='o'||lk==='e')&&!S.clean){ev.preventDefault();run(lk==='o'?'open':'export');return;}
 if(S.clean){if(k==='Tab'||k==='Escape'||k==='F1'){ev.preventDefault();setClean(false);}else if(k===' '){ev.preventDefault();$('#pvPlay').click();}return;}
 if((k==='Tab'&&!typing)||k==='F1'){ev.preventDefault();setClean(true);return;}
 if(typing||S.tab!=='layouts')return;
 if(c){const map={z:ev.shiftKey?'redo':'undo',y:'redo',c:'copy',x:'cut',j:'dup',a:'all',d:'none',g:ev.shiftKey?'ungroup':'group',u:'snap',',':'tvis','/':'tlock',i:ev.shiftKey?'sinv':''};
  if(ev.code==='BracketRight'){ev.preventDefault();zOrder(ev.shiftKey?'front':'fwd');return;}if(ev.code==='BracketLeft'){ev.preventDefault();zOrder(ev.shiftKey?'toback':'back');return;}
  if(ev.code==='Digit0'||ev.code==='Numpad0'){ev.preventDefault();run('fit');return;}if(ev.code==='Digit1'||ev.code==='Numpad1'){ev.preventDefault();run('z100');return;}
  if(k==='='||k==='+'){ev.preventDefault();run('zin');return;}if(k==='-'||k==='_'){ev.preventDefault();run('zout');return;}if(lk==='p'&&ev.shiftKey){ev.preventDefault();run('place');return;}if(lk==='v'&&!ev.shiftKey&&!ev.altKey){clearTimeout(pasteT);pasteT=setTimeout(()=>{if(S.clip)paste();},120);return;}
  if(map[lk]){ev.preventDefault();run(map[lk]);}return;}
 if(ae&&ae.tagName==='BUTTON'&&(k===' '||k==='Enter'))ae.blur();
 if(k===' '){ev.preventDefault();if(!spaceDown){spaceDown=true;spaceUsed=false;$('#cv').classList.add('pan');}return;}
 if(k==='Delete'||k==='Backspace'){ev.preventDefault();delSel();return;}
 if(k.startsWith('Arrow')){ev.preventDefault();const s=ev.shiftKey?10:1;nudge(k==='ArrowLeft'?-s:k==='ArrowRight'?s:0,k==='ArrowUp'?-s:k==='ArrowDown'?s:0);return;}
 if(k==='Escape'){selectSet([]);return;}
 if(k==='F7'){ev.preventDefault();setLP('layers');return;}

 if(k==='?'){showKeys(false);return;}
 const tools={v:'move',u:'rect',m:'rect',o:'ellipse',t:'text',h:'hand',z:'zoom'};if(tools[lk]&&!ev.altKey){setTool(tools[lk]);return;}
 
 if(k==='Enter'&&S.sel&&byId(S.sel).kind==='text'){ev.preventDefault();editText(byId(S.sel));}});
document.addEventListener('keyup',ev=>{if(ev.key!==' ')return;const was=spaceDown;spaceDown=false;$('#cv').classList.remove('pan');if(S.tool==='hand')$('#cv').classList.add('pan');
 const ae=document.activeElement;if(was&&!spaceUsed&&S.tab==='layouts'&&!OUT&&!TE&&!/INPUT|TEXTAREA|SELECT/.test(ae.tagName))tlPlay();});
addEventListener('blur',()=>{spaceDown=false;$('#cv').classList.remove('pan');});
new ResizeObserver(()=>{if(!OUT&&S.tab==='layouts'){layoutStage();renderOpts();}}).observe($('#cv'));
// ---------- resizable panels (drag the dividers; double-click resets) ----------
function applyPanels(){const M=$('#main');M.style.setProperty('--lw',UI.lw+'px');M.style.setProperty('--rw',UI.rw+'px');M.style.setProperty('--pp',UI.pp+'%');UI.rulers=false;UI.guides=false;$('#cvw').classList.add('norul');document.body.classList.add('noguides');}
applyPanels();
{const DEF={lw:250,rw:300,pp:56};$('#main').querySelectorAll('.rz').forEach(h=>{const k=h.dataset.rz;
 h.addEventListener('pointerdown',ev=>{ev.preventDefault();cap(h,ev);h.classList.add('on');document.body.classList.add('rzing',k==='split'||k==='tl'?'rzrow':'rzcol');const x0=ev.clientX,y0=ev.clientY,o={...UI},colH=$('#rightCol').clientHeight||1;
  const mv=e=>{if(k==='left')UI.lw=Math.round(Math.max(170,Math.min(480,o.lw+e.clientX-x0)));else if(k==='right')UI.rw=Math.round(Math.max(250,Math.min(560,o.rw-(e.clientX-x0))));
   else if(k==='tl')UI.th=Math.round(Math.max(90,Math.min(innerHeight*.7,o.th-(e.clientY-y0))));else UI.pp=Math.max(15,Math.min(85,o.pp+(e.clientY-y0)/colH*100));applyPanels();};
  const up=()=>{h.classList.remove('on');document.body.classList.remove('rzing','rzrow','rzcol');h.removeEventListener('pointermove',mv);h.removeEventListener('pointerup',up);h.removeEventListener('pointercancel',up);keepUI();};
  h.addEventListener('pointermove',mv);h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up);});
 h.addEventListener('dblclick',()=>{if(k==='left')UI.lw=DEF.lw;else if(k==='right')UI.rw=DEF.rw;else UI.pp=DEF.pp;applyPanels();keepUI();});});}

// ---------- Detect data panel: ready-made layers that already show live ROV Detect values ----------
const FLN={'player.name':'Player name','player.hero':'Hero','player.hero_display':'Hero (display name)','player.kda':'K / D / A','player.kda.kills':'Kills (KDA)','player.kda.deaths':'Deaths (KDA)','player.kda.assists':'Assists (KDA)','player.kills':'Kills','player.deaths':'Deaths','player.assists':'Assists','player.gold':'Gold','player.alive':'Alive','player.respawn_timer':'Respawn timer','player.is_active':'Picking now','player.is_next':'Picking next','player.pick_state':'Pick state','player.rating':'Rating','player.damage_dealt':'Damage dealt','player.damage_taken':'Damage taken','player.teamfight_participation':'Teamfight %',
 'team.name':'Team name','team.score':'Series score','team.kills':'Team kills','team.gold':'Team gold','draft.seconds_remaining':'Draft timer (s)','draft.action':'Draft action (ban / pick)','draft.enabled':'Draft running','draft.timer_estimated':'Timer is estimated','draft.active_players':'Players picking now','draft.next_players':'Players picking next',
 'match.time':'Match time','match.duration_seconds':'Match time (s)','scene':'Scene','phase':'Phase','match_id':'Match ID','tournament.name':'Tournament name','match.title':'Match title','custom.':'Other (JSON key)'};
const fl=k=>FLN[k]||(/^player\.items\[(\d)\]$/.test(k)?'Item '+(+k.match(/\d/)[0]+1):/^banned_heroes\[(\d)\]$/.test(k)?'Ban '+(+k.match(/\d/)[0]+1):k);
// friendlier binding picker (plain names; the raw key stays in the tooltip)
function keySel(b,i){return `<select class="in" data-b="${i}" data-bk="field" id="b${i}-field" title="${esc(b.field)}">${Object.entries(FIELDS).map(([g,ks])=>`<optgroup label="${g}">${ks.map(k=>opt(k,b.field,fl(k))).join('')}</optgroup>`).join('')}</select>`;}
function setLP(k){UI.lp=k;keepUI();renderLP();}
function renderLP(){UI.lp='layers';const lay=$('#leftCol .lay');if(!lay)return;const d=UI.lp!=='layers';lay.classList.toggle('dmode',d);document.querySelectorAll('[data-lp]').forEach(b=>b.setAttribute('aria-selected',b.dataset.lp===UI.lp));}
function viewCenter(){const r=$('#cv').getBoundingClientRect();const p=toW({clientX:r.left+r.width/2,clientY:r.top+r.height/2});return {x:Math.max(0,Math.min(S.cw,p.x)),y:Math.max(0,Math.min(S.ch,p.y))};}
$('#leftCol').addEventListener('click',ev=>{const t=ev.target.closest('[data-lp]');if(t){setLP(t.dataset.lp);return;}});
renderLP();
// ---------- right-click menus (canvas and layers), like Photoshop / Illustrator ----------
function ctxItems(on){if(!on)return [['Paste','paste'],['Select all','all'],['-'],['Fit on screen','fit']];
 const ss=sels().map(byId);return [['Cut','cut'],['Copy','copy'],['Paste','paste'],['Duplicate','dup'],['-'],['Group','group'],...(ss.some(x=>x.kind==='group')?[['Ungroup','ungroup']]:[]),['-'],['Bring to front','front'],['Bring forward','fwd'],['Send backward','back'],['Send to back','toback'],['-'],[ss.every(x=>x.vis)?'Hide':'Show','tvis'],[ss.every(x=>x.lock)?'Unlock':'Lock','tlock'],['-'],['Delete','del']];}
$('#cv').addEventListener('contextmenu',ev=>{if(S.clean||ev.target.closest('.tedit'))return;ev.preventDefault();commitText();const leaf=hitLeaf(ev);
 if(leaf){const t=pickTarget(leaf,ev);if(t&&!sels().includes(t.id))selectSet([t.id]);}popAt(ctxItems(!!leaf&&sels().length>0),ev.clientX,ev.clientY);});
$('#tree').addEventListener('contextmenu',ev=>{const r=ev.target.closest('[data-id]');if(!r)return;ev.preventDefault();if(!sels().includes(r.dataset.id))selectSet([r.dataset.id]);popAt(ctxItems(true),ev.clientX,ev.clientY);});

// ================= studio services: project, live data, asset catalogs, teams, output =================
const OUT=false;
const nk=s=>String(s??'').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu,'');
const defRoster=()=>({use:true,aBlue:true,tournament:'',title:'',a:{name:'',score:'',players:['','','','','']},b:{name:'',score:'',players:['','','','','']}});
Object.assign(S,{cfg:{source:'mock',bridge:'',snapPath:'',poll:200,staleSec:5,hideStale:false,bg:'transparent',ffmpeg:''},roster:defRoster(),
 tab:'layouts',
 catSel:{heroes:null,items:null},catQ:{heroes:'',items:''},catDraft:{},catDir:{heroes:'ASSET\\Overlay asset\\PICK 158.290',items:''},catRep:true,
 setDirty:false,bridgeOk:null,progRev:null,progAt:null,dFilter:''});
// ---------- bridge (server.js) ----------
const bridge=()=>(S.cfg.bridge||(window.NREL_WEB?.on?new URL('.',location.href).href:null)||(/^(127\.0\.0\.1|localhost)$/.test(location.hostname)&&location.protocol==='http:'?location.origin:'http://127.0.0.1:5600')).replace(/\/+$/,'');
const assetURL=p=>(bridge()===location.origin?'':bridge()+'/')+encPath(p)+'?v='+Date.now();
// Tournament Manager opens the studio with ?tour=<id>; every file goes to that tour's own folder.
const TOUR=(new URLSearchParams(location.search).get('tour')||'').trim();
const PROJ_FILE=TOUR?'tours/'+TOUR+'/project.json':'project/project.json',LSK='rovStudio.project'+(TOUR?':'+TOUR:'');
const withTour=p=>TOUR&&p.startsWith('/api/')?p+(p.includes('?')?'&':'?')+'tour='+encodeURIComponent(TOUR):p;
async function api(p,o={}){const r=await fetch(bridge()+withTour(p),{cache:'no-store',...o});if(!r.ok){let m='HTTP '+r.status;try{m=(await r.json()).error||m;}catch(_){}throw new Error(m);}return r;}
const putJSON=(p,o)=>api(p,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)});
const encPath=p=>String(p).split('/').map(encodeURIComponent).join('/');
async function checkBridge(){try{await api('/api/health');S.bridgeOk=true;}catch(_){S.bridgeOk=false;}}
// ---------- debug log ----------
const LOG=[];
function log(m,lvl='info'){LOG.push({t:new Date(),m:String(m),lvl});if(LOG.length>300)LOG.shift();}
addEventListener('error',e=>log((e.message||'Script error')+(e.lineno?' (line '+e.lineno+')':''),'error'));
addEventListener('unhandledrejection',e=>log('Unhandled: '+(e.reason&&e.reason.message||e.reason),'error'));
// ---------- asset catalogs ----------
// ---------- live data: ROV Detect snapshot -> flat binding keys ----------
const L={raw:null,json:null,seq:null,mtime:null,lastNew:0,lastOk:0,err:'',paste:'',pasteErr:'',dsig:null};
let DRAW={};
const numS=(k,v)=>/(seconds_remaining|respawn_timer)$/.test(k)?String(Math.max(0,Math.ceil(v))):Number.isInteger(v)?String(v):String(+v.toFixed(2));
const mmss=s=>{s=Math.max(0,Math.floor(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');};
function applyData(force){const src=dataSrc();if(src!==L.src){L.src=src;force=true;}const base=src==='live'?flatten(L.json):src==='file'?flatten(L.pasteJson):{...(SAMPLES[src]||SAMPLES.game)};DRAW={...base};
 for(const k in base){const m=k.match(/^player\.(\w+)\.hero$/);if(m){const A=findAsset('heroes',base[k],'Default');base[`player.${m[1]}.hero_display`]=(A&&A.label)||base[k];}}
 const sig=JSON.stringify(base);if(!force&&sig===L.dsig)return;L.dsig=sig;const pg=page(),before=!force&&S.tab==='layouts'&&hasEvents(pg)?OR.eventVals(pg):null;D=base;OR.setData(D);
 let plan=[],gh={};if(before){plan=OR.eventPlan(pg,before,OR.eventVals(pg));if(plan.length)gh=OR.makeGhosts($('#stage'),plan);}onData();if(plan.length)evRun(plan,gh);}
function onData(){
 if(S.tab==='layouts'){renderStage();const e=S.sel&&byId(S.sel);if(e)e.binds.forEach((b,i)=>{const lv=document.querySelector(`[data-lv="${i}"]`);if(lv)lv.innerHTML=liveText(e,b);});}}

let pollT=null;
async function poll(){clearTimeout(pollT);
 {try{const q=S.cfg.snapPath?'?path='+encodeURIComponent(S.cfg.snapPath):'';const r=await api('/api/snapshot'+q);const txt=await r.text();const mt=r.headers.get('X-Mtime');L.lastOk=Date.now();
   if(txt!==L.raw){if(!txt.trim()||txt.length>8e6)throw new Error('Empty or oversized JSON.');let j;try{j=JSON.parse(txt);}catch(e){throw new Error('Input error: '+e.message);}
    if(j.players!==undefined&&!Array.isArray(j.players))throw new Error('players must be an array.');if(j.draft!==undefined&&(typeof j.draft!=='object'||Array.isArray(j.draft)))throw new Error('draft must be an object.');
    const seq=j.overlay_transport&&j.overlay_transport.sequence;if(L.raw===null?Date.now()-(+mt||0)<=(+S.cfg.staleSec||5)*1000:(seq!==L.seq||mt!==L.mtime))L.lastNew=Date.now();L.raw=txt;L.json=j;L.seq=seq;L.mtime=mt;
    if(L.err){log('Live file receiving again.');}L.err='';applyData();}
   else L.err='';}
  catch(e){if(L.err!==e.message){L.err=e.message;log('Live JSON: '+e.message,'error');}}}
 pollT=setTimeout(poll,L.err?2000:Math.max(100,+S.cfg.poll||200));}
// ---------- project save / load ----------
function markDirty(){S.setDirty=true;renderTop();}
const cfgOut=()=>{const c={...S.cfg};return c;};
function projectObj(){return {app:'rov-overlay-studio-web',version:2,width:S.cw,height:S.ch,pages:S.pages,program:S.program,cur:S.cur,cfg:cfgOut(),roster:S.roster,readable:S.readable};}
function loadProject(o){if(!o||typeof o!=='object')throw new Error('Not a project file.');if(!Array.isArray(o.pages)||!o.pages.length)throw new Error('Project needs a scene.');
 const w=+o.width||1920,h=+o.height||1080;if(w<320||w>4096||h<180||h>2160)throw new Error('Canvas must be 320–4096 by 180–2160.');
 const ids=new Set();let mx=0;o.pages.forEach(p=>{if(!p||!Array.isArray(p.els)||p.els.length>400)throw new Error('Invalid scene or too many layers (maximum 400).');
  p.els.forEach(e=>{if(!e||!e.id||ids.has(p.id+e.id))throw new Error('Invalid or duplicate element ID.');ids.add(p.id+e.id);const n=+String(e.id).replace(/\D/g,'');if(n>mx)mx=n;
   ['x','y','w','h'].forEach(k=>{if(!isFinite(e[k]))throw new Error('Element contains non-finite numbers.');});e.binds=(e.binds||[]).map(b=>NB(b.target,b.field,b));if(e.kf&&(typeof e.kf!=='object'||Array.isArray(e.kf)))e.kf=null;e.events=Array.isArray(e.events)?e.events.filter(x=>x&&OR.EV_ON[x.on]):[];
   if(e.an&&!e.events.length){const a=e.an,sl={left:'right',right:'left',top:'down',bottom:'up'}[a.k];e.events=[{...OR.newEvent('start'),fx:sl?'slide':a.k==='pop'?'pop':a.k==='scale'?'scale':'fade',dir:sl||'right',dur:+a.dur||.5,delay:+a.start||0,dist:+a.dist||120,ease:a.ease||'out'}];e.kf=null;delete e.an;}});
  p.els.forEach(e=>{if(e.parent&&!p.els.some(x=>x.id===e.parent))e.parent=null;});});
 S.pages=o.pages;S.cw=w;S.ch=h;uid=Math.max(uid,mx);S.cur=o.pages.some(p=>p.id===o.cur)?o.cur:o.pages[0].id;S.program=o.pages.some(p=>p.id===o.program)?o.program:S.cur;
 if(o.cfg)S.cfg={...S.cfg,...o.cfg};if(o.roster)S.roster={...defRoster(),...o.roster,a:{...defRoster().a,...(o.roster.a||{})},b:{...defRoster().b,...(o.roster.b||{})}};
 if(o.readable!==undefined)S.readable=!!o.readable;
 S.sel=null;S.extra=[];S.pin=false;S.hist=[];S.fut=[];S.saved=JSON.stringify(S.pages);S.dirty=false;S.setDirty=false;L.dsig=null;}
async function save(){S.saved=JSON.stringify(S.pages);S.dirty=false;S.setDirty=false;renderTop();const o=projectObj(),txt=JSON.stringify(o);
 try{localStorage.setItem(LSK,txt);}catch(_){}
 try{await putJSON('/api/project',o);S.bridgeOk=true;toast(window.NREL_WEB?.on?'Saved in this browser.':'Saved to '+PROJ_FILE+'.');log('Project saved.');}
 catch(e){S.bridgeOk=false;toast('Saved in this browser only. Run start-studio.bat to save to disk, or use Export.');log('Save to disk failed: '+e.message,'warn');}}
function download(name,txt){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);}
// ---------- files ----------
function pickFiles(accept,{multiple=false,dir=false}={}){return new Promise(ok=>{const i=document.createElement('input');i.type='file';if(accept)i.accept=accept;i.multiple=multiple;if(dir)i.webkitdirectory=true;i.onchange=()=>ok([...i.files]);i.click();});}
async function uploadFile(f,dest){try{const r=await api('/api/asset?path='+encodeURIComponent(dest+'/'+f.name),{method:'PUT',body:f});const j=await r.json();S.bridgeOk=true;return {path:j.path,src:assetURL(j.path)};}
 catch(e){log('Upload '+f.name+' kept in this browser only: '+e.message,'warn');if(f.size<=1.5e6&&!/^video\//.test(f.type)){const d=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>ok('');r.readAsDataURL(f);});if(d)return {path:'',src:d};}return {path:'',src:URL.createObjectURL(f),temp:true};}}
async function convertMov(projPath){toast('Starting MOV conversion...');log('Starting MOV conversion: '+projPath);
 const r=await api('/api/convert',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({src:projPath,ffmpeg:S.cfg.ffmpeg||''})});const j=await r.json();log('MOV converted with alpha: '+j.path);return {path:j.path,src:assetURL(j.path)};}
const IMGOK=/\.(png|jpe?g|webp|gif|svg|avif)$/i;
// ---------- editor boot ----------
// Static copy shipped with the site (GitHub Pages): used when the local bridge is not running.
async function siteJSON(name){try{const r=await fetch('project/'+name+'.json',{cache:'no-store'});return r.ok?await r.json():null;}catch(_){return null;}}
async function boot(){let o=null,from='';if(TOUR){$('#tourTxt').textContent=TOUR;document.title=TOUR+' – Overlay Studio';}
 try{o=await (await api('/api/project')).json();from='disk';S.bridgeOk=true;}catch(e){S.bridgeOk=/HTTP 404|No project/.test(e.message)?true:false;}
 // the browser copy is only a fallback for when the bridge (disk) is offline
 if(!o&&(S.bridgeOk===false||window.NREL_WEB?.on)){try{o=JSON.parse(localStorage.getItem(LSK)||'null');if(o)from='browser';}catch(_){}}
 if(!o&&!TOUR&&(S.bridgeOk===false||window.NREL_WEB?.on)){o=await siteJSON('project');if(o)from='site';}
 if(o)try{loadProject(o);log(`Project loaded from ${from==='disk'?PROJ_FILE:from==='site'?'the website copy of project/project.json':'this browser'}.`);}catch(e){log('Project not loaded: '+e.message,'error');toast('Project not loaded: '+e.message);}
 if(S.bridgeOk===false)log('Bridge offline at '+bridge()+'. Run start-studio.bat for live Detect data and saving to disk.','warn');
 L.dsig=null;applyData(true);renderAll();renderPill();poll();if(!o)browseTemplates(true);}
setInterval(autoSample,500);
setInterval(()=>{if(!OUT)checkBridge();},5000);
function renderPill(){const src=L.src||dataSrc(),live=src==='live';
 const txt=src==='file'?'File · '+(L.fileName||'snapshot'):live?'Live data':'Sample data',tip=live?'Receiving the game':src==='file'?'Previewing a snapshot file':'No game data · showing a sample for this scene';
 [['#dataDot','#dataTxt'],['#pvDot','#pvTxt']].forEach(([a,b])=>{const d=$(a),t=$(b);if(d)d.className='dot'+(live?'':' idle');if(t)t.textContent=txt;});const p=$('#dataPill');if(p){p.title=tip;p.classList.toggle('file',src==='file');}}
function renderDataSel(){renderPill();}
function stopFile(){L.pasteJson=null;L.fileName='';applyData(true);renderPill();}
async function loadSnapFile(){const [f]=await pickFiles('.json,application/json');if(!f)return;try{const j=JSON.parse(await f.text());if(!j||typeof j!=='object'||Array.isArray(j))throw new Error('Top level must be an object.');L.pasteJson=j;L.fileName=f.name;applyData(true);renderPill();toast('Previewing '+f.name);}catch(e){toast('Cannot read the snapshot: '+e.message);}}
$('#dataPill').addEventListener('click',ev=>{if(!L.pasteJson)return;const r=ev.currentTarget.getBoundingClientRect();popAt([['Stop using file','dfile']],r.left,r.bottom+4);});
// ---------- preview (how the page looks on air) ----------
function pvReplay(){if(anyAnim(page())){tlStop(true);tlPlay(0);}else evScene('start');}
function renderPvBar(){$('#pvPage').innerHTML=S.pages.map(p=>opt(p.id,S.cur,p.name)).join('');}
$('#pvPage').addEventListener('change',ev=>{openPage(ev.target.value);setTimeout(pvReplay,50);});
$('#pvPlay').onclick=()=>{if(T.play)tlStop();else pvReplay();};
// ---------- export for the main system ----------
function layoutObj(){return {format:'rov-overlay-layout',formatVersion:1,renderer:OR.VERSION,exportedAt:new Date().toISOString(),width:S.cw,height:S.ch,pages:S.pages};}
function exportLayout(){download('overlay-layout.json',JSON.stringify(layoutObj(),null,1));toast('Exported overlay-layout.json');}
// ---------- canvas size ----------
function setCanvas(w,h){w=Math.round(+w);h=Math.round(+h);if(!(w>=320&&w<=4096&&h>=180&&h<=2160)){toast('Canvas must be 320–4096 by 180–2160.');return;}if(w===S.cw&&h===S.ch)return;S.cw=w;S.ch=h;markDirty();V.fit=true;renderAll();toast(`Canvas ${w} × ${h}`);}
function canvasDialog(){const d=document.createElement('div');d.className='modal';d.innerHTML=`<div role="dialog" aria-modal="true" aria-label="Canvas size"><div style="display:flex;align-items:center;margin-bottom:12px"><b style="flex:1;font-size:14px">Canvas size</b><button class="ib" data-x aria-label="Close">${ic('x',14)}</button></div>
 <div class="f2"><label class="f"><span class="sc">Width</span><input class="in" type="number" id="cvW" value="${S.cw}"></label><label class="f"><span class="sc">Height</span><input class="in" type="number" id="cvH" value="${S.ch}"></label></div>
 <div style="display:flex;gap:6px;flex-wrap:wrap;margin:10px 0">${[[1920,1080],[1280,720],[2560,1440],[3840,2160],[1080,1920]].map(([w,h])=>`<button class="btn" data-w="${w}" data-h="${h}">${w}×${h}</button>`).join('')}</div>
 
 <div style="display:flex;justify-content:flex-end;gap:6px;margin-top:12px"><button class="btn" data-x>Cancel</button><button class="btn pri" id="cvOk">Apply</button></div></div>`;
 d.onclick=ev=>{const p=ev.target.closest('[data-w]');if(p){d.querySelector('#cvW').value=p.dataset.w;d.querySelector('#cvH').value=p.dataset.h;return;}if(ev.target===d||ev.target.closest('[data-x]'))d.remove();if(ev.target.id==='cvOk'){setCanvas(d.querySelector('#cvW').value,d.querySelector('#cvH').value);d.remove();}};
 d.onkeydown=ev=>{if(ev.key==='Escape')d.remove();};document.body.appendChild(d);d.querySelector('#cvW').focus();}
// ---------- guides (stored with the page; not drawn on air) ----------
function gds(){const p=page();if(!p.guides||!Array.isArray(p.guides.v)||!Array.isArray(p.guides.h))p.guides={v:Array.isArray(p.guides&&p.guides.v)?p.guides.v:[],h:Array.isArray(p.guides&&p.guides.h)?p.guides.h:[]};return p.guides;}
function guidesHTML(){if(S.clean||!UI.guides)return '';const g=gds(),a=toS(0,0),b=toS(S.cw,S.ch),cv=$('#cv'),W=cv.clientWidth,H=cv.clientHeight;let h='';
 g.v.forEach((x,i)=>{const p=toS(x,0);h+=`<div class="ugd v" data-g="v|${i}" style="left:${p.x}px;top:0;height:${H}px" title="X ${Math.round(x)}"></div>`;});
 g.h.forEach((y,i)=>{const p=toS(0,y);h+=`<div class="ugd h" data-g="h|${i}" style="top:${p.y}px;left:0;width:${W}px" title="Y ${Math.round(y)}"></div>`;});
 if(G&&G.mode==='guide'&&G.pos!=null){const p=toS(G.axis==='v'?G.pos:0,G.axis==='h'?G.pos:0);h+=G.axis==='v'?`<div class="ugd v tmp" style="left:${p.x}px;top:0;height:${H}px"></div>`:`<div class="ugd h tmp" style="top:${p.y}px;left:0;width:${W}px"></div>`;}
 void a;void b;return h;}
function dragGuide(ev,axis,idx){ev.preventDefault();ev.stopPropagation();const el=ev.currentTarget;try{el.setPointerCapture(ev.pointerId);}catch(_){}
 G={mode:'guide',axis,idx,pos:null};const r=()=>$('#cv').getBoundingClientRect();
 const mv=e=>{const w=toW(e);G.pos=Math.round(axis==='v'?w.x:w.y);const c=r();G.inside=e.clientX>=c.left&&e.clientX<=c.right&&e.clientY>=c.top&&e.clientY<=c.bottom;S.cursor=w;renderOverlay();renderStatus(true);};
 const up=e=>{el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);const g=G;G=null;
  if(g.pos!=null&&g.inside){mutate(()=>{const L=gds()[axis];if(idx==null)L.push(g.pos);else L[idx]=g.pos;});}
  else if(idx!=null&&g.pos!=null){mutate(()=>{gds()[axis].splice(idx,1);});}else renderOverlay();};
 el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);if(idx!=null)mv(ev);}
$('#rulH').addEventListener('pointerdown',ev=>{if(ev.button===0)dragGuide(ev,'h',null);});
$('#rulV').addEventListener('pointerdown',ev=>{if(ev.button===0)dragGuide(ev,'v',null);});
$('#ovl').addEventListener('pointerdown',ev=>{const g=ev.target.closest('.ugd[data-g]');if(!g||ev.button!==0)return;const [a,i]=g.dataset.g.split('|');dragGuide(ev,a,+i);});
$('#ovl').addEventListener('dblclick',ev=>{const g=ev.target.closest('.ugd[data-g]');if(!g)return;ev.stopPropagation();const [a,i]=g.dataset.g.split('|');const L=gds()[a];const v=prompt(a==='v'?'Guide X (px)':'Guide Y (px)',L[+i]);if(v!=null&&isFinite(+v))mutate(()=>{L[+i]=Math.round(+v);});});
$('.rcorner').addEventListener('dblclick',()=>{V.fit=true;layoutStage();});
// ---------- rulers ----------
function drawRulers(){if(!UI.rulers||S.clean)return;const dpr=devicePixelRatio||1;
 [['rulH','h'],['rulV','v']].forEach(([id,ax])=>{const c=$('#'+id);if(!c)return;const W=c.clientWidth,H=c.clientHeight;if(!W||!H)return;if(c.width!==Math.round(W*dpr)||c.height!==Math.round(H*dpr)){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);}
  const x=c.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);x.fillStyle='#2a2a2a';x.fillRect(0,0,W,H);
  const steps=[1,2,5,10,25,50,100,250,500,1000,2500],step=steps.find(s=>s*V.z>=60)||5000,minor=step/(step%5===0||step===25||step===250||step===2500?5:2);
  const off=ax==='h'?V.x:V.y,len=ax==='h'?W:H,w0=Math.floor((-off)/V.z/minor)*minor,w1=(len-off)/V.z;
  x.strokeStyle='#777';x.fillStyle='#aaa';x.font='9px Inter,system-ui,sans-serif';x.lineWidth=1;x.beginPath();
  for(let w=w0;w<=w1;w+=minor){const p=Math.round(off+w*V.z)+.5,major=Math.abs(w/step-Math.round(w/step))<1e-6,t=major?(ax==='h'?H:W):(ax==='h'?H:W)*.3;
   if(ax==='h'){x.moveTo(p,H);x.lineTo(p,H-t);}else{x.moveTo(W,p);x.lineTo(W-t,p);}
   if(major){const lab=String(Math.round(w));if(ax==='h')x.fillText(lab,p+3,9);else{x.save();x.translate(9,p+3);x.rotate(-Math.PI/2);x.fillText(lab,-x.measureText(lab).width,0);x.restore();}}}
  x.stroke();
  const cpos=S.cursor?(ax==='h'?off+S.cursor.x*V.z:off+S.cursor.y*V.z):null;if(cpos!=null){x.strokeStyle='#4aa8ff';x.beginPath();if(ax==='h'){x.moveTo(cpos+.5,0);x.lineTo(cpos+.5,H);}else{x.moveTo(0,cpos+.5);x.lineTo(W,cpos+.5);}x.stroke();}});}
// ---------- fill / stroke chips in the toolbar ----------
let fsSnap=false;
function renderFS(){const w=$('#fsw');if(!w)return;const e=S.sel&&byId(S.sel),f=w.querySelector('.fsf'),k=w.querySelector('.fss');const fill=e&&e.kind!=='group'?e.color||'#FFFFFF':'#FFFFFF',st=e&&e.sw>0?e.scol||'#FFFFFF':null;
 f.style.background=fill;k.style.setProperty('--c',st||'#fff');k.classList.toggle('none',!st);}
$('#tools').addEventListener('click',ev=>{const b=ev.target.closest('[data-fsb]');if(!b)return;const ss=sels().map(byId).filter(x=>x&&x.kind!=='group');if(!ss.length){toast('Select a layer first');return;}
 const k=b.dataset.fsb,a=ALPHA[k],e0=ss[0];let sn=false;
 openColor(b,(k==='scol'&&!(e0.sw>0))?'#FFFFFF':e0[k]||'#FFFFFF',e0[a]??1,{change:(hx,al)=>{if(!sn){snap();sn=true;}ss.forEach(e=>{e[k]=hx;e[a]=al;if(k==='scol'&&!(e.sw>0))e.sw=2;});renderStage();renderFS();},done:()=>{if(sn)changed();}});});
// ---------- layers panel options row (opacity + lock), like Photoshop ----------
// ---------- document tab menu ----------
$('#pages').addEventListener('contextmenu',ev=>{const t=ev.target.closest('[data-page]');if(!t)return;ev.preventDefault();openPage(t.dataset.page);popAt([['New scene','pgnew'],['Duplicate scene','pgdup'],['Rename…','pgren'],['-'],['Delete scene','pgdel']],ev.clientX,ev.clientY);});

// ---------- paste graphics from Photoshop / Illustrator / browser ----------
const SVG_RE=/^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE[^>]*>\s*)?<svg[\s>]/i;
function pastedFiles(list){return list.map((f,i)=>{const ext=(f.type.split('/')[1]||'png').replace('svg+xml','svg').replace('jpeg','jpg');const n=new File([f],'pasted-'+Date.now()+'-'+i+'.'+ext,{type:f.type});n.lname='Pasted graphic';return n;});}
function svgFile(t){const f=new File([t],'pasted-'+Date.now()+'.svg',{type:'image/svg+xml'});f.lname='Pasted vector';return f;}
let pasteT=0;
document.addEventListener('paste',ev=>{clearTimeout(pasteT);if(S.clean||OUT||TE||S.tab!=='layouts'||document.querySelector('.modal'))return;const ae=document.activeElement;if(ae&&(/INPUT|TEXTAREA|SELECT/.test(ae.tagName)||ae.isContentEditable))return;
 const cd=ev.clipboardData;const fs=[...(cd&&cd.files)||[]].filter(isMedia);if(fs.length){ev.preventDefault();placeFiles(pastedFiles(fs),viewCenter());return;}
 const svg=cd&&(cd.getData('image/svg+xml')||cd.getData('text/plain'));if(svg&&SVG_RE.test(svg)){ev.preventDefault();placeFiles([svgFile(svg)],viewCenter());return;}
 if(S.clip){ev.preventDefault();paste();}});
async function clipPaste(){try{const items=await navigator.clipboard.read();const out=[];for(const it of items){const t=it.types.find(x=>/^image\//.test(x));if(t)out.push(new File([await it.getType(t)],'x',{type:t}));else if(it.types.includes('text/plain')){const s=await (await it.getType('text/plain')).text();if(SVG_RE.test(s)){placeFiles([svgFile(s)],viewCenter());return;}}}
 if(out.length)placeFiles(pastedFiles(out),viewCenter());else toast('Nothing to paste');}catch(_){toast('Press Ctrl+V to paste');}}
// ---------- Library: every graphic used in this project ----------
function libItems(){const m=new Map();S.pages.forEach(p=>p.els.forEach(e=>{if(!e.src||!(e.kind==='image'||e.kind==='video'||e.kind==='panel'))return;const k=e.asset||e.src;if(!m.has(k))m.set(k,{key:k,src:e.src,asset:e.asset||'',media:e.media==='video'||e.kind==='video'?'video':'image',name:e.name,w:e.w,h:e.h,n:0});m.get(k).n++;}));return [...m.values()];}
function renderLib(){const box=$('#dpanel');if(!box||UI.lp!=='lib')return;const L=S.lib=libItems(),q=(S.libq||'').toLowerCase(),st=box.scrollTop;
 const list=L.map((it,i)=>[it,i]).filter(([it])=>!q||(it.name+' '+it.asset).toLowerCase().includes(q));
 box.innerHTML=`<div class="libtop"><input class="lsearch" data-lq placeholder="Search" value="${esc(S.libq||'')}" aria-label="Search library" spellcheck="false"><button class="btn" data-cmd="place" title="Place (Ctrl+Shift+P)">Place…</button></div>`+
  (list.length?`<div class="libg">${list.map(([it,i])=>`<button class="lthumb" draggable="true" data-lib="${i}" title="${esc(it.asset||it.name)}"><span class="lti">${it.media==='video'?`<video src="${esc(it.src)}" muted preload="metadata"></video>`:`<img src="${esc(it.src)}" alt="" loading="lazy">`}</span><b>${esc(it.name)}</b>${it.n>1?`<em>${it.n}</em>`:''}</button>`).join('')}</div>`:'<div class="libempty"></div>');
 box.scrollTop=st;const f=box.querySelector('[data-lq]');if(S.libFocus){f.focus();f.setSelectionRange(f.value.length,f.value.length);}}
function libAdd(i,pt){const it=S.lib&&S.lib[i];if(!it)return;const c=pt||viewCenter(),k=Math.min(1,800/it.w,600/it.h),w=Math.round(it.w*k),h=Math.round(it.h*k);
 const e=addEl(it.media==='video'?'video':'image',{x:Math.round(c.x-w/2),y:Math.round(c.y-h/2),w,h},{name:it.name,media:it.media,src:it.src,asset:it.asset,keep:true,fit:'contain'});if(e){renderStage();renderIns();}}
$('#dpanel').addEventListener('click',ev=>{const b=ev.target.closest('[data-lib]');if(b)libAdd(+b.dataset.lib);});
$('#dpanel').addEventListener('input',ev=>{if(ev.target.matches('[data-lq]')){S.libq=ev.target.value;S.libFocus=true;renderLib();S.libFocus=false;}});
$('#dpanel').addEventListener('dragstart',ev=>{const b=ev.target.closest&&ev.target.closest('[data-lib]');if(!b)return;ev.dataTransfer.setData('text/x-lib',b.dataset.lib);ev.dataTransfer.effectAllowed='copy';});
$('#cv').addEventListener('dragover',ev=>{if([...ev.dataTransfer.types].includes('text/x-lib')){ev.preventDefault();ev.dataTransfer.dropEffect='copy';}});
$('#cv').addEventListener('drop',ev=>{const k=ev.dataTransfer.getData('text/x-lib');if(k===''||!S.lib)return;ev.preventDefault();libAdd(+k,toW(ev));});


// ---------- templates: each one opens as a new page ----------
function useTemplate(id,name){const t=TEMPLATES.find(x=>x.id===id);if(!t&&id!=='blank')return;const base=(name||'').trim()||(t?t.name:'Scene '+(S.pages.length+1));let nm=base,n=2;while(S.pages.some(p=>p.name===nm))nm=base+' '+n++;
 mutate(()=>{const p={id:'p'+Date.now(),name:nm,els:t?t.build():[],dur:2};S.pages.push(p);S.cur=p.id;S.sel=null;S.extra=[];T.t=null;},t?'Template: '+t.name:'Scene added');V.fit=true;layoutStage();renderOpts();}
// first scenes of a new project: one scene per picked template, named after its category (matches the Match Controller list)
function startWith(ids){const used={};S.pages=ids.map((id,i)=>{const t=TEMPLATES.find(x=>x.id===id);const base=t?(t.cat||t.name):'Scene';used[base]=(used[base]||0)+1;return {id:'p'+(Date.now()+i),name:used[base]>1?base+' '+used[base]:base,els:t?t.build():[],dur:2};});
 S.cur=S.pages[0].id;S.sel=null;S.extra=[];S.hist=[];S.fut=[];S.setDirty=true;V.fit=true;changed();autoSample();}
function browseTemplates(start){const cats=['All',...new Set(TEMPLATES.map(t=>t.cat||'Other'))];let cat='All',pick=TEMPLATES[0]?TEMPLATES[0].id:'blank';const picks=[];
 const built={};const els=id=>built[id]||(built[id]=(TEMPLATES.find(t=>t.id===id)||{build:()=>[]}).build());
 const thumb=id=>'<span class="tplv"><span class="tplst" style="width:'+S.cw+'px;height:'+S.ch+'px">'+(id==='blank'?'':pageHTML({els:els(id)},true))+'</span></span>';
 let q='';const list=()=>TEMPLATES.filter(t=>(cat==='All'||(t.cat||'Other')===cat)&&(!q||(t.name+' '+(t.cat||'')).toLowerCase().includes(q)));
 const nameOf=id=>id==='blank'?'Blank scene':TEMPLATES.find(t=>t.id===id).name;
 const count=id=>id==='blank'?0:els(id).length;
 const d=document.createElement('div');d.className='modal tplm'+(start?' multi':'');const TT=start?'Choose scenes':'New scene';
 d.innerHTML='<div role="dialog" aria-modal="true" aria-label="'+TT+'" class="tpld">'+
  '<header class="tplh"><h2>'+TT+'</h2><nav class="tplcats" role="tablist">'+cats.map(c=>'<button role="tab" data-cat="'+esc(c)+'">'+esc(c)+'</button>').join('')+'</nav><input class="in tplq" type="search" placeholder="Search templates" aria-label="Search templates" spellcheck="false"><button class="ib" data-x title="Close (Esc)">'+ic('x',16)+'</button></header>'+
  '<div class="tplbody"><section class="tplmain"><div class="tpll">Templates <em></em></div><div class="tplg" role="listbox" aria-label="Templates"></div></section>'+
  '<aside class="tplside"><div class="tpll">'+(start?'Selected':'Details')+'</div><div class="tplpv"></div>'+(start?'<ol class="tplpicked"></ol>':'<label class="f">Name<input class="in" data-tn spellcheck="false"></label>')+
  (start?'':'<dl class="tplmeta"><dt>Size</dt><dd>'+S.cw+' × '+S.ch+' px</dd><dt>Layers</dt><dd data-tl></dd></dl>')+
  (start?'<p class="tplhint">Choose at least one template to create scenes, or Skip to start with an empty project.</p>':'')+'<div class="tplbtns"><button class="btn" data-x>'+(start?'Skip':'Cancel')+'</button><button class="btn pri" data-go>Create</button></div></aside></div></div>';
 const g=d.querySelector('.tplg'),nm=d.querySelector('[data-tn]');
 const fit=()=>d.querySelectorAll('.tplv').forEach(v=>{v.firstChild.style.transform='scale('+(v.clientWidth/S.cw)+')';});
 const on=id=>start?picks.includes(id):id===pick;
 const card=(id,cls)=>'<button class="tplc'+(cls||'')+'" role="option" data-tpl="'+esc(id)+'" aria-selected="'+on(id)+'">'+thumb(id)+'<b>'+esc(nameOf(id))+'</b><small>'+S.cw+' × '+S.ch+(id==='blank'?'':' · '+count(id)+' layers')+'</small></button>';
 const side=()=>{const pv=d.querySelector('.tplpv');if(start&&!picks.length)pv.innerHTML='<div class="tplempty"><b>Nothing selected yet</b><span>Click the templates you want. Each one becomes a scene.</span></div>';else pv.innerHTML=thumb(start&&!picks.includes(pick)?picks[picks.length-1]:pick);
  if(start){const h=d.querySelector('.tplhint');if(h)h.hidden=!!picks.length;}
  if(start){d.querySelector('.tplpicked').innerHTML=picks.map(id=>'<li>'+esc(nameOf(id))+'</li>').join('');const b=d.querySelector('[data-go]');b.disabled=!picks.length;b.textContent=picks.length>1?'Create '+picks.length+' scenes':'Create';}
  else{nm.value=nameOf(pick);d.querySelector('[data-tl]').textContent=count(pick);}fit();};
 const draw=()=>{d.querySelectorAll('[data-cat]').forEach(b=>b.setAttribute('aria-selected',b.dataset.cat===cat));const L=list();d.querySelector('.tpll em').textContent='('+L.length+')';
  g.innerHTML=(cat==='All'&&!q?card('blank',' blank'):'')+L.map(t=>card(t.id)).join('')+(L.length||!q?'':'<p class="tplnone">No templates match “'+esc(q)+'”</p>');fit();const f=g.querySelector('[data-tpl]');if(!start&&f&&!g.querySelector('[data-tpl][aria-selected=true]'))select(f.dataset.tpl);};
 const select=(id,toggle)=>{pick=id;if(start&&toggle){const i=picks.indexOf(id);if(i<0)picks.push(id);else picks.splice(i,1);}g.querySelectorAll('[data-tpl]').forEach(c=>c.setAttribute('aria-selected',on(c.dataset.tpl)));side();};
 const go=()=>{if(start){if(!picks.length)return;d.remove();startWith(picks);return;}const n=nm.value;d.remove();useTemplate(pick,n===nameOf(pick)?'':n);};
 d.onclick=ev=>{const c=ev.target.closest('[data-cat]');if(c){cat=c.dataset.cat;draw();return;}const t=ev.target.closest('[data-tpl]');if(t){select(t.dataset.tpl,true);return;}
  if(ev.target.closest('[data-go]')){go();return;}if(ev.target===d||ev.target.closest('[data-x]'))d.remove();};
 d.querySelector('.tplq').oninput=ev=>{q=ev.target.value.trim().toLowerCase();draw();};
 d.ondblclick=ev=>{if(start)return;const t=ev.target.closest('[data-tpl]');if(t){select(t.dataset.tpl);go();}};
 d.onkeydown=ev=>{if(ev.key==='Escape'){d.remove();return;}if(ev.key===' '&&start&&ev.target.closest('[data-tpl]')){ev.preventDefault();select(ev.target.closest('[data-tpl]').dataset.tpl,true);return;}if(ev.key==='Enter'&&!ev.target.closest('[data-x]')){ev.preventDefault();go();return;}
  if(/^Arrow(Left|Right)$/.test(ev.key)&&!ev.target.matches('input')){const ids=[...g.querySelectorAll('[data-tpl]')].map(c=>c.dataset.tpl);let i=ids.indexOf(pick)+(ev.key==='ArrowRight'?1:-1);i=Math.max(0,Math.min(ids.length-1,i));select(ids[i]);g.querySelector('[data-tpl="'+ids[i]+'"]').focus();ev.preventDefault();}};
 document.body.appendChild(d);draw();side();const sc=g.querySelector('[aria-selected=true]');(sc||g.firstChild).focus();addEventListener('resize',fit);}



function syncPlay(){const b=$('#pvPlay');if(!b)return;b.innerHTML=ic(T.play?'pause':'play',15);b.title=T.play?'Stop (Space)':'Play animation (Space)';b.setAttribute('aria-pressed',T.play);}
syncPlay();

boot();
}

export {};
