const $ = s => document.querySelector(s);
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch(e){ return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch(e){} };
const $$ = s => Array.from(document.querySelectorAll(s));
const app = $('#app'), stage = $('#stage'), gunWrap = $('#gunWrap'), drumHot = $('#drumHot');
const canvas = $('#fx'), ctx = canvas.getContext('2d');
const sheet = $('#sheet'), mask = $('#mask'), moodText = $('#moodText');
const toast = $('#toast'), hintBubble = $('#hintBubble'), triggerHot = $('#triggerHot');
const gunImg = $('#gunImg'), muzzleDot = $('#muzzleDot'), drumRing = $('#drumRing');
/* 弹巢六格小点：位置按 px 摆在圆周上（容器是弹仓的椭圆外框，按百分比摆再旋转会走成椭圆） */
const ringDots = [];
for(let i=0;i<6;i++){ const d=document.createElement('span'); if(i===0) d.className='on'; drumRing.appendChild(d); ringDots.push(d); }
function layoutDrumRing(){
  const w = drumRing.offsetWidth, h = drumRing.offsetHeight;
  if(!w || !h) return;
  const r = Math.min(w, h) * 0.35;
  ringDots.forEach((d,i)=>{
    const a = (i*60 - 90) * Math.PI/180;
    d.style.transform = 'translate(' + (Math.cos(a)*r).toFixed(1) + 'px,' + (Math.sin(a)*r).toFixed(1) + 'px)';
  });
}
function stepDrum(n){
  S.drumStep = n;
  drumRing.style.transform = 'rotate(' + (n*60) + 'deg)';
}
gunImg.addEventListener('load', ()=>layoutDrumRing());
/* 在站内详情页的 iframe 里：右上角有站点的全屏按钮，顶栏要给它让位 */
if (window.self !== window.top) document.documentElement.classList.add('in-frame');

const PALETTE = ['#FF7BA9','#FFB258','#FFD35C','#5FD3B0','#63BDF2','#B494F2','#FF8E72','#3FB7E8'];
const EMOJIS = ['😡','😤','😢','😅','😫','🙄','🔥','💢','💔','💣'];
/* ---------- i18n：所有界面文案收在一处 ---------- */
const STR = {
  /* ── 中文是主稿：界面文案与参考版一致（撒糖 / 小作文 / 亮片 / 糖罐 / 甜度），
        英文那一份是它的译文，不是各写各的。 ── */
  zh: {
    brand:'糖衣炮弹', gunAlt:'糖壳枪',
    skinAria:'换枪', skinPill:'换枪', soundAria:'声音', closeAria:'关闭',
    drumAria:'打开弹仓', trigAria:'扳机开炮',
    sheetAria:'装弹面板', skinSheetAria:'选枪',
    langAria:'切换到英文',
    heroTitle:'把烦心事<br><em>打成糖。</em>',
    heroSub:'写一句话，装进糖壳枪，<br>点扳机，一炮一炮打出去。',
    hintLoad:'点弹仓，装 6 发', hintFire:'点扳机，一发一发打',
    hintSeat:'点弹仓，一发一发装',
    ammoLabel:'弹仓',
    loadBtn:'装弹', loadSub:'写点糟心事，装 6 发',
    fireBtn:'开打！', fireSub:'点扳机，一发一发打',
    toastTitle:'一梭打完啦', toastAgain:'再来一梭', toastDone:'收工',
    toastOne:'· 糖罐 +1 · 甜度 {n}', toastFull:'· 全连！糖罐 +2 · 甜度 {n}',
    tabFw:'撒糖', tabEm:'小作文',
    moodPh:'把今天最堵的那口气写下来（会自动拆成 6 发糖弹）',
    clear:'清空', loadEm:'装进弹仓 · 6 发',
    suggLead:'懒得写？点一句直接抄', shuffle:'换一批',
    fwLead:'不想写字的时候，就直接撒一把甜的。',
    fwConfetti:'亮片', fwStar:'星星', fwHeart:'爱心',
    clearFw:'全选', loadFw:'装进弹仓 · 6 发', fwFoot:'不挑心情，撒完就走',
    loading:'装弹中…', seatLeft:'点弹仓，还剩 {n} 发',
    skinTitle:'选一把枪',
    resTitle:'收工！', resSub:'炮弹打出去了，糖留给你。',
    resJarPre:'今天攒了', resJarPost:'颗糖',
    resAgain:'再打一梭', resClose:'明天见',
    resMetaEmpty:'下一梭连着打，更甜', resMeta:'最高连击 ×{c} · 甜度 {n}',
    combo:'连击 <b>×{n}</b>',
    skins:{ mint:'薄荷汽水', berry:'草莓奶盖', lemon:'柠檬苏打', galaxy:'星夜特调' },
    suggest:[
      ['已读不回的人，祝你也尝一次','老板说这个很简单，你行你来','周一早上为什么要存在','我没事，我真的没事（有事）'],
      ['改到第 8 版，建议用回第 1 版','群消息 99+，没一条是找我的','我只是想安静五分钟','工资到账前，别跟我谈理想'],
      ['在吗？不在。','今天不想上班，但还是要上班','算了，吃点好的','别催了，在做了（没做）'],
      ['我不生气，只是有点想爆炸','为什么周四还不算周五','手机一响我就心慌','再改我就是小狗'],
      ['我妈：你看人家孩子','精神状态良好（指想打人）','期末周，人已经走了','谁发明的上班，给我站出来']
    ]
  },
  /* ── 英文：中文主稿的译文。用词跟着中文走（糖罐→Jar，甜度→Sweetness，
        撒糖→Sprinkle，小作文→Rant，亮片→Glitter），不另起一套说法。 ── */
  en: {
    brand:'Sugar Shell', gunAlt:'candy gun',
    skinAria:'Change gun', skinPill:'Guns', soundAria:'Sound on and off', closeAria:'Close',
    drumAria:'Open the drum', trigAria:'Pull the trigger',
    sheetAria:'Load shells', skinSheetAria:'Choose a gun',
    langAria:'Switch to Chinese',
    heroTitle:'Beat the noise<br><em>into candy.</em>',
    heroSub:'Write one sentence, load it into the candy gun,<br>then fire it, one shell at a time.',
    hintLoad:'Tap the drum, load 6', hintFire:'Tap the trigger and fire',
    hintSeat:'Tap the drum, one by one',
    ammoLabel:'AMMO',
    loadBtn:'Load', loadSub:'Write it down, load 6',
    fireBtn:'Fire!', fireSub:'Tap the trigger, one at a time',
    toastTitle:'All six fired', toastAgain:'Another round', toastDone:'Done',
    toastOne:'· Jar +1 · Sweetness {n}', toastFull:'· Full chain! Jar +2 · Sweetness {n}',
    tabFw:'Sprinkle', tabEm:'Rant',
    moodPh:"What's been weighing on you today? (6 shells)",
    clear:'Clear', loadEm:'Load 6 shells',
    suggLead:'Too lazy to write? Tap one to use it', shuffle:'Shuffle',
    fwLead:"When you don't feel like writing, just sprinkle something sweet.",
    fwConfetti:'Glitter', fwStar:'Stars', fwHeart:'Hearts',
    clearFw:'All on', loadFw:'Load 6 shells', fwFoot:'No mood needed — sprinkle and go',
    loading:'Loading…', seatLeft:'Tap the drum, {n} to go',
    skinTitle:'Pick a gun',
    resTitle:'Done!', resSub:'The shells are out. The candy stays with you.',
    resJarPre:"You've saved", resJarPost:'candies today',
    resAgain:'Another round', resClose:'See you tomorrow',
    resMetaEmpty:'Chain all six next round for a sweeter jar', resMeta:'Best combo ×{c} · Sweetness {n}',
    combo:'Combo <b>×{n}</b>',
    skins:{ mint:'Mint Soda', berry:'Berry Cream', lemon:'Lemon Soda', galaxy:'Night Sky Mix' },
    suggest:[
      ["Left on read — hope you taste it too","Boss says it's easy — you do it then",'Why does Monday morning exist',"I'm fine, really fine (not fine)"],
      ["Eight revisions in — let's go back to v1",'99+ group messages, none for me','I just want five quiet minutes','No big dreams before payday'],
      ['You there? No.',"Don't want to work, still working","Forget it, let's eat something nice","Stop rushing, I'm on it (I'm not)"],
      ["Not angry, just a little explosive","Why isn't Thursday already Friday",'Every ping makes my heart jump',"One more edit and I'm a dog"],
      ["Mom: look at so-and-so's kid",'Mentally fine (want to hit someone)',"Finals week — I'm already gone",'Whoever invented work, step up']
    ]
  }
};
const LANG_KEY = 'sugar_shell_lang';
/* 语言在 <head> 的引导脚本里已经定好并写进 <html data-lang>，这里只读结果 */
let LANG = document.documentElement.getAttribute('data-lang') === 'zh' ? 'zh' : 'en';
const t = k => STR[LANG][k];
function fmt(str, o){
  return String(str).replace(/\{(\w+)\}/g, (m,k)=> (o[k] !== undefined ? o[k] : m));
}

const S = {
  candies: +(lsGet('ty_candies', 0) || 0),
  shots: 0, busy: false, opened: false, sound: lsGet('ty_sound','1') !== '0',
  kind: 'emotion', chunks: [], colors: null, fw: { confetti: true, star: true, heart: true },
  armed: false, armedLock: false, shotIdx: 0,
  loading: false, loadCount: 0, drumStep: 0, seatTap: false,
  combo: 0, comboMax: 0, score: 0, lastTap: 0, hintOn: false, hintArmed: false,
  suggIdx: 0, roundStart: 0
};

/* ---------- canvas ---------- */
let DPR = Math.min(window.devicePixelRatio || 1, 3);
function fitCanvas(){
  const r = stage.getBoundingClientRect();
  canvas.width = Math.round(r.width * DPR); canvas.height = Math.round(r.height * DPR);
  ctx.setTransform(DPR,0,0,DPR,0,0);
  S.stageW = r.width; S.stageH = r.height;
  layoutDrumRing();
}
fitCanvas(); window.addEventListener('resize', fitCanvas);

/* geometry inside #stage (css px): read the invisible muzzle marker so it works in every mode / skin */
function muzzle(){
  const sr = stage.getBoundingClientRect(), mr = muzzleDot.getBoundingClientRect();
  return { x: mr.left + mr.width/2 - sr.left, y: mr.top + mr.height/2 - sr.top };
}

const particles = [];
let raf = null;
function burstGlyphs(chars){
  const m = muzzle();
  const list = Array.from(chars);
  const baseSize = list.length===1 ? 34 : list.length===2 ? 28 : 21;
  list.forEach((ch, i) => {
    const ang = -Math.PI/2 + (Math.random()-0.5) * 1.45 + 0.04;
    const sp = 210 + Math.random()*270;
    particles.push({
      t:'glyph', ch,
      x: m.x + (Math.random()*8-4), y: m.y + (Math.random()*10-5),
      vx: Math.cos(ang)*sp, vy: Math.sin(ang)*sp,
      size: baseSize + Math.random()*8,
      color: PALETTE[(Math.random()*PALETTE.length)|0],
      rot: Math.random()*0.6-0.3, vr: (Math.random()-0.5)*4.2,
      ttl: 1700 + Math.random()*800, life: 0
    });
  });
}
function burstConfetti(n, opts={}){
  const m = muzzle();
  const shapes = opts.shapes || ['rect','circle'];
  for(let i=0;i<n;i++){
    const ang = -Math.PI/2 + (Math.random()-0.5) * 1.7 + 0.06;
    const sp = 190 + Math.random()*430;
    particles.push({
      t: 'conf',
      shape: shapes[(Math.random()*shapes.length)|0],
      x: m.x + (Math.random()*8-4), y: m.y + (Math.random()*14-7),
      vx: Math.cos(ang)*sp, vy: Math.sin(ang)*sp,
      size: 5 + Math.random()*11,
      color: PALETTE[(Math.random()*PALETTE.length)|0],
      rot: Math.random()*6.28, vr:(Math.random()-0.5)*12,
      ttl: 1000 + Math.random()*750, life: 0
    });
  }
}
function burstBeam(){
  const m = muzzle();
  particles.push({ t:'beam', x:m.x-2, y:m.y, len: 220 + Math.random()*60, ttl: 140, life:0 });
}
/* ---------- 枪感粒子：装填、抛糖壳、枪口烟 ---------- */
function drumCenter(){
  const sr = stage.getBoundingClientRect(), dr = drumHot.getBoundingClientRect();
  return { x: dr.left + dr.width/2 - sr.left, y: dr.top + dr.height/2 - sr.top };
}
function spawnSeatShell(color){
  const d = drumCenter();
  const side = Math.random() < .5 ? -1 : 1;
  const r = Math.min(drumHot.offsetWidth, drumHot.offsetHeight) * 0.5;
  particles.push({
    t:'seat', color: color || '#FF8FB3',
    x0: d.x + side * (r * 0.9 + 10 + Math.random()*8), y0: d.y + r * 0.7 + 14,
    x1: d.x, y1: d.y,
    rot: (Math.random() - .5) * 1.6, r: 6.5,
    ttl: 170, life: 0
  });
  kick();
}
function burstCasing(color, i){
  const d = drumCenter();
  const side = (i % 2 ? 1 : -1) * (Math.random() < .75 ? 1 : -1);
  particles.push({
    t:'casing', color: color || '#FF8FB3',
    x: d.x + side*6, y: d.y - 2,
    vx: side * (70 + Math.random()*95),
    vy: -(160 + Math.random()*140),
    size: 6.4 + Math.random()*1.6,
    rot: Math.random()*6.28, vr: (Math.random() < .5 ? -1 : 1) * (7 + Math.random()*7),
    ttl: 1900 + Math.random()*400, life: 0, bounced: false
  });
  kick();
}
function burstSmoke(){
  const m = muzzle();
  const up = app.classList.contains('mode-up');
  for(let k=0;k<3;k++){
    particles.push({
      t:'smoke', x: m.x + (Math.random()*10-5), y: m.y + (Math.random()*8-4),
      vx: up ? (Math.random()*26-13) : (-22 - Math.random()*30),
      vy: -28 - Math.random()*30,
      r: 6 + Math.random()*4, grow: 24 + Math.random()*16,
      ttl: 650 + Math.random()*400, life: 0
    });
  }
  kick();
}
function drawPill(c, w, h){
  const r = h/2;
  c.beginPath();
  c.moveTo(-w/2 + r, -r);
  c.lineTo(w/2 - r, -r);
  c.arc(w/2 - r, 0, r, -Math.PI/2, Math.PI/2);
  c.lineTo(-w/2 + r, r);
  c.arc(-w/2 + r, 0, r, Math.PI/2, Math.PI*1.5);
  c.closePath();
}
function drawShellAt(x, y, rot, color, s, alpha){
  ctx.save(); ctx.translate(x,y); ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color || '#FF8FB3';
  drawPill(ctx, s*1.5, s*0.9);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.6)';
  ctx.beginPath(); ctx.ellipse(-s*0.18, -s*0.2, s*0.34, s*0.14, 0, 0, 6.3); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.45)';
  ctx.fillRect(-s*0.75 + 1, -s*0.28, 1.6, s*0.56);
  ctx.restore();
}
function addStar(x,y,r,rot){ ctx.beginPath(); for(let i=0;i<10;i++){ const rr = i%2? r*0.45 : r; const a = rot + i*Math.PI/5 - Math.PI/2; ctx.lineTo(x+Math.cos(a)*rr, y+Math.sin(a)*rr);} ctx.closePath(); }
function addHeart(x,y,s,rot){ ctx.save(); ctx.translate(x,y); ctx.rotate(rot); ctx.beginPath(); ctx.moveTo(0,s*0.35); ctx.bezierCurveTo(-s*0.8,-s*0.3,-s*0.5,-s*0.95,0,-s*0.4); ctx.bezierCurveTo(s*0.5,-s*0.95,s*0.8,-s*0.3,0,s*0.35); ctx.fill(); ctx.restore(); }

function tick(){
  ctx.clearRect(0,0,S.stageW,S.stageH);
  for(let i=particles.length-1;i>=0;i--){
    const p = particles[i]; p.life += 16;
    const k = p.life / p.ttl;
    if(k >= 1){ particles.splice(i,1); continue; }
    if(p.t==='beam'){
      ctx.globalAlpha = (1-k) * 0.85;
      const g = ctx.createLinearGradient(p.x-p.len,0,p.x,0);
      g.addColorStop(0,'rgba(255,143,179,0)'); g.addColorStop(1,'#FF7FB1');
      ctx.strokeStyle = g; ctx.lineWidth = 3.2; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(p.x-p.len, p.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      ctx.globalAlpha = 1; continue;
    }
    if(p.t==='seat'){
      const e = 1 - Math.pow(1-k, 2.2);
      const x = p.x0 + (p.x1-p.x0)*e, y = p.y0 + (p.y1-p.y0)*e;
      const sc = 1 - 0.45*e;
      drawShellAt(x, y, p.rot + e*2.6, p.color, p.r * sc, k < .8 ? 1 : (1-k)/.2);
      continue;
    }
    if(p.t==='smoke'){
      p.x += p.vx*0.016; p.y += p.vy*0.016; p.vx *= 0.986; p.vy *= 0.986;
      const rr = p.r + k*p.grow;
      const g = ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,rr);
      g.addColorStop(0,'rgba(255,253,246,.85)'); g.addColorStop(.55,'rgba(248,236,218,.42)'); g.addColorStop(1,'rgba(248,236,218,0)');
      ctx.globalAlpha = Math.min(1, k/.18) * (1-k);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x,p.y,rr,0,6.3); ctx.fill();
      continue;
    }
    if(p.t==='casing'){
      p.vy += 600 * 0.016;
      p.x += p.vx * 0.016; p.y += p.vy * 0.016;
      const floor = S.stageH - 9;
      if(p.y > floor && p.vy > 0){
        p.y = floor;
        if(!p.bounced){ p.bounced = true; p.vy = -p.vy * 0.4; p.vx *= 0.68; p.vr *= 0.7; playTink(); }
        else { p.vy = 0; p.vx *= 0.86; p.vr *= 0.8; }
      }
      if(p.x < 7){ p.x = 7; p.vx = Math.abs(p.vx)*0.4; }
      else if(p.x > S.stageW - 7){ p.x = S.stageW - 7; p.vx = -Math.abs(p.vx)*0.4; }
      p.rot += p.vr * 0.016;
      drawShellAt(p.x, p.y, p.rot, p.color, p.size, k < .76 ? 1 : Math.max(0, 1-(k-.76)/.24));
      continue;
    }
    p.vy += (p.t==='glyph'? 46 : 240) * 0.016;
    p.vx *= 0.972; p.vy *= 0.972;
    p.x += p.vx * 0.016; p.y += p.vy * 0.016;
    if(p.x < 18){ p.x = 18; p.vx = Math.abs(p.vx) * 0.32 + 6; }
    if(p.x > S.stageW - 16){ p.x = S.stageW - 16; p.vx = -Math.abs(p.vx) * 0.32; }
    if(p.y < 20){ p.y = 20; p.vy = Math.abs(p.vy) * 0.3; }
    p.rot += p.vr * 0.016;
    const alpha = k < 0.62 ? 1 : Math.max(0, 1-(k-0.62)/0.38);
    ctx.globalAlpha = alpha;
    if(p.t==='glyph'){
      ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.rot);
      ctx.font = p.size + "px KuaiLe, -apple-system, 'PingFang SC', sans-serif";
      ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillStyle = p.color;
      ctx.fillText(p.ch, 0, 0);
      ctx.restore();
    } else {
      if(p.shape==='star'){ ctx.fillStyle=p.color; addStar(p.x,p.y,p.size,p.rot); ctx.fill(); }
      else if(p.shape==='heart'){ ctx.fillStyle=p.color; addHeart(p.x,p.y,p.size,p.rot); }
      else if(p.shape==='circle'){ ctx.fillStyle=p.color; ctx.beginPath(); ctx.arc(p.x,p.y,p.size*0.45,0,6.3); ctx.fill(); }
      else { ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.rot); ctx.fillStyle=p.color; ctx.fillRect(-p.size*0.5,-p.size*0.28,p.size,p.size*0.56); ctx.restore(); }
    }
  }
  ctx.globalAlpha = 1;
  if(particles.length) raf = requestAnimationFrame(tick); else { raf = null; ctx.clearRect(0,0,S.stageW,S.stageH); }
}
function kick(){ if(!raf) raf = requestAnimationFrame(tick); }

/* ---------- sound ---------- */
let AC = null;
function ac(){ if(!AC){ try{ AC = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} } if(AC && AC.state==='suspended') AC.resume(); return AC; }
function noiseBuf(c, dur){ const b = c.createBuffer(1, c.sampleRate*dur, c.sampleRate); const d = b.getChannelData(0); for(let i=0;i<d.length;i++) d[i] = (Math.random()*2-1) * (1-i/d.length); return b; }
function playShot(i){
  if(!S.sound) return; const c = ac(); if(!c) return; const t = c.currentTime;
  const o = c.createOscillator(), g = c.createGain();
  o.type='sine'; o.frequency.setValueAtTime(480 + i*24, t); o.frequency.exponentialRampToValueAtTime(120, t+0.11);
  g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.001, t+0.14);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t+0.15);
  const n = c.createBufferSource(); n.buffer = noiseBuf(c, 0.16);
  const f = c.createBiquadFilter(); f.type='bandpass'; f.frequency.value = 1100 + i*90; f.Q.value = 0.9;
  const ng = c.createGain(); ng.gain.setValueAtTime(0.16, t); ng.gain.exponentialRampToValueAtTime(0.001, t+0.15);
  n.connect(f).connect(ng).connect(c.destination); n.start(t);
  const s = c.createOscillator(), sg = c.createGain();
  s.type='triangle'; s.frequency.setValueAtTime(1700 + i*120, t+0.02); sg.gain.setValueAtTime(0.05, t+0.02); sg.gain.exponentialRampToValueAtTime(0.001, t+0.12);
  s.connect(sg).connect(c.destination); s.start(t+0.02); s.stop(t+0.13);
  /* 低频 thump：每发下面垫一层，越打越有分量 */
  const sub = c.createOscillator(), subg = c.createGain();
  sub.type='sine'; sub.frequency.setValueAtTime(112 - i*4, t); sub.frequency.exponentialRampToValueAtTime(46, t+0.16);
  subg.gain.setValueAtTime(0.3, t); subg.gain.exponentialRampToValueAtTime(0.001, t+0.19);
  sub.connect(subg).connect(c.destination); sub.start(t); sub.stop(t+0.2);
}
function playTick(f=900, vol=0.08){ if(!S.sound) return; const c = ac(); if(!c) return; const t=c.currentTime; const o=c.createOscillator(), g=c.createGain(); o.type='square'; o.frequency.value=f; g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.05); o.connect(g).connect(c.destination); o.start(t); o.stop(t+0.06); }
/* 逐发装填：一声棘轮咔哒，音高随发数往上走 */
function playSeat(k){
  if(!S.sound) return; const c = ac(); if(!c) return; const t = c.currentTime;
  const n = c.createBufferSource(); n.buffer = noiseBuf(c, 0.05);
  const f = c.createBiquadFilter(); f.type='bandpass'; f.frequency.value = 1900 + k*160; f.Q.value = 3.5;
  const ng = c.createGain(); ng.gain.setValueAtTime(0.22, t); ng.gain.exponentialRampToValueAtTime(0.001, t+0.045);
  n.connect(f).connect(ng).connect(c.destination); n.start(t);
  const o = c.createOscillator(), og = c.createGain();
  o.type='square'; o.frequency.setValueAtTime(360 + k*34, t); o.frequency.exponentialRampToValueAtTime(190 + k*16, t+0.05);
  og.gain.setValueAtTime(0.07, t); og.gain.exponentialRampToValueAtTime(0.001, t+0.06);
  o.connect(og).connect(c.destination); o.start(t); o.stop(t+0.065);
}
/* 装满六发：两下高通的锁扣咔哒 + 一记低频落锁 */
function playLock(){
  if(!S.sound) return; const c = ac(); if(!c) return; const t = c.currentTime;
  [0, 0.07].forEach((d, idx)=>{
    const n = c.createBufferSource(); n.buffer = noiseBuf(c, 0.04);
    const f = c.createBiquadFilter(); f.type='highpass'; f.frequency.value = 1400 + idx*500;
    const g = c.createGain(); g.gain.setValueAtTime(0.18, t+d); g.gain.exponentialRampToValueAtTime(0.001, t+d+0.035);
    n.connect(f).connect(g).connect(c.destination); n.start(t+d);
  });
  const o = c.createOscillator(), og = c.createGain();
  o.type='sine'; o.frequency.setValueAtTime(190, t+0.07); o.frequency.exponentialRampToValueAtTime(85, t+0.23);
  og.gain.setValueAtTime(0.3, t+0.07); og.gain.exponentialRampToValueAtTime(0.001, t+0.28);
  o.connect(og).connect(c.destination); o.start(t+0.07); o.stop(t+0.29);
}
/* 空仓干拨 */
function playDry(){
  if(!S.sound) return; const c = ac(); if(!c) return; const t = c.currentTime;
  const n = c.createBufferSource(); n.buffer = noiseBuf(c, 0.05);
  const f = c.createBiquadFilter(); f.type='bandpass'; f.frequency.value = 1300; f.Q.value = 2.2;
  const g = c.createGain(); g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t+0.04);
  n.connect(f).connect(g).connect(c.destination); n.start(t);
  const o = c.createOscillator(), og = c.createGain();
  o.type='triangle'; o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(140, t+0.05);
  og.gain.setValueAtTime(0.08, t); og.gain.exponentialRampToValueAtTime(0.001, t+0.06);
  o.connect(og).connect(c.destination); o.start(t); o.stop(t+0.07);
}
/* 糖壳落地的一声脆响 */
function playTink(){
  if(!S.sound) return; const c = ac(); if(!c) return; const t = c.currentTime;
  [0, 0.045].forEach((d, idx)=>{
    const o = c.createOscillator(), g = c.createGain();
    o.type='triangle'; o.frequency.value = 2600 + Math.random()*900 - idx*300;
    g.gain.setValueAtTime(0.035, t+d); g.gain.exponentialRampToValueAtTime(0.001, t+d+0.09);
    o.connect(g).connect(c.destination); o.start(t+d); o.stop(t+d+0.1);
  });
}
function playChime(){ if(!S.sound) return; const c=ac(); if(!c) return; const t=c.currentTime; [784, 1046].forEach((f,i)=>{ const o=c.createOscillator(), g=c.createGain(); o.type='sine'; o.frequency.value=f; g.gain.setValueAtTime(0.001,t+i*0.09); g.gain.linearRampToValueAtTime(0.09,t+i*0.09+0.02); g.gain.exponentialRampToValueAtTime(0.001,t+i*0.09+0.3); o.connect(g).connect(c.destination); o.start(t+i*0.09); o.stop(t+i*0.09+0.32); }); }

/* ---------- UI building ---------- */
const cellsEl = $('#ammoCells');
for(let i=0;i<6;i++){ const d=document.createElement('span'); d.className='cell'; cellsEl.appendChild(d); }
function renderAmmo(filled=0){
  $$('#ammoCells .cell').forEach((c,i)=>{
    c.className = 'cell' + (i<filled ? ' on c'+((i%4)||0) : '');
  });
  $('#ammoCount').textContent = filled + '/6';
  const btn = $('#loadBtn');
  btn.disabled = S.busy;
}
function renderJar(){
  $('#jarCount').textContent = S.candies;
  lsSet('ty_candies', S.candies);
}
function jarSVG(n){
  const cap = Math.min(n, 12);
  const spots = [[46,112],[64,102],[82,114],[56,126],[76,124],[90,98],[42,90],[60,84],[84,86],[70,112],[88,120],[50,118]];
  const cols = ['#FF8FB3','#FFD46B','#8FE3C6','#BFAFEC','#FF8E72','#63BDF2'];
  let dots = '';
  for(let i=0;i<cap;i++){
    const p = spots[i%spots.length];
    dots += '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="8.2" fill="'+cols[i%cols.length]+'"/><circle cx="'+(p[0]-2.6)+'" cy="'+(p[1]-2.8)+'" r="2" fill="rgba(255,255,255,.55)"/>';
  }
  return '<svg width="126" height="150" viewBox="0 0 126 150">'+
    '<rect x="38" y="10" width="50" height="14" rx="7" fill="#E6D8C3"/>'+
    '<rect x="32" y="22" width="62" height="10" rx="5" fill="#F0E4D2"/>'+
    '<path d="M26 34h74v86a18 18 0 01-18 18H44a18 18 0 01-18-18V34z" fill="#FFF7E8"/>'+
    dots+
    '<path d="M26 34h74v86a18 18 0 01-18 18H44a18 18 0 01-18-18V34z" fill="rgba(255,255,255,.16)" stroke="#D9C7B0" stroke-width="3"/>'+
    '<path d="M36 44c4-1 8-1 12 0v70" stroke="rgba(255,255,255,.85)" stroke-width="5" stroke-linecap="round" fill="none"/>'+
    '</svg>';
}

/* emoji row */
const emojiRow = $('#emojiRow');
EMOJIS.forEach(e => { const b=document.createElement('button'); b.textContent=e; b.type='button'; b.onclick=()=>{ insertAtCaret(moodText, e); playTick(1100,.05); }; emojiRow.appendChild(b); });
function insertAtCaret(el, txt){
  const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? el.value.length;
  el.value = el.value.slice(0,s) + txt + el.value.slice(e);
  el.selectionStart = el.selectionEnd = s + txt.length;
}

/* suggestions */
function renderChips(){
  const chips = $('#chips'); chips.innerHTML='';
  const list = STR[LANG].suggest;
  list[S.suggIdx % list.length].forEach(s => {
    const b = document.createElement('button'); b.className='chip'; b.type='button'; b.textContent = s;
    b.onclick = ()=>{ moodText.value = s; moodText.focus(); playTick(980,.05); };
    chips.appendChild(b);
  });
}
renderChips();
$('#rerollBtn').onclick = ()=>{ S.suggIdx++; renderChips(); playTick(760,.06); };

/* tabs */
function setTab(tab){
  S.tab = tab;
  $('#tabFw').classList.toggle('on', tab==='fw'); $('#tabEm').classList.toggle('on', tab==='em');
  $('#paneFw').classList.toggle('on', tab==='fw'); $('#paneEm').classList.toggle('on', tab==='em');
  playTick(860,.05);
}
$('#tabFw').onclick = ()=>setTab('fw'); $('#tabEm').onclick = ()=>setTab('em');
$$('.fw-opt').forEach(b => b.onclick = ()=>{ const k=b.dataset.fw; const cnt=Object.values(S.fw).filter(Boolean).length; if(S.fw[k] && cnt<=1){ playTick(520,.05); return; } S.fw[k]=!S.fw[k]; b.classList.toggle('on', S.fw[k]); playTick(880,.05); });
$('#clearFwBtn').onclick = ()=>{ S.fw={confetti:true,star:true,heart:true}; $$('.fw-opt').forEach(b=>b.classList.add('on')); playTick(760,.06); };

/* sheet */
function haptic(p){
  try {
    if(navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p);
  } catch(e){}
}
let muzzleTimer = null;
function flashMuzzle(){
  muzzleDot.classList.remove('fire'); void muzzleDot.offsetWidth; muzzleDot.classList.add('fire');
  clearTimeout(muzzleTimer);
  muzzleTimer = setTimeout(()=>muzzleDot.classList.remove('fire'), 260);
}
/* 主按钮与提示气泡的文案都由状态决定（装填中 / 已上膛 / 待装弹），中英切换时也走这里 */
function paintLoadState(){
  const label = $('#loadLabel'), sub = $('#loadSub'), btn = $('#loadBtn');
  if(S.loading){
    label.textContent = t('loading');
    sub.textContent = fmt(t('seatLeft'), { n: 6 - S.loadCount });
  } else if(S.armed){
    label.textContent = t('fireBtn');
    sub.textContent = t('fireSub');
  } else {
    label.textContent = t('loadBtn');
    sub.textContent = t('loadSub');
  }
  btn.disabled = S.busy;
}
function showHint(on, armed=false){
  S.hintOn = on; S.hintArmed = armed;
  hintBubble.classList.toggle('show', on);
  /* 收起时保留当前位置与文案，让气泡原地淡出（否则会瞬移到装弹位置、变成另一句话） */
  if(on){
    hintBubble.classList.toggle('armed', armed && !S.loading);
    hintBubble.textContent = S.loading ? t('hintSeat') : (armed ? t('hintFire') : t('hintLoad'));
  }
  drumHot.classList.toggle('hint', on && (!armed || S.loading));
  triggerHot.classList.toggle('hint', on && armed && !S.loading);
}
function openSheet(){
  if(S.busy) return;
  sheet.classList.add('open'); mask.classList.add('show');
  S.opened = true; showHint(false); toast.classList.remove('show');
  setTimeout(()=>{ if(S.tab==='em' && window.innerWidth>700 && false) moodText.focus(); }, 420);
}
function closeSheet(){ sheet.classList.remove('open'); mask.classList.remove('show'); }
/* 装填中：点弹仓/枪身/扳机/弹仓格都等于装一发；点过之后紧跟的 click 要吞掉，别误开面板 */
document.addEventListener('pointerdown', ()=>{ S.seatTap = false; }, true);
drumHot.addEventListener('pointerdown', (e)=>{
  if(!S.loading) return;
  e.preventDefault();
  S.seatTap = true;
  seatShell();
});
drumHot.onclick = ()=>{
  if(S.seatTap){ S.seatTap = false; return; }
  if(S.loading){ seatShell(); return; }
  if(S.busy) return;
  if(S.armed) disarm();
  openSheet();
};
triggerHot.addEventListener('pointerdown', (e)=>{
  e.preventDefault();
  if(S.loading){ seatShell(); return; }
  fireTap();
});
cellsEl.addEventListener('click', ()=>{ if(S.loading) seatShell(); });
$('#loadBtn').onclick = ()=>{ if(S.armed) fireTap(); else openSheet(); };
$('#sheetClose').onclick = closeSheet;
$('#skinBtn').onclick = openSkin; $('#skinClose').onclick = closeSkin;
mask.onclick = ()=>{ closeSheet(); closeSkin(); };
$('#toastAgain').onclick = ()=>{ toast.classList.remove('show'); openSheet(); };
$('#toastDone').onclick = ()=>{ toast.classList.remove('show'); openResult(); };

$('#clearBtn').onclick = ()=>{ moodText.value=''; moodText.focus(); };

/* ---------- load & fire ---------- */
function makeChunks(raw, n=6){
  const chars = Array.from(raw.replace(/\s+/g,''));
  if(chars.length === 0) return Array(n).fill('💥');
  const out = []; const m = chars.length;
  for(let i=0;i<n;i++){
    const a = Math.floor(i*m/n), b = Math.floor((i+1)*m/n);
    out.push(chars.slice(a,b).join('') || chars[i%m]);
  }
  return out;
}
function startLoad(kind){
  if(S.busy) return;
  let chunks, colors;
  if(kind==='emotion'){
    const raw = moodText.value.trim();
    if(!raw){ moodText.classList.remove('shake'); void moodText.offsetWidth; moodText.classList.add('shake'); moodText.focus(); return; }
    chunks = makeChunks(raw, 6);
    colors = ['#FF8FB3','#FFB258','#5FD3B0','#B494F2','#63BDF2','#FFD35C'];
  } else {
    const sel = Object.keys(S.fw).filter(k=>S.fw[k]);
    if(sel.length===0) return;
    chunks = Array.from({length:6}, ()=> '✦');
    colors = ['#FFD35C','#FF8FB3','#8FE3C6','#BFAFEC','#FFB258','#63BDF2'];
  }
  S.busy = true; S.kind = kind; S.chunks = chunks; S.colors = colors;
  S.loading = false; S.loadCount = 0;
  $('#toast').classList.remove('show');
  const btn = kind==='emotion' ? $('#loadEmBtn') : $('#loadFwBtn');
  const key = btn.getAttribute('data-i18n');
  btn.textContent = t('loading'); btn.disabled = true;
  renderAmmo(0);
  playTick(1200,.07);
  setTimeout(()=>{
    closeSheet();
    setTimeout(()=>{
      btn.textContent = t(key); btn.disabled = false;
      beginSeating();
    }, 240);
  }, 220);
}
function beginSeating(){
  S.loading = true; S.loadCount = 0; S.busy = true; S.armed = false;
  app.classList.remove('armed');
  app.classList.add('loading');
  drumRing.style.transition = 'none';
  drumRing.style.transform = 'rotate(0deg)';
  S.drumStep = 0;
  void drumRing.offsetWidth;
  drumRing.style.transition = '';
  renderAmmo(0);
  paintLoadState();
  showHint(true, false);
  playTick(1320,.07);
}
/* 一次点击装一发：逐发填充由玩家自己点，不再一口气自动装满 */
function seatShell(){
  if(!S.loading || S.loadCount >= 6) return;
  const k = S.loadCount++;
  const color = (S.colors && S.colors[k]) || PALETTE[k % PALETTE.length];
  renderAmmo(S.loadCount);
  const cell = $$('#ammoCells .cell')[k];
  if(cell){ cell.classList.add('pop'); setTimeout(()=>cell.classList.remove('pop'), 260); }
  gunImg.classList.remove('seat'); void gunImg.offsetWidth; gunImg.classList.add('seat');
  drumHot.classList.remove('seatTap'); void drumHot.offsetWidth; drumHot.classList.add('seatTap');
  setTimeout(()=>drumHot.classList.remove('seatTap'), 240);
  spawnSeatShell(color);
  stepDrum(++S.drumStep);
  playSeat(k);
  haptic(8);
  if(S.loadCount >= 6){
    /* 六发齐了：锁扣一声，停顿一下再上膛；这 260ms 里 S.loading 仍为 true，多余点击进不来 */
    showHint(false);
    gunImg.classList.remove('lock'); void gunImg.offsetWidth; gunImg.classList.add('lock');
    playLock();
    haptic(16);
    S.lockTimer = setTimeout(armGun, 260);
  } else {
    paintLoadState();
  }
}
$('#loadEmBtn').onclick = ()=> startLoad('emotion');
$('#loadFwBtn').onclick = ()=> startLoad('fw');

function fireOne(i, big){
  const cell = $$('#ammoCells .cell')[i];
  if(cell) cell.className = 'cell';
  $('#ammoCount').textContent = (5-i) + '/6';
  gunWrap.classList.remove('recoil','big'); void gunWrap.offsetWidth; gunWrap.classList.add('recoil');
  if(big) gunWrap.classList.add('big');
  flashMuzzle();
  burstCasing((S.colors && S.colors[i]) || PALETTE[i % PALETTE.length], i);
  stepDrum(++S.drumStep);
  haptic(14);
  playShot(i);
  burstBeam();
  if(S.kind==='emotion'){
    burstGlyphs(S.chunks[i]);
    burstConfetti(9, {glyphShare:0});
  } else {
    const shapes = [];
    if(S.fw.confetti) shapes.push('rect','circle','star');
    if(S.fw.star) shapes.push('star','star');
    if(S.fw.heart) shapes.push('heart','heart');
    for(let k=0;k<3;k++) burstConfetti(16, {shapes});
  }
  kick();
  S.shots++;
}
function armGun(){
  S.busy = false; S.armed = true; S.loading = false; S.shotIdx = 0;
  S.combo = 0; S.comboMax = 0; S.score = 0; S.lastTap = 0;
  S.roundStart = Date.now();
  app.classList.remove('loading'); app.classList.add('armed');
  $('#comboChip').classList.remove('show');
  $('#toast').classList.remove('show');
  paintLoadState();
  showHint(true, true);
  playTick(1250,.05);
}
function disarm(){
  S.armed = false; S.loading = false; S.shotIdx = 0;
  app.classList.remove('armed','loading');
  showHint(false); renderAmmo(0);
  paintLoadState();
}
/* 空仓干拨：没上膛时点扳机只给一声空响 + 提示，不消耗子弹 */
function dryFire(){
  S.armedLock = true; setTimeout(()=>{ S.armedLock = false; }, 160);
  gunImg.classList.remove('dry'); void gunImg.offsetWidth; gunImg.classList.add('dry');
  playDry();
  haptic(6);
  if(!hintBubble.classList.contains('show')) showHint(true, false);
  hintBubble.classList.remove('nudge'); void hintBubble.offsetWidth; hintBubble.classList.add('nudge');
  setTimeout(()=>hintBubble.classList.remove('nudge'), 340);
}
function fireTap(){
  if(S.loading || S.busy || S.armedLock) return;
  if(!S.armed){ dryFire(); return; }
  S.armedLock = true; setTimeout(()=>{ S.armedLock = false; }, 180);
  const now = performance.now();
  S.combo = (now - S.lastTap < 1500) ? S.combo + 1 : 1;
  S.lastTap = now;
  if(S.combo > S.comboMax) S.comboMax = S.combo;
  S.score += 10 + (S.combo - 1) * 2;
  const big = S.combo >= 3 || S.shotIdx === 5;
  const last = S.shotIdx === 5;
  fireOne(S.shotIdx, big);
  if(last) burstSmoke();
  if(S.combo >= 2) showCombo(S.combo);
  S.shotIdx++;
  if(S.shotIdx >= 6){
    S.armed = false; S.busy = true; showHint(false);
    app.classList.remove('armed');
    S.volleyTimer = setTimeout(endVolley, 950);
  }
}
function endVolley(){
  S.busy = false; S.armed = false; S.loading = false;
  app.classList.remove('armed','loading');
  /* 一局打完 → 父页面在舞台下方挂结算广告（广告不能放进 iframe） */
  try {
    if (window.parent && window.parent !== window)
      window.parent.postMessage({ type:'game-done', game:'sugar-shell', seconds: Math.round((Date.now()-S.roundStart)/1000) }, '*');
  } catch(e){}
  const fullCombo = S.comboMax >= 6;
  S.candies += fullCombo ? 2 : 1;
  renderJar();
  const jp = $('#jarPill'); jp.classList.remove('bump'); void jp.offsetWidth; jp.classList.add('bump');
  playChime();
  haptic(fullCombo ? [16,28,16] : 12);
  $('#toastEm').textContent = fmt(fullCombo ? t('toastFull') : t('toastOne'), { n: S.score });
  toast.classList.add('show');
  renderAmmo(0);
  paintLoadState();
}

/* result */
function renderResult(){
  $('#resCandy').textContent = S.candies;
  $('#resMeta').textContent = S.comboMax ? fmt(t('resMeta'), { c: S.comboMax, n: S.score }) : t('resMetaEmpty');
  $('#jarBox').innerHTML = jarSVG(S.candies);
}
function openResult(){
  renderResult();
  $('#result').classList.add('show');
}
$('#toastDone').onclick = ()=>{ toast.classList.remove('show'); openResult(); };
$('#resAgain').onclick = ()=>{ $('#result').classList.remove('show'); setTimeout(openSheet, 220); };
$('#resClose').onclick = ()=>{ $('#result').classList.remove('show'); showHint(true); };

/* sound toggle */
$('#soundBtn').onclick = ()=>{
  S.sound = !S.sound;
  lsSet('ty_sound', S.sound ? '1' : '0');
  $('#sndWave').style.opacity = S.sound ? 1 : .18;
  if(S.sound) playTick(1000,.06);
};

/* ---------- skins ---------- */
const SKINS = [{"id": "mint", "bg": "linear-gradient(160deg,#E7F8F0,#FBF7E9)", "dark": false, "img": "./assets/gun-mint.webp"}, {"id": "berry", "bg": "linear-gradient(160deg,#FFE9F0,#FFF8F1)", "dark": false, "img": "./assets/gun-berry.webp"}, {"id": "lemon", "bg": "linear-gradient(160deg,#FFF6D0,#FFFBF0)", "dark": false, "img": "./assets/gun-lemon.webp"}, {"id": "galaxy", "bg": "linear-gradient(160deg,#2E2657,#55459B)", "dark": true, "img": "./assets/gun-galaxy.webp"}];
let skinIdx = +(lsGet('ty_skin', 0) || 0);
if(!(skinIdx >= 0 && skinIdx < SKINS.length)) skinIdx = 0;
function applySkin(i, pop){
  skinIdx = ((i % SKINS.length) + SKINS.length) % SKINS.length;
  const s = SKINS[skinIdx];
  gunImg.src = s.img;
  lsSet('ty_skin', skinIdx);
  $$('.skin-card').forEach((c,k)=>c.classList.toggle('on', k===skinIdx));
  if(pop){ gunImg.classList.remove('swap'); void gunImg.offsetWidth; gunImg.classList.add('swap'); }
}
function buildSkinGrid(){
  const grid = $('#skinGrid'); grid.innerHTML = '';
  SKINS.forEach((s,i)=>{
    const b = document.createElement('button');
    b.className = 'skin-card' + (s.dark ? ' dark' : '');
    b.style.background = s.bg;
    const nm = STR[LANG].skins[s.id] || s.id;
    b.innerHTML = '<img src="'+s.img+'" alt="'+nm+'"><span>'+nm+'</span>';
    b.onclick = ()=>{ applySkin(i, true); playTick(980,.06); setTimeout(closeSkin, 240); };
    grid.appendChild(b);
  });
}
function openSkin(){ if(S.busy) return; closeSheet(); $('#skinSheet').classList.add('open'); mask.classList.add('show'); playTick(900,.05); }
function closeSkin(){ $('#skinSheet').classList.remove('open'); if(!sheet.classList.contains('open')) mask.classList.remove('show'); }

/* ---------- combo ---------- */
let comboTimer = null;
function showCombo(n){
  const c = $('#comboChip');
  c.innerHTML = fmt(t('combo'), { n: n });
  c.classList.add('show');
  clearTimeout(comboTimer);
  comboTimer = setTimeout(()=>c.classList.remove('show'), 1250);
}

/* ---------- mode: mobile up / desktop left ---------- */
const mqWide = window.matchMedia('(min-width: 900px)');
function setMode(){
  const wide = mqWide.matches;
  app.classList.toggle('wide', wide);
  app.classList.toggle('mode-up', !wide);
  requestAnimationFrame(()=>{ fitCanvas(); showHint(S.hintOn, S.hintArmed); });
  setTimeout(fitCanvas, 120);
}
if(mqWide.addEventListener) mqWide.addEventListener('change', setMode);
window.addEventListener('resize', ()=>setTimeout(fitCanvas, 60));

/* ---------- 语言切换 ---------- */
function applyI18n(){
  document.documentElement.lang = (LANG === 'zh') ? 'zh-CN' : 'en';
  document.documentElement.setAttribute('data-lang', LANG);
  document.title = t('brand');
  $$('[data-i18n]').forEach(el => { el.textContent = t(el.getAttribute('data-i18n')); });
  $$('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
  $$('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
  $$('[data-i18n-ph]').forEach(el => { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph'))); });
  $$('[data-i18n-alt]').forEach(el => { el.setAttribute('alt', t(el.getAttribute('data-i18n-alt'))); });
  $('#langLabel').textContent = (LANG === 'zh') ? 'EN' : '中';
  /* 按钮当前状态决定文案：装填中 / 已上膛「开打！」/ 没上膛「装弹」 */
  paintLoadState();
  renderChips();
  buildSkinGrid(); applySkin(skinIdx, false);
  showHint(S.hintOn, S.hintArmed);
  if (toast.classList.contains('show'))
    $('#toastEm').textContent = fmt(S.comboMax >= 6 ? t('toastFull') : t('toastOne'), { n: S.score });
  if ($('#result').classList.contains('show')) renderResult();
}
function setLang(l, fromParent){
  if (l !== 'zh' && l !== 'en') return;
  if (l === LANG && fromParent) return;
  LANG = l;
  try { localStorage.setItem(LANG_KEY, LANG); } catch(e){}
  applyI18n();
  if (!fromParent){
    try {
      if (window.parent && window.parent !== window)
        window.parent.postMessage({ type:'sugar-shell-lang', lang:LANG }, '*');
    } catch(e){}
  }
}
$('#langBtn').onclick = ()=>{ setLang(LANG === 'zh' ? 'en' : 'zh', false); playTick(1000,.06); };
/* 父页面（详情页上的切换）也能改语言 */
window.addEventListener('message', (e)=>{
  const d = e.data;
  if (!d || d.type !== 'sugar-shell-lang') return;
  setLang(d.lang, true);
});

/* init */
applyI18n();
$('#sndWave').style.opacity = S.sound ? 1 : .18;
renderJar(); renderAmmo(0); showHint(true); setTab('em'); setMode();
window.addEventListener('keydown', e=>{ if(e.key==='Escape'){ closeSheet(); } });