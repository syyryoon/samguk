/* =====================================================================
   전투 규칙, 입력, 적 인공지능, 화면. 데이터는 data.js, 도트는 sprites.js
   ===================================================================== */
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cv = $('cv'), ctx = cv.getContext('2d');

/* ---------- 저장 ---------- */
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); netMark(k); return true; } catch { return false; } }, del(k) { try { localStorage.removeItem(k); netMark(k); } catch {} } };
let save = Object.assign({ stars: [], lv: {}, team: [...CAMPS.sh.trio], own: null, xp: {}, gold: 0, pulls: 0, pity: 0, v: 4, snd: true, fast: false }, { ...(s => s && !s.v ? { v: 1 } : {})(store.get('samTac', null)), ...store.get('samTac', {}) });
const persist = () => store.set('samTac', save);
/* 관문이 중간에 추가될 때마다 예전 별과 이어하기 번호를 새 자리로 옮김. v2: 낙양·남군·익양, v3: 강동·소패 */
{ const old = save.v || 1, at = i => { if (old < 2) i += (i > 2) + 2 * (i > 6); if (old < 3) i += 2 * (i > 4); return i; };
  if (old < 3) { const n = []; save.stars.forEach((v, i) => { if (v) n[at(i)] = v; }); save.stars = Array.from(n, v => v || 0); save.v = 3; const b = store.get('samTacB', null); if (b) { b.si = at(b.si); store.set('samTacB', b); }
    const top = Math.max(1, ...Object.values(save.lv)); for (const k of ['jiangwei', 'diaochan']) save.lv[k] = Math.max(save.lv[k] || 1, top - 2); persist(); } }
/* v4: 주점이 생김. 예전 기록은 따로 남기고, 데리고 다니던 부대는 그대로, 나머지 장수는 모은 별만큼 금으로 돌려줌 */
if (!save.own) { save.own = {}; if (save.v < 4) { store.set('samTac_v3', save); store.del('samTacB'); save.camp = 'sh'; for (const k of [...CAMPS.sh.trio, ...save.team]) if (HEROES[k]) save.own[k] = 0; save.gold = 200 + 100 * save.stars.reduce((a, b) => a + (b || 0), 0); save.v = 4; persist(); } }
/* 나라 고르기가 생기기 전 기록은 촉나라. 아직 아무것도 안 했으면 새로 고르게 함 */
if (save.camp === undefined) { save.camp = save.stars.some(Boolean) || save.pulls || store.get('samTacB', null) ? 'sh' : ''; if (!save.camp) { save.own = {}; save.team = []; } }
setCamp(save.camp);
/* 나라마다 기록을 따로 보관하고 바꿔 끼움 */
const slotOf = c => c === save.camp ? { s: save } : store.get('samTacN_' + c, null);
function useCamp(c) {
  if (c !== save.camp) {
    if (save.camp && !store.set('samTacN_' + save.camp, { s: save, b: store.get('samTacB', null) })) return false;
    const o = store.get('samTacN_' + c, null), { snd, fast } = save, T = CAMPS[c].trio; save = { stars: [], lv: {}, xp: {}, gold: 200, pulls: 0, pity: 0, v: 4, team: [...T], own: Object.fromEntries(T.map(k => [k, 0])), ...(o ? o.s : {}), camp: c, snd, fast };
    if (o && o.b) store.set('samTacB', o.b); else store.del('samTacB'); if (!persist()) return false; setCamp(c);
    for (const k of Object.keys(save.own)) if (SPR[k] && !SPR[k].fine) { const o = cust[k] || SHEETS[k]; if (o) loadSheet(k, o); }
  } return true;
}
/* 이 장수가 주점에 나타나려면 이겨야 하는 관문(0이면 처음부터) */
const fromOf = k => nationOf(k) === (save.camp || 'sh') ? 0 : HEROES[k].from || CAMPS[save.camp]?.lock[k] || 0;
let B = null;                                /* 진행 중인 전투 */
let ui = { m: 'none' };                      /* 입력 상태 */
let runId = 0;                               /* 전투를 나가면 이전 연출을 끊음 */
let auto = false, danger = false;

/* ---------- 소리 ---------- */
let ac = null;
const tone = (f, t, d, type = 'square', v = .05, to = f) => { if (!save.snd || !ac) return; const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(Math.max(30, to), s + d); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d); };
const SFX = { tap: () => tone(660, 0, .05), step: () => tone(190, 0, .05, 'triangle', .07), hit: () => { tone(240, 0, .12, 'sawtooth', .08, 60); tone(900, 0, .04, 'square', .03, 300); }, crit: () => { tone(320, 0, .2, 'sawtooth', .1, 50); tone(1200, 0, .1, 'square', .04, 300); }, swing: () => tone(700, 0, .1, 'triangle', .05, 160), tick: () => tone(420, 0, .05, 'square', .04, 140), heal: () => [523, 659, 784].forEach((f, i) => tone(f, i * .07, .15, 'triangle', .07)), skill: () => [196, 262, 330, 392, 523].forEach((f, i) => tone(f, i * .05, .16, 'square', .05)), die: () => tone(300, 0, .4, 'triangle', .09, 50), win: () => [392, 392, 392, 523, 659, 784].forEach((f, i) => tone(f, i * .13, .22, 'square', .05)), lose: () => [330, 294, 247, 196].forEach((f, i) => tone(f, i * .2, .3, 'triangle', .08)), turn: () => { tone(392, 0, .1); tone(523, .1, .16); } };
addEventListener('pointerdown', () => { if (!ac) try { ac = new (window.AudioContext || webkitAudioContext)(); } catch {} else if (ac.state === 'suspended') ac.resume(); }, true);

/* ---------- 유닛 ---------- */
const defOf = u => u.side ? FOES[u.key] : HEROES[u.key];
function mkUnit(key, side, x, y, ai, elv, like) {
  const d = side ? FOES[like || key] : HEROES[key], lv = side ? (elv || 1) : (save.lv[key] || 1), k = GROW ** (lv - 1) * (side ? 1 : 1 + AWAKE * (save.own[key] || 0));
  return { id: 0, key, side, x, y, px: x, py: y, hp: Math.round(d.hp * k), mhp: Math.round(d.hp * k), atk: Math.round(d.atk * k), def: Math.round(d.def * k), lv: Math.max(1, Math.round(lv)), sp: side ? 0 : 1, done: false, moved: 0, stun: 0, weak: 0, ai: ai || '', dir: side ? 2 : 3, lift: 0, fade: 1, flash: 0 };
}
const alive = s => B.units.filter(u => u.hp > 0 && (s === undefined || u.side === s));
const at = (x, y) => B.units.find(u => u.hp > 0 && u.x === x && u.y === y);
const inside = (x, y) => y >= 0 && y < B.H && x >= 0 && x < B.W;
const ter = (x, y) => { const t = B.st.map[y][x], n = ART[B.st.art]?.names?.[t]; return n ? { ...TER[t], n } : TER[t]; };
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const cost = (u, x, y) => { const t = ter(x, y); return t.nocav && defOf(u).cls === 'cav' ? 99 : t.c; };
const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const ht = (x, y) => +B.st.h[y][x];          /* 칸 높이 */
const SWIM = 2, BREATH = 3; const inSea = u => TER[B.st.map[u.y][u.x]].sea;
const CLIMB = 2;                             /* 한 걸음에 오르내리는 한계 */
/* 공격이 닿는가: 근접은 높이 차 3까지, 활은 2단 이상 높으면 사거리 +1 */
function canHit(u, from, to) { if (TER[B.st.map[from.y][from.x]].sea) return false; const R = CLS[defOf(u).cls].r, dh = ht(from.x, from.y) - ht(to.x, to.y), d = Math.abs(from.x - to.x) + Math.abs(from.y - to.y); if (d < R[0]) return false; if (R[1] === 1) return d === 1 && Math.abs(dh) <= 3; return d <= R[1] + (R[0] === 2 && dh >= 2 ? 1 : 0); }
const dirTo = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 1) : (dy > 0 ? 2 : 3); };
/* 방향: 0 앞, 1 옆, 2 뒤 */
const facing = (a, b) => { const d = dirTo(b, a); return d === b.dir ? 0 : d === (b.dir ^ 1) ? 2 : 1; };
const K = (x, y) => y * 100 + x;

/* 이동 가능 칸: Map(key → {x,y,c,from}) */
function reach(u, mv, free) {
  /* 바다: 뛰어들거나 뱃전을 기어오르면 이동이 끝남. 물속에서 시작하면 2칸, 오르는 것은 배 옆에서 시작했을 때만 */
  const sea = (x, y) => TER[B.st.map[y][x]].sea, wet0 = sea(u.x, u.y); if (wet0 && !free) mv = Math.min(mv, SWIM);
  const m = new Map([[K(u.x, u.y), { x: u.x, y: u.y, c: 0, from: null }]]), q = [m.get(K(u.x, u.y))];
  while (q.length) {
    q.sort((a, b) => a.c - b.c); const n = q.shift(); if (n.end) continue; const ns = sea(n.x, n.y);
    for (const [dx, dy] of DIR) {
      const x = n.x + dx, y = n.y + dy; if (!inside(x, y)) continue;
      const dh = ht(x, y) - ht(n.x, n.y), ts = sea(x, y), side = !!ts !== !!ns; if (side ? !free && ns && n.from : Math.abs(dh) > CLIMB) continue; if (side && Math.abs(dh) > 4) continue; const c = n.c + cost(u, x, y) + (side ? free ? 5 : 0 : (ts && free ? 2 : 0) + (dh === 2 ? 1 : 0)); if (c > mv || c >= 99 && !free) continue; if (cost(u, x, y) >= 99) continue;
      const o = at(x, y); if (o && o.side !== u.side && !free) continue;
      const k = K(x, y), old = m.get(k); if (old && old.c <= c) continue;
      const nn = { x, y, c, from: n, end: side && !free }; m.set(k, nn); q.push(nn);
    }
  }
  return m;
}
const canStop = (u, n) => { const o = at(n.x, n.y); return !o || o === u; };
const pathTo = n => { const p = []; while (n) { p.unshift(n); n = n.from; } return p; };
const inR = (d, r) => d >= r[0] && d <= r[1];

/* 스킬 범위 */
function areaOf(sk, from, to) {
  const out = [], add = (x, y) => { if (inside(x, y)) out.push({ x, y }); };
  if (sk.area === 'one') add(to.x, to.y);
  if (sk.area === 'cross') { add(to.x, to.y); DIR.forEach(([a, b]) => add(to.x + a, to.y + b)); }
  if (sk.area === 'line') { const dx = Math.sign(to.x - from.x), dy = Math.sign(to.y - from.y); for (let i = 1; i <= sk.len; i++) add(from.x + dx * i, from.y + dy * i); }
  if (sk.area === 'round') for (let y = 0; y < B.H; y++) for (let x = 0; x < B.W; x++) { const d = Math.abs(x - from.x) + Math.abs(y - from.y); if (d <= sk.rad) add(x, y); }
  return out;
}
/* 스킬을 겨눌 수 있는 칸 */
function aims(u, sk, pos = u) {
  if (TER[B.st.map[pos.y][pos.x]].sea) return [];
  if (sk.area === 'round') return [{ x: pos.x, y: pos.y }];
  const o = []; for (let y = 0; y < B.H; y++) for (let x = 0; x < B.W; x++) if (inR(Math.abs(x - pos.x) + Math.abs(y - pos.y), sk.r) && !(sk.area === 'one' && sk.r[1] === 1 && Math.abs(ht(x, y) - ht(pos.x, pos.y)) > 3)) o.push({ x, y }); return o;
}
const victims = (u, sk, pos, to) => areaOf(sk, pos, to).map(p => p.x === pos.x && p.y === pos.y ? u : at(p.x, p.y)).filter(v => v && (sk.t === 'heal' ? v.side === u.side : v.side !== u.side) && (v !== u || sk.t === 'heal')).filter((v, i, a) => a.indexOf(v) === i);

/* ---------- 피해 계산 ---------- */
const affin = (a, b) => { const x = defOf(a).cls, y = defOf(b).cls; return BEATS[x] === y ? 1.25 : BEATS[y] === x ? .8 : 1; };
const bondAtk = u => u.side ? 1 : 1 + BONDS.filter(b => b.who.includes(u.key) && b.who.every(k => alive(0).some(v => v.key === k))).reduce((s, b) => s + b.atk, 0);
/* 협공: 표적 옆에 다른 아군이 있을 때마다 +15%, 최대 30% */
const flank = (a, b) => Math.min(2, B.units.filter(v => v.hp > 0 && v !== a && v.side === a.side && dist(v, b) === 1).length) * .15;
const highMul = (a, b) => 1 + Math.max(-.18, Math.min(.3, (ht(a.x, a.y) - ht(b.x, b.y)) * .06));
const DIRMUL = [1, 1.1, 1.3];
function damage(a, b, sk, front) {
  let p = sk ? sk.pow : 1; if (sk && sk.charge) p += sk.charge * a.moved;
  const raw = a.atk * p * affin(a, b) * bondAtk(a) * (1 + flank(a, b)) * highMul(a, b) * (front || sk && sk.area !== 'one' ? 1 : DIRMUL[facing(a, b)]) * (a.weak ? .7 : 1);
  return Math.max(4, Math.round((raw - (sk && sk.pierce ? 0 : b.def)) * (1 - ter(b.x, b.y).d)));
}
/* 등 뒤에서 맞으면 반격하지 못함 */
const counters = (a, b) => b.hp > 0 && !b.stun && facing(a, b) < 2 && canHit(b, b, a);

/* ---------- 연출 ---------- */
const fx = [];                               /* {t0,d,draw(k)} */
let shake = 0;
const spd = () => (window.SIM ? 0 : window.SLOW || (save.fast ? .45 : 1));
const wait = ms => new Promise(r => { const t = ms * spd(); t < 1 ? r() : setTimeout(r, t); });
const addFx = (d, draw, delay = 0) => { if (!window.SIM) fx.push({ t0: performance.now() + delay * spd(), d: d * spd(), draw }); };
const uh = u => u.ph ?? ht(u.x, u.y);
const spot = u => [u.px + .5, u.py + .5, uh(u)];
function txt(s, x, y, size, col, k = 1) { ctx.save(); ctx.globalAlpha = k; ctx.font = `700 ${size}px Galmuri11,sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = size * .22; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1a0d14'; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y); ctx.restore(); }
/* 효과는 지도 좌표로 기억하고 그릴 때 화면으로 옮김 (시점을 돌려도 따라감) */
const pop = (u, s, col, size = 34, delay = 0) => { const at = spot(u); addFx(850, k => { const [X, Y] = proj(...at); txt(s, X, Y - (34 + Math.min(1, k * 3) * 12) * Q, size / 3 * Q * (k < .12 ? .6 + k * 5 : 1), col, k > .75 ? (1 - k) * 4 : 1); }, delay); };
function burst(at, col, n = 12, sp = 26) { for (let i = 0; i < n; i++) { const a = i / n * 6.28 + Math.random(), v = sp * (.4 + Math.random() * .7), s = 1 + Math.random() * 2; addFx(420, k => { const [X, Y] = proj(...at); ctx.fillStyle = col; ctx.globalAlpha = 1 - k; ctx.fillRect(X + Math.cos(a) * v * k * Q, Y + (-16 + Math.sin(a) * v * k + k * k * 14) * Q, s * Q, s * Q); ctx.globalAlpha = 1; }); } }
function slashFx(u, col) { const at = spot(u); addFx(220, k => { const [X, Y] = proj(...at); ctx.save(); ctx.translate(X, Y - 17 * Q); ctx.rotate(-.8); ctx.globalAlpha = 1 - k; ctx.fillStyle = col; const l = 44 * Math.min(1, k * 3); ctx.fillRect(-l / 2 * Q, -1.5 * Q, l * Q, 3 * Q); ctx.fillStyle = '#fff'; ctx.fillRect(-l / 2 * Q, -.5 * Q, l * Q, Q); ctx.restore(); }); }
async function shoot(a, b, col, big) { const p = spot(a), q = spot({ px: b.px ?? b.x, py: b.py ?? b.y, x: b.x, y: b.y, ph: b.ph }), far = Math.hypot(p[0] - q[0], p[1] - q[1]), d = 90 + far * 48; addFx(d, k => { const [x, y] = proj(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k + 1.7 + Math.sin(k * 3.14) * (.8 + far * .35)); const s = big ? 6 : 3; ctx.fillStyle = col; ctx.fillRect(x - s / 2 * Q, y - s / 2 * Q, s * Q, s * Q); ctx.fillStyle = '#fff'; ctx.fillRect(x - Q, y - Q, 2 * Q, 2 * Q); }); await wait(d); }
function bolt(u, col) { const at = spot(u), pts = []; for (let i = 0; i <= 7; i++) pts.push([i === 7 ? 0 : (Math.random() - .5) * 18, -110 + i * 110 / 7]); addFx(300, k => { const [X, Y] = proj(...at); ctx.globalAlpha = 1 - k; for (const [w, c] of [[5, col], [2, '#fff']]) { ctx.strokeStyle = c; ctx.lineWidth = w * Q; ctx.beginPath(); pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](X + p[0] * Q, Y + p[1] * Q)); ctx.stroke(); } ctx.globalAlpha = 1; }); }
async function tween(ms, f) { ms *= spd(); if (ms < 1) return f(1); const t0 = performance.now(); await new Promise(r => { const go = () => { const k = Math.min(1, (performance.now() - t0) / ms); f(k); k < 1 ? requestAnimationFrame(go) : r(); }; go(); }); }
const face = (u, t) => { if (t.x !== u.x || t.y !== u.y) u.dir = dirTo(u, t); };
function faceNear(u) { const f = alive(u.side ? 0 : 1).sort((a, b) => dist(u, a) - dist(u, b))[0]; if (f) face(u, f); }
async function walk(u, path) {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], ha = ht(a.x, a.y), hb = ht(b.x, b.y), j = ha !== hb; u.dir = dirTo(a, b); u.x = a.x; u.y = a.y; u.from = a; u.to = b; if (!window.SIM) { SFX.step(); look(b.x, b.y); }
    const sd = !!inSea(a) !== !!inSea(b); if (sd && inSea(a) && !window.SIM) splash([a.x + .5, a.y + .5, ha]);
    await tween(sd ? 380 : j ? 190 : 125, k => { u.px = a.x + (b.x - a.x) * k; u.py = a.y + (b.y - a.y) * k; const e = hb > ha ? Math.min(1, k * 1.7) : Math.max(0, k * 1.7 - .7); u.ph = j ? ha + (hb - ha) * e + Math.sin(k * 3.14) * .7 : ha; u.lift = j ? 0 : Math.sin(k * 3.14) * 2; }); u.x = b.x; u.y = b.y; if (sd && inSea(b) && !window.SIM) { SFX.hit(); splash([b.x + .5, b.y + .5, hb]); }
  }
  const e = path[path.length - 1]; u.x = u.px = e.x; u.y = u.py = e.y; u.lift = 0; delete u.ph; delete u.from; delete u.to;
}
/* ---------- 동작 ---------- */
const POSE = { wa: 0, wd: 0, rot: 0, sq: 0, lift: 0 };
const EASE = { in: k => k * k * k, out: k => 1 - (1 - k) ** 3, io: k => k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, lin: k => k };
/* 지금 자세에서 목표 자세로 */
function pose(u, ms, to, ease = 'out', each) { const from = {}; for (const k in to) from[k] = u[k] ?? 0; return tween(ms, k => { const e = EASE[ease](k); for (const n in to) u[n] = from[n] + (to[n] - from[n]) * e; each && each(k); }); }
function rest(u) { Object.assign(u, POSE); u.px = u.x; u.py = u.y; delete u.arc; delete u.ph; }
const back2 = (u, ms = 220) => pose(u, ms, { ...POSE, px: u.x, py: u.y }, 'io').then(() => rest(u));
/* 잔상 */
function echo(u, col, life = 260) { if (window.SIM || calm) return; const c = { ...u, arc: null, flash: 0 }, at = spot(u); addFx(life, k => { const { s, fr, flip } = sprFrame(c, 0), [X, Y] = proj(...at); paint(c, s, fr, flip, X, Y - c.lift * Q, .26 * (1 - k), 0, col); }); }
const dashFx = (u, col) => { let n = 0; return k => { if (k * 4 > n) { n++; echo(u, col); } }; };
/* 무기를 a에서 b까지 휘두름. 궤적이 남았다가 사라짐 */
async function swing(u, ms, b, col, mid) { const a = u.wa || .01; let hit = false; if (!window.SIM) SFX.swing(); await tween(ms, k => { const e = EASE.io(k); u.wa = a + (b - a) * e; u.arc = { a, b: u.wa, col, al: 1 }; if (k > .55 && !hit) { hit = true; mid && mid(); } }); if (!hit) mid && mid(); const A = u.arc; if (A && !window.SIM) tween(200, k => { A.al = 1 - k; }).then(() => { if (u.arc === A) delete u.arc; }); }
const aimA = u => (isBack(u) ? 1.57 - .42 : 1.57 + .42);
/* 맞은 쪽: 밀려났다가 돌아옴 */
function knock(b, a, big) { if (window.SIM) return; const dx = Math.sign(b.x - a.x), dy = Math.sign(b.y - a.y), f = big ? .34 : .2; b.kn = (async () => { await pose(b, 60, { px: b.x + dx * f, py: b.y + dy * f, rot: -.28, sq: .1 }); await wait(40); if (b.hp > 0) await pose(b, 190, { px: b.x, py: b.y, rot: 0, sq: 0 }, 'io'); })(); }
function dust(u, n = 7) { const at = spot(u); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 3 + Math.random() * 4; addFx(420, k => { const [X, Y] = proj(...at); ctx.globalAlpha = .55 * (1 - k); ctx.fillStyle = '#d9c39a'; const z = s * (1 + k) * Q; ctx.fillRect(X + Math.cos(a) * (6 + 16 * k) * Q - z / 2, Y + Math.sin(a) * (3 + 7 * k) * Q - 6 * k * Q - z / 2, z, z); ctx.globalAlpha = 1; }); } }
function ring(at, col, r = 2, ms = 420, delay = 0) { addFx(ms, k => { const [X, Y] = proj(...at), q = r * U * EASE.out(k); ctx.globalAlpha = 1 - k; ctx.strokeStyle = col; ctx.lineWidth = (7 * (1 - k) + 1) * Q; ctx.beginPath(); ctx.ellipse(X, Y, q, q * SP, 0, 0, 7); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5 * Q; ctx.stroke(); ctx.globalAlpha = 1; }, delay); }
function stab(at, ang, col) { addFx(170, k => { const [X, Y] = proj(...at); ctx.save(); ctx.translate(X, Y - 18 * Q); ctx.rotate(ang); ctx.globalAlpha = 1 - k; const l = 34 * Q; for (const [w, c] of [[5, col], [2, '#fff']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-l + l * k, 0); ctx.lineTo(0, -w * Q); ctx.lineTo(l * .7 + l * .4 * k, 0); ctx.lineTo(0, w * Q); ctx.fill(); } ctx.restore(); }); }
/* 기 모으기: 빛 알갱이가 모여듦 */
function gather(u, col, ms = 420, up = 22) { const at = spot(u); for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, r = 24 + Math.random() * 18; addFx(ms * .6, k => { const [X, Y] = proj(...at), q = r * (1 - EASE.in(k)); ctx.fillStyle = i % 3 ? col : '#fff'; ctx.fillRect(X + Math.cos(a + k * 2) * q * Q, Y - up * Q + Math.sin(a + k * 2) * q * Q, 2.4 * Q, 2.4 * Q); }, i * ms * .03); } }
/* 바닥에 도는 진법 */
function sigil(at, col, r = 1.5, ms = 900) { addFx(ms, k => { const al = Math.min(1, k * 5, (1 - k) * 4), rr = r * (.7 + .3 * Math.min(1, k * 4)); ctx.globalAlpha = al; for (const [f, sp, n] of [[1, 1.2, 8], [.68, -1.8, 8], [.36, 3, 4]]) { const p = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + k * sp; return proj(at[0] + Math.cos(a) * rr * f, at[1] + Math.sin(a) * rr * f, at[2] + .08); }); poly(p, f < .5 ? col + '55' : null, col, 2.4 * Q); if (f === 1) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + k * sp + .39, q = proj(at[0] + Math.cos(a) * rr * .84, at[1] + Math.sin(a) * rr * .84, at[2] + .08); ctx.fillStyle = '#fff'; ctx.fillRect(q[0] - 3 * Q, q[1] - Q, 6 * Q, 2 * Q); } } ctx.globalAlpha = 1; }); }
function pillar(u, col) { const at = spot(u); addFx(700, k => { const [X, Y] = proj(...at), w = 13 * Q * Math.sin(Math.min(1, k * 1.6) * 1.57), al = Math.min(1, (1 - k) * 2); const g = ctx.createLinearGradient(0, Y - 90 * Q, 0, Y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, col); ctx.globalAlpha = al * .7; ctx.fillStyle = g; ctx.fillRect(X - w, Y - 90 * Q, w * 2, 90 * Q); ctx.globalAlpha = al; ctx.fillStyle = '#fff'; for (let i = 0; i < 6; i++) ctx.fillRect(X + Math.sin(i * 2.4) * 11 * Q, Y - ((k * 70 + i * 14) % 60) * Q, 2 * Q, 5 * Q); ctx.globalAlpha = 1; }); }
/* 땅을 달리는 기운. dragon이면 머리가 붙은 용 */
function wave(u, to, n, col, dragon) { const [dx, dy] = [Math.sign(to.x - u.x), Math.sign(to.y - u.y)], p = spot(u), H = d => { const x = Math.round(u.x + dx * d), y = Math.round(u.y + dy * d); return inside(x, y) ? Math.max(ht(x, y), p[2] - 2) : p[2]; };
  addFx(620, k => { const head = k * (n + 1.6); ctx.globalAlpha = Math.min(1, (1 - k) * 4); let q = null; for (let i = 16; i >= 0; i--) { const d = head - i * .17; if (d < 0 || d > n + .7) continue; const sw = Math.sin(d * 4.2) * .24, a = proj(p[0] + dx * d - dy * sw, p[1] + dy * d + dx * sw, H(Math.min(n, d)) + 1.5 + Math.sin(d * 3) * .5), z = (dragon ? 10 : 12) * (1 - i / 20) * Q; ctx.fillStyle = col; ctx.fillRect(a[0] - z / 2, a[1] - z / 2, z, z); ctx.fillStyle = '#eafffa'; ctx.fillRect(a[0] - z / 4, a[1] - z / 2, z / 2, z / 3); if (dragon && i % 3 === 0) { ctx.fillStyle = '#e9bd4a'; ctx.fillRect(a[0] - Q, a[1] - z * .85, 2 * Q, z * .4); } q = [a, z]; }
    if (dragon && q) { const [a, z] = q, f = dx * cosY - dy * sinY < 0 ? -1 : 1, B2 = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(a[0] + (f < 0 ? -x - w : x) * Q, a[1] + y * Q, w * Q, h * Q); }; B2(-7, -8, 13, 12, col); B2(3, -5, 11, 5, col); B2(3, 2, 9, 3, col); B2(5, 0, 7, 2, '#7a1f2a'); B2(6, 0, 1, 2, '#fff'); B2(10, 0, 1, 2, '#fff'); B2(2, -6, 3, 2, '#ffe066'); B2(-6, -14, 2, 7, '#e9bd4a'); B2(-1, -13, 2, 6, '#e9bd4a'); B2(12, -7, 2, 2, '#e9bd4a'); } ctx.globalAlpha = 1; }); }
function glare(col = '255,255,255') { if (calm) return; addFx(130, k => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(${col},${.28 * (1 - k)})`; ctx.fillRect(0, 0, cv.width, cv.height); }); }
let zoom0 = null; const close = on => { if (window.SIM || calm) return; if (on && zoom0 === null) { zoom0 = cam.tz; cam.tz = Math.min(1.9, cam.tz * 1.22); } else if (!on && zoom0 !== null) { cam.tz = zoom0; zoom0 = null; } };

/* 무기별 기본 공격. hit() 피해, tick() 가벼운 타격 */
async function motion(u, t, hit, tick, crit) {
  if (window.SIM) return hit(); const wp = LOOK[u.key].wp, col = wcol(u), dx = Math.sign(t.x - u.x), dy = Math.sign(t.y - u.y), near = f => ({ px: u.x + dx * f, py: u.y + dy * f }), stop = () => wait(crit ? 120 : 65), dash = dashFx(u, col), v = Math.random(), T = spot(t), A = Math.atan2(...(() => { const a = proj(...spot(u)), b = proj(...T); return [b[1] - a[1], b[0] - a[0]]; })());
  if (wp === 'xbow') { const a = aimA(u) + .1; await pose(u, 200, { wa: a, rot: .05 }, 'io'); gather(u, crit ? '#ffb040' : '#b8f0c0', 220, 26); await pose(u, 220, { wd: -2, ...near(-.05) }, 'io'); SFX.swing(); u.wd = -8; u.rot = -.1; await arrow(u, t, '#dfeee0', crit); hit(); await wait(60); await back2(u, 240); return; }
  if (u.key === 'zhurong') { /* 비도: 몸을 비틀어 연달아 던지기 */
    const n = crit ? 3 : 2; for (let i = 0; i < n; i++) { await pose(u, i ? 90 : 190, { rot: -.2, sq: .08, wa: .25, ...near(-.1) }, 'io'); SFX.swing(); const p = knife(u, t, crit, i % 2 ? -.35 : .35); await pose(u, 70, { rot: .2, sq: 0, wa: -.2, ...near(.08) }, 'in'); await p; i < n - 1 ? tick() : hit(); }
    if (crit) flame(T, 600); await wait(80); return back2(u, 220);
  }
  if (wp === 'bow') { await pose(u, 150, { rot: -.12, sq: .06, wa: -.12 }); gather(u, crit ? '#ffb040' : '#fff0b0', 260); await pose(u, 260, { rot: -.2, wa: -.2, ...near(-.08) }, 'io'); SFX.swing(); u.rot = .12; u.wa = .1; await arrow(u, t, col, crit); hit(); await back2(u, 200); return; }
  if (/fan|staff/.test(wp)) { await pose(u, 170, { wa: -.9, rot: -.1, lift: 2 }); gather(u, col, 300, 34); await pose(u, 230, { wa: -1.1, lift: 5 }, 'io'); await swing(u, 130, 1.1, col); u.lift = 0; await shoot(u, t, col, true); ring(T, col, .9, 320); if (u.key === 'luxun') flame(T); else if (crit || v < .4) bolt(t, col); hit(); await back2(u, 200); return; }
  if (/menghuo|xuhuang/.test(u.key)) { /* 철퇴, 큰 도끼: 내려치기 또는 좌우로 후려치기 */
    await pose(u, 260, { wa: -1.3, rot: -.2, sq: .14, ...near(-.16) }, 'io'); await wait(50); u.rot = .1;
    if (v < .45 && !crit) { await pose(u, 100, near(.38), 'in', dash); await swing(u, 150, 2.2, col, tick); await wait(60); await pose(u, 90, { rot: -.12 }); await swing(u, 170, -1, col, hit); shake = 7; }
    else { await pose(u, 190, { lift: 15, wa: -1.7, sq: -.06, ...near(.36) }, 'out', dash); const f = pose(u, 110, { lift: 0, rot: .24, sq: .14 }, 'in'); await swing(u, 120, 2.1, col, hit); await f; shake = 12; dust(t, 14); ring(T, col, 1.1, 340); }
    await wait(crit ? 170 : 110); return back2(u, 280);
  }
  if (/spear|snake/.test(wp)) {
    const a = aimA(u); await pose(u, 170, { wa: a, wd: -7, rot: -.12, sq: .05, ...near(-.16) }); await pose(u, 80, near(.36), 'in', dash); dust(u, 4);
    if (v < .35 && !crit) { await pose(u, 70, { wa: -.9, rot: -.1 }); await swing(u, 150, 2.3, col, () => { hit(); }); await stop(); }
    else { for (let i = 0; i < 2; i++) { SFX.swing(); await pose(u, 45, { wd: 12, rot: .14 }, 'in'); stab(T, A + (i ? .18 : -.18), col); tick(); await pose(u, 55, { wd: -3, rot: 0 }); } await pose(u, 70, { wd: -9, rot: -.12 }); SFX.swing(); await pose(u, 55, { wd: 17, rot: .22, ...near(.5) }, 'in'); stab(T, A, '#fff'); hit(); await stop(); } return back2(u);
  }
  if (u.key === 'diaochan') { /* 검무: 돌면서 세 번 베고 꽃잎 */
    const d0 = u.dir; await pose(u, 140, { wa: -.9, rot: -.1, lift: 3 }); await pose(u, 110, { ...near(.42), lift: 6 }, 'in', dash); petals(T, 14);
    for (let i = 0; i < 3; i++) { u.wa = -.9; u.dir = [0, 2, 1, 3][([0, 2, 1, 3].indexOf(u.dir) + (i < 2 ? 1 : 2)) % 4]; await swing(u, 95, 2.6, i % 2 ? '#ffe0ea' : col, i < 2 ? tick : hit); }
    u.dir = d0; u.lift = 0; if (crit) petals(T, 26); await stop(); return back2(u);
  }
  /* 칼과 언월도: 내려치기, 올려 베기, 뛰어 내려찍기 */
  if (crit || v < .3) { await pose(u, 160, { wa: -.7, rot: -.14, sq: .16, ...near(-.12) }); SFX.swing(); await pose(u, 210, { lift: 24, wa: -1.5, sq: -.08, rot: -.1, ...near(.3) }, 'out', dash); const fall = pose(u, 120, { lift: 0, rot: .22, ...near(.5) }, 'in'); await swing(u, 130, 2.3, col, hit); await fall; dust(u, 10); ring(spot(u), col, .9, 300); shake = 8; await stop(); return back2(u); }
  await pose(u, 170, { wa: -1.15, rot: -.16, sq: .08, ...near(-.18) }); await wait(30); await pose(u, 85, near(.45), 'in', dash); dust(u, 4); u.rot = .16;
  if (wp === 'sword' || v < .62) { await swing(u, 95, 2.1, col, tick); await wait(35); await swing(u, 110, -.6, col, hit); } else if (wp === 'halberd') await swing(u, 260, 2 + 6.28, col, hit); else await swing(u, 125, 2.4, col, hit);
  await stop(); return back2(u);
}
/* 화살: 포물선, 꼬리, 방향 */
async function arrow(a, t, col, big) { const p = spot(a), q = spot(t), far = Math.hypot(p[0] - q[0], p[1] - q[1]), d = 90 + far * 42, at = k => proj(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k + 1.6 + Math.sin(k * 3.14) * (big ? .2 : .5 + far * .35)); addFx(d, k => { const [x, y] = at(k), [x0, y0] = at(Math.max(0, k - .05)), n = big ? 9 : 4; for (let i = 1; i <= n; i++) { const [a, b] = at(Math.max(0, k - i * .045)), z = (big ? 8 : 3) * (1 - i / (n + 1)) * Q; ctx.globalAlpha = .6 * (1 - i / (n + 1)); ctx.fillStyle = big ? '#ff8a2a' : '#fff0c0'; ctx.fillRect(a - z / 2, b - z / 2, z, z); } ctx.globalAlpha = 1; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(y - y0, x - x0) || 0); const z = big ? 1.5 : 1; ctx.fillStyle = '#5a3424'; ctx.fillRect(-10 * Q * z, -Q * z, 14 * Q * z, 2 * Q * z); ctx.fillStyle = big ? '#ffe066' : '#eef2f6'; ctx.beginPath(); ctx.moveTo(9 * Q * z, 0); ctx.lineTo(2 * Q * z, -4 * Q * z); ctx.lineTo(2 * Q * z, 4 * Q * z); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-12 * Q * z, -3 * Q * z, 4 * Q * z, 6 * Q * z); ctx.restore(); }); await wait(d); }

/* 빙글빙글 도는 불붙은 비도 */
async function knife(a, t, big, side = 0) { const p = spot(a), q = spot(t), far = Math.hypot(p[0] - q[0], p[1] - q[1]), d = 80 + far * 45, nx = -(q[1] - p[1]) / (far || 1), ny = (q[0] - p[0]) / (far || 1), at = k => { const w = Math.sin(k * 3.14) * side; return proj(p[0] + (q[0] - p[0]) * k + nx * w, p[1] + (q[1] - p[1]) * k + ny * w, p[2] + (q[2] - p[2]) * k + 1.7 + Math.sin(k * 3.14) * .3); };
  addFx(d, k => { for (let i = 8; i > 0; i--) { const [x, y] = at(Math.max(0, k - i * .04)), r = (big ? 9 : 6) * (1 - i / 9) * Q; ctx.globalAlpha = .7 * (1 - i / 9); ctx.fillStyle = i < 3 ? '#ffe066' : i < 6 ? '#ff8a2a' : '#c8302a'; ctx.fillRect(x - r / 2, y - r / 2, r, r); } ctx.globalAlpha = 1; const [x, y] = at(k), z = (big ? 1.5 : 1.2) * Q; ctx.save(); ctx.translate(x, y); ctx.rotate(k * far * 7 + .6); ctx.fillStyle = '#3a1c16'; ctx.fillRect(-9 * z, -2 * z, 7 * z, 4 * z); ctx.fillStyle = '#e9bd4a'; ctx.fillRect(-3 * z, -3.5 * z, 2 * z, 7 * z); ctx.fillStyle = '#f4f0e4'; ctx.beginPath(); ctx.moveTo(-1 * z, -2.6 * z); ctx.lineTo(11 * z, 0); ctx.lineTo(-1 * z, 2.6 * z); ctx.fill(); ctx.restore(); }); await wait(d); }
/* 불새: 날갯짓하며 대상까지 날아감 */
async function phoenix(p, q) { const d = 620, at = k => proj(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k + 2 + Math.sin(k * 3.14) * 2.2), S = 2.4;
  addFx(d, k => { const [x, y] = at(k), [x1] = at(Math.min(1, k + .05)), f = x1 < x ? -1 : 1, w = Math.sin(k * 26), B = (a, b, c, h, col) => { ctx.fillStyle = col; ctx.fillRect(x + (f < 0 ? -a - c : a) * S * Q, y + b * S * Q, c * S * Q, h * S * Q); };
    for (let i = 12; i > 0; i--) { const [a, b] = at(Math.max(0, k - i * .03)), r = 13 * (1 - i / 13) * Q; ctx.globalAlpha = .55 * (1 - i / 13); ctx.fillStyle = i < 4 ? '#ffe066' : i < 8 ? '#ff8a2a' : '#c8302a'; ctx.fillRect(a - r / 2, b - r / 2 + Math.sin(i + k * 20) * 3 * Q, r, r); } ctx.globalAlpha = 1;
    for (let i = 0; i < 7; i++) { const h = w * i * 1.1; B(-1 - i, -2 - h, 2, 5 - i * .45, i < 2 ? '#ffd84a' : i < 5 ? '#ff9a2a' : '#e0482a'); B(1 + i * .7, -3 - h, 2, 4 - i * .4, i < 2 ? '#ffe88a' : i < 5 ? '#ffb040' : '#ff6a2a'); }
    B(-4, -1, 9, 3, '#ff9a2a'); B(-2, -1, 6, 1, '#fff2a8'); B(4, -3, 3, 3, '#ffd84a'); B(7, -2, 2, 1, '#fff2a8'); B(5, -2, 1, 1, '#7a1f1a'); B(3, -5, 1, 2, '#ff6a2a'); B(-8, 0, 4, 1, '#ff6a2a'); B(-10, 2, 6, 1, '#e0482a'); }); await wait(d); }
/* 물기둥 */
function splash(at, delay = 0) { const b = Array.from({ length: 18 }, () => [Math.random() * 2 - 1, .5 + Math.random() * .5, 3 + Math.random() * 4]); addFx(520, k => { const [X, Y] = proj(...at); ctx.globalAlpha = Math.min(1, (1 - k) * 2.5); for (const [x, h, z] of b) { const r = z * Q; ctx.fillStyle = h > .85 ? '#ffffff' : h > .68 ? '#a8f0ea' : '#3fa8b8'; ctx.fillRect(X + x * (8 + 16 * k) * Q - r / 2, Y - Math.sin(k * 3.14) * 46 * h * Q - r / 2, r, r); } ctx.globalAlpha = 1; }, delay); }
/* 꽃잎 */
function petals(at, n = 18, delay = 0) { const b = Array.from({ length: n }, () => [Math.random() * 6.28, .4 + Math.random() * .6, Math.random() * 6]); addFx(820, k => { const [X, Y] = proj(...at); ctx.globalAlpha = Math.min(1, (1 - k) * 2.4); for (const [a, r, w] of b) { const q = 30 * r * EASE.out(k) * Q, t = a + k * 4.5; ctx.save(); ctx.translate(X + Math.cos(t) * q, Y - (10 + 34 * k * r) * Q + Math.sin(t) * q * .5); ctx.rotate(w + k * 7); ctx.fillStyle = w < 2 ? '#fff0f5' : w < 4 ? '#ffb0cc' : '#f0608a'; ctx.fillRect(-2.6 * Q, -1.4 * Q, 5.2 * Q, 2.8 * Q); ctx.restore(); } ctx.globalAlpha = 1; }, delay); }
/* 독사: 꿈틀거리며 날아가 물어뜯음 */
async function serpent(p, q) { const d = 600, L = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, nx = -(q[1] - p[1]) / L, ny = (q[0] - p[0]) / L, at = (k, t) => { const w = Math.sin(k * 9 - t * 9) * .32 * Math.min(1, k * 4); return proj(p[0] + (q[0] - p[0]) * k + nx * w, p[1] + (q[1] - p[1]) * k + ny * w, p[2] + (q[2] - p[2]) * k + 1.8 + Math.sin(k * 3.14) * 1.3); };
  addFx(d + 160, k => { const h = Math.min(1, k * 1.3); ctx.globalAlpha = Math.min(1, (1 - k) * 5); let e = null; for (let i = 20; i >= 0; i--) { const t = h - i * .026; if (t < 0) continue; const [x, y] = at(t, k), z = (i ? 10 * (1 - i / 24) : 15) * Q; ctx.fillStyle = i % 3 ? '#2f9a62' : '#7dffb4'; ctx.fillRect(x - z / 2, y - z / 2, z, z); ctx.fillStyle = '#c8ffe0'; ctx.fillRect(x - z / 4, y - z / 2, z / 2, z / 4); e = [x, y]; } if (e) { ctx.fillStyle = '#ffe066'; ctx.fillRect(e[0] - 5 * Q, e[1] - 4 * Q, 3 * Q, 3 * Q); ctx.fillRect(e[0] + 2 * Q, e[1] - 4 * Q, 3 * Q, 3 * Q); ctx.fillStyle = '#fff'; ctx.fillRect(e[0] - 5 * Q, e[1] + 5 * Q, 2 * Q, 5 * Q); ctx.fillRect(e[0] + 3 * Q, e[1] + 5 * Q, 2 * Q, 5 * Q); } ctx.globalAlpha = 1; }); await wait(d * .8); }
function poison(at, delay = 0) { const b = Array.from({ length: 12 }, () => [Math.random() * 2 - 1, Math.random(), 4 + Math.random() * 5]); addFx(900, k => { const [X, Y] = proj(...at); for (const [x, p, z] of b) { const t = (p + k) % 1, r = z * Math.sin(t * 3.14) * Q; ctx.globalAlpha = .75 * Math.min(1, (1 - k) * 3); ctx.fillStyle = p < .5 ? '#6af0a0' : '#8a5ac0'; ctx.beginPath(); ctx.arc(X + x * 17 * Q, Y - t * 28 * Q, r, 0, 7); ctx.fill(); ctx.fillStyle = '#eafff2'; ctx.fillRect(X + x * 17 * Q - r * .4, Y - t * 28 * Q - r * .5, r * .4, r * .4); } ctx.globalAlpha = 1; }, delay); }
/* 떨어지는 별 */
function star(at, delay = 0) { addFx(300, k => { const [X, Y] = proj(...at), e = k * (.6 + .4 * k), x = X + 110 * (1 - e) * Q, y = Y - 210 * (1 - e) * Q; for (let i = 9; i >= 0; i--) { const z = (i ? 8 - i * .7 : 11) * Q; ctx.globalAlpha = Math.min(1, k * 5) * (i ? .6 * (1 - i / 10) : 1); ctx.fillStyle = i ? (i < 4 ? '#e8ecff' : '#a8b8ff') : '#fff'; ctx.fillRect(x + i * 3.2 * Q - z / 2, y - i * 6 * Q - z / 2, z, z); if (!i) { ctx.fillStyle = '#fff8c0'; ctx.fillRect(x - 11 * Q, y - 1.5 * Q, 22 * Q, 3 * Q); ctx.fillRect(x - 1.5 * Q, y - 11 * Q, 3 * Q, 22 * Q); } } ctx.globalAlpha = 1; }, delay); addFx(360, k => { const [X, Y] = proj(...at), l = 30 * EASE.out(k) * Q, w = 5 * (1 - k) * Q; ctx.globalAlpha = 1 - k; ctx.fillStyle = '#fff8d0'; ctx.fillRect(X - l, Y - w / 2, l * 2, w); ctx.fillRect(X - w / 2, Y - l * 1.3, w, l * 1.7); ctx.globalAlpha = 1; }, delay + 290); }
/* 튀어 오르는 바위 조각 */
function rocks(at, delay = 0) { const b = Array.from({ length: 12 }, () => [Math.random() * 2 - 1, .4 + Math.random() * .6, 4 + Math.random() * 6]); addFx(560, k => { const [X, Y] = proj(...at); ctx.globalAlpha = Math.min(1, (1 - k) * 3); for (const [x, h, z] of b) { const r = z * Q, X1 = X + x * (6 + 22 * k) * Q, Y1 = Y - Math.sin(k * 3.14) * 34 * h * Q; ctx.fillStyle = '#6a5640'; ctx.fillRect(X1 - r / 2, Y1 - r / 2, r, r); ctx.fillStyle = '#c0a47a'; ctx.fillRect(X1 - r / 2, Y1 - r / 2, r, r * .4); } ctx.globalAlpha = 1; }, delay); }
/* 불기둥 */
function flame(at, ms = 760, delay = 0) { const b = Array.from({ length: 34 }, () => [Math.random() * 2 - 1, Math.random(), 3 + Math.random() * 4.5]); addFx(ms, k => { const [X, Y] = proj(...at), al = Math.min(1, k * 8, (1 - k) * 3); for (const [x, p, z] of b) { const t = (p + k * 1.7) % 1, r = z * (1 - t * .75) * Q; ctx.globalAlpha = al * (1 - t * .6); ctx.fillStyle = t < .25 ? '#fff2a8' : t < .5 ? '#ffc040' : t < .75 ? '#ff7a2a' : '#c8302a'; ctx.fillRect(X + (x * 15 * (1 - t * .6) + Math.sin(t * 9 + x * 5) * 3) * Q - r / 2, Y - t * 52 * Q - r / 2, r, r); } ctx.globalAlpha = 1; }, delay); }

/* 장수별 스킬 연출. go()가 피해를 한 번 적용 */
const SKFX = {
  async guanyu(u, to, vs, go) { const c = '#3fe0c0'; gather(u, c, 500); await pose(u, 420, { wa: -1.5, rot: -.2, sq: .12, lift: 0 }, 'io'); await wait(80); glare('120,255,220'); const s = swing(u, 170, 2.5, c); u.rot = .2; dust(u, 10); wave(u, to, 3, '#2fcfae', true); await s; await wait(130); shake = 10; go(); await wait(330); await back2(u); },
  async zhangliao(u, to, vs, go) { const c = u.key === 'zhangliao' ? '#ff6a4a' : wcol(u); gather(u, c, 380); await pose(u, 320, { wa: -1.3, rot: -.2, sq: .1 }, 'io'); const s = swing(u, 150, 2.4, c); wave(u, to, 3, c); await s; await wait(110); shake = 8; go(); await wait(300); await back2(u); },
  async zhangfei(u, to, vs, go) { gather(u, '#ffb347', 420); await pose(u, 260, { sq: .18, rot: -.08 }, 'io'); await pose(u, 210, { lift: 26, sq: -.1, wa: -.4 }); await pose(u, 110, { lift: 0, sq: .22, wa: 0 }, 'in'); glare('255,190,90'); pop(u, '으아아아!', '#ffe066', 38); SFX.crit(); shake = 14; dust(u, 16); [0, 110, 220].forEach((d, i) => ring(spot(u), ['#ffb347', '#ff7a3a', '#ffe066'][i], 2.7, 520, d)); await wait(150); go(); await wait(420); await back2(u); },
  async lubu(u, to, vs, go) { const c = u.key === 'lubu' ? '#ff4a4a' : wcol(u), d0 = u.dir; gather(u, c, 420); await pose(u, 330, { wa: -1.2, rot: -.15, sq: .14 }, 'io'); glare('255,80,80'); for (let i = 0; i < 3; i++) { ring(spot(u), i % 2 ? '#ffb0a0' : c, 2.6, 430); u.wa = -1.2; u.dir = [0, 2, 1, 3][(([0, 2, 1, 3].indexOf(u.dir)) + 1) % 4]; await swing(u, 150, 5, c); if (i === 1) { shake = 13; go(); } } u.dir = d0; dust(u, 14); await wait(260); await back2(u); },
  async zhaoyun(u, to, vs, go, h) { const v = vs[0], [cx, cy] = v ? [v.x, v.y] : [to.x, to.y], sp = [[0, 1], [1, 0], [0, -1], [-1, 0]]; if (u.d0 === undefined) u.d0 = u.dir; echo(u, '#bfe6ff', 380); const [a, b] = sp[h % 4]; u.px = cx + a * .85; u.py = cy + b * .85; u.ph = ht(cx, cy); u.dir = dirTo({ x: a, y: b }, { x: 0, y: 0 }); u.wa = aimA(u); u.wd = -8; SFX.swing(); await pose(u, 85, { wd: 17, px: cx + a * .5, py: cy + b * .5, rot: .18 }, 'in', dashFx(u, '#bfe6ff')); if (v) { const p = proj(...spot(u)), q = proj(...spot(v)); stab(spot(v), Math.atan2(q[1] - p[1], q[0] - p[0]), '#bfe6ff'); } go(); await wait(h === 3 ? 160 : 55); if (h === 3) { echo(u, '#bfe6ff', 380); u.dir = u.d0; delete u.d0; rest(u); dust(u, 5); } },
  async machao(u, to, vs, go) { const dx = Math.sign(to.x - u.x), dy = Math.sign(to.y - u.y); gather(u, '#9fe4ff', 360); u.wa = 0; await pose(u, 320, { wa: aimA(u), wd: -6, rot: -.22, px: u.x - dx * .35, py: u.y - dy * .35 }, 'io'); dust(u, 10); SFX.swing(); await pose(u, 150, { px: u.x + dx * .6, py: u.y + dy * .6, rot: .24, wd: 16 }, 'in', k => echo(u, '#9fe4ff')); glare('190,235,255'); ring(spot(to.px === undefined ? { ...to, px: to.x, py: to.y } : to), '#9fe4ff', 1.3, 360); shake = 12; go(); await wait(230); await back2(u, 260); },
  async huangzhong(u, to, vs, go) { await pose(u, 200, { rot: -.16, wa: -.16, sq: .05 }); gather(u, '#ff9a3a', 620); await pose(u, 520, { rot: -.28, wa: -.28 }, 'io'); glare('255,170,80'); SFX.swing(); u.rot = .16; u.wa = .1; if (vs[0]) await arrow(u, vs[0], '#ff9a3a', true); shake = 11; if (vs[0]) { ring(spot(vs[0]), '#ff9a3a', 1.2, 380); burst(spot(vs[0]), '#ff7a2a', 22, 40); } go(); await wait(280); await back2(u); },
  async huaxiong(u, to, vs, go) { const dx = Math.sign(to.x - u.x), dy = Math.sign(to.y - u.y), c = '#ffd0b0'; gather(u, '#ff9a6a', 360); await pose(u, 320, { sq: .2, wa: -.8, rot: -.16 }, 'io'); await pose(u, 260, { lift: 40, sq: -.1, wa: -1.7, px: u.x + dx * .4, py: u.y + dy * .4 }, 'out', dashFx(u, '#ff9a6a')); await wait(70); const f = pose(u, 110, { lift: 0, rot: .25 }, 'in'); await swing(u, 120, 2.4, c); await f; glare(); shake = 14; dust(u, 14); ring([to.x + .5, to.y + .5, ht(to.x, to.y)], '#ff9a6a', 1.5); go(); await wait(280); await back2(u); },
  async zhuge(u, to, vs, go) { const at = [to.x + .5, to.y + .5, ht(to.x, to.y)], c = '#6fd0ff'; await pose(u, 260, { wa: -1, lift: 7, rot: -.06 }); gather(u, c, 500, 36); sigil(at, c, 1.55, 1050); SFX.skill(); await wait(520); await swing(u, 140, 1.1, c); for (const p of areaOf(HEROES.zhuge.sk, u, to)) bolt({ px: p.x, py: p.y, x: p.x, y: p.y }, c); glare('150,220,255'); shake = 11; go(); await wait(330); await back2(u); },
  async luxun(u, to, vs, go) { const at = [to.x + .5, to.y + .5, ht(to.x, to.y)], c = '#ff9a4a'; await pose(u, 260, { wa: -1, lift: 7, rot: -.06 }); gather(u, c, 480, 36); sigil(at, c, 1.55, 1000); SFX.skill(); await wait(460); await swing(u, 140, 1.1, c); areaOf(defOf(u).sk, u, to).forEach((p, i) => flame([p.x + .5, p.y + .5, ht(p.x, p.y)], 950, i * 60)); await wait(230); glare('255,150,70'); shake = 12; go(); await wait(620); await back2(u); },
  async menghuo(u, to, vs, go) { const c = '#ffc070'; gather(u, c, 420); await pose(u, 330, { sq: .16, wa: -.9, rot: -.14 }, 'io'); pop(u, '크아아앙!', '#ffe066', 38); await pose(u, 260, { lift: 34, sq: -.1, wa: -1.7 }); const f = pose(u, 120, { lift: 0, sq: .22, rot: .2 }, 'in'); await swing(u, 125, 2.1, c); await f; glare('255,190,90'); SFX.crit(); shake = 16; dust(u, 18); [0, 100, 200].forEach((d, i) => ring(spot(u), ['#ffc070', '#c98a4a', '#ffe066'][i], 2.7, 520, d)); for (const p of areaOf(defOf(u).sk, u, to)) if ((p.x + p.y) % 2) dust({ ...u, px: p.x, py: p.y }, 5); await wait(110); go(); await wait(420); await back2(u); },
  async zhurong(u, to, vs, go) { const c = '#ff8a3a', v = vs[0]; await pose(u, 220, { wa: -.6, lift: 5, rot: -.1 }, 'io'); gather(u, c, 460, 30); await wait(330); glare('255,140,60'); if (v) { const all = []; for (let i = 0; i < 5; i++) { u.rot = i % 2 ? .18 : -.12; SFX.swing(); all.push(knife(u, v, true, (i - 2) * .38)); await wait(75); } await Promise.all(all); flame(spot(v), 900); ring(spot(v), c, 1.4, 420); burst(spot(v), c, 22, 40); } shake = 12; go(); await wait(520); await back2(u); },
  async sunce(u, to, vs, go) { const c = '#ff8a4a', dx = Math.sign(to.x - u.x), dy = Math.sign(to.y - u.y); pop(u, '비켜라!', '#ffe066', 34); ring(spot(u), c, 1.6, 420); await pose(u, 320, { wa: aimA(u), wd: -8, rot: -.22, sq: .12, px: u.x - dx * .3, py: u.y - dy * .3 }, 'io'); dust(u, 10); SFX.swing(); const p = pose(u, 170, { wd: 17, rot: .24, sq: 0, px: u.x + dx * .6, py: u.y + dy * .6 }, 'in', () => echo(u, c)); for (let i = 1; i <= 3; i++) { const x = u.x + dx * i, y = u.y + dy * i; if (inside(x, y)) { flame([x + .5, y + .5, ht(x, y)], 820, i * 80); } } wave(u, to, 3, c); await p; stab([to.x + .5, to.y + .5, ht(to.x, to.y)], .3, '#ffe066'); await wait(120); glare('255,150,70'); shake = 13; go(); await wait(460); await back2(u); },
  async jiangwei(u, to, vs, go) { const c = '#5fe08a', dx = Math.sign(to.x - u.x), dy = Math.sign(to.y - u.y); gather(u, c, 420); await pose(u, 180, { wa: -1, rot: -.1 }, 'io'); await swing(u, 190, 6.28, c); await pose(u, 170, { wa: aimA(u), wd: -8, rot: -.18, px: u.x - dx * .25, py: u.y - dy * .25 }, 'io'); SFX.swing(); wave(u, to, 3, '#35b868', true); await pose(u, 100, { wd: 17, rot: .22, px: u.x + dx * .45, py: u.y + dy * .45 }, 'in', dashFx(u, c)); for (let i = 1; i <= 3; i++) { const x = u.x + dx * i, y = u.y + dy * i; if (inside(x, y)) ring([x + .5, y + .5, ht(x, y)], c, .8, 340, i * 70); } await wait(170); glare('130,255,170'); shake = 11; go(); await wait(360); await back2(u); },
  async diaochan(u, to, vs, go) { const c = '#ff9ac0', T = [to.x + .5, to.y + .5, ht(to.x, to.y)], d0 = u.dir; petals(spot(u), 22); for (let i = 0; i < 4; i++) { u.wa = -.6; u.dir = [0, 2, 1, 3][([0, 2, 1, 3].indexOf(u.dir) + 1) % 4]; const l = pose(u, 120, { lift: i % 2 ? 3 : 9 }); await swing(u, 120, 2.2, i % 2 ? '#ffe0ea' : c); await l; } u.dir = d0; sigil(T, c, 1.5, 900); await wait(120); areaOf(defOf(u).sk, u, to).forEach((p, i) => petals([p.x + .5, p.y + .5, ht(p.x, p.y)], 16, i * 50)); await wait(300); glare('255,190,215'); shake = 6; go(); await wait(480); await back2(u); },
  async jiaxu(u, to, vs, go) { const c = '#6af0a0', T = [to.x + .5, to.y + .5, ht(to.x, to.y)]; await pose(u, 260, { wa: -.6, lift: 4, rot: -.06 }, 'io'); gather(u, c, 460, 38); SFX.skill(); await wait(400); const s = swing(u, 140, .8, c); await serpent(spot(u), T); await s; areaOf(defOf(u).sk, u, to).forEach((p, i) => poison([p.x + .5, p.y + .5, ht(p.x, p.y)], i * 50)); ring(T, '#8a5ac0', 1.8, 460); await wait(130); glare('120,255,170'); shake = 9; go(); await wait(560); await back2(u); },
  async guojia(u, to, vs, go) { const c = '#a8b8ff', T = [to.x + .5, to.y + .5, ht(to.x, to.y)]; await pose(u, 260, { wa: -.3, lift: 7, rot: -.05 }, 'io'); gather(u, c, 460, 40); sigil(T, c, 1.6, 1250); SFX.skill(); await wait(420); await swing(u, 150, 1.4, c); const a = areaOf(defOf(u).sk, u, to); a.forEach((p, i) => star([p.x + .5, p.y + .5, ht(p.x, p.y)], i * 75)); await wait(300 + a.length * 40); glare('190,200,255'); shake = 12; go(); await wait(520); await back2(u); },
  async xuhuang(u, to, vs, go) { const c = '#cfe0ff', dx = Math.sign(to.x - u.x), dy = Math.sign(to.y - u.y), T = [to.x + .5, to.y + .5, ht(to.x, to.y)]; gather(u, c, 380); await pose(u, 250, { wa: -.9, rot: -.16, sq: .14 }, 'io'); await swing(u, 280, 5.4, c); u.wa = -.9; await pose(u, 230, { lift: 34, wa: -1.7, sq: -.1, rot: -.1, px: u.x + dx * .35, py: u.y + dy * .35 }, 'out', dashFx(u, c)); await wait(60); const f = pose(u, 110, { lift: 0, rot: .26, sq: .18 }, 'in'); await swing(u, 120, 2.2, c); await f; glare(); SFX.crit(); shake = 16; dust(u, 14); rocks(T); ring(T, c, 1.6, 460); go(); await wait(330); await back2(u); },
  async dengai(u, to, vs, go) { const c = '#c0a47a', dx = Math.sign(to.x - u.x), dy = Math.sign(to.y - u.y); await pose(u, 230, { sq: .2, rot: -.12, wa: -.3 }, 'io'); await pose(u, 260, { lift: 46, sq: -.08, wa: aimA(u), wd: -6, px: u.x + dx * .3, py: u.y + dy * .3 }, 'out', dashFx(u, c)); await wait(90); await pose(u, 110, { lift: 0, wd: 14, sq: .16, rot: .22, px: u.x + dx * .5, py: u.y + dy * .5 }, 'in'); SFX.crit(); shake = 13; dust(u, 12); for (let i = 1; i <= 3; i++) { const x = u.x + dx * i, y = u.y + dy * i; if (inside(x, y)) { rocks([x + .5, y + .5, ht(x, y)], i * 90 - 90); ring([x + .5, y + .5, ht(x, y)], c, .9, 340, i * 90 - 90); } } await wait(210); go(); await wait(420); await back2(u); },
  async dongzhuo(u, to, vs, go) { const c = '#ff7a3a'; pop(u, '크하하하!', '#ffe066', 36); for (let i = 0; i < 3; i++) { await pose(u, 80, { lift: 4, sq: -.05 }); await pose(u, 70, { lift: 0, sq: .08 }, 'in'); } gather(u, c, 380); await pose(u, 300, { wa: -1.5, rot: -.2, sq: .16 }, 'io'); const f = pose(u, 120, { rot: .22, sq: .2 }, 'in'); await swing(u, 140, 2.2, c); await f; glare('255,120,60'); SFX.crit(); shake = 15; dust(u, 16); ring(spot(u), c, 2.8, 560); areaOf(defOf(u).sk, u, to).forEach((p, i) => { if ((p.x !== u.x || p.y !== u.y) && Math.abs(p.x - u.x) + Math.abs(p.y - u.y) === 2) flame([p.x + .5, p.y + .5, ht(p.x, p.y)], 800, i * 25); }); await wait(170); go(); await wait(560); await back2(u); },
  async zhouyu(u, to, vs, go) { const c = '#ff9a4a', T = [to.x + .5, to.y + .5, ht(to.x, to.y)]; await pose(u, 260, { wa: -1.2, rot: -.12, lift: 5 }, 'io'); gather(u, c, 480, 36); SFX.skill(); await wait(420); const s = swing(u, 150, 1.6, c); u.rot = .12; await phoenix(spot(u), T); await s; glare('255,150,70'); shake = 13; ring(T, c, 2, 480); areaOf(defOf(u).sk, u, to).forEach((p, i) => flame([p.x + .5, p.y + .5, ht(p.x, p.y)], 900, i * 45)); await wait(140); go(); await wait(600); await back2(u); },
  async sunquan(u, to, vs, go) { const c = '#3fc0b8', dx = Math.sign(to.x - u.x), dy = Math.sign(to.y - u.y); gather(u, '#7fe8e0', 440); await pose(u, 360, { wa: -1.4, rot: -.2, sq: .12 }, 'io'); const s = swing(u, 160, 2.4, '#ffe066'); u.rot = .18; wave(u, to, 3, c); for (let i = 1; i <= 3; i++) { const x = u.x + dx * i, y = u.y + dy * i; if (inside(x, y)) splash([x + .5, y + .5, ht(x, y)], i * 85); } await s; await wait(200); glare('130,230,230'); shake = 12; go(); await wait(520); await back2(u); },
  async zhanghe(u, to, vs, go) { const c = '#9fd0ff', dx = Math.sign(to.x - u.x), dy = Math.sign(to.y - u.y); for (const k of [1, -1, 1]) { echo(u, c, 320); SFX.step(); await pose(u, 85, { px: u.x - dy * .32 * k, py: u.y + dx * .32 * k, rot: .1 * k }, 'io'); } gather(u, c, 260); await pose(u, 230, { wa: aimA(u), wd: -9, rot: -.2, px: u.x - dx * .3, py: u.y - dy * .3 }, 'io'); SFX.swing(); const a = proj(...spot(u)), T = [to.x + .5, to.y + .5, ht(to.x, to.y)], b = proj(...T), A = Math.atan2(b[1] - a[1], b[0] - a[0]); await pose(u, 95, { wd: 18, rot: .22, px: u.x + dx * .55, py: u.y + dy * .55 }, 'in', dashFx(u, c)); for (let i = 1; i <= 3; i++) { const x = u.x + dx * i, y = u.y + dy * i; if (inside(x, y)) { stab([x + .5, y + .5, ht(x, y)], A, c); ring([x + .5, y + .5, ht(x, y)], c, .7, 300); } await wait(40); } glare('190,225,255'); shake = 11; go(); await wait(260); await back2(u); },
  async ganning(u, to, vs, go) { const dx = Math.sign(to.x - u.x), dy = Math.sign(to.y - u.y), c = '#ffb0a0', T = [to.x + .5, to.y + .5, ht(to.x, to.y)]; for (let i = 0; i < 3; i++) { ring(spot(u), '#ffe066', .8 + i * .3, 330); if (!window.SIM) SFX.tick(); await pose(u, 65, { rot: i % 2 ? .08 : -.08 }); await wait(45); } await pose(u, 170, { wa: -1.3, rot: -.2, sq: .16, px: u.x - dx * .25, py: u.y - dy * .25 }, 'io'); await pose(u, 90, { px: u.x + dx * .45, py: u.y + dy * .45, rot: .18, sq: 0 }, 'in', dashFx(u, c)); await swing(u, 85, 2.1, c); stab(T, .7, c); await swing(u, 85, -.8, '#ffe066'); stab(T, -.7, '#ffe066'); await pose(u, 90, { lift: 16, wa: -1.5 }); const f = pose(u, 90, { lift: 0, rot: .24 }, 'in'); await swing(u, 110, 2.4, c); await f; glare('255,190,170'); shake = 12; dust(u, 9); ring(T, c, 1.3, 380); go(); await wait(270); await back2(u); },
  async zhangjiao(u, to, vs, go) { const at = [to.x + .5, to.y + .5, ht(to.x, to.y)], c = u.key === 'zhangjiao' ? '#ffe04a' : wcol(u); await pose(u, 260, { wa: -.6, lift: 9 }); gather(u, c, 460, 38); sigil(at, c, 1.55, 950); await wait(430); for (const p of areaOf(defOf(u).sk, u, to)) { bolt({ px: p.x, py: p.y, x: p.x, y: p.y }, c); await wait(45); } glare('255,240,140'); shake = 12; go(); await wait(330); await back2(u); },
};
/* 전용 연출이 없는 장수는 스킬 모양이 같은 연출을 씀 */
const fxOf = u => SKFX[u.key] || { line: SKFX.zhangliao, round: SKFX.lubu, cross: SKFX.zhangjiao, one: SKFX[defOf(u).sk.r?.[1] > 1 ? 'huangzhong' : 'huaxiong'] }[defOf(u).sk.area];
async function healPose(u, vs, cells) { if (window.SIM) return; const c = u.key === 'yueying' ? '#8fe08a' : '#8dffb0'; await pose(u, 260, { wa: -.7, lift: 6 }); gather(u, c, 380, 34); sigil([u.px + .5, u.py + .5, uh(u)], c, 1.2, 800); await wait(330); vs.forEach(v => pillar(v, c)); back2(u, 420); }
function cutIn(u) {
  if (window.SIM) return Promise.resolve(); const d = defOf(u), e = $('cut'), full = FULL.has(d.img); SFX.skill();
  e.className = u.side ? 'foe' : ''; e.innerHTML = `<div class="band"><img src="img/${d.img}${full ? '_full' : ''}.jpg" alt=""><div class="cap"><small>${esc(d.n)}</small><b>${esc(d.sk.n)}</b></div></div>`; e.hidden = false;
  return new Promise(r => { let end = () => { end = () => {}; clearTimeout(t); e.hidden = true; e.onclick = null; r(); }; const t = setTimeout(() => end(), save.fast ? 450 : 1150); e.onclick = () => end(); });
}
const FULL = new Set(['liubei', 'guanyu', 'zhangfei', 'zhaoyun', 'zhuge', 'huangzhong', 'machao', 'yueying', 'zhangjiao', 'huaxiong', 'zhangliao', 'lubu', 'xiahoudun', 'xuchu', 'yanliang', 'wenchou', 'yuanshao', 'caocao', 'xiahouyuan', 'caoren', 'pangde', 'luxun', 'ganning', 'menghuo', 'zhurong', 'zhanghe', 'dengai', 'simayi', 'dongzhuo', 'zhouyu', 'sunquan', 'sunce', 'diaochan', 'jiaxu', 'xuhuang', 'jiangwei', 'guojia']);
const COL = { glaive: '#7ff0dc', fan: '#8fd8ff', staff: '#fff27a', halberd: '#ff7070' };
const wcol = u => { const l = LOOK[u.key]; return /luxun|simayi|jiaxu|guojia|xuhuang/.test(u.key) ? l.wc : u.key === 'guanyu' || l.wp !== 'glaive' ? COL[l.wp] || l.wc : l.wc; };

/* ---------- 행동 처리 ---------- */
async function hurt(a, b, n, crit) {
  b.hp = Math.max(0, b.hp - n); b.flash = 1; if (!b.side || !a.side) shake = crit ? 7 : 3;
  pop(b, String(n), crit ? '#ff9a3c' : b.side ? '#ffffff' : '#ff8d8d', crit ? 44 : 34); if (crit) pop(b, '회심!', '#ffd84a', 24, 90);
  burst(spot(b), crit ? '#ffb347' : '#fff0c0', crit ? 18 : 9); if (!window.SIM) crit ? SFX.crit() : SFX.hit(); tween(260, k => { b.flash = 1 - k; });
}
async function bury(list) { const dead = list.filter(u => u.hp <= 0 && !u.gone); if (!dead.length) return; dead.forEach(u => { u.gone = 1; burst(spot(u), '#c9b6c9', 16, 20); }); if (!window.SIM) SFX.die(); await tween(560, k => dead.forEach(u => { u.rot = -.28 - 1.2 * EASE.out(Math.min(1, k * 1.8)); u.lift = Math.sin(Math.min(1, k * 1.8) * 3.14) * 9; u.fade = Math.min(1, (1 - k) * 1.8); })); dead.forEach(u => { u.fade = 0; }); }
async function strike(a, b) {
  const crit = Math.random() < .1, n = Math.round(damage(a, b) * (crit ? 1.5 : 1)); face(a, b);
  const hit = () => { if (crit) glare('255,200,120'); hurt(a, b, n, crit); knock(b, a, crit); }, tick = () => { burst(spot(b), '#fff0c0', 5, 16); b.flash = .7; if (!window.SIM) SFX.tick(); tween(110, k => { b.flash = .7 * (1 - k); }); };
  await motion(a, b, hit, tick, crit); await b.kn; delete b.kn; rest(a); if (b.hp > 0) rest(b); await wait(110);
}
async function doAttack(a, b) {
  face(a, b); if (!window.SIM) look((a.x + b.x) / 2, (a.y + b.y) / 2); close(true); B.focus = [a, b];
  const back = facing(a, b); if (back) pop(a, back === 2 ? '배후 공격' : '측면 공격', '#ffd84a', 24); const ct = counters(a, b);
  await strike(a, b);
  if (ct && b.hp > 0) { face(b, a); pop(b, '반격', '#ffd84a', 24); await wait(180); await strike(b, a); }
  a.sp = Math.min(3, a.sp + 1); await bury([a, b]); close(false); if (B) B.focus = null;
}
async function doSkill(u, to) {
  const sk = defOf(u).sk, vs = victims(u, sk, u, to); u.sp -= 3; face(u, to); if (!window.SIM) look(to.x, to.y);
  await cutIn(u); close(true); B.focus = [u, ...vs]; const cells = areaOf(sk, u, to), ct1 = vs[0] && counters(u, vs[0]);
  flashCells = { cells, heal: sk.t === 'heal', t: performance.now() };
  if (sk.t === 'heal') {
    await healPose(u, vs, cells); if (!window.SIM) SFX.heal();
    for (const v of vs) { const n = Math.min(v.mhp - v.hp, Math.round(v.mhp * sk.pow)); v.hp += n; if (n) pop(v, '+' + n, '#8dffb0'); if (sk.sp && v !== u) { v.sp = Math.min(3, v.sp + 1); pop(v, '기력 +1', '#7fd8ff', 22, 250); } burst(spot(v), '#8dffb0', 10, 16); }
    await wait(650);
  } else {
    const hits = sk.hits || 1;
    for (let h = 0; h < hits; h++) {
      const go = () => vs.forEach(v => { const full = v._d ??= damage(u, v, sk), n = h === hits - 1 ? full - Math.floor(full / hits) * (hits - 1) : Math.floor(full / hits); hurt(u, v, n, false); knock(v, u, hits === 1); });
      if (window.SIM) go(); else if (fxOf(u)) await fxOf(u)(u, to, vs, go, h); else await motion(u, vs[0] || { ...to, px: to.x, py: to.y }, go, () => {}, true);
    }
    for (const v of vs) { await v.kn; delete v.kn; if (v.hp > 0) rest(v); } rest(u);
    for (const v of vs) { delete v._d; if (v.hp <= 0) continue; if (sk.eff === 'stun') { if (defOf(v).boss || v.ai === 'boss') pop(v, '버텼다', '#ddd', 22, 200); else { v.stun = 1; pop(v, '기절', '#ffd84a', 24, 200); } } if (sk.eff === 'weak') { v.weak = 2; pop(v, '약화', '#c9a0ff', 24, 200); } }
    if (sk.area === 'one' && !sk.nocounter && ct1 && vs[0].hp > 0) { face(vs[0], u); await wait(150); pop(vs[0], '반격', '#ffd84a', 24); await wait(180); await strike(vs[0], u); }
    await wait(200); await bury([u, ...vs]);
  }
  close(false); if (B) B.focus = null;
}

/* ---------- 승패와 차례 ---------- */
const waveLeft = () => (B.st.waves || []).some(w => w.t >= B.turn && !(B.spawned || []).includes(w.t));
function verdict() { if (!alive(0).length) return 'lose'; if (B.st.survive) return B.turn > B.st.survive || !alive(1).length && !waveLeft() ? 'win' : ''; if (!alive(1).some(u => u.ai === 'boss')) return 'win'; return ''; }
async function checkEnd(id) {
  const v = verdict(); if (!v || id !== runId) return !!v; ui = { m: 'busy' }; B.over = v; B.auto = auto; store.del('samTacB'); if (window.SIM) return true; panel(); await wait(400); if (id !== runId) return true;
  if (v === 'win') { if (!save.stars[B.si]) await talk(B.st.end); if (id === runId) finishWin(); } else finishLose(); return true;
}
/* 세 번째 별: 정해진 턴 안에 이기기. 버티기 관문에서는 적장 모두 격파 */
const third = () => B.st.survive ? !B.units.some(u => u.side && u.hp > 0 && defOf(u).sk) && !waveLeft() : B.turn <= B.st.par;
/* 경험치: 권장 레벨에서 이기면 1레벨. 레벨이 낮으면 더, 높으면 덜 받음 */
function gain(mult) {
  return B.units.filter(u => !u.side).map(u => { const k = u.key, l0 = save.lv[k] || 1; let l = l0, x = save.xp[k] || 0, m = mult; while (m > 0 && l < MAXLV) { const r = Math.max(.1, Math.min(2.5, 1 + (B.st.rec - l) * .15)), a = Math.min(m, (1 - x) / r); x += a * r; m -= a; if (x > .999) { x = 0; l++; } } save.lv[k] = l; save.xp[k] = l >= MAXLV ? 0 : x; return `<li><img src="img/${defOf(u).img}.jpg" alt=""><b>${defOf(u).n}</b><span class="${l > l0 ? 'up' : ''}">Lv.${l}${l > l0 ? ` (+${l - l0})` : ''}</span><em><i style="width:${save.xp[k] * 100}%"></i></em></li>`; }).join('');
}
/* 쉬던 장수도 가장 높은 레벨 -4까지는 따라옴 */
const topLv = () => Math.max(1, ...Object.keys(save.own).map(k => save.lv[k] || 1));
const catchUp = () => { const t = topLv() - 4; for (const k in save.own) if ((save.lv[k] || 1) < t) save.lv[k] = t; };
function finishWin() {
  SFX.win(); const i = B.si, lost = B.units.filter(u => !u.side && u.hp <= 0).length, st = 1 + (lost === 0) + third(), old = save.stars[i] || 0; save.stars[i] = Math.max(old, st);
  const up = gain(old ? 1 : 2), pay = [['승리', PAY(i)]]; if (!old) pay.push(['첫 승리', FIRST(i)]); if (st > old) pay.push(['새 별', STARPAY * (st - old)]); const sum = pay.reduce((a, b) => a + b[1], 0), had = save.gold >= PRICE; save.gold += sum; catchUp(); persist(); pushRank();
  const nx = STAGES[i + 1], fresh = old ? [] : Object.keys(HEROES).filter(k => save.own[k] === undefined && fromOf(k) === i + 1).map(k => HEROES[k]), low = nx && avgLv() < nx.rec - 1;
  $('res').innerHTML = `<div class="box win"><h2>승리</h2><p class="stars" aria-label="별 ${st}개">${[0, 1, 2].map(i => `<i class="${i < st ? 'on' : ''}"></i>`).join('')}</p><p class="gold"><b>금 +${sum}</b><small>${pay.map(p => `${p[0]} ${p[1]}`).join(', ')}. 가진 금 ${save.gold}</small></p><p class="sm">${B.st.survive ? '끝까지 버팀' : '보스 격파'} / 전원 생존 ${lost ? '실패' : '성공'} / ${B.st.survive ? '적장 모두 격파' : B.st.par + '턴 안'} ${third() ? '성공' : '실패'}${B.st.survive ? '' : ` (${B.turn}턴)`}</p><ul class="ups">${up}</ul>${fresh.length ? `<p class="new">이제 주점에 <b>${fresh.map(h => h.n).join(', ')}</b> 등장</p>` : ''}${low ? `<p class="sm">다음 관문 권장은 Lv.${nx.rec}. 여기서 더 키우고 가는 편이 좋아요.</p>` : ''}<div class="row"><button class="${low || !nx ? 'go' : ''}" data-a="again">다시 하기</button>${nx ? `<button class="${low ? '' : 'go'}" data-a="next">다음 관문</button>` : ''}</div><div class="row"><button data-a="tav">주점</button><button data-a="home">처음으로</button></div></div>`; show('res');
}
function finishLose() {
  SFX.lose(); const foes = B.units.filter(u => u.side), k = foes.filter(u => u.hp <= 0).length / foes.length, up = gain(k * .5), pay = Math.round(PAY(B.si) * k * .3); save.gold += pay; catchUp(); persist();
  $('res').innerHTML = `<div class="box lose"><h2>패배</h2><p>${avgLv() < B.st.rec ? `권장은 Lv.${B.st.rec}, 우리 평균은 Lv.${avgLv()}예요. 이미 깬 관문을 반복해 레벨을 올리고 다시 오세요.` : '높은 곳을 먼저 차지하고, 좁은 길목에서 한 명씩 끌어내 보세요.'}</p><p class="gold"><b>금 +${pay}</b><small>${k ? '쓰러뜨린 적만큼 경험치와 금을 조금 받았어요' : '적을 쓰러뜨리면 져도 경험치와 금을 조금 받아요'}</small></p><ul class="ups">${up}</ul><div class="row"><button class="go" data-a="again">다시 도전</button><button data-a="prep">장수 바꾸기</button></div><div class="row"><button data-a="tav">주점</button><button data-a="home">처음으로</button></div></div>`; show('res');
}

async function startTurn(side) {
  B.side = side; for (const u of alive(side)) { u.done = false; u.moved = 0; if (B.turn > 1 || side) u.sp = Math.min(3, u.sp + 1); u.wet = inSea(u) ? (u.wet || 0) + 1 : 0; if (u.wet > BREATH) { const n = Math.min(u.hp - 1, Math.round(u.mhp * .25)); if (n > 0) { u.hp -= n; pop(u, '숨이 차다! ' + n, '#7fd8ff'); if (!window.SIM) splash(spot(u)); } } const bn = ter(u.x, u.y).burn; if (bn) { const n = Math.min(u.hp - 1, Math.round(u.mhp * bn)); if (n > 0) { u.hp -= n; pop(u, String(n), '#ff9a3c'); burst(spot(u), '#ff7a2a', 8, 16); } } const h = ter(u.x, u.y).heal; if (h && u.hp < u.mhp) { const n = Math.min(u.mhp - u.hp, Math.round(u.mhp * h)); u.hp += n; pop(u, '+' + n, '#8dffb0'); } }
}
/* 증원군: 자리가 막혔으면 가까운 빈칸에 */
function spawn() {
  const w = (B.st.waves || []).find(w => w.t === B.turn && !(B.spawned ||= []).includes(w.t)); if (!w) return false; B.spawned.push(w.t);
  for (const [k, x, y, a, l] of w.foes) { let best = null; for (let j = 0; j < B.H; j++) for (let i = 0; i < B.W; i++) { const c = ter(i, j); if (c.c >= 99 || (c.sea ? i !== x || j !== y : c.nocav) || at(i, j)) continue; const d = Math.abs(i - x) + Math.abs(j - y); if (!best || d < best[0]) best = [d, i, j]; } if (!best) continue; const u = mkUnit(k, 1, best[1], best[2], a, B.st.lv, l); u.id = B.units.length; B.units.push(u); if (!window.SIM) { look(u.x, u.y); dust(u, 8); } }
  return true;
}
function endSide(side) { for (const u of B.units) if (u.side === side) { if (u.stun) u.stun--; if (u.weak) u.weak--; u.done = false; } }
async function banner(s, foe) { if (window.SIM) return; const e = $('ban'); e.textContent = s; e.className = foe ? 'foe' : ''; e.hidden = false; SFX.turn(); await wait(800); e.hidden = true; }

async function playerTurn() {
  const id = runId; await startTurn(0); hud(); await banner(`${B.turn}턴  아군 차례`); if (id !== runId) return;
  alive(0).forEach(u => { if (u.stun) u.done = true; }); ui = { m: 'idle' }; keep(); panel(); if (auto) autoTurn();
}
async function endTurn() {
  const id = runId; if (!B || B.over || ui.m === 'busy') return; ui = { m: 'busy' }; panel(); endSide(0);
  const came = spawn(); await startTurn(1); hud(); if (came) { await banner('적 증원군!', true); if (id !== runId) return; } await banner('적군 차례', true); if (id !== runId) return;
  for (const u of alive(1).sort((a, b) => (a.ai === 'boss') - (b.ai === 'boss'))) { if (id !== runId) return; if (u.hp <= 0) continue; if (u.stun) { pop(u, '기절', '#ffd84a', 22); await wait(300); continue; } await think(u); if (id !== runId) return; if (await checkEnd(id)) return; }
  endSide(1); B.turn++; if (await checkEnd(id)) return; await playerTurn();
}

/* ---------- 인공지능 (적군, 자동 전투 공용) ---------- */
function bestPlan(u, mv = CLS[defOf(u).cls].mv) {
  const d = defOf(u), sk = d.sk, foes = alive(u.side ? 0 : 1); let best = null;
  const ox = u.x, oy = u.y, om = u.moved, cells = [...reach(u, mv).values()].filter(n => canStop(u, n));
  const put = (s, p) => { if (s > 0 && (!best || s > best.s)) best = { s, ...p }; };
  for (const n of cells) {
    u.x = n.x; u.y = n.y; u.moved = pathTo(n).length - 1; const t = ter(n.x, n.y), base = t.d * 14 + ht(n.x, n.y) * .8 - n.c * .2 + (t.heal && u.hp < u.mhp * .6 ? 12 : 0) - (t.burn ? 14 : 0);
    for (const f of foes) if (canHit(u, u, f)) { const dm = Math.min(f.hp, damage(u, f)); let s = dm + (dm >= f.hp ? 45 : 0) + dm / f.hp * 12 + base; if (dm < f.hp && counters(u, f)) { const c = damage(f, u, null, true); s -= c * .45 + (c >= u.hp ? 60 : 0); } put(s, { n, act: 'atk', to: f }); }
    if (sk && u.sp >= 3) for (const a of aims(u, sk, u)) { const vs = victims(u, sk, u, a); if (!vs.length || sk.area === 'one' && !at(a.x, a.y)) continue; let s = base - 8; for (const v of vs) if (sk.t === 'heal') s += Math.min(v.mhp - v.hp, v.mhp * sk.pow) * .9; else { const dm = Math.min(v.hp, damage(u, v, sk)); s += dm + (dm >= v.hp ? 45 : 0) + (sk.eff ? 10 : 0); } put(s, { n, act: 'sk', to: { x: a.x, y: a.y } }); }
  }
  u.x = ox; u.y = oy; u.moved = om; return best && { ...best, cells };
}
async function think(u) {
  const mv = CLS[defOf(u).cls].mv, foes = alive(u.side ? 0 : 1); if (!foes.length) return; let p = bestPlan(u, mv);
  if (!p) {
    const far = Math.min(...foes.map(f => dist(u, f)));
    if (u.ai === 'boss' && u.hp === u.mhp && B.turn < 6 && far > mv + 1) return; if (u.ai === 'hold' && u.hp === u.mhp && far > mv + 3 && B.turn < 4) return;
    /* 가장 가까운 상대에게 다가감 */
    const all = reach({ ...u, x: u.x, y: u.y, key: u.key, side: u.side }, 90, true); let goal = null;
    for (const f of foes) for (const [a, b] of DIR) { const n = all.get(K(f.x + a, f.y + b)); if (n && (!goal || n.c < goal.c)) goal = n; } if (!goal) return;
    const field = reach({ x: goal.x, y: goal.y, key: u.key, side: u.side }, 90, true); let bn = null, bc = 1e9;
    for (const n of reach(u, mv).values()) if (canStop(u, n)) { const g = field.get(K(n.x, n.y)); const c = g ? (inSea(n) && u.hp < u.mhp * .4 ? 20 : 0) + g.c - ter(n.x, n.y).d + (ter(n.x, n.y).burn ? 1.5 : 0) : 1e8; if (c < bc) { bc = c; bn = n; } }
    if (bn) { u.moved = pathTo(bn).length - 1; await walk(u, pathTo(bn)); faceNear(u); await wait(60); } return;
  }
  u.moved = pathTo(p.n).length - 1; await walk(u, pathTo(p.n)); await wait(140); if (p.act === 'atk') await doAttack(u, p.to); else await doSkill(u, p.to); await wait(120);
}
async function autoTurn() {
  const id = runId; if (ui.m !== 'idle' && ui.m !== 'info') return; ui = { m: 'busy' }; panel();
  for (const u of alive(0)) { if (!auto && !window.SIM || id !== runId) break; if (u.done || u.hp <= 0) continue; await think(u); u.done = true; if (id !== runId) return; if (await checkEnd(id)) return; keep(); }
  if (id !== runId) return; ui = { m: 'idle' }; if (auto || window.SIM) return endTurn(); panel();
}

/* ---------- 입력 ---------- */
const skillReady = u => u.sp >= 3;
const targets = u => alive(1).filter(f => canHit(u, u, f));
function pick(u) { SFX.tap(); look(u.x, u.y); ui = { m: 'sel', u, cells: reach(u, CLS[defOf(u).cls].mv) }; panel(); }
async function moveSel(n, then) { const u = ui.u; const back = { x: u.x, y: u.y, dir: u.dir, moved: u.moved }; ui = { m: 'busy' }; panel(); const p = pathTo(n); u.moved = p.length - 1; const id = runId; await walk(u, p); if (id !== runId) return; ui = { m: 'act', u, back }; if (then) { ui = { m: 'conf', u, back, act: 'atk', to: then }; } panel(); }
function undo() { const { u, back } = ui; if (back) Object.assign(u, { x: back.x, y: back.y, px: back.x, py: back.y, dir: back.dir, moved: 0 }); pick(u); }
function startSkill() { const { u, back } = ui, sk = defOf(u).sk; SFX.tap(); ui = sk.area === 'round' ? { m: 'conf', u, back, act: 'sk', to: { x: u.x, y: u.y } } : { m: 'aim', u, back, act: 'sk', cells: aims(u, sk) }; panel(); }
async function commit() {
  const { u, act, to } = ui, id = runId, sk = defOf(u).sk; ui = { m: 'busy' }; panel(); if (act === 'atk') await doAttack(u, to); else await doSkill(u, to);
  if (id !== runId || await checkEnd(id)) return;
  if (act === 'sk' && sk.again && u.hp > 0) { ui = { m: 'again', u, cells: reach(u, sk.again) }; panel(); return; } finish(u);
}
function finish(u) { u.done = true; ui = { m: 'idle' }; keep(); panel(); if (alive(0).every(v => v.done)) setTimeout(() => { if (ui.m === 'idle' && B && !B.over && alive(0).every(v => v.done)) endTurn(); }, 350); }
function cancel() { SFX.tap(); if (ui.m === 'sel' || ui.m === 'info') { ui = { m: 'idle' }; panel(); } else if (ui.m === 'act') undo(); else if (ui.m === 'aim' || ui.m === 'conf' || ui.m === 'dir') { ui = { m: 'act', u: ui.u, back: ui.back }; panel(); } else if (ui.m === 'again') finish(ui.u); }
function tapCell(x, y) {
  if (!B || B.over || ui.m === 'busy' || ui.m === 'none') return; const o = at(x, y);
  if (ui.m === 'idle' || ui.m === 'info') { if (o && !o.side && !o.done) return pick(o); SFX.tap(); ui = o ? { m: 'info', u: o, cells: reach(o, CLS[defOf(o).cls].mv) } : { m: 'info', t: { x, y } }; return panel(); }
  if (ui.m === 'sel') {
    const u = ui.u, n = ui.cells.get(K(x, y)); if (o === u) { SFX.tap(); ui = { m: 'act', u, back: { x: u.x, y: u.y, dir: u.dir } }; return panel(); }
    if (o && o.side) { /* 적을 누르면 때릴 수 있는 가장 좋은 칸으로 이동 */
      const R = CLS[defOf(u).cls].r, c = [...ui.cells.values()].filter(n => canStop(u, n) && canHit(u, n, o)).sort((a, b) => score(b) - score(a)); function score(n) { return [0, 1.5, 6][facing(n, o)] + Math.min(5, ht(n.x, n.y) - ht(o.x, o.y)) + ter(n.x, n.y).d * 8 - n.c * .4 + (R[1] > 1 && Math.abs(n.x - o.x) + Math.abs(n.y - o.y) === R[1] ? 3 : 0); }
      if (c.length) { SFX.tap(); return moveSel(c[0], o); } ui = { m: 'info', u: o, cells: reach(o, CLS[defOf(o).cls].mv) }; return panel();
    }
    if (o && !o.side && !o.done) return pick(o); if (n && canStop(u, n)) { SFX.tap(); return moveSel(n); } return cancel();
  }
  if (ui.m === 'act') { if (o && o.side && targets(ui.u).includes(o)) { SFX.tap(); ui = { ...ui, m: 'conf', act: 'atk', to: o }; return panel(); } if (!o || o !== ui.u) return undo(); return; }
  if (ui.m === 'aim') { const u = ui.u, sk = defOf(u).sk; if (ui.cells.some(c => c.x === x && c.y === y) && victims(u, sk, u, { x, y }).length && (sk.area !== 'one' || o)) { SFX.tap(); ui = { m: 'conf', u, back: ui.back, act: 'sk', to: { x, y } }; return panel(); } return; }
  if (ui.m === 'conf') { const t = ui.to; if (t.x === x && t.y === y) return commit(); if (ui.act === 'atk' && o && o.side && targets(ui.u).includes(o)) { SFX.tap(); ui.to = o; return panel(); } if (ui.act === 'sk' && defOf(ui.u).sk.area !== 'round') { ui = { m: 'aim', u: ui.u, back: ui.back, act: 'sk', cells: aims(ui.u, defOf(ui.u).sk) }; return tapCell(x, y), panel(); } return; }
  if (ui.m === 'dir') { if (x !== ui.u.x || y !== ui.u.y) face(ui.u, { x, y }); SFX.tap(); return finish(ui.u); }
  if (ui.m === 'again') { const n = ui.cells.get(K(x, y)), u = ui.u; if (n && canStop(u, n)) { ui = { m: 'busy' }; panel(); walk(u, pathTo(n)).then(() => finish(u)); } }
}
/* ---------- 아래 정보창 ---------- */
const bar = (u, minus = 0) => `<div class="hp" role="img" aria-label="체력 ${u.hp} / ${u.mhp}"><i style="width:${u.hp / u.mhp * 100}%" class="${u.side ? 'f' : ''}"></i>${minus ? `<s style="left:${Math.max(0, u.hp - minus) / u.mhp * 100}%;width:${Math.min(minus, u.hp) / u.mhp * 100}%"></s>` : ''}</div>`;
const pips = u => `<span class="pips" aria-label="기력 ${u.sp}">${[0, 1, 2].map(i => `<i class="${i < u.sp ? 'on' : ''}"></i>`).join('')}</span>`;
const card = u => { const d = defOf(u), t = ter(u.x, u.y); return `<div class="who"><img src="img/${d.img}.jpg" alt=""><div><p class="nm"><b>${d.n}</b><span class="cls ${d.cls}">${CLS[d.cls].n}</span>${u.side ? '' : `<span>Lv.${u.lv}</span>`}${d.sk ? pips(u) : ''}${u.stun ? '<em>기절</em>' : ''}${u.weak ? '<em>약화</em>' : ''}</p>${bar(u)}<p class="st"><span>체력 <b>${u.hp}</b>/${u.mhp}</span><span>공격 <b>${Math.round(u.atk * bondAtk(u) * (u.weak ? .7 : 1))}</b></span><span>방어 <b>${u.def}</b></span><span>${t.n}${t.d ? ` 피해 ${t.d > 0 ? '-' : '+'}${Math.abs(Math.round(t.d * 100))}%` : ''}</span><span>높이 <b>${ht(u.x, u.y)}</b></span></p></div></div>`; };
const btn = (a, t, c = '', dis = '') => `<button data-a="${a}" class="${c}" ${dis ? 'disabled' : ''}>${t}</button>`;
function panel() {
  if (!B || window.SIM) return; const p = $('pan'), u = ui.u; let h = '';
  if (ui.m === 'busy') h = `<p class="tip">${B.side ? '적군이 움직이는 중' : auto ? '자동 전투 중' : '…'}</p><div class="row">${auto ? btn('auto', '자동 끄기') : ''}</div>`;
  if (ui.m === 'idle') { const n = alive(0).filter(v => !v.done).length; h = `<p class="tip"><b>행동할 장수를 누르세요.</b> 남은 장수 ${n}명</p><div class="team">${B.units.filter(v => !v.side).map(v => `<button data-u="${v.id}" class="${v.hp <= 0 ? 'dead' : v.done ? 'done' : ''}" ${v.hp <= 0 || v.done ? 'disabled' : ''} aria-label="${defOf(v).n}"><img src="img/${defOf(v).img}.jpg" alt=""><i style="width:${v.hp / v.mhp * 100}%"></i>${v.sp >= 3 && v.hp > 0 ? '<em></em>' : ''}</button>`).join('')}</div><div class="row">${btn('danger', danger ? '적 범위 끄기' : '적 범위 보기', danger ? 'on' : '')}${btn('auto', '자동')}${btn('end', '턴 종료', 'go')}</div>`; }
  if (ui.m === 'info') { if (u) { const s = defOf(u).sk; h = card(u) + (s ? `<p class="tip"><b>${s.n}</b> ${s.d}</p>` : `<p class="tip">${clsTip(u)}</p>`) + `<div class="row">${btn('x', '닫기')}</div>`; } else { const t = ter(ui.t.x, ui.t.y); h = `<p class="tip"><b>${t.n}</b> 높이 ${ht(ui.t.x, ui.t.y)}, ${t.c >= 99 ? '지나갈 수 없음' : `이동 ${t.c}`}${t.d ? `, 받는 피해 ${t.d > 0 ? '-' : '+'}${Math.abs(Math.round(t.d * 100))}%` : ''}${t.nocav ? ', 기병은 못 감' : ''}${t.sea ? `. 뛰어들면 이동 끝, 한 턴 ${SWIM}칸 헤엄, 물속에선 공격 못 함. ${BREATH}턴을 넘기면 턴마다 체력 25% 잃음` : ''}${t.heal ? ', 턴마다 체력 20% 회복' : ''}</p><div class="row">${btn('x', '닫기')}</div>`; } }
  if (ui.m === 'sel') h = card(u) + `<p class="tip">${inSea(u) ? `<b>헤엄치는 중</b> (${u.wet || 0}/${BREATH}턴). 배 옆 칸에서 시작하면 뱃전으로 기어오를 수 있어요.` : [...ui.cells.values()].some(inSea) ? '<b>파란 칸</b>은 이동, <b>청록 칸</b>은 바다로 뛰어들기, <b>붉은 적</b>은 바로 공격입니다.' : '<b>파란 칸</b>을 누르면 이동, <b>붉은 적</b>을 누르면 바로 공격합니다.'}</p><div class="row">${btn('x', '취소')}${btn('stay', '제자리에서 행동', 'go')}</div>`;
  if (ui.m === 'act') { const t = targets(u), s = defOf(u).sk, any = skillReady(u) && aims(u, s).some(a => victims(u, s, u, a).length); h = card(u) + `<p class="tip"><b>${s.n}</b> ${s.d}${skillReady(u) ? '' : ` (기력 ${u.sp}/3)`}</p><div class="row">${btn('x', '되돌리기')}${btn('atk', '공격', 'go', !t.length)}${btn('sk', s.n, 'sk', !any)}${btn('wait', '대기')}</div>`; }
  if (ui.m === 'aim') { const s = defOf(u).sk; h = card(u) + `<p class="tip"><b>${s.n}</b> ${s.t === 'heal' ? '회복시킬' : '노릴'} 곳을 누르세요.</p><div class="row">${btn('x', '취소')}</div>`; }
  if (ui.m === 'dir') h = card(u) + `<p class="tip"><b>바라볼 쪽</b>을 누르세요. 등 뒤를 맞으면 피해가 30% 늘고 반격하지 못합니다.</p><div class="row">${btn('x', '취소')}${btn('stop', '이대로 대기', 'go')}</div>`;
  if (ui.m === 'again') h = card(u) + `<p class="tip"><b>한 번 더 이동</b>할 수 있습니다.</p><div class="row">${btn('x', '그대로 머물기', 'go')}</div>`;
  if (ui.m === 'conf') {
    const s = ui.act === 'sk' ? defOf(u).sk : null, vs = s ? victims(u, s, u, ui.to) : [ui.to];
    if (vs.length === 1 && !(s && s.t === 'heal')) {
      const v = vs[0], n = damage(u, v, s), af = affin(u, v), fl = flank(u, v), ct = v.hp > n && !(s && (s.nocounter || s.area !== 'one' || s.eff === 'stun')) && counters(u, v), c = ct ? damage(v, u, null, true) : 0, dr = facing(u, v), hm = Math.round((highMul(u, v) - 1) * 100);
      h = `<div class="fc">${side(u, c)}<div class="mid"><b>${n}</b><small>${n >= v.hp ? '격파' : '피해'}</small></div>${side(v, n)}</div><p class="tip tags">${s ? `<span>${s.n}</span>` : ''}${af > 1 ? '<span class="up">병종 유리</span>' : af < 1 ? '<span class="dn">병종 불리</span>' : ''}${dr && !(s && s.area !== 'one') ? `<span class="up">${dr === 2 ? '배후 +30%' : '측면 +10%'}</span>` : ''}${hm ? `<span class="${hm > 0 ? 'up' : 'dn'}">${hm > 0 ? '높은 곳 +' : '낮은 곳 '}${hm}%</span>` : ''}${fl ? `<span class="up">협공 +${Math.round(fl * 100)}%</span>` : ''}${ter(v.x, v.y).d > 0 ? `<span class="dn">${ter(v.x, v.y).n}에 숨음</span>` : ''}<span class="${c ? 'dn' : 'up'}">${c ? `반격 ${c}` : '반격 없음'}</span></p>`;
    } else h = card(u) + `<p class="tip tags"><span>${s.n}</span>${vs.map(v => { if (s.t === 'heal') return `<span class="up">${defOf(v).n} +${Math.min(v.mhp - v.hp, Math.round(v.mhp * s.pow))}</span>`; const n = damage(u, v, s); return `<span class="up">${defOf(v).n} ${n}${n >= v.hp ? ' 격파' : ''}</span>`; }).join('') || '<span class="dn">범위 안에 대상 없음</span>'}</p>`;
    h += `<div class="row">${btn('x', '취소')}${btn('ok', s ? s.n + ' 발동' : '공격', s ? 'sk' : 'go', !vs.length)}</div>`;
  }
  p.innerHTML = h;
}
const side = (u, m) => `<div class="fs"><img src="img/${defOf(u).img}.jpg" alt=""><div><b>${defOf(u).n}</b>${bar(u, m)}<small>${u.hp} → ${Math.max(0, u.hp - m)}</small></div></div>`;
const clsTip = u => { const c = defOf(u).cls, w = Object.keys(BEATS).find(k => BEATS[k] === c), r = CLS[c].r; return `이동 ${CLS[c].mv}, 사거리 ${r[0] === r[1] ? r[0] : r.join('~')}${w ? `. ${CLS[w].n}에게 약함` : '. 붙으면 약함'}`; };
const bossName = st => FOES[(st.foes.find(f => f[3] === 'boss') || [])[0]]?.n || '';
function hud() { if (!B || window.SIM) return; $('hN').textContent = B.st.n; $('hT').textContent = `${B.turn}턴`; $('hG').textContent = B.st.survive ? `목표: ${B.st.survive}턴 버티기` : `목표: ${bossName(B.st)} 격파`; $('bat').classList.toggle('foe', !!B.side); }

/* ---------- 시점 ----------
   직교 투영. 한 칸 = 1, 높이 한 단 = LV. rot은 90도 단위, 돌릴 때 부드럽게 따라감 */
const LV = .32, SP = .5, CP = .866;
const cam = { rot: 0, yaw: Math.PI / 4, x: 4, y: 5, tx: 4, ty: 5, h: 2, zoom: 1, tz: 1, base: 100 };
let U = 100, Q = 3, cosY = .7, sinY = .7, OX = 0, OY = 0, tex = null, flashCells = null;
function proj(x, y, h) { const dx = x - cam.x, dy = y - cam.y; return [OX + (dx * cosY - dy * sinY) * U, OY + ((dx * sinY + dy * cosY) * SP - (h - cam.h) * LV * CP) * U]; }
const depth = (x, y) => x * sinY + y * cosY;
function look(x, y) { cam.tx = Math.max(1, Math.min(B.W - 1, x + .5)); cam.ty = Math.max(1.5, Math.min(B.H - 1.5, y + .5)); }
function turnCam(d) { cam.rot += d; SFX.tap(); }
function buildView(st) {
  const side = {}; for (const k of '.,mwsb#pdx') side[k] = [drawSide(st, k, 0), drawSide(st, k, 1)]; for (const [a, b] of [['f', '.'], ['v', '.'], ['g', ','], ['o', 'w']]) side[a] = side[b];
  tex = { map: [drawMap(st, 0), drawMap(st, 1)], side, f: [0, 1].map(v => drawProp(st, 'f', v)), m: [0, 1].map(v => drawProp(st, 'm', v)) };
  /* 관문 그림이 있으면 받아서 갈아 끼움 */
  if (st.art) loadArt(st.art).then(R => { if (!R || !B || B.st !== st) return; const side = {}; for (const k in R.A.top) side[k] = [0, 1].map(l => [0, 1].map(p => drawSideArt(R, k, l, p))); tex = { ...tex, art: R, map: [drawMapArt(st, 0, R), drawMapArt(st, 1, R)], aside: side }; });
  Object.assign(cam, { rot: 0, yaw: Math.PI / 4, zoom: st.zoom || 1, tz: st.zoom || 1, x: 4, y: 6, tx: st.map[0].length / 2 - .4, ty: st.map.length - 4.2 });
}

/* ---------- 그리기 ---------- */
/* 그림 조각을 평행사변형에 붙임: p 왼쪽 위, a 오른쪽 위, b 왼쪽 아래 */
function quad(img, sx, sy, sw, sh, p, a, b) { ctx.setTransform((a[0] - p[0]) / sw, (a[1] - p[1]) / sw, (b[0] - p[0]) / sh, (b[1] - p[1]) / sh, p[0], p[1]); ctx.drawImage(img, sx, sy, sw, sh, -.25, -.25, sw + .5, sh + .5); ctx.setTransform(1, 0, 0, 1, 0, 0); }
function poly(ps, fill, ln, w) { ctx.beginPath(); ps.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1])); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (ln) { ctx.strokeStyle = ln; ctx.lineWidth = w || Q; ctx.stroke(); } }
/* 네 옆면: [법선x, 법선y, 왼쪽 위 모서리, 오른쪽 위 모서리] (밖에서 볼 때) */
const SIDES = [[1, 0, [1, 1], [1, 0]], [-1, 0, [0, 0], [0, 1]], [0, 1, [0, 1], [1, 1]], [0, -1, [1, 0], [0, 0]]];
const seen = n => n[0] * sinY + n[1] * cosY > .02, lit = n => n[0] * cosY - n[1] * sinY > 0 ? 1 : 0;
/* 색 상자: 문기둥, 성가퀴, 집 벽 */
function box(x0, y0, x1, y1, h0, h1, col, top) {
  for (const n of SIDES) if (seen(n)) { const X = c => c ? x1 : x0, Y = c => c ? y1 : y0, [a, b] = [n[2], n[3]]; poly([proj(X(a[0]), Y(a[1]), h1), proj(X(b[0]), Y(b[1]), h1), proj(X(b[0]), Y(b[1]), h0), proj(X(a[0]), Y(a[1]), h0)], shade(col, lit(n) ? -.34 : -.08)); }
  poly([proj(x0, y0, h1), proj(x1, y0, h1), proj(x1, y1, h1), proj(x0, y1, h1)], top || shade(col, .25));
}
function stand(img, x, y, h, w, hh) { const [X, Y] = proj(x, y, h); ctx.drawImage(img, X - w / 2 * Q, Y - hh * Q, w * Q, hh * Q); }
function house(x, y, h) {
  const a = .2, b = .8, e = .1, t = h + 1.7; ctx.fillStyle = 'rgba(20,8,20,.25)'; poly([proj(x + .1, y + .1, h), proj(x + .98, y + .1, h), proj(x + .98, y + .98, h), proj(x + .1, y + .98, h)], 'rgba(20,8,20,.22)');
  box(x + a, y + a, x + b, y + b, h, t, '#ead9b4');
  for (const n of SIDES) if (seen(n)) { const p = k => [x + .5 + n[0] * .3 + (n[1] ? k : 0), y + .5 + n[1] * .3 + (n[0] ? k : 0)]; poly([proj(...p(-.1), h + 1.1), proj(...p(.1), h + 1.1), proj(...p(.1), h), proj(...p(-.1), h)], '#5a2c1e'); }
  const c = [[x + e, y + e], [x + 1 - e, y + e], [x + 1 - e, y + 1 - e], [x + e, y + 1 - e]], pk = proj(x + .5, y + .5, t + 1.9);
  [[0, [0, -1]], [1, [1, 0]], [2, [0, 1]], [3, [-1, 0]]].sort((p, q) => depth(...p[1]) - depth(...q[1])).forEach(([i, n]) => { const p = proj(...c[i], t - .15), q = proj(...c[(i + 1) % 4], t - .15); poly([p, q, pk], shade('#b8462f', lit(n) ? -.3 : 0)); for (const k of [.25, .5, .75]) { ctx.strokeStyle = 'rgba(60,14,14,.45)'; ctx.lineWidth = Q; ctx.beginPath(); ctx.moveTo(p[0] + (pk[0] - p[0]) * k, p[1] + (pk[1] - p[1]) * k); ctx.lineTo(q[0] + (pk[0] - q[0]) * k, q[1] + (pk[1] - q[1]) * k); ctx.stroke(); } });
  ctx.fillStyle = '#e9bd4a'; ctx.fillRect(pk[0] - 2 * Q, pk[1] - 2 * Q, 4 * Q, 4 * Q);
}
function flames(x, y, h) { const T2 = calm ? 0 : performance.now() / 130; for (let i = 0; i < 5; i++) { const [X, Y] = proj(x + .2 + (i * .37) % .65, y + .2 + (i * .53) % .65, h), z = 9 + 5 * Math.sin(T2 + i * 1.9 + x * 2 + y); for (const [w, k, c] of [[7, 1, '#d8401c'], [5, .72, '#ff8a2a'], [2.4, .42, '#ffe27a']]) { ctx.fillStyle = c; ctx.fillRect(X - w / 2 * Q, Y - z * k * Q, w * Q, z * k * Q); ctx.fillRect(X - w / 4 * Q, Y - z * k * Q - 3 * Q * k, w / 2 * Q, 3 * Q * k); } } }
function drawCell(x, y, f, hl) {
  const t = B.st.map[y][x], h = ht(x, y), wetT = t => t === 'w' || t === 's' || t === 'o', wet = wetT(t), top = wet ? h - .35 : h, N = tex.art ? ACELL : 32;
  /* 화면 밖은 건너뜀 */
  { const [X, Y] = proj(x + .5, y + .5, h); if (X < -U || X > cv.width + U || Y < -U * 1.2 || Y > cv.height + U * 3) return; }
  if (tex.art && t === 'b') bridgeUnder(x, y, h);
  for (const n of SIDES) if (seen(n)) {
    const nx = x + n[0], ny = y + n[1], w = inside(nx, ny) ? B.st.map[ny][nx] : '', low = w ? ht(nx, ny) - (wetT(w) ? .35 : 0) : -2.6; if (low >= top) continue; if (tex.art && t === 'b') { bridgeSide(x, y, h, n, w); continue; }
    const [a, b] = [n[2], n[3]], px = Math.min(100, (top - low) * 10); if (tex.art) { quad(tex.aside[t][lit(n)][(n[0] ? y : x) % 2], 0, 0, 96, px * 3, proj(x + a[0], y + a[1], top), proj(x + b[0], y + b[1], top), proj(x + a[0], y + a[1], low)); continue; } quad(tex.side[t === 'p' ? '.' : t][lit(n)], 0, 0, 32, px, proj(x + a[0], y + a[1], top), proj(x + b[0], y + b[1], top), proj(x + a[0], y + a[1], low));
  }
  quad(tex.map[f], x * N, y * N, N, N, proj(x, y, top), proj(x + 1, y, top), proj(x, y + 1, top));
  if (hl) for (const [c, l] of hl) { const i = .05; poly([proj(x + i, y + i, top), proj(x + 1 - i, y + i, top), proj(x + 1 - i, y + 1 - i, top), proj(x + i, y + 1 - i, top)], c, l, Q * .9); }
  /* 세워진 것들 */
  const back = .16, bx = x + .5 - sinY * back, by = y + .5 - cosY * back;
  if (tex.art) return drawArtCell(x, y, t, h);
  if (t === 'x') flames(x, y, h);
  /* 싸우는 장수를 가리는 나무와 바위는 비치게 */
  if ('fmv'.includes(t) && B.focus && B.focus.some(u => { const dx = x - u.x, dy = y - u.y; return dx * sinY + dy * cosY > .3 && Math.abs(dx * cosY - dy * sinY) < 1.5 && Math.hypot(dx, dy) < 2.6; })) ctx.globalAlpha = .28;
  if (t === 'f') stand(tex.f[(x + y) % 2], bx, by, h - .5, 44, 48);
  if (t === 'm' && !at(x, y)) stand(tex.m[(x + y) % 2], x + .5, y + .5, h - .7, 34, 37);
  if (t === 'v') house(x, y, h); ctx.globalAlpha = 1;
  if (t === 'p') { for (const n of SIDES) if (seen(n)) { const [a, b] = [n[2], n[3]], X = c => x + (c ? .9 : .1), Y = c => y + (c ? .75 : .25); quad(tex.side.p[lit(n)], 0, 0, 32, 28, proj(X(a[0]), Y(a[1]), h + 2.8), proj(X(b[0]), Y(b[1]), h + 2.8), proj(X(a[0]), Y(a[1]), h)); } poly([proj(x + .1, y + .25, h + 2.8), proj(x + .9, y + .25, h + 2.8), proj(x + .9, y + .75, h + 2.8), proj(x + .1, y + .75, h + 2.8)], '#c39059'); }
  if (t === '#') [[0, 0], [.7, 0], [0, .7], [.7, .7]].sort((p, q) => depth(...p) - depth(...q)).forEach(([a, b]) => box(x + a, y + b, x + a + .3, y + b + .3, h, h + .9, '#948e9b', '#c4beca'));
  if (t === 'g') { const l = B.st.map[y][x - 1] !== 'g', p = l ? x + .02 : x + .84; box(p, y + .42, p + .14, y + .56, h, h + 5.6, '#a82a30', '#e9bd4a'); box(l ? x - .1 : x, y + .4, l ? x + 1 : x + 1.1, y + .58, h + 5.6, h + 6.3, '#7a2a24', '#d9a33c'); }
}
/* 배다리: 아래로 물이 보이고, 얇은 널판 옆면과 밧줄 난간만 */
function bridgeUnder(x, y, h) {
  let lo = 99; for (const [a, b] of DIR) if (inside(x + a, y + b) && B.st.map[y + b][x + a] !== 'b') lo = Math.min(lo, ht(x + a, y + b)); if (lo > h) lo = 0; lo -= .35;
  const s = tex.art.sea, q = s.width / 4; quad(s, 0, q * (y % 4), q, q, proj(x, y, lo), proj(x + 1, y, lo), proj(x, y + 1, lo)); poly([proj(x + .1, y, lo), proj(x + 1.1, y, lo), proj(x + 1.1, y + 1, lo), proj(x + .1, y + 1, lo)], 'rgba(4,2,12,.5)');
}
function bridgeSide(x, y, h, n, w) {
  if (w === 'b') return; const [a, b] = [n[2], n[3]], P = (c, k) => proj(x + c[0], y + c[1], h + k); poly([P(a, 0), P(b, 0), P(b, -.42), P(a, -.42)], lit(n) ? '#3a2416' : '#6b4526', '#1a0d0a', Q * .5);
}
function bridgeRail(x, y, h, near) {
  for (const n of SIDES) if (seen(n) === near) { const nx = x + n[0], ny = y + n[1]; if (inside(nx, ny) && !TER[B.st.map[ny][nx]].sea && B.st.map[ny][nx] !== 'w') continue; const [a, b] = [n[2], n[3]], P = (k, z) => proj(x + a[0] + (b[0] - a[0]) * k, y + a[1] + (b[1] - a[1]) * k, h + z);
    for (const k of [0, 1]) { const [p, q] = [P(k, -.3), P(k, 1.25)]; ctx.lineCap = 'round'; for (const [c, l] of [['#1a0d0a', 4.2], ['#8a5c34', 2.6]]) { ctx.strokeStyle = c; ctx.lineWidth = l * Q; ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.stroke(); } }
    for (const z of [1.1, .55]) { const p = P(0, z), q = P(1, z), m = P(.5, z - .32); for (const [c, l] of [['#1a0d0a', 2.6], ['#c8a468', 1.4]]) { ctx.strokeStyle = c; ctx.lineWidth = l * Q; ctx.beginPath(); ctx.moveTo(...p); ctx.quadraticCurveTo(m[0], m[1], q[0], q[1]); ctx.stroke(); } } }
}
/* 그림 소품: 칸에 선 장수가 있으면 비켜 세우고, 싸우는 장수를 가리면 비치게 */
function drawArtCell(x, y, t, h) {
  if (t === 'b') { bridgeRail(x, y, h, false); return bridgeRail(x, y, h, true); }
  const { A, prop, rail } = tex.art, u = at(x, y), D = A.spot?.[x + ',' + y] ? [A.spot[x + ',' + y]] : A.prop[t], cover = B.focus && B.focus.some(u => { const dx = x - u.x, dy = y - u.y; return dx * sinY + dy * cosY > .3 && Math.abs(dx * cosY - dy * sinY) < 1.7 && Math.hypot(dx, dy) < 3; });
  /* 난간은 바깥을 보는 뱃전에만 */
  if (rail && A.rail[2].includes(t)) for (const n of SIDES) if (seen(n)) { const nx = x + n[0], ny = y + n[1], o = inside(nx, ny) ? B.st.map[ny][nx] : 'w'; if (o !== 'w' && o !== 'o') continue; const [a, b] = [n[2], n[3]], e = .02, P = (c, k) => proj(x + c[0] + n[0] * e, y + c[1] + n[1] * e, h + k); quad(rail, 0, 0, rail.width, rail.height, P(a, A.rail[5]), P(b, A.rail[5]), P(a, -.12)); }
  /* 벽: 옆 칸과 이어지는 쪽으로 세움 */
  const like = (a, b, s) => inside(a, b) && s.includes(B.st.map[b][a]);
  if (A.wall?.on.includes(t)) { const W = A.wall, s = W.on + (A.gate?.on || ''), ew = like(x - 1, y, s) || like(x + 1, y, s), ns = like(x, y - 1, s) || like(x, y + 1, s), X0 = W.x[(x + y) % W.x.length]; ctx.globalAlpha = cover ? .3 : 1;
    if (ew || !ns) quad(tex.art.wall, X0, 0, W.n, W.p[3], proj(x, y + .5, h + W.h), proj(x + 1, y + .5, h + W.h), proj(x, y + .5, h - .05)); if (ns) quad(tex.art.wall, X0, 0, W.n, W.p[3], proj(x + .5, y, h + W.h), proj(x + .5, y + 1, h + W.h), proj(x + .5, y, h - .05)); ctx.globalAlpha = 1; }
  /* 두 칸짜리 문: 기둥 둘을 양 끝에 두고 칸마다 반씩 */
  if (A.gate?.on.includes(t)) { const G = A.gate, left = !like(x - 1, y, t), k = (G.post[1] - G.post[0]) / 1.94, m = G.post[0] + k * .97, im = tex.art.gate, a = left ? 0 : m, b = left ? m : im.width, X = p => (left ? x + 1 : x) + (p - m) / k; ctx.globalAlpha = cover ? .35 : 1;
    quad(im, a, 0, b - a, im.height, proj(X(a), y + .5, h + G.h), proj(X(b), y + .5, h + G.h), proj(X(a), y + .5, h - .08)); ctx.globalAlpha = 1; }
  if (D) { const [i, w, dn] = D[(x + y * 3) % D.length], im = prop[i]; if (!(u && (t === 'm' || t === 'x'))) { ctx.globalAlpha = cover ? .25 : u ? .85 : 1; const k = u ? .34 : 0, [X, Y] = proj(x + .5 - sinY * k, y + .5 - cosY * k, h), hh = w * im.height / im.width; ctx.drawImage(im, X - w / 2 * Q, Y + dn * Q - hh * Q, w * Q, hh * Q); ctx.globalAlpha = 1; } }
  if (t === 'x') embers(x, y, h);
}
/* 잘게 흔들리는 불꽃과 불티 */
function embers(x, y, h) {
  const T2 = calm ? 3 : performance.now() / 900; for (let i = 0; i < 44; i++) { const k = (i * .381 + T2 * (1 + (i % 5) * .12)) % 1, s = i % 6 === 0, a = i * 2.4 + x + y * 2, r = .32 * (1 - k * .7), [X, Y] = proj(x + .5 + Math.cos(a) * r, y + .5 + Math.sin(a) * r, h), z = (s ? 1 : 2.7 * (1 - k * .75)) * Q, up = (s ? 34 : 15) * k * Q; ctx.globalAlpha = s ? 1 - k : .85 * (1 - k * .75); ctx.fillStyle = k < .22 ? '#fff0a0' : k < .5 ? '#ffb83a' : k < .78 ? '#f5762a' : '#b8321c'; ctx.fillRect(X + Math.sin(T2 * 7 + i) * 1.4 * Q - z / 2, Y - up - z, z, z * 1.35); } ctx.globalAlpha = 1;
}
const sprFrame = (u, now) => { const s = SPR[u.key], [dx, dy] = DIR[u.dir], sx = dx * cosY - dy * sinY, sz = dx * sinY + dy * cosY, set = sz < -.05 ? s.back : s.frames; return { s, fr: set[calm ? 0 : Math.floor(now / (s.custom ? 170 : 420) + u.id * .37) % set.length], flip: (sx < 0) !== s.left }; };
const set1 = s => s.frames.length === 1;
function drawUnit(u, now, ghost) {
  const { s, fr, flip } = sprFrame(u, now), [X, Y] = proj(...spot(u)), act = u.side === B.side && !u.done;
  if (!ghost) {
    const g = u.ph === undefined ? uh(u) : ht(Math.round(u.px), Math.round(u.py)), [, GY] = proj(u.px + .5, u.py + .5, g); ctx.globalAlpha = u.fade; ctx.fillStyle = 'rgba(20,8,16,.4)'; ctx.beginPath(); ctx.ellipse(X, GY, 12 * Q, 6 * Q, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = u.side ? '#ff5a4a' : '#5fd0ff'; ctx.lineWidth = 1.5 * Q; ctx.globalAlpha = u.fade * (act || u.side ? .95 : .35); ctx.beginPath(); ctx.ellipse(X, GY, 12 * Q, 6 * Q, 0, 0, 7); ctx.stroke();
    /* 바라보는 쪽 화살촉 */
    const [dx, dy] = DIR[u.dir], P = (f, s) => proj(u.px + .5 + dx * f - dy * s, u.py + .5 + dy * f + dx * s, g); poly([P(.54, 0), P(.36, .13), P(.36, -.13)], u.side ? '#ff8a78' : '#a8ecff', '#1a0d14', Q * .7);
  }
  const cx = Math.round(u.px), cy = Math.round(u.py);
  if (inside(cx, cy) && TER[B.st.map[cy][cx]].sea && (u.ph === undefined || Math.abs(u.ph - ht(cx, cy)) < .05)) {
    const W0 = Y + 5 * Q, bob = calm ? 0 : Math.sin(now / 420 + u.id) * 1.6 * Q; ctx.save(); ctx.beginPath(); ctx.rect(X - 60 * Q, W0 - 140 * Q, 120 * Q, 140 * Q); ctx.clip(); paint(u, s, fr, flip, X, Y - u.lift * Q + 27 * Q + bob, u.fade * (ghost ? .5 : 1), now); ctx.restore();
    ctx.lineWidth = 1.4 * Q; for (const k of [0, .5]) { const z = calm ? .5 : (now / 1500 + k) % 1; ctx.globalAlpha = u.fade * (1 - z) * .8; ctx.strokeStyle = '#d8f4ff'; ctx.beginPath(); ctx.ellipse(X, W0, (9 + 11 * z) * Q, (4 + 5 * z) * Q, 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1; return;
  }
  paint(u, s, fr, flip, X, Y - u.lift * Q, u.fade * (ghost ? .5 : 1), now);
}
/* 단색 실루엣 (맞을 때 번쩍임, 행동 끝난 장수의 그늘, 잔상) */
const silCache = new WeakMap();
function sil(img, col) { let m = silCache.get(img); if (!m) silCache.set(img, m = {}); if (!m[col]) { const c = m[col] = mk(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); } return m[col]; }
/* u.wa 무기 각도, u.wd 찌르기 거리, u.rot 몸 기울기, u.sq 찌부러짐, u.arc 휘두른 궤적 */
function paint(u, s, fr, flip, X, Y, al, now, tint) {
  const isB = s.back.includes(fr) && s.back !== s.frames && isBack(u), L = isB ? s.lb : s.lf, m = s.left ? -1 : 1, use = L && (u.wa || u.wd), w = s.w * .92, h = s.h * .92, br = set1(s) && !calm && !use ? 1 + Math.sin(now / 380 + u.id) * .012 : 1;
  ctx.save(); ctx.translate(Math.round(X), Math.round(Y + 2 * Q)); ctx.scale(flip ? -Q : Q, Q); if (u.rot) { ctx.translate(0, -h * .1); ctx.rotate(u.rot * m); ctx.translate(0, h * .1); } ctx.scale(1 + (u.sq || 0), (1 - (u.sq || 0)) * br); ctx.imageSmoothingEnabled = !!s.fine; ctx.imageSmoothingQuality = 'high';
  const layer = (f, a) => {
    ctx.globalAlpha = al * a; if (!use) return ctx.drawImage(f(fr), -w / 2, -h, w, h);
    const gx = (L.grip[0] - .5) * w, gy = (L.grip[1] - 1) * h, t = isB ? -.42 : .42, d = (u.wd || 0) + (L.push || 0) * Math.min(1, Math.abs(u.wa || 0));
    const wep = () => { ctx.save(); ctx.translate(gx + Math.cos(t) * d * m, gy + Math.sin(t) * d); ctx.rotate((u.wa || 0) * m); ctx.drawImage(f(L.wep), -w / 2 - gx, -h - gy, w, h); ctx.restore(); };
    if (L.under) wep(); ctx.drawImage(f(L.body), -w / 2, -h, w, h); if (!L.under) wep();
  };
  if (tint) layer(i => sil(i, tint), 1); else { layer(i => i, 1); if (u.done && !u.side) layer(i => sil(i, '#1a0d1e'), .5); if (u.flash > .05) layer(i => sil(i, '#ffffff'), Math.min(1, u.flash * 1.3)); }
  if (u.arc && !tint) {
    const A = u.arc, g = L ? L.grip : [.5, .55], gx = (g[0] - .5) * w, gy = (g[1] - 1) * h, r1 = Math.max(24, g[1] * h * 1.02), P2 = Math.PI / 2; ctx.translate(gx, gy); ctx.scale(m, 1);
    for (const [r0, a, c] of [[.35, .45, A.col], [.62, .75, A.col], [.86, 1, '#fff']]) { const n = 14, pt = (r, q) => { const e = A.a + (A.b - A.a) * q - P2; ctx.lineTo(Math.cos(e) * r, Math.sin(e) * r); }; ctx.globalAlpha = al * a * A.al; ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i <= n; i++) pt(r1, i / n); for (let i = n; i >= 0; i--) pt(r1 * (1 - (1 - r0) * i / n), i / n); ctx.fill(); }
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
const isBack = u => { const [dx, dy] = DIR[u.dir]; return dx * sinY + dy * cosY < -.05; };
/* 체력 막대와 표시는 맨 위에 */
function drawTag(u, now) {
  if (u.fade < 1) return; const [X, Y0] = proj(...spot(u)), Y = Y0 + 5 * Q, w = 22, x = X - w / 2 * Q, top = Y0 - SPR[u.key].h * .92 * Q; ctx.fillStyle = '#1a0d14'; ctx.fillRect(x - Q, Y - Q, (w + 2) * Q, 4.4 * Q); ctx.fillStyle = u.side ? '#ff5a4a' : '#58e08a'; ctx.fillRect(x, Y, w * u.hp / u.mhp * Q, 2.4 * Q);
  if (u.sp >= 3 && defOf(u).sk) { ctx.fillStyle = '#1a0d14'; ctx.fillRect(x - 6 * Q, Y - 2 * Q, 6 * Q, 6 * Q); ctx.fillStyle = Math.floor(now / 300) % 2 ? '#ffe066' : '#ffb020'; ctx.fillRect(x - 5 * Q, Y - Q, 4 * Q, 4 * Q); }
  if (u.ai === 'boss' || u.side && defOf(u).sk) { ctx.fillStyle = u.ai === 'boss' ? '#ffd84a' : '#dfe5ea'; for (const [a, b, c, d] of [[-4, -2, 8, 3], [-4, -4, 2, 2], [-1, -5, 2, 3], [2, -4, 2, 2]]) ctx.fillRect(X + a * Q, top + b * Q, c * Q, d * Q); }
  if (inSea(u) && u.hp > 0) txt(`헤엄 ${Math.min(BREATH, u.wet || 0)}/${BREATH}`, X, top + 24 * Q, 8 * Q, (u.wet || 0) >= BREATH ? '#ff9a7a' : '#a8ecff');
  if (u.stun) txt('기절', X, top + 4 * Q, 8 * Q, '#ffd84a'); else if (u.weak) txt('약화', X, top + 4 * Q, 8 * Q, '#c9a0ff');
}
/* 앞쪽 높은 칸에 가렸는지 */
function hidden(u) { const h = uh(u); for (let d = .6; d < 3.2; d += .35) { const x = Math.floor(u.px + .5 + sinY * d), y = Math.floor(u.py + .5 + cosY * d); if (!inside(x, y)) return false; const t = B.st.map[y][x], top = ht(x, y) + (t === 'p' ? 2.8 : t === 'v' ? 3 : t === 'f' ? 3.5 : t === '#' ? .9 : 0); if (top > h + 1.2 + d * SP / (LV * CP) && (x !== u.x || y !== u.y)) return true; } return false; }
function threat() { const s = new Set(); for (const u of alive(1)) { const R = CLS[defOf(u).cls].r[1] + 1; for (const n of reach(u, CLS[defOf(u).cls].mv).values()) if (canStop(u, n)) for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const x = n.x + dx, y = n.y + dy; if (inside(x, y) && canHit(u, n, { x, y })) s.add(K(x, y)); } } return s; }
let dcache = null, last = 0;
function marks(now) {
  const m = new Map(), rect = (x, y, c, l) => { const k = K(x, y); m.has(k) ? m.get(k).push([c, l]) : m.set(k, [[c, l]]); }, pu = .55 + Math.sin(now / 250) * .14, u = ui.u;
  if (danger && B.side === 0 && ui.m !== 'busy') { const sig = B.units.map(u => u.x + ',' + u.y + ',' + (u.hp > 0)).join(); if (!dcache || dcache.sig !== sig) dcache = { sig, s: threat() }; dcache.s.forEach(k => rect(k % 100, Math.floor(k / 100), 'rgba(220,50,60,.34)')); }
  if (ui.m === 'sel' || ui.m === 'again' || ui.m === 'info' && u) { for (const n of ui.cells.values()) if (canStop(u, n)) rect(n.x, n.y, u.side ? 'rgba(255,90,70,.4)' : inSea(n) ? 'rgba(40,215,205,.42)' : 'rgba(30,120,255,.55)', u.side ? 'rgba(255,170,150,.7)' : 'rgba(170,220,255,.85)'); if (ui.m === 'sel') for (const f of alive(1)) if ([...ui.cells.values()].some(n => canStop(u, n) && canHit(u, n, f))) rect(f.x, f.y, `rgba(255,60,50,${pu})`, '#ffd0c0'); }
  if (ui.m === 'act') { for (let y = 0; y < B.H; y++) for (let x = 0; x < B.W; x++) if (canHit(u, u, { x, y })) rect(x, y, 'rgba(255,80,60,.3)', 'rgba(255,190,170,.6)'); targets(u).forEach(f => rect(f.x, f.y, `rgba(255,60,50,${pu})`, '#ffd0c0')); }
  if (ui.m === 'dir') DIR.forEach(([a, b], i) => { if (inside(u.x + a, u.y + b)) rect(u.x + a, u.y + b, i === u.dir ? 'rgba(255,206,79,.75)' : 'rgba(255,206,79,.3)', '#fff0c0'); });
  if (ui.m === 'aim') ui.cells.forEach(c => rect(c.x, c.y, defOf(u).sk.t === 'heal' ? 'rgba(80,230,140,.36)' : 'rgba(255,170,50,.36)', 'rgba(255,230,170,.7)'));
  if (ui.m === 'conf') { const s = defOf(u).sk; (ui.act === 'sk' ? areaOf(s, u, ui.to) : [ui.to]).forEach(c => rect(c.x, c.y, ui.act === 'sk' && s.t === 'heal' ? `rgba(80,230,140,${pu})` : `rgba(255,120,40,${pu})`, '#fff0c0')); }
  if (flashCells) { const k = (now - flashCells.t) / 420; if (k > 1) flashCells = null; else flashCells.cells.forEach(c => rect(c.x, c.y, flashCells.heal ? `rgba(120,255,170,${.6 * (1 - k)})` : `rgba(255,190,90,${.7 * (1 - k)})`)); }
  if (B.cur && cv.matches(':focus-visible')) rect(B.cur.x, B.cur.y, 'rgba(255,255,255,.18)', '#fff'); return m;
}
function frame(now) {
  requestAnimationFrame(frame); if (!B || $('bat').hidden || !tex) return;
  const want = Math.PI / 4 + cam.rot * Math.PI / 2, dt = Math.min(60, now - last), turning = Math.abs(want - cam.yaw) > .002;
  /* 가만히 있을 때는 초당 30장만 */
  if (!turning && !fx.length && ui.m !== 'busy' && !drag && now - last < 30) return; last = now;
  const e = calm ? 1 : 1 - Math.exp(-dt / 90); cam.yaw += (want - cam.yaw) * e; if (!turning) cam.yaw = want; cam.x += (cam.tx - cam.x) * e; cam.y += (cam.ty - cam.y) * e; cam.zoom += (cam.tz - cam.zoom) * e;
  U = cam.base * cam.zoom; Q = U / 32; cosY = Math.cos(cam.yaw); sinY = Math.sin(cam.yaw); OX = cv.width / 2; OY = cv.height * .54;
  if (shake > .3 && !calm) { OX += (Math.random() - .5) * shake * Q; OY += (Math.random() - .5) * shake * Q; shake *= .86; }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.imageSmoothingEnabled = !!tex.art;
  const hl = marks(now), f = calm ? 0 : Math.floor(now / 600) % 2, list = [], us = B.units.filter(u => u.fade > 0);
  for (let y = 0; y < B.H; y++) for (let x = 0; x < B.W; x++) list.push([depth(x + .5, y + .5), () => drawCell(x, y, f, hl.get(K(x, y)))]);
  for (const u of us) { const d = u.from ? Math.max(depth(u.from.x + .5, u.from.y + .5), depth(u.to.x + .5, u.to.y + .5)) : depth(u.x + .5, u.y + .5); list.push([d + .3, () => drawUnit(u, now)]); }
  list.sort((a, b) => a[0] - b[0]).forEach(i => i[1]());
  us.forEach(u => { if (u.fade === 1 && hidden(u)) drawUnit(u, now, true); }); us.forEach(u => drawTag(u, now));
  if (ui.u && ui.m !== 'busy') { const u = ui.u, [X, Y] = proj(...spot(u)), y = Y - (SPR[u.key].h * .92 + 11 + (calm ? 0 : Math.sin(now / 160) * 2)) * Q; poly([[X - 6 * Q, y], [X + 6 * Q, y], [X, y + 7 * Q]], '#ffe066', '#1a0d14', Q * 1.4); }
  for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i], k = (now - f.t0) / f.d; if (k >= 1) { fx.splice(i, 1); continue; } if (k >= 0) { ctx.save(); f.draw(k); ctx.restore(); } }
}

/* ---------- 누르기, 끌기, 확대, 회전 ---------- */
let drag = null; const pts = new Map();
const pinch = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
const zoomTo = z => { cam.tz = Math.max(B && B.H > 10 ? .44 : .62, Math.min(1.9, z)); };
const inPoly = (p, ps) => { let s = 0; for (let i = 0; i < ps.length; i++) { const a = ps[i], b = ps[(i + 1) % ps.length], c = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); if (!s) s = Math.sign(c); else if (c && Math.sign(c) !== s) return false; } return true; };
/* 화면 점 → 칸. 몸을 누르면 그 장수, 아니면 가장 앞에 보이는 칸 */
function hitCell(X, Y) {
  const p = [X, Y]; let cell = null, best = -1e9;
  for (let y = 0; y < B.H; y++) for (let x = 0; x < B.W; x++) { const h = ht(x, y), d = depth(x, y); if (d <= best) continue; const c = [proj(x, y, h), proj(x + 1, y, h), proj(x + 1, y + 1, h), proj(x, y + 1, h)]; if (inPoly(p, c)) { best = d; cell = { x, y }; continue; } for (const n of SIDES) if (seen(n)) { const nx = x + n[0], ny = y + n[1], low = inside(nx, ny) ? ht(nx, ny) : -2.6, [a, b] = [n[2], n[3]]; if (low < h && inPoly(p, [proj(x + a[0], y + a[1], h), proj(x + b[0], y + b[1], h), proj(x + b[0], y + b[1], low), proj(x + a[0], y + a[1], low)])) { best = d; cell = { x, y }; } } }
  const u = alive().filter(u => { const [ux, uy] = proj(...spot(u)); return Math.abs(X - ux) < 11 * Q && Y < uy + 4 * Q && Y > uy - 36 * Q; }).map(u => { const [ux, uy] = proj(...spot(u)); return [Math.hypot((X - ux) * 1.5, Y - uy + 15 * Q), u]; }).sort((a, b) => a[0] - b[0])[0]?.[1];
  if (!u) return cell; const mv = cell && (ui.m === 'sel' || ui.m === 'again') && ui.cells.has(K(cell.x, cell.y)) && !at(cell.x, cell.y); if (mv && (u === ui.u || !u.side)) return cell; if (ui.m === 'aim' && defOf(ui.u).sk.area !== 'one' && cell) return cell; if (ui.m === 'dir' && cell) return cell; return { x: u.x, y: u.y };
}
cv.addEventListener('pointerdown', e => { if (!B) return; cv.setPointerCapture?.(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, moved: false }; else if (pts.size === 2) { drag = { moved: true, d: pinch(), z: cam.tz }; } });
cv.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p || !drag) return; const dx = e.clientX - p.x, dy = e.clientY - p.y;
  if (pts.size === 2) { p.x = e.clientX; p.y = e.clientY; if (drag.d) zoomTo(drag.z * pinch() / drag.d); return; }
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return; drag.moved = true; p.x = e.clientX; p.y = e.clientY;
  const k = cv.width / cv.clientWidth / U, rx = -dx * k, rz = -dy * k / SP; cam.tx = cam.x = Math.max(0, Math.min(B.W, cam.x + rx * cosY + rz * sinY)); cam.ty = cam.y = Math.max(0, Math.min(B.H, cam.y - rx * sinY + rz * cosY));
});
const lift = e => { const was = pts.delete(e.pointerId), d = drag; if (pts.size) return; drag = null; if (!was || !d || d.moved || e.type !== 'pointerup' || !B) return; const r = cv.getBoundingClientRect(), k = cv.width / r.width, c = hitCell((e.clientX - r.left) * k, (e.clientY - r.top) * k); if (c) { B.cur = c; tapCell(c.x, c.y); } };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
cv.addEventListener('wheel', e => { e.preventDefault(); zoomTo(cam.tz * (e.deltaY < 0 ? 1.12 : .89)); }, { passive: false });
cv.addEventListener('keydown', e => {
  if (!B) return; const c = B.cur ||= { x: 3, y: 8 }, i = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[e.key];
  if (i !== undefined) { const [a, b] = [[0, -1], [1, 0], [0, 1], [-1, 0]][(((i - cam.rot) % 4) + 4) % 4]; c.x = Math.max(0, Math.min(B.W - 1, c.x + a)); c.y = Math.max(0, Math.min(B.H - 1, c.y + b)); look(c.x, c.y); e.preventDefault(); }
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapCell(c.x, c.y); } if (e.key === 'Escape') cancel(); if (/^[qQㅂ]$/.test(e.key)) turnCam(1); if (/^[eEㄷ]$/.test(e.key)) turnCam(-1);
});
$('rL').onclick = () => turnCam(1); $('rR').onclick = () => turnCam(-1); $('zm').onclick = () => { SFX.tap(); zoomTo(cam.tz > 1.2 ? B.H > 10 ? .5 : .66 : cam.tz < .75 ? 1 : 1.5); };

/* ---------- 화면 전환 ---------- */
const SCR = ['ttl', 'rank', 'camp', 'prep', 'tav', 'dot', 'bat', 'res'];
function show(id) { for (const s of SCR) $(s).hidden = !(s === id || id === 'res' && s === 'bat'); fit(); }
function fit() { if (!B || $('bat').hidden) return; const w = $('brd').clientWidth, h = $('brd').clientHeight, k = Math.min(devicePixelRatio || 1, 2.5); cv.width = Math.round(w * k); cv.height = Math.round(h * k); cam.base = Math.min(w / 8.2, h / 8.4) * k; }
const ro = new ResizeObserver(fit); ro.observe($('brd'));
function talk(list) {
  if (window.SIM) return Promise.resolve(); return new Promise(done => { let i = 0; const e = $('talk'), next = () => { if (i >= list.length) { e.hidden = true; e.onclick = null; done(); return; } const [k, s] = list[i++], own = !B.st.foes.concat((B.st.waves || []).flatMap(w => w.foes)).some(f => f[0] === k), d = HEROES[k] || FOES[k]; e.className = own ? '' : 'r'; e.innerHTML = `<img src="img/${d.img}_full.jpg" alt=""><button class="line"><b>${esc(d.n)}</b><span>${esc(s)}</span><i>${i < list.length ? '눌러서 계속' : '눌러서 시작'}</i></button><button class="skip">건너뛰기</button>`; e.hidden = false; }; e.onclick = ev => { SFX.tap(); if (ev.target.className === 'skip') i = list.length; next(); }; next(); });
}
function setup(si, units, turn) { if (!window.SIM) needSoldiers(new Set([...units.map(u => u.key), ...(STAGES[si].waves || []).flatMap(w => w.foes.map(f => f[0]))]), cust);
  runId++; const st = STAGES[si]; B = { si, st, W: st.map[0].length, H: st.map.length, units, turn, side: 0, over: '' }; units.forEach((u, i) => { u.id = i; }); fx.length = 0; zoom0 = null; auto = false; danger = false; dcache = null;
  if (!window.SIM) { buildView(st); $('bat').style.setProperty('--bg', `url(img/${st.bg}.jpg)`); $('bat').classList.toggle('art', !!st.art); show('bat'); hud(); }
}
async function begin(si, au) {
  const st = STAGES[si], us = save.team.map((k, i) => mkUnit(k, 0, ...st.start[i])).concat(st.foes.map(([k, x, y, a, l]) => mkUnit(k, 1, x, y, a, st.lv, l))); setup(si, us, 1); auto = !!au; ui = { m: 'busy' }; const id = runId; $('pan').innerHTML = `<p class="tip"><b>${st.place}</b></p>`; if (!save.stars[si]) await talk(st.talk); if (id === runId) return playerTurn();
}
/* 전투 저장: 아군 차례에 행동이 끝날 때마다 */
const snap = () => B && !B.over && B.side === 0 ? { v: 2, si: B.si, mh: B.W * B.H, turn: B.turn, sp: B.spawned || [], units: B.units.map(u => { const { id, px, py, ph, wa, wd, rot, sq, arc, kn, d0, from, to, lift, fade, flash, _d, ...r } = u; return r; }) } : null;
function keep() { if (window.SIM) return; const s = snap(); if (s) store.set('samTacB', s); }
function resume(s) { try { if (s?.v !== 2 || !STAGES[s.si] || s.mh !== STAGES[s.si].map.join('').length) return false; setup(s.si, s.units.map(u => ({ dir: u.side ? 2 : 3, ...u, px: u.x, py: u.y, lift: 0, fade: u.hp > 0 ? 1 : 0, flash: 0 })), s.turn); B.spawned = s.sp || []; ui = { m: 'idle' }; panel(); return true; } catch { return false; } }

/* ---------- 첫 화면, 편성 ---------- */
let sel = 0;
const starRow = n => `<span class="stars s">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
const open = i => i === 0 || save.stars.slice(i - 1).some(Boolean);
function title() { B = null; runId++; if (netPull) return netPull(); if (!save.camp) return pickCamp(); { const C = CAMPS[save.camp], [a, b] = document.querySelectorAll('#ttl .duel img'); a.src = `img/${C.face}_full.jpg`; b.src = `img/${C.rival}_full.jpg`; $('toCamp').innerHTML = `<i class="han ${save.camp}">${C.han}</i><b>${C.n}</b><span>나라 바꾸기</span>`; } $('cont').hidden = !store.get('samTacB', null); const nx = STAGES.findIndex((s, i) => open(i) && !save.stars[i]); $('nxt').hidden = nx < 0; if (nx >= 0) { $('nxt').dataset.s = nx; $('nxt').textContent = `${nx + 1}관문 ${STAGES[nx].n}`; } $('gT').textContent = save.gold; $('toTav').classList.toggle('hot', save.gold >= PRICE); const av = avgLv(); { const w = nx >= 0 && av < STAGES[nx].rec - 1 ? STAGES.reduce((a, s, i) => save.stars[i] && (s.rec <= av + 1 || a < 0) ? i : a, -1) : -1; $('hint').textContent = w >= 0 ? `평균 Lv.${av}, 권장 Lv.${STAGES[nx].rec}. ${w + 1}관문을 반복해 키우면 좋아요` : ''; } $('stg').innerHTML = STAGES.map((s, i) => `<button data-s="${i}" ${open(i) ? '' : 'disabled'} style="--i:url(img/${s.bg}.jpg)"><b>${i + 1}. ${s.n}</b><span>${open(i) ? (s.survive ? `${s.survive}턴 버티기` : bossName(s)) : '잠김'}</span><span class="${open(i) && av < s.rec ? 'hard' : ''}">권장 Lv.${s.rec}</span>${starRow(save.stars[i] || 0)}</button>`).join(''); show('ttl'); rankSync(); }
/* ---------- 시작 나라 고르기 ---------- */
function pickCamp() {
  $('cBk').hidden = !save.camp; $('cM').textContent = save.camp ? '기록은 나라마다 따로 남아요. 언제든 돌아올 수 있어요.' : '나라마다 처음 장수와 이야기, 싸우는 적이 달라요.';
  $('cL').innerHTML = Object.entries(CAMPS).map(([c, C]) => { const o = slotOf(c), st = o ? o.s.stars.reduce((a, b) => a + (b || 0), 0) : 0, cl = o ? o.s.stars.filter(Boolean).length : 0; return `<button data-camp="${c}" class="${c}"><span class="tri">${C.trio.map(k => `<img src="img/${HEROES[k].img}_full.jpg" alt="">`).join('')}</span><i class="han ${c}">${C.han}</i><b>${C.n}</b><strong>${C.trio.map(k => HEROES[k].n).join(', ')}</strong><small>${C.d}</small><em>${c === save.camp ? '지금 하는 중' : o ? '이어서 하기' : '이 나라로 시작'}${o ? `. ${cl}관문까지, 별 ${st}개` : ''}</em></button>`; }).join(''); show('camp');
}
/* 출전 부대 평균 레벨. 여덟 자리를 다 채우지 못하면 그만큼 낮게 봄 */
function avgLv() { const t = save.team; return t.length ? Math.floor(t.reduce((a, k) => a + (save.lv[k] || 1), 0) / t.length) : 1; }
function drawIn(c, key) { const g = c.getContext('2d'), s = SPR[key]; c.width = 150; c.height = 144; g.imageSmoothingEnabled = !!s.fine; const k = Math.min(150 / s.w, 144 / s.h), w = s.w * k, h = s.h * k; g.drawImage(s.frames[0], (150 - w) / 2, 144 - h, w, h); }
function prep(i) {
  sel = i; const st = STAGES[i]; $('pN').textContent = `${i + 1}관문 ${st.n}`; $('pO').textContent = `${st.survive ? `${st.survive}턴 버티기` : `${bossName(st)} 격파`}${st.waves ? ', 증원군 있음' : ''}${st.map.join('').includes('x') ? ', 불길 주의' : ''}`; $('pB').innerHTML = BONDS.filter(b => b.who.some(k => save.own[k] !== undefined)).map(b => `<span class="${b.who.every(k => save.team.includes(k)) ? 'on' : ''}">${b.n} 공격 +${b.atk * 100}%</span>`).join('');
  $('pF').innerHTML = [...new Set(st.foes.map(f => f[0]))].map(k => `<span class="cls ${FOES[k].cls}">${FOES[k].n}</span>`).join('');
  const av = avgLv(), cnt = st.foes.length + (st.waves || []).reduce((a, w) => a + w.foes.length, 0); $('pR').innerHTML = `<span class="${av < st.rec ? 'hard' : 'fine'}">권장 Lv.${st.rec}</span> 우리 평균 Lv.${av}, 아군 ${save.team.length}명 대 적 ${cnt}명`;
  const list = Object.keys(save.own).sort((a, b) => save.team.includes(b) - save.team.includes(a) || (save.lv[b] || 1) - (save.lv[a] || 1) || HEROES[b].g - HEROES[a].g);
  $('pL').innerHTML = list.map(k => { const h = HEROES[k], on = save.team.includes(k), l = save.lv[k] || 1, aw = save.own[k], m = GROW ** (l - 1) * (1 + AWAKE * aw); return `<button data-h="${k}" aria-pressed="${on}"><img src="img/${h.img}.jpg" alt=""><canvas data-k="${k}"></canvas><p><b>${h.n}</b><span class="cls ${h.cls}">${CLS[h.cls].n}</span><small>Lv.${l}${aw ? ` 각성 ${aw}` : ''}</small></p><p class="num">체력 ${Math.round(h.hp * m)} / 공격 ${Math.round(h.atk * m)} / 이동 ${CLS[h.cls].mv}</p><p class="sd"><b>${h.sk.n}</b> ${h.sk.d}</p></button>`; }).join('');
  $('pL').querySelectorAll('canvas').forEach(c => drawIn(c, c.dataset.k)); $('pGo').disabled = !save.team.length; $('pGo').textContent = save.team.length ? `${save.team.length}명 출전` : '장수를 골라 주세요'; if (!$('pM').textContent && save.team.length < PARTY) $('pM').textContent = list.length > save.team.length ? `${PARTY - save.team.length}명 더 데려갈 수 있어요` : '주점에서 장수를 더 모을 수 있어요'; show('prep');
}

/* ---------- 주점 ---------- */
const poolOf = () => Object.keys(HEROES).filter(k => !fromOf(k) || save.stars[fromOf(k) - 1]);
function drawOne() {
  let pool = poolOf(); save.pulls++; save.pity++; const neu = pool.filter(k => save.own[k] === undefined); if (save.pulls <= 5 && neu.length) pool = neu; if (save.pity >= 20) pool = pool.filter(k => HEROES[k].g === 5);
  let r = Math.random() * pool.reduce((a, k) => a + GRADE[HEROES[k].g][1], 0), k = pool[pool.length - 1]; for (const p of pool) { r -= GRADE[HEROES[p].g][1]; if (r < 0) { k = p; break; } }
  if (HEROES[k].g === 5) save.pity = 0; let kind = 'new', back = 0; if (save.own[k] === undefined) { save.own[k] = 0; save.lv[k] = Math.max(save.lv[k] || 1, topLv() - 2); if (save.team.length < PARTY) save.team.push(k); if (!SPR[k]?.fine) { const o = cust[k] || SHEETS[k]; if (o) loadSheet(k, o); } } else if (save.own[k] < MAXAW) { save.own[k]++; kind = 'up'; } else { back = PRICE / 2; save.gold += back; kind = 'max'; }
  return { k, kind, aw: save.own[k], back };
}
function tavern() {
  B = null; runId++; const pool = poolOf(), W = g => pool.filter(k => HEROES[k].g === g).length * GRADE[g][1], all = W(3) + W(4) + W(5); $('gV').textContent = save.gold;
  $('tO').innerHTML = [5, 4, 3].map(g => `<span class="gr${g}">${GRADE[g][0]} ${(W(g) / all * 100).toFixed(1)}%</span>`).join('') + `<small>${save.pulls < 5 ? `앞으로 ${5 - save.pulls}번은 새 장수 확정` : `${20 - save.pity}번 안에 전설 확정`}. 이미 있는 장수가 나오면 각성해서 능력치 +5%</small>`;
  $('t1').disabled = save.gold < PRICE; $('t10').disabled = save.gold < PRICE10; $('tM').textContent = save.gold < PRICE ? `금이 ${PRICE - save.gold} 모자라요. 관문을 깨면 금을 받아요.` : '';
  const ks = Object.keys(HEROES).sort((a, b) => (save.own[b] !== undefined) - (save.own[a] !== undefined) || fromOf(a) - fromOf(b) || HEROES[b].g - HEROES[a].g); $('tC').textContent = `모은 장수 ${Object.keys(save.own).length} / ${ks.length}`;
  $('tL').innerHTML = ks.map(k => { const h = HEROES[k], o = save.own[k], fr = fromOf(k), lock = o === undefined && fr && !save.stars[fr - 1]; return `<li class="gr${h.g} ${o === undefined ? 'no' : ''}"><img src="img/${h.img}.jpg" alt="" loading="lazy"><b>${lock ? '???' : h.n}</b><small>${o !== undefined ? `Lv.${save.lv[k] || 1}${o ? ` 각성 ${o}` : ''}` : lock ? `${fr}관문 승리 후` : '주점에 있음'}</small></li>`; }).join(''); show('tav');
}
function pull(n) {
  const c = n === 1 ? PRICE : PRICE10; if (save.gold < c) return; save.gold -= c; const got = Array.from({ length: n }, drawOne); persist(); tavern(); const e = $('get'), best = Math.max(...got.map(g => HEROES[g.k].g)), word = g => g.kind === 'new' ? '새 장수' : g.kind === 'up' ? `각성 ${g.aw}` : `금 ${g.back}`;
  e.className = `gr${best} ${n === 1 ? 'one' : ''}`; e.innerHTML = `<div class="ray"></div><ul>${got.map((g, i) => { const h = HEROES[g.k]; return `<li class="gr${h.g}" style="--d:${.25 + i * .13}s"><img src="img/${h.img}${n === 1 ? '_full' : ''}.jpg" alt=""><i>${GRADE[h.g][0]}</i><b>${h.n}</b><span class="${g.kind}">${word(g)}</span>${n === 1 ? `<p><span class="cls ${h.cls}">${CLS[h.cls].n}</span> ${h.sk.n}: ${h.sk.d}</p>` : ''}</li>`; }).join('')}</ul><div class="row"><button data-a="more" ${save.gold < c ? 'disabled' : ''}>${n}번 더 (금 ${c})</button><button class="go" data-a="ok2">확인</button></div>`; e.dataset.n = n; e.hidden = false;
  SFX.skill(); if (best === 5) setTimeout(() => SFX.win(), 400); e.querySelector('.go').focus({ preventScroll: true });
}

/* ---------- 랭킹 ----------
   rank/<내 id> 문서 하나씩. n 나라별 [깬 관문, 별], c 합계 관문, s 합계 별, t 그 점수에 오른 시각,
   d 마지막으로 점수가 오른 날, e 그날이 되기 전(자정)의 점수. 그래서 누가 언제 접속해도 어제 자정 순위를 똑같이 셈할 수 있음 */
/* 서버와 맞춘 시각 */
let timeOff = 0; const now0 = () => Date.now() + timeOff;
const PRIZE = [500, 300, 200], ALLST = BASE.length * 3, dayOf = (t = now0()) => Math.floor((t + 9 * 36e5) / 864e5); /* 한국 시간 자정 기준 */
let RK = { st: 'load', rows: [], id: null, db: null, busy: false, again: false, err: '' };
const num0 = v => Math.max(0, Math.min(999, Math.floor(+v) || 0));
const cmpRk = (a, b) => b.c - a.c || b.s - a.s || a.t - b.t || (a.id < b.id ? -1 : 1);
const nowTop = () => RK.rows.filter(r => r.c > 0).sort(cmpRk);
/* 오늘 0시에 확정된 순위 */
const lastTop = () => { const d = dayOf(); return RK.rows.map(r => ({ ...r, ...(r.d < d ? {} : r.e || { c: 0, s: 0, t: 0 }) })).filter(r => r.c > 0).sort(cmpRk); };
const mineRk = () => RK.rows.find(r => r.id === RK.id);
function myScore() { const n = {}; for (const c in CAMPS) { const o = slotOf(c), st = o ? o.s.stars : []; n[c] = [st.filter(Boolean).length, st.reduce((a, b) => a + (b || 0), 0)]; } return n; }
const cleanRow = (id, d) => { const n = {}; for (const c in CAMPS) n[c] = [Math.min(BASE.length, num0(d.n?.[c]?.[0])), Math.min(BASE.length * 3, num0(d.n?.[c]?.[1]))]; const e = d.e && { c: num0(d.e.c), s: num0(d.e.s), t: +d.e.t || 0 }; return { id, nick: String(d.nick || '').slice(0, 10), n, c: Object.values(n).reduce((a, v) => a + v[0], 0), s: Object.values(n).reduce((a, v) => a + v[1], 0), t: +d.t || 0, d: +d.d || 0, e, claim: +d.claim || 0 }; };
/* 내 기록 올리기. 이름을 정한 뒤부터. 한 번에 하나씩만 쓰고, 최고 기록은 내려가지 않음 */
async function pushRank(extra) {
  if (window.SIM || !RK.db || !RK.id || !RK.ready || !save0().nick) return false; if (RK.busy) { RK.again = true; return false; } RK.busy = true; let ok = false;
  try {
    const o = mineRk(), m = myScore(), n = {}, today = dayOf(); for (const c in CAMPS) { const a = o ? o.n[c] : [0, 0], b = m[c]; n[c] = b[0] > a[0] || b[0] === a[0] && b[1] > a[1] ? b : a; }
    const c = Object.values(n).reduce((a, v) => a + v[0], 0), s = Object.values(n).reduce((a, v) => a + v[1], 0), up = !o || c !== o.c || s !== o.s, nick = save0().nick;
    if (up || o.nick !== nick || extra) { const doc = { nick, n, t: up ? now0() : o.t, d: up ? today : o.d, e: up ? o ? (o.d < today ? { c: o.c, s: o.s, t: o.t } : o.e || null) : null : o.e || null, claim: o?.claim || 0, ...(extra || {}) }; await RK.db.doc('rank/' + RK.id).set(doc); const r = cleanRow(RK.id, doc), i = RK.rows.findIndex(x => x.id === RK.id); if (i < 0) RK.rows.push(r); else RK.rows[i] = r; RK.err = ''; }
    ok = true;
  } catch (e) { RK.err = /^(invalid_argument|permission-denied)$/.test(e?.code || '') ? 'write' : 'net'; }
  RK.busy = false; rankSync(); if (RK.again) { RK.again = false; pushRank(); } return ok;
}
/* 이름은 나라와 상관없이 하나 */
let me0 = store.get('samTacMe', {}); const save0 = () => me0;
async function rankInit() {
  if (window.SIM) return; let db = null, user = null; if (window.FBCONF) { db = window.GAMENET?.db; if (db) { try { await netStart(); } catch { netErr = 'net'; } RK.id = netUid; if (netUid) me0.nick = netName(); } } else try { [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]); RK.id = user ? await user.id() : null; } catch {}
  if (!db || !RK.id && !window.FBCONF) { RK.st = 'off'; return rankSync(); } RK.db = db; const late = setTimeout(() => { if (RK.st === 'load') { RK.st = 'slow'; rankSync(); } }, 10000);
  db.collection('rank').onSnapshot(q => { RK.rows = q.docs.map(d => cleanRow(d.id, d.data() || {})); if (!q.metadata.fromCache) { clearTimeout(late); RK.st = 'on'; if (!RK.ready) { RK.ready = true; const o = mineRk(); if (!me0.nick && o?.nick) { me0.nick = o.nick; store.set('samTacMe', me0); } pushRank(); } } rankSync(); }, () => { clearTimeout(late); RK.st = 'off'; rankSync(); });
  /* 자정이 지나면 화면을 새로 셈 */
  let d = dayOf(); setInterval(() => { if (d !== dayOf()) d = dayOf(); if (!$('rank').hidden || !$('ttl').hidden) rankSync(); }, 20000);
}
/* 어제 자정 1~3등이면 받을 상금 */
const prizeOf = () => { if (!RK.ready || !mineRk()) return null; const i = lastTop().findIndex(r => r.id === RK.id); return i >= 0 && i < 3 && mineRk().claim < dayOf() && (me0.claim || 0) < dayOf() ? i : null; };
async function claimPrize() {
  const i = prizeOf(); if (i === null || RK.claiming || !save.camp) return; RK.claiming = true; const ok = await pushRank({ claim: dayOf() }); RK.claiming = false; if (!ok) { rankSync(); return; }
  me0.claim = dayOf(); store.set('samTacMe', me0); save.gold += PRIZE[i]; persist(); SFX.win(); RK.got = `${i + 1}등 상금 금 ${PRIZE[i]}을 받았어요`; $('gT').textContent = save.gold; rankSync();
}
function rankSync() {
  const L = nowTop(), i = L.findIndex(r => r.id === RK.id), p = prizeOf(), b = $('toRank'); b.classList.toggle('hot', p !== null);
  b.querySelector('span').textContent = p !== null ? '상금을 받을 수 있어요' : '친구들 진행 순위'; b.querySelector('em').textContent = RK.st !== 'on' ? '' : i >= 0 ? `${i + 1}위 / ${L.length}명` : `${L.length}명 참여`; if (!$('rank').hidden) rankDraw();
}
function rankDraw() {
  const L = nowTop(), Y = lastTop().slice(0, 3), p = prizeOf(), left = 864e5 - (now0() + 9 * 36e5) % 864e5, bar = r => `<div class="tb" role="img" aria-label="촉 ${r.n.sh[0]}, 위 ${r.n.we[0]}, 오 ${r.n.wu[0]}관문">${Object.keys(CAMPS).map(c => `<i class="${c}" style="width:${r.n[c][0] / (BASE.length * 3) * 100}%"></i>`).join('')}</div>`, name = r => esc(r.nick || '이름 없는 장수');
  $('rS').textContent = { load: '랭킹을 불러오는 중이에요.', slow: '랭킹 서버가 늦게 답하고 있어요. 조금만 기다려 주세요.', off: window.FBCONF ? '랭킹 서버에 연결하지 못했어요. 인터넷을 확인하고 새로 고쳐 주세요.' : '여기서는 랭킹을 쓸 수 없어요. Claude에 로그인하고 초대받은 링크로 열어 주세요.' }[RK.st] || (RK.err === 'write' ? window.FBCONF ? '서버가 이 기록을 받지 않았어요. 새로 고친 뒤 다시 해 보세요.' : '순위는 볼 수 있지만 내 기록은 올릴 수 없는 초대예요. 게임 주인에게 편집자로 초대해 달라고 하세요.' : RK.err === 'net' ? '방금 기록을 올리지 못했어요. 다음에 이기면 다시 올려요.' : '');
  netDraw(); $('rM').textContent = RK.got || ''; $('rG').hidden = p === null; if (p !== null) $('rG').textContent = `어제 ${p + 1}등 상금 금 ${PRIZE[p]} 받기`; $('rG').disabled = !!RK.claiming;
  $('rT').textContent = `다음 상금까지 ${Math.floor(left / 36e5)}시간 ${Math.floor(left % 36e5 / 6e4)}분`;
  $('rY').innerHTML = [0, 1, 2].map(i => `<li class="m${i + 1}"><b>${i + 1}등</b><span>${Y[i] ? name(Y[i]) : '비어 있음'}</span><small>금 ${PRIZE[i]}</small></li>`).join('');
  $('rkL').innerHTML = L.map((r, i) => `<li class="${r.id === RK.id ? 'me' : ''} m${i + 1}"><b class="no">${i + 1}</b><div><p><strong>${name(r)}</strong><span>${r.c}관문<small> 별 ${r.s}</small></span></p>${bar(r)}<small>촉 ${r.n.sh[0]}, 위 ${r.n.we[0]}, 오 ${r.n.wu[0]}</small></div></li>`).join('') || (RK.st === 'on' ? '<li class="no1">아직 아무도 없어요. 이름을 정하고 관문을 하나 깨면 올라가요.</li>' : '');
}
function rankOpen() { SFX.tap(); $('rN').value = me0.nick || ''; $('rNs').textContent = me0.nick ? '이름 바꾸기' : '이 이름으로 참가'; RK.got = ''; show('rank'); rankDraw(); if (RK.ready) pushRank(); }
function rankName() { const v = $('rN').value.replace(/\s+/g, ' ').trim().slice(0, 10); if (!v) { $('rM').textContent = '이름을 적어 주세요.'; return; } me0.nick = v; store.set('samTacMe', me0); $('rNs').textContent = '이름 바꾸기'; RK.got = '이름을 정했어요. 이길 때마다 순위가 바로 바뀌어요.'; SFX.tap(); pushRank().then(rankDraw); rankDraw(); $('rN').blur(); }

/* ---------- 친구용 서버 ----------
   js/config.js 가 있는 웹 버전에서만 씀. samTacNet = { uid, name, rev 서버 저장 번호, dirty 아직 안 올린 변화 } */
var netUid = null, netErr = '', netBusy = false, netSeq = 0, netTimer = 0, netPull = null;
const NATK = Object.keys(CAMPS), netMeta = () => store.get('samTacNet', null), netName = () => netMeta()?.name || '', rawSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
function netMark(k) { if (!window.FBCONF || !/^samTac(N_..|Me)?$/.test(k)) return; netSeq++; let m = null; try { m = JSON.parse(localStorage.getItem('samTacNet')); if (m && !m.dirty) localStorage.setItem('samTacNet', JSON.stringify({ ...m, dirty: 1 })); } catch {} if (m && netUid) { clearTimeout(netTimer); netTimer = setTimeout(netSave, 6000); } }
/* 저장 내용을 한 덩어리로 묶고 풀기 */
const pack = () => { const o = { cur: store.get('samTac', null), me: store.get('samTacMe', {}), n: {} }; for (const c of NATK) { const v = store.get('samTacN_' + c, null); if (v && v.s) o.n[c] = { s: v.s }; } return o; };
const goodPack = d => d && typeof d === 'object' && typeof d.n === 'object' && (!d.cur || Array.isArray(d.cur.stars) && typeof d.cur.own === 'object') && Object.values(d.n).every(v => v && Array.isArray(v.s?.stars) && typeof v.s.own === 'object');
function unpack(d) { rawSet('samTac', d.cur && d.cur.camp ? d.cur : null); rawSet('samTacMe', d.me || {}); for (const c of NATK) rawSet('samTacN_' + c, d.n[c] && d.cur?.camp !== c ? d.n[c] : null); rawSet('samTacB', null); }
/* 두 기록이 갈라졌으면 나라마다 더 나아간 쪽을 고름 */
function mergePack(a, b) {
  const all = d => { const o = {}; for (const c in d.n) o[c] = d.n[c].s; if (d.cur?.camp) o[d.cur.camp] = d.cur; return o; }, pt = s => s ? [s.stars.filter(Boolean).length, s.stars.reduce((x, y) => x + (y || 0), 0), Object.values(s.lv || {}).reduce((x, y) => x + y, 0), s.gold || 0] : [-1], more = (x, y) => { for (let i = 0; i < 4; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0); return true; };
  const A = all(a), B2 = all(b), o = { cur: null, n: {}, me: { ...b.me, ...a.me, claim: Math.max(a.me?.claim || 0, b.me?.claim || 0) } }; for (const c of NATK) { const s = more(pt(A[c]), pt(B2[c])) ? A[c] : B2[c]; if (s) o.n[c] = { s }; }
  const cur = a.cur?.camp || b.cur?.camp; if (cur) { o.cur = o.n[cur].s; delete o.n[cur]; } return o;
}
/* 받은 기록은 전투 중이 아닐 때 갈아 끼우고 다시 엶 */
function netApply(d, m) { netPull = () => { unpack(d); rawSet('samTacNet', m); location.reload(); }; if (!B) netPull(); }
async function netStart() {
  const N = window.GAMENET, uid = await N.ready, m = netMeta(); netUid = uid; if (!uid) { if (m) rawSet('samTacNet', null); return; }
  N.clock(uid).then(v => { if (Math.abs(v) > 1500) timeOff = v; rankSync(); }).catch(() => {}); const c = await N.load(uid); await netMatch(uid, m?.uid === uid ? m : null, c, m?.name || c?.name || '');
}
async function netMatch(uid, m, c, name) {
  if (m && c && c.rev === m.rev) { if (m.dirty) await netSave(); return; }
  if (!c) { rawSet('samTacNet', { uid, name, rev: 0, dirty: 1 }); return netSave(); }
  if (m && !m.dirty) return netApply(c.data, { uid, name: c.name, rev: c.rev }); /* 다른 기기에서 더 했음 */
  netApply(mergePack(pack(), c.data), { uid, name: c.name, rev: c.rev, dirty: 1 });
}
async function netSave() {
  clearTimeout(netTimer); const m = netMeta(); if (!m || !netUid || netBusy || netPull || !m.dirty) return; netBusy = true; const q = netSeq; let c = null;
  try { const rev = await window.GAMENET.put(netUid, m.rev, m.name, pack()); rawSet('samTacNet', { ...m, rev, dirty: q === netSeq ? 0 : 1 }); netErr = ''; } catch (e) { if (e?.code === 'conflict') try { c = await window.GAMENET.load(netUid); } catch {} else netErr = 'save'; }
  netBusy = false; if (c) return netMatch(netUid, { ...m, rev: -1 }, c, m.name); if (netMeta()?.dirty) { clearTimeout(netTimer); netTimer = setTimeout(netSave, netErr ? 30000 : 6000); } if (!$('rank').hidden) netDraw();
}
if (window.FBCONF) document.addEventListener('visibilitychange', () => { if (document.hidden) netSave(); });
const NETMSG = { 'email-already-in-use': '이미 있는 이름이에요. 내 이름이면 로그인을 눌러 주세요.', 'invalid-credential': '이름이나 비밀번호가 맞지 않아요.', 'user-not-found': '없는 이름이에요. 처음이면 참가하기를 눌러 주세요.', 'wrong-password': '비밀번호가 맞지 않아요.', 'weak-password': '비밀번호는 6자 이상이어야 해요.', 'too-many-requests': '너무 많이 시도했어요. 잠시 뒤에 다시 해 주세요.', 'network-request-failed': '인터넷 연결을 확인해 주세요.', 'operation-not-allowed': '서버에서 로그인이 아직 켜지지 않았어요. 게임 주인에게 알려 주세요.' };
async function netGo(kind) {
  const N = window.GAMENET, n = N ? N.nameOf($('aN').value) : '', p = $('aP').value, say = t => { RK.got = t; $('rM').textContent = t; }; if (!N) return say('서버에 연결하지 못했어요.'); if (!n || n.length > 10) return say('이름은 1자에서 10자까지예요.'); if (p.length < 6) return say(NETMSG['weak-password']);
  $('aJ').disabled = $('aL').disabled = true; say('서버에 확인하는 중이에요.');
  try { const m = netMeta(), uid = await N[kind](n, p); $('aP').value = ''; netUid = uid; const c = await N.load(uid); await netMatch(uid, m?.uid === uid ? m : null, c, c?.name || n); if (!netPull) location.reload(); }
  catch (e) { say(NETMSG[N.fail(e).code] || '서버에 연결하지 못했어요. 잠시 뒤에 다시 해 주세요.'); } $('aJ').disabled = $('aL').disabled = false;
}
async function netOut() { const b = $('aO'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '정말 로그아웃할까요?'; setTimeout(() => { delete b.dataset.sure; b.textContent = '로그아웃'; }, 4000); return; } await netSave(); if (netMeta()?.dirty) { RK.got = '기록을 서버에 올리지 못해 로그아웃을 멈췄어요. 인터넷을 확인해 주세요.'; return rankDraw(); } await window.GAMENET.logout(); for (const k of ['samTac', 'samTacMe', 'samTacB', 'samTacNet', ...NATK.map(c => 'samTacN_' + c)]) rawSet(k, null); location.reload(); }
function netDraw() {
  const w = !!window.FBCONF, m = netMeta(); $('nmBox').hidden = w; $('acc').hidden = !w || !!netUid; $('accIn').hidden = !w || !netUid; if (netUid) $('aW').textContent = `${netName()} 님으로 참가 중. ${netErr ? '기록을 아직 서버에 못 올렸어요' : m?.dirty ? '기록 저장 중' : '기록 저장됨'}`; $('mvOut').hidden = w; $('mvIn').hidden = !w;
}
/* 기록 옮기기: 다른 주소의 게임으로 글자 코드로 옮김 */
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))), unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
async function moveOut() { const t = 'SAM1.' + b64(JSON.stringify(pack())); $('mvT').hidden = false; $('mvT').value = t; $('mvT').select(); try { await navigator.clipboard.writeText(t); $('mvM').textContent = '복사했어요. 친구용 게임의 랭킹 화면에서 붙여넣으세요.'; } catch { $('mvM').textContent = '아래 글자를 모두 복사해 친구용 게임에 붙여넣으세요.'; } }
function moveIn() { let d = null; try { const t = $('mvI').value.trim(); if (t.startsWith('SAM1.')) d = JSON.parse(unb64(t.slice(5))); } catch {} if (!goodPack(d)) { $('mvM').textContent = '코드가 맞지 않아요. 처음부터 끝까지 복사했는지 봐 주세요.'; return; } const m = netMeta(); netApply(mergePack(d, pack()), m ? { ...m, dirty: 1 } : null); }

/* ---------- 도트 바꾸기 ---------- */
let dk = 'guanyu', pend = null;
let cust = store.get('samTacDot', {});
function dot() { $('dK').innerHTML = Object.keys({ ...HEROES, ...FOES }).map(k => `<option value="${k}">${(HEROES[k] || FOES[k]).n}</option>`).join(''); $('dK').value = dk; dotLoad(); show('dot'); }
function dotLoad() { if (SHEETS[dk]?.tint && !SPR[dk].custom && !cust[dk]) loadSheet(dk, SHEETS[dk]); const o = cust[dk]; pend = o ? { ...o } : null; $('dC').value = o ? o.cols : 4; $('dR').value = o ? o.rows : 1; $('dW').value = o ? o.row + 1 : 1; $('dB').value = o && o.bk >= 0 ? o.bk + 1 : 0; $('dL').checked = !!(o && o.left); $('dM').textContent = o ? '바꾼 도트를 쓰는 중입니다.' : '지금은 기본 도트입니다. PNG 파일을 골라 보세요.'; }
const num = (id, d) => Math.max(1, Math.min(32, parseInt($(id).value) || d));
async function dotTry() { if (!pend) return; pend = { src: pend.src, cols: num('dC', 1), rows: num('dR', 1), row: num('dW', 1) - 1, bk: (parseInt($('dB').value) || 0) - 1, left: $('dL').checked }; await loadSheet(dk, pend); }
$('dK').onchange = async () => { await dotRevert(); dk = $('dK').value; dotLoad(); };
async function dotRevert() { const o = cust[dk] || SHEETS[dk]; if (!o || !await loadSheet(dk, o)) SPR[dk] = baseSprite(dk); }
$('dF').onchange = e => { const f = e.target.files[0]; if (!f) return; if (f.size > 900000) { $('dM').textContent = '900KB보다 작은 파일만 넣을 수 있어요.'; return; } const r = new FileReader(); r.onload = async () => { pend = { src: r.result }; $('dM').textContent = '칸 수를 맞춘 뒤 저장하세요.'; await dotTry(); }; r.readAsDataURL(f); };
for (const i of ['dC', 'dR', 'dW', 'dB', 'dL']) $(i).oninput = dotTry;
$('dS').onclick = () => { if (!pend) { $('dM').textContent = '먼저 PNG 파일을 골라 주세요.'; return; } const old = cust[dk]; cust[dk] = pend; if (store.set('samTacDot', cust)) $('dM').textContent = '저장했습니다. 전투에 바로 나옵니다.'; else { if (old) cust[dk] = old; else delete cust[dk]; $('dM').textContent = '저장 공간이 부족합니다. 더 작은 파일로 해 보세요.'; } };
$('dX').onclick = async () => { delete cust[dk]; store.set('samTacDot', cust); $('dF').value = ''; await dotRevert(); dotLoad(); };
setInterval(() => { if ($('dot').hidden || !SPR[dk]) return; const c = $('dP'), g = c.getContext('2d'), s = SPR[dk], set = performance.now() % 4000 > 2400 ? s.back : s.frames, fr = set[Math.floor(performance.now() / (s.custom ? 170 : 420)) % set.length], k = Math.min(180 / s.w, 180 / s.h); g.imageSmoothingEnabled = !!s.fine; g.clearRect(0, 0, 200, 200); g.save(); g.translate(100, 194); if (s.left) g.scale(-1, 1); g.drawImage(fr, -s.w * k / 2, -s.h * k, s.w * k, s.h * k); g.restore(); }, 100);

/* ---------- 버튼 ---------- */
const syncTop = () => { $('bS').textContent = save.snd ? '소리 켬' : '소리 끔'; $('bV').textContent = save.fast ? '빠르게' : '보통'; };
const ACT = { x: cancel, stay: () => { const u = ui.u; SFX.tap(); ui = { m: 'act', u, back: { x: u.x, y: u.y, dir: u.dir } }; panel(); }, atk: () => { const t = targets(ui.u).sort((a, b) => a.hp - b.hp); SFX.tap(); ui = { ...ui, m: 'conf', act: 'atk', to: t[0] }; panel(); }, sk: startSkill, wait: () => { SFX.tap(); ui = { m: 'dir', u: ui.u, back: ui.back }; panel(); }, stop: () => { SFX.tap(); finish(ui.u); }, ok: commit, end: endTurn, danger: () => { danger = !danger; SFX.tap(); panel(); }, auto: () => { auto = !auto; SFX.tap(); if (auto && ui.m === 'idle') autoTurn(); else panel(); }, next: () => prep(B.si + 1), again: () => begin(B.si, B.auto), tav: () => { SFX.tap(); tavern(); }, more: () => pull(+$('get').dataset.n), ok2: () => { SFX.tap(); $('get').hidden = true; }, prep: () => prep(B.si), home: title };
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset; if (d.a) return ACT[d.a](); if (d.camp) { SFX.turn(); if (!useCamp(d.camp)) { $('cM').textContent = '저장 공간이 부족해 나라를 바꾸지 못했어요. 바꾼 도트를 지우고 다시 해 보세요.'; return; } $('camp').scrollTop = 0; title(); $('ttl').scrollTop = 0; return; } if (d.u !== undefined) return pick(B.units[d.u]); if (d.s !== undefined) { SFX.tap(); $('pM').textContent = ''; return prep(+d.s); } if (d.h) { SFX.tap(); const i = save.team.indexOf(d.h); if (i >= 0) save.team.splice(i, 1); else if (save.team.length < PARTY) save.team.push(d.h); else { $('pM').textContent = `${PARTY}명까지입니다. 먼저 한 명을 빼 주세요.`; return; } $('pM').textContent = ''; persist(); const y = $('prep').scrollTop; prep(sel); $('prep').scrollTop = y; $('pL').querySelector(`[data-h=${d.h}]`).focus({ preventScroll: true }); } });
$('pGo').onclick = () => { SFX.tap(); store.del('samTacB'); begin(sel); }; $('pBk').onclick = title; $('toRank').onclick = rankOpen; $('aJ').onclick = () => netGo('join'); $('aL').onclick = () => netGo('login'); $('aO').onclick = netOut; $('mvOut').onclick = moveOut; $('mvB').onclick = moveIn; $('rBk').onclick = title; $('rNs').onclick = rankName; $('rN').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) rankName(); }; $('rG').onclick = claimPrize; $('toCamp').onclick = () => { SFX.tap(); pickCamp(); }; $('cBk').onclick = title; $('toTav').onclick = $('pTv').onclick = ACT.tav; $('tBk').onclick = title; $('t1').onclick = () => pull(1); $('t10').onclick = () => pull(10); $('wipe').onclick = e => { const b = e.target; if (b.dataset.sure) { store.set('samTac_old', save); store.del('samTac'); store.del('samTacB'); location.reload(); } else { b.dataset.sure = 1; b.textContent = `한 번 더 누르면 ${CAMPS[save.camp].n} 기록이 지워져요`; setTimeout(() => { delete b.dataset.sure; b.textContent = '이 나라 처음부터 다시 하기'; }, 4000); } }; $('dBk').onclick = async () => { await dotRevert(); title(); }; $('toDot').onclick = dot;
$('cont').onclick = () => { if (!resume(store.get('samTacB', null))) { store.del('samTacB'); title(); } };
$('bQ').onclick = () => { title(); }; $('bS').onclick = () => { save.snd = !save.snd; persist(); syncTop(); }; $('bV').onclick = () => { save.fast = !save.fast; persist(); syncTop(); };

/* ---------- 시작 ---------- */
async function boot(d) {
  buildSprites(); { const all = { ...Object.fromEntries(Object.entries(SHEETS).filter(([, o]) => !o.tint)), ...cust }, first = k => save.own[k] !== undefined, rest = Object.keys(all).filter(k => !first(k)); await Promise.all(Object.keys(all).filter(first).map(k => loadSheet(k, all[k]))); /* 적장 그림은 첫 화면을 띄운 뒤 이어서 받음 */ Promise.all(rest.map(k => loadSheet(k, all[k]))); } save.team = save.team.filter(k => save.own[k] !== undefined).slice(0, PARTY); syncTop(); if (!(d && d.b && resume(d.b))) title(); requestAnimationFrame(frame); rankInit();
}
window.claude?.hot?.snapshot(() => ({ b: snap() }));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});

/* 밸런스 확인용: SIM=true일 때 양쪽 모두 인공지능으로 한 판 */
window.gameView = { atk: (i, j) => strike(B.units[i], B.units[j]), sk: (i, to) => { B.units[i].sp = 3; return doSkill(B.units[i], to); }, put: (i, x, y) => { const u = B.units[i]; Object.assign(u, { x, y, px: x, py: y, hp: u.mhp }); look(x, y); }, proj, spot, unit: i => B.units[i], cell: (x, y) => { const p = proj(x + .5, y + .5, ht(x, y)), k = cv.clientWidth / cv.width; return [p[0] * k, p[1] * k]; } };
window.simBattle = async (si, team, lv, el, aw = 0) => { window.SIM = true; save.team = team; team.forEach(k => { save.lv[k] = lv; save.own[k] = aw; }); const st = STAGES[si]; if (el) st.lv = el; setup(si, team.map((k, i) => mkUnit(k, 0, ...st.start[i])).concat(st.foes.map(([k, x, y, a, l]) => mkUnit(k, 1, x, y, a, st.lv, l))), 1); const id = runId; while (!B.over && B.turn < 40) { await startTurn(0); for (const u of alive(0)) { if (u.hp <= 0 || u.stun) continue; await think(u); if (verdict()) break; } if (verdict()) break; endSide(0); spawn(); await startTurn(1); for (const u of alive(1)) { if (u.hp <= 0 || u.stun) continue; await think(u); if (verdict()) break; } if (verdict()) break; endSide(1); B.turn++; if (verdict()) break; } return { v: verdict() || 'draw', turn: B.turn, left: alive(0).length }; };
}
