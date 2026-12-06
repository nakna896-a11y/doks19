'use strict';
/* ===== версія 17: карта міста (P) та навігатор (N) =====
   Файл підключається ПІСЛЯ script.js і бере місто з тих самих формул, що й гра. */
(() => {
const css = `
#gmap{position:fixed;inset:0;z-index:40;background:#0b0f16;display:flex}
#gmap[hidden],#nav[hidden]{display:none}
#gmView{position:relative;flex:1;min-width:0;overflow:hidden;touch-action:none;cursor:grab}
#gmView.drag{cursor:grabbing}
#gmCv{position:absolute;left:0;top:0}
#gmSide{width:270px;overflow:auto;padding:10px;background:#141b27;border-left:1px solid #ffffff22;font-size:13px}
#gmSide h4{margin:10px 0 6px}
#gmFind{display:grid;grid-template-columns:1fr 1fr;gap:5px}
#gmFind button{font-size:12px;text-align:left}
#gmLegend{display:grid;grid-template-columns:30px 1fr;gap:3px 6px;align-items:center;line-height:1.3}
#gmLegend i{font-style:normal;text-align:center}
#gmLegend b{display:block;height:9px;border-radius:3px;margin:0 3px}
#gmTools{position:absolute;left:10px;top:10px;display:flex;gap:6px;flex-wrap:wrap;right:10px}
#gmTools button{font-size:15px;box-shadow:0 3px 8px #0008}
#gmInfo{position:absolute;left:10px;bottom:10px;right:10px;background:#0b1018e6;border:1px solid #ffffff22;border-radius:10px;padding:8px 12px;font-size:13px}
#nav{position:absolute;right:9.5%;top:8px;z-index:4;width:min(22vw,220px);background:#0b1018ee;border:3px solid #111;border-radius:12px;overflow:hidden;box-shadow:0 4px 12px #000a}
#navCv{display:block;width:100%;height:auto}
#navText{padding:5px 8px;font-size:13px;font-weight:bold;line-height:1.3;text-align:center}
#navSub{padding:0 8px 6px;font-size:11px;color:#9ab;text-align:center}
@media(max-width:700px){#gmap{flex-direction:column}#gmSide{width:auto;height:34vh}#nav{width:36vw}#navText{font-size:11px}}`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

const el = (tag, id, parent, html) => { const e = document.createElement(tag); if (id) e.id = id; if (html) e.innerHTML = html; parent.appendChild(e); return e; };
const root = el('div', 'gmap', document.body); root.hidden = true;
const view = el('div', 'gmView', root), cv = el('canvas', 'gmCv', view), tools = el('div', 'gmTools', view), info = el('div', 'gmInfo', view), side = el('div', 'gmSide', root);
const nav = el('div', 'nav', $('windshield')); nav.hidden = true;
const navCv = el('canvas', 'navCv', nav), navText = el('div', 'navText', nav), navSub = el('div', 'navSub', nav);
navCv.width = 440; navCv.height = 440;

/* ---------- об'єкти міста ---------- */
const tunnelAt = (i, j) => hs(i, j, 22) > .93;
const bridgeAt = (i, j) => !tunnelAt(i, j) && isWater(i - 1, j) && isWater(i, j);
const railAt = (i, j) => hs(i, j, 9) > .93;
const tramAt = j => hs(j, 0, 30) > .72;
const worksAt = (i, j) => !tunnelAt(i, j) && hs(i, j, 50) > .9;
const MALL_ICON = ['🛍', '🏛', '🌃', '🌳'];
/* need — з яким напрямком треба під'їжджати, щоб об'єкт був праворуч (0 — північ, 1 — схід, 2 — південь, 3 — захід) */
const POI = {
  gas: { icon: '⛽', name: 'АЗС «Промінь»', color: '#e53935', has: (i, j) => !tunnelAt(i, j) && hs(i, j, 7) > .82, at: (i, j) => [i * B - RW - 5.5, j * B + GS_RY], road: (i, j) => ({ v: true, i, j, t: j * B + GS_RY, need: 2 }) },
  sto: { icon: '🔧', name: 'СТО «Гайка»', color: '#1e88e5', has: (i, j) => hasSTO(i, j), at: (i, j) => [i * B - RW - 5, j * B + 73], road: (i, j) => ({ v: true, i, j, t: j * B + 73, need: 2 }) },
  park: { icon: '🅿️', name: 'Паркувальний майданчик', color: '#1565c0', has: (i, j) => !tunnelAt(i, j) && hs(i, j, 1) > .6, at: (i, j) => [i * B + RW + 4, j * B + 31.5], road: (i, j) => ({ v: true, i, j, t: j * B + 31.5, need: 0 }) },
  ppar: { icon: '🚗', name: 'Паралельна парковка', color: '#5e35b1', has: (i, j) => !tunnelAt(i, j) && hs(i, j, 60) > .8, at: (i, j) => [i * B + RW + 2.2, j * B + 78], road: (i, j) => ({ v: true, i, j, t: j * B + 78, need: 0 }) },
  bus: { icon: '🚏', name: 'Автобусна зупинка', color: '#00838f', has: (i, j) => !tunnelAt(i, j) && hs(i, j, 31) > .8, at: (i, j) => [i * B + RW + 2.2, j * B + 52], road: (i, j) => ({ v: true, i, j, t: j * B + 52, need: 0 }) },
  works: { icon: '🚧', name: 'Дорожні роботи (30 км/год)', color: '#ef6c00', has: worksAt, at: (i, j) => [i * B + 3.5, j * B + 60], road: (i, j) => ({ v: true, i, j, t: j * B + 40, need: 0 }) },
  school: { icon: '🏫', name: 'Шкільна зона (20 км/год)', color: '#f9a825', has: (i, j) => hs(i, j, 8) > .95, at: (i, j) => [i * B + 22, j * B + 22], road: (i, j) => ({ v: true, i, j, t: j * B + 40 }) },
  lot: { icon: '🛒', name: 'Магазин із великою парковкою', color: '#2e7d32', has: (i, j) => shopLot(i, j) && !shopEnter(i, j), at: (i, j) => [i * B + RW + 3.4, j * B + 37], road: (i, j) => ({ v: true, i, j, t: j * B + 37, need: 0 }) },
  shopin: { icon: '🏪', name: 'Магазин (можна зайти)', color: '#00c853', has: (i, j) => shopEnter(i, j), at: (i, j) => [i * B + RW + 3.4, j * B + 37], road: (i, j) => ({ v: true, i, j, t: j * B + 37, need: 0 }), title: (i, j) => 'Зайти: ' + SHOPS[shopId(i, j)][0].replace(/^\S+\s/, '') },
  mall: { icon: '🛍', name: 'Торговий центр', color: '#8e24aa', has: (i, j) => isMall(i, j), at: (i, j) => [i * B + 60, j * B + 90], road: (i, j) => ({ v: false, i, j, t: i * B + 61.6, need: 3 }), title: (i, j) => MALLS[mallType(i, j)].name, ico: (i, j) => MALL_ICON[mallType(i, j)] },
  bridge: { icon: '🌉', name: 'Великий міст-арка', color: '#6d4c41', has: (i, j) => j === RJ && AVV(i), at: (i, j) => [i * B, j * B + 60], road: (i, j) => ({ v: true, i, j, t: j * B + 60 }) },
  tunnel: { icon: '🚇', name: 'Тунель (40 км/год)', color: '#455a64', has: tunnelAt, at: (i, j) => [i * B, j * B + 60], road: (i, j) => ({ v: true, i, j, t: j * B + 28 }) },
  rail: { icon: '🚂', name: 'Залізничний переїзд', color: '#795548', has: railAt, at: (i, j) => [i * B + 14, j * B + 60], road: (i, j) => ({ v: true, i, j, t: j * B + 45 }) }
};
const makePoi = (k, i, j) => { const q = POI[k], p = q.at(i, j); return { k, i, j, x: p[0], y: p[1], name: q.title ? q.title(i, j) : q.name, icon: q.ico ? q.ico(i, j) : q.icon, dest: Object.assign(q.road(i, j), { name: q.title ? q.title(i, j) : q.name, px: p[0], py: p[1] }) }; };
const inCity = y => y > HW.CITY_S && y < HW.CITY_N;
function exitDest(north, x) {
  let i = Math.round(x / B); for (let r = 0; r < 12; r++) { if (AVV(i + r)) { i += r; break; } if (AVV(i - r)) { i -= r; break; } }
  const t = north ? HW.CITY_N - 7 : HW.CITY_S + 7;
  return { v: true, i, j: Math.floor(t / B), t, need: north ? 0 : 2, name: 'Виїзд на трасу (' + (north ? 'північ' : 'південь') + ')', px: i * B, py: t };
}
function nearestPoi(k) {
  const ci = Math.floor(S.x / B), cj = Math.floor(S.y / B); let best = null;
  for (let r = 0; r <= 60; r++) {
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r || !POI[k].has(ci + a, cj + b)) continue; const p = makePoi(k, ci + a, cj + b); if (!inCity(p.y)) continue; const d = Math.hypot(p.x - S.x, p.y - S.y); if (d > 45 && (!best || d < best.d)) { best = p; best.d = d; } }
    if (best && (r - 1) * B > best.d) break;
  }
  return best;
}
/* довільна точка на карті → найближча ділянка дороги */
function snapDest(x, y) {
  if (!inCity(y)) return exitDest(y > 0, x);
  const i = Math.round(x / B), j = Math.round(y / B), v = Math.abs(x - i * B) <= Math.abs(y - j * B);
  const k = Math.floor((v ? y : x) / B), t = Math.max(k * B + 18, Math.min((k + 1) * B - 18, v ? y : x));
  return v ? { v, i, j: k, t, name: 'Точка на карті', px: i * B, py: t } : { v, i: k, j, t, name: 'Точка на карті', px: t, py: j * B };
}

/* ---------- маршрут: пошук A* по перехрестях, без розворотів, правосторонній рух ---------- */
const DX = [0, 1, 0, -1], DY = [1, 0, -1, 0];
function segCost(i, j, d) {                 /* час проїзду кварталу від перехрестя (i,j) у напрямку d, с */
  if (!inCity((j + DY[d]) * B)) return 1e4;     /* маршрут не веде за межу міста */
  const v = d % 2 === 0, si = d === 3 ? i - 1 : i, sj = d === 2 ? j - 1 : j;
  let kmh = isAv(v ? 'v' : 'h', v ? i : j) ? 58 : 45;
  if (dirtSeg(v, si, sj)) kmh = 25;
  if (v && (tunnelAt(si, sj) || worksAt(si, sj))) kmh = Math.min(kmh, 30);
  if (v && railAt(si, sj)) kmh = Math.min(kmh, 32);
  if (hs(si, sj, 8) > .95 && !isAv(v ? 'v' : 'h', v ? i : j)) kmh = Math.min(kmh, 20);      /* на проспектах школьної зони немає */
  return B / (kmh / 3.6);
}
function turnCost(i, j, from, to) {
  const t = (to - from + 4) % 4, r = rule(i, j, from % 2 === 0 ? 'v' : 'h');
  return (t === 1 ? 4 : t === 3 ? 8 : 0) + (r === 'light' || r === 'reg' ? 5 : r === 'stop' ? 4 : r === 'yield' || r === 'equal' ? 2 : r === 'round' ? 2 : 0);
}
function heapPush(h, n) { h.push(n); let k = h.length - 1; while (k) { const p = (k - 1) >> 1; if (h[p].f <= h[k].f) break; const t = h[p]; h[p] = h[k]; h[k] = t; k = p; } }
function heapPop(h) { const top = h[0], last = h.pop(); if (h.length) { h[0] = last; let k = 0; for (;;) { let m = k; for (const c of [2 * k + 1, 2 * k + 2]) if (c < h.length && h[c].f < h[m].f) m = c; if (m === k) break; const t = h[m]; h[m] = h[k]; h[k] = t; k = m; } } return top; }
/* де зараз авто: на якій ділянці й куди дивиться */
function carRoad() {
  const i = Math.round(S.x / B), j = Math.round(S.y / B), hx = Math.sin(S.h), hy = Math.cos(S.h);
  const ex = Math.abs(S.x - i * B), ey = Math.abs(S.y - j * B), onV = ex < rwV(i) + 1, onH = ey < rwH(j) + 1;
  let v = onV !== onH ? onV : ex - (onV ? 0 : rwV(i)) <= ey - (onH ? 0 : rwH(j));
  if (onV && onH) v = Math.abs(hy) >= Math.abs(hx);
  const d = v ? (hy >= 0 ? 0 : 2) : (hx >= 0 ? 1 : 3), along = v ? S.y : S.x;
  const next = d === 0 || d === 1 ? Math.floor(along / B + .02) + 1 : Math.ceil(along / B - .02) - 1;
  return { v, d, along, line: v ? i : j, ni: v ? i : next, nj: v ? next : j, inX: onV && onH };
}
function findRoute(dest) {
  const c = carRoad(), sx = c.v ? c.line * B : S.x, sy = c.v ? S.y : c.line * B, sign = d => d < 2 ? 1 : -1;
  const endPt = dest.v ? [dest.i * B, dest.t] : [dest.t, dest.j * B];
  /* пункт уже попереду на цій самій ділянці */
  if (c.v === dest.v && c.line === (dest.v ? dest.i : dest.j) && (dest.need === undefined || dest.need === c.d)) {
    const gap = (dest.t - c.along) * sign(c.d);
    if (gap > -6 && gap < B) return { pts: [[sx, sy], endPt], dirs: [c.d] };
  }
  /* фінальні варіанти: з якого перехрестя та в якому напрямку заїжджати на ділянку з пунктом */
  const goals = [];
  for (const d of dest.v ? [0, 2] : [1, 3]) { if (dest.need !== undefined && dest.need !== d) continue; const a = dest.v ? [dest.i, d === 0 ? dest.j : dest.j + 1] : [d === 1 ? dest.i : dest.i + 1, dest.j]; goals.push({ i: a[0], j: a[1], d, extra: Math.abs(dest.t - (dest.v ? a[1] : a[0]) * B) / 12 }); }
  const heur = (i, j) => Math.hypot(i * B - endPt[0], j * B - endPt[1]) / (60 / 3.6);
  const open = [], seen = new Map(), key = n => n.i + ',' + n.j + ',' + n.d;
  const start = { i: c.ni, j: c.nj, d: c.d, g: 0, f: heur(c.ni, c.nj), prev: null }; heapPush(open, start); seen.set(key(start), 0);
  let best = null, bestG = Infinity;
  for (let n = 0; open.length && n < 60000; n++) {
    const a = heapPop(open); if (a.f >= bestG) break; if (a.g > seen.get(key(a))) continue;
    for (const q of goals) if (q.i === a.i && q.j === a.j && (q.d - a.d + 4) % 4 !== 2) { const g_ = a.g + turnCost(a.i, a.j, a.d, q.d) + q.extra; if (g_ < bestG) { bestG = g_; best = { node: a, d: q.d }; } }
    for (let d = 0; d < 4; d++) {
      if ((d - a.d + 4) % 4 === 2) continue;                      /* без розворотів */
      const b = { i: a.i + DX[d], j: a.j + DY[d], d, prev: a }; b.g = a.g + turnCost(a.i, a.j, a.d, d) + segCost(a.i, a.j, d); b.f = b.g + heur(b.i, b.j);
      const k = key(b); if (!seen.has(k) || b.g < seen.get(k)) { seen.set(k, b.g); heapPush(open, b); }
    }
  }
  if (!best) return null;
  const nodes = []; for (let a = best.node; a; a = a.prev) nodes.push(a); nodes.reverse();
  return { pts: [[sx, sy], ...nodes.map(a => [a.i * B, a.j * B]), endPt], dirs: [...nodes.map(a => a.d), best.d] };
}
/* повороти та залишок шляху */
function describe(r) {
  let dist = 0; const turns = [];
  for (let k = 0; k < r.dirs.length; k++) {
    dist += Math.hypot(r.pts[k + 1][0] - r.pts[k][0], r.pts[k + 1][1] - r.pts[k][1]);
    if (k + 1 < r.dirs.length) { const t = (r.dirs[k + 1] - r.dirs[k] + 4) % 4; if (t) turns.push({ at: dist, side: t === 1 ? 'r' : 'l', x: r.pts[k + 1][0], y: r.pts[k + 1][1] }); }
  }
  r.total = dist; r.turns = turns; return r;
}
const N = { dest: null, route: null, on: false, calc: 0, trip: null };
function recalc() { if (!N.dest) { N.route = null; return; } const r = findRoute(N.dest); N.route = r && describe(r); }
function setDest(d) { N.dest = d; recalc(); }
/* прибуття: ти на дорозі біля пункту (з потрібного боку) або вже заїхав на сам об'єкт */
function arrived(d) {
  const rx = d.v ? d.i * B : d.t, ry = d.v ? d.t : d.j * B, c = carRoad();
  return Math.hypot(S.x - d.px, S.y - d.py) < 9 || Math.hypot(S.x - rx, S.y - ry) < 15 && (d.need === undefined || c.v === d.v && c.d === d.need);
}
const meters = m => m >= 1000 ? (m / 1000).toFixed(1) + ' км' : Math.max(10, Math.round(m / 10) * 10) + ' м';
function tripText() {
  const t = N.trip, q = HW.toward(t); if (!q) return false;
  const right = (Math.cos(S.h) >= 0) === q.north;
  navText.textContent = right ? '⬆️ До міста «' + HW.cityName(t) + '»: ' + meters(q.m) : '🔄 Розвернись: місто «' + HW.cityName(t) + '» ' + (q.north ? 'на півночі' : 'на півдні');
  navSub.textContent = 'Траса · ліміт ' + HW.limitAt(S.y) + ' км/год'; return true;
}
function speak() {
  if (HWON) { if (N.trip !== null && tripText()) return; navText.textContent = '🛣 Траса'; navSub.textContent = 'Обери місто на карті (P)'; return; }
  if (!N.dest) { navText.textContent = '🧭 Пункт не вибрано'; navSub.textContent = 'Натисни P і обери, куди їхати'; return; }
  const r = N.route; if (!r) { navText.textContent = 'Маршрут не знайдено'; navSub.textContent = N.dest.name; return; }
  const t = r.turns[0], av = (() => { const c = carRoad(); return isAv(c.v ? 'v' : 'h', c.line); })();
  if (t) {
    const dt_ = Math.max(0, t.at), name = t.side === 'r' ? 'праворуч' : 'ліворуч', arrow = t.side === 'r' ? '➡️' : '⬅️';
    navText.textContent = dt_ < 22 ? arrow + ' Повертай ' + name : arrow + ' Через ' + meters(dt_) + ' ' + name;
    if (av && dt_ < 150) navText.textContent += ' · займи ' + (t.side === 'r' ? 'праву' : 'ліву') + ' смугу';
    else if (dt_ < 70) navText.textContent += ' · увімкни ' + (t.side === 'r' ? 'E' : 'Q');
    const t2 = r.turns[1]; navSub.textContent = (t2 && t2.at - t.at < 150 ? 'Потім одразу ' + (t2.side === 'r' ? 'праворуч' : 'ліворуч') + ' · ' : '') + N.dest.name + ' · ' + meters(r.total);
  } else {
    navText.textContent = '⬆️ Прямо ' + meters(r.total) + (['gas', 'sto', 'park', 'ppar', 'bus', 'mall'].includes(N.dest.k) ? ' · пункт праворуч' : '');
    navSub.textContent = N.dest.name;
  }
}
function tripStep() {
  if (N.trip === null) return;
  if (HWON) { if (N.dest && N.dest.trip) { N.dest = null; N.route = null; } return; }
  const k = HW.cityK(S.x);
  if (k === N.trip) { toast('🏁 Ви прибули до міста «' + HW.cityName(k) + '»', 'ok'); N.trip = null; if (N.dest && N.dest.trip) { N.dest = null; N.route = null; } return; }
  if (!N.dest || !N.dest.trip) { const d = exitDest(N.trip > k, S.x); d.trip = true; d.name = 'Виїзд на трасу до «' + HW.cityName(N.trip > k ? k + 1 : k - 1) + '»'; setDest(d); }
}
function navStep(now) {
  tripStep();
  if (HWON) return;
  if (!N.dest) return;
  if (arrived(N.dest)) {
    if (N.dest.trip) return; toast('🏁 Ви прибули: ' + N.dest.name, 'ok'); N.dest = null; N.route = null; return; }
  if (now - N.calc < 350) return; N.calc = now;
  const c = carRoad();
  if (N.route && nearRB(S.x, S.y, RBO + 3)) { const t0 = N.route.turns[0]; if (t0 && Math.hypot(S.x - t0.x, S.y - t0.y) < RBO + 6) t0.at = Math.hypot(S.x - t0.x, S.y - t0.y); return; }     /* на кільці маршрут не перераховуємо */
  /* посеред перехрестя авто стоїть навскоси — маршрут не перераховуємо, лише відстань до повороту */
  if (c.inX && N.route && N.route.turns[0] && Math.hypot(S.x - N.route.turns[0].x, S.y - N.route.turns[0].y) < 22) { N.route.turns[0].at = Math.hypot(S.x - N.route.turns[0].x, S.y - N.route.turns[0].y); return; }
  recalc();
}

/* ---------- малювання карти ---------- */
const DCOL = { center: '#3a4152', private: '#38503a', normal: '#40454a', industry: '#4c4438', water: '#35504a' };
function drawMap(c, V) {
  const { w, h, s } = V, co = Math.cos(V.rot), sn = Math.sin(V.rot);
  const P = (x, y) => { const dx = (x - V.x) * s, dy = (y - V.y) * s; return [V.ax + dx * co - dy * sn, V.ay - (dx * sn + dy * co)]; };
  const poly = (pts, fill) => { c.beginPath(); pts.forEach((p, n) => { const q = P(p[0], p[1]); n ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); c.fillStyle = fill; c.fill(); };
  const box_ = (x0, y0, x1, y1, fill) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], fill);
  const line = (pts, color, width, dash) => { c.beginPath(); pts.forEach((p, n) => { const q = P(p[0], p[1]); n ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.strokeStyle = color; c.lineWidth = width; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); };
  const icon = (t, x, y, size) => { const q = P(x, y); if (q[0] < -20 || q[1] < -20 || q[0] > w + 20 || q[1] > h + 20) return; c.font = size + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(t, q[0], q[1]); };
  const badge = (t, x, y, size, color) => { const q = P(x, y); if (q[0] < -20 || q[1] < -20 || q[0] > w + 20 || q[1] > h + 20) return; c.beginPath(); c.arc(q[0], q[1], size * .78, 0, 7); c.fillStyle = color; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#fff'; c.stroke(); icon(t, x, y, size); };
  const label = (t, x, y, size, color) => { const q = P(x, y); c.font = 'bold ' + size + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = '#000b'; c.strokeText(t, q[0], q[1]); c.fillStyle = color; c.fillText(t, q[0], q[1]); };
  c.fillStyle = '#39423c'; c.fillRect(0, 0, w, h);
  /* за межею міста: поля й траса */
  function drawOutside() {
    const far = Math.hypot(w, h) / s + B, xa = V.x - far, xb = V.x + far;
    for (const sd of ['n', 's']) {
      const edge = sd === 'n' ? HW.CITY_N : HW.CITY_S, end = sd === 'n' ? Math.min(Math.max(edge, V.y + far), edge + HW.LEN) : Math.max(Math.min(edge, V.y - far), edge - HW.LEN);
      if (end === edge) continue;
      const lo = Math.min(edge, end), hi = Math.max(edge, end);
      box_(xa, lo, xb, hi, '#7d8f4e');
      for (let i = Math.floor(xa / B); i <= Math.ceil(xb / B); i++) {
        const mine = HWON && HW.side === sd && HW.exitI === i; if (!AVV(i) && !mine) continue;
        line([[i * B, edge], [i * B, end]], '#5a2d12', Math.max(6, 22 * s)); line([[i * B, edge], [i * B, end]], mine ? '#ff9d2e' : '#e0782f', Math.max(4, 16 * s));
        line([[i * B, edge], [i * B, end]], '#fff', 1, [8, 8]);
      }
      /* села й АЗС уздовж траси */
      const ref = HWON && HW.side === sd ? HW.exitI : Math.round(V.x / B / 4) * 4;
      let ri = ref; for (let r = 0; r < 12; r++) { if (AVV(ref + r) || HWON && ref + r === HW.exitI) { ri = ref + r; break; } if (AVV(ref - r)) { ri = ref - r; break; } }
      const a = HW.hwY(lo, sd), b = HW.hwY(hi, sd), shift = lo - a;
      for (let k = Math.floor(a / HW.VS); k <= Math.floor(b / HW.VS); k++) { const v = HW.vilAt((k + .5) * HW.VS); if (v && v.cy > a && v.cy < b) { badge('🏘', ri * B, v.cy + shift, 15, '#8d6e63'); badge('🔧', ri * B - 14, v.cy + shift, 11, '#1e88e5'); badge('🛒', ri * B + 14, v.cy + shift, 11, '#2e7d32'); if (s > .25) label('с. ' + v.name, ri * B, v.cy + shift - 22 / s, 12, '#fff'); } }
      for (let k = Math.floor(a / HW.GS) - 1; k <= Math.floor(b / HW.GS); k++) { const g_ = HW.gasOf(k); if (g_ && g_.y > a && g_.y < b) badge('⛽', ri * B + 14, g_.y + shift, 15, '#e53935'); }
      const out = sd === 'n' ? 1 : -1;
      if (Math.abs(end - edge) >= HW.LEN - 1) { line([[xa, end], [xb, end]], '#42a5f5', 3, [10, 6]); const lx2 = V.rot ? V.x : V.x - w * .18 / s; label('🏙 ' + HW.cityName(HW.kNow() + out) + ' →', lx2, end + out * 22 / s, 15, '#9fd0ff'); }
      line([[xa, edge], [xb, edge]], '#ffd23a', 3, [10, 6]);
      const lx = V.rot ? V.x : V.x - w * .18 / s;
      label('🛣 ТРАСА до «' + HW.cityName(HW.kNow() + out) + '»', lx, edge + out * 20 / s, 16, '#ffd23a'); label('🏙 ' + HW.cityName(HW.kNow()).toUpperCase(), lx, edge - out * 20 / s, 16, '#9fd0ff');
    }
  }
  const R = Math.hypot(Math.max(V.ax, w - V.ax), Math.max(V.ay, h - V.ay)) / s + B;
  const i0 = Math.floor((V.x - R) / B), i1 = Math.ceil((V.x + R) / B), j0 = Math.floor((V.y - R) / B), j1 = Math.ceil((V.y + R) / B);
  const cells = fn => { for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) fn(i, j); };
  /* квартали, вода, ліс, ТРЦ */
  cells((i, j) => {
    const X = i * B, Y = j * B;
    if (j === RJ) { box_(X - 1, Y + 8, X + B + 1, Y + B - 8, '#2f78b7'); return; }
    box_(X, Y, X + B + .6, Y + B + .6, DCOL[dist_(i, j)]);
    if (isMall(i, j)) box_(X + 12, Y + 12, X + B - 12, Y + B - 12, '#6a3d86');
    else if (tunB(i, j) || railB(i, j)) box_(X + 16, Y + 16, X + B - 16, Y + B - 16, '#27472c');
    else if (isWater(i, j)) box_(X + 15, Y + 15, X + B - 15, Y + B - 15, '#3585c4');
    else if (s > .45) { const d = dist_(i, j), col = d === 'center' ? '#59627a' : d === 'private' ? '#5d7358' : d === 'industry' ? '#6d604e' : d === 'water' ? '#4b6d64' : '#5c646c'; for (const a of [0, 1]) for (const b of [0, 1]) box_(X + 24 + a * 42, Y + 24 + b * 42, X + 54 + a * 42, Y + 54 + b * 42, col); }
  });
  /* дороги: спершу звичайні, потім проспекти */
  for (const av of [false, true]) {
    for (let i = i0; i <= i1; i++) if (AVV(i) === av) line([[i * B, j0 * B], [i * B, (j1 + 1) * B]], av ? '#f2c14e' : '#c9ced6', Math.max(av ? 3 : 1.6, 2 * rwV(i) * s));
    for (let j = j0; j <= j1; j++) if (AVH(j) === av) line([[i0 * B, j * B], [(i1 + 1) * B, j * B]], av ? '#f2c14e' : '#c9ced6', Math.max(av ? 3 : 1.6, 2 * rwH(j) * s));
  }
  if (s > .8) { for (let i = i0; i <= i1; i++) line([[i * B, j0 * B], [i * B, (j1 + 1) * B]], '#6b6f78', 1, AVV(i) ? [] : [5, 5]); for (let j = j0; j <= j1; j++) line([[i0 * B, j * B], [(i1 + 1) * B, j * B]], '#6b6f78', 1, AVH(j) ? [] : [5, 5]); }
  /* трамвай, ґрунтовки, мости, тунелі, залізниця */
  for (let j = j0; j <= j1; j++) if (tramAt(j)) { line([[i0 * B, j * B], [(i1 + 1) * B, j * B]], '#c62828', Math.max(1.5, 1.6 * s)); if (s > .7) for (let i = i0; i <= i1; i++) badge('🚋', i * B + B / 2, j * B + RW + 5, 11, '#c62828'); }
  cells((i, j) => {
    const X = i * B, Y = j * B;
    for (const v of [true, false]) if (dirtSeg(v, i, j)) line(v ? [[X, Y + SL + 6], [X, Y + B - SL - 6]] : [[X + SL + 6, Y], [X + B - SL - 6, Y]], '#9c6b3f', Math.max(2, 2 * RW * s));
    if (bridgeAt(i, j)) for (const e of [-1, 1]) line([[X + e * (rwV(i) + 1.5), Y + 8], [X + e * (rwV(i) + 1.5), Y + B - 8]], AVV(i) ? '#ff8a50' : '#a1887f', Math.max(1.5, (AVV(i) ? 3.5 : 2) * s));
    if (tunnelAt(i, j)) { box_(X - RW - 16, Y + TUN0, X + RW + 16, Y + TUN1, '#243b27'); line([[X, Y + TUN0], [X, Y + TUN1]], '#dfe6ee', Math.max(2, 8 * s), [6, 5]); }
    if (railAt(i, j)) { const a = (i - 1) * B + rwV(i - 1), b = (i + 1) * B - rwV(i + 1); line([[a, Y + 60], [b, Y + 60]], '#1c1c1c', Math.max(3, 4 * s)); line([[a, Y + 60], [b, Y + 60]], '#eee', Math.max(1.4, 1.8 * s), [7, 7]); }
    if (hs(i, j, 8) > .95) { c.save(); box_(X, Y, X + B, Y + B, 'rgba(255,193,7,.13)'); line([[X, Y], [X + B, Y], [X + B, Y + B], [X, Y + B], [X, Y]], '#ffc107', 1.5, [6, 4]); c.restore(); }
  });
  /* великі кільця */
  cells((i, j) => { if (!isRB(i, j)) return; const q = P(i * B, j * B); c.beginPath(); c.arc(q[0], q[1], Math.max(4, (RBI + RBO) / 2 * s), 0, 7); c.lineWidth = Math.max(2, (RBO - RBI) * s); c.strokeStyle = '#c9ced6'; c.stroke(); c.beginPath(); c.arc(q[0], q[1], Math.max(2, RBI * s), 0, 7); c.fillStyle = '#4f8a45'; c.fill(); if (s > .8) { c.beginPath(); c.arc(q[0], q[1], RBD * s, 0, 7); c.lineWidth = 1; c.strokeStyle = '#6b6f78'; c.setLineDash([5, 5]); c.stroke(); c.setLineDash([]); } });
  /* перехрестя: світлофори, знаки, камери */
  if (s > .55) cells((i, j) => {
    const X = i * B, Y = j * B, rv = rule(i, j, 'v'), rh = rule(i, j, 'h'), z = Math.min(16, 7 + 4 * s);
    if (rv === 'light') badge('🚦', X, Y, z, '#263238');
    else if (rv === 'reg') badge('👮', X, Y, z, '#1a237e');
    else if (rv === 'round') { if (s > .9) icon('↺', X, Y, z + 8); }
    else if (rv === 'equal') badge('✚', X, Y, z - 2, '#6d6d6d');
    else if (s > .9) for (const [ax, r, ox, oy] of [['v', rv, 12, -17], ['h', rh, -17, -12]]) {
      const q = P(X + ox, Y + oy), a = z * .62; c.save(); c.translate(q[0], q[1]);
      if (r === 'prio') { c.rotate(PI / 4); c.fillStyle = '#fff'; c.fillRect(-a * .75, -a * .75, a * 1.5, a * 1.5); c.fillStyle = '#ffca28'; c.fillRect(-a * .5, -a * .5, a, a); }
      else if (r === 'stop') { c.fillStyle = '#d32f2f'; c.beginPath(); for (let k = 0; k < 8; k++) { const t = PI / 8 + k * PI / 4; c.lineTo(Math.cos(t) * a, Math.sin(t) * a); } c.fill(); c.fillStyle = '#fff'; c.fillRect(-a * .6, -1.2, a * 1.2, 2.4); }
      else { c.beginPath(); c.moveTo(-a, -a * .7); c.lineTo(a, -a * .7); c.lineTo(0, a); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = '#d32f2f'; c.stroke(); }
      c.restore();
    }
    if (s > .9) for (let q = 0; q < 4; q++) if (hs(i, j, 11 + q) > .85) { const hd = q * PI / 2, dx = Math.sin(hd), dy = Math.cos(hd), aw = armW(i, j, Math.abs(dx) > .5 ? 'h' : 'v') + 3; badge('📷', X - dx * (SL + 55) + Math.cos(hd) * aw, Y - dy * (SL + 55) - Math.sin(hd) * aw, 10, '#37474f'); }
  });
  drawOutside();
  /* маршрут */
  const r = N.route;
  if (r) { c.lineJoin = c.lineCap = 'round'; line(r.pts, '#06235c', Math.max(7, 6 * s)); line(r.pts, '#29b6ff', Math.max(4, 3.6 * s)); }
  /* об'єкти */
  const size = V.rot !== 0 || w === 440 ? 20 : Math.max(10, Math.min(18, 9 + 5 * s));
  const show = s > .55 ? Object.keys(POI) : s > .33 ? ['gas', 'sto', 'shopin', 'mall', 'bridge', 'tunnel'] : ['mall', 'bridge'];
  cells((i, j) => { for (const k of show) if (inCity(POI[k].at(i, j)[1]) && POI[k].has(i, j)) { if (k === 'school' && s <= .55) continue; const p = makePoi(k, i, j); badge(p.icon, p.x, p.y, size, POI[k].color); V.hits && V.hits.push({ q: P(p.x, p.y), p }); if (k === 'mall' && s > .75 && !V.rot) label(p.name, p.x, p.y - 26, 11, '#fff'); } });
  /* назви районів */
  if (!V.rot && s < .9) for (let a = Math.floor(i0 / 3); a <= Math.floor(i1 / 3); a++) for (let b = Math.floor(j0 / 3); b <= Math.floor(j1 / 3); b++) { const j = b * 3 + 1; if (j >= RJ - 1 && j <= RJ + 1) continue; if (s < .33 && ((a & 1) || (b & 1))) continue; if (inCity((j + .5) * B)) label(DN[dist_(a * 3 + 1, j)], (a * 3 + 1.5) * B, (j + .5) * B, s < .3 ? 10 : 13, '#dfe6ee'); }
  if (!V.rot) for (let i = i0; i <= i1; i++) if (((i % 8) + 8) % 8 === 4) label('р і ч к а', (i + .5) * B, (RJ + .5) * B, 13, '#cfeaff');
  /* пункт призначення та гравець */
  if (N.dest) { const q = P(N.dest.px, N.dest.py); c.font = '24px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillStyle = '#fff'; c.fillText('🏁', q[0] + 6, q[1] + 2); c.beginPath(); c.arc(q[0], q[1], 4, 0, 7); c.fillStyle = '#29b6ff'; c.fill(); }
  { const me = HW.mapPos(), q = P(me.x, me.y), a = S.h + V.rot, z = V.rot ? 15 : 12; c.save(); c.translate(q[0], q[1]); c.rotate(a); c.beginPath(); c.moveTo(0, -z); c.lineTo(z * .75, z * .8); c.lineTo(0, z * .35); c.lineTo(-z * .75, z * .8); c.closePath(); c.fillStyle = '#ff3d3d'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#fff'; c.stroke(); c.restore(); }
}

/* ---------- велика карта ---------- */
const M = { x: 0, y: 0, s: .9, hits: [], wasPaused: false, dirty: true };
function drawBig() {
  const w = view.clientWidth, h = view.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  M.hits = []; drawMap(c, { x: M.x, y: M.y, s: M.s, rot: 0, w, h, ax: w / 2, ay: h / 2, hits: M.hits });
  const r = N.route;
  info.innerHTML = HWON ? '🛣 <b>Ти на трасі</b> · до міста «' + HW.cityName(HW.side === 'n' ? HW.kNow() : HW.kNow()) + '» ' + meters(Math.abs(S.y - HW.junction)) + (N.trip !== null && HW.toward(N.trip) ? ' · 🏁 до «' + HW.cityName(N.trip) + '» ' + meters(HW.toward(N.trip).m) : '') + '. Обери місто в панелі справа.' : N.dest ? '🏁 <b>' + N.dest.name + '</b>' + (r ? ' · ' + meters(r.total) + ' · поворотів: ' + r.turns.length : ' · маршрут не знайдено') + ' &nbsp; (N — навігатор)' : 'Клацни по дорозі чи значку, щоб прокласти маршрут. Тягни мишею — рух карти, коліщатко — масштаб.';
}
const redraw = () => { M.dirty = true; };
const zoom = (f, px, py) => {
  const w = view.clientWidth, h = view.clientHeight, ox = (px === undefined ? w / 2 : px) - w / 2, oy = (py === undefined ? h / 2 : py) - h / 2;
  const s = Math.max(.18, Math.min(4, M.s * f)); M.x += ox / M.s - ox / s; M.y -= oy / M.s - oy / s; M.s = s; redraw();
};
const center = () => { const p = HW.mapPos(); M.x = p.x; M.y = p.y; redraw(); };
const canOpen = () => S.run && $('quiz').hidden && $('end').hidden;
function openMap() { if (!canOpen()) return; if (!$('sit').hidden) closeSit(); M.wasPaused = S.paused; S.paused = true; for (const k in keys) keys[k] = false; S.horn = false; root.hidden = false; refreshTrips(); center(); if (!HWON) recalc(); drawBig(); }
function closeMap() { root.hidden = true; S.paused = false; }
const toggleMap = () => root.hidden ? openMap() : closeMap();
function toggleNav(force) {
  if (!S.run) return; N.on = force === undefined ? !N.on : force; nav.hidden = !N.on; $('navBtn').classList.toggle('on', N.on); N.calc = 0;
  if (N.on) { recalc(); speak(); if (!N.dest) toast('🧭 Навігатор увімкнено. Куди їхати — обери на карті (P)'); }
  redraw();
}
function go(d) { if (HWON) { toast('🧭 На трасі маршрут не будується: спершу повернись у місто'); return; } setDest(d); toggleNav(true); redraw(); }

const btn = (text, parent, fn) => { const b = el('button', '', parent); b.textContent = text; b.onclick = () => { fn(); b.blur(); }; return b; };
btn('✖ Закрити (P)', tools, closeMap); btn('＋ Ближче', tools, () => zoom(1.4)); btn('－ Далі', tools, () => zoom(1 / 1.4)); btn('📍 Де я', tools, center);
btn('🧭 Навігатор (N)', tools, () => toggleNav()); btn('🗑 Скасувати маршрут', tools, () => { N.dest = null; N.route = null; N.trip = null; redraw(); });
el('h4', '', side, 'Знайти найближче й прокласти маршрут');
const find = el('div', 'gmFind', side);
for (const k of ['gas', 'sto', 'shopin', 'park', 'lot', 'ppar', 'mall', 'bridge', 'tunnel', 'rail', 'school', 'bus', 'works']) btn(POI[k].icon + ' ' + ({ gas: 'АЗС', sto: 'СТО', shopin: 'Зайти в магазин', park: 'Парковка', lot: 'Магазин', ppar: 'Паралельна', mall: 'ТРЦ', bridge: 'Міст-арка', tunnel: 'Тунель', rail: 'Переїзд', school: 'Школа', bus: 'Зупинка', works: 'Роботи' })[k], find, () => {
  const p = nearestPoi(k); if (!p) { info.textContent = 'Поруч такого не знайдено'; return; }
  p.dest.k = k; go(p.dest); M.x = (S.x + p.x) / 2; M.y = (S.y + p.y) / 2; M.s = Math.max(.18, Math.min(1.4, Math.min(view.clientWidth, view.clientHeight) * .7 / (Math.max(Math.abs(p.x - S.x), Math.abs(p.y - S.y)) + 60))); redraw();
});
const exits = el('div', 'gmFind', side); exits.style.marginTop = '5px';
for (const north of [true, false]) btn('🛣 Траса ' + (north ? '(північ)' : '(південь)'), exits, () => { if (HWON) { toast('Ти вже на трасі'); return; } const d = exitDest(north, S.x); go(d); M.x = (S.x + d.px) / 2; M.y = (S.y + d.py) / 2; M.s = Math.max(.18, Math.min(1.4, Math.min(view.clientWidth, view.clientHeight) * .7 / (Math.hypot(d.px - S.x, d.py - S.y) + 60))); redraw(); });
el('h4', '', side, 'Поїхати в інше місто');
const trips = el('div', 'gmFind', side), tripBtn = [];
for (const d of [1, -1]) tripBtn.push(btn('', trips, () => {
  const t = HW.kNow() + d; N.trip = t; toggleNav(true); tripStep(); recalc(); speak(); redraw();
  toast('🧭 Їдь до міста «' + HW.cityName(t) + '» (' + (d > 0 ? 'північ' : 'південь') + ', ' + meters(HW.LEN) + ' трасою)', 'ok');
}));
const refreshTrips = () => { tripBtn[0].textContent = '🌆 «' + HW.cityName(HW.kNow() + 1) + '» (північ)'; tripBtn[1].textContent = '🌆 «' + HW.cityName(HW.kNow() - 1) + '» (південь)'; };
el('h4', '', side, 'Позначення');
const lg = el('div', 'gmLegend', side);
const bar = col => '<b style="background:' + col + '"></b>';
for (const [a, t] of [[bar('#f2c14e'), 'Проспект, 4 смуги'], [bar('#c9ced6'), 'Звичайна вулиця'], [bar('#e0782f'), 'Траса за містом'], [bar('#ffd23a'), 'Межа міста'], [bar('#7d8f4e'), 'Поля за містом'], ['🏘', 'Село на трасі'], [bar('#9c6b3f'), 'Ґрунтовка'], [bar('#c62828'), 'Трамвайна лінія, 🚋 зупинка'], [bar('#ff8a50'), 'Міст через воду'], [bar('#2f78b7'), 'Річка та озера'], [bar('#6a3d86'), 'Торговий центр'], [bar('#29b6ff'), 'Твій маршрут'],
  ['🛍', 'ТРЦ: 🛍 Лазур, 🏛 Сонячний, 🌃 Квант, 🌳 Каштан'], ['⛽', 'АЗС'], ['🔧', 'СТО (ремонт)'], ['🅿️', 'Паркувальний майданчик'], ['🛒', 'Магазин із великою парковкою (8 місць)'], ['🚗', 'Паралельна парковка'], ['🚏', 'Автобусна зупинка'], ['🚧', 'Дорожні роботи'], ['🏫', 'Шкільна зона (жовтий пунктир)'], ['🚂', 'Залізничний переїзд'], ['🚇', 'Тунель'], ['🌉', 'Великий міст-арка'], ['📷', 'Камера швидкості'], ['🚦', 'Світлофор'], ['👮', 'Регулювальник'], ['↺', 'Велике кільце, 2 смуги'], ['✚', 'Рівнозначні дороги'], ['🔶', 'Знаки: головна, «Стоп», «Дати дорогу» (зблизька)']]) { el('i', '', lg, a); el('span', '', lg, t); }

/* мишею та пальцями: перетягування, масштаб, вибір пункту */
const ptr = new Map(); let moved = 0, pinch = 0;
view.addEventListener('pointerdown', e => { if (e.target !== cv) return; view.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) moved = 0; else { moved = 99; const [a, b] = [...ptr.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } view.classList.add('drag'); });
view.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch > 10) zoom(d / pinch); pinch = d; return; }
  moved += Math.abs(dx) + Math.abs(dy); M.x -= dx / M.s; M.y += dy / M.s; redraw();
});
const up = e => {
  if (!ptr.delete(e.pointerId)) return; view.classList.remove('drag');
  if (e.type !== 'pointerup' || ptr.size || moved > 6) return;
  const box0 = cv.getBoundingClientRect(), px = e.clientX - box0.left, py = e.clientY - box0.top;
  let hit_ = null, hd = 15; for (const q of M.hits) { const d = Math.hypot(q.q[0] - px, q.q[1] - py); if (d < hd) { hd = d; hit_ = q.p; } }
  if (hit_) { hit_.dest.k = hit_.k; go(hit_.dest); } else go(snapDest(M.x + (px - view.clientWidth / 2) / M.s, M.y - (py - view.clientHeight / 2) / M.s));
};
view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
view.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX - r.left, e.clientY - r.top); }, { passive: false });

/* клавіші: P — карта, N — навігатор; поки карта відкрита, інші клавіші не керують авто */
addEventListener('keydown', e => {
  if (!root.hidden) {
    e.stopImmediatePropagation(); e.preventDefault(); const c = e.code;
    if ((c === 'KeyP' || c === 'Escape') && !e.repeat) closeMap();
    else if (c === 'KeyN' && !e.repeat) toggleNav();
    else if (c === 'Equal' || c === 'NumpadAdd') zoom(1.3); else if (c === 'Minus' || c === 'NumpadSubtract') zoom(1 / 1.3);
    else if (c.startsWith('Arrow')) { M.x += (c === 'ArrowRight' ? 60 : c === 'ArrowLeft' ? -60 : 0) / M.s; M.y += (c === 'ArrowUp' ? 60 : c === 'ArrowDown' ? -60 : 0) / M.s; redraw(); }
    return;
  }
  if (e.repeat) return;
  if (e.code === 'KeyP') openMap(); else if (e.code === 'KeyN') toggleNav();
}, true);
$('mapBtn').onclick = e => { toggleMap(); e.target.blur(); };
$('navBtn').onclick = e => { toggleNav(); e.target.blur(); };
addEventListener('resize', redraw);

let lastNav = 0;
function tick(now) {
  if (!root.hidden) { S.paused = true; if (M.dirty) { M.dirty = false; drawBig(); } }
  else if (S.run) {
    navStep(now);
    if (N.on) {
      nav.hidden = (HWON && N.trip === null) || !$('top').hidden;                       /* під час паркування місце займає вид зверху */
      if (now - lastNav > 90 && !nav.hidden) { lastNav = now; speak(); const mp = HW.mapPos(); drawMap(navCv.getContext('2d'), { x: mp.x, y: mp.y, s: 2.1, rot: S.h, w: 440, h: 440, ax: 220, ay: 310 }); }
    }
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
window.GMAP = { N, M, navStep, arrived, makePoi, findRoute, describe, nearestPoi, snapDest, setDest, openMap, closeMap, toggleNav, carRoad, POI };
})();
