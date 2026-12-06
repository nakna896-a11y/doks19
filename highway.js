'use strict';
/* =====================================================================
   ВЕРСІЯ 21: ТРАСА ЗА МІСТОМ + НЕУМІХИ НА ВСІХ ДОРОГАХ

   Підключається ПІСЛЯ script.js (і map.js). Користується його глобальними
   S, cars, peds, box(), rect(), signB(), carItems(), fine(), toast() тощо.

   Траса — це окрема смуга світу на X = HX (далеко від міста), яка тягнеться
   вздовж осі Y. Коли гравець там (HWON = true), script.js викликає:
     HW.world()   — малювання дороги, лісу, сіл, АЗС, знаків
     HW.traffic() — створення машин
     HW.ai()      — поведінка машини (в т.ч. обгін по зустрічній)
     HW.rules()   — правила, штрафи, пішоходи, лосі
   Місто, карта й навігатор у цей час вимкнені.

   Неуміхи (NB) працюють і в місті, і на трасі:
     «park» — криво паркується біля узбіччя, а потім раптом виїжджає;
     «rev»  — раптом їде заднім ходом (лише в місті).
   ===================================================================== */
const HW = (() => {
  const HX = 60000, ZL = 2400, TAP = 140, VS = 1200, VL = 400, GS = 3500, SHW = 2.5, LANE = 3.7;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const sm01 = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const rr = (a, b) => a + Math.random() * (b - a);
  const moose = []; let mNext = 0, pedT = 0;
  const st = { opp: 0, ok: false, ln: undefined, sigT: 0, wrong: 0 };

  /* ---------- геометрія: 2 або 4 смуги, плавний перехід ---------- */
  const z4 = z => hs0(z, 1, 311) > .5 ? 1 : 0;
  function blend(y) { const z = Math.floor(y / ZL), u = y - z * ZL, a = z4(z - 1), b = z4(z); return u >= TAP ? b : a + (b - a) * sm01(u / TAP); }
  /* 4 смуги бувають із розділювачем-відбійником (бар'єр) і без нього — лише подвійна суцільна */
  const zb = z => z4(z) && hs0(z, 5, 314) > .45 ? 1 : 0;
  function bblend(y) { const z = Math.floor(y / ZL), u = y - z * ZL, a = zb(z - 1), b = zb(z); return u >= TAP ? b : a + (b - a) * sm01(u / TAP); }
  const med = y => 1.2 * bblend(y);
  const half = (b, y) => 3.7 + 3.7 * b + (y === undefined ? 1.2 * b : med(y)), edge = y => half(blend(y), y) + SHW;
  const laneLat = (ln, y) => { const b = blend(y), m = med(y); return ln ? 1.85 + 3.7 * b + m : 1.85 + m; };

  /* ---------- села, суцільні лінії, АЗС ---------- */
  const NAMES = ['Зелене', 'Липівка', 'Дубове', 'Калинівка', 'Соснівка', 'Верби', 'Грушівка', 'Піски', 'Лісове', 'Мирне'];
  function vilOf(s) {
    const y0 = s * VS + 300 + hs0(s, 4, 315) * 200, y1 = y0 + VL, z = Math.floor(y0 / ZL);
    if (hs0(s, 2, 312) < .6 || z4(z) || Math.floor(y1 / ZL) !== z || y0 - z * ZL < TAP + 90) return null;
    return { s, y0, y1, cy: y0 + VL * .5, name: NAMES[(hs0(s, 7, 317) * NAMES.length) | 0] };
  }
  const vilAt = y => vilOf(Math.floor(y / VS));
  const inVil = y => { const v = vilAt(y); return !!v && y > v.y0 && y < v.y1; };
  function noOver(y) {
    const v = vilAt(y); if (v && y > v.y0 - 110 && y < v.y1 + 110) return true;
    const s2 = Math.floor(y / 700), u = y - s2 * 700; return hs0(s2, 6, 316) > .84 && u > 100 && u < 500;
  }
  const limitAt = y => inVil(y) ? 50 : blend(y) > .5 ? 110 : 90;
  function gasOf(s) {
    if (hs0(s, 9, 319) < .15) return null;
    const c = s * GS + 1500 + hs0(s, 9, 318) * 500, z = Math.floor(c / ZL), u = c - z * ZL;
    if (u < TAP + 120 || u > ZL - 120 || inVil(c) || inVil(c - 200) || inVil(c + 200)) return null;
    return { y: c };
  }
  const gasAt = y => gasOf(Math.floor(y / GS));
  function apron(x, y) { const g = gasAt(y); if (!g || y < g.y - 62 || y > g.y + 62) return false; const l = Math.abs(x - HX), e = edge(y); return l > e - .3 && l < e + 29; }
  /* під навісом, біля колонок: тут можна заправлятися */
  function atPump(x, y) { const g = gasAt(y); if (!g) return false; const sd = x > HX ? 1 : -1, d = Math.abs(x - HX) - edge(y), a = (y - g.y) * sd; return d > .8 && d < 11.5 && a > -21 && a < 21; }
  const onRoad = (x, y) => Math.abs(x - HX) < edge(y) || apron(x, y) || !!padAt(x, y);
  /* v27: у кожному селі є СТО (ремонт, як у місті) і магазин із маленькою парковкою на 4 місця; вони стоять замість двох будинків */
  function vilPlaces(v) { return { sto: { side: hs0(v.s, 3, 330) > .5 ? 1 : -1, y: v.y0 + 104 }, shop: { side: hs0(v.s, 4, 331) > .5 ? 1 : -1, y: v.y0 + 260 } }; }
  const slotUsed = (v, k, side) => { const p = vilPlaces(v); return side === p.sto.side && (k === 3 || k === 4) || side === p.shop.side && (k === 9 || k === 10); };
  /* майданчик СТО / магазину під колесами: 'sto' | 'shop' | null */
  function padAt(x, y) {
    const v = vilAt(y); if (!v || y < v.y0 || y > v.y1) return null;
    const p = vilPlaces(v), l = Math.abs(x - HX), s = x > HX ? 1 : -1, e = edge(y);
    if (l < e - .3 || l > e + 8.5) return null;
    if (s === p.sto.side && Math.abs(y - p.sto.y) < 7) return 'sto';
    if (s === p.shop.side && Math.abs(y - p.shop.y) < 7) return 'shop';
    return null;
  }
  function houseOf(v, k, side) {
    if (k < 0 || k >= 15 || slotUsed(v, k, side)) return null;
    const cy = v.y0 + k * 26 + 13; if (Math.abs(cy - v.cy) < 20 || hs0(k + v.s * 31, side + 3, 321) < .1) return null;
    const e = edge(cy), w = 8 + hs0(k, v.s + side, 322) * 4, l = 7 + hs0(k, v.s - side, 323) * 3.5, lat = e + 9 + hs0(k, side, 324) * 3 + w / 2;
    return { cx: HX + side * lat, cy, w, l, hh: hs0(k, v.s, 325) > .6 ? 6 : 3.4, ci: (hs0(k, v.s + 5, 326) * 7) | 0 };
  }
  function solid(x, y) {
    const l = Math.abs(x - HX);
    if (l < .3 && bblend(y) > .6) return 'wall';
    if (guardAt(y) && Math.abs(l - (edge(y) + .55)) < .22) return 'wall';
    const g = gasAt(y); if (g && Math.abs(y - g.y) < 70) { const sd = x > HX ? 1 : -1, d = l - edge(y), a = (y - g.y) * sd; if (d > 18.5 && d < 27 && a > -13 && a < 13 || d > 5.35 && d < 6.65 && a > -16 && a < 16 || d > 2 && d < 2.8 && a > -54.8 && a < -54.2) return 'wall'; }
    const v = vilAt(y);
    if (v && y > v.y0 && y < v.y1) { const p = vilPlaces(v), sd = x > HX ? 1 : -1, e = edge(y); for (const q of [p.sto, p.shop]) if (sd === q.side && Math.abs(x - (HX + sd * (e + 13))) < 3.3 && Math.abs(y - q.y) < 6.3) return 'wall'; }
    if (v && y > v.y0 - 12 && y < v.y1 + 12) { const side = x > HX ? 1 : -1, k0 = Math.floor((y - v.y0) / 26); for (let k = k0 - 1; k <= k0 + 1; k++) { const hz = houseOf(v, k, side); if (hz && Math.abs(x - hz.cx) < hz.w / 2 + .3 && Math.abs(y - hz.cy) < hz.l / 2 + .3) return 'wall'; } }
    return null;
  }
  const obst = () => moose.filter(m => !m.dead).map(m => ({ x: m.x, y: m.y, w: 2.4, l: 1.2, ped: 1, v: 0 }));

  /* ---------- малювання ---------- */
  const mooseSign = (x, y) => bill(x, y, 0, 'hw_moose', 1.4, 3.2, 80, (a, b, k) => { const r = .42 * k, h = 2.4 * k; X.fillStyle = '#888'; X.fillRect(a - r * .06, b - h, r * .12, h); tri(a, b - h - r * .3, r); txt('🦌', a, b - h - r * .3 + r * .25, r * .8, '#000'); });
  const overSign = (x, y) => bill(x, y, 0, 'hw_noover', 1.4, 3.2, 80, (a, b, k) => { const r = .42 * k, h = 2.4 * k, cy = b - h - r * .3; X.fillStyle = '#888'; X.fillRect(a - r * .06, b - h, r * .12, h); circ(a, cy, r, '#d00'); circ(a, cy, r * .74, '#fff'); txt('🚘', a - r * .3, cy + r * .08, r * .55, '#000'); txt('🚙', a + r * .3, cy + r * .08, r * .55, '#222'); });
  const vilSign = (v, x, y) => bill(x, y, 0, 'hw_v_' + v.name, 2.6, 3.4, 64, (a, b, k) => { const r = .42 * k, h = 2.4 * k; X.fillStyle = '#777'; X.fillRect(a - r * .06, b - h, r * .12, h); X.fillStyle = '#fff'; X.fillRect(a - r * 1.9, b - h - r * 1.5, r * 3.8, r * 1.5); X.strokeStyle = '#111'; X.lineWidth = r * .1; X.strokeRect(a - r * 1.9, b - h - r * 1.5, r * 3.8, r * 1.5); txt('село', a, b - h - r * 1.05, r * .38, '#000'); fitTxt(v.name, a, b - h - r * .55, r * .62, '#000', r * 3.5); });
  function drawHouse(hz) {
    const col = PAL[hz.ci % PAL.length];
    house(hz.cx, hz.cy, hz.w, hz.l, 0, hz.hh, col, hs0(hz.cx, hz.cy, 5) > .5 ? 'brick' : 'panel');
    gable(hz.cx, hz.cy, hz.w + 1, hz.l + .8, hz.hh + .3, 2.6, S.season === 2 ? [225, 232, 238] : [[160, 62, 48], [70, 90, 110], [90, 110, 60], [120, 75, 45]][hz.ci % 4], col);
    box(hz.cx + hz.w / 4, hz.cy, 0, .7, .7, hz.hh + 1, hz.hh + 3.4, [150, 80, 60]);
  }
  function drawVillage(v, mini) {
    const E = edge(v.cy), R = mini ? 140 : 300;
    for (let k = 0; k < 15; k++) {
      const cy = v.y0 + k * 26 + 13; if (Math.abs(cy - CY) > R) continue;
      for (const side of [-1, 1]) {
        const hz = houseOf(v, k, side), near = Math.abs(cy - CY) < 110;
        if (hz) drawHouse(hz);
        if (near && !mini) {
          if (hz) { box(HX + side * (E + 5), cy, 0, .1, 24, 0, 1.2, [150, 110, 70]); plant(hz.cx - side * (hz.w / 2 + 3), cy + 6, .8, k * 3 + side + 3); }
          else if (!slotUsed(v, k, side)) plant(HX + side * (E + 11), cy, 1, k * 3 + side + 5);
          if (k % 2 === 0) lamp(HX + side * (E + 1.4), cy, 1, 0);
        }
      }
    }
    {                                                          /* СТО й магазин */
      const p = vilPlaces(v), ee = edge(v.cy);
      for (const [kind, q] of [['sto', p.sto], ['shop', p.shop]]) {
        if (Math.abs(q.y - CY) > R) continue;
        const sd = q.side, x0 = HX + sd * (ee - .3), x1 = HX + sd * (ee + 8.5), bx = HX + sd * (ee + 13);
        if (kind === 'sto') {
          rect(x0, q.y - 7, x1, q.y + 7, '#34506e', .012); for (const yy of [-7, 6.75]) rect(x0, q.y + yy, x1, q.y + yy + .25, '#ffd83f', .02);
          box(bx, q.y, 0, 6, 12, 0, 4.2, [70, 110, 160]); box(bx - sd * 3.02, q.y, 0, .2, 5, 0, 3, [40, 45, 55]); box(bx, q.y, 0, 6.4, 12.4, 4.2, 4.5, [40, 70, 110]);
          if (!mini) decal(HX + sd * (ee + 9.9), q.y, 3.4, 8, 1.15, -sd, 0, board('sto', '🔧 СТО «ГАЙКА»', '#14406e'), { lit: .6 });
        } else {
          rect(x0, q.y - 7, x1, q.y + 7, '#5a5d63', .012);
          for (let n = 0; n <= 4; n++) { const yy = q.y - 5.6 + n * 2.8; rect(HX + sd * (ee + .2), yy - .06, HX + sd * (ee + 5.4), yy + .06, '#f2f2f2', .02); }
          box(bx, q.y, 0, 6, 12, 0, 3.6, [226, 218, 196]); box(bx, q.y, 0, 6.4, 12.4, 3.6, 3.9, [150, 70, 50]); box(bx - sd * 3.02, q.y, 0, .2, 5, 0, 2.8, [60, 90, 110]);
          if (!mini) decal(HX + sd * (ee + 9.9), q.y, 3.1, 8, 1.1, -sd, 0, board('shop', '🛒 МАГАЗИН', '#2e7d32'), { lit: .6 });
        }
        if (!mini) for (const yy of [q.y - 8.5, q.y + 8.5]) lamp(HX + sd * (ee + 1.4), yy, 1, 0);
      }
    }
    /* пішохідний перехід, знаки, камера, автобусна зупинка */
    const cy = v.cy, e = half(0);
    if (Math.abs(cy - CY) < R) {
      for (let x = -e + .3; x < e - .3; x += 1.3) rect(HX + x, cy - 2.2, HX + x + .65, cy + 2.2, '#f2f2f2', .033);
      if (!mini) {
        signB('cross', HX + e + SHW + 1.4, cy - 30); signB('cross', HX - e - SHW - 1.4, cy + 30);
        box(HX + e + SHW + 2.6, cy + 14, 0, 1.6, 4.2, 2.35, 2.5, [40, 110, 170]); box(HX + e + SHW + 3.3, cy + 14, 0, .1, 4, 0, 2.35, [150, 190, 210], { a: .55 }); bench(HX + e + SHW + 2.7, cy + 14, -1); signB('bus', HX + e + SHW + 1.4, cy + 8);
      }
    }
    if (!mini) {
      vilSign(v, HX + E + 1.6, v.y0); vilSign(v, HX - E - 1.6, v.y1);
      signB('limit50', HX + E + 1.4, v.y0 + 4); signB('limit50', HX - E - 1.4, v.y1 - 4);
      signB('limit90', HX + E + 1.4, v.y1 + 8); signB('limit90', HX - E - 1.4, v.y0 - 8);
      camB3(HX + E + 1.2, v.y0 + 35); camB3(HX - E - 1.2, v.y1 - 35);
    }
  }
  function drawGas(g, mini) {
    if (Math.abs(g.y - CY) > (mini ? 130 : 320)) return;
    const e = edge(g.y);
    for (const side of [-1, 1]) drawStation({ geo: GSG.hw, hw: true, mini, ex: HX + side * e, nx: side, ay: g.y, fy: side });
  }
  function signs(ya, yb) {
    for (let z = Math.floor(ya / ZL) - 1; z <= Math.floor(yb / ZL) + 1; z++) {
      const lim = z4(z) ? 110 : 90, y0 = z * ZL + TAP + 6, y1 = (z + 1) * ZL - 6;
      if (y0 > ya - 20 && y0 < yb) signB('limit' + lim, HX + edge(y0) + 1.4, y0);
      if (y1 > ya && y1 < yb + 20) signB('limit' + lim, HX - edge(y1) - 1.4, y1);
      for (let k = 1; k <= 2; k++) { const yr = y0 + k * 700; if (yr < y1 - 150 && yr > ya - 20 && yr < yb && !inVil(yr)) signB('limit' + lim, HX + edge(yr) + 1.4, yr); }   /* знаки-повторювачі */
    }
    for (let s2 = Math.floor(ya / 700) - 1; s2 <= Math.floor(yb / 700) + 1; s2++) if (hs0(s2, 6, 316) > .84) {
      const y0 = s2 * 700 + 100, y1 = s2 * 700 + 500; if (blend(y0) > .02 || inVil(y0)) continue;
      if (y0 > ya - 20 && y0 < yb) overSign(HX + edge(y0) + 1.4, y0); if (y1 > ya && y1 < yb + 20) overSign(HX - edge(y1) - 1.4, y1);
    }
    for (let s3 = Math.floor(ya / 1800) - 1; s3 <= Math.floor(yb / 1800) + 1; s3++) { const y = s3 * 1800 + 400; if (y > ya && y < yb && hs0(Math.floor(y / 500), 3, 313) > .4 && blend(y) < .02 && !inVil(y)) { mooseSign(HX + edge(y) + 1.4, y); mooseSign(HX - edge(y) - 1.4, y + 6); } }
  }
  /* лось: 3D з коробок, очі світяться вночі */
  function drawMoose(m) {
    if (Math.hypot(m.x - CX, m.y - CY) > 200) return;
    const dx = m.tx > m.x ? 1 : -1, yw = dx > 0 ? PI / 2 : -PI / 2, s = Math.sin(yw), co = Math.cos(yw), BR = [78, 54, 38], DK = [46, 32, 24], AN = [196, 176, 136];
    const bx = (d, lat, w, l, z0, z1, rgb) => box(m.x + s * d + co * lat, m.y + co * d - s * lat, yw, w, l, z0, z1, rgb);
    if (!CASTONLY) blob(m.x, m.y, yw, 1.3, 3, .2);
    if (m.dead) {
      bx(0, 0, 1.0, 2.3, .15, .95, BR); bx(1.5, .1, .5, 1.5, .1, .6, DK); bx(2.1, .3, .4, 1, .1, .4, DK);
      for (const e of [-1, 1]) bx(.9, e * .5, .2, 1.3, .1, .3, DK); return;
    }
    const sw = m.st === 'cross' || m.st === 'leave' ? Math.sin(m.ph) : 0;
    bx(0, 0, .85, 2.3, 1.05, 2.0, BR); bx(.5, 0, .8, .9, 1.9, 2.25, mul(BR, .9));
    for (const [d, e, k] of [[.85, .3, 1], [.85, -.3, -1], [-.85, .3, -1], [-.85, -.3, 1]]) bx(d + sw * .3 * k, e, .18, .22, 0, 1.08, DK);
    bx(1.35, 0, .45, 1.0, 1.7, 2.45, BR); bx(1.95, 0, .4, .95, 1.75, 2.18, DK); bx(2.45, 0, .26, .4, 1.8, 2.0, DK);
    for (const e of [-1, 1]) { bx(1.8, e * .72, .9, .5, 2.2, 2.28, AN); bx(2.05, e * 1.05, .06, .8, 2.28, 2.62, AN); bx(1.65, e * 1.05, .06, .6, 2.28, 2.52, AN); }
    if (nightV > .2) for (const e of [-1, 1]) lamp3(m.x + s * 2.4 + co * e * .2, m.y + co * 2.4 - s * e * .2, 2.05, .4, [210, 255, 150], .95);
  }
  /* ---------- наповнення місцевості: ферми, вітряки, стоги, ставки, корови, щити, відбійник ---------- */
  const guardAt = y => { const c = Math.floor(y / 180), u = y - c * 180; return hs0(c, 9, 350) > .8 && u > 20 && u < 160 && blend(y) < .02 && !inVil(y) && !gasAt(y); };
  const flowC = ['#e8483a', '#f4f0e6', '#f2d23a', '#b06ad8', '#4a8ae0'];
  function scenery(ya, yb) {
    const sn = S.season, snow = sn === 2, A = Math.max(ya, CY - 260), Z = Math.min(yb, CY + 260);
    const hay = snow ? [226, 232, 236] : [214, 184, 92], yard = snow ? '#dfe5e8' : '#8d8670';
    /* кювет, квіти, кущі, відбійник уздовж узбіччя */
    for (let y = Math.floor(A / 6) * 6; y < Z; y += 6) {
      if (inVil(y)) continue; const k = Math.floor(y / 6), e = edge(y), g = gasAt(y); if (g && Math.abs(y - g.y) < 62) continue;
      const near = Math.abs(y - CY) < 120;
      for (const side of [-1, 1]) {
        const q = hs0(k, side + 11, 351), q2 = hs0(k, side + 13, 352);
        if (q < .2) { const bx = HX + side * (e + 2.6 + q2 * 5), by = y + q * 6, bs = .55 + q2 * .5, lc = leafC((q * 40) | 0); cone(bx, by, bs, 0, bs * 1.1, lc, 6); cone(bx + .5, by + .3, bs * .7, 0, bs * .8, lc, 5); }
        if (near && !snow && q2 > .5) for (let n = 0; n < 4; n++) { const fx = HX + side * (e + 1.2 + hs0(k, n + side, 353) * 5), fy = y + hs0(k, n, 354) * 6; rect(fx, fy, fx + .4, fy + .4, flowC[(hs0(k, n, 355) * 5) | 0], .02); }
      }
    }
    for (let y = Math.floor(A / 12) * 12; y < Z; y += 12) if (guardAt(y)) { const e = edge(y);
      for (const side of [-1, 1]) { const x = HX + side * (e + .55); box(x, y + 6, 0, .16, 12.1, .5, .95, [192, 196, 200]); box(x, y, 0, .14, .14, 0, 1, [110, 112, 118]); } }
    /* далекий ліс і пагорби: рельєф на горизонті */
    for (let y = Math.floor(A / 28) * 28; y < Z; y += 28) for (const side of [-1, 1]) {
      const e = edge(y), q = hs0(y / 28 | 0, side + 21, 360), q2 = hs0(y / 28 | 0, side + 22, 361);
      cone(HX + side * (e + 118 + q * 14), y + q2 * 20, 8 + q * 5, 0, 15 + q2 * 9, snow ? [214, 222, 226] : [36 + q * 14, 76 + q2 * 18, 44], 5);
      if (!(y / 28 & 1)) cone(HX + side * (e + 175 + q2 * 40), y + q * 40, 70 + q * 40, 0, 20 + q2 * 26, snow ? [226, 232, 236] : [70 + q * 20, 106 + q2 * 14, 70], 7);
    }
    /* ферми, ставки, пасовища, стоги, щити, вітряки, хрести, зупинки: клітинки по 420 м */
    for (let s = Math.floor(A / 420) - 1; s <= Math.floor(Z / 420) + 1; s++) {
      const base = s * 420, fy = base + 60 + hs0(s, 1, 370) * 300; if (inVil(fy) || inVil(fy + 40) || inVil(fy - 40) || gasAt(fy)) continue;
      const side = hs0(s, 2, 371) > .5 ? 1 : -1, e = edge(fy), r = hs0(s, 3, 372);
      if (Math.abs(fy - CY) > 270) continue;
      if (r < .26) {                                              /* ферма */
        const bx = HX + side * (e + 36), cc = [150, 52, 40];
        rect(bx - 17, fy - 20, bx + 17, fy + 20, yard, .006); rect(HX + side * (e + .2), fy - 1.6, bx, fy + 1.6, yard, .007);
        box(bx, fy, 0, 10, 17, 0, 4.2, cc); gable(bx, fy, 10.8, 17.6, 4.2, 3, [74, 52, 46], cc);
        box(bx - side * 11, fy + 6, 0, 6, 8, 0, 3, [214, 204, 182]); gable(bx - side * 11, fy + 6, 6.6, 8.6, 3, 2, [120, 70, 56], [214, 204, 182]);
        cyl(bx + side * 9, fy - 8, 2.1, 0, 10, [192, 194, 198], 10); cone(bx + side * 9, fy - 8, 2.3, 10, 12.6, [112, 114, 122], 8);
        for (let n = -7; n <= 7; n++) { box(bx + 15, fy + n * 2.6, 0, .12, .12, 0, 1.2, [140, 104, 66]); box(bx - 15, fy + n * 2.6, 0, .12, .12, 0, 1.2, [140, 104, 66]); }
        box(bx + 15, fy, 0, .06, 39, .5, .55, [150, 112, 70]); box(bx + 15, fy, 0, .06, 39, .9, .95, [150, 112, 70]);
        plant(bx - side * 20, fy - 12, 1.2, s * 3 + 1); plant(bx + side * 18, fy + 16, 1.1, s * 3 + 4); plant(bx - side * 19, fy + 14, 1, s * 3 + 5);
      } else if (r < .42) {                                       /* ставок із очеретом */
        const px = HX + side * (e + 32 + hs0(s, 4, 373) * 24), w = 11 + hs0(s, 5, 374) * 8, l = 18 + hs0(s, 6, 375) * 10;
        rect(px - w - 1.2, fy - l * .5 - 1.2, px + w + 1.2, fy + l * .5 + 1.2, snow ? '#cdd8de' : '#6f7d48', .007); rect(px - w, fy - l * .5, px + w, fy + l * .5, snow ? '#bcd0dc' : '#5d8fb3', .01);
        for (let n = 0; n < 14; n++) { const a = n * .5, rx = px + Math.cos(a * 2) * (w + .6), ry = fy + Math.sin(a * 2) * (l * .5 + .6); cone(rx, ry, .25, 0, 1.6, [150, 140, 70], 4); }
      } else if (r < .58) {                                       /* пасовище з коровами */
        const cx0 = HX + side * (e + 26), len = 70;
        for (let n = 0; n <= 14; n++) { box(HX + side * (e + 14), fy - 35 + n * 5, 0, .1, .1, 0, 1.1, [140, 104, 66]); box(HX + side * (e + 60), fy - 35 + n * 5, 0, .1, .1, 0, 1.1, [140, 104, 66]); }
        box(HX + side * (e + 14), fy, 0, .05, len, .5, .54, [150, 112, 70]); box(HX + side * (e + 14), fy, 0, .05, len, .9, .94, [150, 112, 70]);
        for (let n = 0; n < 5; n++) { const x = cx0 + side * hs0(s, n + 7, 376) * 28, y = fy - 28 + n * 12 + hs0(s, n, 377) * 5, yw = hs0(s, n, 378) * 6, col = n % 2 ? [236, 236, 232] : [58, 44, 40];
          box(x, y, yw, .8, 2, .45, 1.45, col); box(x + Math.sin(yw) * 1.2, y + Math.cos(yw) * 1.2, yw, .45, .7, .9, 1.4, n % 2 ? [220, 190, 180] : [58, 44, 40]);
          for (const [lx, ly] of [[-.28, -.7], [.28, -.7], [-.28, .7], [.28, .7]]) box(x + lx, y + ly, yw, .12, .12, 0, .5, [90, 80, 74]); }
      } else if (r < .74) {                                       /* стоги й тюки */
        for (let n = 0; n < 7; n++) { const x = HX + side * (e + 14 + hs0(s, n, 379) * 50), y = fy - 25 + n * 8 + hs0(s, n, 380) * 4; cyl(x, y, 1.15, 0, 1.4, hay, 8); cyl(x, y, 1.0, 1.4, 1.5, [226, 198, 110], 8); }
      } else if (r < .86) {                                       /* вітряк */
        const wx = HX + side * (e + 96 + hs0(s, 8, 381) * 30), th = S.time * .55 + s;
        cyl(wx, fy, .5, 0, 38, [238, 240, 242], 8); box(wx, fy, 0, 1.7, 4.6, 37.6, 39.2, [226, 228, 232]);
        const hx = wx - side * 2.4, hz = 38.4;
        for (let b = 0; b < 3; b++) { const a = th + b * TAU / 3, ca = Math.cos(a), sa = Math.sin(a), w2 = .5;
          const P = [[hx, fy + ca * 1.2, hz + sa * 1.2], [hx, fy + ca * 19, hz + sa * 19], [hx + w2 * .2, fy + ca * 19 - sa * .35, hz + sa * 19 + ca * .35], [hx + w2 * .2, fy + ca * 1.2 - sa * .9, hz + sa * 1.2 + ca * .9]];
          poly(P, [240, 242, 244]); poly(P.slice().reverse(), [240, 242, 244]); }
        cyl(hx, fy, .7, 37.7, 39, [200, 204, 210], 6);
      } else if (r < .93) {                                       /* рекламний щит */
        const bx = HX + side * (e + 5.5), c1 = [[220, 60, 50], [40, 110, 190], [240, 190, 40], [40, 150, 90]][(hs0(s, 9, 382) * 4) | 0];
        box(bx, fy - 3, 0, .35, .35, 0, 5.4, [110, 112, 118]); box(bx, fy + 3, 0, .35, .35, 0, 5.4, [110, 112, 118]);
        box(bx, fy, 0, .3, 9, 4.4, 7.6, [236, 236, 238]); box(bx - side * .17, fy, 0, .1, 8.4, 4.7, 7.3, c1); box(bx - side * .24, fy - 1.5, 0, .06, 4.2, 5.4, 6.6, [250, 250, 250]);
      } else if (r < .97) {                                       /* придорожній хрест із квітами */
        const cx1 = HX + side * (e + 1.6); box(cx1, fy, 0, .12, .12, 0, 1.6, [236, 236, 236]); box(cx1, fy, 0, .12, .8, 1.1, 1.24, [236, 236, 236]);
        for (let n = 0; n < 5; n++) rect(cx1 + side * (.4 + n * .12), fy - .5 + n * .22, cx1 + side * (.6 + n * .12), fy - .3 + n * .22, n % 2 ? '#d8403a' : '#f2f2f2', .03);
      } else if (!inVil(fy + 120)) {                              /* автобусна зупинка в полі */
        const sx = HX + side * (e + 2.6); rect(HX + side * (e - .2), fy - 7, HX + side * (e + 5), fy + 7, '#8d8a80', .012);
        box(sx + side * .7, fy, 0, 1.6, 4.2, 2.35, 2.5, [40, 110, 170]); box(sx + side * 1.4, fy, 0, .1, 4, 0, 2.35, [150, 190, 210], { a: .55 }); bench(sx + side * .6, fy, side); signB('bus', HX + side * (e + 1.4), fy - 5);
      }
    }
    /* окремі дерева й кущі в полях */
    for (let y = Math.floor(A / 40) * 40; y < Z; y += 40) { if (inVil(y)) continue;
      for (const side of [-1, 1]) { const k = (y / 40 | 0) * 2 + side, q = hs0(k, 30, 390); if (q > .28) continue; const e = edge(y); plant(HX + side * (e + 9 + hs0(k, 31, 391) * 70), y + hs0(k, 32, 392) * 30, .9 + q * 2, (q * 300) | 0); }
    }
  }
  function world(mini) {
    const sn = S.season, R = mini ? 150 : 380, STEP = 12;
    const rc = sn === 2 ? '#6b6f78' : raining() ? '#34373e' : '#4b4b50', gv = sn === 2 ? '#cfd6da' : '#8d8a80', gr = sn === 2 ? '#eef3f6' : sn === 1 ? '#8f8238' : '#4f8a45', W_ = '#f0f0f0';
    const ya = Math.floor((CY - R) / STEP) * STEP, yb = CY + R;
    for (let y = ya; y < yb; y += STEP) {
      const ym = y + STEP / 2, b = blend(ym), E = half(b, ym), sh = E + SHW, mh = med(ym), bm = bblend(ym), y2 = y + STEP + .06;
      rect(HX - sh, y, HX + sh, y2, gv, .006); rect(HX - E, y, HX + E, y2, rc, .018);
      for (const e of [-1, 1]) rect(HX + e * (E - .16) - .09, y, HX + e * (E - .16) + .09, y2, W_, .03);
      if (!inVil(ym)) for (const e of [-1, 1]) { rect(HX + e * sh, y, HX + e * (sh + 2.4), y2, sn === 2 ? '#dde5e9' : '#7aa05a', .008); rect(HX + e * (sh + 2.4), y, HX + e * (sh + 3.6), y2, sn === 2 ? '#c9d3d8' : '#445f35', .009); }

      if (!inVil(ym)) {                                         /* v22: деталі полотна й узбіччя */
        const hq = hs0(Math.floor(y / STEP), 1, 361), dy_ = ym - CY;
        for (const e of [-1, 1]) {
          rect(HX + e * (E - .5) - (e > 0 ? .5 : 0), y, HX + e * (E - .5) + (e < 0 ? -.5 : 0) + (e > 0 ? 0 : 0), y2, 'rgba(18,16,14,.18)', .019);
          rect(HX + e * E - (e > 0 ? 0 : .55), y, HX + e * E + (e > 0 ? .55 : 0), y2, 'rgba(70,66,56,.55)', .0195);          /* кришиться край */
        }
      }
      if (mh > .02) rect(HX - mh, y, HX + mh, y2, gr, .024);
      if (b < .5) {
        if (noOver(ym)) for (const e of [-1, 1]) rect(HX + e * .14 - .06, y, HX + e * .14 + .06, y2, W_, .03);
        else rect(HX - .08, y, HX + .08, y + 4, W_, .03);
      } else for (const e of [-1, 1]) { if (bm < .5) rect(HX + e * .14 - .06, y, HX + e * .14 + .06, y2, W_, .03); else rect(HX + e * (mh + .2) - .08, y, HX + e * (mh + .2) + .08, y2, W_, .03); rect(HX + e * (mh + LANE) - .08, y, HX + e * (mh + LANE) + .08, y + 4, W_, .03); }
      if (bm > .6) { box(HX, ym, 0, .32, STEP + .04, 0, .85, [170, 174, 180]); if (!mini && (y / STEP | 0) % 2 === 0) box(HX, ym, 0, .4, .3, .55, .72, [255, 150, 40], { lit: nightV * .8 }); }
    }
    if (mini) { for (let s = Math.floor(ya / VS); s <= Math.floor(yb / VS); s++) { const v = vilOf(s); if (v) drawVillage(v, true); } return; }
    /* поля */
    for (let y = Math.floor((CY - R) / 150) * 150; y < yb; y += 150) for (const side of [-1, 1]) {
      const sh = edge(y + 75), q = hs0(Math.floor(y / 150), side + 5, 331), pal = sn === 2 ? ['#eef3f6', '#e2e9ee'] : sn === 1 ? ['#a8923a', '#8a6f45', '#7d7a35', '#b59a50'] : ['#b9a842', '#6fa04a', '#8a6f45', '#cdb94e', '#58903f'];
      rect(HX + side * (sh + 4), y, HX + side * (sh + 110), y + 150, pal[(q * pal.length) | 0], .004);
      if (sn !== 2) for (let j = 0; j < 6; j++) rect(HX + side * (sh + 8 + j * 16), y, HX + side * (sh + 9.4 + j * 16), y + 150, 'rgba(0,0,0,.12)', .005);
    }
    /* стовпчики */
    for (let yy = Math.ceil(ya / 36) * 36; yy < yb; yy += 36) if (Math.abs(yy - CY) < 170) for (const e of [-1, 1]) { const x = HX + e * (edge(yy) + .25); box(x, yy, 0, .12, .12, 0, 1, [236, 236, 236]); box(x, yy, 0, .125, .125, .55, .75, [20, 20, 20]); box(x, yy, 0, .1, .04, .62, .7, [255, 80, 60], { lit: nightV * .8 }); }
    /* ліс і лісосмуги */
    const TR = 220;
    for (let k = Math.floor((CY - TR) / 7); k <= Math.ceil((CY + TR) / 7); k++) {
      const yy = k * 7 + hs0(k, 1, 340) * 7; if (inVil(yy)) continue; const g = gasAt(yy); if (g && Math.abs(yy - g.y) < 62) continue;
      const forest = hs0(Math.floor(yy / 500), 3, 313) > .4, e = edge(yy);
      for (const side of [-1, 1]) for (let row = 0; row < 3; row++) {
        const q = hs0(k, side * 7 + row, 341); if (forest ? q < .1 : (row > 1 || q < .62)) continue;
        const x = HX + side * (e + 4.5 + row * 9 + hs0(k, side, 342) * 7), y = yy + (row ? 4 : 0);
        if ((x - CX) * SIN + (y - CY) * COS < -25) continue;
        plant(x, y, .85 + hs0(k, row, 343) * .6, (q * 997) | 0);
      }
    }
    /* лінія електропередач */
    for (let yy = Math.ceil(ya / 48) * 48; yy < yb; yy += 48) { const x = HX - (edge(yy) + 2.2); box(x, yy, 0, .22, .22, 0, 8, [92, 68, 46]); box(x, yy, 0, 2.4, .14, 7.5, 7.64, [92, 68, 46]); for (const o of [-1, 0, 1]) box(x + o, yy + 24, 0, .035, 48, 7.55, 7.585, [28, 28, 32]); }
    for (let s = Math.floor(ya / VS); s <= Math.floor(yb / VS); s++) { const v = vilOf(s); if (v) drawVillage(v, false); }
    for (let s = Math.floor(ya / GS); s <= Math.floor(yb / GS); s++) { const g = gasOf(s); if (g) drawGas(g, false); }
    scenery(ya, yb);
    signs(ya, yb);
    for (const m of moose) drawMoose(m);
    if (!mini) for (const side of [-1, 1]) {            /* v23: узбіччя — кластери трави різних видів, не крізь предмети */
      const yA = CY - 20, yB = CY + 62, f = (x, y) => { const l = Math.abs(x - HX) - edge(y); if (l < .15) return 0; if (inVil(y) || (gasAt(y) && Math.abs(y - gasAt(y).y) < 75)) return 0; return Math.max(0, 1 - l / 11) * (l < .9 ? .5 : 1); };
      const xa = HX + side * 1, xb = HX + side * 22; meadow(Math.min(xa, xb), yA, Math.max(xa, xb), yB, 1.15, 500 + side * 40, f);
    }
  }

  /* ---------- машини ---------- */
  const h0 = c => c.dir > 0 ? 0 : PI;
  function bMin(y, dir) { let m = 1; for (let k = 0; k < 8; k++) m = Math.min(m, blend(y + dir * k * 45)); return m; }
  function bMax(y, dir) { let m = 0; for (let k = 0; k < 8; k++) m = Math.max(m, blend(y + dir * k * 45)); return m; }
  function noOverAhead(y, dir) { for (let k = 0; k < 9; k++) if (noOver(y + dir * k * 40)) return true; return false; }
  function spawnCar(o) {
    const T = TY[o.ty], dir = o.dir, y = o.y, ln = o.ln, lat = laneLat(ln, y), x = HX + dir * lat;
    const c = { ty: o.ty, cyc: false, sbus: false, w: T.w, l: T.l, col: rnd_(COLS), cv: T.v, x, y, h: dir > 0 ? 0 : PI, v: limitAt(y) / 3.6 * o.k, axis: 'v', dir, L: x, ni: 0, nj: 0, mode: 'lane', plan: 's', go: false, wt: 0, ln, hw: true, lat, k: o.k, agg: !!o.agg, nosig: Math.random() < .25, truck: o.ty === 4 || o.ty === 5 };
    cars.push(c); return c;
  }
  function spawnOne() {
    const pd = Math.cos(S.h) >= 0 ? 1 : -1, dir = Math.random() < .5 ? 1 : -1; let y;
    if (filling()) y = S.y + (Math.random() < .5 ? 1 : -1) * (60 + Math.random() * 270);
    else y = Math.random() < .55 ? S.y + pd * (AHEAD + 2 + Math.random() * 60) : S.y - pd * (BEHIND + 2 + Math.random() * 150);
    const b = blend(y); if (b > .02 && b < .98) return false;
    const big = Math.random() < .3, ty = big ? rnd_([4, 4, 5, 3]) : TPICK[Math.random() * TPICK.length | 0], pass = isPass(ty);
    const ln = b > .5 && pass ? (Math.random() < .4 ? 0 : 1) : 1, x = HX + dir * laneLat(ln, y);
    if (!spawnOk(x, y) || cars.some(o => Math.hypot(o.x - x, o.y - y) < 26)) return false;
    const slow = pass && Math.random() < .1, agg = pass && Math.random() < .22;
    const k = ty === 4 || ty === 5 ? .76 + Math.random() * .1 : !pass ? .82 + Math.random() * .1 : slow ? .62 + Math.random() * .1 : agg ? 1.1 + Math.random() * .25 : .9 + Math.random() * .2;
    spawnCar({ ty, y, dir, ln, k, agg });
    if ((ty === 4 || ty === 5) && Math.random() < .7) for (let n = 1; n <= 4; n++) { const yy = y - dir * 28 * n; if (spawnOk(HX + dir * laneLat(1, yy), yy) && !cars.some(o => Math.hypot(o.x - HX - dir * laneLat(1, yy), o.y - yy) < 20)) spawnCar({ ty: TPICK[Math.random() * TPICK.length | 0], y: yy, dir, ln: 1, k: .92 + Math.random() * .2, agg: Math.random() < .3 }); }
    return true;
  }
  function traffic(dt) {
    if (EX) return;
    const want = (blend(S.y) > .5 ? 36 : 24) * (night() > .5 ? .75 : 1) * (S.hwRush ? 1.4 : 1); let n = 0; for (const c of cars) if (c.hw) n++;
    for (let t = 0; t < 6 && n < want; t++) if (spawnOne()) n++;
  }
  /* ---------- небезпека зустрічі: хто їде на мене в моїй смузі ---------- */
  function pickPers(c) {
    if (c.truck) return 'brake';
    const r = Math.random();
    return c.agg ? (r < .45 ? 'stubborn' : r < .75 ? 'evade' : 'panic') : (r < .4 ? 'evade' : r < .7 ? 'brake' : 'panic');
  }
  function threat(c, veh) {
    const dir = c.dir; let best = null;
    for (const o of veh) {
      if (o === c || o.h === undefined || o.ped || Math.cos(o.h - c.h) > -.35) continue;
      const f = (o.y - c.y) * dir - (c.l + (o.l || 4)) / 2; if (f < -2 || f > 240) continue;
      const closing = Math.max(1.5, c.v - (o.v || 0) * Math.cos(o.h) * dir), ttc = Math.max(0, f) / closing; if (ttc > 8) continue;
      const pl = (o.x - HX) * dir, pp = pl + (o.v || 0) * Math.sin(o.h) * dir * Math.min(ttc, 3);
      const hw_ = ((o.w || 1.8) + c.w) / 2 + .55 + Math.min(.5, ttc * .07);
      if (Math.abs(pl - c.lat) > hw_ && Math.abs(pp - c.lat) > hw_) continue;
      if (!best || ttc < best.ttc) best = { o, ttc, pl, isP: !!o.player };
    }
    return best;
  }
  function ai(c, dt, veh) {
    if (GAS.step(c, dt, veh)) return;
    if (NB.step(c, dt, veh)) return;
    const dir = c.dir, y = c.y, b = blend(y), lim = limitAt(y) / 3.6;
    c.stk = c.v < .3 ? (c.stk || 0) + dt : 0;
    if (c.hold > S.time) { c.v = 0; c.brake = true; return; }
    let vt = lim * c.k; if (c.ov === 1) vt = Math.min(38, lim * c.k + 7);
    let lead = null, lf = 1e9; const look = 45 + c.v * 3.6;
    for (const o of veh) {
      if (o === c || o.pass === c && S.time < o.passT) continue;
      if (c.ov && c.ovLead && o === c.ovLead && Math.abs(o.x - c.x) > 1.4) continue;
      if (o.h !== undefined && !o.ped && Math.cos(o.h - c.h) < -.5) continue;          /* зустрічних обробляє threat() */
      const dy = (o.y - c.y) * dir; if (dy <= 0 || dy > look) continue;
      const dh = o.h === undefined ? 0 : Math.abs(angd(o.h, c.h)), ew = ((o.w || 1) * Math.abs(Math.cos(dh)) + (o.l || 1) * Math.abs(Math.sin(dh))) / 2;
      if (Math.abs(o.x - c.x) > ew + c.w / 2 + .3) continue;
      const g = dy - (c.l + (o.l || 1)) / 2; if (g < lf) { lf = g; lead = o; }
    }
    const th = threat(c, veh), opp = !!th;
    const imp = impStep(c, dt, lead), risky = imp > 10 || c.agg && imp > 5, dz = dazzleTick(c), hf = hurried(c);
    if (hf && !lead) vt = Math.min(vt + 3, lim * c.k + 4);
    if (dz) vt = Math.min(vt, vt * .55);
    if (lead) { const g0 = c.agg ? 3 + c.v * .5 : 6 + c.v * .9; vt = Math.min(vt, Math.max(0, (lead.v || 0) + (lf - g0) * .6)); }
    const own = laneLat(c.ln, y);
    /* обгін по зустрічній на двосмуговій ділянці */
    if (!c.ov && b < .01 && lead && !opp && lf > 1 && lf < 18 + c.v * .9 && !lead.ped && (lead.v || 0) < lim * c.k - 2.5 && (c.ovT || 0) < S.time && Math.abs(c.lat - own) < .35 && !dz) {
      c.pat = (c.pat || 0) + dt;
      if (bMax(y, dir) < .01 && (!noOverAhead(y, dir) || risky) && (c.agg || c.pat > 2.5 || imp > 6)) {
        const ovV = Math.min(38, lim * c.k + 7), T = (lf + (lead.l || 4) + c.l + 30) / Math.max(4, ovV - (lead.v || 0)), pl = -1.85; let clear = true;
        for (const o of veh) {
          if (o === c || o === lead || o.h === undefined) continue; const dy = (o.y - c.y) * dir; if (dy < -20) continue;
          if (Math.cos(o.h - c.h) < -.5) { if (dy < ((ovV + (o.v || 0)) * T) * (risky ? .55 : 1) + (risky ? 12 : 40)) { clear = false; break; } }
          else if (Math.abs(o.x - (HX + dir * pl)) < 2.4 && dy < 90) { clear = false; break; }
        }
        if (clear) { c.ov = 1; c.ovLead = lead; c.ovT0 = S.time; c.pat = 0; }
      }
    } else if (!lead) c.pat = 0;
    if (c.ov) {
      let L_ = c.ovLead; if (L_ && L_.player) L_ = veh.find(o => o.player); else if (L_ && !cars.includes(L_)) L_ = null;
      if (c.ov === 1) {
        const along = L_ ? (L_.y - c.y) * dir : -99; let danger = false;
        for (const o of veh) { if (o === c || o.h === undefined || Math.cos(o.h - c.h) > -.5) continue; const dy = (o.y - c.y) * dir; if (dy > -2 && dy / Math.max(1, c.v + (o.v || 0)) < 4.3 && Math.abs(o.x - (HX - dir * 1.85)) < 4.5) danger = true; }
        const passed = !L_ || along < -((c.l + (L_.l || 4)) / 2 + 4.5);
        if (passed) { let free = true; for (const o of veh) { if (o === c || o.ped || o === L_) continue; const dy = (o.y - c.y) * dir; if (dy > -3 && dy < c.l + 8 && Math.abs(o.x - (HX + dir * own)) < 2.4) { free = false; break; } } if (free) c.ov = 2; }
        else if (danger && along > 0) c.ov = 3;
        if (S.time - c.ovT0 > 30) c.ov = 2;
      } else if (c.ov === 3 && L_) vt = Math.min(vt, (L_.v || 0) - 2);
      if (c.ov > 1 && Math.abs(c.lat - own) < .12) { c.ov = 0; c.ovLead = null; c.ovT = S.time + (c.agg ? 5 : 14); }
    }
    /* перестроювання на чотирисмуговій ділянці */
    if (!c.ov && b > .98) {
      const bm = bMin(y, dir); let want = c.ln;
      if (c.ln === 1 && lead && !opp && lf < 75 && (lead.v || 0) < vt * .85 && bm > .995 && !c.truck && (c.lcT || 0) < S.time) want = 0;
      else if (c.ln === 0 && (c.lcT || 0) < S.time && (!lead || lf > 100 || (lead.v || 0) > c.v + 1)) want = 1;
      if (bm < .995) want = 1;
      if (want !== c.ln) {
        if (laneFree(c, veh, HX + dir * laneLat(want, y))) { c.ln = want; c.lcT = S.time + (c.agg ? 2.5 : 7); c.sig = want ? 'R' : 'L'; c.sigU = c.agg && c.nosig ? 0 : S.time + 2.5; }
        else if (bm < .995) vt = Math.min(vt, Math.max(8, c.v - 3));
      }
    } else if (!c.ov && c.ln === 0) { if (laneFree(c, veh, HX + dir * laneLat(1, y))) c.ln = 1; else vt = Math.min(vt, Math.max(6, c.v - 2)); }
    c.bl = c.ov === 1 ? (S.time - c.ovT0 < 2.5 && !(c.agg && c.nosig) ? 'L' : null) : c.ov > 1 ? 'R' : c.sigU > S.time ? c.sig : null;
    /* ---- реакція на небезпеку: зустрічний у моїй смузі (гравець чи інше авто) ---- */
    const edgeL = half(b, y) + 1.4; let dodge = 0, evT = null, dec = 8, rateK = 1;
    if (th && th.isP) {
      if (c.ov === 1) c.ov = c.ovLead ? 3 : 2;
      if (!c.pm) {
        c.pm = c.pers || (c.pers = pickPers(c)); c.pT0 = S.time; c.hkT = Math.random() * .3;
        if (can('hwpan', 7)) toast('😱 Зустрічний водій панікує! Повертайся у свою смугу', 'bad');
      }
      c.pUntil = S.time + 3.2;
      if (th.ttc < 2.5 && can('hwdng', 10)) fine(5, 'Небезпечний рух назустріч — водій ледь уник зіткнення!');
    } else if (th && !c.ov) { dodge = 1.5; vt = Math.min(vt, c.v * .92); }
    if (c.pm && S.time >= c.pUntil) { c.pm = null; c.hz = false; }
    if (c.pm) {
      const ttc = th ? th.ttc : 99, shoreBlocked = th && th.pl > c.lat + .8;      /* гравець ближче до узбіччя — туди не втечеш */
      if (c.pm === 'stubborn' && ttc < 2.6) c.pm = 'evade';
      c.hz = true; c.bl = null;
      c.hkT -= dt; if (c.hkT <= 0) { honk(c.x, c.y); c.hkT = c.pm === 'panic' ? .4 : c.pm === 'stubborn' ? .55 : .85 + Math.random() * .3; }
      if (c.pm === 'brake' || c.ov) { vt = 0; dec = 9.5; }
      else if (c.pm === 'stubborn') { /* сигналить і не поступається, доки не стане зовсім небезпечно */ }
      else if (c.pm === 'evade') { vt = ttc < 3 ? 0 : Math.min(vt, c.v * .6); dec = 9; if (!shoreBlocked) { evT = edgeL; rateK = 2.3; } }
      else if (c.pm === 'panic') {                                  /* метушиться: гальмує, мотляється по смузі, сигналить без упину */
        vt = ttc < 2.2 ? 0 : Math.min(vt, c.v * .5); dec = 9;
        evT = shoreBlocked ? own : own + (edgeL - own) * .5; rateK = 1.6;
      }
    } else if (!th && !c.ov) {                                          /* гравець наздоганяє ззаду на шаленій швидкості: сигналить і береться вправо */
      const P = veh.find(o => o.player);
      if (P) { const fb = (c.y - P.y) * dir, cl = (P.v || 0) * Math.cos(P.h) * dir - c.v, pl = (P.x - HX) * dir;
        if (fb > 0 && fb < 45 && cl > 9 && Math.abs(pl - c.lat) < 2.4) { dodge = 1.1; c.bl = 'R'; c.sigU = S.time + .5; c.hkT = (c.hkT || 0) - dt; if (c.hkT <= 0) { honk(c.x, c.y); c.hkT = 2.2; } } }
    }
    if (dz && !c.pm) { if (c.ov === 1) c.ov = c.ovLead ? 3 : 2; dodge = Math.max(dodge, 1.2); }
    if (c.hnT > S.time && !c.ov && !c.pm) dodge = Math.max(dodge, 1);
    const tgt = evT !== null ? evT : (c.ov === 1 ? -1.85 : own) + dodge;
    const rate = (c.ov ? 2.6 : c.agg ? 3 : 2.1) * clamp(.35 + c.v / 6, .35, 1.2) * rateK, dl = tgt - c.lat;
    c.lat += clamp(dl, -rate * dt, rate * dt); c.x = HX + dir * c.lat; c.L = c.x;
    const hsT = Math.abs(dl) > .06 ? Math.sign(dl) * Math.min(.28, Math.atan2(rate, Math.max(2.5, c.v))) : 0;
    c.hs = (c.hs || 0) + (hsT - (c.hs || 0)) * Math.min(1, dt * 7);       /* поворот кузова плавний — без тремтіння */
    c.h = h0(c) + c.hs;
    c.v += clamp(vt - c.v, -dec * dt, 2.4 * dt * (c.agg ? 1.4 : 1)); c.brake = vt < c.v - .4 || c.v < .5;
    c.y += dir * c.v * dt;
  }

  /* ---------- правила для гравця, пішоходи, лосі ---------- */
  function pedsStep(dt, sp, pd) {
    let v = null; for (const d of [0, 300, -300]) { const q = vilAt(S.y + d); if (q && Math.abs(q.cy - S.y) < 260) { v = q; break; } }
    if (v && S.time > pedT && peds.length < 3) {
      pedT = S.time + 5 + Math.random() * 8; const side = Math.random() < .5 ? 1 : -1, e = half(0) + 1.8, py = v.cy + rr(-1.6, 1.6);
      peds.push({ x: HX + side * e, y: py, tx: HX - side * e, ty: py, k: Math.random() < .2 ? 1 : 0, sp: 1.3, col: ['#c0392b', '#2980b9', '#27ae60', '#f1c40f', '#8e44ad', '#ecf0f1'][Math.random() * 6 | 0], ph: Math.random() * 6, cw: true, wt: true, hw: 1, t0: 0 });
    }
    const fx = Math.sin(S.h), fy = Math.cos(S.h), me = PL();
    for (let i = peds.length - 1; i >= 0; i--) {
      const p = peds[i];
      if (p.hit) { p.ht -= dt; if (p.ht < 0) peds.splice(i, 1); continue; }
      if (p.wt) { const along = (p.y - S.y) * pd; p.t0 += dt; if ((along > -10 && along < Math.max(55, sp / 3.6 * 3.6)) || p.t0 > 14) p.wt = false; else continue; }
      const dx = p.tx - p.x, dy = p.ty - p.y, dd = Math.hypot(dx, dy);
      if (dd < .3 || Math.hypot(p.x - S.x, p.y - S.y) > 300) { peds.splice(i, 1); continue; }
      p.x += dx / dd * p.sp * dt; p.y += dy / dd * p.sp * dt; p.ph += dt * p.sp * 4;
      const rx = p.x - S.x, ry = p.y - S.y, f = rx * fx + ry * fy, r = rx * Math.cos(S.h) - ry * Math.sin(S.h);
      if (sp > 2 && circles(me).some(c => Math.hypot(c[0] - p.x, c[1] - p.y) < c[2] + .35)) { p.hit = true; p.ht = 3; burst(p.x, p.y, 20); S.shake = 1; S.flash = 1; thud(); S.speed *= .2; fine(40, 'Збито пішохода!'); hurt(6, zoneOf(PL(), p.x, p.y)); continue; }
      if (p.cw && sp > 8 && f > 0 && f < 10 && Math.abs(r) < 6 && can('ped', 4)) { fine(20, 'Не пропустив пішохода на переході!'); showQuiz('ped'); }
    }
  }
  function spawnMoose(ahead, side, freeze) {
    const pd = Math.cos(S.h) >= 0 ? 1 : -1, E = half(0) + SHW; side = side || (Math.random() < .5 ? 1 : -1);
    moose.push({ x: HX + side * (E + 3.5), y: S.y + pd * ahead, tx: HX - side * (E + 6), side, st: 'wait', t: 0, ph: 0, freeze: freeze !== false, frozen: false, said: false, passed: false });
  }
  function mooseStep(dt, sp, pd) {
    if (S.time > mNext && sp > 10 && night() > .35) {
      const y = S.y + pd * (AHEAD + 4 + Math.random() * 24);
      if (blend(y) < .02 && !inVil(y) && !inVil(y + pd * 60) && !inVil(y - pd * 60) && !gasAt(y) && moose.length < 2) {
        const side = Math.random() < .5 ? 1 : -1, E = half(0) + SHW;
        moose.push({ x: HX + side * (E + 3.5), y, tx: HX - side * (E + 6), side, st: 'wait', t: 0, ph: 0, freeze: Math.random() < .6, frozen: false, said: false, passed: false });
        mNext = S.time + 55 + Math.random() * 70;
      } else mNext = S.time + 6;
    }
    const sx = Math.sin(S.h), cx = Math.cos(S.h), me = PL();
    for (let i = moose.length - 1; i >= 0; i--) {
      const m = moose[i], dx = m.x - S.x, dy = m.y - S.y, d = Math.hypot(dx, dy), f = dx * sx + dy * cx;
      if (m.dead) { m.t -= dt; if (m.t < 0 || d > 300) moose.splice(i, 1); continue; }
      if (d > 360 || (f < -30 && unseen(m.x, m.y))) { moose.splice(i, 1); continue; }
      if (!m.said && d < 140 && f > 0) { m.said = true; toast('🦌 На узбіччі лось! Знижуй швидкість, ближнє світло (L), сигналь (C)', 'bad'); }
      if (m.st === 'wait') { if (f > 6 && f < Math.max(50, sp / 3.6 * 3.6) && sp > 8) { m.st = 'cross'; } }
      else if (m.st === 'cross' || m.st === 'leave') {
        const sg = Math.sign(m.tx - m.x) || 1; m.x += sg * 2.6 * dt; m.ph += dt * 5;
        if (m.st === 'cross' && m.freeze && !m.frozen && Math.abs(m.x - (HX + pd * 1.85)) < 1.3 && f > 5) { m.frozen = true; m.st = 'stand'; m.t = 3.5 + Math.random() * 3; if (can('mfz', 20)) toast('🦌 Лось завмер у світлі фар! Гальмуй і не маневруй різко', 'bad'); }
        if (sg * (m.x - m.tx) >= 0) { m.st = 'leave'; m.tx = m.x + sg * 8; }
      } else if (m.st === 'stand') { m.t -= dt; if (m.t < 0) m.st = 'cross'; }
      if (sp > 1 && [-.8, 0, .8].some(o => circles(me).some(c => Math.hypot(c[0] - (m.x + o), c[1] - m.y) < c[2] + .7))) {
        m.dead = true; m.t = 40; burst(m.x, m.y, 35); S.shake = 1; S.flash = 1; thud(); hurt(Math.min(60, 14 + sp * .5), zoneOf(PL(), m.x, m.y)); S.speed *= .3; fine(25, 'ДТП з лосем!'); showQuiz('moose', true); continue;
      }
      if (!m.passed && m.st !== 'wait' && f < -6) { m.passed = true; showQuiz('moose'); }
    }
  }
  function rules(dt, sp) {
    const cr = S.car, fy = Math.cos(S.h), pd = fy >= 0 ? 1 : -1, b = blend(S.y), lim = limitAt(S.y);
    S.dazzle = Math.max(0, S.dazzle - dt * .8); S.near = 99; S.inZ = false; S.ent = null; S.rb = null;
    const ph = S.blink < .45; if ((S.sL || S.sR || S.haz) && ph !== S.lph) blip(ph ? 1200 : 900, .04, 'square', .03); S.lph = ph;
    if (S.speed < -.3 && S.blink < dt) blip(1000, .3, 'sine', .05); if (S.speed < -.5) S.revT = S.time;
    if (S.dmg > 30 && Math.random() < dt * 10) parts.push({ x: S.x + Math.sin(S.h) * 2, y: S.y + fy * 2, z: 1, vx: 0, vy: 0, vz: 1.2, l: 1.5, m: 2.5, s: false });
    if (S.dmg > 50 && sp > 5) S.h += .03 * dt * sp / 30;
    if (S.br.pull && sp > 8) S.h += .018 * dt * Math.min(1, sp / 40);
    if (S.dmg >= 100 && S.on) { S.on = false; toast('Двигун зламався! Натисни T і виклич евакуатор на СТО', 'bad'); }
    if (S.on) { S.fuel -= (.01 + S.thr * .05 + S.rpm / 8000 * .02) * cr.cons * dt; if (S.fuel < 8 && S.fuel > 0 && can('lf', 40)) toast('Мало бензину! ' + hintText(), 'bad'); if (S.fuel <= 0) { S.fuel = 0; S.on = false; toast('Бензин закінчився!', 'bad'); } }
    if (atPump(S.x, S.y) && sp < 1 && !S.on && S.fuel < cr.fuel) { S.fuel = Math.min(cr.fuel, S.fuel + 18 * dt); if (can('rf', 3)) toast('Заправляю авто...', 'ok'); }
    if (lim !== S.lim) {
      S.lim = lim; $('limitSign').textContent = lim;
      if (lim === 50) { toast('🏘 Село: 50 км/год. Пішохідний перехід і камера!'); showQuiz('village'); }
      else if (lim === 110) toast('🛣 Дорога для автомобілів: до 110 км/год. Перестроюйся з поворотником');
      else toast('🛣 Поза населеним пунктом: до 90 км/год'); if (lim === 90 && !st.hq) { st.hq = 1; showQuiz('highway'); }
    }
    if (sp > lim + 20) { S.tSp += dt; if (S.tSp > 3) fine(5, 'Перевищення швидкості (ліміт ' + lim + ')!', 'sp', 5); } else S.tSp = 0;
    if (sp > 5 && !S.belt) fine(2, 'Пристебни ремінь!', 'belt', 10);
    if (night() > .5 && !S.lights && sp > 10) fine(3, 'Увімкни ближнє світло (L)!', 'lt', 10);
    if (raining() && !S.wipers && sp > 10 && can('wp', 20)) toast('Дощ! Увімкни двірники (V)');
    const fx = Math.sin(S.h);
    /* смуги: зустрічна на двосмуговій, перестроювання на чотирисмуговій */
    if (Math.abs(fy) > .5 && sp > 3) {
      const lat = (S.x - HX) * pd, mh = med(S.y);
      if (b < .5) {
        if (lat < -.25 && lat > -edge(S.y)) {
          if (!st.opp) { st.opp = S.time; st.ok = S.sL || S.time - S.lastL < 8; if (noOver(S.y)) { fine(10, 'Виїзд на зустрічну через суцільну лінію!', 'dbl', 6); showQuiz('solid'); } else if (!st.ok) fine(3, 'Обгін без лівого поворотника!', 'ovs', 6); else showQuiz('overhw'); }
          else { if (noOver(S.y)) fine(10, 'Рух по зустрічній через суцільну!', 'dbl', 6); if (S.time - st.opp > 14) fine(5, 'Надто довго на зустрічній смузі!', 'ovl', 8); }
        } else st.opp = 0;
      } else {
        if (lat < -.2 && sp > 10 && can('wrongway', 6)) fine(10, 'Зустрічний рух на трасі!');
        const ln = lat > mh + LANE ? 1 : 0;
        if (b > .95 && st.ln !== undefined && ln !== st.ln && sp > 8 && !(S.sL || S.sR || S.time - S.lastL < 4 || S.time - S.lastR < 4)) fine(3, 'Перестроювання без поворотника!', 'pl', 6);
        st.ln = ln;
      }
    }
    /* поворотник вимикається сам після маневру */
    if (S.sL || S.sR) { if (!st.sigT) st.sigT = S.time; else if (S.time - st.sigT > 7 && Math.abs(S.steer) < .1) { S.sL = S.sR = false; st.sigT = 0; } } else st.sigT = 0;
    const v = vilAt(S.y);
    if (v) for (const [cy, sd] of [[v.y0 + 35, 1], [v.y1 - 35, -1]]) if (pd === sd && Math.abs(S.y - cy) < 6 && sp > lim + 10 && can('cam', 8)) { S.dazzle = .8; fine(15, 'Камера зафіксувала перевищення швидкості!'); }
    { const pa = padAt(S.x, S.y); if (pa === 'sto') service(dt, sp); else if (pa === 'shop' && sp < 1 && can('shop', 25)) toast('🛒 Магазин: тут можна зупинитись і припаркуватись', 'ok'); }
    pedsStep(dt, sp, pd); mooseStep(dt, sp, pd);
  }
  function hintText() {
    const pd = Math.cos(S.h) >= 0 ? 1 : -1; let best = null;
    for (let s = Math.floor(S.y / GS) - 2; s <= Math.floor(S.y / GS) + 3; s++) { const g = gasOf(s); if (!g) continue; const d = (g.y - S.y) * pd; if (d > -5 && (best === null || d < best)) best = d; }
    let ct = ''; if (!menuMode) { const o = segInfo(seg); ct = ' · ⬆ «' + cityName(seg + 1) + '» ' + km(Math.max(0, o.y1 - S.y)) + ' · ⬇ «' + cityName(seg) + '» ' + km(Math.max(0, S.y - o.y0)); }
    return '🛣 ' + (blend(S.y) > .5 ? (bblend(S.y) > .5 ? '4 смуги' : '4 смуги без огорожі') : '2 смуги') + (best === null ? '' : ' · ⛽ АЗС: ' + (best > 1000 ? (best / 1000).toFixed(1) + ' км' : Math.round(best) + ' м') + ' попереду') + ct + '  ';
  }

  /* ---------- виїзд із міста на трасу й повернення ----------
     Місто обмежене з півночі (CITY_N) та півдня (CITY_S). Будь-яка вулиця, що перетинає межу,
     переходить у трасу; розвернувшись і доїхавши назад до в'їзду, повертаєшся на ту саму вулицю.
     Швидкість, передача, ручник і поворотники зберігаються. */
  const CITY_N = 8 * B + 106, CITY_S = -CITY_N;
  function findJ(from, dir) {
    for (let y = from; ; y += dir * 60) { let ok = true; for (let d = -100; d <= 160 && ok; d += 20) { const q = y + dir * d; const g = gasAt(q); ok = !inVil(q) && !(g && Math.abs(q - g.y) < 220) && Math.abs(blend(q) - blend(y)) < .01; } if (ok) return y; }
  }
  /* v26: міста стоять у ряд уздовж осі X з кроком CXO (той самий генератор міста, інший район). Між містами k і k+1 лежить траса-сегмент k:
     вона починається за межею міста k (y0) і закінчується біля міста k+1 (y1). Рух на північ із міста k веде в k+1, на південь — у k-1. */
  const CXO = 1200 * B, LEN = 9600, SEGSTEP = 40000;
  const segCache = new Map();
  function segInfo(s) { let o = segCache.get(s); if (!o) { const y0 = findJ(1200 + s * SEGSTEP, 1), y1 = findJ(y0 + LEN, -1); o = { y0, y1 }; segCache.set(s, o); } return o; }
  const CNAMES = ['Дніпровськ', 'Лівобережне', 'Зарічне', 'Сіверськ', 'Покровськ', 'Вишгород', 'Яворів', 'Балта', 'Корсунь', 'Золотоноша', 'Тростянець', 'Ромни'];
  const cityName = k => CNAMES[(((k * 5) % 12) + 12) % 12];
  const cityK = x => Math.round(x / CXO);
  let side = 'n', exitI = 0, seg = 0, menuMode = false; while (!AVV(exitI)) exitI++;
  const junction = () => { const o = segInfo(seg); return side === 'n' ? o.y0 : o.y1; };
  const kNow = () => HWON ? (side === 'n' ? seg : seg + 1) : cityK(S.x);
  const km = m => (m / 1000).toFixed(1) + ' км';
  /* куди й скільки їхати до міста t (лише на трасі) */
  function toward(t) { if (!HWON || menuMode) return null; const o = segInfo(seg); return t > seg ? { north: true, m: Math.max(0, o.y1 - S.y) + (t - seg - 1) * LEN } : { north: false, m: Math.max(0, S.y - o.y0) + (seg - t) * LEN }; }
  function moveTo(x, y, h) {                    /* як tp(), але без скидання керування */
    S.tpN = (S.tpN || 0) + 1; SUR = []; TP = []; STAT.length = 0;
    cars.length = 0; trams.length = 0; peds.length = 0; birds.length = 0; walkers.length = 0; parts.length = 0; DEBRIS.length = 0; moose.length = 0;
    Object.assign(S, { x, y, px: x, py: y, h, ph0: h, inZ: false, ent: null, rb: null, jam: null, pol: null, chk: 0, started: false, ambSp: 0, tLane: 0, tSp: 0, minSp: 99, lim: -1, avLn: undefined, avSide: undefined });
    S.k0 = segKind(x, y); S.dist = dist_(Math.floor(x / B), Math.floor(y / B));
    S.nextSur = S.time + 35; S.nextTow = 0; S.nextAiCrash = S.time + 90; S.nextAcc = S.time + 150; S.nextBrk = S.time + 190; S.nextPol = S.time + 110; S.nextAmb = S.time + 70; S.nextJ = S.time + 60; S.nextJam = S.time + 22;
  }
  /* Машини, що їхали вулицею (або трасою) біля межі, переїжджають разом із гравцем — світ не «перезавантажується» */
  function takeCity(edgeY, i) {
    const out = [], gx = i * B;
    for (const c of cars) {
      if (c.mode !== 'lane' || c.axis !== 'v' || c.cr || c.twk || c.amb || c.cyc || c.sbus || c.ld || c.jam || c.hw || !TY[c.ty]) continue;
      if (Math.abs(c.x - gx) > rwV(i) + 1.5 || Math.abs(c.y - edgeY) > 170) continue;
      out.push({ ty: c.ty, col: c.col, dy: c.y - edgeY, dir: c.dir, v: c.v, agg: c.agg, nosig: c.nosig });
    }
    return out;
  }
  function takeHw(Jref) {
    const out = [];
    for (const c of cars) { if (!c.hw || c.cr || c.twk || !TY[c.ty] || Math.abs(c.y - Jref) > 170) continue; out.push({ ty: c.ty, col: c.col, dy: c.y - Jref, dir: c.dir, v: c.v, agg: c.agg, nosig: c.nosig }); }
    return out;
  }
  function putHw(list, Jref) {
    for (const d of list) {
      const y = Jref + d.dy, x = HX + d.dir * laneLat(1, y);
      if (Math.hypot(x - S.x, y - S.y) < 14 || cars.some(o => Math.hypot(o.x - x, o.y - y) < 12)) continue;
      const c = spawnCar({ ty: d.ty, y, dir: d.dir, ln: 1, k: d.agg ? 1.12 : .95, agg: !!d.agg }); c.col = d.col; c.v = d.v; c.nosig = d.nosig;
    }
  }
  function putCity(list, edgeY, i) {
    for (const d of list) {
      const y = edgeY + d.dy; if (y < CITY_S + 10 || y > CITY_N - 10) continue;
      const L = laneOf('v', d.dir, i, 1), T = TY[d.ty];
      if (Math.hypot(L - S.x, y - S.y) < 14 || cars.some(o => Math.hypot(o.x - L, o.y - y) < 12)) continue;
      cars.push({ ty: d.ty, cyc: false, sbus: false, w: T.w, l: T.l, col: d.col, cv: T.v + Math.random() * 2, x: L, y, h: d.dir > 0 ? 0 : PI, v: d.v, axis: 'v', dir: d.dir, L, ni: i, nj: d.dir > 0 ? Math.ceil(y / B) : Math.floor(y / B), mode: 'lane', plan: pick(), go: false, wt: 0, ln: 1, agg: !!d.agg, nosig: d.nosig });
    }
  }
  function gate() {
    if (!HWON) {
      const north = S.py <= CITY_N && S.y > CITY_N, south = S.py >= CITY_S && S.y < CITY_S;
      if (!north && !south) return;
      const i = Math.round(S.x / B); if (Math.abs(S.x - i * B) > rwV(i) + .5) return;
      const k = cityK(S.x), edge = north ? CITY_N : CITY_S; side = north ? 'n' : 's'; seg = north ? k : k - 1; exitI = i; menuMode = false;
      const h = Math.cos(S.h) >= 0 ? 0 : PI, J = junction(), y = J + (S.y - edge), carry = takeCity(edge, i);
      HWON = true; S.hwRush = false; moveTo(HX + (h ? -1 : 1) * laneLat(1, y), y, h); putHw(carry, J);
      Object.assign(st, { opp: 0, ok: false, ln: undefined, sigT: 0, wrong: 0, hq: 0 }); mNext = S.time + 40; pedT = S.time + 3;
      toast('🛣 Траса до міста «' + cityName(north ? k + 1 : k - 1) + '»: ' + km(LEN) + '. Щоб повернутися — розвернись (карта — P)', 'ok');
    } else {
      const o = segInfo(seg), J = junction(), n = side === 'n', F = n ? o.y1 : o.y0, h = Math.cos(S.h) >= 0 ? 0 : PI;
      if (!menuMode && (n ? S.py <= F && S.y > F : S.py >= F && S.y < F)) {                   /* доїхали до сусіднього міста */
        const nk = n ? seg + 1 : seg, edge = n ? CITY_S : CITY_N, carry = takeHw(F);
        exitI += n ? 1200 : -1200;
        HWON = false; S.hwRush = false; moveTo(laneOf('v', h ? -1 : 1, exitI), edge + (S.y - F), h); putCity(carry, edge, exitI);
        toast('🏙 Ласкаво просимо до міста «' + cityName(nk) + '»', 'ok'); return;
      }
      if (!(n ? S.py >= J && S.y < J : S.py <= J && S.y > J)) return;                        /* розвернувся й повернувся в те саме місто */
      const edge = n ? CITY_N : CITY_S, carry = takeHw(J);
      HWON = false; S.hwRush = false; moveTo(laneOf('v', h ? -1 : 1, exitI), edge + (S.y - J), h); putCity(carry, edge, exitI);
      toast('🏙 Ти повернувся в місто «' + cityName(cityK(S.x)) + '»', 'ok');
    }
  }
  /* таблички-арки на межі міста */
  function arch(x, y, w, face, text, col, key) {
    for (const e of [-1, 1]) box(x + e * (w + .7), y, 0, .35, .35, 0, 6.3, [150, 154, 162]);
    box(x, y, 0, 2 * w + 1.7, .25, 6.05, 6.3, [150, 154, 162]);
    decal(x, y + face * .2, 5.35, Math.min(11, 2 * w), 1.3, 0, face, board(key, text, col), { lit: .6 });
  }
  const citySign = (name, x, y) => bill(x, y, 0, 'hw_c_' + name, 2.6, 3.4, 64, (a, b, k) => { const r = .42 * k, hh = 2.4 * k; X.fillStyle = '#777'; X.fillRect(a - r * .06, b - hh, r * .12, hh); X.fillStyle = '#1565c0'; X.fillRect(a - r * 1.9, b - hh - r * 1.5, r * 3.8, r * 1.5); X.strokeStyle = '#fff'; X.lineWidth = r * .1; X.strokeRect(a - r * 1.8, b - hh - r * 1.4, r * 3.6, r * 1.3); txt('місто', a, b - hh - r * 1.05, r * .38, '#fff'); fitTxt(name, a, b - hh - r * .55, r * .62, '#fff', r * 3.4); });
  function gates(mini) {                       /* без арок: звичайні знаки з назвою міста по обидва боки дороги */
    if (mini) return;
    if (HWON) {
      const o = segInfo(seg), n = side === 'n', pts = [[junction(), n ? seg : seg + 1]]; if (!menuMode) pts.push([n ? o.y1 : o.y0, n ? seg + 1 : seg]);
      for (const [Y, k] of pts) if (Math.abs(Y - CY) < 260) { const e = edge(Y); citySign(cityName(k), HX + e + 1.6, Y); citySign(cityName(k), HX - e - 1.6, Y); }
      return;
    }
    for (const Y of [CITY_N, CITY_S]) {
      if (Math.abs(Y - CY) > 260) continue;
      const c = Math.round(CX / B), nm = cityName(cityK(CX));
      for (let i = c - 2; i <= c + 2; i++) { const w = rwV(i); citySign(nm, i * B + w + 1.8, Y); citySign(nm, i * B - w - 1.8, Y); }
    }
  }
  /* положення авто на карті міста: траса продовжує вулицю, з якої виїхали */
  const toMapY = y => (side === 'n' ? CITY_N : CITY_S) - junction() + y;
  const mapPos = () => HWON ? { x: exitI * B + S.x - HX, y: toMapY(S.y) } : { x: S.x, y: S.y };
  const hwY = (my, s) => { const k = kNow(); return s === 'n' ? my - CITY_N + segInfo(k).y0 : my - CITY_S + segInfo(k - 1).y1; };

  /* ---------- вхід і вихід із меню ситуацій ---------- */
  function go(id) {
    side = 'n'; seg = 0; menuMode = true; HWON = true; STAT.length = 0; peds.length = 0; moose.length = 0; SUR = []; S.hwRush = id === 'hwr';
    const want4 = id === 'hw4' || id === 'hw4n' ? 1 : 0, wantB = id === 'hw4' ? 1 : 0; let y = 0;
    if (id === 'hwv') { for (let s = 3; s < 300; s++) { const v = vilOf(s); if (v) { y = v.y0 - 320; break; } } }
    else for (let z = 3; z < 300 && !y; z++) {
      if (z4(z) !== want4 || want4 && zb(z) !== wantB) continue; const c = z * ZL + TAP + 300; let ok = true;
      for (let d = -80; d <= 700 && ok; d += 40) if (blend(c + d) !== want4 || want4 && bblend(c + d) !== wantB || inVil(c + d) || (!want4 && noOver(c + d)) || gasAt(c + d)) ok = false;
      if (ok) y = c;
    }
    tp(HX + laneLat(1, y), y, 0); STAT.length = 0;
    if (id === 'hwn') { setTime(292, 5); S.wet = 0; } else { setTime(95, 0); S.wet = 0; }
    Object.assign(st, { opp: 0, ok: false, ln: undefined, sigT: 0, hq: 0 }); mNext = S.time + (id === 'hwn' ? 18 : 80); pedT = S.time + 3; S.lim = -1;
    if (id === 'hwt') {
      const t = spawnCar({ ty: 4, y: y + 120, dir: 1, ln: 1, k: .74 });
      for (let n = 1; n <= 3; n++) spawnCar({ ty: TPICK[Math.random() * TPICK.length | 0], y: y + 120 - 28 * n, dir: 1, ln: 1, k: .95 + Math.random() * .15, agg: n === 1 });
      toast('🚛 Фура й колона попереду. Обганяй по зустрічній: пунктир, вільно, лівий поворотник (Q)');
    } else if (id === 'hwn') { spawnMoose(170, 1, true); toast('🦌 Ніч на трасі: вмикай фари (L), не гони — лосі виходять на дорогу'); }
    else if (id === 'hwv') toast('🏘 Попереду село: 50 км/год, пішохідний перехід і камера');
    else if (id === 'hwr') toast('🚗🚛 Година пік на трасі: щільний потік, багато фур. Обганяй лише на пунктирі й коли зустрічна вільна');
    else if (id === 'hw4n') toast('🛣 Чотири смуги без огорожі: посередині лише подвійна суцільна. Не виїжджай на зустрічні! у місто — T → «Центр»');
    else if (id === 'hw4') toast('🛣 Чотири смуги, відбійник посередині. Ліва смуга — для обгону. Назад у місто — розвернись або T → «Центр»');
    else toast('🛣 Двосмугова траса: обгін по зустрічній — лише на пунктирі й з лівим поворотником. у місто — T → «Центр»');
  }
  function leave() { menuMode = false; HWON = false; S.hwRush = false; moose.length = 0; peds.length = 0; S.lim = -1; }

  return { vilPlaces, padAt, LEN, cityName, cityK, kNow, toward, CITY_N, CITY_S, gate, gates, mapPos, hwY, vilAt, gasOf, GS, VS, get exitI() { return exitI; }, get side() { return side; }, get junction() { return junction(); }, HX, blend, bblend, spawnMoose, moose, half, laneLat, inVil, apron, atPump, edge, onRoad, solid, obst, traffic, ai, rules, world, go, leave, hintText, spawnCar, limitAt };
})();

/* =====================================================================
   НЕУМІХИ: криво паркується / раптом їде заднім ходом
   ===================================================================== */
const NB = (() => {
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const h0Of = c => c.axis === 'v' ? (c.dir > 0 ? 0 : PI) : (c.dir > 0 ? PI / 2 : -PI / 2);
  function frame(c) {
    if (c.hw) return { center: HW.HX, sg: c.dir, lat: (c.x - HW.HX) * c.dir, tgt: HW.half(HW.blend(c.y), c.y) + 1.05, lane: HW.laneLat(c.ln, c.y) };
    const idx = c.axis === 'v' ? c.ni : c.nj, sg = c.axis === 'v' ? c.dir : -c.dir, center = idx * B, pos = c.axis === 'v' ? c.x : c.y;
    return { center, sg, lat: (pos - center) * sg, tgt: (isAv(c.axis, idx) ? RA : RW) - 1.85, lane: (c.L - center) * sg, idx };
  }
  function setLat(c, F, l) { const pos = F.center + l * F.sg; if (c.axis === 'v') c.x = pos; else c.y = pos; if (c.hw) c.lat = l; }
  const along = (c, d) => { if (c.axis === 'v') c.y += c.dir * d; else c.x += c.dir * d; };
  const dToCross = c => c.axis === 'v' ? (c.nj * B - c.y) * c.dir : (c.ni * B - c.x) * c.dir;
  function behindGap(c, veh) {
    const s = Math.sin(c.h), co = Math.cos(c.h); let best = { gap: 99, o: null };
    for (const o of veh) { if (o === c) continue; const dx = o.x - c.x, dy = o.y - c.y, f = dx * s + dy * co, r = dx * co - dy * s; if (f < 0 && f > -30 && Math.abs(r) < ((o.w || 1) + c.w) / 2 + .2) { const g = -f - ((o.l || 1) + c.l) / 2; if (g < best.gap) best = { gap: g, o }; } }
    return best;
  }
  function blocked(c, veh, reach) {
    const s = Math.sin(c.h), co = Math.cos(c.h);
    for (const o of veh) { if (o === c) continue; const dx = o.x - c.x, dy = o.y - c.y, f = dx * s + dy * co, r = dx * co - dy * s; if (f > 0 && f < reach && Math.abs(r) < 2.4) return true; }
    return false;
  }
  function roll(c) {
    c.nb = null; if (c.amb || c.cyc || c.sbus || c.twk || c.cr || c.jam || c.trap || !isPass(c.ty)) return;
    const r = Math.random();
    if (c.hw) { if (r < .05) c.nb = 'park'; } else if (r < .06) c.nb = 'park'; else if (r < .12) c.nb = 'rev';
    if (c.nb === 'park') c.nbAt = S.time + 4 + Math.random() * 25;
  }
  function say(c, msg, key, t) { if (Math.hypot(c.x - S.x, c.y - S.y) < 120 && can(key, t)) toast(msg, 'bad'); }
  function step(c, dt, veh) {
    if (c.nb === undefined) roll(c);
    if (!c.nb || c.cr || c.twk || c.mode !== 'lane') return false;
    if (c.nbs === undefined) c.nbs = 'idle';
    return c.nb === 'park' ? parkStep(c, dt, veh) : revStep(c, dt, veh);
  }
  function revStep(c, dt, veh) {
    if (c.nbs === 'idle') {
      const dc = dToCross(c), dx = S.x - c.x, dy = S.y - c.y, s = Math.sin(c.h), co = Math.cos(c.h), f = dx * s + dy * co, r = dx * co - dy * s, stopped = c.v < .3;
      if (c.tL !== undefined || segKind(c.x, c.y) || dc < 8) return false;
      if (!stopped && (dc < 36 || B - dc < 28)) return false;
      if (f < -5.5 && f > -26 && Math.abs(r) < 2.2 && Math.abs(angd(S.h, c.h)) < .6) {
        if (stopped ? (f > -9 && Math.random() < dt * .35) : (c.v < 10 && Math.random() < dt * .5)) { c.nbs = stopped ? 'wait0' : 'brk'; c.nbT = .7; c.blind = Math.random() < .5; c.bd = 0; c.cap = 3 + Math.random() * 4; }
      }
      return false;
    }
    if (c.nbs === 'back' && c.hold > S.time) { c.nbs = 'end'; c.nbT = 1.4; }
    if (c.nbs === 'brk') { c.v = Math.max(0, c.v - 7 * dt); c.brake = true; along(c, c.v * dt); if (c.v < .25) { c.v = 0; c.nbs = 'wait0'; c.nbT = .7; } return true; }
    if (c.nbs === 'wait0') { c.v = 0; c.brake = true; c.nbT -= dt; if (c.nbT <= 0) { c.nbs = 'back'; c.beep = 0; say(c, '🔙 Неумеха почав їхати задом! Сигналь (C) і гальмуй', 'nbr', 10); } return true; }
    if (c.nbs === 'back') {
      c.brake = false; const g = behindGap(c, veh), byPlayer = g.o && g.o.player; let stop = false;
      if (S.horn && Math.hypot(c.x - S.x, c.y - S.y) < 16) { stop = true; c.nbs = 'honk'; toast('✅ Неумеха почув сигнал і зупинився', 'ok'); showQuiz('nbrev'); }
      else if (g.gap < (byPlayer && c.blind && Math.abs(S.speed) < 3 ? -1 : 1) || c.bd > c.cap) stop = true;
      if (stop) { c.v = 0; if (c.nbs === 'back') c.nbs = 'end'; c.nbT = 1; return true; }
      c.v = Math.max(-2.4, c.v - 2.2 * dt); along(c, c.v * dt); c.bd -= c.v * dt;
      c.beep = (c.beep || 0) - dt; if (c.beep <= 0) { c.beep = .7; tone(1050, .12, 'sine', .05 * volAt(c.x, c.y, 60)); }
      return true;
    }
    if (c.nbs === 'end' || c.nbs === 'honk') { c.v = 0; c.brake = true; c.nbT -= dt; if (c.nbT <= 0) { c.nb = null; c.nbs = 'done'; } return true; }
    return false;
  }
  function parkStep(c, dt, veh) {
    const h0 = h0Of(c);
    if (c.nbs === 'idle') {
      if (S.time < c.nbAt) return false;
      const F = frame(c), d = Math.hypot(c.x - S.x, c.y - S.y), f = (c.x - S.x) * Math.sin(S.h) + (c.y - S.y) * Math.cos(S.h);
      if (d < 60 || d > 170 || f < 30) return false;
      if (c.hw) { if (c.ov || c.ln !== 1 || HW.inVil(c.y) || HW.apron(c.x, c.y) || Math.abs(c.lat - F.lane) > .25 || c.v < 8) return false; }
      else { const dc = dToCross(c); if (dc < 55 || B - dc < 40 || c.tL !== undefined || segKind(c.x, c.y) || (isAv(c.axis, F.idx) && c.ln !== 1)) return false; }
      c.nbs = 'in'; c.pAng = .32 + Math.random() * .22; c.lat0 = F.lat; say(c, '🅿 Неумеха криво паркується біля узбіччя — об’їдь із запасом', 'nbp', 14);
      return parkStep(c, dt, veh);
    }
    const F = frame(c);
    if (c.nbs === 'in') {
      let vt = F.lat < F.tgt - .05 ? 3 : 0; if (blocked(c, veh, 9 + c.v * 1.5)) vt = 0;
      c.v += clamp(vt - c.v, -5 * dt, 1.5 * dt); c.brake = c.v < 2.5; along(c, c.v * dt);
      const nl = Math.min(F.tgt, F.lat + (c.hw ? 1.5 : 1.15) * clamp(.25 + c.v / 4, .25, 1) * dt); setLat(c, F, nl);
      c.h = h0 + c.pAng * clamp((nl - c.lat0) / Math.max(.2, F.tgt - c.lat0), 0, 1);
      if (nl >= F.tgt - .01 && c.v < .12) { c.v = 0; c.nbs = 'stay'; c.nbT = 9 + Math.random() * 9; c.hz = true; c.blind = Math.random() < .45; c.brake = false; }
      return true;
    }
    if (c.nbs === 'stay') {
      c.v = 0; c.brake = false; c.nbT -= dt;
      if (c.nbT <= 0) {
        let clear = true;
        if (!c.blind) { const s0 = Math.sin(h0), c0 = Math.cos(h0); for (const o of veh) { if (o === c) continue; const dx = o.x - c.x, dy = o.y - c.y, f0 = dx * s0 + dy * c0, r0 = dx * c0 - dy * s0; if (f0 < 0 && f0 > -45 && Math.abs(r0) < 4.2 && (o.v || 0) > 2) { clear = false; break; } } }
        if (clear) { c.nbs = 'out'; c.hz = false; if (c.blind) say(c, '⚠ Неумеха виїжджає зі стоянки без поворотника!', 'nbo', 10); }
      }
      return true;
    }
    if (c.nbs === 'out') {
      const lane = F.lane; let vt = c.hw ? 20 : 9; if (blocked(c, veh, 6 + c.v * 1.2)) vt = 0;
      c.v += clamp(vt - c.v, -5 * dt, 2.4 * dt); c.brake = false; along(c, c.v * dt);
      const nl = Math.max(lane, F.lat - 1.0 * clamp(.3 + c.v / 4, .3, 1) * dt); setLat(c, F, nl);
      c.h = h0 + c.pAng * clamp((nl - lane) / Math.max(.2, F.tgt - lane), 0, 1);
      if (nl <= lane + .02) { setLat(c, F, lane); c.h = h0; c.nb = null; c.nbs = 'done'; c.hz = false; }
      return true;
    }
    return false;
  }
  return { step };
})();

/* ---------- питання з ПДР до нових ситуацій ---------- */
Object.assign(QZ, {
  overhw: { q: 'Коли дозволено обгін по зустрічній смузі на дорозі з однією смугою в кожному напрямку?', o: ['Коли розмітка пунктирна, зустрічна смуга вільна на всю довжину обгону і подано лівий поворотник', 'Завжди, якщо твоя швидкість вища', 'Лише на підйомі, щоб краще бачити'], a: 0, e: 'Обгін дозволено лише там, де його не заборонено знаками й розміткою, за відсутності зустрічного транспорту на всю довжину обгону й після сигналу лівим поворотником.' },
  moose: { q: 'Вночі на дорогу вийшов лось. Що робити?', o: ['Знизити швидкість, ближнє світло, подати звуковий сигнал, без різких маневрів', 'Увімкнути дальнє й різко звернути вбік', 'Розігнатися й проскочити'], a: 0, e: 'Дикі тварини застигають у світлі фар. Гальмуй плавно, подай сигнал, не звертай різко — зіткнення з лосем дуже небезпечне.' },
  village: { q: 'Яка максимальна швидкість у населеному пункті (у селі)?', o: ['50 км/год', '60 км/год', '90 км/год'], a: 0, e: 'У населених пунктах діє обмеження 50 км/год, якщо знаками не встановлено інше.' },
  highway: { q: 'Яка максимальна швидкість легкового авто поза населеним пунктом на звичайній дорозі?', o: ['90 км/год', '110 км/год', '130 км/год'], a: 0, e: 'Поза населеними пунктами — 90 км/год, на дорогах для автомобілів — 110, на автомагістралях — 130.' },
  nbrev: { q: 'Автомобіль перед вами раптом поїхав назад. Що робити?', o: ['Подати звуковий сигнал і загальмувати, зберігаючи дистанцію', 'Об’їхати його по тротуару', 'Не реагувати — він сам зупиниться'], a: 0, e: 'Попередь водія сигналом, зупинись і не наближайся — він міг тебе не побачити.' }
});

/* =====================================================================
   v21: НЕРІВНОСТІ НА АСФАЛЬТІ — тріщини, латки, шви, люки й невеликі ями
   (і в місті, і на трасі). Ями відчутно б'ють по підвісці.
   ===================================================================== */
const ROADFX = (() => {
  const R = 78, CELL = 10, h = (a, b, c) => hs0(a, b, c);
  function eachRoad(x, y, rad, fn) {
    if (HWON) return fn({ vert: true, c: HX_(), id: 777, hw: true, w: t => HW.half(HW.blend(t)) - .5 });
    const i0 = Math.round((x - rad) / B), i1 = Math.round((x + rad) / B), j0 = Math.round((y - rad) / B), j1 = Math.round((y + rad) / B);
    for (let i = i0; i <= i1; i++) if (fn({ vert: true, c: i * B, id: i * 2, w: () => rwV(i) - .5 })) return true;
    for (let j = j0; j <= j1; j++) if (fn({ vert: false, c: j * B, id: j * 2 + 1, w: () => rwH(j) - .5 })) return true;
    return false;
  }
  const HX_ = () => HW.HX;
  function def(rd, k) {
    const q = h(k, rd.id, 401); if (q > .44) return null;
    const t = k * CELL + h(k, rd.id, 402) * CELL, w = rd.w(t);
    if (rd.hw) { const g = HW.apron ? 0 : 0; if (HW.inVil(t) && h(k, rd.id, 409) > .5) return null; }
    else { const m = ((t % B) + B) % B; if (m < 16 || m > B - 16) return null; }
    let type = q < .15 ? 'crack' : q < .24 ? 'patch' : q < .33 ? 'hole' : q < .38 ? 'seam' : (rd.hw ? 'crack' : 'man');
    const sgn = h(k, rd.id, 403) > .5 ? 1 : -1, j = h(k, rd.id, 404) - .5;
    let lat;
    if (rd.hw) { const ln = HW.blend(t) > .5 && h(k, rd.id, 405) > .5 ? 0 : 1; lat = sgn * (HW.laneLat(ln, t) + j * 1.4); }
    else lat = type === 'seam' ? 0 : sgn * (w * .5 + j * 1.5);
    if (type === 'crack') lat = sgn * Math.abs(h(k, rd.id, 406)) * (w - .6);
    const px = rd.vert ? rd.c + lat : t, py = rd.vert ? t : rd.c + lat;
    if (!rd.hw) { if (nearRB(px, py, RBO + 6) || dirtAt(px, py)) return null; }
    return { type, x: px, y: py, vert: rd.vert, w, sgn, k, key: rd.id + ':' + k, seed: h(k, rd.id, 407), r: .22 + h(k, rd.id, 408) * .2 };
  }
  function spots(x, y, rad, fn) {
    return eachRoad(x, y, rad, rd => {
      const along = rd.vert ? y : x, cross = rd.vert ? x : y; if (Math.abs(cross - rd.c) > rad + 12) return false;
      for (let k = Math.floor((along - rad) / CELL); k <= Math.floor((along + rad) / CELL); k++) { const d = def(rd, k); if (d && fn(d)) return true; }
      return false;
    });
  }
  const sh = n => (n - Math.floor(n));
  function draw() {
    if (S.season === 2) return;
    const wet = Math.min(1, S.wet || 0);
    spots(CX, CY, R, d => {
      if (Math.hypot(d.x - CX, d.y - CY) > R) return false;
      const P = (u, v, z) => d.vert ? [d.x + u, d.y + v, z] : [d.x + v, d.y + u, z];
      const quad = (u0, u1, v0, v1, c, z) => flat([P(u0, v0, z), P(u1, v0, z), P(u1, v1, z), P(u0, v1, z)], c);
      const seg = (a, b, ww, c, z) => { const dx = b[1] - a[1], dy = b[0] - a[0], L = Math.hypot(dx, dy) || 1, nu = dx / L * ww, nv = -dy / L * ww; flat([P(a[0] + nu, a[1] + nv, z), P(b[0] + nu, b[1] + nv, z), P(b[0] - nu, b[1] - nv, z), P(a[0] - nu, a[1] - nv, z)], c); };
      const ring = (r, n, c, z, jit, sd) => flat(Array.from({ length: n }, (_, i) => { const a = i * TAU / n, w = r * (1 - jit + jit * 2 * h(i, sd, 410)); return P(Math.sin(a) * w, Math.cos(a) * w * 1.15, z); }), c);
      const near = Math.hypot(d.x - CX, d.y - CY) < 45;
      if (d.type === 'crack') {
        let u = 0, v = 0, a = (d.seed - .5) * 2.2 + (d.seed > .5 ? 0 : PI); const n = 5 + ((d.seed * 4) | 0), pts = [[u, v]];
        for (let i = 0; i < n; i++) { a += (h(d.k, i, 411) - .5) * 1.1; u += Math.sin(a) * (.9 + h(d.k, i, 412) * .9); v += Math.cos(a) * (.9 + h(d.k, i, 413) * .9); pts.push([u, v]); }
        for (let i = 0; i < n; i++) { seg(pts[i], pts[i + 1], .035 + h(d.k, i, 414) * .035, [24, 24, 28, .8], .041); if (near && i % 2 === 1) { const b2 = [pts[i][0] + (h(d.k, i, 415) - .5) * 1.6, pts[i][1] + (h(d.k, i, 416) - .3) * 1.4]; seg(pts[i], b2, .022, [24, 24, 28, .7], .041); } }
      } else if (d.type === 'patch') {
        const w = 1.2 + d.seed * 1.8, l = 1.6 + h(d.k, 1, 417) * 2.8, dark = h(d.k, 2, 418) > .45, c = dark ? [44, 44, 48] : [92, 92, 96];
        quad(-w / 2, w / 2, -l / 2, l / 2, c, .04);
        for (const [u0, u1, v0, v1] of [[-w / 2, w / 2, -l / 2, -l / 2 + .07], [-w / 2, w / 2, l / 2 - .07, l / 2], [-w / 2, -w / 2 + .07, -l / 2, l / 2], [w / 2 - .07, w / 2, -l / 2, l / 2]]) quad(u0, u1, v0, v1, [22, 22, 26, .75], .042);
        if (near) for (let i = 0; i < 5; i++) { const u = (h(d.k, i, 419) - .5) * w * .8, v = (h(d.k, i, 420) - .5) * l * .8; quad(u, u + .09, v, v + .09, dark ? [66, 66, 70] : [60, 60, 64], .043); }
      } else if (d.type === 'hole') {
        const r = d.r, c0 = wet > .3 ? [46, 56, 72] : [18, 18, 22];
        ring(r * 1.55, 10, [34, 34, 38, .55], .0405, .25, 1); ring(r * 1.25, 10, [78, 78, 82], .042, .22, 2); ring(r, 10, c0, .044, .25, 3); ring(r * .55, 9, wet > .3 ? [74, 92, 112] : [6, 6, 9], .0455, .3, 4);
        if (near) for (let i = 0; i < 6; i++) { const a = h(d.k, i, 421) * TAU, rr = r * (1.5 + h(d.k, i, 422) * .9); quad(Math.sin(a) * rr, Math.sin(a) * rr + .07, Math.cos(a) * rr, Math.cos(a) * rr + .06, [92, 92, 96], .043); }
      } else if (d.type === 'seam') {
        const u0 = .3 * d.sgn, u1 = (d.w - .3) * d.sgn, n = 9;
        for (let i = 0; i < n; i++) { const a = u0 + (u1 - u0) * i / n, b = u0 + (u1 - u0) * (i + 1) / n; seg([a, Math.sin(i * .9 + d.seed * 6) * .12], [b, Math.sin((i + 1) * .9 + d.seed * 6) * .12], .05, [22, 22, 26, .85], .041); }
      } else {                                                    /* люк */
        ring(.5, 14, [38, 38, 42], .0405, 0, 5); ring(.4, 14, [92, 88, 80], .042, 0, 6);
        seg([-.34, 0], [.34, 0], .03, [58, 55, 50], .043); seg([0, -.34], [0, .34], .03, [58, 55, 50], .043); seg([-.24, -.24], [.24, .24], .028, [58, 55, 50], .043); seg([-.24, .24], [.24, -.24], .028, [58, 55, 50], .043);
      }
      return false;
    });
  }
  function step(dt, sp) {
    if (S.season === 2 || sp < 12) return;
    for (const c of corners(PL())) if (spots(c[0], c[1], 1.4, d => {
      if (d.type !== 'hole' || Math.hypot(c[0] - d.x, c[1] - d.y) > d.r * 1.15 + .12) return false;
      if (S.holeId === d.key && S.time - (S.holeT || 0) < 1.5) return false;
      S.holeId = d.key; S.holeT = S.time; S.shake = Math.max(S.shake, Math.min(.5, .1 + sp / 220)); S.speed *= sp > 60 ? .965 : .985; thud();
      if (sp > 95 && can('potd', 10)) { hurt(1.5); toast('💥 Яма на великій швидкості! Підвіска постраждала', 'bad'); } else if (can('pot', 40)) toast('🕳 Яма на дорозі: об’їжджай або зменш швидкість');
      return true;
    })) break;
  }
  return { draw, step, spots };
})();

/* =====================================================================
   v28: АЗС — машини заїжджають заправлятися (місто й траса)
   Авто, що їде правою смугою повз АЗС, із певною імовірністю з'їжджає на неї, зупиняється біля колонки,
   водій виходить і заправляє авто, потім авто чекає просвіту й вливається назад у потік.
   Поки авто на АЗС, ним керує цей модуль (c.gs), інакше — звичайний ШІ.
   ===================================================================== */
const GAS = (() => {
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const STN = new Map();
  const XA = (s, d) => s.ex + s.nx * d, YA = (s, a) => s.ay + s.fy * a;
  function mk(key, hw, ex, nx, ay, fy, i, j) {
    let s = STN.get(key); if (s) return s;
    const geo = hw ? GSG.hw : GSG.city;
    s = { key, hw, ex, nx, ay, fy, geo, i, j, A: geo.slots.map(() => null), B: geo.slots.map(() => null), seedT: 0 };
    STN.set(key, s); return s;
  }
  function stnOf(c) {
    if (c.hw) {
      const g = HW.gasOf(Math.floor(c.y / HW.GS)); if (!g) return null;
      const side = c.dir; return mk('h' + side + ':' + Math.round(g.y), true, HW.HX + side * HW.edge(g.y), side, g.y, side);
    }
    if (c.axis !== 'v' || c.dir !== -1) return null;
    const i = c.ni, j = c.nj; if (!(hs(i, j, 7) > .82) || tunAt(i, j) || hs(i, j, 9) > .93) return null;
    return mk('c' + i + ',' + j, false, i * B - RW, -1, j * B + GS_RY, -1, i, j);
  }
  function drop(c) {
    const q = c.gs; if (q) { for (const arr of [q.s.A, q.s.B]) for (let k = 0; k < arr.length; k++) if (arr[k] === c) arr[k] = null; }
    c.gs = null; c.gsDone = true; c.bl = null;
  }
  function eligible(c) {
    if (c.amb || c.cyc || c.sbus || c.twk || c.cr || c.jam || c.trap || c.nb !== null || c.mode !== 'lane' || !isPass(c.ty)) return false;
    if (c.hw) return c.ln === 1 && !c.ov && !HW.inVil(c.y) && Math.abs(c.lat - HW.laneLat(1, c.y)) < .4;
    return c.tL === undefined && c.panic === undefined && !(c.hold > S.time);
  }
  function consider(c) {
    if (c.gsDone || c.gs || c.yd) return false;
    if (c.gsR === undefined) c.gsR = Math.random() < (c.hw ? .3 : .22);
    if (!c.gsR || !eligible(c)) return false;
    const s = stnOf(c); if (!s) return false;
    const g = s.geo, a = (c.y - s.ay) * s.fy;
    if (a < g.aIn0 - g.look || a > g.aIn0 - 6) return false;
    const pa = (S.y - s.ay) * s.fy, pd = (S.x - s.ex) * s.nx;
    if (pa > g.aIn1 - 6 && pa < g.slots[g.slots.length - 1] + 4 && Math.abs(pd - g.dA) < 2.2) return false;      /* гравець стоїть у смузі заправки */
    let k = -1; for (let q = 0; q < s.A.length; q++) { if (s.A[q]) break; k = q; }
    if (k < 0) return false;
    const d0 = (c.x - s.ex) * s.nx;
    s.A[k] = c; c.gs = { s, k, lane: 'A', ph: 'app', a, d: d0, d0, tF: 0, slope: 0, stuck: 0, wait: 0, go: false };
    return true;
  }
  function mergeClear(c, q, veh) {
    const s = q.s;
    for (const o of veh) {
      if (o === c || o.ped || o.h === undefined || Math.cos(o.h - c.h) < .3) continue;
      const od = (o.x - s.ex) * s.nx, oa = (o.y - s.ay) * s.fy;
      if (Math.abs(od - q.d0) > 2.6) continue;
      const gap = q.a - oa;
      if (gap > 0 ? gap < 12 + Math.max(0, (o.v || 0) - c.v) * 2.6 : -gap < 9) return false;
    }
    return true;
  }
  function step(c, dt, veh) {
    let q = c.gs;
    if (!q && !consider(c)) return false;
    q = c.gs;
    if (c.cr || c.twk || c.gone) { drop(c); return false; }
    const s = q.s, g = s.geo, isB = q.lane === 'B', lane = isB ? g.dB : g.dA, slotA = g.slots[q.k];
    const out0 = g.aOut0 + (isB ? 4 : 0), out1 = g.aOut1 + (isB ? 12 : 0);
    if (q.ph === 'app' && q.stuck > 18) { drop(c); return false; }
    if (q.ph === 'in' && q.stuck > 25) { q.ph = 'out'; q.go = true; (isB ? s.B : s.A)[q.k] = null; }
    const cruise = c.hw ? Math.max(10, HW.limitAt(c.y) / 3.6 * (c.k || 1)) : (c.cv || 12);
    let vt = 0;
    if (q.ph === 'fill') {
      c.v = 0; c.brake = false; c.bl = null; q.tF -= dt;
      if (q.tF <= 0) { q.ph = 'out'; q.go = false; q.wait = 0; (isB ? s.B : s.A)[q.k] = null; }
      return true;
    }
    const comf = 2.8;
    if (q.ph === 'app' || q.ph === 'in') {
      c.bl = 'R';
      const dStop = slotA - q.a;
      vt = Math.min(cruise, q.a < g.aIn0 ? Math.sqrt(g.vR * g.vR + 2 * comf * (g.aIn0 - q.a)) : q.a < g.aIn1 ? g.vR : g.vF, Math.sqrt(2 * comf * Math.max(0, dStop)) + .15);
      if (q.ph === 'app' && q.a >= g.aIn0) q.ph = 'in';
    } else {
      vt = Math.min(cruise * .85, c.hw ? 16 : 8);
      if (!q.go) {
        const need = out0 - 6;
        if (q.a >= need && mergeClear(c, q, veh)) q.go = true;
        else if (q.a >= need - 2) { vt = Math.min(vt, Math.sqrt(2 * comf * Math.max(0, out0 - .5 - q.a))); if (c.v < .3) { q.wait += dt; if (q.wait > 20) q.go = true; } }
        if (!q.go && q.a >= out0 - .5) vt = 0;
      }
      c.bl = q.a > out0 - 4 ? 'L' : null;
    }
    const fx = Math.sin(c.h), fyy = Math.cos(c.h), rx = Math.cos(c.h), ry = -Math.sin(c.h), reach = 7 + c.v * 1.6;
    for (const o of veh) {
      if (o === c) continue;
      const dx = o.x - c.x, dy = o.y - c.y, f = dx * fx + dy * fyy, r = dx * rx + dy * ry;
      if (f <= 0 || f > reach || Math.abs(r) > ((c.w || 1.8) + (o.w || 1.8)) / 2 + .5) continue;
      if (o.h !== undefined && !o.ped && Math.cos(o.h - c.h) < -.5) continue;
      const gap = Math.max(0, f - ((c.l || 4.5) + (o.l || 4.5)) / 2 - 2);
      vt = Math.min(vt, Math.sqrt(2 * 3 * gap), (o.v || 0) + gap * .6);
    }
    c.v += clamp(vt - c.v, -5 * dt, 2.4 * dt); if (c.v < 0) c.v = 0;
    c.brake = vt < c.v - .2 || c.v < .3;
    q.stuck = c.v < .15 ? q.stuck + dt : 0;
    const dv = c.v * dt; q.a += dv;
    let dT = lane;
    if (q.ph === 'app' || q.ph === 'in') dT = q.a <= g.aIn0 ? q.d0 : q.a >= g.aIn1 ? lane : q.d0 + (lane - q.d0) * gsSm((q.a - g.aIn0) / (g.aIn1 - g.aIn0));
    else dT = !q.go && q.a < out0 ? lane : q.a >= out1 ? q.d0 : lane + (q.d0 - lane) * gsSm((q.a - out0) / (out1 - out0));
    const mv = 3.2 * dv + .01, nd = q.d + clamp(dT - q.d, -mv, mv);
    if (dv > 1e-4) q.slope += ((nd - q.d) / dv - q.slope) * Math.min(1, dt * 8);
    q.d = nd;
    if (q.ph === 'in' && Math.abs(q.a - slotA) < .25 && c.v < .35 && Math.abs(q.d - lane) < .15) {
      q.a = slotA; q.d = lane; q.ph = 'fill'; q.tF = (c.hw ? 8 : 6) + Math.random() * (c.hw ? 10 : 7); q.slope = 0; c.v = 0;
    }
    c.x = XA(s, q.d); c.y = YA(s, q.a);
    c.h += angd(Math.atan2(s.nx * q.slope, s.fy), c.h) * Math.min(1, dt * 10);
    if (q.ph === 'out' && q.a >= out1 && Math.abs(q.d - q.d0) < .1) {
      if (c.hw) { c.lat = HW.laneLat(c.ln, c.y); c.x = HW.HX + c.dir * c.lat; c.h = c.dir > 0 ? 0 : PI; }
      else { c.x = c.L; c.h = PI; }
      drop(c);
    }
    return true;
  }
  /* водій біля колонки й шланг — малюється разом з авто */
  function drawCars() {
    for (const c of cars) {
      const q = c.gs; if (!q || q.ph !== 'fill' || Math.hypot(c.x - CX, c.y - CY) > 90) continue;
      const s = q.s, g = s.geo, isB = q.lane === 'B', a = g.slots[q.k], dc = isB ? g.dB : g.dA, side = isB ? -1 : 1;
      pedB3({ k: 0, col: ['#c0392b', '#2980b9', '#27ae60', '#8e44ad', '#d68910'][(q.k * 2 + (isB ? 1 : 0) + (s.key.length)) % 5], ph: 0 }, XA(s, dc + side * 1.5), YA(s, a + .6));
      const x0 = XA(s, g.dI - side * .3), y0 = YA(s, a - 2), x1 = XA(s, dc + side * .95), y1 = YA(s, a - 1.7), L = Math.hypot(x1 - x0, y1 - y0);
      box((x0 + x1) / 2, (y0 + y1) / 2, Math.atan2(x1 - x0, y1 - y0), .07, L, .9, .97, [24, 24, 28]);
    }
  }
  /* «постійні клієнти»: коли АЗС поза полем зору, на ній уже можуть стояти авто, що заправляються */
  function spawnAt(s, lane, k) {
    const g = s.geo, arr = lane === 'B' ? s.B : s.A; if (arr[k]) return false;
    const a = g.slots[k], d = lane === 'B' ? g.dB : g.dA, x = XA(s, d), y = YA(s, a);
    if (!spawnOk(x, y) || cars.some(o => Math.hypot(o.x - x, o.y - y) < 6)) return false;
    const ty = TPICK[Math.random() * TPICK.length | 0]; if (!isPass(ty)) return false;
    let c, d0;
    if (s.hw) { c = HW.spawnCar({ ty, y, dir: s.fy, ln: 1, k: .9, agg: false }); d0 = HW.laneLat(1, y) - HW.edge(y); c.h = s.fy > 0 ? 0 : PI; }
    else { const T = TY[ty]; c = { ty, cyc: false, sbus: false, w: T.w, l: T.l, col: COLS[Math.random() * COLS.length | 0], cv: T.v + Math.random() * 2, x, y, h: PI, axis: 'v', dir: -1, L: s.i * B - LN, ni: s.i, nj: s.j, mode: 'lane', plan: pick(), go: false, wt: 0, ln: 1, agg: false, nosig: Math.random() < .25 }; cars.push(c); d0 = (c.L - s.ex) * s.nx; }
    c.x = x; c.y = y; c.v = 0; c.nb = null; c.gsR = true;
    c.gs = { s, k, lane, ph: 'fill', a, d, d0, tF: 3 + Math.random() * 9, slope: 0, stuck: 0, wait: 0, go: false };
    arr[k] = c; return true;
  }
  function seed(s) {
    s.seedT = S.time + 150; if (Math.random() > .75) return;
    const n = s.A.length;
    if (Math.random() < .85) spawnAt(s, 'A', n - 1);
    for (let k = n - 2; k >= 0 && Math.random() < (s.hw ? .55 : .4); k--) spawnAt(s, 'A', k);
    if (s.hw) for (let k = 0; k < n; k++) if (Math.random() < .4) spawnAt(s, 'B', k);
  }
  let tk = 0;
  function tick(dt) {
    tk -= dt; if (tk > 0) return; tk = .7;
    if (typeof EX !== 'undefined' && EX) return;
    for (const s of STN.values()) for (const arr of [s.A, s.B]) for (let k = 0; k < arr.length; k++) { const o = arr[k]; if (o && (o.gone || !o.gs || o.gs.s !== s)) arr[k] = null; }
    if (HWON) {
      const s0 = Math.floor(S.y / HW.GS);
      for (let si = s0 - 1; si <= s0 + 1; si++) { const g = HW.gasOf(si); if (!g) continue; for (const side of [-1, 1]) { const s = mk('h' + side + ':' + Math.round(g.y), true, HW.HX + side * HW.edge(g.y), side, g.y, side); if (s.seedT <= S.time && Math.hypot(HW.HX + side * 20 - S.x, g.y - S.y) < 330 && Math.hypot(HW.HX + side * 20 - S.x, g.y - S.y) > 280) seed(s); } }
    } else {
      const ci = Math.round(S.x / B), cj = Math.round(S.y / B);
      for (let i = ci - 3; i <= ci + 3; i++) for (let j = cj - 3; j <= cj + 3; j++) {
        if (!(hs(i, j, 7) > .82) || tunAt(i, j) || hs(i, j, 9) > .93) continue;
        const s = mk('c' + i + ',' + j, false, i * B - RW, -1, j * B + GS_RY, -1, i, j), d = Math.hypot(s.ex - 6 - S.x, s.ay - S.y);
        if (s.seedT <= S.time && d > 275 && d < 335) seed(s);
      }
    }
  }
  return { step, tick, drawCars, drop };
})();

/* =====================================================================
   v29: машини з потоку заїжджають у двори багатоповерхівок, паркуються біля будинків, потім виїжджають заднім ходом і назад на вулицю
   ===================================================================== */
const YV = (() => {
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, RL = 17.4;
  const tvOf = n => [n[0] ? 0 : 1, n[0] ? 1 : 0];
  const P = (Y, q, depth, along) => { const n = SIDES4[q], t = tvOf(n); return [Y.mx + n[0] * depth + t[0] * along, Y.my + n[1] * depth + t[1] * along]; };
  const fOf = q => { const n = SIDES4[q]; return [-n[1], n[0]]; };
  const tauOf = q => { const f = fOf(q), t = tvOf(SIDES4[q]); return f[0] * t[0] + f[1] * t[1]; };
  const sideIdx = v => SIDES4.findIndex(n => n[0] === v[0] && n[1] === v[1]);
  /* проходить кільцем від (q,a) до підхідної точки перед (qg,ag) */
  function walkRing(Y, q, a, qg, ag, d) {
    const pts = [];
    for (let n = 0; n < 6; n++) {
      const t = tauOf(q);
      if (q === qg && (ag - a) * t >= d) { pts.push(P(Y, q, RL, ag - d * t)); return { pts, q, a: ag - d * t }; }
      const f = fOf(q), n_ = SIDES4[q], C = P(Y, q, RL, t * RL), q2 = sideIdx(f), f2 = fOf(q2), t2 = tauOf(q2);
      pts.push([C[0] - 2.4 * f[0], C[1] - 2.4 * f[1]], [C[0] - .8 * f[0] + .8 * f2[0], C[1] - .8 * f[1] + .8 * f2[1]], [C[0] + 2.4 * f2[0], C[1] + 2.4 * f2[1]]);
      q = q2; a = RL * (n_[0] * tvOf(SIDES4[q2])[0] + n_[1] * tvOf(SIDES4[q2])[1]) + t2 * 2.4;
    }
    return { pts, q, a };
  }
  const mkPath = pts => { const cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); return { pts, cum, len: cum[cum.length - 1] }; };
  function at(path, s) {
    s = clamp(s, 0, path.len); let k = 1; while (k < path.pts.length - 1 && path.cum[k] < s) k++;
    const a = path.pts[k - 1], b = path.pts[k], seg = path.cum[k] - path.cum[k - 1] || 1, t = (s - path.cum[k - 1]) / seg;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])];
  }
  function laneHead(c) { return c.axis === 'v' ? (c.dir > 0 ? 0 : PI) : (c.dir > 0 ? PI / 2 : -PI / 2); }
  function pickBay(Y, i, j, veh) {
    const list = [];
    for (let q = 0; q < 4; q++) for (const e of [-1, 1]) for (let k = 0; k < 8; k++) {
      if (hs(i * 31 + q * 4 + (e > 0 ? 2 : 0), j * 17 + k, 192) >= .45 || Y.occ && Y.occ.has(q + '_' + e + '_' + k)) continue;
      const p = P(Y, q, 23.2, e * 15 + (k - 3.5) * 2.6); if (veh.some(o => o.player && Math.hypot(o.x - p[0], o.y - p[1]) < 5)) continue;
      const a = e * 15 + (k - 3.5) * 2.6, w = a * tauOf(q); if (w < -7.8 || w > 12.4) continue;   /* лише кишені, до яких зручно під'їхати й з яких зручно виїхати */
      list.push({ q, e, k, a });
    }
    return list.length ? list[Math.random() * list.length | 0] : null;
  }
  function consider(c, veh) {
    if (c.ydDone || c.yd || c.gs) return false;
    if (c.ydR === undefined) c.ydR = Math.random() < .14;
    if (!c.ydR || c.amb || c.cyc || c.sbus || c.twk || c.cr || c.jam || c.trap || c.nb !== null || c.mode !== 'lane' || !isPass(c.ty) || c.tL !== undefined || c.panic !== undefined || (typeof EX !== 'undefined' && EX)) return false;
    const v = c.axis === 'v', i = v ? (c.dir > 0 ? c.ni : c.ni - 1) : (c.dir > 0 ? c.ni - 1 : c.ni), j = c.dir > 0 ? c.nj - 1 : c.nj, need = v ? (c.dir > 0 ? 0 : 1) : (c.dir < 0 ? 2 : 3);
    const Y = yardInfo(i, j); if (!Y || Y.side !== need) return false;
    const n = SIDES4[need], t = tvOf(n), sg = (n[1] * t[0] - n[0] * t[1]), u = ((c.x - Y.mx) * t[0] + (c.y - Y.my) * t[1]) * sg;
    if (u < -55 || u > -36) return false;
    const bay = pickBay(Y, i, j, veh); if (!bay) return false;
    Y.occ = Y.occ || new Set(); Y.occ.add(bay.q + '_' + bay.e + '_' + bay.k);
    c.yd = { Y, i, j, bay, n, t, sg, ph: 'app', s: 0, path: null, tP: 0, stuck: 0, wait: 0, go: false, hold: 0, hFix: c.h };
    return true;
  }
  function inPath(Y, bay, sg, n) {
    const st = Y.side, U = (d, u) => P(Y, st, d, u * sg), ts = tauOf(st);
    const pts = [U(56.5, -30), U(56.5, -14), U(55.8, -9), U(53.8, -5.2), U(50.8, -2.4), U(47.5, -.6), U(44, 0), U(30, 0), U(24, 0), P(Y, st, 22, 0 * ts), P(Y, st, 19.6, .6 * ts), P(Y, st, 18.1, 1.8 * ts), P(Y, st, RL, 3.4 * ts)];
    const w = walkRing(Y, st, 3.4 * ts, bay.q, bay.a, 7.2), t = tauOf(bay.q);
    pts.push(...w.pts, P(Y, bay.q, 18.3, bay.a - 5.2 * t), P(Y, bay.q, 20.1, bay.a - 3 * t), P(Y, bay.q, 22.1, bay.a - 1 * t), P(Y, bay.q, 23.5, bay.a));
    return mkPath(pts);
  }
  function outPath(Y, bay, sg) {
    const st = Y.side, U = (d, u) => P(Y, st, d, u * sg), t = tauOf(bay.q), ts = tauOf(st);
    const pts = [P(Y, bay.q, 19.2, bay.a), P(Y, bay.q, 18.7, bay.a + 1 * t), P(Y, bay.q, 17.9, bay.a + 2.4 * t), P(Y, bay.q, RL, bay.a + 4 * t)];
    const w = walkRing(Y, bay.q, bay.a + 4 * t, st, 0, 7.5);
    pts.push(...w.pts, P(Y, st, 18.4, -5.6 * ts), P(Y, st, 20.6, -3.4 * ts), P(Y, st, 23.2, -1.6 * ts), P(Y, st, 26, -.4 * ts), U(30, 0), U(44, 0));
    const hold = mkPath(pts).len;
    pts.push(U(47.5, .6), U(50.8, 2.4), U(53.8, 5.2), U(55.8, 9), U(56.5, 14), U(56.5, 30));
    const p = mkPath(pts); p.hold = hold; return p;
  }
  function mergeClear(c, y, veh) {
    const Y = y.Y, n = y.n, t = y.t;
    for (const o of veh) {
      if (o === c || o.ped || o.h === undefined) continue;
      const dep = (o.x - Y.mx) * n[0] + (o.y - Y.my) * n[1], u = ((o.x - Y.mx) * t[0] + (o.y - Y.my) * t[1]) * y.sg;
      if (Math.abs(dep - 56.5) > 2.8 || Math.cos(o.h - laneHead(c)) < .3) continue;
      if (u < 12 + Math.max(0, o.v || 0) * 2.4 && u > -(10 + Math.max(0, (o.v || 0) - 4) * 2.4)) return false;
    }
    return true;
  }
  function step(c, dt, veh) {
    let y = c.yd;
    if (!y && !consider(c, veh)) return false;
    y = c.yd;
    if (c.cr || c.twk || c.gone) { release(c); return false; }
    const Y = y.Y, bay = y.bay, comf = 2.6;
    let vt = 0, dirn = 1;
    if (y.ph === 'app') {
      const n = y.n, t = y.t, st = Y.side, u0 = P(Y, st, 56.5, -30 * y.sg), f = [n[1], -n[0]], dist = (u0[0] - c.x) * f[0] + (u0[1] - c.y) * f[1];
      c.bl = 'R'; vt = Math.min(c.cv || 12, Math.sqrt(36 + 2 * comf * Math.max(0, dist)));
      if (dist <= .1) { y.ph = 'in'; y.path = inPath(Y, bay, y.sg, n); y.s = 0; c.x = u0[0]; c.y = u0[1]; }
    } else if (y.ph === 'in') {
      c.bl = 'R'; const left = y.path.len - y.s;
      vt = Math.min(y.s < 18 ? 6 : y.s < 50 ? 5 : 4.5, Math.sqrt(2 * comf * Math.max(0, left)) + .25);
    } else if (y.ph === 'park') {
      c.v = 0; c.brake = true; c.bl = null; y.tP -= dt;
      if (y.tP <= 0) { const bp = P(Y, bay.q, 23.5, bay.a); const n = SIDES4[bay.q]; if (!veh.some(o => !o.ped && o !== c && Math.hypot(o.x - (bp[0] - n[0] * 5), o.y - (bp[1] - n[1] * 5)) < 3.2)) { y.ph = 'rev'; y.s = 0; y.rp = mkPath([P(Y, bay.q, 23.5, bay.a), P(Y, bay.q, 19.2, bay.a)]); y.hFix = c.h; } }
      return true;
    } else if (y.ph === 'rev') { vt = 1.9; dirn = 1; c.bl = null; }
    else {   /* out */
      const left = y.path.len - y.s; vt = y.s < y.path.hold ? 5.5 : 8; c.bl = y.s > y.path.hold - 12 ? 'R' : null;
      if (!y.go) {
        if (y.s >= y.path.hold - 14 && mergeClear(c, y, veh)) y.go = true;
        else if (y.s >= y.path.hold - 14) { vt = Math.min(vt, Math.sqrt(2 * comf * Math.max(0, y.path.hold - .3 - y.s))); if (c.v < .3) { y.wait += dt; if (y.wait > 18) y.go = true; } }
        if (!y.go && y.s >= y.path.hold - .3) vt = 0;
      }
    }
    const fx = Math.sin(c.h) * (y.ph === 'rev' ? -1 : 1), fy = Math.cos(c.h) * (y.ph === 'rev' ? -1 : 1), rx = fy, ry = -fx, reach = 6 + c.v * 1.5;
    for (const o of veh) {
      if (o === c) continue; const dx = o.x - c.x, dy = o.y - c.y, f = dx * fx + dy * fy, r = dx * rx + dy * ry;
      if (f <= 0 || f > reach || Math.abs(r) > ((c.w || 1.8) + (o.w || 1.8)) / 2 + .4) continue;
      if (y.ph !== 'app' && o.h !== undefined && !o.ped && Math.cos(o.h - c.h) < -.5 && y.ph !== 'rev') continue;
      const gap = Math.max(0, f - ((c.l || 4.5) + (o.l || 4.5)) / 2 - 1.6);
      vt = Math.min(vt, Math.sqrt(2 * 3 * gap), (o.v || 0) + gap * .6);
    }
    c.v += clamp(vt - c.v, -5 * dt, 2.2 * dt); if (c.v < 0) c.v = 0;
    c.brake = vt < c.v - .2 || c.v < .3; y.stuck = c.v < .15 ? y.stuck + dt : 0;
    if (y.stuck > 45) { c.stk = 99; }
    const dv = c.v * dt;
    if (y.ph === 'app') { const f = [y.n[1], -y.n[0]]; c.x += f[0] * dv; c.y += f[1] * dv; c.h += angd(laneHead(c), c.h) * Math.min(1, dt * 8); return true; }
    if (y.ph === 'rev') {
      y.s += dv; const p = at(y.rp, y.s); c.x = p[0]; c.y = p[1]; c.h = y.hFix;
      if (y.s >= y.rp.len - .05) { y.ph = 'out'; y.path = outPath(Y, bay, y.sg); y.s = 0; y.go = false; y.wait = 0; if (Y.occ) Y.occ.delete(bay.q + '_' + bay.e + '_' + bay.k); }
      return true;
    }
    y.s += dv; const p = at(y.path, y.s), la = at(y.path, y.s + 1.2);
    c.x = p[0]; c.y = p[1]; c.h += angd(la[2], c.h) * Math.min(1, dt * (y.ph === 'out' && y.s < 14 ? 3 : 7));
    if (y.ph === 'in' && y.s >= y.path.len - .12 && c.v < .4) { y.ph = 'park'; y.tP = 14 + Math.random() * 30; c.v = 0; c.h = Math.atan2(SIDES4[bay.q][0], SIDES4[bay.q][1]); }
    if (y.ph === 'out' && y.s >= y.path.len - .05) {
      if (c.axis === 'v') c.x = c.L; else c.y = c.L; c.h = laneHead(c); release(c); return true;
    }
    return true;
  }
  function release(c) { const y = c.yd; if (y && y.Y.occ) y.Y.occ.delete(y.bay.q + '_' + y.bay.e + '_' + y.bay.k); c.yd = null; c.ydDone = true; c.bl = null; }
  return { step };
})();
