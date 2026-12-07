'use strict';
let HWON = false;   /* v21: гравець на трасі (highway.js) */
let ZO = 0;   /* зсув по висоті для box(): авто на платформі евакуатора */
const $ = id => document.getElementById(id), sc = $('scene'), g = sc.getContext('2d');
const B = 120, RW = 7, LN = 3.5, SL = 13, TAU = Math.PI * 2, PI = Math.PI;
const S = { mode: 'auto', ag: 'D', on: false, run: false, paused: false, x: LN, y: -70, h: 0, px: LN, py: -70, speed: 0, steer: 0, rpm: 0, gear: 0, clutch: 0, hb: false, belt: false, sL: false, sR: false, haz: false, lights: false, wipers: false, horn: false, score: 100, time: 0, blink: 0, shake: 0, flash: 0, lastL: -99, tSp: 0, tLane: 0, minSp: 99, inZ: false, ent: null };
const keys = {}, cars = [], parts = [], peds = [], cd = {}, done = {};
const CARS = [{ n: 'Мала', ty: 1, col: [60, 140, 220], acc: 1.3, w: 1.65, l: 3.6, wb: 2.4, st: .75, fuel: 35, cons: .8, ch: 1.1 }, { n: 'Седан', ty: 0, col: [200, 60, 60], acc: 1, w: 1.8, l: 4.5, wb: 2.7, st: .6, fuel: 50, cons: 1, ch: 1.2 }, { n: 'Джип', ty: 2, col: [60, 90, 60], acc: .8, w: 1.95, l: 4.7, wb: 2.9, st: .5, fuel: 70, cons: 1.5, ch: 1.5 },
  { n: 'Спорткар', ty: 16, col: [210, 30, 30], acc: 1.7, w: 1.9, l: 4.4, wb: 2.6, st: .55, fuel: 55, cons: 1.9, ch: .95 },
  { n: 'Кросовер', ty: 15, col: [40, 90, 160], acc: 1, w: 1.9, l: 4.6, wb: 2.75, st: .55, fuel: 60, cons: 1.3, ch: 1.35 },
  { n: 'Пікап', ty: 14, col: [70, 75, 80], acc: .9, w: 2, l: 5.3, wb: 3.2, st: .5, fuel: 80, cons: 1.7, ch: 1.55 },
  { n: 'Класика', ty: 19, col: [200, 190, 160], acc: .75, w: 1.62, l: 4.1, wb: 2.45, st: .65, fuel: 39, cons: .9, ch: 1.15 }];
const CARS0 = CARS.map(q => q.col);
Object.assign(S, { car: CARS[1], fuel: 50, high: false, dazzle: 0, nextAmb: 50, nextJ: 60, nextP: 1, ambSp: 0, lim: 50 });
Object.assign(S, { free: false, fh: -99, view: 0, dmg: 0, season: 0, revT: -99, nextAcc: 100, nextBrk: 70, nextPol: 140, pol: null, lastFine: 0, lph: false, k0: null });
const trams = [], birds = [], STAT = []; let TP = [];
const TUN0 = 22, TUN1 = 98;
/* ---------- v10: проспекти на 4 смуги ---------- */
const RA = 10, LIN = 2.6, LOUT = 7.2, LDIV = 4.9;          /* напівширина проспекту, центри внутрішньої/зовнішньої смуг, лінія між смугами */
const AVV = i => ((i % 4) + 4) % 4 === 2, AVH = j => ((j % 4) + 4) % 4 === 1;
const rwV = i => AVV(i) ? RA : RW, rwH = j => AVH(j) ? RA : RW;
const isAv = (ax, idx) => ax === 'v' ? AVV(idx) : AVH(idx);
const armW = (i, j, ax) => ax === 'v' ? rwV(i) : rwH(j), crossW = (i, j, ax) => ax === 'v' ? rwH(j) : rwV(i);
const slOf = (i, j, ax) => crossW(i, j, ax) > RW ? SL + 3 : SL;
const FV = new Set([1, 7, 9, 22, 31, 50, 60, 80, 207]);   /* об'єкти біля звичайних вулиць, яких немає на проспектах */
const hs0 = (a, b, c = 0) => { const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return n - Math.floor(n); };
/* ---------- v14: річка через усе місто (ряд кварталів RJ) і великий арковий міст ---------- */
const RJ = 2, RIVD = 7.5;                                  /* RJ — ряд кварталів, де тече річка; RIVD — на скільки вода нижче дороги */
const RZ = new Set([1, 7, 8, 9, 11, 12, 13, 14, 22, 31, 50, 60, 80]);   /* об'єктів, яких на річці не буває */
/* ---------- v20: велике двосмугове кільце ---------- */
const RBO = 32, RBI = 21, RBL = [23.75, 29.25], RBD = (RBL[0] + RBL[1]) / 2, RBS = RBO + 1.5;   /* зовнішній радіус, острівець, центри смуг, лінія між ними, лінія «дати дорогу» */
const isRB = (i, j) => !AVV(i) && !AVH(j) && j !== RJ && j !== RJ + 1 && hs0(i, j, 40) > .82 && !(hs0(i, j, 10) > .93) && !(hs0(j, 0, 30) > .72);
function nearRB(x, y, r) { const i = Math.round(x / B), j = Math.round(y / B), d = Math.hypot(x - i * B, y - j * B); return d < r && isRB(i, j) ? { i, j, cx: i * B, cy: j * B, d } : null; }
const rbBlock = (i, j) => isRB(i, j) || isRB(i + 1, j) || isRB(i, j + 1) || isRB(i + 1, j + 1);       /* квартал торкається кільця */
/* об'єкти, яких не буває біля кільця: на ділянці над ним і під ним */
const RBUP = new Set([1, 7, 9, 22, 50]), RBDN = new Set([9, 22, 50, 60]);
const hs = (a, b, c = 0) => c && (RBUP.has(c) && isRB(a, b) || RBDN.has(c) && isRB(a, b + 1) || FV.has(c) && AVV(a) || c === 30 && b === 0 && AVH(a) || c === 208 && AVH(b) || b === RJ && RZ.has(c)) ? 0 : hs0(a, b, c);
/* передавальні числа, момент і фізика коробки — у transmission.js (TX) */
const angd = (a, b) => ((a - b + PI) % TAU + TAU) % TAU - PI;
/* типи авто: w,l,b(верх кузова),t(верх кабіни),a,c(частка довжини кабіни),v(швидкість м/с) */
const TY = [{ w: 1.8, l: 4.5, b: .95, t: 1.45, a: .2, c: .7, v: 12 }, { w: 1.75, l: 3.9, b: .95, t: 1.5, a: .12, c: .92, v: 12 }, { w: 1.95, l: 4.7, b: 1.15, t: 1.8, a: .1, c: .92, v: 11 }, { w: 2, l: 5.3, b: 2.1, t: 0, v: 10 }, { w: 2.5, l: 11, b: 3.1, t: 0, v: 7 }, { w: 2.4, l: 8, b: 3.2, t: 0, v: 7.5 }, { w: 1.8, l: 4.5, b: .95, t: 1.45, a: .2, c: .7, v: 13, taxi: 1 }, { w: 1.85, l: 4.6, b: .95, t: 1.45, a: .2, c: .7, v: 13, police: 1 }];
const TPICK = [0, 0, 1, 12, 12, 13, 14, 15, 15, 16, 17, 18, 19, 20, 20, 2, 2, 3, 21, 4, 5, 6, 7];
const PKT = [0, 1, 2, 12, 15, 19, 18, 16];
const isPass = ty => ty < 3 || ty === 6 || ty > 11 && ty < 20;
TY.push({ w: 2.1, l: 5.6, b: 2.2, t: 0, v: 17, amb: 1 }, { w: 2.5, l: 11, b: 3.1, t: 0, v: 7, sbus: 1 }, { w: .6, l: 1.7, b: 1, t: 0, v: 5, cyc: 1 }, { w: .6, l: 1.2, b: 1, t: 0, v: 5.5, cyc: 1, sco: 1 });
TY.push({ w: 1.72, l: 3.85, b: .92, t: 1.46, a: .1, c: .95, v: 12, m: 'hb' },      /* 12 хетчбек */
  { w: 1.92, l: 4.9, b: 1.2, t: 1.9, a: .08, c: .93, v: 11, m: 'mv' },              /* 13 мінівен */
  { w: 2, l: 5.4, b: 1.15, t: 1.85, a: .42, c: .82, v: 11.5, m: 'pk' },             /* 14 пікап */
  { w: 1.92, l: 4.7, b: 1.2, t: 1.8, a: .08, c: .86, v: 12.5, m: 'suv' },           /* 15 кросовер */
  { w: 1.9, l: 4.4, b: .78, t: 1.2, a: .3, c: .7, v: 15, m: 'sp' },                 /* 16 спорткар */
  { w: 1.8, l: 4.8, b: .95, t: 1.5, a: .06, c: .78, v: 12, m: 'wg' },               /* 17 універсал */
  { w: 1.9, l: 5, b: 1, t: 1.5, a: .2, c: .72, v: 13, m: 'ex' },                    /* 18 бізнес-седан */
  { w: 1.62, l: 4.1, b: .9, t: 1.5, a: .15, c: .75, v: 10.5, m: 'cl' },             /* 19 «класика» */
  { w: 2, l: 6.2, b: 2.3, t: 0, v: 10.5, m: 'mini' },                               /* 20 маршрутка */
  { w: 2, l: 5.5, b: 2.2, t: 0, v: 10, m: 'van' });                                 /* 21 фургон */
const COLS = [[190, 40, 40], [40, 100, 190], [230, 200, 50], [225, 225, 225], [50, 150, 80], [60, 60, 70], [150, 80, 170], [230, 130, 40], [28, 28, 32], [150, 155, 160], [20, 40, 90], [110, 20, 35], [200, 190, 165], [30, 120, 125], [210, 160, 40], [120, 170, 50]];
const BCOLS = [[200, 185, 150], [190, 130, 110], [160, 175, 195], [215, 215, 205], [150, 150, 160]];

/* ---------- правила міста ---------- */
function rule(i, j, ax) { if (AVV(i) || AVH(j)) { if (AVV(i) && AVH(j)) return 'light'; if (hs0(i, j, 177) < .62) return 'light'; return ax === (AVV(i) ? 'v' : 'h') ? 'prio' : hs0(i, j, 178) < .55 ? 'stop' : 'yield'; } if (hs(i, j, 10) > .93) return 'reg'; if (hs(i, j, 40) > .82) return 'round'; const k = ((i * 3 + j * 5) % 9 + 9) % 9; if (k < 3) return 'light'; if (k < 5) return ax === 'v' ? 'stop' : 'prio'; if (k === 5) return ax === 'h' ? 'stop' : 'prio'; if (k === 6) return ax === 'h' ? 'yield' : 'prio'; return 'equal'; }
const railB = (i, j) => hs(i, j, 9) > .93 || hs(i + 1, j, 9) > .93;
const tunB = (i, j) => hs(i, j, 22) > .93 || hs(i + 1, j, 22) > .93;
/* велика парковка біля магазину: 8 місць упоперек, на правому боці вулиці, 3 з них вільні */
const SLN = 8, SLW = 3;
const shopLot = (i, j) => hs(i, j, 3) > .25 && j !== RJ && !AVV(i) && !(hs(i, j, 1) > .6 || hs(i, j, 60) > .8 || hs(i, j, 31) > .8 || hs(i, j, 50) > .9 || hs(i, j, 8) > .95) && !rbBlock(i, j) && !tunB(i, j) && !railB(i, j);
const LOTF = new Map();
function lotFree(i, j, k) {
  const key = i + ',' + j; let f = LOTF.get(key);
  if (!f) { f = new Set([...Array(SLN).keys()].sort((a, b) => hs(i, j, 310 + a) - hs(i, j, 310 + b)).slice(0, 3)); LOTF.set(key, f); }
  return f.has(k);
}
function shopSlot(x, y) {
  const i = Math.round(x / B), j = Math.floor(y / B); if (!shopLot(i, j)) return null;
  const rx = x - i * B, ry = y - j * B - 25; if (rx < RW + 1.2 || rx > RW + 5.6 || ry < 0 || ry >= SLN * SLW) return null;
  const k = Math.floor(ry / SLW); return lotFree(i, j, k) ? { key: i + ',' + j + 'L' + k, k, dy: ry - (k + .5) * SLW } : null;
}
const dist_ = (i, j) => { if (j === RJ) return 'water'; if (j === RJ - 1 || j === RJ + 1) return 'center'; const k = hs(Math.floor(i / 3), Math.floor(j / 3), 20); return k < .2 ? 'center' : k < .45 ? 'private' : k < .7 ? 'normal' : k < .85 ? 'industry' : 'water'; };
const isWater = (i, j) => j === RJ || !rbBlock(i, j) && dist_(i, j) === 'water' && hs(i, j, 21) > .35 && !(shopLot(i, j) || hs(i, j, 1) > .6 || hs(i, j, 60) > .8 || hs(i + 1, j, 7) > .82 || hs(i + 1, j, 80) > .85);
function segKind(x, y) { if (HWON) return null; const i = Math.round(x / B), j = Math.floor(y / B), ry = y - j * B; if (Math.abs(x - i * B) >= rwV(i)) return null; if (hs(i, j, 22) > .93) return ry > TUN0 && ry < TUN1 ? 'tunnel' : null; if (ry <= rwH(j) + 2 || ry >= B - rwH(j + 1) - 2) return null; return isWater(i - 1, j) && isWater(i, j) ? 'bridge' : null; }
const xoff = (i, j) => (((i * 7 + j * 3) % 50) + 50) % 50;
function xingClosed(i, j) { const u = (S.time + xoff(i, j)) % 50; return u > 4 && u < 24; }
function trainFront(i, j) { const u = (S.time + xoff(i, j)) % 50; return u >= 10 && u <= 23 ? (i - 1) * B + RW + (u - 10) * 22 : null; }
/* шкільна зона: квартал зі школою + 20 м навколо; на проспектах (4 смуги) не діє */
function schoolZone(x, y) {
  const wi = Math.round(x / B), hj = Math.round(y / B);
  if (AVV(wi) && Math.abs(x - wi * B) < RA || AVH(hj) && Math.abs(y - hj * B) < RA) return false;
  const bi = Math.floor(x / B), bj = Math.floor(y / B);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const i = bi + a, j = bj + b; if (hs(i, j, 8) > .95 && x > i * B - 20 && x < (i + 1) * B + 20 && y > j * B - 20 && y < (j + 1) * B + 20) return true; }
  return false;
}
function curLimit() { if (HWON) return HW.limitAt(S.y); const bi = Math.floor(S.x / B), bj = Math.floor(S.y / B); if (schoolZone(S.x, S.y) || yardAt(S.x, S.y)) return 20; const wi = Math.round(S.x / B), wj = Math.floor(S.y / B), wy = S.y - wj * B; if (isMall(Math.floor(S.x / B), Math.floor(S.y / B)) && !onRoad(S.x, S.y)) return 20; if (hs(wi, wj, 50) > .9 && !(hs(wi, wj, 22) > .93) && Math.abs(S.x - wi * B) < RW && wy > 25 && wy < 95) return 30; const sk0 = segKind(S.x, S.y); if (sk0) return sk0 === 'bridge' ? 50 : 40; const hj = Math.round(S.y / B); if (AVV(wi) && Math.abs(S.x - wi * B) < RA && Math.abs(Math.cos(S.h)) > .6 || AVH(hj) && Math.abs(S.y - hj * B) < RA && Math.abs(Math.sin(S.h)) > .6) return 60; return 50; }
function inStn(x, y) { const i = Math.round(x / B), j = Math.floor(y / B), d = -(x - i * B) - RW, a = GS_RY - (y - j * B); return !(hs(i, j, 22) > .93) && d > .8 && d < 11.2 && a > -13 && a < 6 && hs(i, j, 7) > .82; }
/* сигнал для пішоходів на переході через гілку осі ax: зелений, поки для авто цієї осі червоний (останні 2 с блимає) */
function pedSt(i, j, ax) {
  const p = (S.time + (((i * 5 + j * 3) % 24) + 24) % 24) % 24, t = ax === 'v' ? p - 12 : p;       /* t — скільки секунд триває червоне для авто */
  if (t < 0 || t >= 12) return 'r';
  if (t >= 10) return Math.floor(S.time * 3) % 2 ? 'w' : 'r';
  return 'w';
}
function lightSt(i, j, ax) { const p = (S.time + (((i * 5 + j * 3) % 24) + 24) % 24) % 24; return ax === 'v' ? (p < 10 ? 'g' : p < 12 ? 'y' : 'r') : (p < 12 ? 'r' : p < 22 ? 'g' : 'y'); }
function laneOf(ax, dir, idx, ln = 1) { const o = isAv(ax, idx) ? (ln ? LOUT : LIN) : LN; return ax === 'v' ? idx * B + (dir > 0 ? o : -o) : idx * B + (dir > 0 ? -o : o); }
function inBay(x, y) { const i = Math.round(x / B), j = Math.floor(y / B), rx = x - i * B, ry = y - j * B; if (rx > RW + .5 && rx < RW + 6.5 && ry >= 25 && ry <= 38 && hs(i, j, 1) > .6 && !(hs(i, j, 22) > .93)) return i + ',' + j; return null; }
const onRoad = (x, y) => { if (HWON) return HW.onRoad(x, y); const i = Math.round(x / B), j = Math.round(y / B); if (isRB(i, j)) { const d = Math.hypot(x - i * B, y - j * B); if (d < RBI) return false; if (d <= RBO) return true; } return Math.abs(x - i * B) < rwV(i) || Math.abs(y - j * B) < rwH(j); };
/* ---------- доба, погода, світло ---------- */
const DAY = 360, SUNSET = 240;                 /* 240 с світлий день, 120 с ніч; 0 = схід сонця */
const tod = () => (((S.time + (S.tod === undefined ? 42 : S.tod)) % DAY) + DAY) % DAY;
function sunAng() {
  const u = tod(); let el, az;
  if (u < SUNSET) { el = 52 * Math.pow(Math.sin(Math.PI * u / SUNSET), 1.35); az = 86 + 188 * u / SUNSET; }
  else { const v = (u - SUNSET) / (DAY - SUNSET); el = -30 * Math.sin(Math.PI * v); az = 274 + 172 * v; }
  return { el, az: az * Math.PI / 180, u };
}
const night = () => Math.max(0, Math.min(1, (3 - sunAng().el) / 11));
const wxT = () => S.time + (S.wx || 0);
const wxp = () => ((Math.floor(wxT() / 80) % 6) + 6) % 6;
const raining = () => wxp() === 1 || wxp() === 4;
const foggy = () => wxp() === 3;
/* хмарність змінюється плавно: перед дощем небо затягує, після дощу прояснюється */
const COVER = [.22, 1, .46, .86, 1, .12];
function cloudCover() {
  const t = wxT() / 80, k = Math.floor(t), f = (t - k) * 80, at = n => COVER[((n % 6) + 6) % 6], c = at(k);
  if (f > 68 && at(k + 1) > c) return c + (at(k + 1) - c) * (f - 68) / 12;
  if (f < 12 && at(k - 1) > c) return at(k - 1) + (c - at(k - 1)) * f / 12;
  return c;
}
function clockText() {
  const u = tod(), h = u < SUNSET ? 6 + 14 * u / SUNSET : (20 + 10 * (u - SUNSET) / (DAY - SUNSET)) % 24, m = Math.floor(h % 1 * 6) * 10;
  return Math.floor(h) + ':' + (m < 10 ? '0' : '') + m;
}
function dayIcon() { const { el, u } = sunAng(); return el < -4 ? '🌙' : cloudCover() > .8 ? '☁️' : el < 13 ? (u < 100 || u > 330 ? '🌅' : '🌇') : '☀️'; }
function setTime(u, wxSlot) { S.tod = u - S.time; if (wxSlot !== undefined) S.wx = wxSlot * 80 + 14 - S.time; }
const slip = () => raining() || S.season === 2;

/* ---------- питання ---------- */
const QZ = {
  light: { q: 'Що означає жовтий сигнал світлофора?', o: ['Можна проїжджати без обмежень', 'Забороняє рух (за винятком випадку, коли зупинка неможлива без екстреного гальмування)', 'Дозволяє рух лише прямо'], a: 1, e: 'Жовтий забороняє рух, але якщо зупинитись можна лише різко — проїжджай.' },
  stop: { q: 'Що вимагає знак «Стоп»?', o: ['Зменшити швидкість і їхати далі', 'Зупинитись перед стоп-лінією та дати дорогу', 'Дати дорогу лише при наявності авто'], a: 1, e: 'Зупинка обов\'язкова перед стоп-лінією, навіть якщо дорога вільна.' },
  yield: { q: 'Що означає знак «Дати дорогу»?', o: ['Обов\'язково зупинитись', 'Поступитись транспорту на головній дорозі', 'Увімкнути аварійку'], a: 1, e: 'Треба дати дорогу транспорту на головній дорозі, зупинка — якщо потрібно.' },
  prio: { q: 'Що означає жовтий ромб з білою рамкою?', o: ['Головна дорога', 'Кінець населеного пункту', 'Небезпечний поворот'], a: 0, e: 'Знак «Головна дорога» дає перевагу на перехрестях.' },
  left: { q: 'Виконуючи лівий поворот на перехресті, водій повинен дати дорогу:', o: ['Лише пішоходам', 'Зустрічним авто, що їдуть прямо або праворуч', 'Нікому'], a: 1, e: 'Лівий поворот: поступись зустрічному транспорту, що їде прямо чи праворуч.' },
  uturn: { q: 'Розворот дозволено:', o: ['Де це не заборонено знаками, і він безпечний', 'Лише на перехрестях зі світлофором', 'Лише вночі'], a: 0, e: 'Розворот можна там, де не заборонено знаком/розміткою, і лише коли він безпечний.' },
  over: { q: 'Перед обгоном водій зобов\'язаний:', o: ['Увімкнути лівий поворотник і переконатися в безпеці', 'Просигналити і прискоритись', 'Увімкнути аварійку'], a: 0, e: 'Обгін починають з лівого поворотника і оцінки безпеки.' },
  park: { q: 'Що означає синій квадрат з літерою P?', o: ['Місце стоянки', 'Паркування заборонено', 'Автостанція'], a: 0, e: 'Знак «Місце стоянки» — тут дозволено паркування.' },
  equal: { q: 'На перехресті рівнозначних доріг ви повинні дати дорогу:', o: ['Транспорту, що наближається зліва', 'Транспорту, що наближається справа', 'Тому, хто їде швидше'], a: 1, e: 'Правило «перешкода справа»: на рівнозначних дорогах поступись тому, хто справа.' },
  reg: { q: 'Що означає сигнал регулювальника «права рука піднята вгору»?', o: ['Рух дозволено всім', 'Рух заборонено всім напрямкам', 'Рух дозволено лише прямо'], a: 1, e: 'Піднята вгору рука — рух заборонено всім; сигнали регулювальника важливіші за світлофор і знаки.' },
  ped: { q: 'Водій повинен зупинитися перед нерегульованим пішохідним переходом, якщо:', o: ['Пішохід вступив на проїзну частину або ось-ось вступить', 'Лише коли пішохід вже на вашій смузі', 'Лише коли немає інших авто'], a: 0, e: 'Треба дати дорогу пішоходам, які переходять або збираються перейти дорогу.' },
  rail: { q: 'Що робити, якщо шлагбаум залізничного переїзду опущено або горить червоний?', o: ['Проїхати швидко, якщо поїзда не видно', 'Зупинитись перед стоп-лінією та чекати', 'Об’їхати шлагбаум по зустрічній'], a: 1, e: 'Проїзд через закритий переїзд заборонений — завжди чекай відкриття.' },
  amb: { q: 'Що робити, почувши сирену спецтранспорту позаду?', o: ['Прискоритись', 'Зменшити швидкість і прийняти праворуч, дати дорогу', 'Нічого — це не мій клопіт'], a: 1, e: 'Водій зобов’язаний дати дорогу транспорту з синім або червоним маячком і сиреною.' },
  round: { q: 'Водій, що в’їжджає на перехрестя з круговим рухом, повинен:', o: ['Дати дорогу тим, хто вже рухається по колу', 'Мати перевагу над тими, хто на колі', 'Увімкнути аварійку'], a: 0, e: 'На колі перевагу мають ті, хто вже в ньому, якщо немає інших знаків.' },
  works: { q: 'Що робити, побачивши знак «Дорожні роботи»?', o: ['Зменшити швидкість і бути готовим об’їхати', 'Їхати як і раніше', 'Зупинитись і чекати'], a: 0, e: 'Зменши швидкість, дотримуйся обмежень і об’їжджай перешкоду з поворотником.' },
  tram: { q: 'Хто має перевагу при однаковому рівні доріг з трамваєм?', o: ['Трамвай', 'Автомобіль', 'Той, хто швидший'], a: 0, e: 'Трамвай має перевагу, а ще не можна перетинати колії перед ним.' },
  bus: { q: 'Що робити, коли автобус з дітьми зупинився з увімкненими аварійними вогнями?', o: ['Об’їхати на швидкості', 'Знизити швидкість, а за потреби зупинитись, щоб не наїхати на дітей', 'Просигналити'], a: 1, e: 'ПДР 18.9: біля транспорту зі знаком «Діти» з увімкненими вогнями знизь швидкість і за потреби зупинись.' },
  pol: { q: 'Інспектор показав жезлом зупинитись. Що робити?', o: ['Зупинитись і показати документи', 'Поїхати далі', 'Сперечатись'], a: 0, e: 'Вимога поліцейського обов’язкова: зупинись і надай документи (посвідчення, техпаспорт, страховку).' },
  bridge: { q: 'Що заборонено водієві на цьому мосту?', o: ['Виїзд на зустрічну смугу', 'Перестроювання з правої смуги в ліву', 'Випередження попутних авто'], a: 0, e: 'На мосту до 50 км/год. Перестроюватись і випереджати попутні можна, але виїжджати на зустрічну смугу заборонено. Зупинятись без потреби теж не можна (затор чи ДТП — вмикай аварійку).' },
  tunnel: { q: 'Що обов’язково слід зробити, в’їжджаючи в тунель?', o: ['Увімкнути ближнє світло', 'Вимкнути фари', 'Збільшити швидкість'], a: 0, e: 'У тунелі потрібне ближнє світло, а обгін і зупинки заборонені.' },
  lane: { q: 'Ви на дорозі з двома смугами в одному напрямку і хочете повернути праворуч. Що треба зробити?', o: ['Завчасно перестроїтися в крайню праву смугу з поворотником', 'Повертати з тієї смуги, де їдеш зараз', 'Зайняти ліву смугу, щоб повернути ширше'], a: 0, e: 'Перед поворотом треба завчасно зайняти відповідне крайнє положення: праворуч — з правої смуги, ліворуч — з лівої (ПДР 10.4).' },
  solid: { q: 'Що означає подвійна суцільна лінія посередині проспекту (розмітка 1.3)?', o: ['Її можна перетинати, якщо немає зустрічних', 'Вона розділяє зустрічні потоки, перетинати її заборонено', 'Це межа смуги для громадського транспорту'], a: 1, e: 'Розмітка 1.3 розділяє транспортні потоки протилежних напрямків на дорогах з чотирма і більше смугами. Перетинати її заборонено.' },
  avenue: { q: 'Якою смугою рухатися на дорозі з двома смугами в одному напрямку, коли права смуга вільна?', o: ['Лівою — там швидше', 'Якомога ближче до правого краю; ліва смуга — для обгону, об’їзду, лівого повороту чи розвороту', 'Будь-якою, без різниці'], a: 1, e: 'На дорогах із двома й більше смугами в одному напрямку треба триматися якомога ближче до правого краю, а ліву смугу займати для обгону, об’їзду або перед лівим поворотом чи розворотом.' },
  jam: { q: 'Ви в заторі на багатосмуговій дорозі. Як правильно діяти?', o: ['Постійно перестроюватися туди, де рух швидший', 'Триматися своєї смуги, зберігати дистанцію, перестроюватися лише за потреби, з поворотником і не заважаючи іншим', 'Об’їхати затор узбіччям або тротуаром'], a: 1, e: 'У щільному потоці «шашки» лише створюють аварійні ситуації. Перестроюйся тільки за потреби, завчасно вмикай поворотник і не створюй перешкод.' },
  school: { q: 'Яка максимальна швидкість у зоні навчальних закладів (знак «Діти»)?', o: ['20 км/год', '30 км/год', '50 км/год'], a: 0, e: 'У зоні шкіл діє обмеження 20 км/год.' }
};

/* ---------- службові ---------- */
function can(k, t) { if ((cd[k] || 0) > S.time) return false; cd[k] = S.time + t; return true; }
let tt; function toast(m, c) { if (S.free && m) m = m.replace(/\s*\(?[+−]\d+( балів)?\)?/g, '').trim(); const T = $('toast'); T.textContent = m; T.className = c || ''; clearTimeout(tt); tt = setTimeout(() => T.textContent = '', 3500); }
function fine(n, msg, key, t) {
  if (S.free) {                                   /* вільна їзда: без балів, лише рідкісні м'які підказки про серйозні порушення */
    if (n >= 5 && S.time - S.fh > 60 && !/швидк|Камер/i.test(msg)) { S.fh = S.time; toast('💡 ' + msg.replace(/!+$/, ''), ''); }
    return;
  }
  if (key && !can(key, t)) return;
  S.score -= n; toast('−' + n + ' ' + msg, 'bad'); S.lastFine = S.time; $('score').textContent = 'Бали: ' + S.score;
  if (S.score <= 0 && S.run) { S.run = false; $('end').hidden = false; }
}
function showQuiz(k, force) {
  const q = QZ[k]; if (S.free || !q || EX || !S.run || S.paused || (!force && !can('quiz', 25))) return;
  const at = S.tpN;
  setTimeout(() => {
    if (at !== S.tpN || !S.run || EX || !$('sit').hidden) return; S.paused = true; $('qq').textContent = q.q; $('qe').textContent = ''; $('qc').hidden = true;
    const box = $('qo'); box.innerHTML = '';
    q.o.forEach((t, i) => {
      const b = document.createElement('button'); b.textContent = t;
      b.onclick = () => {
        [...box.children].forEach((x, j) => { x.disabled = true; if (j === q.a) x.classList.add('right'); });
        if (i === q.a) { S.score += 5; $('qe').textContent = '✅ Правильно! +5 балів. ' + q.e; } else { S.score -= 5; b.classList.add('wrong'); $('qe').textContent = '❌ Неправильно, −5 балів. ' + q.e; }
        $('score').textContent = 'Бали: ' + S.score; $('qc').hidden = false;
      };
      box.appendChild(b);
    });
    $('qc').onclick = () => { $('quiz').hidden = true; S.paused = false; if (S.score <= 0) { S.run = false; $('end').hidden = false; } };
    $('quiz').hidden = false;
  }, 600);
}

/* ---------- керування ---------- */
function engine() {
  if (S.on) { S.on = false; toast('Двигун вимкнено'); return; }
  if (S.mode === 'manual' && S.gear !== 0 && S.clutch < .7) { toast('Вибери N (0) або стисни зчеплення (Shift)', 'bad'); return; }
  if (S.mode === 'auto' && S.ag !== 'P' && S.ag !== 'N') { toast('Автомат: постав селектор у P або N (клавіші 1 / 3), потім запускай двигун', 'bad'); return; }
  if (S.dmg >= 100) { toast('Двигун зламаний: натисни T і виклич евакуатор на СТО', 'bad'); return; }
  if (S.fuel <= 0) { toast('Бензин закінчився! Потрібна заправка', 'bad'); return; }
  S.on = true; S.rpm = 900; toast('Двигун запущено', 'ok');
}
function act(a) {
  if (a === 'walk') { toggleWalk(); return; } if (S.walk) return;
  if (a === 'engine') engine();
  else if (a === 'sL') { S.sL = !S.sL; if (S.sL) S.sR = false; }
  else if (a === 'sR') { S.sR = !S.sR; if (S.sR) S.sL = false; }
  else if (a === 'belt') { S.belt = !S.belt; toast(S.belt ? 'Ремінь пристебнуто' : 'Ремінь відстебнуто'); }
  else if (a === 'hb') { S.hb = !S.hb; toast(S.hb ? 'Ручник піднято' : 'Ручник опущено'); }
  else if (a.startsWith('tx:')) TX.act(a.slice(3));      /* кнопки трансмісії — одна й та сама точка входу */
  else S[a] = !S[a];
}
document.querySelectorAll('[data-a]').forEach(b => {
  if (b.dataset.a === 'horn') { b.onpointerdown = () => S.horn = true; b.onpointerup = b.onpointerleave = () => S.horn = false; } else if (b.dataset.a === 'tx:clutch') { b.onpointerdown = e => { keys.Clutch = true; e.preventDefault(); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => keys.Clutch = false; b.oncontextmenu = e => e.preventDefault(); } else b.onclick = () => act(b.dataset.a);
});
const MAP = { KeyW: 'ArrowUp', KeyS: 'ArrowDown', KeyA: 'ArrowLeft', KeyD: 'ArrowRight' };
addEventListener('keydown', e => {
  keys.Shift = e.shiftKey; const c = e.code;
  if (c.startsWith('Arrow') || c === 'Space') e.preventDefault();
  if (MAP[c]) keys[MAP[c]] = true; if (c.startsWith('Arrow')) keys[c] = true;
  if (e.repeat) return;
  if (c === 'KeyJ') { toggleWalk(); return; }
  if (S.walk) { if (c === 'KeyF') { S.wv = S.wv ? 0 : 1; toast(S.wv ? 'Вид ззаду' : 'Вид від першої особи'); } else if (c === 'KeyG') { shadowsOn = !shadowsOn; toast(shadowsOn ? 'Тіні увімкнено' : 'Тіні вимкнено (легша графіка)'); } return; }
  if (c === 'Space') act('hb'); else if (c === 'KeyI' || c === 'Enter') act('engine');
  else if (c === 'KeyQ') act('sL'); else if (c === 'KeyE') act('sR'); else if (c === 'KeyH') act('haz');
  else if (c === 'KeyL') act('lights'); else if (c === 'KeyV') act('wipers'); else if (c === 'KeyB') act('belt'); else if (c === 'KeyC') S.horn = true; else if (c === 'KeyK') act('high'); else if (c === 'KeyG') { shadowsOn = !shadowsOn; toast(shadowsOn ? 'Тіні увімкнено' : 'Тіні вимкнено (легша графіка)'); } else if (c === 'KeyF') { S.view = (S.view + 1) % 3; toast(['Вид із салону', 'Вид з капота', 'Вид ззовні'][S.view]); }
  else TX.key(c);                                          /* передачі МКПП, селектор АКПП */
});
addEventListener('keyup', e => { keys.Shift = e.shiftKey; if (MAP[e.code]) keys[MAP[e.code]] = false; if (e.code.startsWith('Arrow')) keys[e.code] = false; if (e.code === 'KeyC') S.horn = false; });

/* ---------- звук ---------- */
let AC, osc, gn, hosc, hgn, sosc, sgn, ngn;
function audioInit() {
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    osc = AC.createOscillator(); osc.type = 'sawtooth'; gn = AC.createGain(); gn.gain.value = 0; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; osc.connect(lp); lp.connect(gn); gn.connect(AC.destination); const o2 = AC.createOscillator(); o2.type = 'triangle'; o2.connect(gn); o2.start(); S.o2 = o2; const h2 = AC.createOscillator(); h2.type = 'square'; h2.frequency.value = 525; S.h2 = AC.createGain(); S.h2.gain.value = 0; h2.connect(S.h2); S.h2.connect(AC.destination); h2.start(); osc.start();
    hosc = AC.createOscillator(); hosc.type = 'square'; hosc.frequency.value = 420; hgn = AC.createGain(); hgn.gain.value = 0; hosc.connect(hgn); hgn.connect(AC.destination); hosc.start();
    sosc = AC.createOscillator(); sosc.type = 'sine'; sgn = AC.createGain(); sgn.gain.value = 0; sosc.connect(sgn); sgn.connect(AC.destination); sosc.start();
    const nb = AC.createBuffer(1, AC.sampleRate, AC.sampleRate), nd = nb.getChannelData(0); for (let q = 0; q < nd.length; q++) nd[q] = Math.random() * 2 - 1;
    const ns = AC.createBufferSource(); ns.buffer = nb; ns.loop = true; const fl = AC.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 3200; fl.Q.value = .4; ngn = AC.createGain(); ngn.gain.value = 0; ns.connect(fl); fl.connect(ngn); ngn.connect(AC.destination); ns.start();
  } catch (e) { }
}
function thud() { if (!AC) return; try { const o = AC.createOscillator(), v = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = 70; v.gain.setValueAtTime(.3, AC.currentTime); v.gain.exponentialRampToValueAtTime(.001, AC.currentTime + .5); o.connect(v); v.connect(AC.destination); o.start(); o.stop(AC.currentTime + .5); } catch (e) { } }

/* ---------- ДТП / частинки ---------- */
function circles(a) { const s = Math.sin(a.h), c = Math.cos(a.h), r = a.w * .6; return [-.33, 0, .33].map(k => [a.x + s * a.l * k, a.y + c * a.l * k, r]); }
function hit(a, b) { if (Math.hypot(a.x - b.x, a.y - b.y) > (a.l + b.l) / 2 + 1) return false; for (const p of circles(a)) for (const q of circles(b)) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < p[2] + q[2]) return true; return false; }
const towable = c => !c.cyc && !c.amb && !c.sbus && !c.twk && c.l <= 6.5;
function crashCar(c) {
  if (c.cr || c.twk || c.ld) return;
  c.cr = true; c.v = 0; c.brake = false;
  if (towable(c)) wreck(c, 'crash'); else c.crt = 9;
}
/* v15: торкання двох ботів рідко стає справжнім ДТП — зазвичай один просто зупиняється й пропускає */
function aiContact(a, b) {
  const near = Math.hypot(a.x - S.x, a.y - S.y);
  if (!nearRB(a.x, a.y, RBO + 35) && S.time > (S.nextAiCrash || 90) && near > 40 && near < 150 && !a.twk && !b.twk && !a.cr && !b.cr && !S.jam && a.v + b.v > 6 && !cars.some(c => c.cr || c.twk)) {
    S.nextAiCrash = S.time + 200 + Math.random() * 160; const za = contactZone(a, b), zb = contactZone(b, a), force = Math.min(95, 42 + (a.v + b.v) * 2.5); addDamage(a, za, force); addDamage(b, zb, force); crashCar(a); crashCar(b); burst((a.x + b.x) / 2, (a.y + b.y) / 2, 22); thud(); return;
  }
  const sees = (p, q) => (q.x - p.x) * Math.sin(p.h) + (q.y - p.y) * Math.cos(p.h);
  let y, w;                                                  /* y — поступається, w — проїжджає */
  if (a.cr || a.twk) { y = b; w = a; } else if (b.cr || b.twk) { y = a; w = b; }
  else { const d = sees(a, b) - sees(b, a); y = d > .5 || d >= -.5 && a.v <= b.v ? a : b; w = y === a ? b : a; }      /* поступається той, хто бачить іншого попереду */
  if (y.pass === w && S.time < y.passT) return;
  if (y.cr || y.twk) return;
  if (w.pass === y && S.time < w.passT) return;
  y.hold = S.time + 1.2; y.v = 0; y.pass = w; y.passT = S.time + 3;
}
/* розбите / зламане авто: пошкодження, аварійка, капот, водій, виклик евакуатора */
function wreck(c, kind) {
  c.cr = true; c.v = 0; c.brake = false; c.crt = 1e9; c.kind = kind; c.twd = false; c.lift = 0; c.ld = false; c.zo = 0;
  c.dn = (Math.random() * 997 | 0) + 1;
  if (kind === 'broke') { c.dmg = 0; c.dz = null; c.lost = {}; }
  else {
    if (!c.dz || !dzMax(c)) addDamage(c, { z: Math.random() < .65 ? 'F' : Math.random() < .5 ? 'L' : 'R', k: rnd(-.8, .8) }, 55 + Math.random() * 40, true);
    c.dmg = dzMax(c);
  }
  c.hood = kind === 'broke' || (!c.dz || c.dz.F.v < 30) && Math.random() < .5;
  c.hz = kind === 'broke'; c.hzAt = S.time + (kind === 'broke' ? 0 : .8 + Math.random() * 1.6);
  c.drv = false; c.drvGone = false; c.drvAt = S.time + (kind === 'broke' ? 0 : 2.5 + Math.random() * 3);
  c.dcol = ['#e0b040', '#4aa0d8', '#d86a6a', '#7ac07a', '#c0c0c8'][Math.random() * 5 | 0];
  c.towAt = S.time + (kind === 'broke' ? 16 : 9) + Math.random() * 9; c.since = S.time; c.selfAt = undefined;
  if (S.jam && c.axis === S.jam.ax && (c.axis === 'v' ? c.ni : c.nj) === S.jam.idx) c.jw = 1;
}
function wreckStep(c, dt) {
  if (c.ld || c.lift) return;
  const t = S.time, fx = Math.sin(c.h), fy = Math.cos(c.h), brk = c.kind === 'broke';
  if (!c.hz && t > c.hzAt) c.hz = true;
  if (!c.drv && !c.drvGone && t > c.drvAt) c.drv = true;
  if ((brk || c.dz && c.dz.F.v >= 55) && Math.random() < dt * (brk ? 4 : 4 + c.dmg / 12))
    emit({ k: brk ? 'sw' : 'sk', x: c.x + fx * c.l * .3 + rnd(-.25, .25), y: c.y + fy * c.l * .3 + rnd(-.25, .25), z: 1 + rnd(0, .15), vx: rnd(-.2, .35), vy: rnd(-.2, .35), vz: rnd(.7, 1.3), l: 2.6, m: 2.6 });
  if (c.selfAt !== undefined && t > c.selfAt) { driveOff(c); return; }
  /* евакуатор — лише один на всю дорогу, і після нього є пауза */
  if (!c.hw && !c.twd && t > c.towAt && t > (S.nextTow || 0) && Math.hypot(c.x - S.x, c.y - S.y) < 200 && !cars.some(o => o.twk)) { if (spawnTow(c)) { c.twd = true; S.nextTow = t + 60; } else c.towAt = t + 4; }
  if (!brk && !c.twd && t - c.since > 55) c.selfAt = t;
}
/* легко пошкоджене авто само звільняє дорогу: з вм'ятинами й аварійкою їде далі */
function driveOff(c) {
  c.cr = false; c.kind = undefined; c.selfAt = undefined; c.drv = false; c.hood = false; c.hz = true; c.crt = 1e9; c.stk = 0; c.v = 0;
  c.cv = Math.min(c.cv || TY[c.ty].v, 8) || 8; c.agg = false; c.passAll = S.time + 4;
  if (c.hw) { c.k = Math.min(c.k || 1, .3); c.ov = 0; c.ovLead = null; c.pm = null; c.hz = true; c.hs = 0; }
  else if (c.mode === 'lane') { c.h = c.axis === 'v' ? (c.dir > 0 ? 0 : PI) : (c.dir > 0 ? PI / 2 : -PI / 2); c.tL = undefined; }
}
/* евакуатор їде зустрічною смугою, зупиняється поруч, кран піднімає авто на платформу */
function spawnTow(w) {
  const ax = w.axis, v_ = ax === 'v', dir = -w.dir, idx = v_ ? w.ni : w.nj, T = TY[22];
  const wa = v_ ? w.y : w.x, Lt = laneOf(ax, dir, idx, 0);
  let pa = null;                                         /* евакуатор з'являється лише там, де його не видно */
  for (let d = 110; d <= 330 && pa === null; d += 10) { const q = wa - dir * d, x = v_ ? Lt : q, y = v_ ? q : Lt; if (spawnOk(x, y) && clearSpot(x, y, 12)) pa = q; }
  if (pa === null) return false;
  const nx = dir > 0 ? Math.ceil(pa / B) : Math.floor(pa / B);
  for (let q = Math.min(pa, wa + dir * 150), e = Math.max(pa, wa + dir * 150); q <= e; q += 10) if (nearRB(v_ ? idx * B : q, v_ ? q : idx * B, RBO)) return false;
  const c = { ty: 22, twk: 1, cyc: false, sbus: false, w: T.w, l: T.l, col: [236, 130, 20], cv: 12, x: v_ ? Lt : pa, y: v_ ? pa : Lt, h: v_ ? (dir > 0 ? 0 : PI) : (dir > 0 ? PI / 2 : -PI / 2), v: 8, axis: ax, dir, L: Lt, ni: v_ ? idx : nx, nj: v_ ? nx : idx, mode: 'lane', plan: 's', go: false, wt: 0, ln: 0, wr: w, st: 'come', crt: 1e9, age: 0 };
  w.tk = c; cars.push(c);
  if (can('towT', 25)) toast('🚛 Евакуатор їде до місця ДТП', 'ok');
  return true;
}
const clearSpot = (x, y, r) => !cars.some(o => Math.hypot(o.x - x, o.y - y) < r);
function towStep(c, dt, veh) {
  const w = c.wr, ax = c.axis, d = c.dir, v_ = ax === 'v'; c.age += dt; if (c.crt >= 0) c.crt = 1e9;
  if (w && w.gone && c.st !== 'leave') { c.wr = null; c.st = 'leave'; c.lv = 99; }
  let al = v_ ? c.y : c.x, la = v_ ? c.x : c.y;
  const fx = Math.sin(c.h), fy = Math.cos(c.h), rx = Math.cos(c.h), ry = -Math.sin(c.h), sm = q => q * q * (3 - 2 * q);
  const lead = vt0 => {
    let vt = vt0; c.block = null;
    for (const o of veh) { if (o === c || o === c.wr || o.pass === c && S.time < o.passT) continue; const dx = o.x - c.x, dy = o.y - c.y, f = dx * fx + dy * fy, r = dx * rx + dy * ry; if (f > 0 && f < 32 + c.v * 1.2 && Math.abs(r) < ((o.w || 1) + c.w) / 2 + .4) { const q = Math.max(0, f - (c.l + (o.l || 1)) / 2 - 2) * .8; if (q < vt) { vt = q; c.block = o; } } }
    const ds = (v_ ? (c.nj * B - c.y) * d : (c.ni * B - c.x) * d) - (slOf(c.ni, c.nj, ax) + c.l / 2 + .5), rl = rule(c.ni, c.nj, ax);        /* на червоний чекає, як усі */
    if ((rl === 'light' || rl === 'reg') && ds > -.5 && ds < 40 && lightSt(c.ni, c.nj, ax) === 'r') vt = Math.min(vt, Math.sqrt(7 * Math.max(0, ds)));
    return vt;
  };
  const accel = vt => { c.v += Math.max(-7 * dt, Math.min(2.4 * dt, vt - c.v)); c.brake = vt < c.v - .3; };
  const place = (a, l) => { if (v_) { c.y = a; c.x = l; } else { c.x = a; c.y = l; } };
  if (c.st === 'come' && w) {
    const wa = v_ ? w.y : w.x, wl = v_ ? w.x : w.y, sg = Math.sign(c.L - wl) || 1, tl = wl + sg * 3.3, ta = wa + 1.15 * d, rem = (ta - al) * d;
    let vt = lead(c.cv); vt = Math.min(vt, Math.sqrt(6 * Math.max(0, rem)) + .3); if (rem < 10) vt = Math.min(vt, Math.max(1.3, rem * .6));
    accel(vt);
    c.stuck = c.v < .3 && rem > 1 ? (c.stuck || 0) + dt : 0;
    const bl_ = c.block; if (c.stuck > 8 && bl_ && cars.includes(bl_) && !bl_.cr && unseen(bl_.x, bl_.y)) bl_.crt = -1;      /* затор, якого не видно, прибираємо */
    al += d * Math.min(c.v * dt, Math.max(0, rem));
    const k = Math.max(0, Math.min(1, (45 - rem) / 30)); la = c.L + (tl - c.L) * sm(k); place(al, la);
    if (rem <= .05) { c.v = 0; c.st = 'park'; c.sT = 0; c.tlat = la; }
    if (c.age > 90 || c.stuck > 20) { c.wr = null; c.st = 'leave'; c.lv = 99; c.tlat = c.L; w.twd = false; w.towAt = S.time + 30; if (w.kind === 'crash') w.selfAt = S.time + 6; }      /* не доїхав: розвертаємо виклик */
  } else if (c.st === 'park') {
    c.v = 0; c.brake = true; c.sT += dt;
    if (!w) c.st = 'leave';
    else if (c.sT > 1.4) {
      c.st = 'lift'; c.lp = 0; w.lift = 1; w.sx = w.x; w.sy = w.y; w.sh = w.h; w.drv = false; w.drvGone = true; w.hz = false; w.hood = false;
      w.th = c.h + (Math.abs(angd(w.h, c.h)) > PI / 2 ? PI : 0);
      for (const o of cars) if (o !== w && o.kind === 'crash' && !o.ld && Math.hypot(o.x - w.x, o.y - w.y) < 25) { o.twd = true; o.selfAt = S.time + 9; }   /* другий учасник ДТП їде сам */
      if (w.jw && S.jam) S.jam.until = Math.min(S.jam.until, S.time + 10);
      if (can('towL', 20)) toast('🚛 Евакуатор вантажить авто — рух скоро відновиться', 'ok');
    }
  } else if (c.st === 'lift' && w) {
    c.v = 0; c.brake = true; c.lp += dt / 6;
    const u = Math.min(1, c.lp), up = sm(Math.min(1, u / .35)), sw = sm(Math.max(0, Math.min(1, (u - .3) / .45))), dn = sm(Math.max(0, Math.min(1, (u - .75) / .25)));
    const bx_ = c.x - Math.sin(c.h) * 1.15, by_ = c.y - Math.cos(c.h) * 1.15;
    w.zo = 2.6 * up * (1 - dn) + .85 * dn; w.x = w.sx + (bx_ - w.sx) * sw; w.y = w.sy + (by_ - w.sy) * sw; w.h = w.sh + angd(w.th, w.sh) * sw;
    if (u >= 1) { w.ld = true; w.lift = 0; w.zo = .85; c.st = 'leave'; c.lv = 0; c.brake = false; }
  } else {
    c.stuck = c.v < .3 ? (c.stuck || 0) + dt : 0; if (c.stuck > 25 && unseen(c.x, c.y)) c.crt = -1;
    accel(lead(c.cv + 2)); c.lv = (c.lv || 0) + c.v * dt; al += d * c.v * dt;
    const k = Math.max(0, 1 - c.lv / 25), tl2 = c.tlat === undefined ? c.L : c.tlat; la = c.L + (tl2 - c.L) * sm(k); place(al, la);
    if (w && w.ld) { w.x = c.x - Math.sin(c.h) * 1.15; w.y = c.y - Math.cos(c.h) * 1.15; w.h = w.th; w.zo = .85; }
  }
  const p = v_ ? c.y : c.x, nx = d > 0 ? Math.ceil(p / B) : Math.floor(p / B); if (v_) c.nj = nx; else c.ni = nx;
}
/* зламане авто (не ДТП): аварійка, капот, водій */
function spawnBreak() {
  if (cars.some(c => c.cr || c.twk)) return false;
  const r = roadAhead(AHEAD + 8); if (!r) return false; const { ax, dir, idx, p } = r;
  const L0 = laneOf(ax, dir, idx, 1) + .7 * (ax === 'v' ? dir : -dir), x = ax === 'v' ? L0 : p, y = ax === 'v' ? p : L0;
  if (cars.some(o => Math.hypot(o.x - x, o.y - y) < 16)) return false;
  const c = mkCar(rnd_([0, 1, 12, 13, 15, 17, 18, 19]), x, y, ax === 'v' ? (dir > 0 ? 0 : PI) : (dir > 0 ? PI / 2 : -PI / 2), { cr: true });
  wreck(c, 'broke'); c.say = ['🔧 Попереду зламане авто з аварійкою. Об’їдь із лівим поворотником (Q)']; return true;
}
/* відкритий капот і водій біля авто */
function wreckExtras(c) {
  const T = TY[c.ty], s = Math.sin(c.h), co = Math.cos(c.h);
  const bx = (d, lat, ww, ll, z0, z1, rgb) => box(c.x + s * d + co * lat, c.y + co * d - s * lat, c.h, ww, ll, z0, z1, rgb);
  const cow = Math.min((T.c - .5) * c.l, c.l / 2 - 1.1);
  if (c.hood && T.t) {
    const hz = T.b, cb = mul(c.col, .95);
    bx((cow + c.l / 2 - .1) / 2 + .05, 0, c.w * .78, c.l / 2 - .1 - cow, hz + .02, hz + .06, [24, 24, 28]);
    bx(cow + .05, 0, c.w * .92, .07, hz, hz + .42, cb); bx(cow + .15, 0, c.w * .92, .07, hz + .4, hz + .82, cb); bx(cow + .26, 0, c.w * .92, .07, hz + .8, hz + 1.15, cb);
  }
  if (c.drv) {
    const d = Math.min(c.l / 2 - .6, cow + .7), lat = c.w / 2 + 1, x = c.x + s * d + co * lat, y = c.y + co * d - s * lat;
    if (Math.hypot(x - CX, y - CY) < 110) pedB3({ k: 0, col: c.dcol, ph: 0 }, x, y);
  }
}
/* евакуатор: кабіна, платформа, маячок, кран */
function towItems(c, mini) {
  const s = Math.sin(c.h), co = Math.cos(c.h), w = c.w, l = c.l, OR = [236, 130, 20], YL = [225, 205, 40];
  const bx = (d, lat, ww, ll, z0, z1, rgb, o) => box(c.x + s * d + co * lat, c.y + co * d - s * lat, c.h, ww, ll, z0, z1, rgb, o);
  if (!mini && !CASTONLY && Math.abs(c.x - CX) + Math.abs(c.y - CY) < 110) { blob(c.x, c.y, c.h, w * 1.3, l * 1.08, .17); blob(c.x, c.y, c.h, w * 1.04, l * .96, .26); }
  if (!mini) for (const sx of [-1, 1]) for (const d of [-2.7, -1.5, 2.5]) box(c.x + co * sx * w * .5 + s * d, c.y - s * sx * w * .5 + co * d, c.h, .3, .9, 0, .85, [12, 12, 14]);
  bx(0, 0, w * .86, l * .96, .25, .55, [40, 40, 44]);
  bx(l / 2 - 1.1, 0, w, 2.2, .45, 1.5, OR); bx(l / 2 - 1, 0, w * .96, 1.85, 1.5, 2.1, [70, 100, 130]); bx(l / 2 - 1, 0, w, 2.05, 2.1, 2.26, OR);
  bx(-1.15, 0, w, 4.9, .5, .85, [92, 94, 100]);
  for (const e of [-1, 1]) bx(-1.15, e * (w / 2 - .06), .12, 4.9, .85, 1.02, OR);
  for (const e of [-1, 1]) { bx(l / 2 + .01, e * w * .36, .34, .1, .55, .8, [255, 250, 200]); bx(-l / 2 - .01, e * w * .36, .34, .1, .55, .8, c.brake ? [255, 40, 40] : [150, 20, 20]); }
  const on = (S.time * 4 | 0) % 2; bx(l / 2 - 1, 0, .7, .26, 2.26, 2.46, on ? [255, 175, 0] : [120, 72, 0], on ? { lit: .6 } : undefined);
  if (!mini && on && nightV > .15) lamp3(c.x + s * (l / 2 - 1), c.y + co * (l / 2 - 1), 2.7, .9, [255, 170, 20], .85);
  const wr = c.wr, mx = c.x + s * .9, my = c.y + co * .9;
  if (wr && (c.st === 'park' || c.st === 'lift')) {
    const az = Math.max(3.4, (wr.zo || 0) + 2.55), dx = wr.x - mx, dy = wr.y - my, len = Math.hypot(dx, dy) + .3;
    box(mx, my, c.h, .34, .34, .85, az + .18, YL);
    box(mx + dx / 2, my + dy / 2, Math.atan2(dx, dy), .2, len, az, az + .18, YL);
    box(wr.x, wr.y, 0, .07, .07, (wr.zo || 0) + 1.5, az, [25, 25, 28]);
  } else { box(mx, my, c.h, .34, .34, .85, 1.9, YL); bx(-.4, 0, .2, 2.2, 1.7, 1.9, YL); }
}

/* ---------- ШІ транспорт ---------- */
/* v15: чи точка поза полем зору гравця. Машини малюються до 260 м (у дзеркалах — до 150 м),
   тому з'являтися й зникати вони можуть лише далі: попереду від 272 м, позаду від 165 м. */
const AHEAD = 272, BEHIND = 165;
function unseen(x, y) { const dx = x - S.x, dy = y - S.y, f = dx * Math.sin(S.h) + dy * Math.cos(S.h); return Math.hypot(dx, dy) > (f > -8 ? AHEAD : BEHIND); }
const filling = () => S.time < (S.fillT || 0);      /* перші пів секунди після старту чи телепорту: сцену ще не показано */
/* під час заповнення сцени не ставимо авто впритул і в смугу гравця прямо перед ним */
function fillOk(x, y) { const dx = x - S.x, dy = y - S.y, f = dx * Math.sin(S.h) + dy * Math.cos(S.h), r = dx * Math.cos(S.h) - dy * Math.sin(S.h); return Math.hypot(dx, dy) > 40 && !(f > 0 && f < 70 && Math.abs(r) < 4); }
const spawnOk = (x, y) => filling() ? fillOk(x, y) : unseen(x, y) && Math.hypot(x - S.x, y - S.y) < 336;
function newCar() {
  for (let t = 0; t < 20; t++) {
    const ax = Math.random() < .5 ? 'v' : 'h', dir = Math.random() < .5 ? 1 : -1;
    const p = (ax === 'v' ? S.y : S.x) + (Math.random() < .5 ? -1 : 1) * (filling() ? 40 + Math.random() * 240 : BEHIND + Math.random() * 170);
    let idx = Math.round((ax === 'v' ? S.x : S.y) / B) + ((Math.random() * 5 | 0) - 2); const m = ((p % B) + B) % B;
    if (Math.random() < .6) { const c0 = Math.round((ax === 'v' ? S.x : S.y) / B); for (let d = -2; d <= 2; d++) if (isAv(ax, c0 + d)) { idx = c0 + d; break; } }
    if (Math.min(m, B - m) < 30) continue;
    if (nearRB(ax === 'v' ? idx * B : p, ax === 'v' ? p : idx * B, RBO + 14)) continue;
    const av = isAv(ax, idx), cyc = Math.random() < (av ? .03 : .07), ln = av && !cyc ? (Math.random() < .5 ? 0 : 1) : 1, L = laneOf(ax, dir, idx, ln) + (cyc ? (ax === 'v' ? (dir > 0 ? 2.2 : -2.2) : (dir > 0 ? -2.2 : 2.2)) : 0), x = ax === 'v' ? L : p, y = ax === 'v' ? p : L;
    if (!spawnOk(x, y)) continue;
    if (cars.some(o => Math.hypot(o.x - x, o.y - y) < (av ? 11 : 16))) continue;
    const ty = cyc ? (Math.random() < .4 ? 11 : 10) : Math.random() < .06 ? 9 : TPICK[Math.random() * TPICK.length | 0], T = TY[ty];
    const nx = dir > 0 ? Math.ceil(p / B) : Math.floor(p / B);
    cars.push({ ty, cyc: !!T.cyc, sbus: !!T.sbus, w: T.w, l: T.l, col: COLS[Math.random() * COLS.length | 0], cv: T.v + Math.random() * 2, x, y, h: ax === 'v' ? (dir > 0 ? 0 : PI) : (dir > 0 ? PI / 2 : -PI / 2), v: 0, axis: ax, dir, L, ni: ax === 'v' ? idx : nx, nj: ax === 'v' ? nx : idx, mode: 'lane', plan: pick(), go: false, wt: 0, ln, agg: !cyc && isPass(ty) && Math.random() < (rushHour() ? .32 : .18), nosig: Math.random() < .25 });
    return;
  }
}
const pick = () => { const r = Math.random(); return r < .6 ? 's' : r < .85 ? 'r' : 'l'; };
function busy(i, j, me, left) {
  const cx = i * B, cy = j * B;
  for (const o of cars.concat([PL()])) {
    if (o === me || o.player && me.player) continue; const dx = o.x - cx, dy = o.y - cy, dc = Math.hypot(dx, dy);
    if (dc < Math.max(rwV(i), rwH(j)) + 4 && (o.cr || o.v > .3 || o.mode === 'turn')) return true;
    if (dc < 35 + o.v * 3.2 && o.v > 3 && (cx - o.x) * Math.sin(o.h) + (cy - o.y) * Math.cos(o.h) > 0) { const dh = Math.abs(angd(o.h, me.h)); if (dh > .8 && dh < 2.4) return true; if (left && dh >= 2.4) return true; }
  }
  return false;
}
const PL = () => S.walk ? { x: S.x, y: S.y, h: S.h, v: S.wsp || 0, l: .6, w: .6, player: true, walk: onRoad(S.x, S.y), ped: 1 } : ({ x: S.x, y: S.y, h: S.h, v: Math.abs(S.speed) / 3.6, l: S.car.l, w: S.car.w, player: true });
function blip(f, d, ty, v) { if (!AC) return; try { const o = AC.createOscillator(), g2 = AC.createGain(); o.type = ty || 'square'; o.frequency.value = f; g2.gain.setValueAtTime(v || .06, AC.currentTime); g2.gain.exponentialRampToValueAtTime(.001, AC.currentTime + d); o.connect(g2); g2.connect(AC.destination); o.start(); o.stop(AC.currentTime + d); } catch (e) { } }
function hurt(n, at) { ownHit(n, at); breakPart(n); S.dmg = Math.min(100, S.dmg + n); if (S.dmg >= 50 && can('dm', 20)) toast('Авто сильно пошкоджене! Їдь на СТО', 'bad'); }
function buildStatics() {
  STAT.length = 0; if (S.pcar) STAT.push(S.pcar); const ci = Math.round(S.x / B), cj = Math.round(S.y / B);
  for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) {
    const cx = i * B, cy = j * B;
    { const YY = yardInfo(i, j); if (YY) yardCars(i, j, YY); }
    if (isMall(i, j)) mallCars(i, j);
    if (hs(i, j, 22) > .93) continue;
    if (hs(i, j, 50) > .9) for (let k = 0; k < 6; k++) STAT.push({ x: cx + 3.5, y: cy + 47.5 + 5 * k, h: 0, l: 5, w: 3.2, ob: 1, v: 0 });
    if (hs(i, j, 1) > .6) for (const k of [0, 2]) STAT.push({ x: cx + RW + 3.5, y: cy + 25 + 3.25 * k + 1.625, h: PI / 2, l: 4.4, w: 1.8, v: 0, ty: PKT[((i * 3 + j * 5 + k * 7) % 8 + 8) % 8], col: COLS[((i * 3 + j + k) % 16 + 16) % 16], brake: false, dmg: 0 });
    if (shopLot(i, j)) for (let k = 0; k < SLN; k++) if (!lotFree(i, j, k)) STAT.push({ x: cx + RW + 3.4 + (hs(i, j, 320 + k) - .5) * .3, y: cy + 25 + SLW * k + SLW / 2 + (hs(i, j, 330 + k) - .5) * .3, h: hs(i, j, 340 + k) > .5 ? PI / 2 : -PI / 2, l: 4.4, w: 1.8, v: 0, ty: PKT[((i * 3 + j * 5 + k * 7) % 8 + 8) % 8], col: COLS[((i * 5 + j + k * 3) % 16 + 16) % 16], brake: false, dmg: 0 });
    if (hs(i, j, 60) > .8) for (const y of [71.5, 83.8]) STAT.push({ x: cx + RW + 2.2, y: cy + y, h: 0, l: 4.5, w: 1.8, v: 0, ty: PKT[((i + j * 3 + (y | 0)) % 8 + 8) % 8], col: COLS[((i + j + (y | 0)) % 16 + 16) % 16], brake: false, dmg: 0 });
  }
}
function keepDents() { if (STATDM.size) for (const o of STAT) if (o.ty !== undefined) { const q = STATDM.get((o.x | 0) + ',' + (o.y | 0)); if (q) { o.dz = q.dz; o.lost = q.lost; o.dn = q.dn; } } }
function roadAhead(d) {
  const ax = Math.abs(Math.cos(S.h)) > .7 ? 'v' : 'h', dir = ax === 'v' ? Math.sign(Math.cos(S.h)) : Math.sign(Math.sin(S.h));
  const p = (ax === 'v' ? S.y : S.x) + dir * d, idx = Math.round((ax === 'v' ? S.x : S.y) / B), m = ((p % B) + B) % B;
  return Math.min(m, B - m) < 30 || nearRB(ax === 'v' ? idx * B : p, ax === 'v' ? p : idx * B, RBO + 25) ? null : { ax, dir, idx, p };
}
function spawnAccident() {
  if (cars.some(c => c.cr || c.twk)) return false;          /* не більше однієї аварії одночасно */
  const r = roadAhead(AHEAD + 8); if (!r) return false; const { ax, dir, idx, p } = r, L = laneOf(ax, dir, idx), nx = dir > 0 ? Math.ceil(p / B) : Math.floor(p / B);
  const mk = (q, ty) => { const pp = p + dir * q, x = ax === 'v' ? L : pp, y = ax === 'v' ? pp : L; return { ty, w: TY[ty].w, l: TY[ty].l, col: COLS[Math.random() * COLS.length | 0], cv: 0, x, y, h: (ax === 'v' ? (dir > 0 ? 0 : PI) : (dir > 0 ? PI / 2 : -PI / 2)) + (Math.random() - .5) * .7, v: 0, axis: ax, dir, L, ni: ax === 'v' ? idx : nx, nj: ax === 'v' ? nx : idx, mode: 'lane', plan: 's', go: false, wt: 0, cr: true, crt: 60, ln: 1 }; };
  { const a1 = mk(0, 0), a2 = mk(6, 2); if (!clearSpot(a1.x, a1.y, 16)) return false; wreck(a1, 'crash'); wreck(a2, 'crash'); sceneDamage(a1, 'F', 62 + Math.random() * 30, rnd(-.8, .8)); sceneDamage(a2, 'B', 55 + Math.random() * 35, rnd(-.8, .8)); a1.say = ['🚧 ДТП попереду! Об’їдь із лівим поворотником (Q)', 'bad']; cars.push(a1, a2); } return true;
}
function spawnPol() {
  const r = roadAhead(AHEAD + 4); if (!r) return false; const { ax, dir, idx, p } = r, off = (isAv(ax, idx) ? RA : RW) + .8;
  const x = ax === 'v' ? idx * B + dir * off : p, y = ax === 'v' ? p : idx * B - dir * off, h = ax === 'v' ? (dir > 0 ? 0 : PI) : (dir > 0 ? PI / 2 : -PI / 2);
  S.pol = { x, y, done: false, car: { ty: 7, w: 1.85, l: 4.6, col: [235, 235, 240], x: ax === 'v' ? x - dir * 1.8 : x - dir * 6, y: ax === 'v' ? y - dir * 6 : y + dir * 1.8, h, brake: false, dmg: 0 } };
  return true;
}
function extra2(dt, sp) {
  const fx = Math.sin(S.h), fy = Math.cos(S.h), me = PL();
  const ph = S.blink < .45; if ((S.sL || S.sR || S.haz) && ph !== S.lph) blip(ph ? 1200 : 900, .04, 'square', .03); S.lph = ph;
  if (S.speed < -.3 && S.blink < dt) blip(1000, .3, 'sine', .05); if (S.speed < -.5) S.revT = S.time;
  if (S.dmg > 30 && Math.random() < dt * 10) parts.push({ x: S.x + fx * 2, y: S.y + fy * 2, z: 1, vx: 0, vy: 0, vz: 1.2, l: 1.5, m: 2.5, s: false });
  if (S.dmg > 50 && sp > 5) S.h += .03 * dt * sp / 30;
  if (S.dmg >= 100 && S.on) { S.on = false; toast('Двигун зламався! Натисни T і виклич евакуатор на СТО', 'bad'); }
  for (const o of STAT) if (obb(PL(), o)) {
    const hard = Math.abs(S.speed), mine = contactZone(PL(), o);
    if (!o.ob && !o.pillar && !o.isle && o.ty !== undefined && hard > 4 && can('stdm', 1.2)) { const key = (o.x | 0) + ',' + (o.y | 0), q = STATDM.get(key) || Object.assign({}, o); addDamage(q, contactZone(o, PL()), Math.min(90, 8 + hard * 1.3)); STATDM.set(key, q); Object.assign(o, { dz: q.dz, lost: q.lost, dn: q.dn }); } S.x = S.px; S.y = S.py; S.h = S.ph0; S.speed *= -.2;
    if (can('st', 1.2)) { S.shake = Math.min(1, .25 + hard / 20); S.flash = S.shake * .8; burst((o.x + S.x) / 2, (o.y + S.y) / 2, 8); thud(); if (hard > 4 && !EX) hurt(Math.min(24, 2 + hard * .7), mine); if (EX && !EX.res) examEnd(false, o.ob ? 'Ти зачепив огородження.' : 'Ти зачепив сусіднє авто.'); else fine(hard > 4 ? 10 : 3, o.ob ? 'Наїзд на огородження робіт!' : 'Зачепив припарковане авто!'); }
    break;
  }
  const cj = Math.round(S.y / B);
  if (trams.length < 2 && can('tsp', 6)) for (let j = cj - 2; j <= cj + 2; j++) if (hs(j, 0, 30) > .72) { const dir = Math.random() < .5 ? 1 : -1; trams.push({ x: S.x - dir * (AHEAD + 8), y: j * B, dir, v: 0, st: 0 }); break; }
  TP = [];
  for (let n = trams.length - 1; n >= 0; n--) {
    const t = trams[n]; let tv = 8;
    if (t.st > 0) { t.st -= dt; tv = 0; } else { const ax_ = t.x + t.dir * 1.5, sx = (t.dir > 0 ? Math.ceil((ax_ - B / 2) / B) : Math.floor((ax_ - B / 2) / B)) * B + B / 2, dd = (sx - t.x) * t.dir; if (dd < 18) tv = Math.max(1.5, dd * .5); if (dd < .4) { t.st = 7; t.v = 0; } }
    for (const o of cars.concat([me])) { const f = (o.x - t.x) * t.dir; if (f > 0 && f < 25 && Math.abs(o.y - t.y) < 2.4) tv = 0; }
    t.v += Math.max(-8 * dt, Math.min(2 * dt, tv - t.v)); t.x += t.dir * t.v * dt;
    if (Math.abs(t.x - S.x) > 330) { trams.splice(n, 1); continue; }
    for (let k = 0; k < 5; k++) TP.push({ x: t.x - t.dir * k * 4.2, y: t.y, h: t.dir > 0 ? PI / 2 : -PI / 2, l: 4.4, w: 2.4, v: t.v });
  }
  for (const p of TP) if (hit(me, p) && can('tr2', 2)) { S.speed = 0; S.shake = 1; S.flash = 1; burst(S.x, S.y, 30); thud(); hurt(35, contactZone(me, p)); fine(40, 'Зіткнення з трамваєм!'); showQuiz('tram', true); break; }
  if (S.time > S.nextAcc && sp > 5 && onRoad(S.x, S.y)) S.nextAcc = spawnAccident() ? S.time + 220 + Math.random() * 120 : S.time + 4;
  if (!EX && S.time > S.nextBrk && sp > 5 && onRoad(S.x, S.y)) S.nextBrk = spawnBreak() ? S.time + 240 + Math.random() * 140 : S.time + 4;
  if (S.time > S.nextPol && sp > 5 && onRoad(S.x, S.y) && !S.pol) S.nextPol = spawnPol() ? S.time + 150 + Math.random() * 60 : S.time + 4;
  if (S.pol) {
    const p = S.pol, dx = p.x - S.x, dy = p.y - S.y, f = dx * fx + dy * fy, d = Math.hypot(dx, dy);
    if (!p.said && d < 95) { p.said = true; toast('👮 Поліцейський вимагає зупинитись жезлом!', 'bad'); }
    if (!p.done && d < 16 && sp < 1.5) { p.done = true; setTimeout(polCheck, 500); }
    else if (!p.done && f < -6 && sp > 3) { fine(30, 'Не виконав вимогу поліцейського!'); S.pol = null; }
    else if ((p.done && d > 40 && unseen(p.x, p.y)) || d > 340) S.pol = null;
  }
  for (const c of cars) if (c.say && Math.hypot(c.x - S.x, c.y - S.y) < 110) { toast(c.say[0], c.say[1]); c.say = null; }
  for (const c of cars) if (c.cyc) { const dx = c.x - S.x, dy = c.y - S.y, f = dx * fx + dy * fy, r = dx * Math.cos(S.h) - dy * Math.sin(S.h); if (Math.abs(f) < 3 && Math.abs(r) < 1.6 && sp > 10 && can('cy', 3)) fine(10, 'Надто близько до велосипедиста чи самоката!'); }
  for (let k = 0; k < 14 && birds.length < 12; k++) { const i = Math.round(S.x / B) + (Math.random() * 3 | 0) - 1, sd = Math.random() < .5 ? 1 : -1, bx = i * B + sd * (RW + 3 + Math.random() * 4), by = S.y + (Math.random() - .5) * 120; if (isWater(Math.floor(bx / B), Math.floor(by / B))) continue; birds.push({ x: bx, y: by, z: .1, fl: false, vx: 0, vy: 0, vz: 0 }); }
  for (let i = birds.length - 1; i >= 0; i--) { const b = birds[i]; if (!b.fl && Math.hypot(b.x - S.x, b.y - S.y) < 11) { b.fl = true; b.vx = (Math.random() - .5) * 6; b.vy = (Math.random() - .5) * 6; b.vz = 3 + Math.random() * 3; } if (b.fl) { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; } if (b.z > 14 || Math.hypot(b.x - S.x, b.y - S.y) > 150) birds.splice(i, 1); }
  const sk = segKind(S.x, S.y); S.inTun = sk === 'tunnel';
  if (sk === 'tunnel' && !S.lights && sp > 5) fine(5, 'У тунелі вмикай ближнє світло!', 'tl', 8);
  if (sk && sp < 1 && S.on) {                        /* вимушена зупинка (затор, ДТП, авто попереду, аварійка) — без штрафу */
    const hc = Math.cos(S.h), hsn = Math.sin(S.h);
    const forced = S.haz || cars.some(c => { const dx = c.x - S.x, dy = c.y - S.y, f = dx * fx + dy * fy, r = dx * hc - dy * hsn; return Math.hypot(dx, dy) < 9 || f > 0 && f < 30 && Math.abs(r) < 3.5; });
    if (forced) S.tStop = 0; else { S.tStop = (S.tStop || 0) + dt; if (S.tStop > 3 && can('stp', 8)) fine(5, 'Зупинка без потреби на мосту/в тунелі заборонена!'); }
  } else S.tStop = 0;
  if (sk !== S.k0 && sk) { toast(sk === 'tunnel' ? 'Тунель: фари, 40 км/год, без обгону й зупинок' : 'Міст: до 50 км/год. Перестроюватись і випереджати попутні можна, на зустрічну смугу — ні'); if (sk === 'tunnel') showQuiz('tunnel'); else if (AVV(Math.round(S.x / B)) && !S.bq) { S.bq = 1; showQuiz('bridge'); } } S.k0 = sk;
}
function approachers(i, j, me, fromRight) {
  const cx = i * B, cy = j * B;
  for (const o of cars.concat([PL()])) {
    if (o === me || o.amb || (o.player && me.player)) continue;
    const dc = Math.hypot(o.x - cx, o.y - cy); if (dc > 32 || dc < 3) continue;
    if ((cx - o.x) * Math.sin(o.h) + (cy - o.y) * Math.cos(o.h) <= 0) continue;
    if (!(o.v > .3 || o.wt > 0)) continue;
    const dh = Math.abs(angd(o.h, me.h)); if (dh < .8 || dh > 2.4) continue;
    if (fromRight && (o.x - me.x) * Math.cos(me.h) - (o.y - me.y) * Math.sin(me.h) <= 0) continue;
    return true;
  }
  return false;
}
function spawnPed() {
  const ci = Math.round(S.x / B), cj = Math.round(S.y / B), i = ci + ((Math.random() * 5 | 0) - 2), j = cj + ((Math.random() * 5 | 0) - 2), q = Math.random() * 4 | 0;
  const hd = q * PI / 2, dx = Math.sin(hd), dy = Math.cos(hd), rx = Math.cos(hd), ry = -Math.sin(hd), ax = Math.abs(dx) > .5 ? 'h' : 'v', rl = rule(i, j, ax);
  if (rl === 'round' || (rl === 'light' || rl === 'reg') && lightSt(i, j, ax) !== 'r') return;
  const a = crossW(i, j, ax) + 3.75, aw = armW(i, j, ax) + 1.3, px = i * B - dx * a, py = j * B - dy * a, sd = Math.random() < .5 ? 1 : -1, r = Math.random(), kind = r < .2 ? 1 : r < .3 ? 2 : r < .4 ? 4 : 0;
  const qx = px - S.x, qy = py - S.y, qd = Math.hypot(qx, qy), front = qx * Math.sin(S.h) + qy * Math.cos(S.h) > -8;
  if (qd > 220 || !(filling() ? qd > 30 : qd > (front ? 120 : 60))) return;          /* не «з нічого» поруч із гравцем */
  peds.push({ x: px + rx * aw * sd, y: py + ry * aw * sd, tx: px - rx * aw * sd, ty: py - ry * aw * sd, k: kind, sp: [1.3, 1.9, .9, 3.5, 1][kind], col: ['#c0392b', '#2980b9', '#27ae60', '#f1c40f', '#8e44ad', '#ecf0f1'][Math.random() * 6 | 0], ph: Math.random() * 6, cw: true });
}
/* v16: пішохід чи собака спершу чекає біля краю дороги далеко попереду (його видно заздалегідь),
   а вибігає лише тоді, коли ти під'їжджаєш і ще встигаєш загальмувати */
function jay(dog) {
  if (peds.some(p => p.wait)) return false;
  const r = roadAhead(AHEAD + Math.random() * 25); if (!r) return false; const { ax, dir, idx, p: q } = r;
  if (Math.abs((ax === 'v' ? S.x : S.y) - idx * B) >= (ax === 'v' ? rwV(idx) : rwH(idx))) return false;      /* гравець не на дорозі */
  const half = ax === 'v' ? rwV(idx) : rwH(idx), right = (ax === 'v' ? dir : -dir), sd = Math.random() < .7 ? right : -right;      /* частіше з правого боку */
  const at = lat => ax === 'v' ? [idx * B + lat, q] : [q, idx * B + lat], a = at(sd * (half + 1)), z = at(-sd * (half + 1));
  if (segKind(...at(0)) || solidAt(...a) || tunHill(...a) || isWater(Math.floor(a[0] / B), Math.floor(a[1] / B))) return false;
  peds.push(Object.assign({ x: a[0], y: a[1], tx: z[0], ty: z[1], ax, dir, wait: true }, dog ? { k: 3, sp: 3.5, col: '#8a5a2b', ph: 0, cw: false } : { k: 0, sp: 1.9, col: '#e67e22', ph: 0, cw: false }));
  return true;
}
function spawnAmb() {
  const ax = Math.abs(Math.cos(S.h)) > .7 ? 'v' : 'h', dir = ax === 'v' ? Math.sign(Math.cos(S.h)) : Math.sign(Math.sin(S.h));
  const p = (ax === 'v' ? S.y : S.x) - dir * (BEHIND + 5), idx = Math.round((ax === 'v' ? S.x : S.y) / B), m = ((p % B) + B) % B;
  if (Math.min(m, B - m) < 30 || cars.some(c => c.amb)) return false;
  const L = idx * B, x = ax === 'v' ? L : p, y = ax === 'v' ? p : L, nx = dir > 0 ? Math.ceil(p / B) : Math.floor(p / B);
  cars.push({ ty: 8, w: 2.1, l: 5.6, col: [255, 255, 255], cv: 17, x, y, h: ax === 'v' ? (dir > 0 ? 0 : PI) : (dir > 0 ? PI / 2 : -PI / 2), v: 12, axis: ax, dir, L, ni: ax === 'v' ? idx : nx, nj: ax === 'v' ? nx : idx, mode: 'lane', plan: 's', go: false, wt: 0, amb: true });
  toast('🚑 Швидка позаду! Прийми праворуч і зменш швидкість', 'bad'); return true;
}
function extra(dt, sp) {
  S.dazzle = Math.max(0, S.dazzle - dt * .8); const cr = S.car, fx = Math.sin(S.h), fy = Math.cos(S.h);
  if (S.on) { S.fuel -= (.01 + S.thr * .05 + S.rpm / 8000 * .02) * cr.cons * dt; if (S.fuel < 8 && S.fuel > 0 && can('lf', 40)) toast('Мало бензину! Шукай АЗС ⛽', 'bad'); if (S.fuel <= 0) { S.fuel = 0; S.on = false; toast('Бензин закінчився!', 'bad'); } }
  if (!S.walk && inStn(S.x, S.y) && sp < 1 && !S.on && S.fuel < cr.fuel) { S.fuel = Math.min(cr.fuel, S.fuel + 18 * dt); if (can('rf', 3)) toast('Заправляю авто...', 'ok'); }
  if (!EX && S.time > S.nextP) { S.nextP = S.time + 1.5; if (peds.length < 12) spawnPed(); }
  if (!EX && S.time > S.nextJ && sp > 8) S.nextJ = jay(Math.random() < .3 ? 3 : 0) ? S.time + 150 + Math.random() * 120 : S.time + 5;
  const me = PL();
  for (let i = peds.length - 1; i >= 0; i--) {
    const p = peds[i];
    if (p.hit) { p.ht -= dt; if (p.ht < 0) peds.splice(i, 1); continue; }
    if (p.wait) {
      const ax_ = p.x - S.x, ay_ = p.y - S.y, f_ = ax_ * fx + ay_ * fy, d_ = Math.hypot(ax_, ay_), along = p.ax === 'v' ? ay_ * p.dir : ax_ * p.dir, same = (p.ax === 'v' ? fy : fx) * p.dir > .8;
      if (d_ > 340 || f_ < 0 && unseen(p.x, p.y)) { peds.splice(i, 1); continue; }
      if (same && sp > 8 && along > 12 && along < Math.max(26, sp / 3.6 * 2.5) && Math.abs(p.ax === 'v' ? ax_ : ay_) < 16) { p.wait = false; toast(p.k === 3 ? '🐕 Собака вибігла на дорогу!' : '⚠ Пішохід вибіг на дорогу!', 'bad'); }
      else if (same && along < 12 && along > -30) p.wait = 'stay';      /* вже запізно вибігати: залишається стояти */
      continue;
    }
    const dx = p.tx - p.x, dy = p.ty - p.y, dd = Math.hypot(dx, dy);
    if (dd < .3 || Math.hypot(p.x - S.x, p.y - S.y) > 260) { peds.splice(i, 1); continue; }
    p.x += dx / dd * p.sp * dt; p.y += dy / dd * p.sp * dt; p.ph += dt * p.sp * 4;
    const rx = p.x - S.x, ry = p.y - S.y, f = rx * fx + ry * fy, r = rx * Math.cos(S.h) - ry * Math.sin(S.h);
    if (sp > 2 && circles(me).some(c => Math.hypot(c[0] - p.x, c[1] - p.y) < c[2] + .35)) { p.hit = true; p.ht = 3; burst(p.x, p.y, 20); S.shake = 1; S.flash = 1; thud(); S.speed *= .2; fine(p.k === 3 ? 15 : 40, p.k === 3 ? 'Збито собаку!' : 'Збито пішохода!'); hurt(6, zoneOf(PL(), p.x, p.y)); continue; }
    if (p.cw && onRoad(p.x, p.y) && sp > 8 && f > 0 && f < 10 && Math.abs(r) < 6 && can('ped', 4)) { fine(20, 'Не пропустив пішохода на переході!'); showQuiz('ped'); }
  }
  if (S.walk) return;
  const ci = Math.round(S.x / B), cj = Math.round(S.y / B);
  for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (let q = 0; q < 4; q++) if (hs(i, j, 11 + q) > .85) {
    const hd = q * PI / 2, dx = Math.sin(hd), dy = Math.cos(hd), aw = armW(i, j, Math.abs(dx) > .5 ? 'h' : 'v') + 1.5, px = i * B - dx * (SL + 55) + Math.cos(hd) * aw, py = j * B - dy * (SL + 55) - Math.sin(hd) * aw;
    if (Math.hypot(px - S.x, py - S.y) < 8 && fx * dx + fy * dy > .7 && sp > curLimit() + 8 && can('cam', 8)) { S.dazzle = .8; fine(15, 'Камера зафіксувала перевищення швидкості!'); }
  }
  if (S.time > S.nextAmb && sp > 5 && onRoad(S.x, S.y)) S.nextAmb = spawnAmb() ? S.time + 80 + Math.random() * 40 : S.time + 3;
  const ri = Math.round(S.x / B), rj = Math.round((S.y - 60) / B), y0 = rj * B + 60;
  if (hs(ri, rj, 9) > .93 && Math.abs(S.x - ri * B) < RW && Math.abs(S.y - y0) < 4) {
    const tf = trainFront(ri, rj);
    if (tf !== null && S.x > tf - 40 && S.x < tf + 4) { S.speed = 0; burst(S.x, S.y, 40); S.shake = 1; S.flash = 1; thud(); fine(50, 'Зіткнення з поїздом!', 'tr', 6); }
    else if (xingClosed(ri, rj) && sp > 3 && can('rl', 6)) { fine(25, 'Проїзд на закритий переїзд!'); showQuiz('rail'); }
  }
}
/* ---------- v10: смуги, перестроювання, затори ---------- */
function laneFree(c, veh, tL) {
  const along = c.axis === 'v' ? c.y : c.x;
  for (const o of veh) {
    if (o === c || o.ped) continue; const ol = c.axis === 'v' ? o.x : o.y; if (Math.abs(ol - tL) > 2.6 && !(o.tL !== undefined && o.axis === c.axis && Math.abs(o.tL - tL) < 1)) continue;
    const f = ((c.axis === 'v' ? o.y : o.x) - along) * c.dir, ag = c.agg && !o.player, back = ag ? -5.5 : -9 - Math.max(0, (o.v || 0) - c.v) * 1.6, fwd = (ag ? 6.5 : 11) + Math.max(0, c.v - (o.v || 0)) * 1.3;
    if (f > back && f < fwd) return false;
  }
  return true;
}
function laneAI(c, dt, veh, lead, lf, rd) {
  const lat = c.axis === 'v' ? c.x : c.y, dist = c.axis === 'v' ? (c.nj * B - c.y) * c.dir : (c.ni * B - c.x) * c.dir, ds = dist - slOf(c.ni, c.nj, c.axis);
  if (c.ln === undefined) c.ln = Math.abs(lat - rd * B) > LDIV ? 1 : 0;
  if (c.tL === undefined && c.v > .3) {
    let want = c.ln;
    if (c.plan === 'r' && ds < 90) want = 1; else if (c.plan === 'l' && ds < 90) want = 0;
    else if (lead && !lead.ped && lf < 24 && (lead.v || 0) < (c.cv + 4) * .7) want = 1 - c.ln;       /* об'їзд повільного */
    else if (lead && !lead.ped && (c.imp || 0) > 4 && lf < 30) want = 1 - c.ln;                          /* набридло їхати за повільним */
    else if (!c.agg && c.ln === 0 && !lead && Math.random() < dt * .06) want = 1;                     /* повертається праворуч */
    else if (c.agg && ds > 25 && Math.random() < dt * .55) want = 1 - c.ln;                            /* «шашки» */
    const solid = ds < 22 && ds > -3;
    if (c.plan !== 's' && want !== c.ln && (c.plan === 'r' ? 1 : 0) === want && (solid && !c.agg || ds < 5)) { c.plan = 's'; want = c.ln; }   /* не встиг зайняти потрібну смугу — їде прямо */
    if (want !== c.ln && (!solid || (c.agg || (c.imp || 0) > 10) && Math.random() < dt * 1.5) && (c.lcT || 0) < S.time) {
      const tL = laneOf(c.axis, c.dir, rd, want);
      if (laneFree(c, veh, tL)) { c.tL = tL; c.tln = want; c.lcT = S.time + (c.agg ? 1.2 : 4); c.sig = c.agg && c.nosig ? null : (want ? 'R' : 'L'); if (c.agg && Math.hypot(c.x - S.x, c.y - S.y) < 25 && can('cut', 25)) toast('⚠ Лихач перестроюється без попередження — тримай дистанцію!', 'bad'); }
      else if (c.plan !== 's' && ds < 6) c.plan = 's';                                                 /* не встиг — їде прямо */
    }
  }
  if (c.tL !== undefined) {
    const d = c.tL - lat, rate = (c.agg ? 3.3 : 2.1) * Math.min(1, .35 + c.v / 6), mv = Math.sign(d) * Math.min(Math.abs(d), rate * dt);
    if (c.v > .2) { if (c.axis === 'v') c.x += mv; else c.y += mv; }
    const h0 = c.axis === 'v' ? (c.dir > 0 ? 0 : PI) : (c.dir > 0 ? PI / 2 : -PI / 2), rs = (c.axis === 'v' ? 1 : -1) * Math.sign(d) * c.dir;
    c.h = h0 + rs * Math.min(.28, Math.atan2(rate, Math.max(2.5, c.v)));
    if (Math.abs(d) < .02) { c.L = c.tL; c.ln = c.tln; c.tL = undefined; c.h = h0; c.sig = null; }
  }
}
const rushHour = () => { const u = tod(); return u > 40 && u < 90 || u > 195 && u < 235; };
function jamV(c) { const a = c.axis === 'v' ? c.y : c.x; return Math.max(0, 1.2 + 3.6 * Math.sin(S.time * .5 + a * .06 * c.dir)); }
function avLane() {
  const i = Math.round(S.x / B), j = Math.round(S.y / B), dx = S.x - i * B, dy = S.y - j * B;
  if (AVV(i) && Math.abs(dx) < RA && Math.abs(dy) > rwH(j) && Math.abs(Math.cos(S.h)) > .8) { const dir = Math.sign(Math.cos(S.h)), nj = dir > 0 ? (dy < 0 ? j : j + 1) : (dy > 0 ? j : j - 1); return { ax: 'v', idx: i, dir, lat: dx, side: Math.sign(dx) * dir, ln: Math.abs(dx) > LDIV ? 1 : 0, ahead: (nj * B - S.y) * dir, sl: slOf(i, nj, 'v') }; }
  if (AVH(j) && Math.abs(dy) < RA && Math.abs(dx) > rwV(i) && Math.abs(Math.sin(S.h)) > .8) { const dir = Math.sign(Math.sin(S.h)), ni = dir > 0 ? (dx < 0 ? i : i + 1) : (dx > 0 ? i : i - 1); return { ax: 'h', idx: j, dir, lat: dy, side: -Math.sign(dy) * dir, ln: Math.abs(dy) > LDIV ? 1 : 0, ahead: (ni * B - S.x) * dir, sl: slOf(ni, j, 'h') }; }
  return null;
}
function carCap() { if (EX) return 0; return (S.jam ? 22 : 15) + cars.filter(c => c.rbc).length; }   /* ліміт для звичайних вулиць; проспекти мають свій — avCap() */
/* ---------- v11: шалений рух на проспектах ---------- */
const isNight = () => tod() > SUNSET - 12;
function avList(maxLat) {
  const ci = Math.round(S.x / B), cj = Math.round(S.y / B), L = [];
  for (let d = -3; d <= 3; d++) {
    if (AVV(ci + d)) { const lat = Math.abs(S.x - (ci + d) * B); if (lat < maxLat) L.push({ ax: 'v', idx: ci + d, lat }); }
    if (AVH(cj + d)) { const lat = Math.abs(S.y - (cj + d) * B); if (lat < maxLat) L.push({ ax: 'h', idx: cj + d, lat }); }
  }
  return L;
}
function avCount() { let n = 0; for (const c of cars) if (c.mode === 'lane' && !c.cyc && isAv(c.axis, c.axis === 'v' ? c.ni : c.nj)) n++; return n; }
function avCap() {
  if (EX || !avList(210).length) return 0;
  let n = rushHour() ? 80 : isNight() ? 68 : 60;
  if (S.jam) n += 24;
  if (bridgeNear()) n += 16;
  return n;
}
/* найближчий великий міст-арка (проспект через річку) */
function bridgeNear() {
  const ci = Math.round(S.x / B); let best = null;
  for (let d = -3; d <= 3; d++) { const i = ci + d; if (!AVV(i)) continue; const dx = Math.abs(S.x - i * B), dy = Math.abs(S.y - (RJ + .5) * B); if (dx < 240 && dy < 240 && (!best || dx < best.dx)) best = { i, dx }; }
  return best;
}
function newAvCar(br) {
  const AL = br ? [{ ax: 'v', idx: br.i, lat: 0 }] : avList(210); if (!AL.length) return;
  for (let t = 0; t < 12; t++) {
    const a = rnd_(AL), dir = Math.random() < .5 ? 1 : -1, along = a.ax === 'v' ? S.y : S.x;
    let p = along + (Math.random() < .5 ? -1 : 1) * (filling() ? 40 + Math.random() * 270 : BEHIND + Math.random() * 170);
    if (br) {            /* міст: або на самому мосту (якщо його ще не видно), або на під'їзді з боку, куди авто їде до мосту */
      const mid = (RJ + .5) * B;
      p = Math.random() < .4 ? RJ * B + 31 + Math.random() * (B - 62) : mid - dir * (B / 2 + Math.random() * 190);
    }
    const m = ((p % B) + B) % B;
    if (Math.min(m, B - m) < 30) continue;
    const ln = Math.random() < .5 ? 0 : 1, Lc = laneOf(a.ax, dir, a.idx, ln), x = a.ax === 'v' ? Lc : p, y = a.ax === 'v' ? p : Lc;
    if (!spawnOk(x, y)) continue;                            /* ніколи не «з нічого» на очах у гравця */
    if (cars.some(o => Math.hypot(o.x - x, o.y - y) < 10 || (Math.abs((a.ax === 'v' ? o.x : o.y) - Lc) < 2.4 && Math.abs((a.ax === 'v' ? o.y : o.x) - p) < (br ? 13 : 22)))) continue;
    const ty = TPICK[Math.random() * TPICK.length | 0], T = TY[ty], fastTy = isPass(ty);
    const agg = fastTy && Math.random() < (rushHour() ? .45 : isNight() ? .5 : .38);
    const cv = T.v + 1 + Math.random() * 3 + (agg ? 3 + Math.random() * 5.5 : 0);
    const nx = dir > 0 ? Math.ceil(p / B) : Math.floor(p / B);
    cars.push({ ty, cyc: false, sbus: false, w: T.w, l: T.l, col: rnd_(COLS), cv, x, y, h: a.ax === 'v' ? (dir > 0 ? 0 : PI) : (dir > 0 ? PI / 2 : -PI / 2), v: cv + 2, axis: a.ax, dir, L: Lc, ni: a.ax === 'v' ? a.idx : nx, nj: a.ax === 'v' ? nx : a.idx, mode: 'lane', plan: pick(), go: false, wt: 0, ln, agg, nosig: agg ? Math.random() < .55 : Math.random() < .2 });
    return;
  }
}
const jamGap = r => (r ? 18 : 38) + Math.random() * (r ? 35 : 55);
function startJam(a, quiet_, now) {
  const both = Math.random() < .45;
  S.jam = { ax: a.ax, idx: a.idx, dir: a.dir, dirs: both ? [a.dir, -a.dir] : [a.dir], until: S.time + 60 + Math.random() * 55 };
  const along = a.ax === 'v' ? S.y : S.x;
  const crash = Math.random() < .2 && !cars.some(c => c.cr); let n = 0;
  for (const d2 of S.jam.dirs) {
    const hd = a.ax === 'v' ? (d2 > 0 ? 0 : PI) : (d2 > 0 ? PI / 2 : -PI / 2);
    /* під час гри затор «виростає» лише там, куди гравець ще не бачить; машини поруч самі пригальмовують (jamV) */
    for (const ln of [0, 1]) for (let f = now ? (d2 === a.dir ? -80 : 15) : AHEAD + 2; f < (now ? 240 : 336); f += 6.6 + Math.random() * 2.2) {
      if (now && d2 === a.dir && f > -22 && f < 45) continue; const pp = along + a.dir * f, m = ((pp % B) + B) % B; if (Math.min(m, B - m) < 24) continue;
      const L = laneOf(a.ax, d2, a.idx, ln), x = a.ax === 'v' ? L : pp, y = a.ax === 'v' ? pp : L;
      if (cars.some(o => Math.hypot(o.x - x, o.y - y) < 5.5) || cars.length > 130) continue;
      const ty = TPICK[Math.random() * TPICK.length | 0], c = mkCar(ty, x, y, hd, { col: rnd_(COLS), cv: TY[ty].v + Math.random() * 2, ln, plan: pick(), agg: Math.random() < .3, nosig: Math.random() < .3 }); c.v = 1; n++;
    }
  }
  if (crash) { const pp = along + a.dir * (now ? 200 : 290), L = laneOf(a.ax, a.dir, a.idx, 1), m = ((pp % B) + B) % B; if (Math.min(m, B - m) > 24) { const x = a.ax === 'v' ? L : pp, y = a.ax === 'v' ? pp : L; sceneDamage(mkCar(0, x, y, (a.ax === 'v' ? (a.dir > 0 ? 0 : PI) : (a.dir > 0 ? PI / 2 : -PI / 2)) + .4, { cr: true, crt: 70, ln: 1 }), 'F', 75, .5); mkCar(2, a.ax === 'v' ? x : x + a.dir * 6, a.ax === 'v' ? y + a.dir * 6 : y, (a.ax === 'v' ? (a.dir > 0 ? 0 : PI) : (a.dir > 0 ? PI / 2 : -PI / 2)) - .5, { cr: true, crt: 70, ln: 1 }); } }
  if (!quiet_) { toast(crash ? '🚗🚗🚗 Затор: попереду ДТП у правій смузі! Тримай дистанцію' : both ? '🚗🚗🚗 Затор на проспекті в обидва боки! Тримай дистанцію, не «шашкуй»' : '🚗🚗🚗 Затор на проспекті! Тримай дистанцію, не «шашкуй»', 'bad'); S.jamN = (S.jamN || 0) + 1; if (S.jamN === 1 || Math.random() < .25) showQuiz('jam'); }
}
function jamStep(dt) {
  if (EX) return;
  const r = rushHour(); if (r !== S.rushOn) { S.rushOn = r; if (r && S.time > 5) toast('🚦 Година пік! На проспектах щільний рух і затори'); }
  if (S.jam && S.time > S.jam.until) { const a = avLane(); if (a && a.ax === S.jam.ax && a.idx === S.jam.idx) toast('🟢 Затор розсмоктався — рух відновлюється', 'ok'); S.jam = null; S.nextJam = S.time + jamGap(r); }
  if (S.jam) {
    const ax = S.jam.ax, idx = S.jam.idx;
    if (Math.abs((ax === 'v' ? S.x : S.y) - idx * B) > 300) S.jam = null;
    else if (Math.random() < dt * .7) { const c = rnd_(cars.filter(c => c.v < 1 && !c.cr && Math.hypot(c.x - S.x, c.y - S.y) < 70) || []); if (c) honk(c.x, c.y); }
  }
  if (!S.jam && S.time > (S.nextJam || 25)) { const a = avLane(); if (a && a.side > 0 && Math.abs(S.speed) > 10) startJam(a); else S.nextJam = S.time + 4; }
}
/* ---------- v20: рух машин по великому кільцю ---------- */
const mod = a => (a % TAU + TAU) % TAU;
const polar = (o, cx, cy) => ({ r: Math.hypot(o.x - cx, o.y - cy), a: Math.atan2(o.x - cx, o.y - cy) });
const rbPt = (cx, cy, a, r) => [cx + Math.sin(a) * r, cy + Math.cos(a) * r];
const NOOBS = ['timid', 'rude', 'cutter', 'lost'];
function rbDriver(c, share) { if (c.noob === undefined) c.noob = !c.amb && !c.cyc && !c.sbus && Math.random() < share ? NOOBS[Math.random() * NOOBS.length | 0] : null; }
function noobSay(c, msg) { if (!c.said && Math.hypot(c.x - S.x, c.y - S.y) < 28 && can('noob', 14)) { c.said = 1; toast(msg, 'bad'); } }
/* плавна крива (Без'є) для в'їзду та виїзду */
function bez(P0, h0, P3, h3) {
  const k = Math.hypot(P3[0] - P0[0], P3[1] - P0[1]) * .4, P1 = [P0[0] + Math.sin(h0) * k, P0[1] + Math.cos(h0) * k], P2 = [P3[0] - Math.sin(h3) * k, P3[1] - Math.cos(h3) * k], pts = [];
  for (let n = 0; n <= 12; n++) { const t = n / 12, u = 1 - t; pts.push([0, 1].map(q => u * u * u * P0[q] + 3 * u * u * t * P1[q] + 3 * u * t * t * P2[q] + t * t * t * P3[q])); }
  return pts;
}
function rbPath(c, pts) { c.poly = pts; c.cum = [0]; for (let k = 1; k < pts.length; k++) c.cum.push(c.cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]) + .001); c.s = 0; c.len = c.cum[c.cum.length - 1]; }
/* чи вільно в'їжджати в точці кута ae: колом їдуть так, що кут зменшується */
function rbClear(i, j, ae, c, reach, time) {
  const cx = i * B, cy = j * B;
  for (const o of cars.concat([PL()])) {
    if (o === c) continue; const q = polar(o, cx, cy); if (q.r > RBO + (o.mode === 'rb' ? 1.5 : .3) || q.r < RBI - 2) continue;
    const d = mod(q.a - ae), arc = d * q.r, v = o.v || 0;
    if ((TAU - d) * q.r < 6.5) return false;                                   /* ще не проїхав точку в'їзду */
    if (o.mode === 'rb' && o.rbp === 'ring' && o.bl === 'R' && o.left < d - .3) continue;   /* виїде раніше, ніж доїде */
    if (v < .6 ? arc < 8 : arc < reach + v * time) return false;
  }
  return true;
}
const rbCount = (i, j) => cars.filter(o => o.mode === 'rb' && o.ni === i && o.nj === j).length;
/* під'їзд до кільця: пропустити тих, хто на колі */
function rbYield(c, dt, ds) {
  const ae = c.h + PI - .45;
  if (c.amb) return rbClear(c.ni, c.nj, ae, c, 7, .4);
  if (ds > 5) return true;
  let ok;
  if (c.noob === 'rude') {                                                    /* лізе, майже не дивлячись */
    ok = rbClear(c.ni, c.nj, ae, c, 7, .45);
    if (ok && !rbClear(c.ni, c.nj, ae, c, 11, 2)) noobSay(c, '😤 Неумеха лізе на коло й не пропускає! Пригальмуй');
  } else if (c.noob === 'timid') {                                            /* чекає на величезне «вікно» і ще довго вагається */
    const free = rbClear(c.ni, c.nj, ae, c, 17, 3.2);
    if (c.hes === undefined) c.hes = 2 + Math.random() * 3.5;
    c.freeT = free ? (c.freeT || 0) + dt : 0; ok = c.freeT > c.hes;
    if (!ok && c.v < .5 && rbClear(c.ni, c.nj, ae, c, 10, 2)) noobSay(c, '🐢 Неумеха боїться виїхати на коло. Наберися терпіння');
  } else ok = rbClear(c.ni, c.nj, ae, c, 10, 2.2);
  if (ok && rbCount(c.ni, c.nj) >= 14) ok = false;
  if (!ok && c.v < .5) c.wt += dt;
  if (!ok && c.wt > 20 && rbClear(c.ni, c.nj, ae, c, 8, .8)) ok = true;       /* терпець урвався */
  return ok;
}
function startRing(c) {
  const i = c.ni, j = c.nj, cx = i * B, cy = j * B;
  rbDriver(c, .12);
  if (c.laps === undefined) c.laps = 0;
  const turn = c.amb ? 0 : c.plan === 'r' ? PI / 2 : c.plan === 'l' ? -PI / 2 : c.plan === 'u' ? PI : 0;
  c.nh = angd(c.h + turn, 0); const ae = c.h + PI - .45, ax_ = c.nh + .45;
  c.left = mod(ae - ax_) + c.laps * TAU;
  c.inner = !c.amb && !c.cyc && c.left > 2 && (c.laps > 0 || c.plan === 'l' || c.plan === 'u' || Math.random() < .35);
  c.a = ae; c.rr = RBL[1]; c.lane = 1; c.mode = 'rb'; c.rbp = 'in'; c.wt = 0; c.tL = undefined; c.sig = null; c.stk = 0; c.said = 0;
  rbPath(c, bez([c.x, c.y], c.h, rbPt(cx, cy, ae, RBL[1]), ae - PI / 2));
}
function rbExit(c) {
  const cx = c.ni * B, cy = c.nj * B, nh = c.nh, ax = Math.abs(Math.sin(nh)) > .5 ? 'h' : 'v', dir = ax === 'h' ? Math.sign(Math.sin(nh)) : Math.sign(Math.cos(nh)), idx = ax === 'v' ? c.ni : c.nj;
  const off = c.cyc ? (ax === 'v' ? (dir > 0 ? 2.2 : -2.2) : (dir > 0 ? -2.2 : 2.2)) : 0, L = (c.amb ? idx * B : laneOf(ax, dir, idx, 1)) + off, far = RBO + 4;
  const P3 = ax === 'v' ? [L, cy + dir * far] : [cx + dir * far, L];
  c.rbp = 'out'; c.nax = ax; c.ndir = dir; c.nL = L;
  rbPath(c, bez([c.x, c.y], c.h, P3, ax === 'v' ? (dir > 0 ? 0 : PI) : (dir > 0 ? PI / 2 : -PI / 2)));
}
function rbStep(c, dt, veh) {
  const cx = c.ni * B, cy = c.nj * B, nb = c.noob;
  let vt = c.amb ? 10 : c.cyc ? 4.5 : 7 + (c.cv % 1.6) + (c.agg ? 1.6 : 0);          /* 25–35 км/год */
  if (nb === 'timid') { vt = 4.2; if (c.rbp === 'ring' && Math.random() < dt * .09) c.tap = .8 + Math.random(); if (c.tap > 0) { c.tap -= dt; vt = 1.2; noobSay(c, '🐢 Неумеха гальмує посеред кола! Тримай дистанцію'); } }
  if (c.rbp === 'ring') {
    const gap = nb === 'rude' ? 1 : 2;
    for (const o of veh) {                                                   /* хто попереду в моїй смузі */
      if (o === c) continue; const q = polar(o, cx, cy); if (q.r > RBO + .6 || q.r < RBI - 2) continue;
      const rad = o.mode === 'rb' && o.rbp === 'ring' && o.cut ? Math.abs(q.r - c.rr) - .6 : Math.abs(q.r - c.rr);
      if (rad > ((o.w || 1) + c.w) / 2 + .55) continue;
      const d = mod(c.a - q.a); if (d > 1.7) continue;
      const free = Math.max(0, d * c.rr - (c.l + (o.l || 1)) / 2 - gap);
      vt = Math.min(vt, free * .9, Math.sqrt(9 * free) + (o.mode === 'rb' || o.player ? (o.v || 0) * .8 : 0));
    }
    /* перестроювання між смугами кола */
    const need = c.left < 1.9 ? 1 : c.inner ? 0 : 1, cutting = nb === 'cutter' && c.lane === 0;
    if (need !== c.lane && !cutting) {
      let free = true;
      for (const o of veh) { if (o === c || o.ped) continue; const q = polar(o, cx, cy); if (q.r > RBO + .6 || Math.abs(q.r - RBL[need]) > 2.6) continue; const f = angd(c.a, q.a) * RBL[need]; if (f < (nb === 'rude' ? 7 : 9) && f > (nb === 'rude' ? -5 : -8 - (o.v || 0) * .7)) { free = false; break; } }
      if (free) c.lane = need;
      else if (need === 1 && c.left < 1) vt = Math.min(vt, 5);
    }
    const dr = RBL[c.lane] - c.rr, shift = Math.sign(dr) * Math.min(Math.abs(dr), (c.v > .5 ? 1.9 : 0) * dt); c.rr += shift;
    c.bl = Math.abs(dr) > .3 ? (dr > 0 ? 'R' : 'L') : c.left < 1.05 ? 'R' : null;
    if (nb === 'lost') c.bl = c.left < 1.05 ? null : 'L';                       /* неумеха плутає поворотники */
    if (nb === 'rude' || nb === 'cutter') { if (c.left < 1.05) c.bl = null; }
    c.v += Math.max(-9 * dt, Math.min(2.4 * dt, vt - c.v));
    const da = c.v * dt / c.rr; c.a -= da; c.left -= da;
    const p = rbPt(cx, cy, c.a, c.rr); c.x = p[0]; c.y = p[1]; c.h = angd(c.a - PI / 2 + (Math.abs(dr) > .05 ? Math.sign(dr) * -.16 : 0), 0);
    if (c.left <= (cutting ? .22 : 0)) {
      if (cutting) { c.cut = true; c.bl = null; noobSay(c, '⚠ Неумеха виїжджає з внутрішньої смуги навпростець!'); rbExit(c); }
      else if (c.rr > RBL[1] - 1.2) rbExit(c);
      else { c.left += TAU; c.inner = false; }                                   /* не встиг перестроїтися — ще одне коло */
    }
  } else {                                                                      /* в'їзд або виїзд по кривій */
    const fx = Math.sin(c.h), fy = Math.cos(c.h), rx = Math.cos(c.h), ry = -Math.sin(c.h);
    for (const o of veh) { if (o === c || c.ghost > S.time && !o.player) continue; const dx = o.x - c.x, dy = o.y - c.y, f = dx * fx + dy * fy, r = dx * rx + dy * ry; if (f > 0 && f < 14 && Math.abs(r) < ((o.w || 1) + c.w) / 2 + .35) { const free = Math.max(0, f - (c.l + (o.l || 1)) / 2 - 1); vt = Math.min(vt, free * .9 + (o.mode === 'rb' ? (o.v || 0) * .5 : 0)); if (o.player && c.v < .3 && can('rbhonk', 4)) honk(c.x, c.y); } }
    if (c.stk > 6) { c.ghost = S.time + 2; c.stk = 0; }                        /* розводимо «мертвий вузол» */
    if (c.rbp === 'out') c.bl = nb === 'lost' || nb === 'cutter' || nb === 'rude' ? null : 'R';
    c.v += Math.max(-8 * dt, Math.min(2.4 * dt, vt - c.v));
    c.s = Math.min(c.len, c.s + c.v * dt); let k = 1; while (k < c.cum.length - 1 && c.cum[k] < c.s) k++;
    const A = c.poly[k - 1], Bp = c.poly[k], f = (c.s - c.cum[k - 1]) / (c.cum[k] - c.cum[k - 1]);
    c.x = A[0] + (Bp[0] - A[0]) * f; c.y = A[1] + (Bp[1] - A[1]) * f; c.h = Math.atan2(Bp[0] - A[0], Bp[1] - A[1]);
    if (c.s >= c.len) {
      if (c.rbp === 'in') { c.rbp = 'ring'; c.ringAt = S.time; c.h = angd(c.a - PI / 2, 0); }
      else {
        const ci = c.ni, cj = c.nj; c.mode = 'lane'; c.axis = c.nax; c.dir = c.ndir; c.L = c.nL; c.h = c.ndir > 0 ? (c.nax === 'v' ? 0 : PI / 2) : (c.nax === 'v' ? PI : -PI / 2); c.ln = 1;
        if (c.axis === 'v') c.x = c.L; else c.y = c.L;
        c.ni = c.axis === 'v' ? ci : ci + c.dir; c.nj = c.axis === 'v' ? cj + c.dir : cj; c.plan = c.amb ? 's' : pick(); c.go = false; c.wt = 0; c.bl = null; c.rbT = null; c.laps = undefined; c.cut = false; c.hes = undefined; c.freeT = 0;
      }
    }
  }
  c.brake = vt < c.v - .3 || c.v < .4;
}
/* підтримуємо жвавий рух на кільці поруч із гравцем */
function rbSpawn(i, j, onRing) {
  const cx = i * B, cy = j * B, ty = TPICK[Math.random() * TPICK.length | 0], T = TY[ty];
  if (!isPass(ty) && onRing) return false;
  const r = Math.random(), plan = r < .3 ? 's' : r < .6 ? 'l' : r < .8 ? 'r' : 'u', q = Math.random(), laps = q < .5 ? 0 : q < .8 ? 1 : 2;
  const o = { ty, w: T.w, l: T.l, col: rnd_(COLS), cv: T.v + Math.random() * 2, v: 6, cyc: false, sbus: false, go: false, wt: 0, ln: 1, plan, laps, agg: Math.random() < .12, nosig: false, rbc: 1, rbT: i + ',' + j, mode: 'lane' };
  rbDriver(o, .28);
  if (onRing) {
    const a = Math.random() * TAU, lane = Math.random() < .55 ? 1 : 0, p = rbPt(cx, cy, a, RBL[lane]);
    if (Math.hypot(p[0] - S.x, p[1] - S.y) < 20 || cars.some(k => Math.hypot(k.x - p[0], k.y - p[1]) < 11)) return false;
    Object.assign(o, { x: p[0], y: p[1], h: angd(a - PI / 2, 0), a, rr: RBL[lane], lane, mode: 'rb', rbp: 'ring', ni: i, nj: j, axis: 'v', dir: 1, L: cx + LN, left: .6 + Math.random() * 5 + laps * TAU, ringAt: -9 });
    o.nh = angd(Math.round(mod(a - o.left - .45) / (PI / 2)) * PI / 2, 0); o.left = mod(a - o.nh - .45) + laps * TAU; if (o.left < 1.9 && lane === 0) o.left += TAU; o.inner = lane === 0;
    cars.push(o); return true;
  }
  const arm = Math.random() * 4 | 0, ab = arm * PI / 2, h = angd(ab + PI, 0), far = Math.random() < .7, d = far ? 62 + Math.random() * 42 : 140 + Math.random() * 60;
  const x = cx + Math.round(Math.sin(ab)) * d + Math.round(Math.cos(h)) * LN, y = cy + Math.round(Math.cos(ab)) * d - Math.round(Math.sin(h)) * LN;
  const dx = x - S.x, dy = y - S.y, ds = Math.hypot(dx, dy), f = dx * Math.sin(S.h) + dy * Math.cos(S.h);
  /* лише там, куди гравець не дивиться (позаду чи збоку за будинками), або дуже далеко */
  if (!(filling() ? fillOk(x, y) : unseen(x, y) || ds > 55 && f < ds * .6)) return false;
  if (cars.some(k => Math.hypot(k.x - x, k.y - y) < 11)) return false;
  const ax = arm % 2 ? 'h' : 'v', dir = ax === 'v' ? Math.round(Math.cos(h)) : Math.round(Math.sin(h));
  Object.assign(o, { x, y, h, axis: ax, dir, L: ax === 'v' ? x : y, ni: i, nj: j });
  cars.push(o); return true;
}
function rbTraffic() {
  if (EX) return;
  const ci = Math.round(S.x / B), cj = Math.round(S.y / B); let best = null, bd = 190;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (isRB(ci + a, cj + b)) { const d = Math.hypot((ci + a) * B - S.x, (cj + b) * B - S.y); if (d < bd) { bd = d; best = [ci + a, cj + b]; } }
  if (!best) return;
  const [i, j] = best, key = i + ',' + j, have = () => cars.filter(c => c.rbT === key).length, want = rushHour() ? 18 : 14;
  if (filling()) {
    for (let n = 0; n < 60 && rbCount(i, j) < 7; n++) rbSpawn(i, j, true);
    for (let n = 0; n < 60 && have() < want; n++) rbSpawn(i, j, false);
  } else if (have() < want && can('rbsp', .5)) for (let n = 0; n < 8 && !rbSpawn(i, j, false); n++);
}
/* правила для гравця на кільці */
function rbRules(dt, sp) {
  const n = nearRB(S.x, S.y, RBO + 14);
  if (!n) { S.rb = null; return; }
  const key = n.i + ',' + n.j, a = Math.atan2(S.x - n.cx, S.y - n.cy);
  if (!S.rb || S.rb.key !== key) {
    S.rb = { key, on: false, acc: 0, laps: 0, wrong: 0, a, lane: 1, t: 0 };
    if (!done.rb) { done.rb = 1; toast('↻ Велике коло: 2 смуги, рух проти годинникової. Дай дорогу тим, хто на колі; перед виїздом — правий поворотник (E)'); }
  }
  const R = S.rb, da = angd(a, R.a); R.a = a;
  const nose = [S.x + Math.sin(S.h) * S.car.l / 3, S.y + Math.cos(S.h) * S.car.l / 3], rn = Math.hypot(nose[0] - n.cx, nose[1] - n.cy);
  if (!R.on && (rn < RBO - .8 || n.d < RBO - .8)) {                             /* в'їзд на коло */
    R.on = true; R.acc = 0; R.laps = 0; R.t = 0; R.lane = 1;
    if (sp > 3 && S.speed > 0) {
      const an = Math.atan2(nose[0] - n.cx, nose[1] - n.cy);
      const cut = cars.some(c => {
        if (c.mode !== 'rb' || c.rbp !== 'ring' || c.ni !== n.i || c.nj !== n.j || c.v < 1.5) return false;
        if (c.noob === 'rude' && S.time - c.ringAt < 3) return false;           /* той сам вліз без черги */
        const d = mod(c.a - an);
        if ((TAU - d) * c.rr < 2.5) return true;                                /* вліз прямо в борт */
        if (c.left < d - .25 && c.bl === 'R') return false;                     /* виїжджає раніше */
        return d < 1.6 && d * c.rr < 4 + c.v * 1.5;
      });
      if (cut) fine(10, 'Не дав дорогу на колі!', 'rbY', 6);
    }
  } else if (R.on && n.d > RBO + .8) {                                          /* виїзд */
    R.on = false;
    if (Math.abs(R.acc) > .35 && sp > 3) {
      if (!(S.sR || S.time - (S.lastR === undefined ? -99 : S.lastR) < 4)) fine(3, 'Виїзд з кола без правого поворотника!', 'rbX', 3);
      S.sL = S.sR = false; showQuiz('round');
    }
  }
  if (R.on) {
    R.t += dt; R.acc -= da;
    if (R.acc > (R.laps + 1) * TAU) { R.laps++; toast('🔄 Коло №' + R.laps + ' пройдено!', 'ok'); }
    if (da > 0 && sp > 4 && S.speed > 0 && n.d < RBO - 1.5) { R.wrong += dt; if (R.wrong > 1.2) fine(10, 'Рух по колу назустріч потоку! Їдь проти годинникової стрілки', 'rbW', 6); } else R.wrong = 0;
    const lane = n.d > RBD + .8 ? 1 : n.d < RBD - .8 ? 0 : R.lane;
    if (lane !== R.lane) { R.lane = lane; if (R.t > 2 && sp > 3 && !(S.sL || S.sR || S.time - S.lastL < 3 || S.time - (S.lastR === undefined ? -99 : S.lastR) < 3)) fine(3, 'Перестроювання на колі без поворотника!', 'rbL', 8); }
  }
  if (n.d < RBI + 3 && corners(PL()).some(p => Math.hypot(p[0] - n.cx, p[1] - n.cy) < RBI - .15)) {   /* бордюр острівця */
    S.x = S.px; S.y = S.py; S.h = S.ph0; S.speed *= -.25;
    if (corners(PL()).some(p => Math.hypot(p[0] - n.cx, p[1] - n.cy) < RBI - .15)) { const d = Math.hypot(S.x - n.cx, S.y - n.cy) || 1; S.x += (S.x - n.cx) / d * .12; S.y += (S.y - n.cy) / d * .12; }
    if (can('isl', 3)) { if (sp > 6) hurt(Math.min(12, sp * .4), zoneOf(PL(), n.cx, n.cy)); fine(sp > 6 ? 10 : 3, 'Заїзд на острівець кола!'); }
  }
}
function startTurn(c) {
  const cx = c.ni * B, cy = c.nj * B, nh = c.plan === 's' ? c.h : c.h + (c.plan === 'r' ? PI / 2 : -PI / 2);
  const ax = Math.abs(Math.sin(nh)) > .5 ? 'h' : 'v', dir = ax === 'h' ? Math.sign(Math.sin(nh)) : Math.sign(Math.cos(nh));
  const off = c.cyc ? (ax === 'v' ? (dir > 0 ? 2.2 : -2.2) : (dir > 0 ? -2.2 : 2.2)) : 0;
  const ni2 = ax === 'v' ? c.ni : c.nj, av1 = isAv(c.axis, c.axis === 'v' ? c.ni : c.nj), ln2 = !isAv(ax, ni2) || c.cyc ? 1 : c.plan === 'r' ? 1 : c.plan === 'l' ? 0 : av1 && c.ln !== undefined ? c.ln : (Math.random() < .5 ? 0 : 1);
  const L2 = (c.amb ? ni2 * B : laneOf(ax, dir, ni2, ln2)) + off; c.tL = undefined; c.sig = null; c.nln = ln2;
  const P0 = [c.x, c.y], P2 = ax === 'v' ? [L2, cy + dir * rwH(c.nj)] : [cx + dir * rwV(c.ni), L2];
  let P1 = [(P0[0] + P2[0]) / 2, (P0[1] + P2[1]) / 2]; if (c.plan !== 's') P1 = c.axis === 'v' ? [c.x, L2] : [L2, c.y];
  const pts = [];
  for (let k = 0; k <= 8; k++) { const t = k / 8, u = 1 - t; pts.push([u * u * P0[0] + 2 * u * t * P1[0] + t * t * P2[0], u * u * P0[1] + 2 * u * t * P1[1] + t * t * P2[1]]); } c.rb = false;
  c.poly = pts; c.cum = [0]; for (let k = 1; k < pts.length; k++) c.cum.push(c.cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]) + .001);
  c.s = 0; c.len = c.cum[c.cum.length - 1]; c.nax = ax; c.ndir = dir; c.nL = L2; c.nh = nh; c.mode = 'turn';
}
/* =====================================================================
   v25: сигнал гравця, дальнє світло, нетерплячі водії (спільне для міста й траси)
   ===================================================================== */
/* Повільна їзда гравця: S.slow — їдемо помітно повільніше за ліміт і нас ніхто не стримує спереду */
function slowStep(dt) {
  const sp = Math.abs(S.speed), lim = curLimit(), fx = Math.sin(S.h), fy = Math.cos(S.h);
  let blocked = false;
  if (S.speed > 0) for (const c of cars) { const dx = c.x - S.x, dy = c.y - S.y, f = dx * fx + dy * fy; if (f > 0 && f < 35 && Math.abs(dx * fy - dy * fx) < 3.5) { blocked = true; break; } }
  const slow = S.on && !S.paused && S.thr > .1 && S.speed > 3 && sp < lim * .6 && !blocked && !S.inZ && !S.jam && !(S.hb);
  S.slow = slow;
  S.slowT = slow ? (S.slowT || 0) + dt : Math.max(0, (S.slowT || 0) - dt * 2);
  if (S.slowT > 25 && (S.queue || 0) >= 3) fine(2, 'Ти створюєш затор: їдь не повільніше за потік', 'slow', 15);
  S.queue = 0;
}
/* Нетерплячість водія (c.imp, с): росте, коли він застряг у колоні за повільним гравцем (прямо чи через ланцюжок машин) */
function impStep(c, dt, lead) {
  const by = !!(lead && !lead.ped && (lead.player ? S.slow : lead.byP));
  c.byP = by;
  c.imp = by ? (c.imp || 0) + dt * (c.agg ? 1.8 : 1) : Math.max(0, (c.imp || 0) - dt * 2);
  if (by && c.imp > 3) S.queue = (S.queue || 0) + 1;
  if (c.imp >= 5) nerv(c, dt, c.imp);
  return c.imp;
}
function nerv(c, dt, imp) {
  c.nvT = (c.nvT === undefined ? 0 : c.nvT) - dt;
  if (c.nvT <= 0) { honk(c.x, c.y); c.nvT = imp > 12 ? 1.3 + Math.random() * .8 : 3 + Math.random() * 2.5; }
  if (imp > 10 && c.dzS === undefined && (c.flT || 0) < S.time) { c.dzS = S.time; c.flT = S.time + 8 + Math.random() * 4; }
  if (imp > 9 && Math.hypot(c.x - S.x, c.y - S.y) < 40 && can('nerv', 18)) toast('🚗💢 Позаду збирається колона й нервує: їдь швидше або притисни праворуч', 'bad');
}
/* Сигнал гравця (C): водії в радіусі 60 м чують. Ті, що попереду в твоїй смузі, прискорюються (на трасі ще й беруться правіше);
   лихачі можуть посигналити у відповідь; пішоходи поспішають. */
function hornStep(dt) {
  const on = !!S.horn, fresh = on && !S.hornPrev; S.hornPrev = on;
  if (!on) return;
  const fx = Math.sin(S.h), fy = Math.cos(S.h);
  for (const c of cars) {
    if (c.cr || c.twk || c.amb) continue;
    const dx = c.x - S.x, dy = c.y - S.y; if (Math.hypot(dx, dy) > 60) continue;
    const f = dx * fx + dy * fy, r = Math.abs(dx * fy - dy * fx);
    c.hornT = S.time + 2.5;
    c.hornFront = f > 2 && r < 5 && Math.cos(c.h - S.h) > .5;
    if (fresh && c.hornFront && !c.cyc && Math.random() < .5) { c.hnT = S.time + 4; if (!c.nosig && c.hw) { c.sig = 'R'; c.sigU = S.time + 1.5; } }
    if (fresh && !c.cyc && c.agg && !c.hornFront && Math.random() < .35) setTimeout(() => honk(c.x, c.y), 300 + Math.random() * 500);
  }
  if (fresh) for (const p of peds) if (!p.hit && !p.hh && Math.hypot(p.x - S.x, p.y - S.y) < 20) { p.hh = 1; p.sp *= 1.5; }
}
const hurried = c => c.hornFront && c.hornT > S.time;
/* Дальнє світло: зустрічні в смузі променя засліплені (c.dazT) — сповільнюються, тримаються ближче до узбіччя й блимають фарами */
function dazzleStep() {
  if (!(S.high && night() > .4)) return;
  const fx = Math.sin(S.h), fy = Math.cos(S.h); let any = false;
  for (const c of cars) {
    if (c.amb || c.cr || c.twk) continue;
    const dx = c.x - S.x, dy = c.y - S.y, f = dx * fx + dy * fy;
    if (f > 5 && f < 90 && Math.abs(dx * fy - dy * fx) < 10 && Math.abs(angd(c.h, S.h)) > 2.5) { any = true; c.dazT = S.time + 5; if (c.dzS === undefined) c.dzS = S.time; }
  }
  if (any && can('dz', 8)) { S.dazzle = .7; fine(3, 'Дальнє світло засліплює зустрічних! Перемкни на ближнє (K)'); }
}
/* Блимання: тричі перемикає ближнє/дальнє (c.hiOn — дальнє горить). Повертає true, поки водій засліплений. */
function dazzleTick(c) {
  if (c.dzS !== undefined) {
    const t = S.time - c.dzS - .4;
    c.hiOn = t > 0 && t < .96 && t % .32 < .16;
    if (c.hiOn && Math.abs(angd(c.h, S.h)) > 2.5 && (c.x - S.x) * Math.sin(S.h) + (c.y - S.y) * Math.cos(S.h) > 0 && Math.hypot(c.x - S.x, c.y - S.y) < 70) S.dazzle = Math.max(S.dazzle, .22);
    if (c.dazT > S.time && S.time - c.dzS > 7) c.dzS = S.time;                      /* досі сліплять — блимає ще раз */
    else if (!(c.dazT > S.time) && S.time - c.dzS > 1.6) { c.dzS = undefined; c.hiOn = false; }
  }
  return c.dazT > S.time;
}
/* Місто: засліплений водій на звичайній вулиці зміщується до правого краю смуги й повертається назад */
function dazzleShift(c, dt, on) {
  if (c.mode !== 'lane' || c.tL !== undefined || isAv(c.axis, c.axis === 'v' ? c.ni : c.nj)) { c.dzOff = 0; return; }
  const o = c.dzOff || 0; if (!on && !o) return;
  const n = o + Math.max(-dt * 1.2, Math.min(dt * 1.2, (on ? 1 : 0) - o)); c.dzOff = n;
  const sg = c.axis === 'v' ? c.dir : -c.dir;
  if (c.axis === 'v') c.x = c.L + sg * n; else c.y = c.L + sg * n;
}

function aiStep(c, dt, veh) {
  if (c.hw && !c.cr && !c.twk) { HW.ai(c, dt, veh); return; }          /* розбите авто на трасі більше не їде й не смикається */
  if (typeof YV !== 'undefined' && !c.twk && !c.cr && (c.mode === 'lane' || c.yd) && YV.step(c, dt, veh)) return;
  if (typeof GAS !== 'undefined' && !c.twk && !c.cr && c.mode === 'lane' && GAS.step(c, dt, veh)) return;
  if (typeof NB !== 'undefined' && !c.twk && !c.cr && c.mode === 'lane' && NB.step(c, dt, veh)) return;
  if (c.twk) { towStep(c, dt, veh); return; }
  if (c.mode === 'rb' && !c.cr) { c.stk = c.v < .3 ? (c.stk || 0) + dt : 0; if (c.hold > S.time) { c.v = 0; c.brake = true; return; } rbStep(c, dt, veh); return; }
  if (c.cr) { c.crt -= dt; if (c.kind) wreckStep(c, dt); else if (Math.random() < dt * 8) parts.push({ x: c.x, y: c.y, z: 1, vx: 0, vy: 0, vz: 1.3, l: 2, m: 2.5, s: false }); return; }
  const road = c.axis === 'v' ? c.ni : c.nj, onAv = c.mode === 'lane' && isAv(c.axis, road);
  let vt = c.cv + (onAv && !c.cyc && !c.jam && !c.sbus && !c.amb && !(c.panic !== undefined) ? 4 : 0) + (c.agg && !c.jam ? 3.5 : 0) + (hurried(c) && !c.cyc ? 3 : 0), stop = false, blockP = false;
  if (S.jam && c.mode === 'lane' && !c.amb && c.axis === S.jam.ax && road === S.jam.idx && S.jam.dirs.includes(c.dir)) vt = Math.min(vt, jamV(c));
  if (c.panic !== undefined) { if (c.panic > 0) c.panic -= dt; else if (c.stopFor > 0) { if (!c.warned) { c.warned = 1; toast('🛑 Авто попереду різко гальмує!', 'bad'); noise(.5, 1500, .14); } c.stopFor -= dt; c.v = Math.max(0, c.v - 7.5 * dt); c.brake = true; if (c.axis === 'v') c.y += c.dir * c.v * dt; else c.x += c.dir * c.v * dt; return; } else delete c.panic; } c.stk = c.v < .3 ? (c.stk || 0) + dt : 0;
  const fx = Math.sin(c.h), fy = Math.cos(c.h), rx = Math.cos(c.h), ry = -Math.sin(c.h);
  let lead = null, lf = 99; let gap = c.agg ? 1.6 : 3; if ((c.imp || 0) > 8) gap = 1.2;
  const atRB = c.mode === 'lane' && isRB(c.ni, c.nj) ? Math.abs(c.axis === 'v' ? c.nj * B - c.y : c.ni * B - c.x) - RBS - c.l / 2 : 99;
  for (const o of veh) { if (o === c || o.pass === c && S.time < o.passT || c.passAll > S.time && o.cr || atRB < 9 && (o.mode === 'rb' && o.rbp === 'ring' || o.player && nearRB(o.x, o.y, RBO + .3))) continue; const dx = o.x - c.x, dy = o.y - c.y, f = dx * fx + dy * fy, r = dx * rx + dy * ry; if (o.player && f > 0 && f < 12 && Math.abs(r) < 2.4) blockP = true; if (f > 0 && f < 35 + c.v * 1.3 && Math.abs(r) < (o.walk ? 4.4 : 2.4)) { const d = Math.max(0, f - (c.l + o.l) / 2 - gap); vt = Math.min(vt, d * .9, Math.sqrt(9 * d) + (o.v || 0) * .8); if (f < lf) { lf = f; lead = o; } } }
  if (c.hold > S.time) { vt = 0; c.v = 0; }
  if (!c.cyc && !c.amb && !c.sbus) { impStep(c, dt, lead); const dzOn = dazzleTick(c); if (dzOn) vt = Math.min(vt, c.cv * .55); dazzleShift(c, dt, dzOn || c.hnT > S.time); if ((c.imp || 0) > 5) vt = Math.max(vt, Math.min(c.cv + 4, vt + 2)); }
  if ((blockP || c.agg && lead && !lead.ped) && c.v < .3) { c.hk = (c.hk || 0) + dt; if (c.hk > (c.agg ? 1.4 : 3)) { c.hk = c.agg ? -2 - Math.random() * 3 : -4; honk(c.x, c.y); } } else c.hk = 0;
  if (onAv && !c.cyc && !c.amb && !c.sbus && !c.cr) laneAI(c, dt, veh, lead, lf, road);
  if (c.mode === 'lane') {
    const dist = c.axis === 'v' ? (c.nj * B - c.y) * c.dir : (c.ni * B - c.x) * c.dir, r = rule(c.ni, c.nj, c.axis), ds = dist - ((r === 'round' ? RBS - .5 : slOf(c.ni, c.nj, c.axis)) + c.l / 2 + .5);
    c.bl = c.sig || (c.plan !== 's' && ds < 45 && !c.nosig ? (c.plan === 'l' ? 'L' : 'R') : null);
    if (c.plan !== 's' && (r !== 'round' || ds < 40)) vt = Math.min(vt, 8);
    if (c.sbus && dist > 45) { if (c.bt === undefined) c.bt = 12 + Math.random() * 20; c.bt -= dt; if (c.bt < 0 && !(c.stp > 0)) c.stp = 10; if (c.stp > 0) { vt = 0; if (c.v < .3) { c.stp -= dt; if (!c.kids) { c.kids = 1; for (let q = 0; q < 3; q++) { const sx = c.x + rx * 2.2 + (Math.random() - .5) * 3 * fx, sy = c.y + ry * 2.2 + (Math.random() - .5) * 3 * fy; peds.push({ x: sx, y: sy, tx: sx + rx * 9, ty: sy + ry * 9, k: 1, sp: 1.8, col: ['#ff5fa0', '#3fd0ff', '#ffd83f'][q], ph: q, cw: false }); } } } if (c.stp <= 0) { c.bt = 30 + Math.random() * 30; c.kids = 0; c.stp = 0; } } }
    if (c.axis === 'v' && !c.amb) { const sg = c.dir > 0 ? c.nj - 1 : c.nj; if (hs(c.ni, sg, 9) > .93) { const dd = (sg * B + 60 - c.y) * c.dir; if (dd > 0 && dd < 70 && xingClosed(c.ni, sg)) vt = Math.min(vt, Math.sqrt(2 * 3.5 * Math.max(0, dd - 9))); } }
    if (c.amb && r === 'round' && ds < 12 && ds > -3 && !rbYield(c, dt, ds)) vt = Math.min(vt, Math.sqrt(7 * Math.max(0, ds)));
    if (ds > -3 && !c.amb) {
      if (r === 'round' && ds < 30) { vt = Math.min(vt, ds < 10 ? 6.5 : 9); if (!rbYield(c, dt, ds)) stop = true; }
      if (r === 'equal' && ds < 25) { vt = Math.min(vt, 7); if (approachers(c.ni, c.nj, c, true) && c.wt < 5) { stop = true; if (c.v < .5) c.wt += dt; } }
      if (r === 'light' || r === 'reg') { const st = lightSt(c.ni, c.nj, c.axis); if (st === 'r' || (st === 'y' && !c.agg && ds > c.v * c.v / 8 + 2)) stop = true; }
      if ((r === 'stop' || r === 'yield') && !c.go) { stop = true; if (ds < 1 && c.v < .4) { c.wt += dt; if (c.wt > (r === 'stop' ? 1 : .2) && !busy(c.ni, c.nj, c, c.plan === 'l')) { c.go = true; c.wt = 0; } } }
      if (c.plan === 'l' && ds < 3 && !c.go && r !== 'stop' && r !== 'yield' && busy(c.ni, c.nj, c, true)) stop = true;
      if (stop) vt = Math.min(vt, ds <= .3 ? 0 : Math.sqrt(2 * 3.5 * ds));
    }
    c.v += Math.max(-(vt < c.v - 4 ? 9 : 6) * dt, Math.min((c.agg ? 3 : 2.2) * dt, vt - c.v)); c.brake = vt < c.v - .3 || stop && c.v < 2;
    if (c.axis === 'v') c.y += c.dir * c.v * dt; else c.x += c.dir * c.v * dt;
    if (r === 'round') { if (!stop && ds < .8) startRing(c); }
    else if (dist <= crossW(c.ni, c.nj, c.axis)) startTurn(c);
  } else {
    if (c.plan === 's') c.bl = null; vt = Math.min(vt, c.rb ? 6 : c.plan === 's' ? c.cv + (isAv(c.nax, c.nax === 'v' ? c.ni : c.nj) ? 4 : 0) : 6.5); c.v += Math.max(-6 * dt, Math.min(2.2 * dt, vt - c.v)); c.brake = false;
    c.s = Math.min(c.len, c.s + c.v * dt); let k = 1; while (k < c.cum.length - 1 && c.cum[k] < c.s) k++;
    const A = c.poly[k - 1], Bp = c.poly[k], f = (c.s - c.cum[k - 1]) / (c.cum[k] - c.cum[k - 1]);
    c.x = A[0] + (Bp[0] - A[0]) * f; c.y = A[1] + (Bp[1] - A[1]) * f; c.h = Math.atan2(Bp[0] - A[0], Bp[1] - A[1]);
    if (c.s >= c.len) { const ci = c.ni, cj = c.nj; c.mode = 'lane'; c.axis = c.nax; c.dir = c.ndir; c.L = c.nL; c.h = c.nh; c.ln = c.nln; c.ni = c.axis === 'v' ? ci : ci + c.dir; c.nj = c.axis === 'v' ? cj + c.dir : cj; c.plan = c.amb ? 's' : pick(); c.go = false; c.wt = 0; }
  }
}

/* ---------- фізика гравця ---------- */
/* v30 */
/* =====================================================================
   v30: ПІШОХІДНИЙ РЕЖИМ — вийти з авто (J), ходити містом, сісти назад.
   Авто лишається стояти (як припаркована машина), ШІ бачить гравця як пішохода: зупиняється на переході.
   W/S — вперед/назад, A/D (стрілки) — поворот, Shift — біг, F — вид від 1-ї/3-ї особи, J — сісти в авто.
   ===================================================================== */
const wHud = document.createElement('div'); wHud.id = 'walkhud'; wHud.hidden = true; $('windshield').appendChild(wHud);
function walkHud() {
  wHud.hidden = !S.walk; if (!S.walk) return;
  const p = S.pcar, near = p && Math.hypot(S.x - p.x, S.y - p.y) < p.l / 2 + 2.6;
  if (S.shop) { wHud.textContent = '🏪 ' + SHOPS[S.shop.id][0] + ' · W/S ходьба · A/D поворот · вихід — двері позаду'; return; }
  wHud.textContent = '🚶 Пішки · W/S — ходьба · A/D — поворот · Shift — біг · F — вид · J — ' + (near ? 'сісти в авто ✔' : 'сісти в авто (підійди ближче)');
}
function walkCam() {
  const bob = Math.sin((S.wph || 0) * 2) * .035 * Math.min(1, (S.wsp || 0) / 1.6);
  if (S.shop) { const h = shpPos.h, sn = Math.sin(h), cs = Math.cos(h); return S.wv ? { x: shpOff + shpPos.x - sn * 1.9, y: shpOff + shpPos.y - cs * 1.9, z: 2.1, yaw: h, hor: .45 } : { x: shpOff + shpPos.x, y: shpOff + shpPos.y, z: 1.65 + bob, yaw: h }; }
  const sn = Math.sin(S.h), cs = Math.cos(S.h);
  return S.wv ? { x: S.x - sn * 3.6, y: S.y - cs * 3.6, z: 2.4, yaw: S.h, hor: .42 } : { x: S.x, y: S.y, z: 1.65 + bob, yaw: S.h };
}
function wBlocked(x, y) {
  if (solidAt(x, y) || tunHill(x, y)) return true;
  const me = { x, y, h: 0, l: .6, w: .6 };
  for (const c of cars) if (Math.abs(c.x - x) < 6 && Math.abs(c.y - y) < 6 && hit(me, c)) return true;
  for (const o of STAT) if (o.l && o.w && Math.abs(o.x - x) < 6 && Math.abs(o.y - y) < 6 && hit(me, o)) return true;
  return false;
}
function doorSpot(p) {
  const s = Math.sin(p.h), c = Math.cos(p.h), k = p.w / 2 + 1;
  for (const [x, y] of [[p.x - c * k, p.y + s * k], [p.x + c * k, p.y - s * k], [p.x - s * (p.l / 2 + 1.2), p.y - c * (p.l / 2 + 1.2)], [p.x + s * (p.l / 2 + 1.2), p.y + c * (p.l / 2 + 1.2)]]) if (!wBlocked(x, y)) return [x, y, Math.atan2(x - p.x, y - p.y)];
  return null;
}
function toggleWalk() {
  if (S.shop) { toast('Вийди з магазину через двері (внизу посередині)'); return; }
  if (S.walk) {
    const p = S.pcar; if (!p) { S.walk = false; return; }
    if (Math.hypot(S.x - p.x, S.y - p.y) > p.l / 2 + 2.6) { toast('Підійди ближче до свого авто, щоб сісти'); return; }
    S.x = S.px = p.x; S.y = S.py = p.y; S.h = p.h; S.speed = 0; S.walk = false; S.pcar = null; S.wsp = 0; toast('Ви сіли в авто', 'ok'); return;
  }
  if (HWON || EX || !S.started) { toast('Вийти з авто можна лише в місті, поза іспитом'); return; }
  if (Math.abs(S.speed) > 2) { toast('Спершу зупини авто', 'bad'); return; }
  const car = { x: S.x, y: S.y, h: S.h, l: S.car.l, w: S.car.w, v: 0, ty: S.car.ty, col: S.car.col, brake: false, dmg: S.dmg, dz: S.dz, lost: S.lost, dn: S.dn, hz: S.haz, ob: 1 };
  const sp = doorSpot(car); if (!sp) { toast('Тут не вийти: немає місця біля дверей', 'bad'); return; }
  S.on = false; S.rpm = 0; S.hb = true; S.speed = 0; S.sL = S.sR = false;
  S.pcar = car; S.walk = true; S.wv = S.wv || 0; S.wsp = 0; S.wph = 0; S.x = S.px = sp[0]; S.y = S.py = sp[1]; S.h = sp[2];
  toast('Ви вийшли з авто. Ходіть містом, машини вас бачать', 'ok');
}
function walkStep(dt) {
  const ax = keys.Axis !== undefined ? keys.Axis : (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), fw = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0), run = !!keys.Shift;
  S.h += ax * (run ? 2.3 : 1.8) * dt; S.px = S.x; S.py = S.y; S.speed = 0;
  if (fw) S.wdir = fw;
  const tgt = fw > 0 ? (run ? 3.8 : 1.7) : fw < 0 ? 1.1 : 0; S.wsp = (S.wsp || 0) + (tgt - (S.wsp || 0)) * Math.min(1, dt * 9); S.wph = (S.wph || 0) + S.wsp * dt * 2.6;
  if (S.wsp > .05) {
    const d = S.wsp * dt * (S.wdir || 1), nx = S.x + Math.sin(S.h) * d, ny = S.y + Math.cos(S.h) * d;
    if (!wBlocked(nx, ny)) { S.x = nx; S.y = ny; } else if (!wBlocked(nx, S.y)) S.x = nx; else if (!wBlocked(S.x, ny)) S.y = ny; else S.wsp = 0;
  }
  if (typeof HW !== 'undefined') S.y = Math.max(HW.CITY_S + 12, Math.min(HW.CITY_N - 12, S.y));
  shopDoorCheck();
}
function walkKnock(c) {
  burst(S.x, S.y, 14); S.shake = 1; S.flash = 1; thud(); c.v *= .4; S.wsp = 0;
  const sp = S.pcar && doorSpot(S.pcar); if (sp) { S.x = sp[0]; S.y = sp[1]; }
  toast('🚑 Вас збила машина! Вас відвели до вашого авто', 'bad');
}
/* =====================================================================
   v31: МАГАЗИНИ, ДО ЯКИХ МОЖНА ЗАЙТИ — частина магазинчиків (з парковкою) має зелену табличку «ВІДЧИНЕНО»,
   маркер над дверима й позначку 🏪 на карті. Підійди пішки до дверей — потрапиш усередину:
   полиці з товаром, холодильник, прилавок і продавець. Вихід — через двері.
   Інтер'єр малюється окремо (далеко від міста), місто на цей час «заморожується».
   ===================================================================== */
const shopEnter = (i, j) => shopLot(i, j) && !isWater(i, j) && hs(i, j, 3) > .7;
const shopId = (i, j) => Math.abs(i * 7 + j * 3) % SHOPS.length;
const shDoorTex = () => tex('sh_door', 128, 200, () => {
  X.fillStyle = '#1f9d4a'; X.fillRect(0, 0, 128, 200); const g = X.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, '#e9fbff'); g.addColorStop(1, '#f7edc6'); X.fillStyle = g; X.fillRect(10, 34, 108, 160);
  X.fillStyle = '#1f9d4a'; X.fillRect(61, 34, 6, 160); X.fillStyle = '#c9ccd1'; X.fillRect(50, 100, 5, 40); X.fillRect(73, 100, 5, 40); fitTxt('ВХІД', 64, 18, 22, '#fff', 100);
});
const shWinTex = nt => tex('sh_win' + nt, 128, 128, () => { const g = X.createLinearGradient(0, 0, 0, 128); if (nt) { g.addColorStop(0, '#0b1230'); g.addColorStop(1, '#2b2c44'); } else { g.addColorStop(0, '#9fd3f5'); g.addColorStop(1, '#e6f3d8'); } X.fillStyle = g; X.fillRect(0, 0, 128, 128); if (nt) { X.fillStyle = '#ffd98a'; for (let k = 0; k < 7; k++) X.fillRect(10 + k * 17, 70 + (k * 13) % 40, 4, 4); } X.strokeStyle = '#eee'; X.lineWidth = 6; X.strokeRect(3, 3, 122, 122); X.beginPath(); X.moveTo(64, 0); X.lineTo(64, 128); X.stroke(); });
/* =====================================================================
   v32: ІНТЕР'ЄРИ МАГАЗИНІВ 2.0 — справжні стелажі з ярусами й дошками, багато видів товару,
   своя розкладка для кожного з 15 магазинів (пекарня, аптека, кав'ярня, продукти, квіти, книги,
   техніка, одяг, піца, спорт, іграшки, морозиво, автотовари, салон краси, зоомагазин).
   Товар поки лише для краси (його ще не можна брати) — полиці, вітрини й холодильники вже наповнені.
   ===================================================================== */
const shpVar = ['bread', 'pharm', 'cafe', 'groc', 'flow', 'book', 'tech', 'cloth', 'pizza', 'sport', 'toy', 'ice', 'auto', 'beauty', 'pet'];
const shpOff = 20000, shpPos = { x: 4, y: .9, h: 0 };
const shpSay = {
  bread: ['Свіженька випічка, будь ласка!', 'Хліб ще теплий, беріть!'], pharm: ['Чим допомогти? Рецепт є?', 'Вітамінчики зі знижкою!'],
  groc: ['Доброго дня! Кошик біля входу.', 'Сьогодні акція на молоко!'], flow: ['Букет зробимо за хвилину!', 'Троянди сьогодні свіжі.'],
  book: ['Шукаєте щось конкретне?', 'Новинки — на лівій полиці.'], tech: ['Гарантія на все — рік!', 'Покажу, як працює.'],
  cloth: ['Приміряти можна, є примірочна.', 'Нова колекція!'], toy: ['Для якого віку шукаєте?', 'Це хіт цього сезону!'],
  cafe: ['Вам каву з собою?', 'Є свіжі еклери!'], pizza: ['Піца буде за десять хвилин!', 'З сиром чи з пепероні?'],
  sport: ['Підібрати розмір кросівок?', 'Нова колекція м’ячів!'], ice: ['Яку кульку вам: ванільну чи шоколадну?', 'Сьогодні нова смакота — лохина!'],
  auto: ['Яке масло потрібно для вашої машини?', 'Є шини на зиму зі знижкою.'], beauty: ['Записати вас на стрижку?', 'Маска для волосся — у подарунок!'],
  pet: ['Для кого шукаєте корм — для кота чи пса?', 'Папуги сьогодні дуже балакучі.']
};

/* ---------- маленькі помічники для малювання товару на canvas ---------- */
const shRnd = s => { let n = ((s | 0) * 7919 + 104729) % 2147483647; if (n <= 0) n += 2147483646; return () => (n = n * 16807 % 2147483647) / 2147483647; };
const shI = (r, a, b) => a + (r() * (b - a) | 0);
const shSh = (c, k) => { const q = col(c), f = v => Math.max(0, Math.min(255, v * k | 0)); return 'rgb(' + f(q[0]) + ',' + f(q[1]) + ',' + f(q[2]) + ')'; };
const shCyl = (x, y, w, h, c) => { const g = X.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, shSh(c, 1.3)); g.addColorStop(.3, c); g.addColorStop(1, shSh(c, .55)); X.fillStyle = g; X.fillRect(x, y, w, h); };
const shBox_ = (x, y, w, h, c) => { X.fillStyle = c; X.fillRect(x, y, w, h); X.fillStyle = 'rgba(255,255,255,.24)'; X.fillRect(x, y, w, 3); X.fillStyle = 'rgba(0,0,0,.26)'; X.fillRect(x + w - 4, y, 4, h); X.fillRect(x, y + h - 3, w, 3); };
const shRR = (x, y, w, h, rad, c) => { X.fillStyle = c; X.beginPath(); X.moveTo(x + rad, y); X.arcTo(x + w, y, x + w, y + h, rad); X.arcTo(x + w, y + h, x, y + h, rad); X.arcTo(x, y + h, x, y, rad); X.arcTo(x, y, x + w, y, rad); X.closePath(); X.fill(); };
const shDot = (x, y, r_, c) => { X.fillStyle = c; X.beginPath(); X.arc(x, y, r_, 0, 7); X.fill(); };
const shEll = (x, y, rx, ry, c) => { X.fillStyle = c; X.beginPath(); X.ellipse(x, y, rx, ry, 0, 0, 7); X.fill(); };
const shLab = (x, y, w, h, c) => { X.fillStyle = 'rgba(255,255,255,.9)'; X.fillRect(x, y, w, h); X.fillStyle = c; X.fillRect(x + w * .15, y + h * .25, w * .7, h * .22); X.fillRect(x + w * .15, y + h * .62, w * .45, h * .14); };

/* кожен «малювальник» товару: (x зліва, b — лінія полиці, r — генератор, c — колір) → скільки місця зайняв */
const shP = {
  can(x, b, r, c) { const w = shI(r, 26, 33), h = shI(r, 34, 46); shCyl(x, b - h, w, h, c); X.fillStyle = 'rgba(255,255,255,.9)'; X.fillRect(x, b - h * .72, w, h * .34); X.fillStyle = shSh(c, .75); X.fillRect(x + w * .22, b - h * .64, w * .56, h * .12); X.fillStyle = '#c8cdd3'; X.fillRect(x, b - h, w, 3); X.fillRect(x, b - 3, w, 3); return w + 3; },
  bottle(x, b, r, c) { const w = shI(r, 22, 29), h = shI(r, 66, 86), n = w * .36; shCyl(x, b - h * .74, w, h * .74, c); X.fillStyle = shSh(c, 1.15); X.beginPath(); X.moveTo(x, b - h * .74); X.quadraticCurveTo(x, b - h * .86, x + w / 2 - n / 2, b - h * .9); X.lineTo(x + w / 2 + n / 2, b - h * .9); X.quadraticCurveTo(x + w, b - h * .86, x + w, b - h * .74); X.fill(); shCyl(x + w / 2 - n / 2, b - h * .9, n, h * .1, shSh(c, 1.4)); shCyl(x + w / 2 - n / 2 - 1, b - h, n + 2, h * .1, r() < .5 ? '#f4f4f4' : '#d33'); X.fillStyle = 'rgba(255,255,255,.88)'; X.fillRect(x, b - h * .55, w, h * .3); X.fillStyle = shSh(c, .75); X.fillRect(x + w * .2, b - h * .5, w * .6, h * .08); return w + 3; },
  carton(x, b, r, c) { const w = shI(r, 30, 37), h = shI(r, 58, 68); shBox_(x, b - h, w, h, '#f6f6f2'); X.fillStyle = c; X.fillRect(x, b - h * .7, w, h * .26); X.fillStyle = shSh(c, 1.1); X.beginPath(); X.moveTo(x, b - h); X.lineTo(x + w / 2, b - h - 9); X.lineTo(x + w, b - h); X.fill(); shDot(x + w / 2, b - h * .46, w * .14, '#fff'); return w + 3; },
  box(x, b, r, c) { const w = shI(r, 36, 48), h = shI(r, 54, 72); shBox_(x, b - h, w, h, c); shDot(x + w / 2, b - h * .55, w * .26, 'rgba(255,255,255,.9)'); X.fillStyle = shSh(c, .7); X.fillRect(x + 4, b - h + 6, w - 8, 7); X.fillStyle = 'rgba(255,230,120,.9)'; X.fillRect(x + 4, b - 12, w - 8, 5); return w + 3; },
  jar(x, b, r, c) { const w = shI(r, 28, 34), h = shI(r, 36, 44); shCyl(x, b - h, w, h - 6, c); X.fillStyle = 'rgba(255,255,255,.4)'; X.fillRect(x + 3, b - h + 4, 4, h - 14); shCyl(x - 1, b - h - 6, w + 2, 8, r() < .5 ? '#d9a21b' : '#c0392b'); X.fillStyle = '#fff'; X.fillRect(x + 3, b - h * .7, w - 6, h * .32); return w + 3; },
  bag(x, b, r, c) { const w = shI(r, 38, 46), h = shI(r, 56, 66); X.fillStyle = c; X.beginPath(); X.moveTo(x + 2, b); X.lineTo(x, b - h * .9); X.lineTo(x + w, b - h * .9); X.lineTo(x + w - 2, b); X.fill(); X.fillStyle = shSh(c, .6); for (let k = 0; k < w; k += 4) X.fillRect(x + k, b - h, 2, h * .1 + 2); shEll(x + w / 2, b - h * .45, w * .3, h * .2, 'rgba(255,255,255,.9)'); X.fillStyle = shSh(c, 1.35); X.fillRect(x + 3, b - h * .8, 5, h * .75); return w + 3; },
  /* випічка */
  loaf(x, b, r) { const w = shI(r, 46, 60), h = shI(r, 26, 32), g = X.createLinearGradient(0, b - h, 0, b); g.addColorStop(0, '#e8b46a'); g.addColorStop(1, '#a8652a'); X.fillStyle = g; X.beginPath(); X.ellipse(x + w / 2, b - h / 2, w / 2, h / 2, 0, 0, 7); X.fill(); X.strokeStyle = 'rgba(255,235,190,.85)'; X.lineWidth = 3; for (let k = 0; k < 3; k++) { X.beginPath(); X.moveTo(x + w * (.28 + k * .22), b - h * .85); X.lineTo(x + w * (.2 + k * .22), b - h * .2); X.stroke(); } return w + 4; },
  baguette(x, b, r) { const h = shI(r, 78, 100); X.save(); X.translate(x + 14, b); X.rotate(-.16); shRR(-6, -h, 12, h, 6, '#d49a52'); X.fillStyle = 'rgba(120,70,20,.35)'; X.fillRect(2, -h + 4, 3, h - 8); X.fillStyle = 'rgba(255,232,170,.95)'; for (let k = 1; k < 5; k++) X.fillRect(-4, -h * k / 5.2, 8, 3); X.restore(); return 22; },
  bun(x, b, r) { const rr = shI(r, 13, 17); shEll(x + rr, b - rr * .8, rr, rr * .8, '#c98445'); shEll(x + rr, b - rr * 1.05, rr * .8, rr * .45, '#e3a560'); X.fillStyle = '#f6e9c8'; for (let k = 0; k < 6; k++) X.fillRect(x + rr * (.5 + k % 3 * .5), b - rr * (1.3 - k % 2 * .35), 2, 2); return rr * 2 + 3; },
  croiss(x, b, r) { const w = shI(r, 40, 48); X.fillStyle = '#d99a4a'; for (let k = 0; k < 5; k++) { const t = k / 4, ww = 10 + Math.sin(t * Math.PI) * 14; shEll(x + 6 + t * (w - 12), b - 11 - Math.sin(t * Math.PI) * 4, ww / 2, 11 + Math.sin(t * Math.PI) * 4, k % 2 ? '#c8832f' : '#e0a85c'); } return w + 4; },
  cake(x, b, r) { const w = shI(r, 46, 60), h = shI(r, 28, 36), cl = ['#f8dfe6', '#6b3f2a', '#fff3c4', '#f5b6c8'][shI(r, 0, 4)]; shCyl(x, b - h, w, h, cl); X.fillStyle = 'rgba(0,0,0,.18)'; X.fillRect(x, b - h * .45, w, 3); shEll(x + w / 2, b - h, w / 2, 7, shSh(cl, 1.15)); X.fillStyle = '#c62828'; for (let k = 0; k < 4; k++) shDot(x + w * (.2 + k * .2), b - h - 2, 4, '#c62828'); return w + 4; },
  /* аптека, краса */
  pbox(x, b, r, c) { const w = shI(r, 34, 46), h = shI(r, 40, 58); shBox_(x, b - h, w, h, c); X.fillStyle = '#2e9d6a'; X.fillRect(x, b - h * .3, w, h * .14); X.fillRect(x + w / 2 - 3, b - h * .85, 6, 16); X.fillRect(x + w / 2 - 8, b - h * .85 + 5, 16, 6); X.fillStyle = 'rgba(0,0,0,.4)'; X.fillRect(x + 4, b - h * .55, w - 8, 3); return w + 3; },
  amber(x, b, r) { const w = shI(r, 22, 28), h = shI(r, 38, 50); shCyl(x, b - h, w, h - 8, '#a85a1c'); shCyl(x - 1, b - h - 7, w + 2, 9, '#f2f2f2'); X.fillStyle = '#fff'; X.fillRect(x + 2, b - h * .75, w - 4, h * .32); X.fillStyle = '#2e9d8f'; X.fillRect(x + 4, b - h * .66, w - 8, 4); return w + 4; },
  tube(x, b, r, c) { const w = shI(r, 16, 20), h = shI(r, 52, 68); shRR(x, b - h, w, h, 4, c); X.fillStyle = 'rgba(255,255,255,.85)'; X.fillRect(x + 2, b - h * .65, w - 4, h * .25); shCyl(x + 3, b - h - 8, w - 6, 9, '#eceff1'); X.fillStyle = 'rgba(0,0,0,.25)'; X.fillRect(x, b - 5, w, 5); return w + 4; },
  vit(x, b, r, c) { const w = shI(r, 34, 42), h = shI(r, 48, 60); shCyl(x, b - h, w, h - 9, '#f4f4f1'); shCyl(x - 1, b - h - 8, w + 2, 10, c); X.fillStyle = c; X.fillRect(x + 3, b - h * .7, w - 6, h * .3); shDot(x + w / 2, b - h * .55, 5, '#fff'); return w + 4; },
  spray(x, b, r, c) { const w = shI(r, 22, 28), h = shI(r, 50, 64); shCyl(x, b - h * .8, w, h * .8, c); shCyl(x + w * .3, b - h * .94, w * .4, h * .16, '#eee'); X.fillStyle = '#eee'; X.fillRect(x + w * .1, b - h, w * .6, 5); shLab(x + 2, b - h * .55, w - 4, h * .3, shSh(c, .6)); return w + 3; },
  shamp(x, b, r, c) { const w = shI(r, 26, 32), h = shI(r, 60, 76); shRR(x, b - h * .85, w, h * .85, 6, c); X.fillStyle = 'rgba(255,255,255,.25)'; X.fillRect(x + 4, b - h * .8, 4, h * .7); shCyl(x + w * .35, b - h, w * .3, h * .15, '#e8e8ec'); X.fillRect(x + w * .35, b - h, w * .55, 5); shLab(x + 3, b - h * .6, w - 6, h * .35, shSh(c, .6)); return w + 3; },
  cream(x, b, r, c) { const w = shI(r, 34, 42), h = shI(r, 22, 28); shCyl(x, b - h, w, h - 8, '#f7efe8'); shCyl(x - 1, b - h * 1.02 - 6, w + 2, 11, c); X.fillStyle = c; X.fillRect(x + 4, b - h * .55, w - 8, 5); return w + 3; },
  lipst(x, b, r, c) { const w = 12; shCyl(x, b - 30, w, 26, '#2a2a2e'); shCyl(x + 1, b - 40, w - 2, 12, '#cfae6a'); X.fillStyle = c; X.fillRect(x + 2, b - 52, w - 4, 13); shRR(x, b - 6, w, 6, 2, '#cfae6a'); return w + 4; },
  nail(x, b, r, c) { const w = 18; shRR(x, b - 22, w, 20, 5, c); shCyl(x + 4, b - 34, w - 8, 14, '#222'); X.fillStyle = 'rgba(255,255,255,.4)'; X.fillRect(x + 3, b - 19, 3, 12); return w + 4; },
  /* кав'ярня, піца */
  cbag(x, b, r, c) { const w = shI(r, 40, 50), h = shI(r, 62, 76); X.fillStyle = c; X.beginPath(); X.moveTo(x + 3, b); X.lineTo(x, b - h * .92); X.lineTo(x + w, b - h * .92); X.lineTo(x + w - 3, b); X.fill(); X.fillStyle = shSh(c, .7); X.fillRect(x, b - h, w, 9); X.fillStyle = '#efe3c8'; X.fillRect(x + 6, b - h * .7, w - 12, h * .36); shDot(x + w / 2, b - h * .52, 7, shSh(c, .8)); X.fillStyle = shSh(c, 1.3); X.fillRect(x + 3, b - h * .85, 4, h * .8); return w + 3; },
  tin(x, b, r, c) { const w = shI(r, 28, 34), h = shI(r, 44, 56); shCyl(x, b - h, w, h, c); shCyl(x - 1, b - h - 5, w + 2, 8, '#d4b25f'); X.fillStyle = '#f4ead2'; X.fillRect(x + 3, b - h * .75, w - 6, h * .4); shDot(x + w / 2, b - h * .55, 6, shSh(c, .8)); return w + 4; },
  syrup(x, b, r, c) { const w = shI(r, 20, 26), h = shI(r, 62, 78); shCyl(x, b - h * .72, w, h * .72, c); X.fillStyle = shSh(c, 1.2); X.beginPath(); X.moveTo(x, b - h * .72); X.lineTo(x + w * .35, b - h * .92); X.lineTo(x + w * .65, b - h * .92); X.lineTo(x + w, b - h * .72); X.fill(); shCyl(x + w * .33, b - h, w * .34, h * .1, '#e6e6ea'); shLab(x + 2, b - h * .55, w - 4, h * .3, shSh(c, .6)); return w + 3; },
  mugs(x, b, r, c) { const w = 40; for (let k = 0; k < 2; k++) { const xx = x + k * 20; shCyl(xx, b - 28, 16, 28, k ? '#f4f4f4' : c); X.strokeStyle = k ? '#ddd' : shSh(c, .7); X.lineWidth = 3; X.beginPath(); X.arc(xx + 17, b - 15, 6, -1.4, 1.4); X.stroke(); X.fillStyle = 'rgba(0,0,0,.2)'; X.fillRect(xx, b - 28, 16, 3); } return w + 4; },
  pzbox(x, b, r, c) { const w = shI(r, 56, 66); let y = b; for (let k = 0; k < 4; k++) { shBox_(x, y - 11, w, 11, k % 2 ? '#e8d2a8' : '#f3e6c8'); X.fillStyle = c; X.fillRect(x + 6, y - 7, w - 12, 3); y -= 11; } X.fillStyle = c; X.fillRect(x + w * .3, y - 2, w * .4, 2); return w + 4; },
  sauce(x, b, r, c) { const w = shI(r, 20, 26), h = shI(r, 44, 58); shRR(x, b - h * .8, w, h * .8, 5, c); shCyl(x + w * .3, b - h, w * .4, h * .22, shSh(c, 1.2)); shLab(x + 2, b - h * .55, w - 4, h * .25, shSh(c, .6)); return w + 3; },
  /* квіти й рослини */
  vase(x, b, r, c) { const w = shI(r, 30, 38), h = shI(r, 34, 44); X.fillStyle = 'rgba(160,210,230,.75)'; X.beginPath(); X.moveTo(x + 4, b); X.lineTo(x, b - h); X.lineTo(x + w, b - h); X.lineTo(x + w - 4, b); X.fill(); X.strokeStyle = '#3f8f3f'; X.lineWidth = 2; for (let k = 0; k < 4; k++) { X.beginPath(); X.moveTo(x + w * (.25 + k * .17), b - 4); X.lineTo(x + w * (.1 + k * .27), b - h - 20); X.stroke(); shDot(x + w * (.1 + k * .27), b - h - 22, 7, k % 2 ? c : shSh(c, .8)); } return w + 8; },
  potp(x, b, r, c) { const w = shI(r, 30, 38), h = shI(r, 22, 28); X.fillStyle = '#b5651d'; X.beginPath(); X.moveTo(x + 3, b); X.lineTo(x, b - h); X.lineTo(x + w, b - h); X.lineTo(x + w - 3, b); X.fill(); X.fillStyle = 'rgba(255,255,255,.2)'; X.fillRect(x + 3, b - h, 5, h); for (let k = 0; k < 5; k++) { const a = -1.2 + k * .6; X.fillStyle = k % 2 ? '#3f8f3f' : '#58a84a'; X.beginPath(); X.ellipse(x + w / 2 + Math.sin(a) * w * .35, b - h - 12 - Math.cos(a) * 14, 6, 14, a, 0, 7); X.fill(); } if (r() < .5) shDot(x + w / 2, b - h - 24, 6, c); return w + 6; },
  seed(x, b, r, c) { const w = shI(r, 26, 32), h = shI(r, 38, 46); shBox_(x, b - h, w, h, '#f5f0e2'); shDot(x + w / 2, b - h * .58, w * .3, c); shDot(x + w / 2, b - h * .58, w * .12, '#ffe066'); X.fillStyle = '#3f8f3f'; X.fillRect(x + w / 2 - 1, b - h * .4, 2, h * .3); X.fillRect(x + 3, b - h + 4, w - 6, 4); return w + 3; },
  ribbon(x, b, r, c) { const w = 22; shCyl(x, b - 26, w, 26, c); shCyl(x + 4, b - 26, w - 8, 26, shSh(c, .6)); X.fillStyle = 'rgba(255,255,255,.35)'; X.fillRect(x, b - 26, w, 3); return w + 4; },
  bouq(x, b, r, c) { const w = 54; X.fillStyle = '#8fa2ad'; X.beginPath(); X.moveTo(x + 8, b); X.lineTo(x + 4, b - 24); X.lineTo(x + w - 4, b - 24); X.lineTo(x + w - 8, b); X.fill(); X.strokeStyle = '#3f8f3f'; X.lineWidth = 2; const cs = [c, shSh(c, .85), '#ffffff', '#ffd54f']; for (let k = 0; k < 7; k++) { const sx = x + 10 + k * 5.5, tx = x + 6 + k * 7.2, ty = b - 52 - (k % 3) * 8; X.beginPath(); X.moveTo(sx, b - 24); X.lineTo(tx, ty); X.stroke(); shDot(tx, ty, 8, cs[k % 4]); shDot(tx, ty, 3, 'rgba(255,214,90,.9)'); } return w + 6; },
  /* книги */
  spine(x, b, r) { const w = shI(r, 10, 22), h = shI(r, 66, 104), cl = ['#8e2d2d', '#2d5d8e', '#2d8e5a', '#c9a227', '#5a2d8e', '#333', '#b5651d', '#1f7a8c', '#a83a6a'][shI(r, 0, 9)]; X.fillStyle = cl; X.fillRect(x, b - h, w, h); X.fillStyle = 'rgba(255,255,255,.22)'; X.fillRect(x, b - h, 2, h); X.fillStyle = 'rgba(0,0,0,.3)'; X.fillRect(x + w - 2, b - h, 2, h); X.fillStyle = '#e8d9a8'; X.fillRect(x + 1, b - h + 8, w - 2, 3); X.fillRect(x + 1, b - 12, w - 2, 3); X.fillStyle = 'rgba(255,255,255,.75)'; X.fillRect(x + w * .3, b - h * .75, w * .4, h * .35); return w + 1; },
  cover(x, b, r) { const w = shI(r, 48, 56), h = shI(r, 70, 80), g = X.createLinearGradient(x, b - h, x + w, b); const a = ['#2d5d8e', '#8e2d2d', '#2d8e5a', '#5a2d8e', '#c9a227'][shI(r, 0, 5)]; g.addColorStop(0, shSh(a, 1.25)); g.addColorStop(1, shSh(a, .7)); X.fillStyle = g; X.fillRect(x, b - h, w, h); shDot(x + w / 2, b - h * .55, w * .26, 'rgba(255,255,255,.85)'); X.fillStyle = '#f6e9b6'; X.fillRect(x + 5, b - h + 6, w - 10, 8); X.fillRect(x + 10, b - h + 18, w - 20, 4); X.fillStyle = 'rgba(0,0,0,.28)'; X.fillRect(x, b - h, 4, h); return w + 4; },
  bstack(x, b, r) { const w = shI(r, 56, 70); let y = b; for (let k = 0; k < 4; k++) { const hh = shI(r, 9, 14), cl = ['#8e2d2d', '#2d5d8e', '#2d8e5a', '#c9a227', '#5a2d8e'][shI(r, 0, 5)]; X.fillStyle = cl; X.fillRect(x + (k % 2) * 3, y - hh, w - (k % 3) * 4, hh); X.fillStyle = '#f2e6c6'; X.fillRect(x + (k % 2) * 3 + 3, y - hh + 2, w - (k % 3) * 4 - 4, hh - 5); y -= hh; } return w + 6; },
  /* техніка */
  pbox2(x, b, r, c) { const w = shI(r, 30, 40), h = shI(r, 50, 66); shBox_(x, b - h, w, h, c); X.fillStyle = 'rgba(120,200,255,.9)'; X.fillRect(x + 4, b - h + 6, w - 8, h * .45); shDot(x + w / 2, b - h * .22, 4, 'rgba(255,255,255,.8)'); X.fillStyle = 'rgba(255,255,255,.8)'; X.fillRect(x + 4, b - h * .1, w - 8, 3); return w + 4; },
  lap(x, b, r, c) { const w = shI(r, 62, 74), h = shI(r, 40, 48); X.fillStyle = '#20242b'; X.fillRect(x + 4, b - h, w - 8, h - 5); const g = X.createLinearGradient(x, b - h, x + w, b); g.addColorStop(0, '#4a90d9'); g.addColorStop(1, '#a16bd6'); X.fillStyle = g; X.fillRect(x + 7, b - h + 3, w - 14, h - 11); shRR(x, b - 6, w, 6, 2, '#b8bcc4'); return w + 4; },
  hphone(x, b, r, c) { const w = shI(r, 42, 50); X.strokeStyle = c; X.lineWidth = 6; X.beginPath(); X.arc(x + w / 2, b - 30, w / 2 - 4, Math.PI, 0); X.stroke(); shRR(x, b - 32, 12, 24, 5, c); shRR(x + w - 12, b - 32, 12, 24, 5, c); X.fillStyle = 'rgba(255,255,255,.25)'; X.fillRect(x + 2, b - 30, 3, 18); return w + 4; },
  spk(x, b, r, c) { const w = shI(r, 32, 40), h = shI(r, 50, 64); shBox_(x, b - h, w, h, '#23262c'); shDot(x + w / 2, b - h * .68, w * .3, '#3a3e47'); shDot(x + w / 2, b - h * .68, w * .12, '#8a909a'); shDot(x + w / 2, b - h * .28, w * .2, '#3a3e47'); return w + 4; },
  cons(x, b, r, c) { const w = shI(r, 46, 56), h = shI(r, 34, 44); shBox_(x, b - h, w, h, '#eceef2'); X.fillStyle = '#2e6fe0'; X.fillRect(x + 4, b - h * .6, w - 8, h * .2); X.fillStyle = '#1b1e23'; X.fillRect(x + w * .35, b - h + 4, w * .3, h * .2); shDot(x + 8, b - 8, 3, '#2ecc71'); return w + 4; },
  cam(x, b, r) { const w = shI(r, 40, 48), h = 30; shRR(x, b - h, w, h, 4, '#2b2f36'); shDot(x + w * .55, b - h * .5, 10, '#10141a'); shDot(x + w * .55, b - h * .5, 6, '#3d6fa8'); X.fillStyle = '#c8ccd2'; X.fillRect(x + 4, b - h - 4, 12, 5); return w + 4; },
  /* одяг, спорт */
  fold(x, b, r, c) { const w = shI(r, 44, 56), n = shI(r, 3, 7); let y = b; for (let k = 0; k < n; k++) { const cc = shSh(c, .85 + (k % 3) * .12); X.fillStyle = cc; X.fillRect(x + (k % 2), y - 11, w - (k % 2) * 2, 11); X.fillStyle = 'rgba(255,255,255,.3)'; X.fillRect(x + (k % 2), y - 11, w - (k % 2) * 2, 2); X.fillStyle = 'rgba(0,0,0,.2)'; X.fillRect(x + (k % 2), y - 2, w - (k % 2) * 2, 2); y -= 11; } X.fillStyle = shSh(c, .6); X.beginPath(); X.arc(x + w / 2, y, 7, 0, Math.PI); X.fill(); return w + 4; },
  shoe(x, b, r, c) { const w = shI(r, 52, 62), h = 28; X.fillStyle = c; X.beginPath(); X.moveTo(x, b - 8); X.lineTo(x + 4, b - h); X.lineTo(x + w * .4, b - h + 2); X.lineTo(x + w * .55, b - h * .55); X.lineTo(x + w, b - h * .45); X.lineTo(x + w, b - 8); X.fill(); X.fillStyle = '#f4f4f4'; X.fillRect(x - 1, b - 9, w + 2, 9); X.fillStyle = 'rgba(0,0,0,.2)'; X.fillRect(x - 1, b - 3, w + 2, 3); X.fillStyle = '#fff'; for (let k = 0; k < 3; k++) X.fillRect(x + w * (.42 + k * .1), b - h * .62 + k * 2, 5, 2); X.fillStyle = 'rgba(255,255,255,.35)'; X.fillRect(x + 6, b - h + 6, 14, 3); return w + 6; },
  jeans(x, b, r) { const w = shI(r, 46, 58); let y = b; for (let k = 0; k < 5; k++) { X.fillStyle = ['#3a5f98', '#2d4d80', '#4a74b2', '#26406c', '#5483c0'][k]; X.fillRect(x, y - 10, w, 10); X.fillStyle = 'rgba(255,200,120,.7)'; X.fillRect(x + 4, y - 8, w * .25, 2); X.fillRect(x + w * .6, y - 8, w * .25, 2); y -= 10; } return w + 4; },
  hbag(x, b, r, c) { const w = shI(r, 40, 50), h = shI(r, 30, 38); X.strokeStyle = shSh(c, .7); X.lineWidth = 4; X.beginPath(); X.arc(x + w / 2, b - h, w * .3, Math.PI, 0); X.stroke(); X.fillStyle = c; X.beginPath(); X.moveTo(x, b - h); X.lineTo(x + w, b - h); X.lineTo(x + w - 4, b); X.lineTo(x + 4, b); X.fill(); X.fillStyle = 'rgba(255,255,255,.25)'; X.fillRect(x + 3, b - h, 5, h); shDot(x + w / 2, b - h * .65, 4, '#d4b25f'); return w + 4; },
  capw(x, b, r, c) { const w = 40; X.fillStyle = c; X.beginPath(); X.arc(x + 18, b - 6, 17, Math.PI, 0); X.fill(); X.fillStyle = shSh(c, .7); X.fillRect(x + 16, b - 8, 26, 5); shDot(x + 18, b - 23, 3, shSh(c, .6)); return w + 4; },
  sball(x, b, r, c) { const rr = shI(r, 17, 21); const g = X.createRadialGradient(x + rr * .7, b - rr * 1.3, 2, x + rr, b - rr, rr); g.addColorStop(0, '#fff'); g.addColorStop(1, shSh(c, .75)); X.fillStyle = g; X.beginPath(); X.arc(x + rr, b - rr, rr, 0, 7); X.fill(); X.fillStyle = 'rgba(20,20,24,.75)'; for (let k = 0; k < 5; k++) { const a = k * 1.2566; X.beginPath(); X.arc(x + rr + Math.cos(a) * rr * .55, b - rr + Math.sin(a) * rr * .55, rr * .2, 0, 7); X.fill(); } shDot(x + rr, b - rr, rr * .22, 'rgba(20,20,24,.75)'); return rr * 2 + 4; },
  dumb(x, b, r, c) { const w = 50; X.fillStyle = '#9aa0a8'; X.fillRect(x + 10, b - 18, w - 20, 5); for (const px of [x, x + w - 12]) { shCyl(px, b - 30, 12, 30, '#2a2d33'); X.fillStyle = c; X.fillRect(px + 2, b - 26, 8, 3); } return w + 6; },
  prot(x, b, r, c) { const w = shI(r, 38, 46), h = shI(r, 56, 70); shCyl(x, b - h, w, h - 10, c); shCyl(x - 1, b - h - 8, w + 2, 11, '#222'); X.fillStyle = '#fff'; X.fillRect(x + 4, b - h * .75, w - 8, h * .34); X.fillStyle = c; X.fillRect(x + 7, b - h * .66, w - 14, 6); X.fillStyle = '#222'; X.fillRect(x + 7, b - h * .5, w - 14, 4); return w + 4; },
  /* іграшки */
  bear(x, b, r, c) { const w = shI(r, 40, 48), cl = ['#a8703a', '#d9a066', '#e8b4c8', '#8aa8d8', '#c9a227'][shI(r, 0, 5)]; shEll(x + w / 2, b - 20, w * .36, 20, cl); shDot(x + w / 2, b - 50, w * .3, cl); shDot(x + w * .22, b - 62, 7, cl); shDot(x + w * .78, b - 62, 7, cl); shEll(x + w / 2, b - 46, 9, 7, shSh(cl, 1.35)); shDot(x + w * .4, b - 52, 2.5, '#222'); shDot(x + w * .6, b - 52, 2.5, '#222'); shDot(x + w / 2, b - 47, 2.5, '#4a2a18'); shEll(x + w / 2, b - 20, w * .2, 12, shSh(cl, 1.3)); shEll(x + w * .12, b - 26, 7, 10, cl); shEll(x + w * .88, b - 26, 7, 10, cl); return w + 4; },
  tbox(x, b, r, c) { const w = shI(r, 48, 58), h = shI(r, 40, 52); shBox_(x, b - h, w, h, c); X.fillStyle = 'rgba(255,255,255,.92)'; X.fillRect(x + 5, b - h + 5, w - 10, h * .6); const t = shI(r, 0, 3); if (t === 0) { X.fillStyle = shSh(c, .8); X.fillRect(x + 10, b - h * .55, w - 20, 10); shDot(x + 16, b - h * .4, 5, '#222'); shDot(x + w - 16, b - h * .4, 5, '#222'); } else if (t === 1) { X.fillStyle = shSh(c, .8); X.beginPath(); X.moveTo(x + 10, b - h * .3); X.lineTo(x + w / 2, b - h * .75); X.lineTo(x + w - 10, b - h * .3); X.fill(); } else shDot(x + w / 2, b - h * .5, w * .22, shSh(c, .9)); X.fillStyle = shSh(c, .6); X.fillRect(x + 5, b - h * .22, w - 10, 6); return w + 4; },
  ball(x, b, r, c) { const rr = shI(r, 14, 19); shDot(x + rr, b - rr, rr, c); X.fillStyle = 'rgba(255,255,255,.85)'; X.fillRect(x + 2, b - rr - 3, rr * 2 - 4, 6); shDot(x + rr * .7, b - rr * 1.4, rr * .25, 'rgba(255,255,255,.7)'); return rr * 2 + 4; },
  blocks(x, b, r) { const cs = ['#f44336', '#2196f3', '#ffeb3b', '#4caf50', '#ff9800']; shBox_(x, b - 20, 20, 20, cs[shI(r, 0, 5)]); shBox_(x + 22, b - 20, 20, 20, cs[shI(r, 0, 5)]); shBox_(x + 11, b - 40, 20, 20, cs[shI(r, 0, 5)]); X.fillStyle = '#fff'; X.font = 'bold 12px sans-serif'; X.textAlign = 'center'; X.fillText('A', x + 10, b - 6); X.fillText('B', x + 32, b - 6); X.fillText('C', x + 21, b - 26); return 48; },
  robot(x, b, r, c) { const w = 32; shBox_(x + 2, b - 34, w - 4, 34, c); shBox_(x + 6, b - 52, w - 12, 18, shSh(c, 1.2)); shDot(x + 11, b - 44, 3, '#fff'); shDot(x + w - 11, b - 44, 3, '#fff'); X.fillStyle = '#222'; X.fillRect(x + w / 2 - 1, b - 60, 2, 8); shDot(x + w / 2, b - 61, 3, '#ff5252'); X.fillStyle = shSh(c, .6); X.fillRect(x + 8, b - 24, w - 16, 5); return w + 6; },
  puzzle(x, b, r, c) { const w = shI(r, 62, 74), h = shI(r, 12, 18); let y = b; for (let k = 0; k < 2; k++) { shBox_(x, y - h, w, h, k ? shSh(c, .8) : c); X.fillStyle = 'rgba(255,255,255,.9)'; X.fillRect(x + 8, y - h + 4, w * .35, h - 8); y -= h; } return w + 4; },
  /* морозиво */
  tub(x, b, r, c) { const w = shI(r, 50, 58), h = shI(r, 32, 38); shCyl(x, b - h, w, h, '#f8f4ec'); shCyl(x - 1, b - h - 5, w + 2, 9, c); X.fillStyle = c; X.fillRect(x + 6, b - h * .75, w - 12, h * .38); shDot(x + w / 2, b - h * .56, 7, 'rgba(255,255,255,.9)'); X.fillStyle = 'rgba(255,255,255,.55)'; for (let k = 0; k < 6; k++) X.fillRect(x + 3 + k * 8, b - h - 3 - (k % 2) * 3, 3, 3); return w + 4; },
  icecone(x, b, r, c) { const w = 28; X.fillStyle = '#d9a35a'; X.beginPath(); X.moveTo(x + 2, b - 36); X.lineTo(x + w - 2, b - 36); X.lineTo(x + w / 2, b); X.fill(); X.strokeStyle = 'rgba(120,70,20,.5)'; X.lineWidth = 1.5; for (let k = 0; k < 4; k++) { X.beginPath(); X.moveTo(x + 4 + k * 5, b - 36); X.lineTo(x + w / 2, b - 2); X.stroke(); } shDot(x + w / 2, b - 44, 13, c); shDot(x + w / 2, b - 56, 9, shSh(c, 1.15)); shDot(x + w / 2 - 3, b - 62, 3, '#c62828'); return w + 6; },
  popsic(x, b, r, c) { const w = 18; shRR(x, b - 56, w, 44, 7, c); X.fillStyle = '#e8c88a'; X.fillRect(x + w / 2 - 3, b - 14, 6, 14); X.fillStyle = 'rgba(255,255,255,.4)'; X.fillRect(x + 3, b - 50, 3, 30); return w + 5; },
  /* авто */
  canist(x, b, r, c) { const w = shI(r, 38, 48), h = shI(r, 48, 58); shBox_(x, b - h, w, h, c); X.fillStyle = shSh(c, .65); X.fillRect(x + 4, b - h - 6, 12, 7); X.strokeStyle = shSh(c, .65); X.lineWidth = 4; X.beginPath(); X.moveTo(x + w - 12, b - h); X.lineTo(x + w - 12, b - h - 8); X.lineTo(x + w - 4, b - h - 8); X.stroke(); X.fillStyle = '#fff'; X.fillRect(x + 5, b - h * .7, w - 10, h * .4); X.fillStyle = '#222'; X.fillRect(x + 8, b - h * .58, w - 16, 5); X.fillStyle = c; X.fillRect(x + 8, b - h * .4, w * .4, 5); return w + 4; },
  oil(x, b, r, c) { const w = shI(r, 24, 30), h = shI(r, 44, 54); shRR(x, b - h, w, h, 4, c); shCyl(x + 3, b - h - 7, 9, 8, '#222'); X.fillStyle = '#fff'; X.fillRect(x + 3, b - h * .7, w - 6, h * .36); X.fillStyle = '#222'; X.fillRect(x + 6, b - h * .6, w - 12, 4); return w + 3; },
  fresh(x, b, r, c) { const w = 24; X.fillStyle = c; X.beginPath(); X.moveTo(x + w / 2, b - 44); X.lineTo(x + w, b - 12); X.lineTo(x, b - 12); X.fill(); X.beginPath(); X.moveTo(x + w / 2, b - 30); X.lineTo(x + w + 3, b); X.lineTo(x - 3, b); X.fill(); X.strokeStyle = '#ddd'; X.lineWidth = 1.5; X.beginPath(); X.moveTo(x + w / 2, b - 44); X.lineTo(x + w / 2, b - 58); X.stroke(); return w + 8; },
  wiper(x, b, r, c) { const w = shI(r, 64, 78); shBox_(x, b - 12, w, 12, '#23262c'); X.fillStyle = c; X.fillRect(x + 6, b - 9, w * .3, 5); X.fillStyle = '#ddd'; X.fillRect(x + w * .5, b - 9, w * .4, 5); return w + 4; },
  tireb(x, b, r) { const rr = 24; shDot(x + rr, b - rr, rr, '#17181c'); shDot(x + rr, b - rr, rr * .62, '#2a2c32'); shDot(x + rr, b - rr, rr * .5, '#9aa0a8'); for (let k = 0; k < 5; k++) { const a = k * 1.2566; shDot(x + rr + Math.cos(a) * rr * .28, b - rr + Math.sin(a) * rr * .28, 2.5, '#444'); } shDot(x + rr, b - rr, rr * .1, '#444'); return rr * 2 + 4; },
  /* зоо */
  pbag(x, b, r, c) { const w = shI(r, 62, 74), h = shI(r, 84, 100); X.fillStyle = c; X.beginPath(); X.moveTo(x + 4, b); X.lineTo(x, b - h * .94); X.lineTo(x + w, b - h * .94); X.lineTo(x + w - 4, b); X.fill(); X.fillStyle = shSh(c, .65); X.fillRect(x, b - h, w, 10); shDot(x + w / 2, b - h * .55, w * .26, 'rgba(255,255,255,.92)'); X.fillStyle = shSh(c, .6); shDot(x + w / 2 - 6, b - h * .6, 6, shSh(c, .6)); shDot(x + w / 2 + 6, b - h * .6, 6, shSh(c, .6)); shEll(x + w / 2, b - h * .5, 10, 8, shSh(c, .6)); X.fillStyle = 'rgba(255,255,255,.9)'; X.fillRect(x + 8, b - h * .25, w - 16, 8); X.fillStyle = shSh(c, 1.35); X.fillRect(x + 4, b - h * .88, 5, h * .8); return w + 4; },
  bone(x, b, r, c) { const w = 50; shRR(x + 6, b - 20, w - 12, 9, 4, c); for (const [px, py] of [[x + 6, b - 22], [x + 6, b - 11], [x + w - 6, b - 22], [x + w - 6, b - 11]]) shDot(px, py, 6, c); X.fillStyle = 'rgba(255,255,255,.35)'; X.fillRect(x + 12, b - 18, w - 24, 2); return w + 4; },
  litter(x, b, r, c) { const w = shI(r, 56, 66), h = shI(r, 62, 72); shBox_(x, b - h, w, h, c); X.fillStyle = 'rgba(255,255,255,.92)'; X.fillRect(x + 6, b - h * .75, w - 12, h * .4); shEll(x + w / 2, b - h * .55, 9, 11, shSh(c, .7)); shDot(x + w / 2 - 7, b - h * .66, 4, shSh(c, .7)); shDot(x + w / 2 + 7, b - h * .66, 4, shSh(c, .7)); X.fillStyle = shSh(c, .6); X.fillRect(x + 6, b - 14, w - 12, 5); return w + 4; },
  /* молочне */
  yog(x, b, r, c) { const w = shI(r, 22, 26), h = 24; for (let k = 0; k < 3; k++) { const xx = x + k * (w + 1); X.fillStyle = '#f8f8f4'; X.beginPath(); X.moveTo(xx, b - h); X.lineTo(xx + w, b - h); X.lineTo(xx + w - 3, b); X.lineTo(xx + 3, b); X.fill(); X.fillStyle = c; X.fillRect(xx + 1, b - h * .8, w - 2, h * .36); shCyl(xx - 1, b - h - 3, w + 2, 5, shSh(c, 1.2)); } return (w + 1) * 3 + 3; },
  pizza(x, b, r) { const rr = 24; shDot(x + rr, b - rr, rr, '#d9a050'); shDot(x + rr, b - rr, rr - 4, '#c0392b'); shDot(x + rr, b - rr, rr - 7, '#f1c64a'); X.fillStyle = '#b3271c'; for (let k = 0; k < 7; k++) shDot(x + rr + Math.cos(k * 2.3) * 12 * (k % 2 ? .6 : 1), b - rr + Math.sin(k * 2.3) * 12 * (k % 2 ? .6 : 1), 4, '#b3271c'); X.fillStyle = '#3f8f3f'; for (let k = 0; k < 5; k++) X.fillRect(x + 12 + k * 6, b - rr - 10 + (k % 3) * 6, 3, 2); return rr * 2 + 6; },
  pslice(x, b, r) { const w = 40; X.fillStyle = '#d9a050'; X.beginPath(); X.moveTo(x, b - 6); X.lineTo(x + w, b - 6); X.lineTo(x + w / 2, b - 58); X.fill(); X.fillStyle = '#f1c64a'; X.beginPath(); X.moveTo(x + 5, b - 9); X.lineTo(x + w - 5, b - 9); X.lineTo(x + w / 2, b - 50); X.fill(); shDot(x + w / 2, b - 22, 4, '#b3271c'); shDot(x + w / 2 - 8, b - 14, 3.5, '#b3271c'); shDot(x + w / 2 + 8, b - 14, 3.5, '#b3271c'); return w + 8; },
  cheese(x, b, r) { const w = shI(r, 40, 48), h = 26; X.fillStyle = '#f2c94c'; X.beginPath(); X.moveTo(x, b); X.lineTo(x, b - h); X.lineTo(x + w, b - h * .5); X.lineTo(x + w, b); X.fill(); X.fillStyle = '#d9a82a'; shDot(x + 10, b - 10, 3, '#d9a82a'); shDot(x + 24, b - 8, 4, '#d9a82a'); shDot(x + 30, b - 16, 2.5, '#d9a82a'); X.fillStyle = 'rgba(255,255,255,.4)'; X.fillRect(x, b - h, w * .5, 3); return w + 4; }
};

/* ---------- види магазинів: кольори, підлога, що лежить на полицях ---------- */
const SHV = {
  groc: { back: '#efe9dc', lip: '#c9c3b6', it: [['can', 3], ['bottle', 3], ['carton', 3], ['box', 4], ['jar', 2], ['bag', 3]], cols: ['#d9362b', '#2e86de', '#f1c40f', '#27ae60', '#e67e22', '#8e44ad', '#ecf0f1', '#16a085'], wall: [238, 232, 214], band: [196, 70, 52], fl: ['tile', '#d8d6cf', '#b4b2aa'], acc: '#c0392b' },
  bread: { back: '#f0dfc0', lip: '#a07a52', it: [['loaf', 4], ['baguette', 3], ['bun', 3], ['croiss', 2], ['cake', 1]], cols: ['#e8b46a'], wall: [240, 222, 190], band: [150, 98, 60], fl: ['wood', '#c4a078'], acc: '#a8552a' },
  pharm: { back: '#f3f8f6', lip: '#d5dedb', it: [['pbox', 5], ['amber', 3], ['tube', 2], ['vit', 3], ['spray', 2]], cols: ['#ffffff', '#dff0ff', '#bfe3c9', '#2e9d8f', '#cfe8f7', '#f5c6d0'], wall: [232, 244, 240], band: [40, 150, 110], fl: ['tile', '#e8ecec', '#cfd8d8'], acc: '#17805a' },
  cafe: { back: '#3a2a20', lip: '#6b4a32', it: [['cbag', 4], ['tin', 3], ['syrup', 3], ['mugs', 3]], cols: ['#6f4a2f', '#a8552a', '#2f5d3f', '#8a2f2f', '#d9b36a', '#d9d4c8'], wall: [226, 204, 172], band: [90, 58, 40], fl: ['wood', '#a9835b'], acc: '#5a3825' },
  flow: { back: '#e8efe2', lip: '#b9c6aa', it: [['vase', 4], ['potp', 4], ['seed', 3], ['ribbon', 2]], cols: ['#e91e63', '#ffeb3b', '#ff7043', '#ba68c8', '#ffffff', '#f48fb1'], wall: [238, 224, 232], band: [176, 70, 130], fl: ['tile', '#aec6a0', '#92ac86'], acc: '#b03a80' },
  book: { back: '#d9cdb4', lip: '#6e5036', it: [['spine', 10], ['cover', 3], ['bstack', 2]], cols: ['#8e2d2d'], wall: [222, 214, 198], band: [90, 62, 40], fl: ['wood', '#8c6a48'], acc: '#2e4a8a' },
  tech: { back: '#c9ced8', lip: '#6c7482', it: [['pbox2', 4], ['lap', 2], ['hphone', 2], ['spk', 2], ['cons', 2], ['cam', 1]], cols: ['#2b2f36', '#3c4350', '#e8eaee', '#4a90d9', '#e8603c', '#27ae60'], wall: [210, 214, 222], band: [40, 48, 62], fl: ['conc', '#8a909a'], acc: '#1f2a36' },
  cloth: { back: '#efe9f2', lip: '#c9c0d4', it: [['fold', 6], ['shoe', 2], ['jeans', 3], ['hbag', 2], ['capw', 1]], cols: ['#e57373', '#64b5f6', '#81c784', '#ffd54f', '#ba68c8', '#eeeeee', '#4db6ac', '#f48fb1'], wall: [236, 230, 242], band: [130, 90, 170], fl: ['carpet', '#b8a9cb'], acc: '#6b3fa0' },
  pizza: { back: '#f2e0c8', lip: '#9a5a2a', it: [['pzbox', 4], ['bottle', 3], ['sauce', 3], ['bag', 2]], cols: ['#d35400', '#c0392b', '#27ae60', '#f1c40f', '#2e86de', '#8d6e63'], wall: [244, 218, 186], band: [190, 70, 30], fl: ['tile', '#c9553a', '#e8d2a8'], acc: '#d35400' },
  sport: { back: '#e3edf2', lip: '#aab9c2', it: [['shoe', 4], ['sball', 3], ['dumb', 2], ['fold', 3], ['prot', 3], ['capw', 1]], cols: ['#e53935', '#1e88e5', '#43a047', '#fb8c00', '#212121', '#8e24aa', '#fdd835'], wall: [222, 236, 242], band: [14, 110, 140], fl: ['rubber', '#4a5560'], acc: '#0e6e8c' },
  toy: { back: '#fff1cf', lip: '#e0b060', it: [['bear', 3], ['tbox', 4], ['ball', 3], ['blocks', 3], ['robot', 2], ['puzzle', 2]], cols: ['#f44336', '#2196f3', '#ffeb3b', '#4caf50', '#ff9800', '#e91e63', '#9c27b0'], wall: [250, 236, 200], band: [220, 70, 120], fl: ['tile', '#f2c867', '#f0a050'], acc: '#c2185b' },
  ice: { back: '#dcecf5', lip: '#9fc4dc', it: [['tub', 6], ['icecone', 2], ['popsic', 3]], cols: ['#f48fb1', '#fff3a8', '#8ed1f5', '#b9e8a8', '#d7a8f0', '#f5b27a', '#8d5b3a'], wall: [220, 238, 248], band: [33, 133, 197], fl: ['tile', '#dfeef6', '#bcd8e8'], acc: '#2185c5' },
  auto: { back: '#cfd2d6', lip: '#555b64', it: [['canist', 4], ['oil', 4], ['fresh', 2], ['wiper', 2], ['tireb', 1]], cols: ['#d9362b', '#2e86de', '#f1c40f', '#27ae60', '#2b2f36', '#e67e22'], wall: [208, 212, 218], band: [48, 52, 60], fl: ['conc', '#6e737c'], acc: '#30343c' },
  beauty: { back: '#f6e7e3', lip: '#d8b0a8', it: [['shamp', 4], ['cream', 3], ['lipst', 3], ['nail', 3], ['tube', 2]], cols: ['#f48fb1', '#ce93d8', '#80cbc4', '#ffe082', '#ffffff', '#c62828'], wall: [246, 228, 224], band: [122, 45, 45], fl: ['tile', '#f1e3df', '#d9c3bd'], acc: '#7a2d2d' },
  pet: { back: '#e6efd8', lip: '#9ab07a', it: [['pbag', 4], ['can', 3], ['bone', 3], ['jar', 2], ['litter', 2]], cols: ['#d9362b', '#2e86de', '#27ae60', '#f1c40f', '#e67e22', '#8e44ad'], wall: [232, 240, 214], band: [63, 125, 44], fl: ['wood', '#b49a6a'], acc: '#3f7d2c' },
  /* холодильні вітрини */
  cdrink: { back: '#dcefff', lip: '#9fbed8', cold: 1, it: [['bottle', 5], ['can', 4], ['carton', 3]], cols: ['#d9362b', '#2e86de', '#27ae60', '#f1c40f', '#e67e22', '#8e44ad', '#ecf0f1'] },
  cdairy: { back: '#e6f3ff', lip: '#a9c4da', cold: 1, it: [['carton', 5], ['yog', 5], ['bottle', 2], ['cheese', 3]], cols: ['#2e86de', '#e91e63', '#27ae60', '#f1c40f', '#ecf0f1', '#8e44ad'] },
  cice: { back: '#d3ecf8', lip: '#92bcd4', cold: 1, it: [['tub', 6], ['popsic', 3], ['icecone', 1]], cols: ['#f48fb1', '#fff3a8', '#8ed1f5', '#b9e8a8', '#d7a8f0', '#f5b27a'] },
  ccake: { back: '#f8efe2', lip: '#c9b79a', cold: 1, it: [['cake', 6], ['croiss', 2], ['bun', 2]], cols: ['#e8b46a'] },
  cpiz: { back: '#f8efe2', lip: '#c9b79a', cold: 1, it: [['pizza', 5], ['pslice', 3], ['pzbox', 1]], cols: ['#c0392b'] },
  cflow: { back: '#e4f1ea', lip: '#a9c5b4', cold: 1, it: [['bouq', 8]], cols: ['#e91e63', '#ffeb3b', '#ff7043', '#ba68c8', '#f48fb1', '#ffffff'] }
};
const shPickW = (it, r) => { let s = 0; for (const a of it) s += a[1]; let k = r() * s; for (const a of it) { k -= a[1]; if (k <= 0) return a[0]; } return it[0][0]; };
const SHBOOKC = ['#8e2d2d', '#2d5d8e', '#2d8e5a', '#c9a227', '#5a2d8e', '#333', '#b5651d'];

/* один ярус полиці: задній ряд (темніший), передній ряд, цінники */
function shTier(q, r, y0, H, W) {
  const b = y0 + H - 16, g = X.createLinearGradient(0, y0, 0, y0 + H);
  g.addColorStop(0, shSh(q.back, .8)); g.addColorStop(1, shSh(q.back, 1.04)); X.fillStyle = g; X.fillRect(0, y0, W, H);
  if (q.cold) { const gl = X.createLinearGradient(0, y0, 0, y0 + 46); gl.addColorStop(0, 'rgba(255,255,255,.7)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); X.fillStyle = gl; X.fillRect(0, y0, W, 46); }
  const tags = [];
  let x = 8 + shI(r, 0, 14);
  while (x < W - 30) {
    if (r() < .05) { x += shI(r, 20, 44); continue; }
    const pn = shPickW(q.it, r), c = q.cols[shI(r, 0, q.cols.length)], n = shI(r, 2, 5), sd = shI(r, 1, 1e6), x0 = x;
    let xx = x;
    for (let k = 0; k < n && xx < W - 40; k++) xx += shP[pn](xx + 5, b - 12, shRnd(sd), c);
    X.fillStyle = 'rgba(15,10,6,.45)'; X.fillRect(x0, b - 116, xx - x0 + 10, 108);
    xx = x; for (let k = 0; k < n && xx < W - 40; k++) xx += shP[pn](xx, b, shRnd(sd), c);
    tags.push((x0 + xx) / 2); x = xx + shI(r, 3, 9);
  }
  X.fillStyle = q.lip; X.fillRect(0, b, W, 16);
  X.fillStyle = 'rgba(255,255,255,.35)'; X.fillRect(0, b, W, 2); X.fillStyle = 'rgba(0,0,0,.25)'; X.fillRect(0, b + 14, W, 2);
  for (const tx of tags) { const t0 = tx - 13; X.fillStyle = r() < .3 ? '#ffe14a' : '#fff'; X.fillRect(t0, b + 3, 26, 10); X.fillStyle = '#222'; X.fillRect(t0 + 3, b + 5, 12, 2); X.fillRect(t0 + 3, b + 9, 8, 2); if (r() < .25) { X.fillStyle = '#d62828'; X.fillRect(t0 + 18, b + 4, 7, 8); } }
  const sg = X.createLinearGradient(0, y0, 0, y0 + 28); sg.addColorStop(0, 'rgba(0,0,0,.5)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); X.fillStyle = sg; X.fillRect(0, y0, W, 28);
}
/* панель товару: 1024 px = 3 м; один ярус = 128 px = 37,5 см */
const shGoods = (vk, seed, tiers) => tex('shg_' + vk + seed + 't' + tiers, 1024, 128 * tiers, () => {
  const q = SHV[vk], r = shRnd(seed * 131 + vk.charCodeAt(0) * 7 + vk.length * 17);
  for (let t = 0; t < tiers; t++) shTier(q, r, t * 128, 128, 1024);
});

/* ---------- підлога ---------- */
const shFloor = v => {
  const [k, c1, c2] = SHV[v].fl;
  return tex('shfl_' + k + c1 + (c2 || ''), 256, 256, () => {
    const r = shRnd(11);
    if (k === 'tile') {
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { X.fillStyle = (a + b) & 1 ? c2 : c1; X.fillRect(a * 128, b * 128, 128, 128); const g = X.createLinearGradient(a * 128, b * 128, a * 128 + 128, b * 128 + 128); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.08)'); X.fillStyle = g; X.fillRect(a * 128, b * 128, 128, 128); }
      X.fillStyle = 'rgba(40,36,30,.32)'; for (const p of [0, 128]) { X.fillRect(p - 1, 0, 3, 256); X.fillRect(0, p - 1, 256, 3); } X.fillRect(253, 0, 3, 256); X.fillRect(0, 253, 256, 3);
    } else if (k === 'wood') {
      const ph = 256 / 6;
      for (let p = 0; p < 6; p++) {
        const y = p * ph, off = r() * 200; let x = -off;
        while (x < 256) { const w = 110 + r() * 90; X.fillStyle = shSh(c1, .86 + r() * .26); X.fillRect(x, y, w, ph); X.fillStyle = 'rgba(60,35,15,.12)'; for (let g = 0; g < 4; g++) X.fillRect(x, y + 4 + r() * (ph - 8), w, 1); X.fillStyle = 'rgba(40,24,10,.5)'; X.fillRect(x, y, 2, ph); x += w; }
        X.fillStyle = 'rgba(40,24,10,.4)'; X.fillRect(0, y, 256, 2);
      }
    } else if (k === 'conc') {
      X.fillStyle = c1; X.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { X.fillStyle = r() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'; X.fillRect(r() * 256, r() * 256, 2, 2); }
      X.fillStyle = 'rgba(0,0,0,.28)'; X.fillRect(0, 0, 256, 3); X.fillRect(0, 0, 3, 256); X.fillStyle = 'rgba(255,255,255,.1)'; X.fillRect(3, 3, 253, 2);
    } else if (k === 'carpet') {
      X.fillStyle = c1; X.fillRect(0, 0, 256, 256); for (let i = 0; i < 2200; i++) { X.fillStyle = r() < .5 ? 'rgba(255,255,255,.1)' : 'rgba(60,40,90,.1)'; X.fillRect(r() * 256, r() * 256, 2, 2); }
      X.strokeStyle = 'rgba(255,255,255,.14)'; X.lineWidth = 6; X.strokeRect(20, 20, 216, 216); X.lineWidth = 2; X.strokeRect(36, 36, 184, 184);
    } else {
      X.fillStyle = c1; X.fillRect(0, 0, 256, 256); X.strokeStyle = 'rgba(255,255,255,.09)'; X.lineWidth = 3; for (let i = -256; i < 512; i += 32) { X.beginPath(); X.moveTo(i, 0); X.lineTo(i + 256, 256); X.stroke(); X.beginPath(); X.moveTo(i + 256, 0); X.lineTo(i, 256); X.stroke(); }
      for (let i = 0; i < 600; i++) { X.fillStyle = 'rgba(0,0,0,.1)'; X.fillRect(r() * 256, r() * 256, 2, 2); }
    }
  }, true);
};

/* ---------- різні картинки: одяг на вішалках, букети, акваріум, дзеркало, постери, меню ---------- */
const shGarm = seed => tex('shgarm' + seed, 512, 256, () => {
  const r = shRnd(seed * 17 + 5), cs = ['#e57373', '#64b5f6', '#81c784', '#ffd54f', '#ba68c8', '#eeeeee', '#4db6ac', '#f48fb1', '#3a5f98', '#212121', '#ff8a65'];
  X.fillStyle = '#c9ccd2'; X.fillRect(0, 22, 512, 4);
  for (let k = 0; k < 13; k++) {
    const x = 20 + k * 38, c = cs[shI(r, 0, cs.length)], t = shI(r, 0, 4), h = shI(r, 130, 190);
    X.strokeStyle = '#8a8e96'; X.lineWidth = 2; X.beginPath(); X.moveTo(x, 22); X.lineTo(x, 32); X.lineTo(x - 15, 44); X.lineTo(x + 15, 44); X.lineTo(x, 32); X.stroke();
    const g = X.createLinearGradient(x - 18, 0, x + 18, 0); g.addColorStop(0, shSh(c, 1.15)); g.addColorStop(1, shSh(c, .7)); X.fillStyle = g;
    if (t === 0) { X.fillRect(x - 15, 44, 30, h * .7); X.fillRect(x - 28, 44, 14, 46); X.fillRect(x + 14, 44, 14, 46); X.fillStyle = 'rgba(255,255,255,.7)'; X.fillRect(x - 5, 44, 10, 8); }
    else if (t === 1) { X.beginPath(); X.moveTo(x - 12, 44); X.lineTo(x + 12, 44); X.lineTo(x + 26, 44 + h); X.lineTo(x - 26, 44 + h); X.fill(); X.fillStyle = 'rgba(0,0,0,.22)'; X.fillRect(x - 12, 44 + h * .25, 24, 4); }
    else if (t === 2) { X.fillRect(x - 17, 44, 34, h * .8); X.fillRect(x - 31, 44, 14, h * .55); X.fillRect(x + 17, 44, 14, h * .55); X.fillStyle = 'rgba(0,0,0,.3)'; X.fillRect(x - 1, 44, 2, h * .8); shDot(x - 5, 44 + h * .3, 2, '#ddd'); shDot(x - 5, 44 + h * .45, 2, '#ddd'); }
    else { X.fillStyle = '#3a5f98'; X.fillRect(x - 14, 44, 13, h * .85); X.fillRect(x + 1, 44, 13, h * .85); X.fillStyle = '#2d4d80'; X.fillRect(x - 14, 44, 28, 10); X.fillStyle = 'rgba(255,200,120,.7)'; X.fillRect(x - 12, 56, 8, 2); }
  }
});
const shBouqTex = i => tex('shbq' + i, 256, 256, () => {
  const r = shRnd(i * 31 + 3), pal = [['#e53935', '#c62828', '#ef5350'], ['#fdd835', '#ffb300', '#fff59d'], ['#f48fb1', '#ec407a', '#f8bbd0'], ['#ffffff', '#e1bee7', '#ce93d8']][i % 4];
  X.strokeStyle = '#3f8f3f'; X.lineWidth = 4; for (let k = 0; k < 9; k++) { const tx = 40 + k * 22, ty = 30 + (k % 3) * 22 + r() * 16; X.beginPath(); X.moveTo(128, 236); X.quadraticCurveTo(110 + k * 4, 150, tx, ty); X.stroke(); }
  X.fillStyle = '#3f8f3f'; for (let k = 0; k < 6; k++) { X.beginPath(); X.ellipse(70 + k * 24, 150 + (k % 2) * 20, 5, 16, (k - 3) * .4, 0, 7); X.fill(); }
  for (let k = 0; k < 9; k++) { const tx = 40 + k * 22, ty = 30 + (k % 3) * 22 + r() * 16, c = pal[k % 3]; for (let p = 0; p < 6; p++) { const a = p * 1.047; shDot(tx + Math.cos(a) * 8, ty + Math.sin(a) * 8, 8, c); } shDot(tx, ty, 6, k % 2 ? '#ffd54f' : shSh(c, .7)); }
  X.fillStyle = '#d9b98a'; X.beginPath(); X.moveTo(70, 160); X.lineTo(186, 160); X.lineTo(150, 256); X.lineTo(106, 256); X.fill(); X.fillStyle = 'rgba(255,255,255,.35)'; X.fillRect(80, 170, 6, 70); X.fillStyle = '#c63d73'; X.fillRect(100, 200, 56, 8);
});
const shTankTex = () => tex('shtank', 512, 256, () => {
  const g = X.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#6fd0ef'); g.addColorStop(1, '#1b6fa8'); X.fillStyle = g; X.fillRect(0, 0, 512, 256);
  X.fillStyle = 'rgba(255,255,255,.15)'; for (let k = 0; k < 4; k++) { X.beginPath(); X.moveTo(60 + k * 120, 0); X.lineTo(100 + k * 120, 0); X.lineTo(60 + k * 120 + 60, 256); X.lineTo(k * 120 + 20, 256); X.fill(); }
  X.fillStyle = '#d9c590'; X.fillRect(0, 226, 512, 30);
  const r = shRnd(9); X.strokeStyle = '#2f8f4a'; X.lineWidth = 5; for (let k = 0; k < 9; k++) { const x = 20 + k * 58 + r() * 14; X.beginPath(); X.moveTo(x, 232); X.bezierCurveTo(x - 14, 190, x + 14, 160, x, 120 + r() * 40); X.stroke(); }
  const fc = ['#ff7043', '#ffd54f', '#ec407a', '#ffffff', '#ff9800'];
  for (let k = 0; k < 8; k++) { const x = 30 + r() * 450, y = 40 + r() * 140, c = fc[k % 5], d = r() < .5 ? 1 : -1; shEll(x, y, 22, 11, c); X.fillStyle = c; X.beginPath(); X.moveTo(x - d * 20, y); X.lineTo(x - d * 36, y - 12); X.lineTo(x - d * 36, y + 12); X.fill(); shDot(x + d * 12, y - 2, 2.5, '#111'); X.fillStyle = 'rgba(255,255,255,.35)'; X.fillRect(x - 8, y - 6, 14, 3); }
  for (let k = 0; k < 14; k++) { X.strokeStyle = 'rgba(255,255,255,.6)'; X.lineWidth = 1.5; X.beginPath(); X.arc(r() * 512, r() * 220, 2 + r() * 4, 0, 7); X.stroke(); }
});
const shMirrorTex = () => tex('shmirror', 128, 256, () => {
  const g = X.createLinearGradient(0, 0, 128, 256); g.addColorStop(0, '#dff0f8'); g.addColorStop(.5, '#f7fcff'); g.addColorStop(1, '#bcd8e6'); X.fillStyle = g; X.fillRect(0, 0, 128, 256);
  X.fillStyle = 'rgba(255,255,255,.55)'; X.beginPath(); X.moveTo(20, 0); X.lineTo(60, 0); X.lineTo(10, 256); X.lineTo(-30, 256); X.fill(); X.fillRect(80, 0, 10, 256);
  X.strokeStyle = '#b08a4a'; X.lineWidth = 10; X.strokeRect(5, 5, 118, 246); X.strokeStyle = '#e0c27a'; X.lineWidth = 2; X.strokeRect(11, 11, 106, 234);
});
const SHPOS = { bread: ['🥖', 'СВІЖИЙ ХЛІБ', '#f2c27a', '#d9822b'], pharm: ['💊', 'ЗДОРОВ’Я', '#9fe0c4', '#2e9d8f'], cafe: ['☕', 'КАВА З СОБОЮ', '#c9a37a', '#6b4a32'], groc: ['🧀', 'АКЦІЯ −30%', '#ff9a8a', '#c0392b'], flow: ['🌷', 'СВІЖІ КВІТИ', '#f7a8d0', '#b03a80'], book: ['📖', 'НОВИНКИ', '#9bb4e8', '#2e4a8a'], tech: ['📱', 'ГАРАНТІЯ 1 РІК', '#8fa3bf', '#1f2a36'], cloth: ['👗', 'НОВА КОЛЕКЦІЯ', '#c9a9ee', '#6b3fa0'], pizza: ['🍕', 'ПІЦА ЗА 10 ХВ', '#ffb27a', '#d35400'], sport: ['⚽', 'ГРАЙ АКТИВНО', '#7fd0e8', '#0e6e8c'], toy: ['🧸', 'ДЛЯ ДІТЕЙ', '#ffb0cf', '#c2185b'], ice: ['🍦', 'МОРОЗИВО', '#a8d8f5', '#2185c5'], auto: ['🛞', 'ШИНИ Й МАСЛО', '#9aa3ad', '#30343c'], beauty: ['💇', 'СТРИЖКА + УКЛАДКА', '#e8a8a8', '#7a2d2d'], pet: ['🐶', 'ДЛЯ УЛЮБЛЕНЦІВ', '#b8dc8a', '#3f7d2c'] };
const shPoster = v => tex('shpos_' + v, 256, 256, () => {
  const [em, cap, c1, c2] = SHPOS[v], g = X.createLinearGradient(0, 0, 256, 256); g.addColorStop(0, c1); g.addColorStop(1, c2); X.fillStyle = g; X.fillRect(0, 0, 256, 256);
  X.strokeStyle = '#fff'; X.lineWidth = 8; X.strokeRect(8, 8, 240, 240); X.font = '110px sans-serif'; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText(em, 128, 105);
  X.fillStyle = 'rgba(0,0,0,.35)'; X.fillRect(16, 178, 224, 58); fitTxt(cap, 128, 207, 30, '#fff', 206);
});
const SHMENU = { cafe: ['☕ МЕНЮ', [['Еспресо', 35], ['Капучино', 55], ['Лате', 60], ['Чай', 30], ['Еклер', 40], ['Круасан', 45]]], pizza: ['🍕 МЕНЮ', [['Маргарита', 120], ['Пепероні', 150], ['4 сири', 160], ['Гавайська', 140], ['Кола 0,5', 35], ['Соус', 15]]], ice: ['🍦 СМАКИ', [['Ванільне', 25], ['Шоколадне', 25], ['Лохина', 30], ['Ріжок', 40], ['Ескімо', 35], ['Шейк', 70]]], bread: ['🥖 ВИПІЧКА', [['Батон', 28], ['Багет', 32], ['Круасан', 38], ['Булочка', 22], ['Пиріжок', 20], ['Торт, скибка', 55]]] };
const shMenuTex = v => tex('shmenu_' + v, 512, 512, () => {
  const [t, it] = SHMENU[v] || SHMENU.cafe; X.fillStyle = '#26332b'; X.fillRect(0, 0, 512, 512); X.strokeStyle = '#b08a4a'; X.lineWidth = 14; X.strokeRect(7, 7, 498, 498);
  X.strokeStyle = 'rgba(255,255,255,.12)'; X.lineWidth = 2; X.strokeRect(24, 24, 464, 464); fitTxt(t, 256, 64, 56, '#f6f1d8', 400);
  X.fillStyle = 'rgba(246,241,216,.6)'; X.fillRect(60, 104, 392, 3);
  for (let k = 0; k < it.length; k++) { const y = 150 + k * 52; X.font = 'bold 34px sans-serif'; X.textBaseline = 'middle'; X.textAlign = 'left'; X.fillStyle = '#f6f1d8'; X.fillText(it[k][0], 60, y); X.textAlign = 'right'; X.fillStyle = '#ffd54f'; X.fillText(it[k][1] + '₴', 452, y); X.fillStyle = 'rgba(246,241,216,.2)'; X.fillRect(60, y + 25, 392, 2); }
});
const shWood = () => tex('shwood', 64, 64, () => { const r = shRnd(4); X.fillStyle = '#8a5a34'; X.fillRect(0, 0, 64, 64); for (let k = 0; k < 8; k++) { X.fillStyle = 'rgba(40,20,8,' + (.08 + r() * .1) + ')'; X.fillRect(0, k * 8 + r() * 4, 64, 2); } X.fillStyle = 'rgba(0,0,0,.25)'; X.fillRect(0, 62, 64, 2); }, true);

/* ---------- додаткові текстури ---------- */
const shFruitTex = i => tex('shfruit' + i, 128, 128, () => {
  const r = shRnd(i * 13 + 2); X.fillStyle = '#6b4a2a'; X.fillRect(0, 0, 128, 128);
  const pal = [['#d32f2f', '#e53935', '#43a047'], ['#fb8c00', '#ff9800', '#f9a825'], ['#e53935', '#fdd835', '#ef6c00']][i % 3];
  for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) { const x = 13 + a * 25 + (b % 2) * 6, y = 13 + b * 25, c = pal[shI(r, 0, 3)], g = X.createRadialGradient(x - 4, y - 4, 2, x, y, 13); g.addColorStop(0, shSh(c, 1.35)); g.addColorStop(1, shSh(c, .7)); X.fillStyle = g; X.beginPath(); X.arc(x, y, 12, 0, 7); X.fill(); X.fillStyle = '#3f6b2a'; X.fillRect(x - 1, y - 14, 2, 4); }
});
const shBakeTex = i => tex('shbake' + i, 256, 256, () => {
  const r = shRnd(i * 7 + 1); X.save(); X.scale(2, 2);
  for (let k = 0; k < 5; k++) { X.save(); X.translate(k * 4 - 6, (k % 2) * 6); X.rotate((k - 2) * .05); shP.baguette(14 + k * 22, 128, shRnd(i * 9 + k)); X.restore(); }
  X.restore();
});
const shOvenTex = () => tex('shoven', 128, 128, () => {
  const g = X.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#ffcf70'); g.addColorStop(1, '#e8641a'); X.fillStyle = g; X.fillRect(0, 0, 128, 128);
  X.fillStyle = 'rgba(40,20,10,.7)'; for (let k = 0; k < 3; k++) X.fillRect(0, 30 + k * 34, 128, 4);
  for (let k = 0; k < 3; k++) for (let m = 0; m < 3; m++) shEll(22 + m * 42, 28 + k * 34, 14, 8, '#b5651d');
  X.strokeStyle = '#2a2a2e'; X.lineWidth = 8; X.strokeRect(0, 0, 128, 128);
});
const shCurtTex = () => tex('shcurt', 128, 256, () => { const g = X.createLinearGradient(0, 0, 128, 0); for (let k = 0; k <= 8; k++) g.addColorStop(k / 8, k % 2 ? '#8e6bb8' : '#b79ad6'); X.fillStyle = g; X.fillRect(0, 0, 128, 256); X.fillStyle = 'rgba(255,255,255,.3)'; X.fillRect(0, 0, 128, 6); });

/* ---------- геометрія: усе в координатах кімнати 8 × 12 м ---------- */
const shB = (x0, y0, x1, y1, z0, z1, rgb, o) => box(shpOff + (x0 + x1) / 2, shpOff + (y0 + y1) / 2, 0, x1 - x0, y1 - y0, z0, z1, rgb, o || { lit: .72 });
const shF = (x, y, z, w, h, nx, ny, t, lit) => decal(shpOff + x + nx * .02, shpOff + y + ny * .02, z, w, h, nx, ny, t, { lit: lit || .8 });
const shQ = (z, rgb, o, x0, y0, x1, y1, uv) => poly([[shpOff + x0, shpOff + y0, z], [shpOff + x1, shpOff + y0, z], [shpOff + x1, shpOff + y1, z], [shpOff + x0, shpOff + y1, z]], rgb, uv ? Object.assign({ uv }, o) : o);
const shCy = (x, y, r, z0, z1, rgb, n, o) => cyl(shpOff + x, shpOff + y, r, z0, z1, rgb, n || 8, o || { lit: .72 });
const shCone = (x, y, r, z0, z1, rgb, n, o) => { n = n || 8; for (let k = 0; k < n; k++) { const a = k * TAU / n, b = (k + 1) * TAU / n; poly([[shpOff + x + Math.sin(a) * r, shpOff + y + Math.cos(a) * r, z0], [shpOff + x + Math.sin(b) * r, shpOff + y + Math.cos(b) * r, z0], [shpOff + x, shpOff + y, z1]], mul(rgb, .8 + .2 * Math.cos((a + b) / 2 - .6)), o || { lit: .72 }); } };
/* лінія передньої грані прямокутника r, що дивиться в (nx,ny); off — відступ усередину */
const shFace = (r, nx, ny, off) => nx < 0 ? { x: r[0] + off, y: (r[1] + r[3]) / 2, L: r[3] - r[1] } : nx > 0 ? { x: r[2] - off, y: (r[1] + r[3]) / 2, L: r[3] - r[1] } : ny < 0 ? { x: (r[0] + r[2]) / 2, y: r[1] + off, L: r[2] - r[0] } : { x: (r[0] + r[2]) / 2, y: r[3] - off, L: r[2] - r[0] };
/* прямокутник у «локальних» координатах: u — вздовж грані, w — вглиб від передньої грані */
const shLoc = (r, nx, ny, u0, u1, w0, w1) => nx < 0 ? [r[0] + w0, r[1] + u0, r[0] + w1, r[1] + u1] : nx > 0 ? [r[2] - w1, r[1] + u0, r[2] - w0, r[1] + u1] : ny < 0 ? [r[0] + u0, r[1] + w0, r[0] + u1, r[1] + w1] : [r[0] + u0, r[3] - w1, r[0] + u1, r[3] - w0];
const shLB = (r, nx, ny, u0, u1, w0, w1, z0, z1, rgb, o) => { const q = shLoc(r, nx, ny, u0, u1, w0, w1); shB(q[0], q[1], q[2], q[3], z0, z1, rgb, o); };
const shPane = (r, nx, ny, off, z0, z1, rgb, a) => { const f = shFace(r, nx, ny, off), hx = nx ? 0 : f.L / 2, hy = nx ? f.L / 2 : 0; poly([[shpOff + f.x - hx, shpOff + f.y - hy, z0], [shpOff + f.x + hx, shpOff + f.y + hy, z0], [shpOff + f.x + hx, shpOff + f.y + hy, z1], [shpOff + f.x - hx, shpOff + f.y - hy, z1]], rgb || [255, 255, 255], { a: a || .12, lit: .9 }); };
const shAcc = v => mulC(SHV[v].acc);

/* секція полиць: грань з товаром дивиться в (nx,ny); t ярусів по 37,5 см; дошки виступають над товаром */
function shUnit(r, nx, ny, v, seed, t, z0, o) {
  o = o || {}; const H = .375, f = shFace(r, nx, ny, o.inset === undefined ? .09 : o.inset), lw = Math.min(t, 4);
  for (let k = 0; k <= t; k++) shB(r[0], r[1], r[2], r[3], z0 + k * H - .02, z0 + k * H + .02, o.board || [216, 210, 198], { lit: .8 });
  shF(f.x, f.y, z0 + .02, f.L, H * lw - .02, nx, ny, shGoods(v, seed, lw), .88);
  if (t > 4) shF(f.x, f.y, z0 + 4 * H + .02, f.L, H * (t - 4) - .02, nx, ny, shGoods(v, seed + 40, t - 4), .88);
}
/* двосторонній стелаж посеред залу */
function shGond(f) {
  const [x0, y0, x1, y1] = f.r, xm = (x0 + x1) / 2, ym = (y0 + y1) / 2, t = f.tt || 4, top = .15 + t * .375, ac = f.ac ? mulC(f.ac) : shAcc(f.v);
  shB(x0 + .03, y0 + .02, x1 - .03, y1 - .02, 0, .15, [84, 88, 98]);
  shB(xm - .03, y0 + .05, xm + .03, y1 - .05, .15, top, [176, 180, 188]);
  shUnit([x0, y0 + .05, xm, y1 - .05], -1, 0, f.v, f.s, t, .15);
  shUnit([xm, y0 + .05, x1, y1 - .05], 1, 0, f.v, f.s + 1, t, .15);
  for (const y of [y0, y1 - .05]) shB(x0, y, x1, y + .05, 0, top + .06, [232, 230, 224]);
  shB(x0 - .02, y0, x1 + .02, y1, top + .02, top + .09, ac);
  if (f.sign) { const bg = f.sgbg || SHV[f.v].acc, tx = board('gs_' + f.sign + bg, f.sign, bg, 512, 96); shB(xm - .025, ym - .75, xm + .025, ym + .75, top + .09, top + .37, mulC(bg), { lit: .8 }); shF(xm - .025, ym, top + .09, 1.5, .28, -1, 0, tx, .95); shF(xm + .025, ym, top + .09, 1.5, .28, 1, 0, tx, .95); }
  /* акційна табличка на торці */
  const sp = board('gp_' + f.v, 'АКЦІЯ', '#d62828', 256, 96); shF(xm, y0, top - .45, .5, .19, 0, -1, sp, .95);
}
/* стелаж уздовж стіни: 6 ярусів (до 2,4 м) або 4 */
function shWall(f) {
  const r = f.r, [nx, ny] = f.n, t = f.tt || 6, top = .15 + t * .375, ac = shAcc(f.v);
  shLB(r, nx, ny, 0, nx ? r[3] - r[1] : r[2] - r[0], 0, nx ? r[2] - r[0] : r[3] - r[1], 0, .15, [84, 88, 98]);
  shUnit(r, nx, ny, f.v, f.s, t, .15);
  const L = nx ? r[3] - r[1] : r[2] - r[0];
  shLB(r, nx, ny, 0, L, 0, nx ? r[2] - r[0] : r[3] - r[1], top + .02, top + .09, ac);
  for (const u of [0, L - .04]) shLB(r, nx, ny, u, u + .04, 0, nx ? r[2] - r[0] : r[3] - r[1], .15, top, [228, 226, 220]);
}
/* холодильна вітрина зі скляними дверима, що світиться */
function shCold(f) {
  const r = f.r, [nx, ny] = f.n, v = f.v, z0 = .22, H = .375, top = z0 + 4 * H, L = nx ? r[3] - r[1] : r[2] - r[0], D = nx ? r[2] - r[0] : r[3] - r[1], fc = shFace(r, nx, ny, .12);
  shLB(r, nx, ny, 0, L, 0, D, 0, z0, [64, 70, 80]);
  shLB(r, nx, ny, 0, L, D - .05, D, z0, top + .4, [232, 238, 242]);
  for (const u of [0, L - .05]) shLB(r, nx, ny, u, u + .05, 0, D, z0, top, [226, 232, 238]);
  shLB(r, nx, ny, 0, L, 0, D, top, top + .4, mulC(f.bg || SHV.cdrink.acc || '#1b5fd0'), { lit: .9 });
  const hd = board('ch_' + (f.sign || v) + (f.bg || ''), f.sign || '❄ ХОЛОДНЕ', f.bg || '#1b5fd0', 1024, 128), fh = shFace(r, nx, ny, -.001);
  shF(fh.x, fh.y, top + .01, L, .38, nx, ny, hd, 1);
  for (let k = 0; k <= 4; k++) shLB(r, nx, ny, .05, L - .05, .1, D - .06, z0 + k * H - .012, z0 + k * H + .012, [214, 232, 244], { lit: .95 });
  shLB(r, nx, ny, .05, L - .05, .08, D - .05, top - .03, top, [255, 255, 255], { lit: 1 });
  shF(fc.x, fc.y, z0 + .01, L - .1, 4 * H - .02, nx, ny, shGoods(v, f.s, 4), 1);
  shPane(r, nx, ny, .02, z0, top, [210, 235, 255], .11);
  const nd = Math.max(2, Math.round(L / .75));
  for (let k = 0; k <= nd; k++) { const u = k * L / nd; shLB(r, nx, ny, Math.max(0, u - .025), Math.min(L, u + .025), 0, .07, z0, top, [196, 202, 210]); if (k < nd) shLB(r, nx, ny, u + L / nd - .12, u + L / nd - .09, 0, .08, z0 + .55, z0 + 1.2, [46, 50, 58]); }
  lamp3(shpOff + fc.x - nx * .3, shpOff + fc.y - ny * .3, 1.6, 1.8, [200, 230, 255], .22);
}
/* прилавок: k — 'check' (каса із стрічкою), 'glass' (вітрина з випічкою), 'bar' (кава), 'plain' */
function shCounter(f) {
  const [x0, y0, x1, y1] = f.r, v = f.v, k = f.k || 'plain', wd = f.wood || [150, 100, 64], cx = (x0 + x1) / 2, w = x1 - x0, ac = shAcc(v);
  shB(x0, y0, x1, y1, 0, .96, wd); shB(x0 - .05, y0 - .05, x1 + .05, y1 + .05, .96, 1.02, f.top || [238, 234, 226]);
  shB(x0 + .03, y0 - .01, x1 - .03, y0 + .02, .05, .1, [50, 36, 26]);
  shF(cx, y0 - .01, .3, Math.min(w - .3, 1.8), .38, 0, -1, board('cf_' + v, SHPOS[v][0] + ' ' + SHPOS[v][1], SHV[v].acc, 512, 96), .85);
  if (k === 'glass' || k === 'bar') {
    const vk = f.cv || 'ccake', sw = w - .9, sx0 = x0 + .15, sx1 = sx0 + sw;
    shB(sx0, y0 + .05, sx1, y1 - .05, 1.02, 1.08, [200, 206, 212]);
    shB(sx0, y1 - .12, sx1, y1 - .05, 1.08, 1.8, [226, 230, 234]);
    shF((sx0 + sx1) / 2, y0 + .17, 1.09, sw, .72, 0, -1, shGoods(vk, f.s || 3, 2), 1);
    shB(sx0, y0 + .05, sx1, y0 + .12, 1.08, 1.12, [210, 216, 222]); shB(sx0, y0 + .08, sx1, y1 - .08, 1.8, 1.84, [236, 240, 244]);
    for (const x of [sx0, sx1 - .03]) shB(x, y0 + .05, x + .03, y0 + .08, 1.08, 1.8, [196, 202, 210]);
    shPane([sx0, y0, sx1, y1], 0, -1, .05, 1.08, 1.8, [210, 235, 255], .15);
    for (const s of [[sx0, 1], [sx1, -1]]) shPane([s[0] - .01, y0, s[0] + .01, y1], s[1] < 0 ? 1 : -1, 0, .0, 1.08, 1.8, [210, 235, 255], .12);
    shB(sx0, y0 + .08, sx1, y0 + .11, 1.76, 1.8, [255, 250, 230], { lit: 1 });
  }
  if (k === 'bar') { const mx = x1 - .6; shB(mx - .3, y0 + .5, mx + .3, y0 + .95, 1.02, 1.6, [34, 36, 42]); shB(mx - .26, y0 + .42, mx + .26, y0 + .5, 1.2, 1.5, [190, 194, 202]); shB(mx - .2, y0 + .42, mx - .1, y0 + .46, 1.6, 1.62, [255, 90, 60], { lit: 1 }); shCy(mx, y0 + .35, .035, 1.02, 1.2, [210, 214, 220], 6); }
  if (k === 'check') {
    shB(x0 + .2, y0 + .15, x0 + 1.6, y1 - .15, 1.02, 1.05, [36, 38, 44]); shB(x0 + .2, y0 + .12, x0 + 1.6, y0 + .15, 1.02, 1.08, [190, 194, 200]); shB(x0 + .2, y1 - .15, x0 + 1.6, y1 - .12, 1.02, 1.08, [190, 194, 200]);
    for (let q = 0; q < 6; q++) shB(x0 + .3 + q * .22, y0 + .2, x0 + .34 + q * .22, y1 - .2, 1.05, 1.062, [70, 72, 80]);
    shB(x0 + .55, y0 + .3, x0 + .95, y0 + .6, 1.05, 1.2, [214, 80, 60]); shB(x0 + 1.1, y0 + .4, x0 + 1.4, y0 + .62, 1.05, 1.15, [240, 200, 60]);
    shB(x1 - .9, y1 - .55, x1 - .2, y1 - .2, 1.02, 1.1, [30, 34, 40]);
  }
  /* каса */
  const rx = x1 - .55; shB(rx - .22, y1 - .55, rx + .22, y1 - .2, 1.02, 1.1, [34, 38, 44]); shB(rx - .16, y1 - .3, rx + .16, y1 - .24, 1.1, 1.3, [40, 44, 52]); shF(rx, y1 - .3 - .0, 1.12, .32, .17, 0, -1, board('regscr', '12.50 ₴', '#2a7a4a', 256, 96), 1);
  if (f.bag) { shB(x0 + .25, y1 - .45, x0 + .55, y1 - .2, 1.02, 1.3, [220, 70, 60]); }
}
/* стіл-вітрина з різним вмістом */
function shTable(f) {
  const [x0, y0, x1, y1] = f.r, h = f.h || .85, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - x0, l = y1 - y0, k = f.k, rr = shRnd(f.s || 1);
  for (const [px, py] of [[x0 + .08, y0 + .08], [x1 - .08, y0 + .08], [x0 + .08, y1 - .08], [x1 - .08, y1 - .08]]) shB(px - .04, py - .04, px + .04, py + .04, 0, h - .05, f.leg || [96, 66, 42]);
  shB(x0, y0, x1, y1, h - .05, h, f.top || [182, 130, 82]); shB(x0 + .06, y0 + .06, x1 - .06, y1 - .06, h - .12, h - .05, f.leg || [96, 66, 42]);
  const nx_ = Math.max(2, Math.round(w / .42)), ny_ = Math.max(2, Math.round(l / .42));
  for (let a = 0; a < nx_; a++) for (let b = 0; b < ny_; b++) {
    const px = x0 + (a + .5) * w / nx_, py = y0 + (b + .5) * l / ny_, c = [[220, 70, 60], [60, 120, 210], [240, 200, 60], [80, 170, 90], [170, 90, 190], [236, 130, 50]][shI(rr, 0, 6)];
    if (k === 'books') { const n = shI(rr, 2, 5), cl = [[142, 45, 45], [45, 93, 142], [45, 142, 90], [201, 162, 39], [90, 45, 142]][shI(rr, 0, 5)]; for (let q = 0; q < n; q++) shB(px - .13, py - .17, px + .13, py + .17, h + q * .035, h + q * .035 + .032, q % 2 ? mul(cl, .8) : cl); shB(px - .12, py - .16, px + .12, py + .16, h + n * .035, h + n * .035 + .002, [244, 236, 210]); }
    else if (k === 'fold') { const n = shI(rr, 2, 6); for (let q = 0; q < n; q++) shB(px - .15, py - .13, px + .15, py + .13, h + q * .045, h + q * .045 + .042, mul(c, .85 + (q % 2) * .2)); }
    else if (k === 'toys') { if ((a + b) % 3 === 0) { shB(px - .07, py - .07, px + .07, py + .07, h, h + .14, c); shB(px - .05, py - .05, px + .05, py + .05, h + .14, h + .24, mul(c, 1.2)); } else if ((a + b) % 3 === 1) shCy(px, py, .1, h, h + .08 + rr() * .08, c, 8); else shB(px - .1, py - .08, px + .1, py + .08, h, h + .1, c); }
    else if (k === 'phones') { shB(px - .09, py - .06, px + .09, py + .06, h, h + .012, [30, 34, 40]); shB(px - .075, py - .05, px + .075, py + .05, h + .012, h + .016, [90, 170, 255], { lit: 1 }); if ((a + b) % 2) { shB(px - .12, py + .02, px + .12, py + .06, h + .016, h + .2, [30, 34, 40]); shB(px - .105, py + .0, px + .105, py + .02, h + .03, h + .19, [120, 190, 255], { lit: 1 }); } }
    else if (k === 'fruit') { if (a === 0 && b === 0) { /* ящики з фруктами */ } }
    else if (k === 'sport') { if ((a + b) % 2) { shCy(px, py, .12, h, h + .24, c, 8); } else shB(px - .13, py - .1, px + .13, py + .1, h, h + .12, mul(c, 1.1)); }
    else if (k === 'bread') { if ((a + b) % 2 === 0) { shCy(px, py, .17, h, h + .12, [188, 134, 72], 10); shCy(px, py, .15, h + .12, h + .15, [236, 190, 120], 10); } }
    else if (k === 'cake') { if (a % 2 === b % 2) { shCy(px, py, .02, h, h + .1, [220, 220, 224], 6); shCy(px, py, .16, h + .1, h + .13, [236, 236, 240], 10); shCy(px, py, .13, h + .13, h + .24, [[248, 223, 230], [107, 63, 42], [255, 243, 196]][(a + b) % 3].slice(0), 10); shCy(px, py, .13, h + .24, h + .26, [200, 40, 50], 10); } }
  }
  if (k === 'fruit') { const nn = Math.max(2, Math.round(w / .7)); for (let a = 0; a < nn; a++) { const px = x0 + (a + .5) * w / nn, hw_ = w / nn / 2 - .04; shB(px - hw_, y0 + .05, px + hw_, y1 - .05, h, h + .17, [196, 152, 96]); shQ(h + .171, [255, 255, 255], { lit: .9, tex: shFruitTex(a + (f.s || 0)) }, px - hw_ + .02, y0 + .07, px + hw_ - .02, y1 - .07, [[0, 0], [1, 0], [1, 1], [0, 1]]); } }
  if (k === 'bread') { const nn = 3; for (let a = 0; a < nn; a++) { const px = x0 + (a + .5) * w / nn, py = cy; shCross(px, py, h + .1, .56, .56, shBakeTex(a), .9); } }
  if (f.sign) shF(cx, y0 - .0, h + .02, .55, .2, 0, -1, board('ts_' + f.sign, f.sign, SHV[f.v || 'groc'].acc, 256, 96), 1);
}
const shCross = (x, y, z, w, h, t, lit) => { shF(x, y, z, w, h, 0, -1, t, lit); shF(x, y, z, w, h, 1, 0, t, lit); };
/* вішак з одягом */
function shRack(f) {
  const x = f.x, y = f.y, L = f.len || 1.4;
  for (const dx of [-L / 2, L / 2]) { shB(x + dx - .02, y - .02, x + dx + .02, y + .02, .05, 1.55, [190, 194, 202]); shB(x + dx - .02, y - .28, x + dx + .02, y + .28, 0, .05, [150, 154, 162]); }
  shB(x - L / 2, y - .02, x + L / 2, y + .02, 1.5, 1.54, [210, 214, 220]);
  const h = L * .5, g = shGarm(f.s || 1), z0 = 1.5 - h * .91;
  shF(x, y - .03, z0, L, h, 0, -1, g, .85); shF(x, y + .03, z0, L, h, 0, 1, g, .85);
  shB(x - L / 2, y - .02, x + L / 2, y + .02, .62, .65, [210, 214, 220]);
}
/* манекен */
function shManq(f) {
  const x = f.x, y = f.y, c = f.c || [200, 120, 150];
  shCy(x, y, .22, 0, .03, [90, 92, 100], 10); shCy(x, y, .018, .03, .9, [160, 164, 172], 6);
  shCy(x, y, .17, .85, 1.38, c, 9); shCy(x, y, .22, .85, 1.0, mul(c, .8), 9); shB(x - .21, y - .06, x + .21, y + .06, 1.3, 1.38, mul(c, 1.1));
  shCy(x, y, .05, 1.38, 1.47, [226, 206, 184], 6); shCy(x, y, .09, 1.47, 1.66, [232, 212, 190], 8);
}
/* квіти у відрах: n відер уздовж x */
function shBuckets(f) {
  const n = f.n || 3, s = f.sp || .5;
  for (let k = 0; k < n; k++) { const x = f.x + k * s; shCy(x, f.y, .17, 0, .42, [148, 160, 172], 8); shCy(x, f.y, .15, .42, .43, [90, 100, 110], 8); const t = shBouqTex((f.s || 0) + k); shF(x, f.y, .32, .62, .62, 0, -1, t, .95); shF(x, f.y, .32, .62, .62, 1, 0, t, .95); }
}
/* східці з квітами */
function shStand(f) {
  const [x0, y0, x1, y1] = f.r, L = x1 - x0, st = (y1 - y0) / 3;
  for (let k = 0; k < 3; k++) { shB(x0, y0 + k * st, x1, y1, 0, .32 + k * .3, [150, 104, 66]); shB(x0 - .01, y0 + k * st - .01, x1 + .01, y0 + k * st + .03, .3 + k * .3, .34 + k * .3, [190, 146, 98]); const n = Math.max(2, Math.round(L / .5)); for (let q = 0; q < n; q++) { const x = x0 + (q + .5) * L / n, z = .34 + k * .3; shCy(x, y0 + k * st + st / 2, .13, z, z + .26, [148, 160, 172], 8); const t = shBouqTex((f.s || 0) + q + k); shF(x, y0 + k * st + st / 2, z + .1, .5, .5, 0, -1, t, .95); shF(x, y0 + k * st + st / 2, z + .1, .5, .5, 1, 0, t, .95); } }
}
function shPlant(f) {
  const x = f.x, y = f.y, s = f.s || 1; shCy(x, y, .2 * s, 0, .36 * s, [176, 106, 60], 8); shCy(x, y, .17 * s, .36 * s, .37 * s, [70, 46, 30], 8); shCy(x, y, .03, .37 * s, 1.0 * s, [100, 70, 44], 5);
  shCone(x, y, .42 * s, .65 * s, 1.35 * s, [64, 150, 70], 8); shCone(x, y, .32 * s, 1.05 * s, 1.75 * s, [80, 168, 84], 8); shCone(x, y, .2 * s, 1.5 * s, 2.0 * s, [100, 186, 100], 7);
}
function shTires(f) { const x = f.x, y = f.y, n = f.n || 3; for (let k = 0; k < n; k++) shCy(x, y, .33, k * .23, k * .23 + .22, [26, 26, 30], 10); shCy(x, y, .2, n * .23 - .005, n * .23 + .005, [150, 154, 162], 10); shCy(x, y, .08, n * .23 - .005, n * .23 + .01, [70, 74, 82], 6); }
function shBear(f) {
  const x = f.x, y = f.y, s = f.s || 1, c = f.c || [170, 112, 60], lt = mul(c, 1.3);
  shCy(x, y, .34 * s, 0, .55 * s, c, 9); shCy(x, y - .3 * s, .1 * s, .1 * s, .4 * s, c, 6); shCy(x - .3 * s, y - .1 * s, .1 * s, .22 * s, .52 * s, c, 6); shCy(x + .3 * s, y - .1 * s, .1 * s, .22 * s, .52 * s, c, 6);
  shCy(x, y - .1 * s, .22 * s, .08 * s, .48 * s, lt, 8); shCy(x, y, .26 * s, .55 * s, .85 * s, c, 9);
  shCy(x - .19 * s, y, .08 * s, .85 * s, .96 * s, c, 6); shCy(x + .19 * s, y, .08 * s, .85 * s, .96 * s, c, 6);
  shCy(x, y - .2 * s, .1 * s, .62 * s, .72 * s, lt, 7); shCy(x, y - .27 * s, .03 * s, .68 * s, .72 * s, [40, 24, 16], 5);
  for (const d of [-1, 1]) shCy(x + d * .09 * s, y - .21 * s, .02 * s, .76 * s, .8 * s, [20, 20, 20], 5);
}
/* кав'ярняний столик з двома стільцями */
function shCafeSet(f) {
  const x = f.x, y = f.y; shCy(x, y, .4, .72, .76, f.top || [120, 84, 54], 10); shCy(x, y, .04, .03, .72, [60, 60, 66], 6); shCy(x, y, .2, 0, .03, [60, 60, 66], 8);
  for (const d of [-1, 1]) { const cx = x + d * .6; shB(cx - .2, y - .2, cx + .2, y + .2, .42, .46, [196, 124, 72]); for (const [a, b] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) shB(cx + a - .015, y + b - .015, cx + a + .015, y + b + .015, 0, .42, [70, 70, 76]); shB(cx + d * .18, y - .2, cx + d * .2, y + .2, .46, .9, [196, 124, 72]); }
  shCy(x, y, .1, .76, .78, [255, 255, 255], 8); shCy(x + .1, y + .1, .04, .76, .82, [240, 240, 240], 6);
}
function shSofa(f) {
  const [x0, y0, x1, y1] = f.r, c = f.c || [120, 90, 70]; shB(x0, y0, x1, y1, 0, .45, c); shB(x0, y1 - .22, x1, y1, .45, .95, mul(c, .9)); shB(x0, y0, x0 + .2, y1, .45, .7, mul(c, .85)); shB(x1 - .2, y0, x1, y1, .45, .7, mul(c, .85));
  shB(x0 + .22, y0 + .05, x1 - .22, y1 - .22, .45, .55, mul(c, 1.2)); for (const [a, b] of [[x0 + .1, y0 + .1], [x1 - .1, y0 + .1], [x0 + .1, y1 - .1], [x1 - .1, y1 - .1]]) shB(a - .03, b - .03, a + .03, b + .03, 0, .06, [40, 30, 24]);
}
function shTank(f) {
  const r = f.r, [nx, ny] = f.n, L = nx ? r[3] - r[1] : r[2] - r[0], D = nx ? r[2] - r[0] : r[3] - r[1], fc = shFace(r, nx, ny, .1), tx = shTankTex();
  shLB(r, nx, ny, 0, L, 0, D, 0, .82, [92, 66, 44]); shLB(r, nx, ny, 0, L, 0, D, .82, .86, [34, 36, 42]);
  shLB(r, nx, ny, 0, L, D - .05, D, .86, 1.8, [40, 120, 170]); for (const u of [0, L - .05]) shLB(r, nx, ny, u, u + .05, 0, D, .86, 1.8, [54, 130, 180]);
  shF(fc.x, fc.y, .87, L - .08, .9, nx, ny, tx, 1); shPane(r, nx, ny, .02, .86, 1.76, [190, 230, 255], .14);
  shLB(r, nx, ny, 0, L, 0, D, 1.76, 1.84, [30, 34, 42]); shLB(r, nx, ny, .08, L - .08, .12, D - .1, 1.74, 1.76, [230, 250, 255], { lit: 1 });
  lamp3(shpOff + fc.x - nx * .25, shpOff + fc.y - ny * .25, 1.5, 1.6, [120, 200, 255], .3);
}
function shMirror(f) { shF(f.x, f.y, f.z || 1.0, f.w || .8, f.h || 1.5, f.nx, f.ny, shMirrorTex(), .95); }
function shMenuF(f) { shF(f.x, f.y, f.z || 1.0, f.w || 1.2, f.w || 1.2, f.nx, f.ny, shMenuTex(f.v), .9); }
function shPosterF(f) { shF(f.x, f.y, f.z || 1.3, f.w || .85, f.w || .85, f.nx, f.ny, shPoster(f.v), .9); }
function shBarber(f) {
  const x = f.x, y = f.y, dy = f.dy || 1, c = f.c || [150, 36, 40]; shCy(x, y, .24, 0, .05, [70, 72, 80], 10); shCy(x, y, .06, .05, .46, [190, 194, 202], 6);
  shB(x - .26, y - .26, x + .26, y + .26, .46, .58, c); shB(x - .26, y - dy * .26 - (dy > 0 ? .06 : 0) + (dy > 0 ? 0 : 0), x + .26, y - dy * .26 + (dy > 0 ? 0 : .06) + (dy > 0 ? .06 : 0), .58, 1.2, c);
  shB(x - .12, y - dy * .24 - .04, x + .12, y - dy * .24 + .04, 1.2, 1.4, mul(c, .9)); for (const d of [-1, 1]) shB(x + d * .28 - .02, y - .24, x + d * .28 + .02, y + .24, .6, .66, [190, 194, 202]);
  shB(x - .18, y + dy * .34, x + .18, y + dy * .46, .06, .12, [70, 72, 80]);
}
function shPallet(f) {
  const [x0, y0, x1, y1] = f.r, v = f.v, n = f.n || 3, cs = f.cs || [[214, 80, 60], [240, 200, 60], [60, 140, 210], [80, 170, 90]]; shB(x0, y0, x1, y1, 0, .12, [170, 130, 84]);
  const w = (x1 - x0) / 2 - .03, l = (y1 - y0) / 2 - .03;
  for (let k = 0; k < n; k++) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { if (k === n - 1 && (a + b) % 2) continue; const px = x0 + .03 + a * (w + .06), py = y0 + .03 + b * (l + .06); shB(px, py, px + w, py + l, .12 + k * .26, .12 + (k + 1) * .26 - .01, cs[(a + b * 2 + k) % cs.length]); }
  shF((x0 + x1) / 2, y0 - .0, .15, x1 - x0, .3, 0, -1, board('pa_' + (f.sign || 'АКЦІЯ') + v, f.sign || 'АКЦІЯ', '#d62828', 256, 96), .95);
}
function shFit(f) {
  const [x0, y0, x1, y1] = f.r; shB(x0, y1 - .05, x1, y1, 0, 2.3, [236, 230, 242]); shB(x0, y0, x0 + .05, y1, 0, 2.3, [236, 230, 242]); shB(x1 - .05, y0, x1, y1, 0, 2.3, [236, 230, 242]); shB(x0, y0, x1, y1, 2.3, 2.34, [200, 190, 214]);
  shF((x0 + x1) / 2 - .25, y0, .05, (x1 - x0) * .55, 2.2, 0, -1, shCurtTex(), .85); shF((x0 + x1) / 2 + .0, y1 - .06, .6, .6, 1.5, 0, -1, shMirrorTex(), .95); shB(x0 + .05, y1 - .5, x1 - .05, y1 - .06, 0, .42, [190, 160, 220]);
}
function shOven(f) {
  const [x0, y0, x1, y1] = f.r; shB(x0, y0, x1, y1, 0, 1.7, [64, 64, 72]); shB(x0 - .03, y0 - .03, x1 + .03, y1, 1.7, 1.78, [196, 198, 206]);
  const n = Math.max(1, Math.round((x1 - x0) / 1.0)), w = (x1 - x0) / n; for (let k = 0; k < n; k++) { shF(x0 + (k + .5) * w, y0 - .0, .5, w - .2, .9, 0, -1, shOvenTex(), 1); shB(x0 + k * w + .12, y0 - .04, x0 + (k + 1) * w - .12, y0 - .0, .45, .5, [30, 30, 34]); shB(x0 + k * w + .3, y0 - .06, x0 + (k + 1) * w - .3, y0 - .02, 1.5, 1.56, [190, 194, 202]); }
  lamp3(shpOff + (x0 + x1) / 2, shpOff + y0 - .6, 1.0, 2.2, [255, 150, 60], .3);
}
function shRug(f) { const [x0, y0, x1, y1] = f.r, c = f.c || [200, 90, 90]; shQ(.015, c, { lit: .85 }, x0, y0, x1, y1); shQ(.018, mul(c, 1.3), { lit: .85 }, x0 + .12, y0 + .12, x1 - .12, y1 - .12); shQ(.02, mul(c, .8), { lit: .85 }, x0 + .3, y0 + .3, x1 - .3, y1 - .3); }
function shBasket(f) { shB(f.x - .4, f.y - .4, f.x + .4, f.y + .4, 0, .55, [200, 70, 60]); shB(f.x - .4, f.y - .4, f.x + .4, f.y + .4, .55, .6, [230, 230, 235]); }
const SHFX = { gond: shGond, wall: shWall, cold: shCold, counter: shCounter, table: shTable, rack: shRack, manq: shManq, buckets: shBuckets, stand: shStand, plant: shPlant, tires: shTires, bear: shBear, cafe: shCafeSet, sofa: shSofa, tank: shTank, mirror: shMirror, poster: shPosterF, barber: shBarber, pallet: shPallet, fit: shFit, oven: shOven, rug: shRug, basket: shBasket, menu: shMenuF };

/* ---------- розкладки: що де стоїть у кожному магазині (кімната 8 × 12 м, двері внизу посередині) ---------- */
const shG = (x, y, v, s, sign, tt, ac) => ({ ty: 'gond', r: [x, y, x + .8, y + 3.1], v, s, sign, tt, ac });
const shW = (side, p, v, s, tt) => ({ ty: 'wall', r: side === 'L' ? [0, p, .38, p + 3] : side === 'R' ? [7.62, p, 8, p + 3] : [p, 11.62, p + 3, 12], n: side === 'L' ? [1, 0] : side === 'R' ? [-1, 0] : [0, -1], v, s, tt });
const shC = (side, p, v, s, sign, bg) => ({ ty: 'cold', r: side === 'L' ? [0, p, .62, p + 3] : side === 'R' ? [7.38, p, 8, p + 3] : [p, 11.38, p + 3, 12], n: side === 'L' ? [1, 0] : side === 'R' ? [-1, 0] : [0, -1], v, s, sign, bg });
const shPL = (v, x, y, w) => ({ ty: 'poster', x: x, y: y, nx: x < 1 ? 1 : -1, ny: 0, v, w: w || .9, z: 1.25 });
const SHLAY = {
  groc: () => ({ sel: [6.7, 3.0], cus: [[3.6, 3.4, 10.4, '#8e44ad'], [6.4, 5.2, 9.8, '#2f6fb3']], fx: [
    shW('L', 3.4, 'groc', 4), shW('L', 6.6, 'groc', 6), shW('B', .6, 'groc', 8), shW('B', 3.8, 'groc', 10),
    shC('R', 5.9, 'cdairy', 12, '🥛 МОЛОЧНЕ', '#1b6fd0'), shC('R', 9.0, 'cdrink', 14, '🥤 НАПОЇ', '#d62828'),
    shG(2.0, 3.6, 'groc', 1, 'КРУПИ Й МАКАРОНИ'), shG(2.0, 7.2, 'groc', 3, 'КОНСЕРВАЦІЯ'), shG(4.5, 3.6, 'groc', 2, 'СОЛОДОЩІ'), shG(4.5, 7.2, 'groc', 4, 'СОКИ Й ВОДА'),
    { ty: 'counter', r: [5.5, 1.1, 7.9, 2.2], v: 'groc', k: 'check', bag: 1 }, { ty: 'table', r: [.7, 1.8, 2.5, 2.6], v: 'groc', k: 'fruit', s: 1, sign: 'ФРУКТИ' },
    { ty: 'basket', x: .95, y: .95 }, { ty: 'basket', x: 1.8, y: .95 }, { ty: 'pallet', r: [6.1, 3.9, 7.3, 4.8], v: 'groc', sign: 'АКЦІЯ' }, shPL('groc', 8, 3.0)] }),
  bread: () => ({ sel: [6.2, 3.1], cus: [[3.2, 3.2, 10.4, '#8e44ad']], fx: [
    shW('L', 3.4, 'bread', 4, 4), shW('L', 6.6, 'bread', 6, 4), shW('B', .4, 'bread', 8, 4), { ty: 'oven', r: [3.6, 11.0, 5.4, 12] },
    shC('R', 5.9, 'ccake', 12, '🎂 ТОРТИ Й ПИРІЖНІ', '#c2185b'), shC('R', 9.0, 'cdairy', 14, '☕ НАПОЇ', '#6b4a32'),
    { ty: 'counter', r: [4.6, 1.1, 7.9, 2.3], v: 'bread', k: 'glass', cv: 'ccake', s: 3, bag: 1 },
    { ty: 'table', r: [1.4, 4.0, 3.0, 5.2], v: 'bread', k: 'bread', s: 1, sign: 'ХЛІБ' }, { ty: 'table', r: [1.4, 6.6, 3.0, 7.8], v: 'bread', k: 'cake', s: 2, sign: 'ТОРТИ' },
    shG(4.6, 4.2, 'bread', 1, 'ХЛІБ ТА БАТОНИ'), { ty: 'menu', x: 0, y: 2.4, nx: 1, ny: 0, v: 'bread', w: 1.1, z: 1.0 }, shPL('bread', 8, 3.4), { ty: 'plant', x: 6.7, y: 10.2, s: 1 }].filter(Boolean) }),
  pharm: () => ({ sel: [6.7, 3.0], cus: [[3.6, 3.4, 10.4, '#2f6fb3']], fx: [
    shW('L', 3.4, 'pharm', 4), shW('L', 6.6, 'pharm', 6), shW('B', .6, 'pharm', 8), shW('B', 3.8, 'pharm', 10), shW('R', 6.0, 'pharm', 12), shW('R', 9.0, 'pharm', 14),
    shG(2.0, 3.6, 'pharm', 1, 'ВІТАМІНИ'), shG(2.0, 7.2, 'pharm', 3, 'ЗАСОБИ ГІГІЄНИ'), shG(4.5, 3.6, 'pharm', 2, 'ВІД ГРИПУ'), shG(4.5, 7.2, 'pharm', 4, 'ДИТЯЧЕ'),
    { ty: 'counter', r: [5.5, 1.1, 7.9, 2.2], v: 'pharm', k: 'plain', top: [236, 244, 240], wood: [226, 232, 230] }, { ty: 'plant', x: .7, y: 1.1, s: 1 }, shPL('pharm', 0, 2.2), shPL('pharm', 8, 3.4)] }),
  cafe: () => ({ sel: [6.2, 3.1], cus: [[3.8, 3.4, 7.0, '#8e44ad']], fx: [
    shW('L', 3.6, 'cafe', 4, 4), shW('B', .6, 'cafe', 8, 4), shW('B', 3.8, 'cafe', 10, 4),
    { ty: 'counter', r: [4.7, 1.1, 7.9, 2.3], v: 'cafe', k: 'bar', cv: 'ccake', s: 3, wood: [92, 60, 40], top: [70, 50, 38] },
    { ty: 'cafe', x: 2.2, y: 2.6 }, { ty: 'cafe', x: 2.2, y: 5.4 }, { ty: 'cafe', x: 6.2, y: 5.6 }, { ty: 'cafe', x: 6.2, y: 8.2 }, { ty: 'cafe', x: 2.2, y: 8.4 },
    { ty: 'sofa', r: [3.5, 9.9, 5.6, 10.8], c: [140, 70, 50] }, { ty: 'menu', x: 8, y: 3.0, nx: -1, ny: 0, v: 'cafe', w: 1.2, z: 1.0 }, { ty: 'plant', x: .8, y: 1.1, s: 1.1 }, { ty: 'plant', x: 7.2, y: 11.0, s: 1 }, shPL('cafe', 0, 2.0)] }),
  flow: () => ({ sel: [6.6, 3.0], cus: [[3.6, 3.6, 9.0, '#8e44ad']], fx: [
    shW('L', 3.6, 'flow', 4, 4), shW('B', .6, 'flow', 8, 4), shW('B', 3.8, 'flow', 10, 4), shC('R', 6.0, 'cflow', 12, '🌹 КВІТИ Й БУКЕТИ', '#b03a80'), shC('R', 9.0, 'cflow', 14, '🌷 ТЮЛЬПАНИ', '#d81b60'),
    { ty: 'counter', r: [5.4, 1.1, 7.9, 2.2], v: 'flow', k: 'plain', wood: [200, 160, 120], top: [248, 240, 232], bag: 1 }, { ty: 'stand', r: [1.0, 3.8, 2.8, 5.6], s: 1 }, { ty: 'stand', r: [4.6, 3.8, 6.4, 5.6], s: 4 },
    { ty: 'buckets', x: 1.5, y: 7.4, n: 4, s: 2 }, { ty: 'buckets', x: 4.6, y: 7.4, n: 3, s: 5 }, { ty: 'buckets', x: 1.5, y: 9.2, n: 3, s: 8 }, { ty: 'plant', x: .8, y: 1.2, s: 1.2 }, { ty: 'plant', x: 7.0, y: 4.0, s: 1 }, { ty: 'plant', x: 7.0, y: 11.0, s: 1.3 }, shPL('flow', 0, 2.2)] }),
  book: () => ({ sel: [6.7, 3.0], cus: [[3.6, 3.6, 10.0, '#2f6fb3']], fx: [
    shW('L', 3.4, 'book', 4), shW('L', 6.6, 'book', 6), shW('B', .6, 'book', 8), shW('B', 3.8, 'book', 10), shW('R', 6.0, 'book', 12), shW('R', 9.0, 'book', 14),
    shG(1.9, 3.6, 'book', 1, 'ФАНТАСТИКА'), shG(1.9, 7.2, 'book', 3, 'ДЕТЕКТИВИ'), shG(4.6, 3.6, 'book', 2, 'КЛАСИКА'), shG(4.6, 7.2, 'book', 4, 'ПОЕЗІЯ Й ДРАМА'),
    { ty: 'counter', r: [5.5, 1.1, 7.9, 2.2], v: 'book', k: 'plain', wood: [110, 76, 50] }, { ty: 'table', r: [.8, 1.8, 2.4, 2.8], v: 'book', k: 'books', s: 2, h: .75, sign: 'НОВИНКИ' },
    { ty: 'sofa', r: [5.8, 4.4, 7.2, 5.2], c: [90, 60, 40] }, { ty: 'plant', x: 7.2, y: 11.0, s: 1 }, shPL('book', 0, 2.8)] }),
  tech: () => ({ sel: [6.7, 3.0], cus: [[3.6, 3.6, 10.0, '#8e44ad']], fx: [
    shW('L', 3.4, 'tech', 4), shW('L', 6.6, 'tech', 6), shW('B', .6, 'tech', 8), shW('B', 3.8, 'tech', 10), shW('R', 6.0, 'tech', 12), shW('R', 9.0, 'tech', 14),
    shG(2.0, 4.2, 'tech', 1, 'СМАРТФОНИ'), shG(4.5, 4.2, 'tech', 2, 'АУДІО'), { ty: 'table', r: [2.0, 8.2, 3.6, 9.2], v: 'tech', k: 'phones', s: 1, h: .9, sign: 'НОУТБУКИ' }, { ty: 'table', r: [4.4, 8.2, 6.0, 9.2], v: 'tech', k: 'phones', s: 2, h: .9, sign: 'ПЛАНШЕТИ' },
    { ty: 'counter', r: [5.5, 1.1, 7.9, 2.2], v: 'tech', k: 'glass', cv: 'tech', s: 3, wood: [40, 44, 52], top: [230, 232, 238], bag: 1 }, shPL('tech', 0, 2.2)] }),
  cloth: () => ({ sel: [6.7, 3.0], cus: [[3.6, 3.6, 9.4, '#2f6fb3'], [1.7, 4.0, 10.0, '#c2185b']], fx: [
    shW('L', 3.4, 'cloth', 4), shW('L', 6.6, 'cloth', 6), shW('B', .6, 'cloth', 8), shW('B', 3.8, 'cloth', 10),
    { ty: 'rack', x: 2.2, y: 4.2, len: 1.4, s: 1 }, { ty: 'rack', x: 2.2, y: 5.6, len: 1.4, s: 2 }, { ty: 'rack', x: 2.2, y: 7.0, len: 1.4, s: 3 }, { ty: 'rack', x: 5.2, y: 4.2, len: 1.4, s: 4 }, { ty: 'rack', x: 5.2, y: 5.6, len: 1.4, s: 5 },
    { ty: 'table', r: [4.5, 7.2, 6.3, 8.4], v: 'cloth', k: 'fold', s: 1, h: .8, sign: 'ЗНИЖКИ' }, { ty: 'manq', x: 1.0, y: 1.5, c: [200, 100, 140] }, { ty: 'manq', x: 2.2, y: 1.8, c: [90, 140, 210] }, { ty: 'manq', x: 7.0, y: 4.0, c: [220, 170, 70] },
    { ty: 'fit', r: [6.4, 9.6, 7.9, 11.5] }, { ty: 'mirror', x: 0, y: 2.4, nx: 1, ny: 0, w: .8, h: 1.6 }, { ty: 'counter', r: [5.5, 1.1, 7.9, 2.2], v: 'cloth', k: 'plain', wood: [96, 70, 120], top: [240, 236, 244], bag: 1 }, shPL('cloth', 8, 3.6)] }),
  pizza: () => ({ sel: [6.2, 3.1], cus: [[3.8, 3.4, 7.0, '#8e44ad']], fx: [
    shW('L', 3.6, 'pizza', 4, 4), { ty: 'oven', r: [2.6, 11.0, 5.2, 12] }, shC('R', 6.0, 'cdrink', 12, '🥤 НАПОЇ', '#d62828'),
    { ty: 'counter', r: [4.7, 1.1, 7.9, 2.3], v: 'pizza', k: 'glass', cv: 'cpiz', s: 3, wood: [150, 60, 40], top: [236, 226, 210] },
    { ty: 'cafe', x: 2.2, y: 2.8 }, { ty: 'cafe', x: 2.2, y: 5.8 }, { ty: 'cafe', x: 5.8, y: 6.0 }, { ty: 'cafe', x: 5.0, y: 8.8 }, { ty: 'menu', x: 8, y: 3.2, nx: -1, ny: 0, v: 'pizza', w: 1.2, z: 1.0 }, { ty: 'plant', x: .8, y: 1.1, s: 1 }, shPL('pizza', 0, 2.2)] }),
  sport: () => ({ sel: [6.7, 3.0], cus: [[3.6, 3.6, 9.6, '#2f6fb3']], fx: [
    shW('L', 3.4, 'sport', 4), shW('L', 6.6, 'sport', 6), shW('B', .6, 'sport', 8), shW('B', 3.8, 'sport', 10), shW('R', 6.0, 'sport', 12), shW('R', 9.0, 'sport', 14),
    shG(2.0, 4.2, 'sport', 1, 'КРОСІВКИ'), shG(4.5, 4.2, 'sport', 2, 'М’ЯЧІ Й ІНВЕНТАР'), { ty: 'table', r: [2.0, 8.4, 3.6, 9.4], v: 'sport', k: 'sport', s: 1, h: .8, sign: 'ГАНТЕЛІ' }, { ty: 'manq', x: 4.8, y: 9.2, c: [30, 120, 200] }, { ty: 'manq', x: 6.0, y: 9.2, c: [220, 70, 60] },
    { ty: 'counter', r: [5.5, 1.1, 7.9, 2.2], v: 'sport', k: 'plain', wood: [40, 60, 80], top: [230, 236, 240], bag: 1 }, shPL('sport', 0, 2.2)] }),
  toy: () => ({ sel: [6.7, 3.0], cus: [[3.6, 3.6, 9.4, '#c2185b']], fx: [
    shW('L', 3.4, 'toy', 4, 4), shW('L', 6.6, 'toy', 6, 4), shW('B', .6, 'toy', 8, 4), shW('B', 3.8, 'toy', 10, 4), shW('R', 6.0, 'toy', 12, 4),
    shG(2.0, 4.2, 'toy', 1, 'КОНСТРУКТОРИ', 3), shG(4.5, 4.2, 'toy', 2, 'ЛЯЛЬКИ Й МАШИНКИ', 3), { ty: 'table', r: [2.0, 8.4, 3.8, 9.6], v: 'toy', k: 'toys', s: 1, h: .6, sign: 'ЦАЦКИ' }, { ty: 'rug', r: [4.2, 8.0, 6.6, 10.0], c: [220, 90, 130] },
    { ty: 'bear', x: 5.4, y: 9.0, s: 1.4, c: [170, 112, 60] }, { ty: 'bear', x: 1.0, y: 1.6, s: 1.1, c: [232, 180, 200] }, { ty: 'bear', x: 7.2, y: 4.2, s: 1.0, c: [138, 168, 216] },
    { ty: 'counter', r: [5.5, 1.1, 7.9, 2.2], v: 'toy', k: 'plain', wood: [220, 120, 150], top: [255, 244, 230], bag: 1 }, shPL('toy', 8, 3.6)] }),
  ice: () => ({ sel: [6.2, 3.1], cus: [[3.8, 3.6, 7.0, '#c2185b']], fx: [
    shW('B', .6, 'ice', 8, 4), shC('R', 6.0, 'cice', 12, '🍦 МОРОЗИВО', '#2185c5'), shC('R', 9.0, 'cice', 14, '🍧 ЕСКІМО', '#e91e63'), shC('L', 6.4, 'cdrink', 16, '🥤 НАПОЇ', '#1b5fd0'),
    { ty: 'counter', r: [4.7, 1.1, 7.9, 2.3], v: 'ice', k: 'glass', cv: 'cice', s: 3, wood: [60, 150, 210], top: [246, 250, 252] },
    { ty: 'cafe', x: 2.2, y: 3.0 }, { ty: 'cafe', x: 2.2, y: 5.8 }, { ty: 'cafe', x: 5.6, y: 6.2 }, { ty: 'cafe', x: 4.6, y: 9.0 }, { ty: 'menu', x: 8, y: 3.2, nx: -1, ny: 0, v: 'ice', w: 1.2, z: 1.0 }, shPL('ice', 0, 2.2), { ty: 'plant', x: .8, y: 1.0, s: 1 }] }),
  auto: () => ({ sel: [6.7, 3.0], cus: [[3.6, 3.6, 10.0, '#2f6fb3']], fx: [
    shW('L', 3.4, 'auto', 4), shW('L', 6.6, 'auto', 6), shW('B', .6, 'auto', 8), shW('B', 3.8, 'auto', 10), shW('R', 6.0, 'auto', 12), shW('R', 9.0, 'auto', 14),
    shG(2.0, 4.2, 'auto', 1, 'МАСЛА Й РІДИНИ'), shG(4.5, 4.2, 'auto', 2, 'АКСЕСУАРИ'), { ty: 'tires', x: 2.6, y: 9.0, n: 4 }, { ty: 'tires', x: 3.5, y: 9.0, n: 3 }, { ty: 'tires', x: 4.4, y: 9.0, n: 4 }, { ty: 'pallet', r: [5.2, 8.5, 6.4, 9.5], v: 'auto', sign: 'МАСЛО −20%', cs: [[210, 60, 50], [50, 120, 210], [240, 200, 60]] },
    { ty: 'counter', r: [5.5, 1.1, 7.9, 2.2], v: 'auto', k: 'plain', wood: [48, 52, 60], top: [200, 204, 210], bag: 1 }, shPL('auto', 0, 2.2)] }),
  beauty: () => ({ sel: [6.7, 3.0], cus: [[3.6, 3.8, 6.0, '#8e44ad']], fx: [
    shW('B', .6, 'beauty', 8, 4), shW('B', 3.8, 'beauty', 10, 4), shW('R', 6.0, 'beauty', 12, 4), shW('R', 9.0, 'beauty', 14, 4),
    { ty: 'mirror', x: 0, y: 4.3, nx: 1, ny: 0, w: .8, h: 1.5 }, { ty: 'mirror', x: 0, y: 6.0, nx: 1, ny: 0, w: .8, h: 1.5 }, { ty: 'mirror', x: 0, y: 7.7, nx: 1, ny: 0, w: .8, h: 1.5 },
    { ty: 'barber', x: 1.4, y: 4.3, dy: 1 }, { ty: 'barber', x: 1.4, y: 6.0 }, { ty: 'barber', x: 1.4, y: 7.7 },
    { ty: 'counter', r: [5.5, 1.1, 7.9, 2.2], v: 'beauty', k: 'plain', wood: [140, 70, 70], top: [248, 236, 232], bag: 1 }, { ty: 'sofa', r: [.6, 9.4, 2.7, 10.3], c: [200, 130, 140] }, { ty: 'plant', x: 7.2, y: 4.2, s: 1.1 }, { ty: 'plant', x: .8, y: 1.1, s: 1 }, shPL('beauty', 8, 3.6)] }),
  pet: () => ({ sel: [6.7, 3.0], cus: [[3.6, 3.6, 10.0, '#2f6fb3']], fx: [
    shW('L', 3.4, 'pet', 4), shW('L', 6.6, 'pet', 6), shW('B', .6, 'pet', 8), shW('B', 3.8, 'pet', 10),
    { ty: 'tank', r: [7.35, 6.0, 8, 7.8], n: [-1, 0] }, { ty: 'tank', r: [7.35, 8.0, 8, 9.8], n: [-1, 0] }, { ty: 'tank', r: [7.35, 10.0, 8, 11.8], n: [-1, 0] },
    shG(2.0, 3.6, 'pet', 1, 'КОРМ ДЛЯ СОБАК'), shG(2.0, 7.2, 'pet', 3, 'КОРМ ДЛЯ КОТІВ'), shG(4.5, 4.2, 'pet', 2, 'ІГРАШКИ Й АКСЕСУАРИ'),
    { ty: 'counter', r: [5.5, 1.1, 7.9, 2.2], v: 'pet', k: 'plain', wood: [110, 140, 70], top: [240, 244, 230], bag: 1 }, { ty: 'plant', x: 6.2, y: 4.2, s: 1.2 }, { ty: 'bear', x: 1.0, y: 1.6, s: .9, c: [200, 160, 110] }, shPL('pet', 8, 3.4)] })
};
const shLayC = {};
function shColOf(f) {
  switch (f.ty) {
    case 'gond': case 'wall': case 'cold': case 'table': case 'stand': case 'sofa': case 'tank': case 'pallet': case 'fit': case 'oven': return { r: f.r };
    case 'counter': return { r: [f.r[0] - .05, f.r[1] - .05, f.r[2] + .05, f.r[3] + .05] };
    case 'rack': return { r: [f.x - (f.len || 1.4) / 2 - .05, f.y - .22, f.x + (f.len || 1.4) / 2 + .05, f.y + .22] };
    case 'buckets': return { r: [f.x - .25, f.y - .25, f.x + ((f.n || 3) - 1) * (f.sp || .5) + .25, f.y + .25] };
    case 'cafe': return { r: [f.x - .85, f.y - .45, f.x + .85, f.y + .45] };
    case 'manq': return { c: [f.x, f.y, .26] }; case 'plant': return { c: [f.x, f.y, .3 * (f.s || 1)] }; case 'tires': return { c: [f.x, f.y, .38] };
    case 'bear': return { c: [f.x, f.y, .36 * (f.s || 1)] }; case 'barber': return { c: [f.x, f.y, .34] }; case 'basket': return { c: [f.x, f.y, .42] };
  }
  return null;
}
function shLay(v) {
  let L = shLayC[v]; if (L) return L; L = SHLAY[v](); L.rects = []; L.circs = [];
  for (const f of L.fx) { const c = shColOf(f); if (c && c.r) L.rects.push(c.r); else if (c && c.c) L.circs.push(c.c); }
  return shLayC[v] = L;
}

/* ---------- кімната ---------- */
const mulC = bg => { const m = /#(..)(..)(..)/.exec(bg); return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [180, 60, 60]; };
function shopDraw() {
  const id = S.shop.id, v = shpVar[id], [name, bg] = SHOPS[id], nv = nightV, L = shLay(v), q = SHV[v], wall = q.wall, band = q.band;
  shQ(.01, [255, 255, 255], { lit: .85, tex: shFloor(v) }, 0, 0, 8, 12, [[0, 0], [8, 0], [8, 12], [0, 12]]);
  shQ(3.2, [244, 244, 240], { lit: .85 }, -.3, -.3, 8.3, 12.3);
  for (const y of [2.5, 6, 9.5]) { shB(1, y - .15, 7, y + .15, 3.14, 3.2, [255, 252, 235], { lit: 1 }); lamp3(shpOff + 4, shpOff + y, 3.0, 2.4, [255, 244, 215], .35); }
  shB(-.3, -.3, 3.5, 0, 0, 3.4, wall); shB(4.5, -.3, 8.3, 0, 0, 3.4, wall); shB(3.5, -.3, 4.5, 0, 2.4, 3.4, wall);
  shB(-.3, 12, 8.3, 12.3, 0, 3.4, wall); shB(-.3, 0, 0, 12, 0, 3.4, wall); shB(8, 0, 8.3, 12, 0, 3.4, wall);
  /* низ стін іншого кольору + плінтус */
  shB(0, 11.97, 8, 12, 0, 1.0, band); shB(0, 0, .03, 12, 0, 1.0, band); shB(7.97, 0, 8, 12, 0, 1.0, band); shB(0, 0, 3.5, .03, 0, 1.0, band); shB(4.5, 0, 8, .03, 0, 1.0, band);
  shB(0, 11.96, 8, 12, 1.0, 1.04, [250, 248, 240]); shB(0, 0, .04, 12, 1.0, 1.04, [250, 248, 240]); shB(7.96, 0, 8, 12, 1.0, 1.04, [250, 248, 240]);
  shB(0, 11.95, 8, 12, 0, .1, [66, 58, 52]); shB(0, 0, .05, 12, 0, .1, [66, 58, 52]); shB(7.95, 0, 8, 12, 0, .1, [66, 58, 52]); shB(0, 0, 3.5, .05, 0, .1, [66, 58, 52]); shB(4.5, 0, 8, .05, 0, .1, [66, 58, 52]);
  shQ(.0, [255, 255, 255], { lit: 1 }, 3.5, -.6, 4.5, -.3);
  const wl = shWinTex(nv > .4 ? 1 : 0); shF(1.9, .02, 1.0, 1.9, 1.4, 0, 1, wl, .95); shF(6.1, .02, 1.0, 1.9, 1.4, 0, 1, wl, .95);
  for (const f of L.fx) SHFX[f.ty](f);
  shF(4, 11.98, 2.5, 3.4, .64, 0, -1, board(name, name, bg), .9);
  /* люди: продавець, відвідувачі */
  const t = S.time;
  pedB3({ k: 0, col: '#f2f2f2', ph: 0 }, shpOff + L.sel[0], shpOff + L.sel[1]);
  for (const c of L.cus) { const cy = (c[1] + c[2]) / 2 + Math.sin(t * .35 + c[0]) * (c[2] - c[1]) / 2; pedB3({ k: 0, col: c[3], ph: t * 1.6 }, shpOff + c[0] + (Math.sin(t * .7) > .3 ? .12 : 0), shpOff + cy); }
  if (S.wv) pedB3({ k: 0, col: '#2f6fb3', ph: S.wph || 0 }, shpOff + shpPos.x, shpOff + shpPos.y);
}
function shBlocked(x, y) {
  if (y < .55) return !(x > 3.55 && x < 4.45);
  if (x < .55 || x > 7.45 || y > 11.45) return true;
  const L = shLay(shpVar[S.shop.id]);
  for (const r of L.rects) if (x > r[0] - .3 && x < r[2] + .3 && y > r[1] - .3 && y < r[3] + .3) return true;
  for (const c of L.circs) if (Math.hypot(x - c[0], y - c[1]) < c[2] + .3) return true;
  return Math.hypot(x - L.sel[0], y - L.sel[1]) < .6;
}

/* позначка на фасаді: двері, табличка «ВІДЧИНЕНО», маркер над входом */
function shopMark(fx, fy) {
  if (CX > fx || Math.hypot(fx - CX, fy - CY) > 170) return;
  decal(fx - .1, fy, .02, 1.9, 2.4, -1, 0, shDoorTex(), { lit: .25 + nightV * .7 });
  decal(fx - .1, fy, 2.5, 2.8, .46, -1, 0, board('open', 'ВІДЧИНЕНО · ЗАХОДЬ', '#1b8a3a', 512, 84), { lit: .6 + nightV * .4 });
  rect(fx - 1.4, fy - 1.1, fx, fy + 1.1, '#2e7d32', .045);
  bill(fx - 1.2, fy, 3.0 + Math.sin(S.time * 2.4) * .12, 'shopmark', 1.3, 1.3, 70, (a, b, k) => { circ(a, b - .62 * k, .55 * k, '#2e7d32'); circ(a, b - .62 * k, .45 * k, '#43a047'); txt('🏪', a, b - .62 * k, .62 * k, '#fff'); });
  if (nightV > .2) lamp3(fx - .8, fy, 2.6, 3, [140, 255, 170], .45 * nightV);
}
function enterShop(i, j) {
  const id = shopId(i, j); S.shop = { i, j, id }; shpPos.x = 4; shpPos.y = .9; shpPos.h = 0; S.wsp = 0; S.shopSay = S.time + 3;
  toast('🏪 ' + SHOPS[id][0].replace(/^\S+\s/, '') + ' — ласкаво просимо! Вихід — через двері', 'ok');
}
function leaveShop() {
  const s = S.shop; S.shop = null; S.x = S.px = s.i * B + RW + 5.4; S.y = S.py = s.j * B + 37; S.h = -PI / 2; S.wsp = 0; toast('Ви вийшли з магазину', 'ok');
}
function shopStep(dt) {
  const ax = keys.Axis !== undefined ? keys.Axis : (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), fw = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0), run = !!keys.Shift;
  shpPos.h += ax * (run ? 2.3 : 1.8) * dt; if (fw) S.wdir = fw;
  const tgt = fw > 0 ? (run ? 2.8 : 1.5) : fw < 0 ? 1 : 0; S.wsp = (S.wsp || 0) + (tgt - (S.wsp || 0)) * Math.min(1, dt * 9); S.wph = (S.wph || 0) + S.wsp * dt * 2.6;
  if (S.wsp > .05) {
    const d = S.wsp * dt * (S.wdir || 1), nx = shpPos.x + Math.sin(shpPos.h) * d, ny = shpPos.y + Math.cos(shpPos.h) * d;
    if (!shBlocked(nx, ny)) { shpPos.x = nx; shpPos.y = ny; } else if (!shBlocked(nx, shpPos.y)) shpPos.x = nx; else if (!shBlocked(shpPos.x, ny)) shpPos.y = ny; else S.wsp = 0;
  }
  if (shpPos.y < .3 && shpPos.x > 3.5 && shpPos.x < 4.5) { leaveShop(); return; }
  if (S.shopSay < S.time && Math.hypot(shpPos.x - shLay(shpVar[S.shop.id]).sel[0], shpPos.y - shLay(shpVar[S.shop.id]).sel[1]) < 2.6) { const say = shpSay[shpVar[S.shop.id]] || shpSay.groc; toast('🧑‍💼 Продавець: ' + say[S.time * 7 % 2 | 0], 'ok'); S.shopSay = S.time + 12; }
}
/* перевірка входу: пішки до дверей */
function shopDoorCheck() {
  if (S.shop || S.wsp < .2) return;
  const i = Math.floor(S.x / B), j = Math.floor(S.y / B); if (!shopEnter(i, j)) return;
  const fx = i * B + RW + 6.9, fy = j * B + 37;
  if (S.x > fx - 1.3 && S.x < fx - .05 && Math.abs(S.y - fy) < 1 && Math.sin(S.h) > .4) enterShop(i, j);
}

function update(dt) {
  if (S.shop) { S.time += dt; S.blink = (S.blink + dt) % .9; S.shake = 0; S.flash = Math.max(0, S.flash - dt * 2.5); shopStep(dt); return; }
  S.wet = raining() && S.season !== 2 ? Math.min(1, (S.wet || 0) + dt / 7) : Math.max(0, (S.wet || 0) - dt / 75);
  S.time += dt; S.blink = (S.blink + dt) % .9; S.shake = Math.max(0, S.shake - dt * 1.5); S.flash = Math.max(0, S.flash - dt * 2.5);
  const up = keys.ArrowUp ? 1 : 0, dn = keys.ArrowDown ? 1 : 0;
  let sp = Math.abs(S.speed);
  if (S.walk) { walkStep(dt); sp = 0; } else {
  const P = TX.pedals(dt, up, dn);          /* педалі, зчеплення, передачі — transmission.js */
  /* опір руху (кочення + повітря), гальма, ручник; гальмування двигуном і тягу рахує TX.drive() */
  let dec = .45 + sp * .004 + sp * sp * 7e-5 + P.br * 38 * (onIce(S.x, S.y) ? .2 : slip() ? (S.season === 2 ? .55 : .6) : 1) + (S.hb ? 30 : 0);
  if (!onRoad(S.x, S.y) && !offOk(S.x, S.y)) dec += Math.min(12, 1 + sp * .6);
  TX.drive(dt, P, dec);
  if (S.speed < -15) S.speed = -15;
  const v = S.speed / 3.6, ts = keys.Axis !== undefined ? keys.Axis : (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);      /* keys.Axis — аналоговий руль із сенсорної панелі */
  S.steer += (ts - S.steer) * Math.min(1, dt * (ts ? 3 : 5));
  S.ph0 = S.h; S.h += v / S.car.wb * Math.tan(S.steer * S.car.st * (1 - Math.min(.65, Math.abs(v) / 30)) * (slip() && sp > 35 ? .7 : 1)) * dt;
  S.px = S.x; S.py = S.y; S.x += Math.sin(S.h) * v * dt; S.y += Math.cos(S.h) * v * dt;
  if (S.sL) S.lastL = S.time; if (S.sR) S.lastR = S.time;
  if (!EX && typeof HW !== 'undefined') HW.gate();          /* межа міста ↔ траса */
  wallHit();
  }
  // ШІ
  if (HWON) HW.traffic(dt);
  let nav = HWON ? 99 : avCount(); const acap = HWON ? 0 : avCap();
  if (!S.started) S.fillT = S.time + .6;
  if (!HWON) for (let n = 0, cap = carCap(); n < 8 && cars.length - nav < cap; n++) newCar();
  for (let n = 0; n < 6 && nav < acap; n++, nav++) newAvCar();
  const bn = EX || HWON ? null : bridgeNear();                 /* на мосту завжди щільний рух */
  if (bn) { let cnt = 0; const mid = (RJ + .5) * B; for (const c of cars) if (c.mode === 'lane' && c.axis === 'v' && Math.abs(c.x - bn.i * B) < 12) { const k = (mid - c.y) * c.dir; if (k > -B / 2 + 20 && k < B / 2 + 190) cnt++; }     /* на мосту й на під'їздах до нього */
    for (let n = 0, want = rushHour() ? 34 : 26; n < 3 && cnt < want && cars.length < 140; n++, cnt++) newAvCar(bn); }
  if (!HWON) { jamStep(dt); rbTraffic(); }
  if (typeof GAS !== 'undefined') GAS.tick(dt);
  S.started = true;
  if (!HWON) buildStatics(); keepDents(); debrisStep(dt);
  slowStep(dt); dazzleStep(); hornStep(dt);
  const veh = cars.concat([PL()], peds.filter(p => !p.hit).map(p => ({ x: p.x, y: p.y, l: .8, w: .6, ped: 1 })), STAT.filter(o => o.ob), TP).concat(HWON ? HW.obst() : []);
  for (const c of cars) aiStep(c, dt, veh);
  for (let i = cars.length - 1; i >= 0; i--) {
    const c = cars[i]; if (c.ld) continue;                       /* авто на платформі зникає лише разом з евакуатором */
    const dx_ = c.x - S.x, dy_ = c.y - S.y, dd_ = Math.hypot(dx_, dy_), hid = unseen(c.x, c.y);
    const leaving = !c.cr && !c.twk && hid && dd_ > 235 && dx_ * Math.sin(S.h) + dy_ * Math.cos(S.h) < 0 && dx_ * Math.sin(c.h) + dy_ * Math.cos(c.h) > 0;   /* позаду й віддаляється */
    if (dd_ > 340 || leaving || hid && (c.crt < 0 || c.stk > 25)) { c.gone = true; cars.splice(i, 1); }
  }
  for (let i = cars.length - 1; i >= 0; i--) { const c = cars[i]; if (c.ld && !cars.some(t => t.twk && t.wr === c)) { c.gone = true; cars.splice(i, 1); } }
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) { const a2 = cars[i], b2 = cars[j]; if (!a2.amb && !b2.amb && (!a2.cr || !b2.cr) && !a2.zo && !b2.zo && !(a2.passAll > S.time) && !(b2.passAll > S.time) && !nearRB(a2.x, a2.y, RBO + 20) && hit(a2, b2)) aiContact(a2, b2); }
  const me = PL(), fx = Math.sin(S.h), fy = Math.cos(S.h), rx = Math.cos(S.h), ry = -Math.sin(S.h), avNow = !!avLane();
  for (const c of cars) {
    if (S.walk) { if (!c.zo && (c.v || 0) > 1.8 && hit(me, c) && can('walkhit', 2)) walkKnock(c); } else if (!c.zo && hit(me, c) && can('crash', 1.2)) {
      const ex = c.x - S.x, ey = c.y - S.y, mine = contactZone(me, c), theirs = contactZone(c, me);
      const rel = 3.6 * Math.hypot(Math.sin(S.h) * S.speed / 3.6 - Math.sin(c.h) * (c.v || 0), Math.cos(S.h) * S.speed / 3.6 - Math.cos(c.h) * (c.v || 0));
      addDamage(c, theirs, Math.min(100, 12 + rel * 1.35)); if (c.cr && c.kind === 'crash') c.dmg = dzMax(c);
      if (c.mode === 'rb' || nearRB(c.x, c.y, RBO + 20)) { c.v = 0; c.hold = S.time + 3.5; } else crashCar(c);
      burst((c.x + S.x) / 2, (c.y + S.y) / 2, 30); S.shake = 1; S.flash = 1; thud();
      S.speed = -S.speed * .3; S.x -= Math.sign(ex) * .8; S.y -= Math.sign(ey) * .8; fine(15, 'ДТП! Зіткнення з авто!'); hurt(8 + rel * .38, mine); if (c.cyc) fine(30, TY[c.ty].sco ? 'Збито самокатника!' : 'Збито велосипедиста!');
    }
    const dx = c.x - S.x, dy = c.y - S.y, f = dx * fx + dy * fy, r = dx * rx + dy * ry;
    if (!c.amb && !avNow && !nearRB(S.x, S.y, RBO + 12) && c.pf > 0 && f <= 0 && Math.abs(angd(c.h, S.h)) < .6 && r > 2.5 && r < 7 && S.time - S.lastL < 9 && sp > 5 && can('ovt', 10)) { S.score += 5; $('score').textContent = 'Бали: ' + S.score; toast('Обгін виконано правильно! +5', 'ok'); showQuiz('over'); }
    if (c.amb) {
      if (f < 0 && f > -30) S.ambSp = Math.max(S.ambSp, sp);
      if (c.pf < 0 && f >= 0 && Math.abs(angd(c.h, S.h)) < .6) { if (S.ambSp > 30) fine(15, 'Не поступився швидкій допомозі!'); else { S.score += 10; $('score').textContent = 'Бали: ' + S.score; toast('Дякуємо, що дали дорогу! +10', 'ok'); showQuiz('amb'); } S.ambSp = 0; }
    }
    c.pf = f;
  }
  if (typeof ROADFX !== 'undefined') ROADFX.step(dt, sp);
  wheelFx(dt); stepParts(dt);
  if (HWON) HW.rules(dt, sp); else if (S.walk) extra(dt, 0); else { rules(dt, sp); extra(dt, sp); extra2(dt, sp); upd5(dt, sp); }
  if (S.sL || S.sR || S.haz) { if (S.blink < dt && AC) { } }
}
function avRules(dt, sp, inZ) {
  const a = inZ ? null : avLane();
  if (!a) { S.avLn = undefined; S.avSide = undefined; if (inZ || !onRoad(S.x, S.y)) S.avT = S.time; return; }
  if (!done.av) { done.av = 1; toast('🛣 Проспект: по 2 смуги в кожен бік, до 60 км/год. Тримайся правої смуги, ліва — для обгону й лівого повороту'); setTimeout(() => showQuiz('avenue', true), 2500); }
  const sg = Math.sign(a.lat) || 1;
  if (S.avSide !== undefined && sg !== S.avSide && sp > 2 && a.ahead > a.sl - 1) { fine(10, 'Перетин подвійної суцільної лінії (розмітка 1.3)!', 'dbl', 6); showQuiz('solid'); }
  S.avSide = sg;
  if (a.side > 0) {
    if (S.avLn !== undefined && a.ln !== S.avLn && S.time - S.avT > 2.5 && sp > 3) {
      const sig = S.time - S.lastL < 4 || S.time - S.lastR < 4 || S.sL || S.sR;
      if (a.ahead > a.sl - 2 && a.ahead < a.sl + 21) fine(5, 'Перестроювання через суцільну лінію перед перехрестям!', 'pl2', 5);
      else if (!sig) fine(3, 'Перестроювання без поворотника!', 'pl', 6);
    }
    S.avLn = a.ln;
    if (S.chk && S.time > S.chk) { if (a.ln === 0) fine(3, 'Після повороту праворуч треба їхати якомога ближче до правого краю!', 'rch', 10); S.chk = 0; }
  }
  if (S.chk && S.time > S.chk + 3) S.chk = 0;
}
function rules(dt, sp) {
  const i = Math.round(S.x / B), j = Math.round(S.y / B), cx = i * B, cy = j * B, dxz = Math.abs(S.x - cx), dyz = Math.abs(S.y - cy);
  const inZ = !isRB(i, j) && dxz < rwV(i) && dyz < rwH(j), dc = Math.hypot(S.x - cx, S.y - cy);
  if (!inZ && dc < 32) S.minSp = Math.min(S.minSp, sp);
  if (inZ && !S.inZ) {
    const ax = Math.abs(S.py - cy) > Math.abs(S.px - cx) ? 'v' : 'h', rl = rule(i, j, ax);
    const eav = ax === 'v' ? AVV(i) : AVH(j), elat = ax === 'v' ? Math.abs(S.px - cx) : Math.abs(S.py - cy);
    S.ent = { i, j, h: S.h, sL: S.sL || S.time - S.lastL < 3, sR: S.sR || S.time - S.lastR < 3, rl, av: eav, ln: elat > LDIV ? 'out' : 'in' };
    if ((rl === 'light' || rl === 'reg') && lightSt(i, j, ax) === 'r' && sp > 5) fine(10, 'Проїзд на заборонений сигнал!');
    if (rl === 'equal' && approachers(i, j, PL(), true)) fine(10, 'Не дав дорогу транспорту справа!');
    if ((rl === 'stop' || rl === 'yield') && approachers(i, j, PL(), false)) fine(10, 'Не дав дорогу на головній дорозі!', 'pr', 3);
    if (rl === 'stop' && S.minSp > 2) fine(10, 'Не зупинився перед знаком «Стоп»!');
  }
  if (!inZ && S.inZ && S.ent) {
    const dl = angd(S.h, S.ent.h);
    if (Math.abs(dl) > .7) { if (!(dl > 0 ? S.ent.sR : S.ent.sL)) fine(5, 'Поворот без поворотника!'); S.sL = S.sR = false; }
    if (S.ent.av && Math.abs(dl) > .7 && Math.abs(dl) < 2.4) { if (dl > 0 && S.ent.ln === 'in') { fine(5, 'Поворот праворуч не з крайньої правої смуги!'); showQuiz('lane'); } else if (dl < 0 && S.ent.ln === 'out') { fine(5, 'Поворот ліворуч не з крайньої лівої смуги!'); showQuiz('lane'); } }
    if (dl > .7 && dl < 2.4 && (Math.abs(Math.cos(S.h)) > .7 ? AVV(i) : AVH(j))) S.chk = S.time + 2.2;
    S.avT = S.time;
    showQuiz(Math.abs(dl) > 2.4 ? 'uturn' : dl < -.7 ? 'left' : S.ent.rl);
    S.minSp = 99; S.ent = null;
  }
  S.inZ = inZ;
  rbRules(dt, sp);
  if (!inZ && sp > 3 && !nearRB(S.x, S.y, RBO + 4)) {
    let wrong = false;
    if (dxz < rwV(i)) { if (Math.abs(Math.cos(S.h)) > .7) wrong = (S.x - cx) * Math.sign(Math.cos(S.h)) < -.2; }
    else if (dyz < rwH(j)) { if (Math.abs(Math.sin(S.h)) > .7) wrong = (S.y - cy) * -Math.sign(Math.sin(S.h)) < -.2; }
    if (wrong && (!(S.sL || S.time - S.lastL < 6) || segKind(S.x, S.y))) { S.tLane += dt; if (S.tLane > 1.5) fine(5, 'Рух по зустрічній смузі!', 'ln', 6); } else S.tLane = 0;
  }
  avRules(dt, sp, inZ);
  const pri = Math.round(S.x / B), prj = Math.floor(S.y / B), prx = S.x - pri * B, pry = S.y - prj * B, inPk = hs(pri, prj, 60) > .8 && prx > RW + .2 && prx < RW + 3.6 && pry > 66 && pry < 90;
  if (!onRoad(S.x, S.y) && !offOk(S.x, S.y) && sp > 3) fine(5, 'Рух по тротуару!', 'sw', 4);
  if (!EX && inPk && sp < 1 && S.hb && !done['p' + pri + ',' + prj] && prx > RW + .8 && prx < RW + 3.2 && pry > 74.5 && pry < 80.5 && (Math.abs(angd(S.h, 0)) < .3 || Math.abs(angd(S.h, PI)) < .3)) { done['p' + pri + ',' + prj] = 1; S.score += 15; $('score').textContent = 'Бали: ' + S.score; toast('Ідеальна паралельна парковка між авто! +15', 'ok'); showQuiz('park'); }
  const lim = curLimit(); if (lim !== S.lim) { S.lim = lim; $('limitSign').textContent = lim; if (lim === 20 && isMall(Math.floor(S.x / B), Math.floor(S.y / B))) toast('Парковка ТЦ: не швидше 20 км/год'); else if (lim === 20) { toast('Шкільна зона! Максимум 20 км/год'); showQuiz('school'); } else if (lim === 30) { toast('Дорожні роботи: 30 км/год. Об’їдь огородження з лівим поворотником (Q)'); showQuiz('works'); } }
  if (sp > lim + 10) { S.tSp += dt; if (S.tSp > 3) fine(5, 'Перевищення швидкості (ліміт ' + lim + ')!', 'sp', 5); } else S.tSp = 0;
  if (rule(i, j, 'v') === 'reg' && dc < 45 && can('regt', 40)) toast('Регулювальник: руки в сторони — стоп тим, хто спереду/позаду; рука вгору — усім стоп');
  if (S.speed < -.5 && S.time % 1 < dt) { }
  if (sp > 5 && !S.belt) fine(2, 'Пристебни ремінь!', 'belt', 10);
  if (night() > .5 && !S.lights && sp > 10) fine(3, 'Увімкни ближнє світло (L)!', 'lt', 10);
  if (raining() && !S.wipers && sp > 10 && can('wp', 20)) toast('Дощ! Увімкни двірники (V)');
  { const sl = shopSlot(S.x, S.y);
    if (!EX && sl && sp < 1 && S.hb && !done[sl.key] && Math.abs(sl.dy) < 1 && (Math.abs(angd(S.h, PI / 2)) < .3 || Math.abs(angd(S.h, -PI / 2)) < .3)) { done[sl.key] = 1; S.score += 10; $('score').textContent = 'Бали: ' + S.score; toast('Гарно припарковано біля магазину! +10', 'ok'); showQuiz('park'); } }
  const bay = inBay(S.x, S.y);
  const slot = Math.floor((S.y - Math.floor(S.y / B) * B - 25) / 3.25);
  if (!EX && bay && sp < 1 && S.hb && !done[bay + slot] && slot % 2 === 1 && (Math.abs(angd(S.h, PI / 2)) < .35 || Math.abs(angd(S.h, -PI / 2)) < .35)) { done[bay + slot] = 1; const rv = S.time - S.revT < 10; S.score += rv ? 15 : 10; $('score').textContent = 'Бали: ' + S.score; toast(rv ? 'Паркування задом між авто! +15' : 'Припарковано між авто! +10', 'ok'); showQuiz('park'); }
}

/* ---------- 3D рендер (WebGL з буфером глибини) ---------- */
let CX, CY, CZ, SIN, COS, FOC, W2, HOR, X, FOGD = 360, FOGC = [185, 210, 235], nightV = 0;
const glc = document.createElement('canvas');
const GL = glc.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: true });
if (!GL) setTimeout(() => toast('Цей браузер не підтримує WebGL. Увімкни апаратне прискорення.', 'bad'), 100);
let PRG, VBO, U = {}, A = {}, WHITE, GLOWT;
const STRIDE = 11;
let PSF = .8, GSF = .8, SUNW = [0, 0, 1], CASTONLY = false, CASTING = false, SUNSIDE = [1, 0];
const solidNo_ = new Map(), cast_ = new Map();
function mkProg(vs, fs, attrs) {
  const sh = (type, src) => { const s = GL.createShader(type); GL.shaderSource(s, src); GL.compileShader(s); if (!GL.getShaderParameter(s, GL.COMPILE_STATUS)) throw new Error(GL.getShaderInfoLog(s)); return s; };
  const pr = GL.createProgram(); GL.attachShader(pr, sh(GL.VERTEX_SHADER, vs)); GL.attachShader(pr, sh(GL.FRAGMENT_SHADER, fs));
  attrs.forEach((a, n) => GL.bindAttribLocation(pr, n, a)); GL.linkProgram(pr);
  if (!GL.getProgramParameter(pr, GL.LINK_STATUS)) throw new Error(GL.getProgramInfoLog(pr));
  return pr;
}
class Buf { constructor() { this.a = new Float32Array(600); this.n = 0; }
  room(k) { if (this.n + k > this.a.length) { const b = new Float32Array(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b; } } }
const POOL = []; let poolN = 0; const newBuf = () => { const b = POOL[poolN] || (POOL[poolN] = new Buf()); poolN++; b.n = 0; return b; };
const ground_ = new Map(), solid_ = new Map(), glass_ = [], glow_ = [], TEX = new Map();
function mkTex(cv, repeat) {
  const t = GL.createTexture(); GL.bindTexture(GL.TEXTURE_2D, t);
  GL.pixelStorei(GL.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  GL.texImage2D(GL.TEXTURE_2D, 0, GL.RGBA, GL.RGBA, GL.UNSIGNED_BYTE, cv);
  const pot = n => (n & (n - 1)) === 0, mip = pot(cv.width) && pot(cv.height), wr = repeat ? GL.REPEAT : GL.CLAMP_TO_EDGE;
  GL.texParameteri(GL.TEXTURE_2D, GL.TEXTURE_WRAP_S, wr); GL.texParameteri(GL.TEXTURE_2D, GL.TEXTURE_WRAP_T, wr);
  if (mip) { GL.generateMipmap(GL.TEXTURE_2D); GL.texParameteri(GL.TEXTURE_2D, GL.TEXTURE_MIN_FILTER, GL.LINEAR_MIPMAP_LINEAR); } else GL.texParameteri(GL.TEXTURE_2D, GL.TEXTURE_MIN_FILTER, GL.LINEAR);
  return t;
}
/* текстура, намальована звичайним 2D-кодом один раз і збережена */
function tex(key, w, h, draw, repeat) {
  let t = TEX.get(key); if (t) return t;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const old = X; X = cv.getContext('2d'); draw(w, h); X = old;
  t = mkTex(cv, repeat); TEX.set(key, t); return t;
}
function glInit() {
  PRG = mkProg(`attribute vec3 p;attribute vec2 t;attribute vec4 c;attribute float lit;attribute float sf;
uniform vec4 k,cw;uniform vec3 lr,lu,ld,org;uniform vec2 rd;varying vec2 vt;varying vec2 vw;varying vec4 vc;varying float vf;varying float vl;varying float vs;varying vec3 vsh;
void main(){float n=0.15,fr=900.0,f=p.z;gl_Position=vec4(p.x*k.x,p.y*k.y+f*k.z,f*(fr+n)/(fr-n)-2.0*fr*n/(fr-n),f);vt=t;vc=c;vf=f;vl=lit;vw=vec2(cw.x+p.x*cw.w+p.z*cw.z,cw.y-p.x*cw.z+p.z*cw.w);
float off=sf>1.5?2.4:0.0;vs=sf>1.5?0.62:sf;
vsh=vec3((dot(p,lr)-org.x)/rd.x*0.5+0.5,(dot(p,lu)-org.y)/rd.x*0.5+0.5,-(dot(p,ld)+0.26+off-org.z)/rd.y*0.5+0.5);}`, `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D s,sm;uniform vec3 fog,amb,sunc;uniform float fd,dark,cut,add,headl,shOn,texel,gnd,hwf,wetk;uniform vec3 gp;
varying vec2 vt;varying vec4 vc;varying float vf;varying float vl;varying float vs;varying vec3 vsh;varying vec2 vw;
float h12(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float vn(vec2 p,vec2 per){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
float a=h12(mod(i,per)),b=h12(mod(i+vec2(1.0,0.0),per)),c=h12(mod(i+vec2(0.0,1.0),per)),d=h12(mod(i+vec2(1.0),per));
return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float bump(float x){x=max(0.0,1.0-x*x*.5);return x*x;}
vec3 surf(vec3 col,float dist){
float lum=dot(col,vec3(.299,.587,.114)),mx=max(col.r,max(col.g,col.b)),sat=mx-min(col.r,min(col.g,col.b));
float nr=1.0-smoothstep(1.5,11.0,dist),m5=1.0-smoothstep(6.0,40.0,dist),mid=1.0-smoothstep(20.0,130.0,dist),far=1.0-smoothstep(60.0,300.0,dist);
vec2 w=vw;
float c1=vn(w/8.0,vec2(60.0)),c2=vn(w/2.0,vec2(240.0)),c3=vn(w/.5,vec2(960.0));
if(sat<.1&&lum>.12&&lum<.46){
float c4=vn(w/.125,vec2(3840.0)),pb=h12(mod(floor(w*16.0),vec2(7680.0)));
float t=(c1-.5)*.2*far+(c2-.5)*.12*mid+(c3-.5)*.1*m5+(c4-.5)*.2*nr;
t+=(step(.95,pb)*.12-step(pb,.05)*.08)*nr;
float p1=vn(w/16.0+vec2(13.7),vec2(30.0));
float patch=smoothstep(.60,.62,p1)*(1.0-smoothstep(.74,.76,p1));
t-=patch*.11*far;
float p2=vn(w/16.0+vec2(5.3,2.1),vec2(30.0));t+=smoothstep(.70,.72,p2)*(1.0-smoothstep(.82,.84,p2))*.07*far;
vec2 ww=w+(vec2(vn(w/1.5,vec2(320.0)),vn(w/1.5+vec2(7.0),vec2(320.0)))-.5)*1.4;
float cr=1.0-smoothstep(.0,.010,abs(vn(ww/4.0,vec2(120.0))-.5));
cr*=smoothstep(.45,.6,vn(w/16.0+vec2(31.0),vec2(30.0)))*(1.0-smoothstep(8.0,45.0,dist));
float cr2=1.0-smoothstep(.0,.014,abs(vn(ww/1.0,vec2(480.0))-.5));cr2*=smoothstep(.55,.7,vn(w/8.0+vec2(3.0),vec2(60.0)))*(1.0-smoothstep(2.0,12.0,dist));
t-=(cr*.34+cr2*.22);
float oil=smoothstep(.76,.86,vn(w/3.0+vec2(9.0),vec2(160.0)))*.16*mid;t-=oil;
float wr=0.0;
if(hwf<.5){vec2 q2=w+vec2(60.0);vec2 ix=floor(q2/120.0),o=q2-ix*120.0-vec2(60.0);
bool avx=mod(ix.x,4.0)==2.0,avy=mod(ix.y,4.0)==1.0;
float rx=avy?10.0:7.0,ry=avx?10.0:7.0;
if(abs(o.x)<(avx?10.0:7.0)&&abs(o.y)>ry+1.5){float d=abs(o.x);float g=avx?(bump((d-1.8)/.3)+bump((d-3.4)/.3)+bump((d-6.4)/.3)+bump((d-8.0)/.3)):(bump((d-2.7)/.3)+bump((d-4.3)/.3));wr=g*smoothstep(0.0,3.0,abs(o.y)-ry-1.5)*(.35+.9*vn(w/vec2(2.0,8.0),vec2(240.0,60.0)));}
else if(abs(o.y)<(avy?10.0:7.0)&&abs(o.x)>rx+1.5){float d=abs(o.y);float g=avy?(bump((d-1.8)/.3)+bump((d-3.4)/.3)+bump((d-6.4)/.3)+bump((d-8.0)/.3)):(bump((d-2.7)/.3)+bump((d-4.3)/.3));wr=g*smoothstep(0.0,3.0,abs(o.x)-rx-1.5)*(.35+.9*vn(w/vec2(8.0,2.0),vec2(60.0,240.0)));}
}else{float d=abs(w.x-gp.x),m=gp.z;float g=bump((d-(1.05+m))/.3)+bump((d-(2.65+m))/.3);if(gp.y>.5)g+=bump((d-(4.75+m))/.3)+bump((d-(6.35+m))/.3);wr=g*(.35+.9*vn(w/vec2(2.0,8.0),vec2(240.0,60.0)));}
t-=wr*.15*far;

col*=1.0+t;col=mix(col,col*vec3(1.04,1.0,.95),c1*.6);
col=mix(col,vec3(lum)*.85,wetk*.15);
}else if(lum>.5&&lum<.86&&sat<.09&&hwf<.5){
vec2 tt=w/.6;float row=floor(tt.y);tt.x+=mod(row,2.0)*.5;vec2 ti=floor(tt),tf=fract(tt);vec2 e=min(tf,1.0-tf)*.6;
float jn=1.0-smoothstep(.005,.016,min(e.x,e.y));
float tn=h12(mod(ti,vec2(800.0)))-.5;
float t=tn*.08*mid+(c1-.5)*.16*far+(c2-.5)*.1*mid+(c3-.5)*.07*nr;
t+=(h12(mod(floor(w*20.0),vec2(9600.0)))-.5)*.07*nr;
t-=jn*.18*(1.0-smoothstep(6.0,35.0,dist));
col*=1.0+t;col=mix(col,col*vec3(.9,.95,.8),smoothstep(.55,.8,vn(w/4.0+vec2(2.0),vec2(120.0)))*.4*far);
}else if(sat<.1&&lum>.46&&lum<.64&&hwf>.5){
float c4=vn(w/.125,vec2(3840.0)),pb=h12(mod(floor(w*10.0),vec2(4800.0)));
float t=(c1-.5)*.2*far+(c3-.5)*.2*mid+(c4-.5)*.5*nr+(pb-.5)*.45*nr;
col*=1.0+t;
}else if(sat>.1&&lum<.7){
float green=step(col.r*1.03,col.g);
vec2 bw=vec2(.125,.5);float bl=vn(w/bw,vec2(3840.0,960.0));
float c5=vn(w/32.0+vec2(4.0),vec2(15.0));
float t=(c1-.5)*.34*far+(c2-.5)*.22*mid+(c3-.5)*.16*m5+(bl-.5)*.3*nr+(c5-.5)*.2*far;
col*=1.0+t;
col=mix(col,col*vec3(1.16,1.04,.62),smoothstep(.55,.75,vn(w/6.0+vec2(11.0),vec2(80.0)))*.55*far*green);
col=mix(col,col*vec3(.78,.9,.78),smoothstep(.6,.8,vn(w/5.0+vec2(1.0),vec2(96.0)))*.4*far*green);
float dirt=smoothstep(.72,.78,vn(w/3.0+vec2(17.0),vec2(160.0)));col=mix(col,col*vec3(.9,.8,.62)+vec3(.04,.02,0.),dirt*.55*mid);
vec2 fc=w*2.0;float fh=h12(mod(floor(fc),vec2(1920.0)));vec2 fo=vec2(h12(mod(floor(fc)+vec2(3.0),vec2(1920.0))),h12(mod(floor(fc)+vec2(8.0),vec2(1920.0))));
float fd2=length(fract(fc)-(.2+.6*fo));
vec3 fcol=fh>.985?vec3(.95,.93,.85):fh>.97?vec3(.95,.82,.2):vec3(.74,.5,.86);
float fl=step(.955,fh)*(1.0-smoothstep(.05,.095,fd2))*nr*green;col=mix(col,fcol,fl);
float cl=step(.85,fh)*step(fh,.93)*(1.0-smoothstep(.1,.2,fd2))*nr*green*.35;col=mix(col,col*vec3(.55,.85,.55),cl);
}else if(lum>.78&&col.b>col.r+.015){
float t=(c1-.5)*.07*far+(c2-.5)*.06*mid+(c3-.5)*.05*nr;
float g=h12(mod(floor(w*24.0),vec2(11520.0)));t+=step(.985,g)*.25*nr;
col*=1.0+t;col*=vec3(.99,1.0,1.01);
}
return clamp(col,0.0,1.0);}
float tap(vec2 o){vec3 e=texture2D(sm,vsh.xy+o*texel).rgb;return step(vsh.z,dot(e,vec3(1.0,1.0/255.0,1.0/65025.0)));}
void main(){vec4 q=texture2D(s,vt)*vc;if(q.a<cut)discard;if(gnd>.5&&q.a>.95)q.rgb=surf(q.rgb,vf);float m=clamp(vf/fd,0.0,1.0);m=pow(m,1.4);
if(add>0.5){gl_FragColor=vec4(q.rgb,q.a*(1.0-m*0.8));return;}
float sh=1.0;
if(shOn>0.5&&vs>0.001){vec2 e=abs(vsh.xy-0.5)*2.0;float edge=max(e.x,e.y);
if(edge<1.0){sh=(tap(vec2(-0.7,-0.3))+tap(vec2(0.3,-0.7))+tap(vec2(0.7,0.3))+tap(vec2(-0.3,0.7))+tap(vec2(0.0)))*0.2;sh=mix(sh,1.0,smoothstep(0.82,1.0,edge));}}
vec3 light=amb+sunc*vs*sh;
vec3 col=q.rgb*mix(light,vec3(1.0),clamp(vl,0.0,1.0));
float d=dark*(1.0-vl)*(1.0-headl*clamp(1.0-vf/45.0,0.0,1.0)*0.75);col=mix(col,vec3(0.02,0.03,0.10),d);
gl_FragColor=vec4(mix(col,fog,m*(1.0-vl*0.5)),q.a);}`, ['p', 't', 'c', 'lit', 'sf']);
  GL.useProgram(PRG);
  for (const n of ['p', 't', 'c', 'lit', 'sf']) { A[n] = GL.getAttribLocation(PRG, n); GL.enableVertexAttribArray(A[n]); }
  for (const n of ['k', 'fog', 'fd', 'dark', 'cut', 'add', 'headl', 'amb', 'sunc', 'shOn', 'texel', 'cw', 'gnd', 'hwf', 'wetk', 'gp', 'lr', 'lu', 'ld', 'org', 'rd', 's', 'sm']) U[n] = GL.getUniformLocation(PRG, n);
  GL.uniform1i(U.s, 0); GL.uniform1i(U.sm, 1);
  shadowInit(); GL.useProgram(PRG);
  VBO = GL.createBuffer();
  const w = document.createElement('canvas'); w.width = w.height = 4; const wx = w.getContext('2d'); wx.fillStyle = '#fff'; wx.fillRect(0, 0, 4, 4); WHITE = mkTex(w);
  GLOWT = tex('glow', 64, 64, () => { const gr = X.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); X.fillStyle = gr; X.fillRect(0, 0, 64, 64); });
}
/* вершина у координатах камери: праворуч, вгору, вперед */
function vtx(arr, p, u, v, c, a, lit) { arr.room(11); const f = arr.a, n = arr.n, dx = p[0] - CX, dy = p[1] - CY; f[n] = dx * COS - dy * SIN; f[n + 1] = p[2] - CZ; f[n + 2] = dx * SIN + dy * COS; f[n + 3] = u; f[n + 4] = v; f[n + 5] = c[0] / 255; f[n + 6] = c[1] / 255; f[n + 7] = c[2] / 255; f[n + 8] = a; f[n + 9] = lit; f[n + 10] = PSF; arr.n = n + 11; }
function bucket(m, key) { let a = m.get(key); if (!a) m.set(key, a = newBuf()); return a; }
const FULL = [[0, 1], [1, 1], [1, 0], [0, 0]];
/* наскільки грань повернута до сонця (0 — у тіні) */
function faceSun(P) {
  const a = P[0], b = P[1]; let nx = 0, ny = 0, nz = 0, L = 0;
  for (let k = 2; k < P.length && L < 1e-6; k++) { const c = P[k], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; nx = uy * vz - uz * vy; ny = uz * vx - ux * vz; nz = ux * vy - uy * vx; L = Math.hypot(nx, ny, nz); }
  if (L < 1e-9) return .7;
  if (nx * (CX - a[0]) + ny * (CY - a[1]) + nz * (CZ - a[2]) < 0) L = -L;
  const d = (nx * SUNW[0] + ny * SUNW[1] + nz * SUNW[2]) / L;
  return d > 0 ? Math.min(1, d * 3.2) * (.5 + .5 * d) : 0;
}
/* опуклий багатокутник; o: {tex, uv, a, lit, add} */
function poly(P, rgb, o) {
  o = o || {}; const t = o.tex || WHITE, al = o.a === undefined ? 1 : o.a; let arr;
  PSF = o.bb ? 2 : faceSun(P);
  if (o.add) { arr = newBuf(); glow_.push({ t, arr }); } else if (CASTONLY) arr = bucket(cast_, t); else if (al < 1) { arr = newBuf(); const m = P[0], d = Math.hypot(m[0] - CX, m[1] - CY); glass_.push({ t, arr, d }); } else arr = bucket(o.bb ? solidNo_ : solid_, t);
  for (let i = 1; i < P.length - 1; i++) for (const k of [0, i, i + 1]) vtx(arr, P[k], o.uv ? o.uv[k][0] : 0, o.uv ? o.uv[k][1] : 0, rgb, al, o.lit || 0);
}
const hex = {}; function col(c) { if (typeof c !== 'string') return c; let v = hex[c]; if (v) return v; if (c[0] === '#') { let s = c.slice(1); if (s.length === 3) s = s.replace(/./g, '$&$&'); v = [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16), 1]; } else { const n = c.match(/[\d.]+/g).map(Number); v = [n[0], n[1], n[2], n.length > 3 ? n[3] : 1]; } return hex[c] = v; }
/* земля та розмітка: малюються шарами (за висотою), тому не мерехтять */
function flat(P, c, o) {
  const z = P[0][2], q = col(c);
  if (z > .2) return poly(P, q, Object.assign({ a: q[3] === undefined ? 1 : q[3] }, o));
  const arr = bucket(ground_, Math.round(z * 1000)), al = q[3] === undefined ? 1 : q[3];
  PSF = GSF;
  for (let i = 1; i < P.length - 1; i++) for (const k of [0, i, i + 1]) vtx(arr, P[k], 0, 0, q, al, 0);
}
TY.push({ w: 2.3, l: 7.2, b: 1.1, t: 0, v: 12, twk: 1 });   /* 22 евакуатор з краном */
const rect = (x0, y0, x1, y1, c, z = 0) => flat([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c);
const mul = (c, s) => [c[0] * s, c[1] * s, c[2] * s];
/* коробка: 4 стіни і дах */
function box(cx, cy, yw, w, l, z0, z1, rgb, o) {
  z0 += ZO; z1 += ZO; if (z0 < 1.6 && z1 > .05) fpAdd(cx, cy, yw, w / 2, l / 2);
  if (typeof o !== 'object' || !o) o = {};
  const s = Math.sin(yw), c = Math.cos(yw), hw = w / 2, hl = l / 2;
  const C = (a, b) => [cx + c * a * hw + s * b * hl, cy - s * a * hw + c * b * hl];
  const Q = [C(-1, 1), C(1, 1), C(1, -1), C(-1, -1)], N = [[s, c], [c, -s], [-s, -c], [-c, s]];
  for (let n = 0; n < 4; n++) {
    const a = Q[n], b = Q[(n + 1) % 4], sh = .9 + .1 * (N[n][0] * .5 + N[n][1] * .8);
    poly([[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], mul(rgb, Math.min(1.05, sh)), o);
  }
  poly(Q.map(p => [p[0], p[1], z1]), mul(rgb, o.top || 1.08), o.a !== undefined ? { a: o.a } : { lit: o.lit });
}
/* конус / піраміда */
function cone(x, y, r, z0, z1, rgb, n = 7, turn = 0) {
  if (z0 < 1.6) fpAdd(x, y, 0, Math.min(r, 1) * .6, Math.min(r, 1) * .6);
  if (n > 4 && Math.abs(x - CX) + Math.abs(y - CY) > 75) n = 4;
  for (let k = 0; k < n; k++) { const a = turn + k * TAU / n, b = turn + (k + 1) * TAU / n, m = (a + b) / 2; poly([[x + Math.sin(a) * r, y + Math.cos(a) * r, z0], [x + Math.sin(b) * r, y + Math.cos(b) * r, z0], [x, y, z1]], mul(rgb, .78 + .22 * Math.cos(m - .6))); }
}
function cyl(x, y, r, z0, z1, rgb, n = 8, o) {
  if (z0 < 1.6) fpAdd(x, y, 0, r, r);
  const top = [];
  for (let k = 0; k < n; k++) { const a = k * TAU / n, b = (k + 1) * TAU / n, P = [x + Math.sin(a) * r, y + Math.cos(a) * r], Q = [x + Math.sin(b) * r, y + Math.cos(b) * r]; poly([[P[0], P[1], z0], [Q[0], Q[1], z0], [Q[0], Q[1], z1], [P[0], P[1], z1]], mul(rgb, .78 + .22 * Math.cos((a + b) / 2 - .6)), o); top.push([P[0], P[1], z1]); }
  poly(top, rgb, o);
}
/* двосхилий дах */
function gable(cx, cy, w, l, z0, hh, rgb, wall) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - l / 2, y1 = cy + l / 2, z1 = z0 + hh;
  poly([[x0, y0, z0], [x0, y1, z0], [cx, y1, z1], [cx, y0, z1]], mul(rgb, .82)); poly([[x1, y0, z0], [x1, y1, z0], [cx, y1, z1], [cx, y0, z1]], mul(rgb, 1.05));
  for (const y of [y0, y1]) poly([[x0, y, z0], [x1, y, z0], [cx, y, z1]], wall);
}
/* плоска картинка на стіні; n — напрямок, куди вона «дивиться» */
function decal(x, y, z, w, h, nx, ny, t, o) {
  const rx = -ny, ry = nx, a = [x - rx * w / 2, y - ry * w / 2], b = [x + rx * w / 2, y + ry * w / 2];
  poly([[a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], z + h], [a[0], a[1], z + h]], [255, 255, 255], Object.assign({ tex: t, uv: FULL }, o));
}
/* картинка, повернута до камери (знаки, люди) */
function sprite(wx, wy, z, w, h, t, o) {
  const hx = COS * w / 2, hy = -SIN * w / 2, add = o && o.add, al = o && o.a !== undefined ? o.a : 1;
  poly([[wx - hx, wy - hy, z], [wx + hx, wy + hy, z], [wx + hx, wy + hy, z + h], [wx - hx, wy - hy, z + h]], [255, 255, 255], Object.assign({ tex: t, uv: FULL, bb: add ? 0 : 1 }, o));
  if (!add && al >= 1 && CASTING && Math.abs(wx - CX) < 75 && Math.abs(wy - CY) < 75) {
    const sx = SUNSIDE[0] * w / 2, sy = SUNSIDE[1] * w / 2, was = CASTONLY; CASTONLY = true;
    poly([[wx - sx, wy - sy, z], [wx + sx, wy + sy, z], [wx + sx, wy + sy, z + h], [wx - sx, wy - sy, z + h]], [255, 255, 255], { tex: t, uv: FULL }); CASTONLY = was;
  }
}
function bill(wx, wy, wz, key, w, h, k, draw, o) {
  if ((wx - CX) * SIN + (wy - CY) * COS < -16) return;
  sprite(wx, wy, wz, w, h, tex(key, Math.ceil(w * k), Math.ceil(h * k), (pw, ph) => draw(pw / 2, ph - 2, k)), o);
}
function lamp3(x, y, z, r, rgb, a = .8) { sprite(x, y, z - r, r * 2, r * 2, GLOWT, { add: 1, a: 1 }); const q_ = glow_[glow_.length - 1].arr, g_ = q_.a; for (let i = 0; i < q_.n; i += 11) { g_[i + 5] = rgb[0] / 255; g_[i + 6] = rgb[1] / 255; g_[i + 7] = rgb[2] / 255; g_[i + 8] = a; } }

function circ(x, y, r, c) { X.fillStyle = c; X.beginPath(); X.arc(x, y, r, 0, 7); X.fill(); }
function txt(t, x, y, s, c) { X.fillStyle = c; X.font = 'bold ' + s + 'px sans-serif'; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText(t, x, y); }
function fitTxt(t, x, y, s, c, mw) { X.font = 'bold ' + s + 'px sans-serif'; while (X.measureText(t).width > mw && s > 6) { s--; X.font = 'bold ' + s + 'px sans-serif'; } txt(t, x, y, s, c); }
function tri(x, cy, r) { X.fillStyle = '#d00'; X.beginPath(); X.moveTo(x, cy - r * 1.1); X.lineTo(x + r * 1.15, cy + r * .9); X.lineTo(x - r * 1.15, cy + r * .9); X.fill(); X.fillStyle = '#fff'; X.beginPath(); X.moveTo(x, cy - r * .6); X.lineTo(x + r * .75, cy + r * .6); X.lineTo(x - r * .75, cy + r * .6); X.fill(); }
function sign(t, x, y, k) {
  const r = .42 * k, h = 2.4 * k; if (r < 1.5) return;
  X.fillStyle = '#888'; X.fillRect(x - r * .06, y - h, r * .12, h); const cy = y - h - r * .3;
  if (t.startsWith('limit')) { circ(x, cy, r, '#d00'); circ(x, cy, r * .72, '#fff'); txt(t.slice(5), x, cy, r * .85, '#000'); }
  else if (t === 'stop') { X.fillStyle = '#d00'; X.beginPath(); for (let q = 0; q < 8; q++) { const a = PI / 8 + q * PI / 4; X.lineTo(x + Math.cos(a) * r * 1.08, cy + Math.sin(a) * r * 1.08); } X.fill(); txt('STOP', x, cy, r * .6, '#fff'); }
  else if (t === 'yield') { X.fillStyle = '#d00'; X.beginPath(); X.moveTo(x - r * 1.1, cy - r * .85); X.lineTo(x + r * 1.1, cy - r * .85); X.lineTo(x, cy + r); X.fill(); X.fillStyle = '#fff'; X.beginPath(); X.moveTo(x - r * .6, cy - r * .5); X.lineTo(x + r * .6, cy - r * .5); X.lineTo(x, cy + r * .5); X.fill(); }
  else if (t === 'prio') { X.fillStyle = '#fff'; X.beginPath(); X.moveTo(x, cy - r * 1.3); X.lineTo(x + r * 1.3, cy); X.lineTo(x, cy + r * 1.3); X.lineTo(x - r * 1.3, cy); X.fill(); X.fillStyle = '#f5c400'; X.beginPath(); X.moveTo(x, cy - r); X.lineTo(x + r, cy); X.lineTo(x, cy + r); X.lineTo(x - r, cy); X.fill(); }
  else if (t === 'equal') { tri(x, cy, r); X.strokeStyle = '#000'; X.lineWidth = r * .16; X.beginPath(); X.moveTo(x - r * .4, cy - r * .1); X.lineTo(x + r * .4, cy + r * .6); X.moveTo(x + r * .4, cy - r * .1); X.lineTo(x - r * .4, cy + r * .6); X.stroke(); }
  else if (t === 'school') { tri(x, cy, r); txt('🚸', x, cy + r * .25, r * .8, '#000'); }
  else if (t === 'rail') { tri(x, cy, r); txt('🚆', x, cy + r * .25, r * .8, '#000'); }
  else if (t === 'cross') { X.fillStyle = '#1b5fd0'; X.fillRect(x - r, cy - r, r * 2, r * 2); X.fillStyle = '#fff'; X.beginPath(); X.moveTo(x - r * .75, cy + r * .75); X.lineTo(x + r * .75, cy + r * .75); X.lineTo(x, cy - r * .75); X.fill(); txt('🚶', x, cy + r * .2, r * .8, '#000'); }
  else if (t === 'nopark') { circ(x, cy, r, '#1b5fd0'); circ(x, cy, r * .85, '#d00'); circ(x, cy, r * .75, '#1b5fd0'); X.strokeStyle = '#d00'; X.lineWidth = r * .18; X.beginPath(); X.moveTo(x - r * .6, cy - r * .6); X.lineTo(x + r * .6, cy + r * .6); X.moveTo(x + r * .6, cy - r * .6); X.lineTo(x - r * .6, cy + r * .6); X.stroke(); }
  else if (t === 'parking') { X.fillStyle = '#1b5fd0'; X.fillRect(x - r, cy - r, r * 2, r * 2); txt('P', x, cy, r * 1.4, '#fff'); }
  else if (t === 'works') { tri(x, cy, r); txt('🚧', x, cy + r * .25, r * .8, '#000'); }
  else if (t === 'round') { circ(x, cy, r, '#1b5fd0'); txt('↺', x, cy, r * 1.4, '#fff'); }
  else if (t === 'bus' || t === 'tram') { X.fillStyle = '#1b5fd0'; X.fillRect(x - r, cy - r, r * 2, r * 2); txt(t === 'bus' ? '🚌' : '🚋', x, cy, r * 1.2, '#fff'); }
  else if (t === 'lanes') { X.fillStyle = '#1b5fd0'; X.fillRect(x - r * 1.15, cy - r * 1.3, r * 2.3, r * 2.6); X.strokeStyle = '#fff'; X.lineWidth = r * .16; X.lineCap = 'round'; for (const e of [-1, 1]) { const bx = x + e * r * .5; X.beginPath(); X.moveTo(bx, cy + r * 1.05); X.lineTo(bx, cy - r * .7); X.moveTo(bx - r * .28, cy - r * .42); X.lineTo(bx, cy - r * .8); X.lineTo(bx + r * .28, cy - r * .42); X.moveTo(bx, cy + r * .1); X.lineTo(bx + e * r * .45, cy - r * .3); X.stroke(); } }
  else if (t === 'yd' || t === 'yds') { X.fillStyle = '#d00'; X.beginPath(); X.moveTo(x - r * 1.1, cy - r * .85); X.lineTo(x + r * 1.1, cy - r * .85); X.lineTo(x, cy + r); X.fill(); X.fillStyle = '#fff'; X.beginPath(); X.moveTo(x - r * .6, cy - r * .5); X.lineTo(x + r * .6, cy - r * .5); X.lineTo(x, cy + r * .5); X.fill(); X.fillStyle = '#fff'; X.fillRect(x - r * .95, cy + r * 1.15, r * 1.9, r * .8); X.strokeStyle = '#000'; X.lineWidth = r * .06; X.strokeRect(x - r * .95, cy + r * 1.15, r * 1.9, r * .8); fitTxt(t === 'yds' ? 'STOP 150 м' : '150 м', x, cy + r * 1.57, r * .5, '#000', r * 1.75); }
  else if (t === 'station') { X.fillStyle = '#1b5fd0'; X.fillRect(x - r, cy - r, r * 2, r * 2); txt('⛽', x, cy, r * 1.2, '#fff'); }
}
function lightB(st, x, y, k) {
  const w = .22 * k, h = 3.4 * k; if (w < 1) return; X.fillStyle = '#555'; X.fillRect(x - w * .1, y - h, w * .2, h); X.fillStyle = '#111'; X.fillRect(x - w, y - h - w * 3.2, w * 2, w * 6);
  circ(x, y - h - w * 2.2, w * .7, st === 'r' ? '#f22' : '#400'); circ(x, y - h, w * .7, st === 'y' ? '#fd0' : '#440'); circ(x, y - h + w * 2.2, w * .7, st === 'g' ? '#2f4' : '#040');
}
function regB(st, x, y, k) {
  if (k < 8) return; X.strokeStyle = '#223a6a'; X.lineWidth = Math.max(2, .12 * k); X.beginPath(); X.moveTo(x - .12 * k, y); X.lineTo(x - .1 * k, y - .85 * k); X.moveTo(x + .12 * k, y); X.lineTo(x + .1 * k, y - .85 * k); X.stroke();
  X.fillStyle = '#eee'; X.fillRect(x - .22 * k, y - 1.5 * k, .44 * k, .7 * k); circ(x, y - 1.67 * k, .12 * k, '#e8b896');
  X.strokeStyle = '#eee'; X.lineWidth = Math.max(2, .09 * k); X.beginPath(); const sy = y - 1.42 * k;
  if (st === 'r') { X.moveTo(x - .22 * k, sy); X.lineTo(x - .9 * k, sy); X.moveTo(x + .22 * k, sy); X.lineTo(x + .9 * k, sy); }
  else if (st === 'y') { X.moveTo(x - .22 * k, sy); X.lineTo(x - .3 * k, y - .9 * k); X.moveTo(x + .22 * k, sy); X.lineTo(x + .35 * k, y - 2.3 * k); }
  else { X.moveTo(x - .22 * k, sy); X.lineTo(x - .28 * k, y - .85 * k); X.moveTo(x + .22 * k, sy); X.lineTo(x + .28 * k, y - .85 * k); }
  X.stroke();
}
function pedB(p, x, y, k) {
  const Hh = [1.75, 1.15, 1.6, .5, 1.7][p.k] * k; if (Hh < 5) return;
  if (p.k === 3) { const sw = Math.sin(p.ph * 2) * .1 * Hh; X.fillStyle = p.col; X.fillRect(x - .5 * Hh, y - .65 * Hh, Hh, .4 * Hh); circ(x + .5 * Hh, y - .75 * Hh, .22 * Hh, p.col); X.strokeStyle = p.col; X.lineWidth = Math.max(1, .08 * Hh); X.beginPath(); X.moveTo(x - .4 * Hh, y - .3 * Hh); X.lineTo(x - .4 * Hh + sw, y); X.moveTo(x + .4 * Hh, y - .3 * Hh); X.lineTo(x + .4 * Hh - sw, y); X.stroke(); return; }
  if (p.k === 4) { X.fillStyle = '#d98cb3'; X.fillRect(x + .25 * Hh, y - .45 * Hh, .35 * Hh, .3 * Hh); circ(x + .32 * Hh, y - .1 * Hh, .07 * Hh, '#222'); circ(x + .55 * Hh, y - .1 * Hh, .07 * Hh, '#222'); }
  if (p.hit) { X.fillStyle = p.col; X.fillRect(x - Hh * .4, y - .15 * Hh, Hh * .8, .15 * Hh); return; }
  const sw = Math.sin(p.ph) * .13 * Hh, hip = y - .5 * Hh, sh = y - .82 * Hh;
  X.lineWidth = Math.max(1.5, .09 * Hh); X.strokeStyle = '#2b3350'; X.beginPath(); X.moveTo(x - .05 * Hh, hip); X.lineTo(x - .05 * Hh + sw, y); X.moveTo(x + .05 * Hh, hip); X.lineTo(x + .05 * Hh - sw, y); X.stroke();
  X.fillStyle = p.col; X.fillRect(x - .13 * Hh, sh, .26 * Hh, hip - sh);
  X.strokeStyle = p.col; X.beginPath(); X.moveTo(x - .13 * Hh, sh + .03 * Hh); X.lineTo(x - .15 * Hh - sw * .8, hip); X.moveTo(x + .13 * Hh, sh + .03 * Hh); X.lineTo(x + .15 * Hh + sw * .8, hip); X.stroke();
  circ(x, y - .93 * Hh, .08 * Hh, '#e8b896'); if (p.k === 2) circ(x, y - .97 * Hh, .075 * Hh, '#bbb');
}
function cycB(c, x, y, k, ph) { if (TY[c.ty].sco) { X.strokeStyle = '#222'; X.lineWidth = Math.max(1.5, .07 * k); X.beginPath(); X.moveTo(x - .35 * k, y - .12 * k); X.lineTo(x + .3 * k, y - .12 * k); X.lineTo(x + .38 * k, y - 1.15 * k); X.stroke(); circ(x - .35 * k, y - .1 * k, .1 * k, '#111'); circ(x + .32 * k, y - .1 * k, .1 * k, '#111'); pedB({ k: 0, col: 'rgb(' + c.col + ')', ph: 0 }, x, y - .15 * k, k); return; } X.strokeStyle = '#222'; X.lineWidth = 2; X.beginPath(); X.ellipse(x, y - .35 * k, .07 * k, .35 * k, 0, 0, TAU); X.stroke(); pedB({ k: 0, col: c.col.length ? 'rgb(' + c.col + ')' : '#c33', ph }, x, y - .3 * k, k * .9); }
function camB(x, y, k) { const r = .4 * k; if (r < 1.5) return; X.fillStyle = '#777'; X.fillRect(x - r * .08, y - 3.2 * k, r * .16, 3.2 * k); X.fillStyle = '#ccc'; X.fillRect(x - r * 1.3, y - 3.2 * k - r, r * 2.6, r * 1.4); circ(x, y - 3.2 * k - r * .3, r * .45, '#112'); circ(x + r * .8, y - 3.2 * k - r * .6, r * .15, '#f33'); }
/* ---------- v12: кузови різних моделей ---------- */
function carBody(c, T, col, s, co, mini, wp) {
  const m = T.m, w = c.w, l = c.l, b = T.b, t = T.t, sd = ((c.col[0] * 7 + c.col[1] * 13 + c.col[2] * 3 + c.ty * 5) | 0) & 255;
  const lo = m === 'suv' ? .48 : m === 'sp' ? .27 : .35;
  const dr = m ? ({ ex: .1, sp: .06, cl: .08, hb: .04, wg: .04 }[m] || 0) : (c.ty === 0 || c.ty === 6 || c.ty === 7 ? .1 : c.ty === 1 ? .05 : 0);
  const near = !mini && Math.abs(c.x - CX) + Math.abs(c.y - CY) < 55;
  const bx = (d, lat, ww, ll, z0, z1, rgb) => wp ? warpBox(c, wp, d, lat, ww, ll, z0, z1, rgb) : box(c.x + s * d + co * lat, c.y + co * d - s * lat, c.h, ww, ll, z0, z1, rgb);
  const lost = c.lost || {}, dv = z => c.dz ? c.dz[z].v : 0;
  const glass = [70, 100, 130], dark = [26, 26, 30], silver = [172, 174, 180];
  const roofC = T.taxi || T.police || !t ? col : sd % 7 === 0 ? [28, 28, 32] : sd % 7 === 1 ? [232, 232, 232] : col;
  if (m === 'pk') {                                    /* кабіна + кузов-платформа */
    const fl = l * .58, bl = l - fl;
    bx(l / 2 - fl / 2, 0, w, fl, lo, b, col);
    bx(-l / 2 + bl / 2, 0, w * .92, bl, lo, b - .5, [38, 38, 42]);
    for (const e of [-1, 1]) bx(-l / 2 + bl / 2, e * (w / 2 - .05), .1, bl, lo, b - .02, col);
    bx(-l / 2 + .05, 0, w, .1, lo, b - .02, col);
  } else {
    bx(0, 0, w, l, lo, t ? b - dr : b, col);
    if (t && dr) bx(l * ((T.a + T.c) / 2 - .5), 0, w, l * (T.c - T.a + .1), b - dr, b, col);
  }
  const len = t ? l * (T.c - T.a) : 0, d0 = t ? l * ((T.a + T.c) / 2 - .5) : 0;
  if (t) {                                             /* скло + дах трохи коротший → «скошене» лобове */
    bx(d0, 0, w * .9, len, b, t, glass);
    bx(d0, 0, w * .92, len * .78, t - .07, t + .02, roofC);
    if (near && (m === 'suv' || m === 'wg' || m === 'mv')) for (const e of [-1, 1]) bx(d0, e * w * .38, .05, len * .8, t, t + .06, dark);
    if (near) for (const e of [-1, 1]) if (!lost['mirror' + e]) bx(l * (T.c - .5) - .15, e * (w / 2 + .1), .16, .12, b, b + .15, col);   /* дзеркала */
  }
  if (m === 'sp') { bx(-l / 2 + .22, 0, w * .96, .34, b + .2, b + .27, dark); for (const e of [-1, 1]) bx(-l / 2 + .22, e * w * .3, .06, .1, b - dr, b + .2, dark); }
  if (m === 'mini') {
    for (const e of [-1, 1]) bx(-.2, e * (w / 2 + .012), .03, l * .62, 1.3, 2, [58, 82, 108]);
    bx(l / 2 + .01, 0, w * .9, .04, 1.25, 2.1, glass); bx(-l / 2 - .01, 0, w * .8, .04, 1.4, 2, glass);
  }
  if (m === 'van') bx(l / 2 + .01, 0, w * .88, .04, 1.2, 1.95, glass);
  if (!(t === 0 && l > 7)) for (const [z, e] of [['F', 1], ['B', -1]]) if (dv(z) < 30 && !lost[z + 'bumper']) bx(e * (l / 2 - .02), 0, w * .98, .26, .3, .52, dark);   /* бампери (пошкоджений висить або відлетів) */
  if (near) {
    for (const sx of [-1, 1]) for (const sy of [-.62, .62]) bx(sy * l * .5, sx * (w * .5 + .13), .05, .42, .1, .5, silver);   /* диски */
    if (!(t === 0 && l > 7)) { bx(l / 2 + .005, 0, w * .34, .03, .55, .75, dark); if (dv('F') < 30) bx(l / 2 + .13, 0, .5, .02, .36, .5, [236, 236, 228]); if (dv('B') < 30) bx(-l / 2 - .13, 0, .5, .02, .38, .52, [236, 236, 228]); }   /* решітка і номери */
  }
}
function carItems(c, mini) {
  if (c.twk) { towItems(c, mini); return; }
  ZO = c.zo || 0; carItems0(c, mini); if (c.kind && !mini) wreckExtras(c); ZO = 0;
}
function carItems0(c, mini) {
  const T = TY[c.ty], s = Math.sin(c.h), co = Math.cos(c.h);
  let col = c.col; if (T.sbus) col = [245, 200, 20]; if (T.taxi) col = [235, 200, 30]; if (T.police) col = [235, 235, 240]; if (T.amb) col = [245, 245, 245];
  if (!mini && !CASTONLY && Math.abs(c.x - CX) + Math.abs(c.y - CY) < 110 && !ZO) { blob(c.x, c.y, c.h, c.w * 1.34, c.l * 1.14, .17); blob(c.x, c.y, c.h, c.w * 1.06, c.l * .99, .26); }
  if (!mini) for (const sx of [-1, 1]) for (const sy of [-.62, .62]) box(c.x + co * sx * c.w * .5 + s * sy * c.l * .5, c.y - s * sx * c.w * .5 + co * sy * c.l * .5, c.h, .28, .75, 0, .6, [12, 12, 14]);
  box(c.x, c.y, c.h, c.w * .8, c.l * .9, .15, .45, [20, 20, 22]);
  const hurtLook = c.dz && !CASTONLY && dzMax(c) >= 3 && Math.hypot(c.x - CX, c.y - CY) < (mini ? 35 : 95);
  const wp = hurtLook ? warpFor(c, T) : null; if (wp && !c.lost) c.lost = {};
  carBody(c, T, col, s, co, mini, wp);
  if (wp) damageOverlay(c, T, col, wp);
  if (!mini && (T.police || T.taxi)) for (const e of [-1, 1]) box(c.x + co * e * (c.w / 2 + .012), c.y - s * e * (c.w / 2 + .012), c.h, .03, c.l * .72, .52, .78, T.police ? [30, 70, 200] : [20, 20, 20]);
  if (T.taxi) box(c.x, c.y, c.h, .5, .3, T.t, T.t + .2, [250, 250, 200]);
  if (T.police) box(c.x, c.y, c.h, .7, .25, T.t, T.t + .18, [30, 80, 230]);
  if (T.amb) { box(c.x, c.y, c.h, c.w * 1.02, c.l * .5, 1, 1.3, [220, 30, 30]); const bl = (S.time * 6 | 0) % 2; box(c.x, c.y, c.h, 1.2, .35, T.b, T.b + .2, bl ? [255, 40, 40] : [40, 80, 255]); }
  if (T.sbus && c.stp > 0) { const bl = (S.time * 4 | 0) % 2; box(c.x, c.y, c.h, 1.8, .3, T.b, T.b + .25, bl ? [255, 150, 0] : [110, 60, 0]); }
  if (T.t === 0 && T.l > 7) box(c.x + s * c.l * .5, c.y + co * c.l * .5, c.h, c.w * .9, .06, 1.2, T.b - .3, [70, 90, 110]);
  if (T.t === 0 && !T.cyc && !mini) for (const e of [-1, 1]) if (T.l > 7 && !T.amb) box(c.x + co * e * c.w * .505, c.y - s * e * c.w * .505, c.h, .04, c.l * .8, 1.7, T.b - .35, [70, 90, 110]);
  if (T.sbus && !mini) { const ex = c.x - s * (c.l / 2 + .08), ey = c.y - co * (c.l / 2 + .08); decal(ex, ey, 1.25, 2.1, 1.7, -s, -co, tex('sbus', 256, 208, () => { X.fillStyle = '#f5c814'; X.fillRect(0, 0, 256, 208); tri(128, 70, 56); txt('🚸', 128, 84, 44, '#000'); X.fillStyle = '#111'; X.fillRect(4, 146, 248, 52); fitTxt('ШКІЛЬНИЙ АВТОБУС', 128, 173, 30, '#ffd83f', 236); })); }
  /* фари: ціла, тріснута (легкий удар) або розбита */
  for (const sy of [1, -1]) for (const sx of [-1, 1]) {
    const q = c.dz ? c.dz[sy > 0 ? 'F' : 'B'] : null, sev = q ? q.v * (1 + .5 * q.k * sx) : 0, front = sy > 0;
    const v = wp ? wp(c.l / 2 * sy, sx * c.w * .38, .62) : [c.l / 2 * sy, sx * c.w * .38, .62];
    const px = c.x + s * (v[0] + sy * .02) + co * v[1], py = c.y + co * (v[0] + sy * .02) - s * v[1], lz = v[2] - .62;
    if (sev >= 36) { box(px, py, c.h, .35, .12, .5 + lz, .75 + lz, [24, 22, 24]); box(px + s * sy * .02, py + co * sy * .02, c.h, .12, .12, .55 + lz, .68 + lz, [165, 170, 175]); continue; }
    const fl_ = front && c.hiOn; box(px, py, c.h, .35, .12, .5 + lz, .75 + lz, front ? (fl_ ? [255, 255, 255] : [255, 250, 200]) : (c.brake ? [255, 40, 40] : [150, 20, 20]));
    if (sev >= 6 && !mini) for (const [x0, z0, x1, z1] of [[-.15, .52, .13, .73], [-.02, .62, .16, .55], [-.02, .62, -.14, .74]]) { const P = (u, zz, o) => [px + co * u + s * sy * (.065), py - s * u + co * sy * (.065), zz + lz + o + ZO]; poly([P(x0, z0, 0), P(x1, z1, 0), P(x1, z1, .018), P(x0, z0, .018)], [30, 32, 40], { lit: .3 }); }
    if (!mini && !ZO && (nightV > .2 || foggy() || fl_)) lamp3(px + s * sy * .15, py + co * sy * .15, .65 + lz, front ? (fl_ ? 2.4 : .9) : c.brake ? .8 : .45, front ? [255, 245, 200] : [255, 40, 40], fl_ ? 1 : .75);
  }
  if ((c.bl || c.hz) && !T.cyc && (S.time * 2.2 | 0) % 2) { for (const sx of c.hz ? [-1, 1] : [c.bl === 'R' ? 1 : -1]) for (const sy of [1, -1]) { const px = c.x + s * c.l / 2 * sy * .98 + co * sx * c.w * .47, py = c.y + co * c.l / 2 * sy * .98 - s * sx * c.w * .47; box(px, py, c.h, .22, .16, .5, .72, [255, 160, 20]); if (!mini && !ZO && nightV > .2) lamp3(px, py, .62, .45, [255, 150, 20], .7); } }
}

/* ===================== v18: пошкодження по зонах і зім'ятий кузов ===================== */
/* c.dz — чотири зони: F (перед), B (зад), L і R (боки). v: 0..100; k: зміщення удару
   (для F/B — вбік від -1 ліво до 1 право; для L/R — уздовж кузова від -1 зад до 1 перед).
   Ступені: легка (< 30) — подряпини й тріснута фара; середня (30–59) — вм'ятини й обвислий бампер;
   сильна (60+) — зім'ятий кузов, вибиті стекла, деталі відлітають. */
const ZK = ['F', 'B', 'L', 'R'], DEBRIS = [], STATDM = new Map();
const newDz = () => ({ F: { v: 0, k: 0 }, B: { v: 0, k: 0 }, L: { v: 0, k: 0 }, R: { v: 0, k: 0 } });
const clamp1 = q => Math.max(-1, Math.min(1, q));
const dzMax = c => c.dz ? Math.max(c.dz.F.v, c.dz.B.v, c.dz.L.v, c.dz.R.v) : 0;
/* точка у світі → зона кузова авто a */
function zoneOf(a, x, y) {
  const s = Math.sin(a.h), co = Math.cos(a.h), dx = x - a.x, dy = y - a.y, f = (dx * s + dy * co) / (a.l / 2), r = (dx * co - dy * s) / (a.w / 2);
  if (Math.abs(f) >= Math.abs(r) * .9) return { z: f >= 0 ? 'F' : 'B', k: clamp1(r) };
  return { z: r >= 0 ? 'R' : 'L', k: clamp1(f) };
}
function outline(a) {
  const s = Math.sin(a.h), co = Math.cos(a.h), P = [];
  for (let i = -4; i <= 4; i++) for (const e of [-1, 1]) P.push([e * a.w / 2, i / 4 * a.l / 2], [i / 4 * a.w / 2, e * a.l / 2]);
  return P.map(([r, f]) => [a.x + co * r + s * f, a.y - s * r + co * f]);
}
/* куди саме авто a вдарилося об прямокутник b: середнє тих точок контуру a, що найглибше біля b */
function contactZone(a, b) {
  const s = Math.sin(b.h || 0), co = Math.cos(b.h || 0);
  const sc_ = outline(a).map(p => { const dx = p[0] - b.x, dy = p[1] - b.y; return { p, d: Math.hypot(Math.max(0, Math.abs(dx * co - dy * s) - (b.w || 1) / 2), Math.max(0, Math.abs(dx * s + dy * co) - (b.l || 1) / 2)) }; });
  const m = Math.min(...sc_.map(q => q.d)), near_ = sc_.filter(q => q.d <= m + .2);
  return zoneOf(a, near_.reduce((t, q) => t + q.p[0], 0) / near_.length, near_.reduce((t, q) => t + q.p[1], 0) / near_.length);
}
/* які точки контуру гравця опинилися в стіні */
function wallZone() {
  const me = PL(), P = outline(me).filter(p => solidAt(p[0], p[1]));
  if (!P.length) return null;
  return zoneOf(me, P.reduce((t, p) => t + p[0], 0) / P.length, P.reduce((t, p) => t + p[1], 0) / P.length);
}
/* додає удар у зону; деталі, що не витримали, відлітають */
function addDamage(c, hz, amount, quiet) {
  if (c.cyc || amount <= 0) return;
  if (!c.dz) c.dz = newDz(); if (!c.lost) c.lost = {}; if (!c.dn) c.dn = (Math.random() * 997 | 0) + 1;
  const q = c.dz[hz.z], old = q.v;
  q.k = old + amount > 0 ? clamp1((q.k * old + hz.k * amount) / (old + amount)) : hz.k; q.v = Math.min(100, old + amount);
  shed(c, hz.z, quiet);
}
function shed(c, z, quiet) {
  const q = c.dz[z], T = TY[c.ty] || TY[0], car = !(T.t === 0 && c.l > 7), L = c.l / 2, W = c.w / 2;
  const drop = (key, type, f, r, zz, out) => { if (c.lost[key]) return; c.lost[key] = true; flyPart(c, type, f, r, zz, out, quiet); };
  if (z === 'F' || z === 'B') {
    const e = z === 'F' ? 1 : -1;
    if (q.v >= 60 && car) drop(z + 'bumper', 'bumper', e * (L - .05), 0, .42, [e, 0]);
    if (q.v >= 76 && car) { const side = q.k >= 0 ? 1 : -1; drop(z + 'fender' + side, 'fender', e * (L - .6), side * W, .75, [e * .4, side]); }
    if (z === 'F' && q.v >= 52 && Math.abs(q.k) > .3 && T.t) { const side = q.k >= 0 ? 1 : -1; drop('mirror' + side, 'mirror', c.l * ((T.c || .7) - .5) - .15, side * (W + .1), 1.05, [.3, side]); }
  } else {
    const side = z === 'R' ? 1 : -1;
    if (q.v >= 42 && q.k > -.15 && T.t) drop('mirror' + side, 'mirror', c.l * ((T.c || .7) - .5) - .15, side * (W + .1), 1.05, [.2, side]);
    if (q.v >= 72 && car) { const e = q.k >= 0 ? 1 : -1; drop(z + 'fender' + e, 'fender', e * (L - .6), side * W, .75, [e * .3, side]); }
  }
}
function flyPart(c, type, f, r, z, out, quiet) {
  const s = Math.sin(c.h), co = Math.cos(c.h), x = c.x + s * f + co * r, y = c.y + co * f - s * r, ox = s * out[0] + co * out[1], oy = co * out[0] - s * out[1], sp = quiet ? 0 : 2 + Math.random() * 2.5;
  const col_ = c.col || [150, 150, 150];
  const p = { type, x, y, z, h: c.h + (Math.random() - .5), vx: ox * sp + rnd(-.8, .8), vy: oy * sp + rnd(-.8, .8), vz: quiet ? 0 : 2 + Math.random() * 2, vh: quiet ? 0 : rnd(-7, 7), roll: 0, vr: quiet ? 0 : rnd(6, 11), w: type === 'bumper' ? c.w * .96 : type === 'fender' ? .95 : .22, l: type === 'bumper' ? .24 : type === 'fender' ? .55 : .14, col: type === 'fender' ? col_ : type === 'bumper' ? mul(col_, .55) : [30, 30, 34], born: S.time };
  if (quiet) { p.x += ox * rnd(.5, 1.6) + rnd(-.4, .4); p.y += oy * rnd(.5, 1.6) + rnd(-.4, .4); p.z = .05; p.rest = true; }
  DEBRIS.push(p); if (DEBRIS.length > 40) DEBRIS.shift();
}
function debrisStep(dt) {
  for (let n = DEBRIS.length - 1; n >= 0; n--) {
    const p = DEBRIS[n], d = Math.hypot(p.x - S.x, p.y - S.y);
    if (d > 300 || S.time - p.born > 90 && unseen(p.x, p.y)) { DEBRIS.splice(n, 1); continue; }
    if (p.rest) continue;
    p.vz -= 9.8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.h += p.vh * dt; p.roll += p.vr * dt;
    if (p.z <= .05) { p.z = .05; if (Math.abs(p.vz) > 1.2) { p.vz = -p.vz * .35; p.vr *= .5; } else p.vz = 0; const k = Math.max(0, 1 - dt * 5); p.vx *= k; p.vy *= k; p.vh *= k; if (!p.vz && Math.hypot(p.vx, p.vy) < .15) { p.rest = true; p.roll = 0; } }
  }
}
function debrisDraw(mini) {
  for (const p of DEBRIS) {
    if (Math.hypot(p.x - CX, p.y - CY) > (mini ? 40 : 120)) continue;
    const th = p.type === 'mirror' ? .14 : p.type === 'fender' ? .07 : .16, up_ = p.rest ? 0 : Math.abs(Math.sin(p.roll)) * p.l;
    box(p.x, p.y, p.h, p.w, p.l, p.z, p.z + th + up_ * .6, p.col);
    if (p.type === 'mirror') box(p.x, p.y, p.h, p.w * .8, p.l * .7, p.z + th + up_ * .6, p.z + th + up_ * .6 + .015, [150, 185, 210]);
    if (p.type === 'bumper') box(p.x + Math.sin(p.h) * .13, p.y + Math.cos(p.h) * .13, p.h, p.w * .35, .03, p.z + .02, p.z + .1, [232, 232, 224]);
  }
}
/* аварія без видимого зіткнення (поставлена сценою): деталі вже лежать поруч */
function sceneDamage(c, z, v, k) { c.dz = newDz(); c.lost = {}; addDamage(c, { z, k }, v, true); c.dmg = v; if (z === 'F') c.hood = false; }

/* ---- деформація: точка в координатах кузова (f уперед, r праворуч, z угору) ---- */
function warpFor(c, T, cab) {
  const D = c.dz, L = c.l / 2, W = c.w / 2, dn = c.dn || 1, beltZ = T.t ? T.b : Math.min(T.b, 1.4);
  const sev = v => Math.max(0, (v - 20) / 80);
  const kF = sev(D.F.v), kB = sev(D.B.v), kL = sev(D.L.v), kR = sev(D.R.v);
  const nz = (f, r, z, q) => hs0(Math.round(f * 3.1) + dn, Math.round(r * 2.7) + Math.round(z * 5.3) * 17, q) - .5;
  return (f, r, z) => {
    let F = f, R = r, Z = z, fold = 0;
    for (const [k, e, off] of [[kF, 1, D.F.k], [kB, -1, D.B.k]]) {
      if (!k) continue;
      const zone = Math.max(1, c.l * .34), t = Math.max(0, Math.min(1.1, (f * e - (L - zone)) / zone)); if (!t) continue;
      const skew = Math.max(.3, 1 + off * clamp1(r / W) * .85), depth = Math.min(1.25, c.l * .25) * k;
      F -= e * depth * Math.pow(t, 1.25) * skew * (z > beltZ + .1 ? .55 : 1);                     /* ніс / корма коротшають, кут перекошується */
      const hump = Math.sin(PI * Math.max(0, Math.min(1, (f * e - (L - zone * 1.05)) / (zone * .85))));   /* капот / багажник вигинається «будиночком» */
      if (z > beltZ - .22 && z < beltZ + .2) Z += k * (cab ? .2 : .42) * hump * (1 - .35 * Math.abs(r / W - off));
      Z -= k * .2 * t * t * Math.max(0, off * r / W) * (z > .4 ? 1 : .3);
      R *= 1 - k * .14 * t;
      F += nz(f, r, z, 3) * .22 * k * t; Z += nz(f, r, z, 5) * .13 * k * t * (z > .35 ? 1 : 0); R += nz(f, r, z, 7) * .1 * k * t; fold += k * t;
    }
    for (const [k, e, pos] of [[kL, -1, D.L.k], [kR, 1, D.R.k]]) {
      if (!k) continue;
      const side = r * e / W; if (side <= .05) continue;
      const along = Math.exp(-Math.pow((f - pos * L * .8) / Math.max(.75, c.l * .23), 2)), high = z > beltZ + .12 ? .45 : z < .3 ? .4 : 1;
      R -= e * Math.min(.62, c.w * .34) * k * along * Math.min(1, side) * high * (.85 + nz(f, r, z, 11) * .5);   /* двері вдавлені */
      if (z > beltZ + .2) Z -= k * .2 * along * Math.min(1, side);                                 /* дах просів */
      F += nz(f, r, z, 13) * .16 * k * along; Z += nz(f, r, z, 17) * .1 * k * along * (z > .35 ? 1 : 0); fold += k * along * Math.min(1, side);
    }
    return [F, R, Z, Math.min(1, fold)];
  };
}
/* прямокутна деталь кузова, поділена на дрібні шматки, щоб вона могла зім'ятися */
function warpBox(c, wp, d, lat, ww, ll, z0, z1, rgb) {
  const s = Math.sin(c.h), co = Math.cos(c.h), nl = Math.max(1, Math.min(16, Math.ceil(ll / .32))), nw = Math.max(1, Math.min(6, Math.ceil(ww / .36))), nh = z1 - z0 > .3 ? 2 : 1;
  const V = (u, v, h) => { const f = d - ll / 2 + ll * u / nl, r = lat - ww / 2 + ww * v / nw, z = z0 + (z1 - z0) * h / nh, q = wp(f, r, z); return { p: [c.x + s * q[0] + co * q[1], c.y + co * q[0] - s * q[1], q[2] + ZO], k: q[3], n: q[3] ? hs0(u * 7 + h * 3, v * 11 + h, (c.dn || 1) + (d * 10 | 0)) : .5 }; };
  const quad = (A_, B_, C_, D_, base) => { const k = (A_.k + B_.k + C_.k + D_.k) / 4, sh = base * (1 + (A_.n - .5) * .55 * Math.min(1, k * 1.6) - .12 * k); poly([A_.p, B_.p, C_.p, D_.p], mul(rgb, Math.min(1.12, sh))); };
  const face = n => .9 + .1 * (n[0] * .5 + n[1] * .8);
  for (const [v, sg] of [[0, -1], [nw, 1]]) { const sh = face([co * sg, -s * sg]); for (let u = 0; u < nl; u++) for (let h = 0; h < nh; h++) quad(V(u, v, h), V(u + 1, v, h), V(u + 1, v, h + 1), V(u, v, h + 1), sh); }
  for (const [u, sg] of [[0, -1], [nl, 1]]) { const sh = face([s * sg, co * sg]); for (let v = 0; v < nw; v++) for (let h = 0; h < nh; h++) quad(V(u, v, h), V(u, v + 1, h), V(u, v + 1, h + 1), V(u, v, h + 1), sh); }
  for (let u = 0; u < nl; u++) for (let v = 0; v < nw; v++) quad(V(u, v, nh), V(u + 1, v, nh), V(u + 1, v + 1, nh), V(u, v + 1, nh), 1.08);
}
/* тонка смужка на поверхні (подряпина, тріщина): точки задані в координатах кузова */
function stripe(c, wp, a, b, th, ax, rgb) {
  const s = Math.sin(c.h), co = Math.cos(c.h), seg = 4;
  const P = (t, o) => { const q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; q[ax] += o; const w_ = wp(q[0], q[1], q[2]); return [c.x + s * w_[0] + co * w_[1], c.y + co * w_[0] - s * w_[1], w_[2] + ZO]; };
  for (let n = 0; n < seg; n++) poly([P(n / seg, 0), P((n + 1) / seg, 0), P((n + 1) / seg, th), P(n / seg, th)], rgb, { lit: .15 });
}
/* розбите скло на грані: at(u, v) перетворює координати грані (-1..1) у координати кузова */
function glassCracks(c, wp, at, ax, su, sv, level, seed) {
  const cu = (hs0(seed, 1, c.dn) - .5) * 1.1, cv_ = (hs0(seed, 2, c.dn) - .5) * .9, white = [226, 240, 250];
  if (level > 1) {                                            /* скло вибите: темна рвана діра з гострими краями */
    const n = 10, ring_ = k => Array.from({ length: n }, (_, i) => { const a = i * TAU / n, rr = k * (.6 + hs0(i, seed, c.dn) * .55); const q = wp(...at(Math.max(-1, Math.min(1, cu * .4 + Math.cos(a) * rr)), Math.max(-1, Math.min(1, cv_ * .3 + Math.sin(a) * rr)))); const s = Math.sin(c.h), co = Math.cos(c.h); return [c.x + s * q[0] + co * q[1], c.y + co * q[0] - s * q[1], q[2] + ZO]; });
    poly(ring_(.78), [14, 16, 20]);
  }
  const rays = level > 1 ? 9 : 7;
  for (let i = 0; i < rays; i++) {
    const a = i * TAU / rays + hs0(i, seed, 5), r0 = level > 1 ? .62 : 0, r1 = r0 + .35 + hs0(i, seed, 7) * .6;
    const A_ = at(clamp1(cu + Math.cos(a) * r0), clamp1(cv_ + Math.sin(a) * r0)), M_ = at(clamp1(cu + Math.cos(a + .22) * (r0 + r1) / 2), clamp1(cv_ + Math.sin(a + .22) * (r0 + r1) / 2)), B_ = at(clamp1(cu + Math.cos(a) * r1), clamp1(cv_ + Math.sin(a) * r1));
    stripe(c, wp, A_, M_, .022, ax, white); stripe(c, wp, M_, B_, .018, ax, white);
    if (i % 2) stripe(c, wp, M_, at(clamp1(cu + Math.cos(a + .75) * r1 * .8), clamp1(cv_ + Math.sin(a + .75) * r1 * .8)), .016, ax, white);
  }
}
/* усе, що малюється поверх кузова: стекла, подряпини, вм'ятини, обвислий бампер */
function damageOverlay(c, T, col, wp) {
  const D = c.dz, L = c.l / 2, W = c.w / 2, b = T.b, t = T.t, car = !(t === 0 && c.l > 7), dn = c.dn || 1;
  /* стекла */
  const side = k => D[k].v >= 40 ? (D[k].v >= 62 ? 2 : 1) : 0;
  const fl = D.F.v >= 42 ? (D.F.v >= 62 ? 2 : 1) : Math.max(D.L.v, D.R.v) >= 55 ? 1 : 0, bl = side('B');
  if (t) {
    const len = c.l * (T.c - T.a), d0 = c.l * ((T.a + T.c) / 2 - .5), zm = (b + t) / 2, hh = (t - b) / 2 - .04, hw = c.w * .43;
    if (fl) glassCracks(c, wp, (u, v) => [d0 + len / 2 + .025, u * hw, zm + v * hh], 2, hw, hh, fl, 21);
    if (bl) glassCracks(c, wp, (u, v) => [d0 - len / 2 - .025, u * hw, zm + v * hh], 2, hw, hh, bl, 31);
    for (const [k, e] of [['L', -1], ['R', 1]]) if (side(k)) glassCracks(c, wp, (u, v) => [d0 + D[k].k * len * .2 + u * len * .36, e * (c.w * .46 + .025), zm + v * hh], 2, len * .36, hh, side(k), 41 + e);
  } else {
    if (fl) glassCracks(c, wp, (u, v) => [L + .06, u * W * .82, 1.55 + v * .32], 2, W * .8, .32, fl, 21);
    for (const [k, e] of [['L', -1], ['R', 1]]) if (side(k)) glassCracks(c, wp, (u, v) => [D[k].k * L * .5 + u * c.l * .2, e * (W + .05), Math.min(b - .65, 1.75) + v * .3], 2, c.l * .2, .3, side(k), 41 + e);
  }
  /* подряпини (з легкого ступеня) і темні вм'ятини (з середнього) */
  for (const [z, q] of Object.entries(D)) {
    if (q.v < 3) continue;
    const n = 3 + (q.v / 16 | 0), light = [214, 216, 220], bare = [78, 80, 86];
    for (let i = 0; i < n; i++) {
      const a = hs0(dn, i, 61), bb = hs0(dn, i, 67), zz = .45 + hs0(dn, i, 71) * Math.max(.2, b - .62), ln = .22 + hs0(dn, i, 73) * .55, cc = i % 3 === 2 ? bare : light;
      if (z === 'F' || z === 'B') {
        const e = z === 'F' ? 1 : -1, r = clamp1(q.k * .5 + (a - .5) * 1.3) * W * .9;
        if (i % 2) stripe(c, wp, [e * (L + .035), r - ln / 2, zz], [e * (L + .035), r + ln / 2, zz + (bb - .5) * .2], .028, 2, cc);
        else stripe(c, wp, [e * (L - .12), r, b + .022], [e * (L - .12 - ln), r + (bb - .5) * .35, b + .022], .03, 1, cc);
      } else {
        const e = z === 'R' ? 1 : -1, f = clamp1(q.k * .65 + (a - .5) * .7) * L * .85;
        stripe(c, wp, [f - ln * .7, e * (W + .03), zz], [f + ln * .7, e * (W + .03), zz + (bb - .5) * .16], .026, 2, cc);
      }
    }
    if (q.v >= 30) for (let i = 0; i < (q.v >= 60 ? 3 : 2); i++) {
      const a = hs0(dn, i, 81) - .5, zz = .5 + hs0(dn, i, 83) * Math.max(.1, b - .75), dk = mul(col, .38);
      if (z === 'F' || z === 'B') { const e = z === 'F' ? 1 : -1, r = clamp1(q.k * .55 + a) * W * .75; warpBox(c, wp, e * (L - .42 - i * .13), r, .2 + hs0(dn, i, 85) * .3, .07 + i * .03, b - .015, b + .012, dk); }
      else { const e = z === 'R' ? 1 : -1, f = clamp1(q.k * .65 + a * .5) * L * .8; warpBox(c, wp, f, e * (W + .006), .025, .35 + hs0(dn, i, 85) * .5, zz, zz + .07 + i * .02, dk); }
    }
  }
  /* бампер повис одним краєм (середній ступінь) */
  if (car) for (const [z, e] of [['F', 1], ['B', -1]]) {
    const hang = D[z].v >= 30 && !c.lost[z + 'bumper'];
    if (!hang) continue;
    const s = Math.sin(c.h), co = Math.cos(c.h), low = D[z].k >= 0 ? 1 : -1;
    const P = (r, zz, o) => { const q = wp(e * (L - .02), r, .42); const f = q[0] + e * (.1 + o); return [c.x + s * f + co * q[1], c.y + co * f - s * q[1], zz + ZO]; };
    const hi = -low * W * .96, lo_ = low * W * 1.04, dk = [26, 26, 30];
    poly([P(hi, .32, .04), P(lo_, .04, .24), P(lo_, .2, .24), P(hi, .54, .04)], dk);
    poly([P(hi, .54, .04), P(lo_, .2, .24), P(lo_, .2, .08), P(hi, .54, -.1)], mul(dk, 1.5));
  }
}
/* зім'ятий капот, який видно з водійського місця */
function cabHood() {
  if (S.view === 2 || !S.dz || S.dz.F.v < 28) return;
  const T = TY[S.car.ty] || TY[0], c = { x: S.x, y: S.y, h: S.h, l: S.car.l, w: S.car.w, dn: S.dn || 1, dz: S.dz, lost: S.lost || {} };
  const wp = warpFor(c, T, true), L = c.l / 2, from = S.view === 1 ? 2.25 : Math.max(.95, L - 1.35); if (L - from < .35) return;
  const col_ = S.car.col, top = Math.min(.95, S.car.ch - .27);
  warpBox(c, (f, r, z) => { const q = wp(f, r, T.b - (top - z)); q[2] -= T.b - top; return q; }, (from + L) / 2, 0, c.w * .96, L - from, top - .1, top, col_);
  /* злами металу: темні складки поперек капота */
  const fold = (f, r, z) => { const q = wp(f, r, T.b - (top - z)); q[2] -= T.b - top; return q; };
  for (let i = 0; i < 2 + (S.dz.F.v / 30 | 0); i++) { const f = L - .3 - i * .27 - hs0(c.dn, i, 99) * .1, r = clamp1(S.dz.F.k * .4 + (hs0(c.dn, i, 101) - .5) * .8) * c.w * .3, hl = .25 + hs0(c.dn, i, 103) * .35; stripe(c, fold, [f, r - hl, top + .018], [f + (hs0(c.dn, i, 105) - .5) * .35, r + hl, top + .018], .055, 0, mul(col_, .42)); }
  const lw = (f, r, z) => { const q = wp(f, r, T.b - (top - z)); q[2] -= T.b - top; return q; };
  for (let i = 0; i < 3 + (S.dz.F.v / 15 | 0); i++) { const r = clamp1(S.dz.F.k * .5 + hs0(c.dn, i, 91) - .5) * c.w * .42, f = L - .15 - hs0(c.dn, i, 93) * .8; stripe(c, lw, [f, r, top + .015], [f - .2 - hs0(c.dn, i, 95) * .4, r + (hs0(c.dn, i, 97) - .5) * .5, top + .015], .025, 1, i % 3 ? [215, 218, 224] : [60, 62, 68]); }
}
/* тріщини на лобовому склі з боку удару (вид із салону) */
function crackWeb(w, h, x, y, size, seed, power) {
  X.save(); X.lineCap = 'round';
  const rays = 7 + (power * 8 | 0), ends = [];
  for (let r = 0; r < rays; r++) {
    let a = r * TAU / rays + hs0(r, seed, 1) * .6, px = x, py = y; const pts = [[x, y]];
    for (let q = 0; q < 5; q++) { const d = size * (.12 + hs0(r, q, seed) * .2); a += (hs0(q, r, seed + 3) - .5) * .75; px += Math.cos(a) * d; py += Math.sin(a) * d; pts.push([px, py]); }
    ends.push(pts);
  }
  for (const [off, col_, wd] of [[1.2, 'rgba(20,30,45,.42)', 1.4], [0, 'rgba(236,246,255,.72)', 1]]) {
    X.strokeStyle = col_; X.lineWidth = wd; X.beginPath();
    for (const pts of ends) pts.forEach((p, n) => n ? X.lineTo(p[0] + off, p[1] + off) : X.moveTo(p[0] + off, p[1] + off));
    for (let ring_ = 1; ring_ <= 1 + (power * 3 | 0); ring_++) ends.forEach((pts, r) => { const a = pts[ring_], b = ends[(r + 1) % ends.length][ring_]; if (a && b && hs0(r, ring_, seed + 9) > .22) { X.moveTo(a[0] + off, a[1] + off); X.lineTo(b[0] + off, b[1] + off); } });
    X.stroke();
  }
  const g_ = X.createRadialGradient(x, y, 0, x, y, size * .18); g_.addColorStop(0, 'rgba(240,248,255,' + (.35 + power * .4) + ')'); g_.addColorStop(1, 'rgba(240,248,255,0)'); X.fillStyle = g_; X.beginPath(); X.arc(x, y, size * .18, 0, TAU); X.fill();
  X.restore();
}
function windshieldDamage(w, h) {
  if (S.view !== 0) return;
  const D = S.dz, seed = S.dn || 1; let any = false;
  if (D) {
    const spots = [['F', .5 + D.F.k * .32, .62, 28], ['L', .13, .5 - D.L.k * .12, 34], ['R', .87, .5 - D.R.k * .12, 34]];
    for (const [z, fx, fy, from] of spots) {
      const v = D[z].v; if (v < from) continue; any = true;
      const p = Math.min(1, (v - from) / (100 - from));
      crackWeb(w, h, w * fx, h * fy, h * (.13 + p * .27), seed + z.charCodeAt(0), p * .75);
      if (v >= 88) crackWeb(w, h, w * (fx + (fx > .5 ? -.12 : .12)), h * (fy - .25), h * .15, seed + 7 * z.charCodeAt(0), p * .6);
    }
  }
  if (S.br.glass && !any) crackWeb(w, h, w * .7, h * .33, h * .22, seed, .25);
}
/* тріснуте або вибите бокове дзеркало (власне авто) */
function mirrorDamage(which) {
  for (const [id, z] of [['mL', 'L'], ['mR', 'R']]) {
    if (!which.includes(z)) continue;
    const gone = S.lost && S.lost['mirror' + (z === 'L' ? -1 : 1)], v = S.dz ? S.dz[z].v : 0; if (!gone && v < 24) continue;
    const cv_ = $(id).getContext('2d'), keep = X; X = cv_;
    if (gone) { crackWeb(90, 70, 40, 34, 85, 5 + z.charCodeAt(0), 1); cv_.fillStyle = 'rgba(25,27,32,.78)'; cv_.beginPath(); [[0, 12], [26, 24], [40, 5], [58, 31], [90, 18], [90, 70], [52, 70], [38, 49], [20, 70], [0, 70]].forEach((p, n) => n ? cv_.lineTo(p[0], p[1]) : cv_.moveTo(p[0], p[1])); cv_.fill(); }
    else crackWeb(90, 70, z === 'L' ? 27 : 63, 28, 55, 11 + z.charCodeAt(0), Math.min(1, (v - 24) / 60));
    X = keep;
  }
}
/* власне авто: куди вдарилися, туди й пошкодження */
function ownHit(n, at) {
  if (!S.dz) { S.dz = newDz(); S.lost = {}; S.dn = (Math.random() * 997 | 0) + 1; }
  const hz = at || { z: S.speed >= -.2 ? 'F' : 'B', k: rnd(-.7, .7) };
  const body = { x: S.x, y: S.y, h: S.h, l: S.car.l, w: S.car.w, col: S.car.col, ty: S.car.ty, dz: S.dz, lost: S.lost, dn: S.dn };
  addDamage(body, hz, n * 2.2);
  if (S.dz[hz.z].v >= 42 && can('glz', .6)) glassSnd();
}
/* ремонт на СТО поступово вирівнює кузов */
function repairBody(k) {
  if (!S.dz) return;
  if (k <= .001) { S.dz = null; S.lost = {}; return; }
  for (const z of ZK) S.dz[z].v *= k;
  for (const key of Object.keys(S.lost)) { const z = 'FBLR'.includes(key[0]) ? key[0] : key.endsWith('-1') ? 'L' : 'R'; if (Math.max(S.dz[z].v, key.startsWith('mirror') ? S.dz.F.v : 0) < 30) delete S.lost[key]; }
}

/* ---------- спрайти ---------- */
const signB = (t, x, y) => bill(x, y, 0, 's_' + t, 1.4, 3.2, 80, (a, b, k) => sign(t, a, b, k));
function pedLightB(st, x, y, k) {                                      /* світлофор для пішоходів: червона фігурка / зелений крокуючий чоловічок */
  const w = .3 * k, h = 2.5 * k; if (w < 1) return;
  X.fillStyle = '#555'; X.fillRect(x - w * .12, y - h, w * .24, h); X.fillStyle = '#111'; X.fillRect(x - w, y - h - w * 3.4, w * 2, w * 3.4);
  const g = st === 'w', cy = y - h - w * 1.7; X.fillStyle = g ? '#1fe05a' : '#ff3030';
  circ(x, cy - w * .85, w * .26, X.fillStyle); X.fillRect(x - w * .25, cy - w * .5, w * .5, w * .9);
  if (g) { X.strokeStyle = X.fillStyle; X.lineWidth = Math.max(1, w * .16); X.beginPath(); X.moveTo(x - w * .1, cy + w * .4); X.lineTo(x - w * .4, cy + w * 1.2); X.moveTo(x + w * .1, cy + w * .4); X.lineTo(x + w * .4, cy + w * 1.2); X.stroke(); }
  else { X.fillRect(x - w * .3, cy + w * .35, w * .22, w * .85); X.fillRect(x + w * .08, cy + w * .35, w * .22, w * .85); X.fillRect(x - w * .6, cy - w * .4, w * .3, w * .22); X.fillRect(x + w * .3, cy - w * .4, w * .3, w * .22); }
}
function pedLightB3(st, x, y) {
  bill(x, y, 0, 'pl_' + st, .9, 3.2, 64, (a, b, k) => pedLightB(st, a, b, k), { lit: .8 });
  if (nightV > .3) lamp3(x, y, 2.5, .6, st === 'w' ? [40, 255, 80] : [255, 40, 40]);
}
function lightB3(st, x, y) {
  bill(x, y, 0, 'tl_' + st, .8, 4.3, 64, (a, b, k) => lightB(st, a, b, k), { lit: .8 });
  if (nightV > .3 && st) lamp3(x, y, st === 'r' ? 3.9 : st === 'y' ? 3.4 : 2.9, .9, st === 'r' ? [255, 40, 40] : st === 'y' ? [255, 210, 0] : [40, 255, 80]);
}
const regB3 = (st, x, y) => bill(x, y, 0, 'rg_' + st, 2.2, 2.5, 64, (a, b, k) => regB(st, a, b, k));
function pedB3(p, x, y, z = 0) {
  if (z < .1 && Math.abs(x - CX) + Math.abs(y - CY) < 55) blob(x, y, 0, p.k === 3 ? .7 : .62, p.k === 3 ? .9 : .62, .26);
  const ph = p.hit ? 0 : Math.floor((((p.ph || 0) % TAU) + TAU) % TAU / TAU * 8);
  bill(x, y, z, 'p_' + p.k + p.col + ph + (p.hit ? 'h' : ''), 2.6, 2, 60, (a, b, k) => pedB({ k: p.k, col: p.col, ph: ph * TAU / 8, hit: p.hit }, a, b, k));
}
function cycB3(c, x, y) {
  const sco = !!TY[c.ty].sco, cl = 'rgb(' + c.col + ')', ph = Math.floor(S.time * 6) % 8;
  bill(x, y, 0, 'cy_' + sco + cl + ph, 2, 2.3, 60, (a, b, k) => cycB({ ty: c.ty, col: c.col }, a, b, k, ph * TAU / 8));
}
const camB3 = (x, y) => bill(x, y, 0, 'cam', 1.2, 3.8, 60, (a, b, k) => camB(a, b, k));

/* ---------- фасади та вивіски ---------- */
function facade(style, night_) {
  if (style === 'flat') return tex('f_flat' + (night_ ? 'n' : ''), 256, 256, () => {
    X.fillStyle = night_ ? '#000' : '#ececea'; X.fillRect(0, 0, 256, 256);
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
      const x = a * 64, y = b * 64, balc = a % 2 === 1, on = hs(a, b, 7) > .55;
      if (night_) { if (on) { X.fillStyle = '#ffd98a'; X.fillRect(x + 15, y + 13, 34, balc ? 22 : 32); } continue; }
      X.fillStyle = 'rgba(0,0,0,.16)'; X.fillRect(x, y + 62, 64, 2);
      X.fillStyle = '#fff'; X.fillRect(x + 12, y + 10, 40, balc ? 46 : 38); X.fillStyle = on ? '#52769a' : '#3b5874'; X.fillRect(x + 15, y + 13, 34, balc ? 40 : 32); X.fillStyle = '#fff'; X.fillRect(x + 31, y + 13, 2, balc ? 40 : 32);
      if (balc) { X.fillStyle = 'rgba(0,0,0,.28)'; X.fillRect(x + 5, y + 58, 56, 5); X.fillStyle = '#b9bec4'; X.fillRect(x + 5, y + 36, 54, 22); X.fillStyle = '#8f969e'; for (let q = 0; q < 6; q++) X.fillRect(x + 9 + q * 9, y + 38, 3, 18); X.fillStyle = '#6d747c'; X.fillRect(x + 5, y + 34, 54, 3); }
    }
  }, true);
  return tex('f_' + style + (night_ ? 'n' : ''), 256, 256, () => {
    X.fillStyle = night_ ? '#000' : style === 'glass' ? '#cfe0ee' : style === 'brick' ? '#d9b4a0' : '#e6e6e2'; X.fillRect(0, 0, 256, 256);
    if (!night_ && style === 'brick') { X.strokeStyle = 'rgba(120,60,40,.35)'; X.lineWidth = 1; for (let y = 0; y < 256; y += 8) { X.beginPath(); X.moveTo(0, y); X.lineTo(256, y); X.stroke(); for (let x = (y / 8 % 2) * 8; x < 256; x += 16) { X.beginPath(); X.moveTo(x, y); X.lineTo(x, y + 8); X.stroke(); } } }
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
      const x = a * 64, y = b * 64, on = hs(a, b, style.length) > .55;
      if (night_) { if (on) { X.fillStyle = style === 'glass' ? '#8fb8d8' : '#ffd98a'; if (style === 'glass') X.fillRect(x + 4, y + 6, 56, 44); else X.fillRect(x + 16, y + 14, 32, 34); } continue; }
      if (style === 'glass') { const gr = X.createLinearGradient(x, y, x + 64, y + 64); gr.addColorStop(0, '#7fa9cc'); gr.addColorStop(1, '#3d5f80'); X.fillStyle = gr; X.fillRect(x + 3, y + 5, 58, 48); X.fillStyle = 'rgba(255,255,255,.25)'; X.fillRect(x + 31, y + 5, 2, 48); }
      else { X.fillStyle = '#fff'; X.fillRect(x + 13, y + 11, 38, 40); X.fillStyle = on ? '#4d6f8f' : '#3a5672'; X.fillRect(x + 16, y + 14, 32, 34); X.fillStyle = '#fff'; X.fillRect(x + 31, y + 14, 2, 34); X.fillStyle = 'rgba(0,0,0,.25)'; X.fillRect(x + 11, y + 51, 42, 3); if (style === 'panel') { X.fillStyle = 'rgba(0,0,0,.18)'; X.fillRect(x, y + 62, 64, 2); X.fillRect(x, y, 1, 64); } }
    }
  }, true);
}
/* будинок із вікнами; поверх 3 м, текстура = 4×4 вікна (12×12 м) */
function house(cx, cy, w, l, z0, z1, rgb, style) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - l / 2, y1 = cy + l / 2, far = Math.hypot(cx - CX, cy - CY) > 260;
  const F = [[[x0, y1], [x1, y1], [0, 1]], [[x1, y1], [x1, y0], [1, 0]], [[x1, y0], [x0, y0], [0, -1]], [[x0, y0], [x0, y1], [-1, 0]]];
  for (const [a, b, n] of F) {
    const seen = (CX - (a[0] + b[0]) / 2) * n[0] + (CY - (a[1] + b[1]) / 2) * n[1] > 0;
    if (!seen && far) continue;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), P = [[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], U_ = Math.round(len / 3) / 4, V = Math.round((z1 - z0) / 3) / 4, uv = [[0, V], [U_, V], [U_, 0], [0, 0]];
    poly(P, mul(rgb, .92 + .08 * (n[0] * .5 + n[1] * .8)), { tex: facade(style), uv });
    if (nightV > .25 && !far && seen) poly(P.map(p => [p[0] + n[0] * .04, p[1] + n[1] * .04, p[2]]), [255, 255, 255], { tex: facade(style, true), uv, add: 1, a: nightV });
  }
  poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [95, 98, 105]);
  if (z1 > 18) { box(cx - w / 5, cy, 0, w / 5, l / 4, z1, z1 + 2, [120, 122, 128]); box(cx + w / 4, cy + l / 5, 0, .3, .3, z1, z1 + 5, [80, 80, 85]); }
  else box(cx, cy, 0, w + .5, l + .5, z1, z1 + .35, mul(rgb, .75));
}
const SHOPS = [['🥐 СМАКОТА', '#a8552a'], ['✚ АПТЕКА «ЖИВИЦЯ»', '#17805a'], ['☕ КАВА Й КРИХТА', '#5a3825'], ['🛒 ПРОДУКТИ «КОШИК»', '#c0392b'], ['🌷 КВІТИ «ЛІЛЕЯ»', '#b03a80'], ['📚 КНИЖКОВА СОВА', '#2e4a8a'], ['🔌 ТЕХНОВИР', '#1f2a36'], ['👗 МОДНИЙ КІТ', '#6b3fa0'], ['🍕 ПІЦА «МІСЯЦЬ»', '#d35400'], ['⚽ СПОРТ «ОРБІТА»', '#0e6e8c'], ['🧸 ІГРАШКИ «ДЗИҐА»', '#c2185b'], ['🍦 МОРОЗИВО «СНІЖКА»', '#2185c5'], ['🚗 АВТОСАЛОН «ВЕКТОРА»', '#30343c'], ['💈 ПЕРУКАРНЯ «ЛОКОН»', '#7a2d2d'], ['🐾 ЗООСВІТ «ЛАПКА»', '#3f7d2c']];
const board = (key, t, bg, w = 512, h = 96) => tex('b_' + key, w, h, () => { X.fillStyle = bg; X.fillRect(0, 0, w, h); X.strokeStyle = '#fff'; X.lineWidth = 5; X.strokeRect(5, 5, w - 10, h - 10); fitTxt(t, w / 2, h / 2 + 3, h * .55, '#fff', w - 30); });
const shopWin = () => tex('shopwin', 256, 128, () => { X.fillStyle = '#2d3540'; X.fillRect(0, 0, 256, 128); const gr = X.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#9cc7de'); gr.addColorStop(1, '#e9d9a8'); for (const x of [8, 90, 172]) { X.fillStyle = gr; X.fillRect(x, 10, 74, 112); X.fillStyle = 'rgba(90,60,40,.55)'; for (let q = 0; q < 3; q++) X.fillRect(x + 10 + q * 20, 84 - q % 2 * 14, 13, 38 + q % 2 * 14); X.fillStyle = 'rgba(255,255,255,.35)'; X.fillRect(x + 8, 10, 10, 112); } });
/* крамниця: 1–2 поверхи, вітрини, навіс і вивіска з боку дороги */
function shop(cx, cy, w, l, nx, ny, id, rgb) {
  const [name, bg] = SHOPS[id % SHOPS.length], hh = 4.6 + (id % 3) * 1.6;
  house(cx, cy, w, l, 4.2, hh + 2, rgb, id % 2 ? 'brick' : 'panel'); box(cx, cy, 0, w - .1, l - .1, 0, 4.2, mul(rgb, .85));
  const along = nx ? l : w, depth = nx ? w : l, fx = cx + nx * (depth / 2 + .06), fy = cy + ny * (depth / 2 + .06);
  if (Math.hypot(fx - CX, fy - CY) > 190 || (CX - fx) * nx + (CY - fy) * ny <= 0) return;
  decal(fx, fy, .25, along - 1.4, 2.4, nx, ny, shopWin(), { lit: nightV * .8 });
  poly([[fx - (ny ? along / 2 - .4 : 0), fy - (nx ? along / 2 - .4 : 0), 3.05], [fx + (ny ? along / 2 - .4 : 0), fy + (nx ? along / 2 - .4 : 0), 3.05], [fx + (ny ? along / 2 - .4 : 0) + nx * 1.1, fy + (nx ? along / 2 - .4 : 0) + ny * 1.1, 2.7], [fx - (ny ? along / 2 - .4 : 0) + nx * 1.1, fy - (nx ? along / 2 - .4 : 0) + ny * 1.1, 2.7]], col(bg));
  decal(fx + nx * .1, fy + ny * .1, 3.2, Math.min(along - 1, 9), 1.5, nx, ny, board(name, name, bg), { lit: .35 + nightV * .65 });
}

/* =====================================================================
   v28: АЗС «ПРОМІНЬ» — велика станція з навісом, колонками, магазином і стелою з цінами.
   Уночі світиться (навіс, колонки, вітрини, стела, ліхтарі, плями світла на асфальті).
   Малюється однією функцією і в місті, і на трасі; машини заїжджають заправлятися (див. GAS у highway.js).
   Локальні координати станції: a — відстань уздовж руху авто (за ходом), d — вбік від краю дороги.
   ===================================================================== */
const GS_RY = 38;                     /* місто: середина АЗС у координатах кварталу (ry) */
const GSG = {
  /* місто: АЗС стоїть із боку, куди дивиться права сторона авто (зліва від вулиці на схід→захід, див. inStn) */
  city: { a0: -22, a1: 19, D: 12, d0: -3.5, aIn0: -27, aIn1: -14, aOut0: 5, aOut1: 16, dA: 3.3, dB: 8.1, dI: 5.65,
    slots: [-7, 1], pumps: [-9, -5, -1, 3], isl: [-10.5, 4.5], can: [-12, 6, 1, 10.6], cols: [-10.5, 4.5],
    shop: [7.5, 18.5, 5.2, 12], pyl: [-23.5, 1.5, 8.4], poles: [[-19.5, 11.4], [19.4, 1.4]], vR: 6.5, vF: 5, look: 55 },
  hw: { a0: -56, a1: 52, D: 28, d0: -4.35, aIn0: -52, aIn1: -30, aOut0: 17, aOut1: 39, dA: 3.4, dB: 8.6, dI: 6.0,
    slots: [-12, -4, 4, 12], pumps: [-14, -10, -6, -2, 2, 6, 10, 14], isl: [-16, 16], can: [-20, 20, 1, 11], cols: [-16, -8, 0, 8, 16],
    shop: [-13, 13, 18.5, 27], park: [-14, 14, 12.5, 17.5], pyl: [-54.5, 2.6, 11], poles: [[-44, 12], [-26, 11.8], [0, 11.8], [26, 11.8], [44, 12]], vR: 9, vF: 6.5, look: 150 }
};
const gsSm = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
const gsPump = () => tex('gs_pump', 64, 64, (w, h) => {
  X.fillStyle = '#eceff1'; X.fillRect(0, 0, w, h);
  X.fillStyle = '#16212b'; X.fillRect(6, 5, w - 12, 20);
  X.fillStyle = '#4cff7a'; X.font = 'bold 15px monospace'; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText('00.00', w / 2, 15);
  X.fillStyle = '#d02c2c'; X.fillRect(6, 29, w - 12, 8);
  X.fillStyle = '#9aa3ab'; for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) X.fillRect(8 + k * 13, 42 + r * 10, 9, 6);
});
const gsPylon = () => tex('gs_pylon', 128, 256, (w, h) => {
  X.fillStyle = '#b5221c'; X.fillRect(0, 0, w, h);
  X.fillStyle = '#fff'; X.fillRect(0, 0, w, 72);
  fitTxt('ПРОМІНЬ', w / 2, 24, 24, '#b5221c', w - 12); txt('⛽', w / 2, 54, 26, '#b5221c');
  X.fillStyle = '#f5c628'; X.fillRect(0, 72, w, 6);
  [['95', '52.90', '#2e9d4f'], ['ДП', '55.40', '#444'], ['ГАЗ', '28.70', '#1f6fd0']].forEach((r, k) => {
    const y = 84 + k * 50; X.fillStyle = '#10161c'; X.fillRect(8, y, w - 16, 44); X.fillStyle = r[2]; X.fillRect(8, y, 36, 44);
    txt(r[0], 26, y + 23, 17, '#fff'); fitTxt(r[1], 86, y + 23, 28, '#ffcf3a', 76);
  });
  fitTxt('ЦІЛОДОБОВО', w / 2, 244, 15, '#fff', w - 14);
});
const gsWin = () => tex('gs_win', 256, 200, (w, h) => {
  X.fillStyle = '#2b3440'; X.fillRect(0, 0, w, h);
  const gr = X.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fff3cc'); gr.addColorStop(1, '#f0c675'); X.fillStyle = gr; X.fillRect(6, 6, w - 12, h - 12);
  const cols = ['#d9362b', '#2e86de', '#f1c40f', '#27ae60', '#ecf0f1', '#e67e22', '#8e44ad'];
  for (let r = 0; r < 4; r++) { const y = 18 + r * 44; X.fillStyle = '#7a5a3a'; X.fillRect(10, y + 32, w - 20, 5); for (let k = 0, x = 14; x < w - 30; k++) { const ww = 12 + ((k * 7 + r * 5) % 9); X.fillStyle = cols[(k * 3 + r * 2) % 7]; X.fillRect(x, y + 8 + (k % 3) * 4, ww, 24 - (k % 3) * 4); x += ww + 3; } }
  X.fillStyle = 'rgba(255,255,255,.2)'; X.fillRect(10, 6, 16, h - 12); X.fillStyle = '#2b3440'; X.fillRect(w / 2 - 2, 6, 4, h - 12);
});
const gsDoor = () => tex('gs_door', 128, 200, (w, h) => {
  X.fillStyle = '#2b3440'; X.fillRect(0, 0, w, h);
  const gr = X.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d6f1fa'); gr.addColorStop(1, '#f6e3b0'); X.fillStyle = gr; X.fillRect(8, 8, w - 16, h - 8);
  X.fillStyle = '#2b3440'; X.fillRect(w / 2 - 2, 8, 4, h - 8); X.fillStyle = '#c9ccd1'; X.fillRect(w / 2 - 12, 92, 5, 42); X.fillRect(w / 2 + 7, 92, 5, 42);
  X.fillStyle = '#1b5fd0'; X.fillRect(w / 2 - 32, 38, 64, 24); fitTxt('ВІДЧИНЕНО', w / 2, 50, 12, '#fff', 58);
});
function drawStation(G) {
  const g = G.geo, hw = !!G.hw, mini = !!G.mini, nx = G.nx, fy = G.fy, nv = nightV;
  const X_ = d => G.ex + nx * d, Y_ = a => G.ay + fy * a;
  const dist = Math.hypot(X_(g.D * .5) - CX, Y_(0) - CY);
  if (dist > (mini ? 130 : hw ? 320 : 240)) return;
  const near = dist < (hw ? 170 : 125), sn = S.season;
  const RED = [208, 44, 44], WH = [246, 246, 246], YEL = [245, 198, 40], GRY = [226, 227, 231], DK = [56, 60, 68];
  const rc = (a0, a1, d0, d1, c, z) => { const xa = X_(d0), xb = X_(d1), ya = Y_(a0), yb = Y_(a1); rect(Math.min(xa, xb), Math.min(ya, yb), Math.max(xa, xb), Math.max(ya, yb), c, z); };
  const bx = (a0, a1, d0, d1, z0, z1, rgb, o) => box(X_((d0 + d1) / 2), Y_((a0 + a1) / 2), 0, Math.abs(d1 - d0), Math.abs(a1 - a0), z0, z1, rgb, o);
  const face = (a, d, z, w, h, f, t, o) => { const n = f === 'r' ? [-nx, 0] : f === 'o' ? [nx, 0] : f === 'u' ? [0, -fy] : [0, fy]; decal(X_(d) + n[0] * .03, Y_(a) + n[1] * .03, z, w, h, n[0], n[1], t, o); };
  const glow = (a, d, z, r, rgb, k) => { if (nv > .2) lamp3(X_(d), Y_(a), z, r, rgb, k * nv); };
  const under = (a0, a1, d0, d1, z, rgb, o) => { const P = [[X_(d0), Y_(a0), z], [X_(d1), Y_(a0), z], [X_(d1), Y_(a1), z], [X_(d0), Y_(a1), z]]; poly(P, rgb, o); poly(P.slice().reverse(), rgb, o); };
  const roadC = sn === 2 ? '#6b6f78' : raining() ? '#34373e' : '#4b4b50';
  const ramp = (aS, aE, dS, dE) => { for (let k = 0; k < 8; k++) { const t0 = k / 8, t1 = (k + 1) / 8, p0 = dS + (dE - dS) * gsSm(t0), p1 = dS + (dE - dS) * gsSm(t1); if (Math.max(p0, p1) < -1.4) continue; const b0 = aS + (aE - aS) * t0, b1 = aS + (aE - aS) * t1; flat([[X_(p0 - 1.9), Y_(b0), .031], [X_(p0 + 1.9), Y_(b0), .031], [X_(p1 + 1.9), Y_(b1), .031], [X_(p1 - 1.9), Y_(b1), .031]], roadC); } };
  /* ---- майданчик, з'їзди, острівець ---- */
  rc(g.a0, g.a1, 0, g.D, sn === 2 ? '#8a9096' : raining() ? '#3f4249' : '#5d6066', .03);
  rc(g.can[0], g.can[1], g.can[2], g.can[3], sn === 2 ? '#aab0b6' : '#8e9196', .036);
  ramp(g.aIn0, g.aIn1, g.d0, g.dA); ramp(g.aOut0, g.aOut1, g.dA, g.d0); if (hw) ramp(g.aOut0 + 4, g.aOut1 + 12, g.dB, g.d0);
  bx(g.isl[0], g.isl[1], g.dI - .65, g.dI + .65, 0, .24, [204, 202, 196]);
  for (const e of [-1, 1]) bx(g.isl[0], g.isl[1], g.dI + e * .5 - .08, g.dI + e * .5 + .08, 0, .26, YEL);
  /* ---- навіс ---- */
  const [c0, c1, c2, c3] = g.can, cm = (c0 + c1) / 2, cdm = (c2 + c3) / 2;
  bx(c0, c1, c2, c3, 4.55, 5.35, RED); bx(c0 - .1, c1 + .1, c2 - .1, c3 + .1, 5.35, 5.5, WH); bx(c0 - .03, c1 + .03, c2 - .03, c3 + .03, 5.0, 5.1, YEL);
  under(c0 + .3, c1 - .3, c2 + .3, c3 - .3, 4.54, [255, 248, 220], { lit: .3 + nv * .7 });
  for (const ac of g.cols) { bx(ac - .28, ac + .28, g.dI - .28, g.dI + .28, .24, 4.55, GRY); bx(ac - .31, ac + .31, g.dI - .31, g.dI + .31, .24, 1.0, YEL); }
  if (!mini) {
    face(cm, c2, 4.6, Math.min(9, c1 - c0 - 3), .72, 'r', board('azs2', '⛽ АЗС «ПРОМІНЬ»', '#b5221c'), { lit: .45 + nv * .55 });
    face(cm, c3, 4.6, Math.min(9, c1 - c0 - 3), .72, 'o', board('azs2', '⛽ АЗС «ПРОМІНЬ»', '#b5221c'), { lit: .45 + nv * .55 });
    arrowM(X_(g.dA), Y_(g.aIn1 + 3), 0, fy, 's');
    if (near) for (let a = c0 + 3; a < c1 - 1; a += 6) for (const d of [g.dA, g.dB]) glow(a, d, 4.5, 2.4, [255, 240, 205], .55);
  }
  /* ---- колонки ---- */
  for (const ap of g.pumps) {
    bx(ap - .45, ap + .45, g.dI - .27, g.dI + .27, .24, 1.62, [236, 238, 240]); bx(ap - .47, ap + .47, g.dI - .29, g.dI + .29, 1.62, 1.95, RED);
    if (near) {
      face(ap, g.dI - .27, .92, .66, .66, 'r', gsPump(), { lit: .15 + nv * .6 }); face(ap, g.dI + .27, .92, .66, .66, 'o', gsPump(), { lit: .15 + nv * .6 });
      bx(ap + .5, ap + .62, g.dI - .22, g.dI - .1, .85, 1.25, DK); bx(ap + .5, ap + .62, g.dI + .1, g.dI + .22, .85, 1.25, DK);
      glow(ap, g.dI - .4, 1.3, .55, [120, 255, 150], .5); glow(ap, g.dI + .4, 1.3, .55, [120, 255, 150], .5);
    }
  }
  /* ---- магазин ---- */
  const [s0, s1, s2, s3] = g.shop, sm_ = (s0 + s1) / 2, sh = hw ? 4.6 : 4.2;
  bx(s0, s1, s2, s3, 0, sh, [238, 232, 218]); bx(s0 - .3, s1 + .3, s2 - .55, s3 + .3, sh, sh + .3, RED); bx(s0 + 1, s0 + 3, s2 + 1.2, s2 + 3.2, sh + .3, sh + 1.1, [176, 180, 188]);
  if (hw) bx(s1 - 4, s1 - 1.5, s2 + 1.5, s2 + 4, sh + .3, sh + 1.2, [176, 180, 188]);
  bx(s0 - .2, s1 + .2, s2 - 1.7, s2, 3.1, 3.25, RED); under(s0 - .2, s1 + .2, s2 - 1.7, s2, 3.08, [255, 244, 214], { lit: .25 + nv * .75 });
  if (!mini) {
    if (near || dist < 170) {
      const wl = (a0, a1) => { const n = Math.max(1, Math.round((a1 - a0) / 4.2)), w = (a1 - a0) / n; for (let k = 0; k < n; k++) face(a0 + w * (k + .5), s2, .3, w, 2.6, 'r', gsWin(), { lit: .25 + nv * .75 }); };
      wl(s0 + .8, sm_ - 1.7); wl(sm_ + 1.7, s1 - .8); face(sm_, s2, .3, 3.2, 2.6, 'r', gsDoor(), { lit: .25 + nv * .75 });
      face(sm_, s2 - .02, 3.3, Math.min(hw ? 11 : 9, s1 - s0 - 1.2), .8, 'r', board('gs_shop', '🛒 МАГАЗИН · ☕ КАВА · 24/7', '#1b5fd0', 640, 100), { lit: .5 + nv * .5 });
    }
    if (near) {
      bx(s0 + .6, s0 + 2.4, s2 + .3, s2 + 1.2, 0, 1.9, [220, 238, 250]); bx(s0 + .6, s0 + 2.4, s2 + .3, s2 + 1.2, 1.9, 1.96, [60, 140, 210], { lit: nv });
      bx(s1 - 3, s1 - .9, s2 + .3, s2 + 1.1, 0, 1.9, [160, 165, 170]); for (let k = 0; k < 3; k++) cyl(X_(s2 + .7), Y_(s1 - 2.5 + k * .7), .24, 0, 1.15, [210, 40, 40], 6);
      bx(s0 + 3, s0 + 3.6, s2 + .4, s2 + 1, 0, .85, [44, 86, 60]); bx(s1 - 3.8, s1 - 3.2, s2 + .4, s2 + 1, 0, .85, [44, 86, 60]);
      glow(sm_, s2 - .6, 2.8, 4.2, [255, 232, 170], .4); glow(s0 + 2, s2 - .6, 2.8, 3, [255, 232, 170], .3); glow(s1 - 2, s2 - .6, 2.8, 3, [255, 232, 170], .3);
    }
    if (g.park) { for (let a = g.park[0]; a <= g.park[1] + .01; a += 2.8) rc(a - .06, a + .06, g.park[2], g.park[3], '#f2f2f2', .04); rc(g.park[0], g.park[1], g.park[3] - .1, g.park[3], '#f2f2f2', .04); rc(g.park[0], g.park[1], g.park[3], s2, '#b8b5ad', .034); }
    else { rc(s0 - 1, Math.min(g.a1, s1 + .5), .3, s2, sn === 2 ? '#c8ced2' : '#b8b5ad', .034); if (near) for (let a = s0 + 3.5; a < s1; a += 2.6) bush(X_(.7), Y_(a), .65); }
    /* ---- стела з цінами ---- */
    const [pa, pd, ph] = g.pyl;
    bx(pa - .2, pa + .2, pd - .2, pd + .2, 0, ph - 2.2, [190, 192, 198]); bx(pa - .22, pa + .22, pd - 1.05, pd + 1.05, ph - 2.4, ph + 1.2, RED);
    face(pa - .22, pd, ph - 2.3, 1.9, 3.4, 'u', gsPylon(), { lit: .45 + nv * .55 }); face(pa + .22, pd, ph - 2.3, 1.9, 3.4, 'd', gsPylon(), { lit: .45 + nv * .55 });
    bx(pa - .26, pa + .26, pd - 1.1, pd + 1.1, ph + 1.2, ph + 1.35, WH);
    glow(pa, pd, ph - .5, hw ? 4 : 3.2, [255, 220, 190], .45);
    /* ---- ліхтарі й знак ---- */
    for (const [pa2, pd2] of g.poles) { bx(pa2 - .09, pa2 + .09, pd2 - .09, pd2 + .09, 0, 7.4, [88, 92, 100]); bx(pa2 - .2, pa2 + .2, pd2 - .5, pd2 + .1, 7.3, 7.5, [255, 246, 214], { lit: nv }); glow(pa2, pd2 - .3, 7.2, 3.4, [255, 236, 190], .6); }
    signB('station', X_(1.0), Y_(g.aIn0 - (hw ? 10 : 3)));
    /* ---- світло на асфальті вночі: напівпрозорі плями ---- */
    if (nv > .2 && near) {
      const pool = (a0, a1, d0, d1, k) => poly([[X_(d0), Y_(a0), .14], [X_(d1), Y_(a0), .14], [X_(d1), Y_(a1), .14], [X_(d0), Y_(a1), .14]], [255, 238, 178], { a: k * nv, lit: 1 });
      pool(c0, c1, c2, c3, .3); pool(s0 - 1, s1 + 1, Math.max(0, s2 - 5), s2, .2);
      if (g.park) pool(g.park[0], g.park[1], g.park[2], g.park[3], .14);
    }
  }
}

/* ---------- багатоквартирні будинки ---------- */
const FLATC = [[236, 218, 184], [214, 222, 230], [238, 190, 158], [206, 224, 198], [240, 232, 214], [196, 206, 226], [232, 206, 140], [220, 196, 214]];
const floorsOf = (i, j, q) => hs(i * 7 + q, j * 11 - q, 180) > .66 ? 9 : 6;
/* будинок на n поверхів; (nx, ny) — бік із під’їздами та вивіскою */
function flats(cx, cy, w, l, n, ci, nx, ny, id) {
  const top = .8 + n * 3, rgb = FLATC[ci % FLATC.length], accent = [[170, 82, 60], [74, 110, 150], [88, 128, 82], [150, 100, 60]][ci % 4];
  box(cx, cy, 0, w, l, 0, .8, [128, 122, 114]);
  house(cx, cy, w, l, .8, top, rgb, 'flat');
  box(cx, cy, 0, w + .45, l + .45, top, top + .55, accent);
  const along = ny ? w : l, half = (ny ? l : w) / 2, fx = cx + nx * half, fy = cy + ny * half, tx = ny ? 1 : 0, ty = nx ? 1 : 0;
  /* кольорові смуги сходових клітин і надбудови на даху */
  for (const e of [-.25, .25]) { box(fx + tx * along * e + nx * .09, fy + ty * along * e + ny * .09, 0, ny ? 1.7 : .14, nx ? 1.7 : .14, .8, top + .55, accent); box(cx + tx * along * e, cy + ty * along * e, 0, 3, 3, top + .55, top + 2.4, mul(rgb, .86)); }
  if (Math.hypot(fx - CX, fy - CY) > 150 || (CX - fx) * nx + (CY - fy) * ny <= 0) return;
  for (const e of [-.25, .25]) {
    const px = fx + tx * along * e, py = fy + ty * along * e;
    decal(px + nx * .2, py + ny * .2, 0, 1.7, 2.5, nx, ny, tex('entry', 96, 144, () => { X.fillStyle = '#d7d2c8'; X.fillRect(0, 0, 96, 144); X.fillStyle = '#5a3a28'; X.fillRect(12, 20, 72, 124); X.fillStyle = '#2d1d14'; X.fillRect(47, 20, 3, 124); X.fillStyle = '#cfa84a'; X.fillRect(38, 80, 6, 12); X.fillRect(53, 80, 6, 12); }), { lit: nightV * .4 });
    box(px + nx * .75, py + ny * .75, 0, ny ? 2.6 : 1.5, nx ? 2.6 : 1.5, 2.65, 2.82, [110, 112, 118]);
  }
  if (id % 3 === 0) { const [name, bg] = SHOPS[id % SHOPS.length]; decal(fx + nx * .22, fy + ny * .22, 3, Math.min(8, along * .38), 1.3, nx, ny, board(name, name, bg), { lit: .35 + nightV * .65 }); }
  decal(fx + tx * (along / 2 - 1.5) + nx * .22, fy + ty * (along / 2 - 1.5) + ny * .22, 3.1, 1.7, .85, nx, ny, tex('num' + (id % 40), 96, 48, () => { X.fillStyle = '#14406e'; X.fillRect(0, 0, 96, 48); txt(String(2 + id % 40), 48, 26, 32, '#fff'); }), { lit: .4 });
}
function playground(x, y) {
  rect(x - 9, y - 7, x + 9, y + 7, S.season === 2 ? '#dfe6ea' : '#d2a86a', .008);
  for (const e of [-1.6, 1.6]) box(x - 4 + e, y, 0, .16, .16, 0, 2.5, [40, 110, 180]); box(x - 4, y, 0, 3.4, .16, 2.4, 2.56, [40, 110, 180]); for (const e of [-.7, .7]) { box(x - 4 + e, y, 0, .06, .06, .6, 2.4, [70, 70, 74]); box(x - 4 + e, y, 0, .7, .4, .55, .65, [210, 60, 50]); }
  box(x + 4, y - 1.5, 0, 1.4, 1.4, 1.4, 1.55, [230, 160, 40]); for (const [a, b] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]]) box(x + 4 + a, y - 1.5 + b, 0, .14, .14, 0, 2.3, [190, 60, 50]); cone(x + 4, y - 1.5, 1.25, 2.3, 3.2, [60, 140, 80], 4, PI / 4);
  poly([[x + 3.5, y - .8, 1.5], [x + 4.5, y - .8, 1.5], [x + 4.5, y + 2.4, .2], [x + 3.5, y + 2.4, .2]], [240, 200, 40]);
}
/* житловий квартал: 6- та 9-поверхівки по периметру, двір усередині */
/* =====================================================================
   v29: ДВОРИ БАГАТОПОВЕРХІВОК — з вулиці є в'їзд-арка, всередині кільцева дорога, парковка під будинками,
   клумби, дитячий майданчик, ліхтарі, під'їзди з боку двору. Заїхати можна (ліміт 20), стіни тверді.
   ===================================================================== */
const SIDES4 = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const EST = new Map();
function isEstate(i, j) {
  const key = i + ',' + j; let r = EST.get(key); if (r !== undefined) return r;
  r = false;
  if (j !== RJ && !isMall(i, j) && !tunB(i, j) && !railB(i, j) && !isWater(i, j) && !(hs(i, j, 8) > .95)) {
    const dk = dist_(i, j), kind = hs(i, j, 137);
    r = !!(byMall(i, j) || dk === 'normal' && kind <= .84 || dk === 'water' || dk === 'center' && kind <= .84 && hs(i, j, 184) > .65 || (dk === 'private' || dk === 'industry') && hs(i, j, 185) > .75);
  }
  EST.set(key, r); return r;
}
const YARD = new Map();
/* повертає { side, mx, my } або null; side — індекс у SIDES4, звідки в'їзд */
function yardInfo(i, j) {
  const key = i + ',' + j; let r = YARD.get(key); if (r !== undefined) return r;
  r = null;
  if (isEstate(i, j) && !rbBlock(i, j)) {
    const free = [
      !AVV(i) && !(shopLot(i, j) || hs(i, j, 1) > .6 || hs(i, j, 60) > .8 || hs(i, j, 31) > .8 || hs(i, j, 50) > .9 || hs(i, j, 9) > .93 || hs(i, j, 22) > .93),
      !AVV(i + 1) && !(hs(i + 1, j, 7) > .82 || hs(i + 1, j, 80) > .85 || hs(i + 1, j, 9) > .93 || hs(i + 1, j, 22) > .93 || hs(i + 1, j, 50) > .9),
      !AVH(j) && !(hs(j, 0, 30) > .72),
      !AVH(j + 1) && !(hs(j + 1, 0, 30) > .72)];
    const s0 = Math.floor(hs(i, j, 191) * 4) % 4;
    for (let k = 0; k < 4; k++) { const s = (s0 + k) % 4; if (free[s]) { r = { side: s, mx: (i + .5) * B, my: (j + .5) * B }; break; } }
  }
  YARD.set(key, r); return r;
}
function yardPass(i, j, x, y) {
  const Y = yardInfo(i, j); if (!Y) return false;
  const dx = x - Y.mx, dy = y - Y.my, m = Math.max(Math.abs(dx), Math.abs(dy));
  if (m >= 14.2 && m <= 26.6) return true;
  const [nx, ny] = SIDES4[Y.side], depth = dx * nx + dy * ny, along = nx ? dy : dx;
  return depth > 26 && Math.abs(along) < 2.9;
}
const yardAt = (x, y) => yardPass(Math.floor(x / B), Math.floor(y / B), x, y);
/* точка двору: depth — від центру до сторони (nx,ny), along — уздовж фасаду */
const yP = (Y, nx, ny, depth, along) => [Y.mx + nx * depth + (nx ? 0 : along), Y.my + ny * depth + (nx ? along : 0)];
/* авто, що стоять у кишенях під будинками */
function yardCars(i, j, Y) {
  for (let q = 0; q < 4; q++) {
    const [nx, ny] = SIDES4[q];
    for (const e of [-1, 1]) for (let k = 0; k < 8; k++) {
      const h1 = hs(i * 31 + q * 4 + (e > 0 ? 2 : 0), j * 17 + k, 192); if (h1 < .45) continue;
      const [x, y] = yP(Y, nx, ny, 23.2, e * 15 + (k - 3.5) * 2.6), sg = hs(i * 5 + q, j * 3 + k + e, 193) > .5 ? 1 : -1;
      STAT.push({ x, y, h: Math.atan2(nx * sg, ny * sg), l: 4.4, w: 1.8, v: 0, ty: PKT[Math.floor(h1 * 997) % 8], col: COLS[Math.floor(h1 * 7919) % 16], brake: false, dmg: 0 });
    }
  }
}
const yardDoor = () => tex('entry', 96, 144, () => { X.fillStyle = '#d7d2c8'; X.fillRect(0, 0, 96, 144); X.fillStyle = '#5a3a28'; X.fillRect(12, 20, 72, 124); X.fillStyle = '#2d1d14'; X.fillRect(47, 20, 3, 124); X.fillStyle = '#cfa84a'; X.fillRect(38, 80, 6, 12); X.fillRect(53, 80, 6, 12); });
function yardDraw(i, j, Y, near) {
  const { mx, my } = Y, sn = S.season, [ex, ey] = SIDES4[Y.side];
  const asph = sn === 2 ? '#9aa0a8' : raining() ? '#3c3f46' : '#585b61', pav = sn === 2 ? '#d5dadd' : '#b9b5ac';
  rect(mx - 26.6, my - 26.6, mx + 26.6, my - 14.2, asph, .03); rect(mx - 26.6, my + 14.2, mx + 26.6, my + 26.6, asph, .03);
  rect(mx - 26.6, my - 14.2, mx - 14.2, my + 14.2, asph, .03); rect(mx + 14.2, my - 14.2, mx + 26.6, my + 14.2, asph, .03);
  const ra = (nx, ny, d0, d1, a0, a1, c, z) => { const p = yP(Y, nx, ny, d0, a0), q = yP(Y, nx, ny, d1, a1); rect(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), c, z); };
  ra(ex, ey, 26, 53.6, -2.9, 2.9, asph, .03);                       /* проїзд із вулиці */
  for (const [nx, ny] of SIDES4) ra(nx, ny, 25.8, 27.2, -26.6, 26.6, pav, .034);   /* тротуар під під'їздами */
  if (near > 120) return;
  for (let q = 0; q < 4; q++) {
    const [nx, ny] = SIDES4[q];
    for (const e of [-1, 1]) {
      for (let k = 0; k <= 8; k++) ra(nx, ny, 20.7, 25.7, e * 15 + (k - 4) * 2.6 - .06, e * 15 + (k - 4) * 2.6 + .06, '#f0f0f0', .04);   /* розмітка паркомісць */
      for (const o of [-5.5, 5.5]) {                                   /* під'їзд з боку двору */
        const [px, py] = yP(Y, nx, ny, 26.95, e * 15 + o), [cx_, cy_] = yP(Y, nx, ny, 26.2, e * 15 + o), [sx, sy] = yP(Y, nx, ny, 26.4, e * 15 + o);
        decal(px, py, 0, 1.7, 2.5, -nx, -ny, yardDoor(), { lit: nightV * .4 });
        box(cx_, cy_, 0, ny ? 2.6 : 1.5, nx ? 2.6 : 1.5, 2.65, 2.82, [110, 112, 118]); box(sx, sy, 0, ny ? 2.4 : 1.2, nx ? 2.4 : 1.2, 0, .14, [150, 148, 142]);
        const [lx, ly] = yP(Y, nx, ny, 26.3, e * 15 + o + 1.6); box(lx, ly, 0, .25, .25, 2.5, 2.7, [255, 238, 190], { lit: nightV }); if (nightV > .25) lamp3(lx, ly, 2.6, 1.6, [255, 232, 170], .7 * nightV);
      }
    }
  }
  playground(mx, my);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {                /* круглі клумби */
    const x = mx + sx * 10.5, y = my + sy * 10.5, q = Math.abs(i * 3 + j * 5 + sx + sy * 2);
    cyl(x, y, 2.3, 0, .32, [196, 192, 182], 10); cyl(x, y, 2.05, .3, .36, sn === 2 ? [236, 242, 246] : [74, 56, 40], 10);
    if (sn !== 2) for (let k = 0; k < 7; k++) { const a = k * TAU / 7 + q, r = k ? 1.2 : 0; box(x + Math.sin(a) * r, y + Math.cos(a) * r, 0, .3, .3, .36, .7 + (k % 3) * .1, [[220, 50, 70], [250, 200, 40], [240, 240, 245], [170, 70, 190], [250, 130, 40]][(k + q) % 5]); }
    bush(x, y, .5); lamp(mx + sx * 13.3, my + sy * 13.3, 1, 0);
    plant(mx + sx * 32.5, my + sy * 32.5, 1, q + 3);                   /* дерева в кутах двору */
  }
  for (const e of [-1, 1]) { bench(mx + e * 11.6, my + 3, -e); bench(mx + e * 11.6, my - 3, -e); }
  for (let q = 0; q < 4; q++) if (q !== Y.side) { const [nx, ny] = SIDES4[q]; const [hx, hy] = yP(Y, nx, ny, 38.6, 0); box(hx, hy, 0, ny ? 7 : .6, nx ? 7 : .6, 0, 1.4, [56, 104, 56]); }   /* живоплот у проїздах без в'їзду */
  /* арка-в'їзд */
  for (const e of [-1, 1]) { const [px, py] = yP(Y, ex, ey, 39.6, e * 3.4); box(px, py, 0, ey ? 1 : 1.3, ex ? 1 : 1.3, 0, 4.6, [200, 196, 186]); }
  const [bx_, by_] = yP(Y, ex, ey, 39.6, 0); box(bx_, by_, 0, ey ? 7.8 : 1.3, ex ? 7.8 : 1.3, 4.0, 4.7, [200, 196, 186]);
  const [dx_, dy_] = yP(Y, ex, ey, 39.6 + .68, 0); decal(dx_, dy_, 4.05, 6.4, .55, ex, ey, board('yard', '🏠 ДВІР · 20 км/год', '#37577a', 512, 64), { lit: .4 + nightV * .6 });
  if (nightV > .25) lamp3(bx_, by_, 3.8, 3.4, [255, 236, 190], .55 * nightV);
  const [gx, gy] = yP(Y, ex, ey, 46, 3.9); signB('limit20', gx, gy);
}
/* житловий квартал: 6- та 9-поверхівки по периметру, двір усередині */
function estate(i, j, mini) {
  const mx = (i + .5) * B, my = (j + .5) * B, near = Math.hypot(mx - CX, my - CY), base = (hs(i, j, 181) * FLATC.length) | 0, Y = yardInfo(i, j), T = Y ? 15 : 14;
  let q = 0;
  for (const [nx, ny] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) for (const e of [-1, 1]) {
    const t = e * T, x = mx + (nx ? nx * 33 : t), y = my + (ny ? ny * 33 : t);
    flats(x, y, nx ? 12 : 23, ny ? 12 : 23, floorsOf(i, j, q), base + (q >> 1), nx, ny, (hs(i + q, j - q, 182) * 997) | 0); q++;
  }
  if (mini || near > 170) return;
  if (Y) { yardDraw(i, j, Y, near); return; }
  if (near > 150) return;
  playground(mx, my); for (const e of [-1, 1]) { bench(mx + e * 11, my + 3, -e); bench(mx + e * 11, my - 3, -e); lamp(mx + e * 13, my + 11, 1, 0); }
  for (let k = 0; k < 10; k++) { const a = k * TAU / 10 + .3; plant(mx + Math.sin(a) * 19, my + Math.cos(a) * 19, .75 + hs(i, k, 183) * .3, Math.abs(k + i)); }
}
const byMall = (i, j) => isMall(i - 1, j) || isMall(i + 1, j) || isMall(i, j - 1) || isMall(i, j + 1) || isMall(i - 1, j - 1) || isMall(i + 1, j - 1) || isMall(i - 1, j + 1) || isMall(i + 1, j + 1);

/* ---------- рослини, ліхтарі, дрібниці ---------- */
const leafC = (v0, v = Math.abs(v0 | 0)) => S.season === 2 ? [[225, 233, 236], [240, 244, 246]][v % 2] : S.season === 1 ? [[196, 99, 26], [224, 147, 43], [168, 66, 26], [190, 160, 40]][v % 4] : [[48, 124, 52], [66, 148, 60], [40, 108, 48], [90, 150, 55]][v % 4];
const rbKeep = (x, y) => !ISLE && nearRB(x, y, RBO + 2.5);
let ISLE = false;
/* v24: низькополігональні «кулі» для крон і кущів */
function lobe(x, y, z, r, c, sq, n, turn) {
  sq = sq || 1; turn = turn || 0; n = Math.hypot(x - CX, y - CY) > 85 ? 5 : (n || 7);
  const st = TAU / n, r1 = r * .93, zl = z - .42 * r * sq, zh = z + .42 * r * sq, sd = hs0(x * 3.1, y * 2.3, 5) * 9;
  const L = k => [x + Math.sin(turn + k * st) * r1, y + Math.cos(turn + k * st) * r1, zl], H = k => [x + Math.sin(turn + (k + .5) * st) * r1, y + Math.cos(turn + (k + .5) * st) * r1, zh];
  const bot = [x, y, z - r * sq], top = [x, y, z + r * sq], v = k => .86 + .28 * hs0(sd + k, k * 1.7, 3);
  for (let k = 0; k < n; k++) {
    poly([L(k), L(k + 1), bot], mul(c, .66 * v(k)));
    poly([L(k), L(k + 1), H(k)], mul(c, .84 * v(k + 9)));
    poly([H(k), H(k + 1), L(k + 1)], mul(c, .98 * v(k + 19)));
    poly([H(k), H(k + 1), top], mul(c, 1.12 * v(k + 29)));
  }
}
function fir(x, y, s = 1) {
  if (rbKeep(x, y)) return;
  const q = hs0(x, y, 11), near = Math.hypot(x - CX, y - CY) < 70;
  box(x, y, 0, .3 * s, .3 * s, 0, 1.2 * s, [90, 62, 38]);
  const green = [24 + (q * 10 | 0), 86 + (q * 28 | 0), 48 + (q * 14 | 0)], ox = (q - .5) * .12 * s;
  for (let k = 0; k < 4; k++) {
    const z = (.7 + k * 1.02) * s, r = (1.8 - k * .4) * s, c = mul(green, .84 + k * .1);
    cone(x + ox * k, y - ox * k, r, z, z + 1.85 * s, c, near ? 9 : 6, k * .55 + q * 3);
    if (near && k < 3) cone(x + ox * k, y - ox * k, r * .72, z + .55 * s, z + 1.9 * s, mul(c, 1.14), 7, k * .55 + q * 3 + .4);
    if (S.season === 2) cone(x + ox * k, y - ox * k, r * .52, z + 1.05 * s, z + 1.84 * s, [238, 243, 246], 7, k * .55 + q * 3);
  }
}
function bare(x, y, s) {
  for (const [dx, dz, z] of [[1.4, 1.7, 2], [-1.3, 1.5, 2.3], [.8, 2.3, 2.6], [-.7, 2.5, 2.9], [.1, 2.8, 2.9]]) for (const [ax, ay] of [[1, 0], [0, 1]]) { const k = ax ? dx : dx * .6, ex = x + ax * k * s, ey = y + ay * k * s; poly([[x - .07, y, z * s], [x + .07, y, z * s], [ex + .02, ey, (z + dz) * s], [ex - .02, ey, (z + dz) * s]], [92, 74, 62]); }
}
function tree(x, y, s = 1, v = 0) {
  if (rbKeep(x, y)) return;
  if (S.season === 2) { box(x, y, 0, .32 * s, .32 * s, 0, 3 * s, [100, 68, 40]); bare(x, y, s); return; }
  const q = hs0(x, y, 21);
  box(x, y, 0, .34 * s, .34 * s, 0, 2.4 * s, [100, 68, 40]); box(x, y, q * 3, .5 * s, .5 * s, 0, .4 * s, [92, 62, 36]);
  const c = leafC(v), c2 = leafC(v + 1);
  lobe(x, y, 3.9 * s, 1.75 * s, c, .85, 8, q * 3);
  for (let k = 0; k < 3; k++) { const a = q * 6.28 + k * 2.1, d = 1.15 * s; lobe(x + Math.sin(a) * d, y + Math.cos(a) * d, (3.1 + k * .55 + q * .4) * s, (1.0 + hs0(q, k, 22) * .35) * s, k % 2 ? c2 : mul(c, 1.08), .9, 7, a); }
  lobe(x - .3 * s, y + .2 * s, 5.15 * s, .95 * s, mul(c2, 1.1), .85, 6, q);
}
function birch(x, y, s = 1) {
  if (rbKeep(x, y)) return;
  const q = hs0(x, y, 31);
  if (S.season === 2) { box(x, y, 0, .24 * s, .24 * s, 0, 3.4 * s, [232, 232, 224]); bare(x, y, s * 1.1); return; }
  box(x, y, 0, .24 * s, .24 * s, 0, 3.8 * s, [232, 232, 224]); for (const z of [.7, 1.5, 2.2, 3]) box(x, y, 0, .26 * s, .26 * s, z * s, (z + .12) * s, [40, 40, 40]);
  const c = S.season === 1 ? [226, 190, 40] : [118, 176, 70], c2 = S.season === 1 ? [214, 150, 36] : [138, 190, 82];
  lobe(x, y, 4.7 * s, 1.1 * s, c, 1.25, 7, q * 3);
  lobe(x + .55 * s, y + .25 * s, 3.9 * s, .8 * s, c2, 1.1, 6, q); lobe(x - .5 * s, y - .3 * s, 4.1 * s, .75 * s, mul(c, .9), 1.1, 6, q + 1); lobe(x + .1 * s, y - .5 * s, 5.7 * s, .6 * s, mul(c2, 1.08), 1.1, 5, q + 2);
}
const bush = (x, y, s = 1) => {
  if (rbKeep(x, y)) return;
  const c = leafC((hs(x, y) * 4) | 0), q = hs0(x, y, 41);
  lobe(x, y, .5 * s, .62 * s, c, .85, 7, q); lobe(x + .5 * s, y + .2 * s, .38 * s, .42 * s, mul(c, 1.1), .9, 5, q + 1); lobe(x - .4 * s, y - .25 * s, .34 * s, .38 * s, mul(c, .9), .9, 5, q + 2);
  if (S.season === 0 && q > .5 && Math.hypot(x - CX, y - CY) < 40) for (let k = 0; k < 5; k++) flowerB(x + (hs0(x, k, 42) - .5) * s * 1.1, y + (hs0(y, k, 43) - .5) * s, .55 * s + hs0(x, y, 44 + k) * .2, .05, FLW[(q * 40 | 0) % FLW.length]);
};
const plant = (x, y, s, v) => v % 3 === 0 ? fir(x, y, s) : v % 3 === 1 ? tree(x, y, s, v >> 2) : birch(x, y, s);
function lamp(x, y, style, dirx) {
  if (rbKeep(x, y)) return;
  if (style) { box(x, y, 0, .16, .16, 0, 3.6, [28, 34, 38]); box(x, y, 0, .46, .46, 3.6, 4.1, [255, 226, 150], { lit: nightV }); cone(x, y, .45, 4.1, 4.45, [28, 34, 38], 4, PI / 4); if (nightV > .25) lamp3(x, y, 3.85, 2, [255, 210, 130], .65 * nightV); }
  else { box(x, y, 0, .18, .18, 0, 6.2, [95, 100, 108]); box(x + dirx * .8, y, 0, 1.6, .1, 6.1, 6.22, [95, 100, 108]); box(x + dirx * 1.5, y, 0, .6, .3, 5.95, 6.15, [250, 248, 220], { lit: nightV }); if (nightV > .25) lamp3(x + dirx * 1.5, y, 5.9, 2.6, [255, 230, 170], .65 * nightV); }
}
function bench(x, y, dirx) { if (rbKeep(x, y)) return; box(x, y, 0, .6, 1.8, .4, .52, [150, 95, 50]); box(x - dirx * .27, y, 0, .08, 1.8, .6, 1, [150, 95, 50]); for (const e of [-.75, .75]) box(x, y + e, 0, .55, .1, 0, .42, [50, 50, 55]); }
function fountain(x, y) {
  cyl(x, y, 4, 0, .55, [190, 188, 180], 12); cyl(x, y, 3.5, .5, .58, S.season === 2 ? [215, 235, 245] : [70, 160, 210], 12); cyl(x, y, .5, .5, 1.8, [200, 198, 190]); cyl(x, y, 1.3, 1.7, 1.95, [190, 188, 180], 10);
  if (S.season !== 2) for (let k = 0; k < 14; k++) { const a = (S.time * .8 + k / 14) % 1, an = k * 2.4; box(x + Math.sin(an) * a * 2.6, y + Math.cos(an) * a * 2.6, 0, .12, .12, 1.9 + a * 2.6 - a * a * 4, 2.15 + a * 2.6 - a * a * 4, [205, 232, 250], { lit: .4 }); }
}
function billboard(x, y, id) {
  if (rbKeep(x, y)) return;
  const ads = ['🧃 СІК «ЯБЛУНЯ»', '🚗 АВТО «ВЕКТОРА» — НОВА МОДЕЛЬ', '🏖 ВІДПОЧИНОК НА ОЗЕРІ', 'ПРИСТЕБНИ РЕМІНЬ!', '🥛 МОЛОКО «ХМАРИНКА»', 'ЗБАВ ШВИДКІСТЬ — ТУТ ДІТИ'], bgs = ['#c0392b', '#14406e', '#16807a', '#d35400', '#3a7bd5', '#6b3fa0'];
  box(x, y, 0, .25, .25, 0, 3.4, [90, 90, 95]); box(x, y, 0, 5.4, .2, 3.4, 6, [60, 60, 66]);
  for (const e of [-1, 1]) decal(x, y + e * .12, 3.5, 5.2, 2.4, 0, e, board('ad' + id % 6, ads[id % 6], bgs[id % 6], 512, 256), { lit: .3 });
}

/* ---------- квартали ---------- */
const PAL = [[238, 214, 170], [232, 170, 140], [170, 196, 220], [226, 226, 214], [196, 214, 176], [214, 180, 214], [240, 200, 120], [185, 190, 200]];
const pickC = (i, j, q) => PAL[(hs(i, j, 120 + q) * PAL.length) | 0];
function lake(x0, y0, x1, y1, i, j) {
  rect(x0, y0, x1, y1, S.season === 2 ? '#d5e8f2' : '#2e7fb8', .004);
  if (S.season !== 2) for (let k = 0; k < 14; k++) { const x = x0 + 5 + hs(i, k, 130) * (x1 - x0 - 15), y = y0 + 5 + hs(k, j, 131) * (y1 - y0 - 10) + Math.sin(S.time + k) * .5; rect(x, y, x + 4, y + .35, '#7cc0e6', .006); }
}
function blockB(i, j, mini) {
  if (j === RJ) return;
  const X0 = i * B, Y0 = j * B, mx = X0 + B / 2, my = Y0 + B / 2, dk = dist_(i, j), R_ = k => hs(i, j, k), near = Math.hypot(mx - CX, my - CY);
  if (isMall(i, j)) return mallB(i, j, mini);
  if (shopLot(i, j) && !isWater(i, j)) {                 /* магазинчик із великою парковкою на 8 місць */
    const lx0 = X0 + RW + .5, lx1 = X0 + RW + 6.2, ly0 = Y0 + 25, ly1 = ly0 + SLN * SLW;
    rect(lx0, ly0, lx1, ly1, '#3a3a3e', .03); for (let k = 0; k <= SLN; k++) rect(lx0, ly0 + k * SLW - .08, lx1, ly0 + k * SLW + .08, '#f4f4f4', .04); rect(lx1 - .16, ly0, lx1, ly1, '#f4f4f4', .04);
    rect(lx1, ly0 - 1, lx1 + 1.5, ly1 + 1, '#c9c6bf', .035);
    if (!mini) { shop(X0 + RW + 9.4, ly0 + SLN * SLW / 2, 5, SLN * SLW, -1, 0, Math.abs(i * 7 + j * 3), FLATC[((i * 3 + j) % 8 + 8) % 8]); signB('parking', X0 + RW + .8, Y0 + 24); if (shopEnter(i, j)) shopMark(X0 + RW + 6.9, Y0 + 37); }
  }
  if (tunB(i, j) || railB(i, j)) {                       /* ліс біля тунелю та колії */
    if (near > 190) return;
    for (let a = 0; a < 6; a++) for (let b = 0; b < 7; b++) { const x = X0 + 27 + a * 13 + hs(a + i, b, 132) * 6, y = Y0 + 17 + b * 13 + hs(a, b + j, 133) * 6; if (Math.abs(y - Y0 - 60) < 7 && railB(i, j)) continue; if (!tunHill(x, y)) fir(x, y, .9 + hs(a, b, 134) * .8); }
    return;
  }
  const a0 = X0 + RW + 13, a1 = X0 + B - RW - 13, b0 = Y0 + RW + 13, b1 = Y0 + B - RW - 13;
  if (isWater(i, j)) {                                    /* озеро з човнами та островом */
    if (!mini && near < 200) {
      const bx = mx + 28 * Math.sin(S.time * .05 + i), by = Y0 + 35 + R_(95) * 45; box(bx, by, PI / 2, 3, 9, .05, 1, [238, 238, 242]); box(bx, by, PI / 2, 2, 3.4, 1, 2.2, [60, 110, 180]);
      cyl(mx + 20, my + 18, 9, 0, .7, S.season === 2 ? [230, 236, 240] : [105, 150, 80], 10); fir(mx + 18, my + 18, 1.3); birch(mx + 23, my + 21, 1);
      for (let k = 0; k < 4; k++) { const d = Y0 + 20 + hs(i, k, 135) * 80, x = X0 + 18 + hs(k, j, 136) * 30; box(x, d, .5 + k, .5, .8, .05, .35, [245, 245, 235]); box(x, d + .35, .5 + k, .2, .25, .3, .75, [245, 245, 235]); }
    }
    house(mx - 24, b1 - 8, 18, 12, 0, 7, [235, 225, 200], 'brick'); return;
  }
  if (R_(8) > .95) {                                      /* школа */
    house(mx, my + 14, 64, 22, 0, 12, [245, 205, 90], 'brick'); house(mx - 24, my - 12, 16, 30, 0, 9, [245, 205, 90], 'brick');
    decal(mx, my + 2.9, 8.6, 18, 2.2, 0, -1, board('school', 'ШКОЛА № 7', '#7a2d2d'), { lit: .3 });
    if (near < 170) { for (let k = 0; k < 6; k++) fir(a0 + 8 + k * 13, b0 + 3, .9); }
    return;
  }
  const kind = R_(137), home = byMall(i, j) || dk === 'normal' && kind <= .84 || dk === 'water' || dk === 'center' && kind <= .84 && hs(i, j, 184) > .65 || (dk === 'private' || dk === 'industry') && hs(i, j, 185) > .75;
  if (home) return estate(i, j, mini);
  if (dk === 'private') {
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
      const hx = a0 + 9 + a * 20.5, hy = b0 + 9 + b * 20.5, q = (a * 4 + b), v = hs(i * 9 + a, j * 9 + b, 138); if (mini && (a % 3 && b % 3)) continue;
      const w = 7 + v * 5, l = 7 + hs(a, b, i) * 4, hh = v > .66 ? 6 : 3.4, c = pickC(i + a, j + b, q);
      house(hx, hy, w, l, 0, hh, c, v > .5 ? 'brick' : 'panel'); gable(hx, hy, w + 1, l + .8, hh + .3, 2.6, S.season === 2 ? [225, 232, 238] : [[160, 62, 48], [70, 90, 110], [90, 110, 60], [120, 75, 45]][(v * 4 | 0)], c);
      box(hx + w / 4, hy, 0, .7, .7, hh + 1, hh + 3.4, [150, 80, 60]);
      if (near < 120) plant(hx + 8.5, hy + 8, .7 + v * .4, q + i);
    }
    return;
  }
  if (dk === 'industry') {
    house(mx - 10, b0 + 16, 56, 26, 0, 9, [180, 185, 190], 'panel'); box(mx - 10, b0 + 16, 0, 57, 27, 9, 10, [110, 70, 60]);
    for (let k = 0; k < 3; k++) { cyl(a0 + 12 + k * 17, b1 - 16, 6.5, 0, 13 + k % 2 * 4, [200, 200, 196], 12); cone(a0 + 12 + k * 17, b1 - 16, 6.5, 13 + k % 2 * 4, 16 + k % 2 * 4, [150, 155, 160], 12); }
    const ch = 34 + R_(3) * 14; for (let k = 0; k < 6; k++) cyl(a1 - 7, b1 - 7, 2.6 - k * .15, k * ch / 6, (k + 1) * ch / 6, k % 2 ? [230, 230, 225] : [190, 60, 50], 10);
    decal(mx - 10, b0 + 2.9, 5, 20, 2.6, 0, -1, board('plant', '🏭 ЗАВОД «ШЕСТІРНЯ»', '#30343c'));
    if (!mini && near < 180) for (let n = 0; n < 6; n++) { const a = (S.time * .2 + n / 6) % 1; sprite(a1 - 7 + a * 10, b1 - 7, ch + a * 18 - 2, 3 + a * 8, 3 + a * 8, GLOWT, { a: .75 * (1 - a) }); }
    return;
  }
  if (kind > .84 && dk !== 'water') {                     /* парк зі ставком і фонтаном */
    rect(a0 - 8, my - 2, a1 + 8, my + 2, '#c9b58a', .006); rect(mx - 2, b0 - 8, mx + 2, b1 + 8, '#c9b58a', .006);
    lake(mx + 8, my + 8, a1 - 2, b1 - 2, i, j); fountain(mx, my);
    if (near < 200) for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) { const x = a0 + a * 13 + hs(a, b, i) * 5, y = b0 + b * 13 + hs(b, a, j) * 5; if (Math.abs(x - mx) < 8 || Math.abs(y - my) < 8 || (x > mx + 5 && y > my + 5)) continue; plant(x, y, .8 + hs(a, b, 139) * .5, a * 3 + b + i); }
    if (near < 90) for (const e of [-1, 1]) { bench(mx + e * 6, my + 7, -e); bench(mx + e * 6, my - 7, -e); }
    return;
  }
  const centre = dk === 'center';
  /* крамниці по периметру */
  const sideShops = centre || dk === 'normal' || kind > .4;
  if (sideShops) for (let side = 0; side < 4; side++) {
    if (mini && side % 2) continue;
    const [nx, ny] = [[-1, 0], [1, 0], [0, -1], [0, 1]][side];
    for (let k = 0; k < 4; k++) {
      const t = -25.5 + k * 17, id = (hs(i * 5 + side, j * 7 + k, 140) * 997) | 0; if (id % 7 === 0) { if (near < 130) plant(mx + (nx ? nx * 34 : t), my + (ny ? ny * 34 : t), 1.2, id); continue; }
      shop(mx + (nx ? nx * 35.5 : t), my + (ny ? ny * 35.5 : t), nx ? 9 : 14, ny ? 9 : 14, nx, ny, id, pickC(i, j, side * 4 + k));
    }
  }
  /* великі будинки всередині */
  const towers = centre ? 4 : kind > .6 ? 2 : 3;
  for (let q = 0; q < towers; q++) {
    const tx = mx + (q % 2 ? 13 : -13), ty = my + (q > 1 ? 13 : -13), v = hs(i + q, j, 141);
    if (centre) { const hh = 36 + v * 75, c = [[150, 190, 225], [180, 215, 215], [215, 200, 170], [175, 180, 205]][(v * 97 | 0) % 4]; house(tx, ty, 21, 21, 0, hh, c, 'glass'); if (v > .5) { house(tx, ty, 13, 13, hh, hh + 18, c, 'glass'); box(tx, ty, 0, .5, .5, hh + 18, hh + 30, [190, 195, 200]); } else if (v > .25) cone(tx, ty, 13, hh, hh + 9, [90, 120, 150], 4, PI / 4); }
    else { const hh = (v > .55 ? 27 : 15) + (v * 53 % 1) * 12; house(tx, ty, q % 2 ? 16 : 22, q % 2 ? 22 : 15, 0, hh, pickC(i, j, q + 20), v > .75 ? 'brick' : 'panel'); }
  }
}
/* ---------- тунель ---------- */
const tunAt = (i, j) => hs(i, j, 22) > .93;
/* пагорб над тунелем: |x-вісь| від краю дороги до RW+18 */
function tunHill(x, y) { const i = Math.round(x / B), j = Math.floor(y / B), ry = y - j * B, ax = Math.abs(x - i * B); return tunAt(i, j) && ry > TUN0 && ry < TUN1 && ax < RW + 19; }
const HILL = [[0, 8.6], [RW + 1, 8.6], [RW + 5, 7.8], [RW + 10, 5.4], [RW + 15, 2.4], [RW + 19, 0]];
function tunnelB(i, j) {
  const cx = i * B, y0 = j * B + TUN0, y1 = j * B + TUN1, H = 5.6, grass = S.season === 2 ? [226, 233, 238] : S.season === 1 ? [140, 122, 52] : [78, 132, 62];
  /* стіни: біла плитка знизу, жовта смуга, темний бетон зверху */
  for (let y = y0; y < y1 - .1; y += 4) {
    const ye = Math.min(y1, y + 4), alt = Math.round((y - y0) / 4) % 2;
    for (const e of [-1, 1]) {
      const x = cx + e * RW, W_ = (z0, z1, c, lit) => poly([[x, y, z0], [x, ye, z0], [x, ye, z1], [x, y, z1]], c, { lit });
      W_(0, .45, [70, 72, 76], .45); W_(.45, 2.3, alt ? [214, 218, 214] : [198, 204, 202], .62); W_(2.3, 2.55, [236, 180, 30], .8); W_(2.55, H, alt ? [112, 114, 118] : [100, 103, 108], .35);
      box(x - e * .03, y, 0, .05, .12, .45, H, [75, 78, 84], { lit: .4 });
      box(x - e * .1, y + 2, 0, .16, .35, .8, .95, [255, 190, 60], { lit: 1 });
    }
    /* стеля з лампами */
    poly([[cx - RW, y, H], [cx + RW, y, H], [cx + RW, ye, H], [cx - RW, ye, H]], alt ? [66, 68, 74] : [58, 60, 66], { lit: .3 });
    for (const e of [-3.5, 3.5]) { box(cx + e, y + 2, 0, .5, 2.2, H - .16, H - .02, [255, 244, 205], { lit: 1 }); if (Math.abs(y - CY) < 45) lamp3(cx + e, y + 2, H - .35, 1.5, [255, 225, 160], .4); }
    box(cx, y + 2, 0, .22, 4, H - .22, H, [40, 42, 48], { lit: .3 });
  }
  /* аварійні виходи та вентилятори */
  for (let y = y0 + 20; y < y1 - 8; y += 26) for (const e of [-1, 1]) {
    decal(cx + e * (RW - .06), y, .45, 1.5, 2.3, -e, 0, tex('door', 96, 144, () => { X.fillStyle = '#1d7a45'; X.fillRect(0, 0, 96, 144); X.fillStyle = '#cfd8d3'; X.fillRect(14, 40, 68, 104); txt('SOS', 48, 22, 30, '#fff'); txt('🚪', 48, 92, 44, '#000'); }), { lit: .85 });
    box(cx + e * 2, y + 9, 0, 1, 2.4, H - .85, H - .2, [135, 140, 148], { lit: .45 });
  }
  /* зовнішня оболонка: бетон із боків, трава на пагорбі */
  for (const e of [-1, 1]) {
    for (let k = 1; k < HILL.length - 1; k++) { const [a, za] = HILL[k], [b, zb] = HILL[k + 1]; poly([[cx + e * a, y0 + .6, za], [cx + e * a, y1 - .6, za], [cx + e * b, y1 - .6, zb], [cx + e * b, y0 + .6, zb]], mul(grass, 1 - k * .045)); }
    for (let y = y0 + 8; y < y1 - 6; y += 11) for (const [d, z] of [[RW + 4, 7.9], [RW + 10, 5.3]]) { const q = hs(y, d * e, 150); if (q > .35) { const x = cx + e * (d + q * 2); cone(x, y + q * 5, 1.3 * q + .4, z - .6, z + 3.4 * q, S.season === 2 ? [60, 100, 80] : [30, 88, 50], 6); } }
  }
  poly([[cx - RW - 1, y0 + .6, 8.6], [cx + RW + 1, y0 + .6, 8.6], [cx + RW + 1, y1 - .6, 8.6], [cx - RW - 1, y1 - .6, 8.6]], grass);
  /* знаки перед тунелем: ліміт 40 і «Зупинку заборонено» (для кожного напрямку) */
  signB('limit40', cx + RW + 1.5, y0 - 6); signB('nopark', cx + RW + 1.5, y0 - 8);
  signB('limit40', cx - RW - 1.5, y1 + 6); signB('nopark', cx - RW - 1.5, y1 + 8);
  /* портали */
  for (const [y, n] of [[y0, -1], [y1, 1]]) {
    for (const e of [-1, 1]) {
      const P = [[cx + e * RW, y, 0], [cx + e * (RW + 19), y, 0]];
      for (let k = HILL.length - 2; k >= 1; k--) P.push([cx + e * HILL[k][0], y, HILL[k][1] + .35]);
      P.push([cx + e * RW, y, 8.95]); poly(P, [158, 150, 138]);
      for (let z = 1; z < 6; z += 1.2) poly([[cx + e * (RW + .9), y + n * .03, z], [cx + e * (RW + 9.5 - z * .4), y + n * .03, z], [cx + e * (RW + 9.5 - z * .4), y + n * .03, z + .08], [cx + e * (RW + .9), y + n * .03, z + .08]], [120, 113, 104]);
      box(cx + e * (RW + .55), y + n * .25, 0, 1.1, .7, 0, H, [188, 182, 170]);
      for (let k = 0; k < 8; k++) box(cx + e * (RW + .55), y + n * .62, 0, .9, .05, k * .55, k * .55 + .28, [240, 190, 20], { lit: .3 });
    }
    box(cx, y + n * .2, 0, RW * 2 + 2.2, .8, H, 7.1, [196, 190, 178]); box(cx, y - n * .1, 0, RW * 2, .5, 7.1, 8.95, [158, 150, 138]); box(cx, y + n * .25, 0, RW * 2 + 3, .9, 8.95, 9.35, [120, 114, 104]);
    decal(cx, y + n * .64, 5.75, 8, 1.2, 0, n, board('tun', 'ТУНЕЛЬ «КАШТАНОВИЙ»', '#14406e'), { lit: .6 });
    for (const e of [-3.5, 3.5]) { box(cx + e, y + n * .7, 0, .7, .2, 5.0, 5.55, [20, 22, 26]); const go = (e > 0) === (n < 0); decal(cx + e, y + n * .82, 5.03, .5, .5, 0, n, tex('lane' + go, 64, 64, () => { X.fillStyle = '#111'; X.fillRect(0, 0, 64, 64); txt(go ? '⬇' : '✖', 32, 34, 48, go ? '#3f5' : '#f33'); }), { lit: 1 }); }
  }
}

/* ---------- торгові центри: чотири різні, кожен зі своєю парковкою ---------- */
const MALLS = [
  { name: 'ТРЦ «ЛАЗУР»', bg: '#0e6e8c', park: 'tight', free: 28, tip: 'тісні місця', ground: '#3b3d44', line: '#e8e8e8' },
  { name: 'ПАСАЖ «СОНЯЧНИЙ»', bg: '#9a4a1c', park: 'angle', free: 27, tip: 'коса парковка', ground: '#77706a', line: '#f6ecd2' },
  { name: 'ТРЦ «КВАНТ»', bg: '#241a4a', park: 'cols', free: 26, tip: 'колони та вузькі проїзди', ground: '#26272d', line: '#f4d03f' },
  { name: 'ЕКОМОЛ «КАШТАН»', bg: '#2e5e30', park: 'parallel', free: 26, tip: 'тільки паралельна парковка', ground: '#59605a', line: '#e4efd8' }];
function isMall(i, j) {
  if (hs(i, j, 110) < .9 || AVV(i) || AVV(i + 1) || AVH(j) || AVH(j + 1)) return false;
  if (rbBlock(i, j) || railB(i, j) || tunB(i, j) || isWater(i, j) || isWater(i - 1, j) || hs(i, j, 8) > .95) return false;
  return !(shopLot(i, j) || hs(i, j, 1) > .6 || hs(i, j, 60) > .8 || hs(i, j, 31) > .8 || hs(i + 1, j, 7) > .82 || hs(i + 1, j, 80) > .85 || hs(i + 1, j, 50) > .9);
}
const mallType = (i, j) => (hs(i, j, 163) * 4) | 0;
/* розкладка парковки: v — відстань від південної дороги, u — від західної */
const LOTS = new Map(), SIDES = [[15, 55.8], [64.2, 105]], TILT = 55 * PI / 180;
function lotOf(i, j) {
  const key = i + ',' + j; let L_ = LOTS.get(key); if (L_) return L_;
  const type = mallType(i, j), kind = MALLS[type].park, X0 = i * B, Y0 = j * B, spots = [], posts = [], lines = [];
  const add = (u, v, h, w, l, row) => spots.push({ x: X0 + u, y: Y0 + v, h, w, l, row, free: false });
  if (kind === 'tight' || kind === 'cols') {
    const w = kind === 'tight' ? 2.55 : 2.6, rows = [[14.6, 0], [19.8, PI], [31.4, PI], [36.6, 0], [48.2, 0], [53.4, PI]];
    rows.forEach(([v, h], r) => {
      for (const [a, b] of SIDES) {
        let u = a, n = 0;
        while (u + w <= b + .01) {
          if (kind === 'cols' && n % 3 === 0) { if (r % 2 === 0) posts.push({ x: X0 + u + .35, y: Y0 + v + 5.2, pillar: 1 }); u += .7; if (u + w > b + .01) break; }
          add(u + w / 2, v + 2.6, h, w, 5.2, r); u += w; n++;
        }
        if (kind === 'tight' && r % 2 === 0) posts.push({ x: X0 + (a < 60 ? a - 1.1 : b + .9), y: Y0 + v + 5.2, isle: 1 });
      }
      if (r % 2 === 0) for (const [a, b] of SIDES) lines.push([a, v + 5.13, b, v + 5.27]);
    });
  } else if (kind === 'angle') {
    const w = 2.6, l = 5.2, rh = l * Math.sin(TILT) + w * Math.cos(TILT), step = w / Math.sin(TILT);
    [14.2, 14.2 + rh, 32.4, 32.4 + rh, 50.6, 50.6 + rh].forEach((v, r) => {
      const lean = [1, -1, -1, 1, 1, -1][r], h = Math.atan2(lean * Math.cos(TILT), Math.sin(TILT)) + (r % 2 ? PI : 0);
      for (const [a, b] of SIDES) for (let u = a + 2.5; u + 2.5 <= b; u += step) add(u + step / 2 - .6, v + rh / 2, h, w, l, r);
    });
    for (const v of [14.2 + rh, 32.4 + rh, 50.6 + rh]) for (const [a, b] of SIDES) lines.push([a, v - .07, b, v + .07]);
  } else {
    [14.2, 16.6, 24.8, 27.2, 35.4, 37.8, 46, 48.4, 56.6, 59].forEach((v, r) => {
      for (const [a, b] of SIDES) { for (let k = 0; k < 7; k++) add(a + 1.0 + k * 5.7 + 2.85, v + 1.2, PI / 2, 2.4, 5.7, r); if (r % 2 === 0) posts.push({ x: X0 + a + .1, y: Y0 + v + 2.4, isle: 1, small: 1 }); }
      if (r % 2 === 0) for (const [a, b] of SIDES) lines.push([a + 1.5, v + 2.33, b, v + 2.47]);
    });
  }
  /* вільних місць дуже мало, і жодного в першому ряду біля в’їзду */
  const order = spots.map((s, n) => [hs(i * 13 + n, j * 7 - n, 190), n]).filter(q => spots[q[1]].row > 1).sort((a, b) => a[0] - b[0]);
  /* спершу так, щоб два вільні місця не стояли впритул одне до одного */
  const taken = [], need = MALLS[type].free;
  const touch = (a, b) => { const dy = Math.abs(a.y - b.y), dx = Math.abs(a.x - b.x); return dy < .6 ? dx < (kind === 'parallel' ? 6.5 : a.w * 1.75) : kind !== 'parallel' && dy < 5.6 && dx < 1.6; };
  for (const strict of [true, false]) for (const [, n] of order) { if (taken.length >= need) break; const s = spots[n]; if (s.free || strict && taken.some(o => touch(o, s))) continue; s.free = true; taken.push(s); }
  spots.forEach((s, n) => {
    if (s.free) return;
    const q = hs(i + n, j * 3 + n, 191), ty = PKT[(q * 977 | 0) % PKT.length], par = kind === 'parallel', shift = (hs(n, i, 192) - .5) * (par ? .3 : .16);
    s.car = { x: s.x + (par ? shift : Math.cos(s.h) * shift), y: s.y - (par ? 0 : Math.sin(s.h) * shift), h: s.h + (hs(n, j, 193) > .5 && kind !== 'angle' ? PI : 0), l: TY[ty].l * .96, w: 1.76, v: 0, ty, col: COLS[(q * 97 | 0) % COLS.length], brake: false, dmg: 0, park: 1 };
  });
  for (const p of posts) { p.h = 0; p.v = 0; p.w = p.pillar ? .55 : p.small ? 1.2 : 1.6; p.l = p.pillar ? .55 : p.small ? 1.6 : 8; }
  L_ = { type, spots, posts, lines }; if (LOTS.size > 60) LOTS.clear(); LOTS.set(key, L_); return L_;
}
function mallCars(i, j) {
  const L_ = lotOf(i, j), near = o => Math.abs(o.x - S.x) < 72 && Math.abs(o.y - S.y) < 72;
  for (const s of L_.spots) if (s.car && near(s.car)) STAT.push(s.car);
  for (const p of L_.posts) if (near(p)) STAT.push(p);
}

/* ---------- спільні деталі ТРЦ ---------- */
const RESTO = [['🍣 СУШІ «ХВИЛЯ»', '#9b1c31'], ['🍔 БУРГЕРНЯ «БОБЕР»', '#7a4a12'], ['🍝 ТРАТОРІЯ «БАЗИЛІК»', '#2f6b2f'], ['🥟 ВАРЕНИЧНА «МАКІТРА»', '#8c2f1b'], ['🍕 ПІЦА «МІСЯЦЬ»', '#c2571a'], ['☕ КАВ’ЯРНЯ «ЗЕРНО»', '#4a3022'], ['🥩 ГРИЛЬ «ЖАРИНКА»', '#2b2b30'], ['🍰 КОНДИТЕРСЬКА «БЕЗЕ»', '#a2386e']];
const BOUT = [['👗 БУТИК «ШОВК»', '#7b2d5e'], ['👠 ВЗУТТЯ «ПІДБІР»', '#32302f'], ['💎 ПРИКРАСИ «ПЕРЛИНА»', '#1d4e63'], ['👜 СУМКИ «ЗАМША»', '#6a432a'], ['⌚ ГОДИННИКИ «МИТЬ»', '#23395d'], ['💄 КОСМЕТИКА «РУМ’ЯНЕЦЬ»', '#b0365a'], ['🧥 ОДЯГ «КОМІР»', '#3f4a3a'], ['👔 КОСТЮМИ «ДЕНДІ»', '#1c2430']];
/* панорамна вітрина: бутик із манекенами або ресторан зі столиками */
const panorama = (resto, v) => tex('pan' + resto + v, 256, 160, () => {
  const gr = X.createLinearGradient(0, 0, 0, 160); gr.addColorStop(0, resto ? '#7a3f1e' : '#dcecf5'); gr.addColorStop(1, resto ? '#e2a35a' : '#f6e7bd'); X.fillStyle = gr; X.fillRect(0, 0, 256, 160);
  if (resto) {
    for (const x of [45, 128, 211]) { X.strokeStyle = '#2b1a10'; X.lineWidth = 2; X.beginPath(); X.moveTo(x, 0); X.lineTo(x, 34); X.stroke(); circ(x, 40, 11, '#ffe9a8'); X.fillStyle = '#3a2214'; X.fillRect(x - 25, 112, 50, 6); X.fillRect(x - 3, 118, 6, 34); for (const e of [-1, 1]) { circ(x + e * 28, 88, 9, '#40281c'); X.fillRect(x + e * 28 - 9, 98, 18, 34); X.fillRect(x + e * 36 - 3, 96, 5, 58); } circ(x - 8, 108, 4, '#fff'); circ(x + 9, 108, 4, '#fff'); }
  } else {
    const dress = [['#b0365a', '#23395d', '#2f6b4a'], ['#222', '#c9772b', '#6b3fa0'], ['#d8d3c8', '#a8242c', '#1d6a7a']][v % 3];
    [48, 128, 208].forEach((x, k) => { circ(x, 40, 11, '#c9b9a8'); X.fillStyle = dress[k]; X.beginPath(); X.moveTo(x - 13, 54); X.lineTo(x + 13, 54); X.lineTo(x + 8, 90); X.lineTo(x + 24, 136); X.lineTo(x - 24, 136); X.lineTo(x - 8, 90); X.fill(); X.fillStyle = '#8d7a68'; X.fillRect(x - 2, 136, 4, 16); X.fillRect(x - 20, 150, 40, 6); });
  }
  X.fillStyle = 'rgba(255,255,255,.2)'; X.beginPath(); X.moveTo(30, 0); X.lineTo(72, 0); X.lineTo(18, 160); X.lineTo(0, 160); X.lineTo(0, 90); X.fill();
  X.strokeStyle = '#1d232b'; X.lineWidth = 8; X.strokeRect(0, 0, 256, 160); X.lineWidth = 4; X.beginPath(); X.moveTo(86, 0); X.lineTo(86, 160); X.moveTo(170, 0); X.lineTo(170, 160); X.stroke();
});
const sbd = (list, k, x, y, z, w, h, lit) => { const [name, bg] = list[k % list.length]; decal(x, y, z, w, h, 0, -1, board('m_' + name, name, bg), { lit: lit === undefined ? .45 + nightV * .55 : lit }); };
/* столик із парасолькою та гостями */
function cafe(x, y, z, c, k) {
  box(x, y, 0, .08, .08, z, z + 2.35, [190, 190, 195]); cone(x, y, 1.35, z + 2.05, z + 2.65, S.season === 2 ? [226, 232, 236] : c, 8);
  cyl(x, y, .55, z + .72, z + .82, [236, 230, 218], 8);
  for (const e of [-1, 1]) { box(x + e * .95, y, 0, .45, .45, z + .38, z + .48, [90, 60, 40]); box(x + e * 1.15, y, 0, .08, .45, z + .48, z + 1, [90, 60, 40]); }
  if (k % 3 && Math.hypot(x - CX, y - CY) < 70) pedB3({ k: 0, col: ['#2980b9', '#c0392b', '#27ae60', '#8e44ad'][k % 4], ph: 0 }, x + (k % 2 ? .95 : -.95), y + .05, z);
}
function door(x, y, w) { decal(x, y, .05, w, 4.3, 0, -1, tex('mdoor', 256, 128, () => { X.fillStyle = '#223646'; X.fillRect(0, 0, 256, 128); for (let k = 0; k < 4; k++) { const gr = X.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#bfe4f5'); gr.addColorStop(1, '#f2e2ae'); X.fillStyle = gr; X.fillRect(8 + k * 62, 10, 54, 118); X.fillStyle = '#9aa4ac'; X.fillRect(31 + k * 62, 58, 4, 26); } }), { lit: .4 + nightV * .6 }); }
function title(x, y, z, w, t, bg) { box(x, y + .35, 0, w + .8, .6, z - .3, z + w * .15 + .3, [32, 36, 46]); decal(x, y - .02, z, w, w * .15, 0, -1, board('t_' + t, t, bg, 1024, 154), { lit: .65 + nightV * .35 }); }
/* ряд панорамних вітрин з вивісками над ними */
function shopRow(x0, x1, y, step, offset, hh) {
  const n = Math.round((x1 - x0) / step), w = (x1 - x0) / n;
  for (let k = 0; k < n; k++) {
    const x = x0 + w * (k + .5), resto = (k + offset) % 2 === 0, close = Math.hypot(x - CX, y - CY) < 170;
    decal(x, y, .15, w - .5, hh, 0, -1, panorama(resto, k + offset), { lit: .25 + nightV * .75 });
    if (close) sbd(resto ? RESTO : BOUT, k + offset, x, y - .06, hh + .35, w - .8, 1.15);
  }
}
const front = Y0 => Y0 + 78;

/* 1. ЛАЗУР: хвиляста скляна споруда з круглим атріумом, куполом і рестораном на даху */
function mallGlass(X0, Y0, near, mini) {
  const cx = X0 + 60, f = front(Y0), blue = [178, 214, 236];
  for (const e of [-1, 1]) for (let k = 0; k < 7; k++) {
    const x = cx + e * (14.2 + k * 5.55), off = Math.sin(k * 1.05) * 1.7, h = e < 0 ? 15 : 19;
    house(x, (f + off + Y0 + 111.5) / 2, 5.6, Y0 + 111.5 - f - off, 5.3, h, blue, 'glass');
    box(x, f + off - .25, 0, 5.75, .8, 5, 5.7, [244, 246, 250]); box(x, f + off - .15, 0, 5.75, .6, 10.1, 10.45, [244, 246, 250]); box(x, f + off - .05, 0, 5.75, .45, h, h + .55, [90, 205, 225], { lit: nightV });
  }
  box(cx, Y0 + 96.5, 0, 103, 30, 0, 5, [70, 90, 108]);
  shopRow(X0 + 9, X0 + 48, f - 1.9, 7.8, 0, 3.5); shopRow(X0 + 72, X0 + 111, f - 1.9, 7.8, 3, 3.5);
  /* круглий атріум і купол */
  const R_ = 10.5, cy = f + 2.5, N = 14, ring = (r, z) => Array.from({ length: N + 1 }, (_, k) => { const a = PI / 2 + k / N * PI; return [cx + Math.sin(a) * r, cy + Math.cos(a) * r, z]; });
  const lo = ring(R_, 5.4), hi = ring(R_, 23);
  for (let k = 0; k < N; k++) { const P = [lo[k], lo[k + 1], hi[k + 1], hi[k]], uv = [[k / 4, 1.5], [(k + 1) / 4, 1.5], [(k + 1) / 4, 0], [k / 4, 0]]; poly(P, [196, 232, 248], { tex: facade('glass'), uv, lit: .25 }); if (nightV > .25) poly(P.map(p => [p[0], p[1] - .06, p[2]]), [255, 255, 255], { tex: facade('glass', true), uv, add: 1, a: nightV }); }
  for (const z of [5.3, 11.2, 17.1, 23]) { const a = ring(R_ + .25, z), b = ring(R_ + .25, z + .4); for (let k = 0; k < N; k++) poly([a[k], a[k + 1], b[k + 1], b[k]], [246, 248, 252], { lit: .25 }); }
  let prev = ring(R_, 23.4);
  for (let s = 1; s <= 4; s++) { const a = s / 4 * PI / 2, next = ring(R_ * Math.cos(a), 23.4 + Math.sin(a) * 6.5); for (let k = 0; k < N; k++) poly([prev[k], prev[k + 1], next[k + 1], next[k]], mul([110, 200, 222], .75 + .25 * Math.sin(k * .45)), { lit: .2 + nightV * .5 }); prev = next; }
  box(cx, cy - 2, 0, .3, .3, 29, 35, [220, 224, 230]); if (nightV > .25) lamp3(cx, cy - 2, 35, 2.2, [120, 220, 255], nightV);
  box(cx, f - 9.2, 0, 13, 4.6, 4.7, 5.15, [40, 120, 150]); for (const e of [-6, 6]) cyl(cx + e, f - 11, .22, 0, 4.7, [232, 236, 240]);
  door(cx, f - 8.15, 11.5);
  title(cx, f - 11.7, 5.55, 18, '◆ ' + MALLS[0].name, MALLS[0].bg);
  if (mini) return;
  /* ресторанна тераса на даху лівого крила */
  decal(X0 + 28, f - 1.2, 15.7, 26, 2.1, 0, -1, board('roofL', '🍽 РЕСТОРАН НА ДАХУ «ПАНОРАМА»', '#7a2d4a', 1024, 84), { lit: .8 });
  if (near < 150) for (let k = 0; k < 7; k++) { cafe(X0 + 13 + k * 5.6, f + 3 + (k % 2) * 2, 15, [[214, 60, 60], [244, 190, 60]][k % 2], k); box(X0 + 11 + k * 5.6, f + .2, 0, .1, .1, 15.5, 16.7, [220, 222, 226]); if (nightV > .3) lamp3(X0 + 11 + k * 5.6, f + .2, 16.9, .7, [255, 210, 120], nightV); }
  /* великий екран на правому крилі */
  const ad = (S.time / 5 | 0) % 3; box(X0 + 91, f - .4, 0, 25, .5, 11, 18.4, [20, 22, 28]);
  decal(X0 + 91, f - .72, 11.35, 24.2, 6.7, 0, -1, board('scr' + ad, ['ЗНИЖКИ ДО −50% 🛍', 'КІНО • ЇЖА • МОДА ✨', 'СМАЧНОГО НА ФУДКОРТІ 🍜'][ad], ['#c2185b', '#1565c0', '#e65100'][ad], 768, 216), { lit: 1 });
  if (near < 120) for (let k = 0; k < 4; k++) { cafe(X0 + 74 + k * 7, f - 4.6, 0, [60, 150, 190], k + 1); cafe(X0 + 18 + k * 7, f - 4.6, 0, [60, 150, 190], k + 2); }
}

/* 2. СОНЯЧНИЙ: старовинний пасаж з арками, колонами, годинником і банями */
function mallClassic(X0, Y0, near, mini) {
  const cx = X0 + 60, f = front(Y0), cream = [244, 222, 176], stone = [250, 242, 222], roof = S.season === 2 ? [222, 230, 236] : [62, 118, 104];
  box(cx, Y0 + 96.8, 0, 103, 29.4, 0, 5.4, [196, 164, 124]);
  house(cx, Y0 + 98, 103, 27, 5.4, 15, cream, 'brick');
  /* мансардний дах */
  const x0 = cx - 51.8, x1 = cx + 51.8, ya = Y0 + 84.2, yb = Y0 + 112;
  poly([[x0, ya, 15], [x1, ya, 15], [x1 - 3, ya + 4, 19.5], [x0 + 3, ya + 4, 19.5]], roof); poly([[x0 + 3, ya + 4, 19.5], [x1 - 3, ya + 4, 19.5], [x1 - 3, yb - 4, 19.5], [x0 + 3, yb - 4, 19.5]], mul(roof, .85));
  for (const [a, d] of [[x0, 3], [x1, -3]]) poly([[a, ya, 15], [a + d, ya + 4, 19.5], [a + d, yb - 4, 19.5], [a, yb, 15]], mul(roof, .75));
  for (let x = x0 + 8; x < x1 - 6; x += 9) if (Math.abs(x - cx) > 14) { box(x, ya + 1.8, 0, 2.2, 1.6, 15.4, 17.6, stone); cone(x, ya + 1.8, 1.7, 17.6, 19.1, roof, 4, PI / 4); }
  /* аркада з вітринами */
  shopRow(X0 + 9, X0 + 47, f + 3.95, 6.4, 1, 3.4); shopRow(X0 + 73, X0 + 111, f + 3.95, 6.4, 4, 3.4);
  const arch = tex('arch', 256, 220, () => { X.fillStyle = '#f2e4c2'; X.fillRect(0, 0, 256, 220); X.globalCompositeOperation = 'destination-out'; X.beginPath(); X.moveTo(26, 220); X.lineTo(26, 128); X.arc(128, 128, 102, PI, 0); X.lineTo(230, 220); X.fill(); X.globalCompositeOperation = 'source-over'; X.strokeStyle = '#b58a52'; X.lineWidth = 9; X.beginPath(); X.moveTo(26, 220); X.lineTo(26, 128); X.arc(128, 128, 102, PI, 0); X.lineTo(230, 220); X.stroke(); X.fillStyle = '#b58a52'; X.fillRect(116, 8, 24, 30); X.fillRect(0, 0, 256, 8); });
  for (let k = 0; k < 18; k++) { const x = X0 + 9 + k * 6 + (k > 8 ? 0 : 0); if (x > X0 + 45 && x < X0 + 69) continue; decal(x + 3, f - .05, 0, 6, 5.5, 0, -1, arch, { lit: nightV * .5 }); if (near < 140) { cyl(x, f - .35, .34, 0, 3.1, stone, 8); box(x, f - .35, 0, 1, 1, 3.1, 3.4, [214, 190, 148]); } if (nightV > .3 && near < 120) lamp3(x, f - .7, 3.8, 1, [255, 200, 110], nightV * .8); }
  /* тераса з ресторанами над аркадою */
  for (const [a, b] of [[8.8, 46], [74, 111.2]]) { box(X0 + (a + b) / 2, f + 1.9, 0, b - a, 4.6, 5.45, 5.9, stone); box(X0 + (a + b) / 2, f - .3, 0, b - a, .22, 6.75, 6.95, [196, 164, 112]); if (near < 150) for (let x = a + .4; x < b; x += 1.1) box(X0 + x, f - .3, 0, .22, .22, 5.9, 6.75, stone); }
  if (near < 150) for (let k = 0; k < 5; k++) { cafe(X0 + 13 + k * 7.6, f + 1.8, 5.9, [186, 52, 46], k); cafe(X0 + 78 + k * 7.6, f + 1.8, 5.9, [46, 108, 78], k + 2); }
  sbd(RESTO, 2, X0 + 27, Y0 + 84.3, 12.3, 15, 1.9); sbd(RESTO, 3, X0 + 93, Y0 + 84.3, 12.3, 15, 1.9);
  /* центральний портал із фронтоном і годинником */
  house(cx, f + 5.5, 25, 11, 6.4, 20, [248, 230, 190], 'brick'); box(cx, f + 5.5, 0, 25, 11, 0, 6.4, [214, 184, 140]);
  for (const e of [-11.2, -7.4, 7.4, 11.2]) { cyl(cx + e, f - 2.2, .62, 0, 12.6, stone, 10); box(cx + e, f - 2.2, 0, 1.7, 1.7, 12.6, 13.2, [214, 190, 148]); box(cx + e, f - 2.2, 0, 1.7, 1.7, 0, .6, [214, 190, 148]); }
  box(cx, f - 1.3, 0, 26, 3.6, 13.2, 14.4, stone);
  poly([[cx - 13.5, f - 3.12, 14.4], [cx + 13.5, f - 3.12, 14.4], [cx, f - 3.12, 21.4]], [250, 238, 210]); poly([[cx - 11.5, f - 3.18, 14.9], [cx + 11.5, f - 3.18, 14.9], [cx, f - 3.18, 20.6]], [226, 196, 148]);
  for (const e of [-1, 1]) poly([[cx + e * 13.9, f - 3.2, 14.4], [cx, f - 3.2, 21.9], [cx, f + .6, 21.9], [cx + e * 13.9, f + .6, 14.4]], roof);
  decal(cx, f - 3.26, 15.4, 4, 4, 0, -1, tex('clock' + ((S.time / 20 | 0) % 12), 128, 128, () => { circ(64, 64, 62, '#7a5a2a'); circ(64, 64, 55, '#fdf8ea'); X.strokeStyle = '#222'; for (let k = 0; k < 12; k++) { const a = k * TAU / 12; X.lineWidth = 3; X.beginPath(); X.moveTo(64 + Math.sin(a) * 44, 64 - Math.cos(a) * 44); X.lineTo(64 + Math.sin(a) * 52, 64 - Math.cos(a) * 52); X.stroke(); } const h = ((S.time / 20 | 0) % 12) * TAU / 12; X.lineWidth = 6; X.beginPath(); X.moveTo(64, 64); X.lineTo(64 + Math.sin(h) * 30, 64 - Math.cos(h) * 30); X.stroke(); X.lineWidth = 4; X.beginPath(); X.moveTo(64, 64); X.lineTo(64, 20); X.stroke(); circ(64, 64, 6, '#7a2d2d'); }), { lit: .5 });
  door(cx, f - .06, 11);
  title(cx, f - 3.7, 7.6, 22, '☀ ' + MALLS[1].name + ' ☀', MALLS[1].bg);
  /* кутові вежі з банями */
  for (const e of [-1, 1]) {
    const x = cx + e * 46.5, y = Y0 + 84.5; cyl(x, y, 5, 0, 22, [240, 214, 166], 14); for (const z of [5.4, 15, 22]) cyl(x, y, 5.35, z, z + .45, stone, 14);
    for (const z of [7.5, 11, 17]) for (const a of [-.7, 0, .7]) { const nx = Math.sin(PI + a), ny = Math.cos(PI + a); decal(x + nx * 5.06, y + ny * 5.06, z, 1.4, 2.4, nx, ny, tex('twin', 64, 112, () => { X.fillStyle = '#8a6a40'; X.beginPath(); X.moveTo(0, 112); X.lineTo(0, 32); X.arc(32, 32, 32, PI, 0); X.lineTo(64, 112); X.fill(); X.fillStyle = '#4d6f8f'; X.beginPath(); X.moveTo(7, 106); X.lineTo(7, 32); X.arc(32, 32, 25, PI, 0); X.lineTo(57, 106); X.fill(); }), { lit: nightV * .9 }); }
    cone(x, y, 5.6, 22.4, 25.5, roof, 14); cyl(x, y, 3.4, 23.6, 27.2, stone, 12); cone(x, y, 4, 27.2, 31.5, roof, 12); box(x, y, 0, .2, .2, 31, 35.5, [230, 190, 70]); if (nightV > .25) lamp3(x, y, 35.6, 1.4, [255, 220, 120], nightV);
  }
  if (!mini && near < 140) { for (const e of [-1, 1]) { fountain(cx + e * 19, f - 4.8); for (let k = 0; k < 3; k++) cafe(cx + e * (29 + k * 6), f - 4.2, 0, e < 0 ? [186, 52, 46] : [226, 158, 40], k); } }
}

/* 3. КВАНТ: темні куби з неоном, кінотеатр, фудкорт і обертовий знак */
function mallNeon(X0, Y0, near, mini) {
  const cx = X0 + 60, f = front(Y0), pulse = .75 + .25 * Math.sin(S.time * 3);
  const neon = (x, y, w, l, z, c) => { box(x, y, 0, w, l, z, z + .22, mul(c, pulse), { lit: 1 }); };
  const cube = (u, v, w, d, z0, z1, rgb, c) => { const x = X0 + u, y = Y0 + v; box(x, y, 0, w, d, z0, z1, rgb); neon(x, y - d / 2 - .04, w + .1, .14, z1 - .25, c); neon(x, y - d / 2 - .04, w + .1, .14, z0, c); for (const e of [-1, 1]) box(x + e * (w / 2 - .12), y - d / 2 - .05, 0, .24, .14, z0, z1, mul(c, pulse), { lit: 1 }); };
  box(cx, Y0 + 97, 0, 103, 29, 0, 5.2, [30, 30, 40]);
  shopRow(X0 + 9, X0 + 49, Y0 + 82.45, 6.7, 2, 3.5); shopRow(X0 + 71, X0 + 111, Y0 + 82.45, 6.7, 5, 3.5);
  cube(24, 94, 31, 31, 5.4, 15, [44, 40, 74], [40, 235, 255]);
  cube(96, 95, 31, 29, 5.4, 22, [52, 30, 68], [255, 60, 200]);
  cube(60, 97, 42, 27, 5.4, 27, [26, 28, 44], [120, 120, 255]);
  cube(37, 92, 18, 21, 15.2, 23, [70, 36, 90], [255, 190, 40]);
  cube(81, 88, 15, 17, 9, 16.5, [28, 60, 80], [60, 255, 160]);
  /* вікна, лаунж-бари та неонові смуги на кубах */
  for (let k = 0; k < 2; k++) decal(X0 + 32.6 + k * 8.8, Y0 + 81.42, 16, 8.4, 5.4, 0, -1, panorama(true, k + 1), { lit: .85 });
  decal(X0 + 81, Y0 + 79.42, 9.8, 14, 5.4, 0, -1, panorama(false, 2), { lit: .85 });
  const strip = (u, v, z, w, c) => box(X0 + u, Y0 + v, 0, w, .12, z, z + .16, mul(c, pulse), { lit: 1 });
  strip(37, 81.4, 15.6, 17.4, [255, 190, 40]); strip(37, 81.4, 21.7, 17.4, [255, 190, 40]); strip(81, 79.4, 9.4, 14.4, [60, 255, 160]); strip(81, 79.4, 15.5, 14.4, [60, 255, 160]);
  for (let k = 0; k < 4; k++) { strip(60, 83.4, 17.9 + k * 2.1, 40 - k * 7, k % 2 ? [255, 60, 200] : [40, 235, 255]); }
  for (let k = 0; k < 9; k++) if (k !== 4) box(X0 + 42 + k * 4.5, Y0 + 83.42, 0, .14, .12, 5.6, 12, mul([120, 120, 255], pulse), { lit: 1 });
  /* фудкорт зі скляною стіною */
  for (let k = 0; k < 4; k++) decal(X0 + 13.3 + k * 7.2, Y0 + 78.42, 6.4, 7, 5.2, 0, -1, panorama(true, k), { lit: .85 });
  decal(X0 + 24, Y0 + 78.36, 12.1, 27, 2.2, 0, -1, board('food', '🍜 ФУДКОРТ «ОРБІТА»: 12 РЕСТОРАНІВ', '#8a1e63', 1024, 84), { lit: 1 });
  /* кінотеатр */
  const film = (S.time / 6 | 0) % 3; decal(X0 + 96, Y0 + 80.42, 15.6, 26, 3.4, 0, -1, board('cine', '🎬 КІНОТЕАТР «ГАЛАКТИКА»', '#4a0f6e', 1024, 134), { lit: 1 });
  [0, 1, 2].forEach(k => decal(X0 + 87 + k * 9, Y0 + 80.4, 7, 6.6, 8, 0, -1, tex('film' + (k + film) % 3, 128, 160, () => { const n = (k + film) % 3, gr = X.createLinearGradient(0, 0, 128, 160); gr.addColorStop(0, ['#0d3b66', '#5a0f2e', '#0f4d34'][n]); gr.addColorStop(1, ['#f4a259', '#ffd166', '#9ef01a'][n]); X.fillStyle = gr; X.fillRect(0, 0, 128, 160); txt(['🚀', '🐉', '🌴'][n], 64, 68, 60, '#fff'); fitTxt(['ЗОРЯНИЙ ШЛЯХ', 'ОСТАННІЙ ДРАКОН', 'ДИКИЙ ОСТРІВ'][n], 64, 136, 18, '#fff', 118); X.strokeStyle = '#fff'; X.lineWidth = 4; X.strokeRect(3, 3, 122, 154); }), { lit: .9 }));
  for (let k = 0; k < 4; k++) sbd(BOUT, k + 2, X0 + 45 + k * 10, Y0 + 83.4, 13 + (k % 2) * 3.4, 9, 1.7, 1);
  /* вхід-портал */
  for (const e of [-7.6, 7.6]) { box(cx + e, Y0 + 79.5, 0, 1.4, 7, 0, 9.4, [20, 20, 32]); box(cx + e, Y0 + 75.95, 0, .3, .14, 0, 9.4, mul([40, 235, 255], pulse), { lit: 1 }); }
  box(cx, Y0 + 79.5, 0, 16.6, 7, 8.2, 9.4, [20, 20, 32]); neon(cx, Y0 + 75.95, 16.6, .14, 8.15, [255, 60, 200]);
  door(cx, Y0 + 82.42, 12.4);
  title(cx, Y0 + 75.4, 9.6, 21, '⬢ ' + MALLS[2].name + ' ⬢', MALLS[2].bg);
  /* обертовий знак на даху */
  const a = S.time * .7; box(cx, Y0 + 95, 0, .6, .6, 27, 31, [190, 195, 210]); box(cx, Y0 + 95, a, 6, 6, 31, 36.5, [90, 60, 190], { lit: .75 }); box(cx, Y0 + 95, a, 6.3, 6.3, 33.5, 33.9, [40, 235, 255], { lit: 1 });
  if (nightV > .25) { lamp3(cx, Y0 + 95, 34, 9, [140, 100, 255], .7 * nightV); for (const [u, v, c] of [[24, 78, [40, 235, 255]], [96, 80, [255, 60, 200]], [60, 76, [120, 120, 255]]]) lamp3(X0 + u, Y0 + v, 6, 7, c, .45 * nightV); }
  if (!mini && near < 130) for (const e of [-1, 1]) for (let k = 0; k < 5; k++) { cafe(cx + e * (14 + k * 7.2), Y0 + 73.5, 0, [[120, 70, 220], [20, 170, 200]][k % 2], k + 1); box(cx + e * (10 + k * 8), Y0 + 70.2, 0, .35, .35, 0, .8, mul([40, 235, 255], pulse), { lit: 1 }); }
}

/* 4. КАШТАН: дерев’яні тераси-сходинки з садами та скляна оранжерея */
function mallEco(X0, Y0, near, mini) {
  const cx = X0 + 60, f = front(Y0), wood = [178, 124, 74], green = S.season === 2 ? [232, 238, 242] : S.season === 1 ? [168, 140, 52] : [92, 156, 68];
  const tiers = [[0, 5.2, 77.5, [8.8, 47], [73, 111.2]], [5.2, 9.8, 83, [11, 46], [74, 109]], [9.8, 14.4, 89, [15, 45], [75, 105]], [14.4, 18.6, 96, [21, 44], [76, 99]]];
  tiers.forEach(([z0, z1, v, ...wings], t) => {
    for (const [a, b] of wings) {
      const u = (a + b) / 2, w = b - a, y = (Y0 + v + Y0 + 112) / 2, d = 112 - v;
      box(X0 + u, y, 0, w, d, z0, z1, mul(wood, 1 - t * .06)); box(X0 + u, y, 0, w + .6, d + .5, z1, z1 + .35, [230, 214, 182]);
      poly([[X0 + a + .3, Y0 + v + .3, z1 + .37], [X0 + b - .3, Y0 + v + .3, z1 + .37], [X0 + b - .3, Y0 + v + 6, z1 + .37], [X0 + a + .3, Y0 + v + 6, z1 + .37]], green);
      if (t) for (let x = a + 3.3; x < b - 2; x += 5.6) decal(X0 + x, Y0 + v - .05, z0 + .8, 4.6, z1 - z0 - 1.3, 0, -1, panorama(t === 2 || (x | 0) % 2 === 0, x | 0), { lit: .2 + nightV * .75 });
      for (let x = a + .5; x < b; x += 1.4) if (near < 130) box(X0 + x, Y0 + v - .22, 0, .22, .18, z0 + (t ? .1 : 4.5), t ? z0 + .75 : z1, [138, 92, 52]);
      if (!mini && near < 160) for (let x = a + 2; x < b - 1; x += 5.4) { if ((x | 0) % 3 === 0) fir(X0 + x, Y0 + v + 3.5, .62); else bush(X0 + x, Y0 + v + 1.6, 1.15); if (t === 1) cafe(X0 + x + 2.6, Y0 + v + 2.4, z1 + .35, [214, 120, 40], x | 0); }
    }
  });
  /* без цього кущі стояли б на землі: сади на терасах */
  if (!mini && near < 170) tiers.forEach(([, z1, v, ...wings], t) => { for (const [a, b] of wings) for (let x = a + 2.4; x < b - 2; x += 4.2) cone(X0 + x, Y0 + v + 4.6, 1.1 + hs(x | 0, t) * .8, z1 + .3, z1 + 2 + hs(t, x | 0) * 2, leafC((x + t) | 0), 6); });
  shopRow(X0 + 9, X0 + 46.6, Y0 + 77.4, 7.5, 0, 3.3); shopRow(X0 + 73.4, X0 + 111, Y0 + 77.4, 7.5, 3, 3.3);
  /* скляна оранжерея з арковим дахом */
  const gy0 = Y0 + 78, gy1 = Y0 + 111.5, half = 13, wall = 11, N = 10, arcP = (k, y) => { const a = -PI / 2 + k / N * PI; return [cx + Math.sin(a) * half, y, wall + Math.cos(a) * 9.5]; };
  box(cx, (gy0 + gy1) / 2 + 3, 0, 25.6, gy1 - gy0 - 6, 0, wall, [196, 228, 214]);
  for (let k = 0; k < N; k++) poly([arcP(k, gy0), arcP(k + 1, gy0), arcP(k + 1, gy1), arcP(k, gy1)], mul([170, 224, 214], .8 + .2 * Math.cos((k - 3) / 3)), { lit: .3 + nightV * .4 });
  const end = [[cx - half, gy0, 0]]; for (let k = 0; k <= N; k++) end.push(arcP(k, gy0)); end.push([cx + half, gy0, 0]); poly(end, [150, 210, 206], { lit: .35 + nightV * .5 });
  for (let k = 0; k <= N; k++) { const p = arcP(k, gy0 - .06), q = arcP(Math.min(N, k + 1), gy0 - .06); if (k < N) poly([p, q, [q[0], q[1], q[2] + .3], [p[0], p[1], p[2] + .3]], [240, 244, 236], { lit: .4 }); box(p[0], gy0 - .08, 0, .18, .1, 0, p[2], [240, 244, 236], { lit: .4 }); }
  for (const z of [5, 8.4, 11]) box(cx, gy0 - .09, 0, half * 2, .1, z, z + .18, [240, 244, 236], { lit: .4 });
  door(cx, gy0 - .18, 10);
  box(cx, gy0 - 4, 0, 14, 7.6, 4.6, 5, [138, 92, 52]); for (const e of [-6.6, 6.6]) for (const d of [-7.4, -.8]) cyl(cx + e, gy0 + d, .28, 0, 4.6, [138, 92, 52]);
  title(cx, gy0 - 8.1, 5.35, 19, '🌳 ' + MALLS[3].name + ' 🌳', MALLS[3].bg);
  sbd(RESTO, 5, cx - 7, gy0 - .22, 11.6, 11, 1.5); sbd(RESTO, 6, cx + 7, gy0 - .22, 11.6, 11, 1.5);
  for (let k = 0; k < 6; k++) box(X0 + 79 + k * 4.2, Y0 + 104, .0, 3.2, 4.5, 18.95, 19.35, [34, 58, 96]);
  if (!mini && near < 130) { for (const e of [-1, 1]) for (let k = 0; k < 5; k++) { const x = cx + e * (17 + k * 7.6); cafe(x, Y0 + 73.2, 0, [[96, 150, 60], [230, 186, 80]][k % 2], k); if (k % 2) plant(x + e * 3.6, Y0 + 71.4, .75, k + 1); } }
}

/* ---------- ділянка ТРЦ цілком ---------- */
function mallB(i, j, mini) {
  const X0 = i * B, Y0 = j * B, type = mallType(i, j), M = MALLS[type], near = Math.hypot(X0 + 60 - CX, Y0 + 55 - CY);
  rect(X0 + RW, Y0 + 7.5, X0 + B - RW, Y0 + 69.5, S.season === 2 ? '#767c85' : M.ground, .012);
  rect(X0 + RW, Y0 + 69.5, X0 + B - RW, Y0 + 112, S.season === 2 ? '#d9e0e5' : ['#c9cdd2', '#d8c4a0', '#4a4858', '#bca27c'][type], .014);
  rect(X0 + 8.5, Y0 + 69.3, X0 + 111.5, Y0 + 69.75, '#e6e2d6', .02);
  [mallGlass, mallClassic, mallNeon, mallEco][type](X0, Y0, near, mini);
  if (mini) return;
  const L_ = lotOf(i, j);
  if (near < 190) {
    /* розмітка кожного місця: бічні лінії вздовж напряму авто */
    for (const s of L_.spots) {
      if (Math.hypot(s.x - CX, s.y - CY) > 110) continue;
      const sn = Math.sin(s.h), cs = Math.cos(s.h), P = (a, b) => [s.x + sn * a + cs * b, s.y + cs * a - sn * b, .031];
      for (const e of [-1, 1]) flat([P(-s.l / 2, e * s.w / 2 - .06), P(s.l / 2, e * s.w / 2 - .06), P(s.l / 2, e * s.w / 2 + .06), P(-s.l / 2, e * s.w / 2 + .06)], M.line);
    }
    for (const [a, b, c, d] of L_.lines) rect(X0 + a, Y0 + b, X0 + c, Y0 + d, M.line, .032);
  }
  /* стрілки, пішохідний перехід, ліхтарі, в’їзд */
  const aisles = { tight: [11, 28, 45, 63.5], cols: [11, 28, 45, 63.5], angle: [11, 29.2, 47.4, 65.5], parallel: [11, 21.7, 32.3, 42.9, 53.5, 65] }[M.park];
  aisles.forEach((v, r) => { for (const u of [30, 90]) { const d = r % 2 ? -1 : 1; rect(X0 + u - 1.6, Y0 + v - .13, X0 + u + 1.6, Y0 + v + .13, '#f4d03f', .03); flat([[X0 + u + d * 1.5, Y0 + v - .55, .03], [X0 + u + d * 2.9, Y0 + v, .03], [X0 + u + d * 1.5, Y0 + v + .55, .03]], '#f4d03f'); } });
  for (let u = 53; u < 67; u += 1.5) rect(X0 + u, Y0 + 66.4, X0 + u + .8, Y0 + 69.2, '#f2f2f2', .033);
  if (near < 160) {
    for (const v of [11, 38, 66]) for (const [u, d] of [[9.4, 1], [110.6, -1]]) lamp(X0 + u, Y0 + v, type === 1 ? 1 : 0, d);
    for (let v = 18; v < 64; v += 9) { plant(X0 + 8.4, Y0 + v, .7, type === 3 ? 0 : 1 + (v | 0)); plant(X0 + 111.6, Y0 + v, .7, type === 3 ? 0 : 1 + (v | 0)); }
    for (const u of [52.4, 67.6]) { box(X0 + u, Y0 + 8.4, 0, .3, .3, 0, 3, [70, 74, 82]); decal(X0 + u, Y0 + 8.18, 2.5, 1.2, 1.2, 0, -1, tex('inP', 96, 96, () => { X.fillStyle = '#1b5fd0'; X.fillRect(0, 0, 96, 96); txt('P', 48, 40, 60, '#fff'); txt('⬆', 48, 80, 26, '#fff'); }), { lit: .5 }); }
  }
  const px = X0 + RW + 2.4, py = Y0 + 7.9; box(px, py, 0, .35, .35, 0, 4.2, [70, 74, 82]); box(px, py, 0, 4.6, .35, 4.2, 6.5, [40, 44, 52]);
  for (const e of [-1, 1]) decal(px, py + e * .2, 4.3, 4.4, 2.1, 0, e, board('mp' + type, '🅿 ' + M.name, M.bg, 512, 256), { lit: .6 });
  signB('parking', X0 + RW + 1, Y0 + 16);
  for (let k = 0; k < 8; k++) { const t = (S.time * .035 + k / 8) % 1, e = k % 2 ? 1 : -1, x = X0 + 60 + e * (5 + t * 44), y = Y0 + 70.4 + (k % 3) * .45; if (near < 90) pedB3({ k: k % 5 === 4 ? 4 : k % 4 === 3 ? 1 : 0, col: ['#c0392b', '#2980b9', '#27ae60', '#f39c12', '#8e44ad'][k % 5], ph: S.time * 5 + k }, x, y); }
}

/* ---------- заїзд і оцінка паркування біля ТРЦ ---------- */
function goMall(i, j) {
  tp(i * B + 61.6, j * B + 9.5, 0);
  const L_ = lotOf(i, j), M = MALLS[L_.type];
  toast('🛍 ' + M.name + ': ' + M.tip + '. Вільних місць: ' + L_.spots.filter(s => s.free).length);
}
function inSpot(s, P) {
  const sn = Math.sin(s.h), cs = Math.cos(s.h);
  return P.every(p => { const dx = p[0] - s.x, dy = p[1] - s.y; return Math.abs(dx * sn + dy * cs) <= s.l / 2 + .3 && Math.abs(dx * cs - dy * sn) <= s.w / 2 + .18; });
}
function mallStep(dt, sp) {
  const c = { i: Math.floor(S.x / B), j: Math.floor(S.y / B) };
  if (!isMall(c.i, c.j)) return;
  if (sp > 22 && S.y - c.j * B > 8 && S.y - c.j * B < 70 && can('lot', 8)) fine(3, 'На парковці їдь повільно (не швидше 20 км/год)');
  if (!(S.hb && sp < .5)) { S.parked = null; return; }
  const P = corners(PL()), L_ = lotOf(c.i, c.j);
  for (let n = 0; n < L_.spots.length; n++) {
    const s = L_.spots[n]; if (!s.free || !inSpot(s, P)) continue;
    const key = 'm' + c.i + ',' + c.j + ',' + n; if (S.parked === key || done[key]) return;
    S.parked = key; done[key] = 1; S.score += 10; $('score').textContent = 'Бали: ' + S.score; toast('✅ Гарно припарковано! +10', 'ok'); tone(660, .15, 'sine', .1); tone(880, .3, 'sine', .1, .16); return;
  }
}

/* ---------- тверді перешкоди ---------- */
function solidAt(x, y) {
  if (HWON) return HW.solid(x, y);
  if (nearRB(x, y, RBO + 1.5)) return null;
  const i = Math.floor(x / B), j = Math.floor(y / B), u = x - i * B, v = y - j * B;
  const ri = Math.round(x / B), ax = Math.abs(x - ri * B), ry = y - j * B;
  if (tunAt(ri, j) && ry > TUN0 - .6 && ry < TUN1 + .6 && ax > RW - .15 && ax < RW + 19) return 'tunnel';
  if (isWater(ri - 1, j) && isWater(ri, j) && !tunAt(ri, j) && ry > rwH(j) + 2 && ry < B - rwH(j + 1) - 2 && ax > rwV(ri) + .25 && ax < rwV(ri) + 6) return 'rail';
  if (hasSTO(ri, j) && x - ri * B > -RW - 13 && x - ri * B < -RW - 8.9 && ry > 65.5 && ry < 80.5) return 'wall';
  if (u > RW + 6.9 && u < RW + 11.9 && v > 25 && v < 49 && shopLot(i, j) && !isWater(i, j)) return 'wall';
  if (isMall(i, j)) return u > 8.5 && u < 111.5 && v > 69.5 && v < 112 ? 'wall' : null;
  if (j === RJ) return u > RW + 4.4 && u < B - RW - 4.4 && v > rwH(j) + 3 && v < B - rwH(j + 1) - 3 ? 'water' : null;
  const e = isWater(i, j) ? RW + 4.4 : RW + 12;
  return u > e && u < B - e && v > e && v < B - e ? (isWater(i, j) ? 'water' : yardPass(i, j, x, y) ? null : 'wall') : null;
}
function carSolid() {
  const P = corners(PL()); let r = null;
  for (let k = 0; k < 4 && !r; k++) { const a = P[k], b = P[(k + 1) % 4]; r = solidAt(a[0], a[1]) || solidAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  return r;
}
function wallHit() {
  const what = carSolid(); if (!what) return;
  const hard = Math.abs(S.speed), mine = wallZone(); S.x = S.px; S.y = S.py; S.h = S.ph0; S.speed *= -.25;
  /* якщо авто вже опинилося всередині стіни — виштовхуємо на дорогу */
  if (carSolid()) { const ri = Math.round(S.x / B), d = Math.sign(ri * B - S.x); S.x += d * .15; }
  if (hard > 3 && can('bld', 1.2)) { S.shake = Math.min(1, .2 + hard / 25); S.flash = S.shake; thud(); burst(S.x + Math.sin(S.h) * 2, S.y + Math.cos(S.h) * 2, 12); hurt(Math.min(40, hard * .7), mine); fine(hard > 12 ? 10 : 3, what === 'tunnel' ? 'Удар об стіну тунелю!' : what === 'rail' ? 'Удар об огорожу мосту!' : what === 'water' ? 'Ледь не з’їхав у воду!' : 'Зіткнення з перешкодою!'); }
}

/* ---------- несподіванки на дорозі ---------- */
let SUR = [];
function surprise(kind, demo) {                       /* demo — виклик із меню ситуацій одразу після телепорту */
  const ax = Math.abs(Math.cos(S.h)) > .7 ? 'v' : 'h', dir = ax === 'v' ? Math.sign(Math.cos(S.h)) : Math.sign(Math.sin(S.h)), idx = Math.round((ax === 'v' ? S.x : S.y) / B), L = laneOf(ax, dir, idx, isAv(ax, idx) && Math.abs((ax === 'v' ? S.x : S.y) - idx * B) < LDIV && kind !== 'door' ? 0 : 1), p = ax === 'v' ? S.y : S.x;
  if (Math.abs((ax === 'v' ? S.x : S.y) - L) > 3.2) return false;
  const at = (d, side) => { const q = p + dir * d, lat = L + (ax === 'v' ? dir : -dir) * side; return ax === 'v' ? [lat, q] : [q, lat]; };
  const hd = ax === 'v' ? (dir > 0 ? 0 : PI) : (dir > 0 ? PI / 2 : -PI / 2);
  if (kind === 'door') {
    /* припарковане авто стоїть біля краю заздалегідь, далеко попереду; дверцята відчиняються, коли під'їдеш */
    if (SUR.length) return false;
    const d = demo ? 48 : AHEAD + 6, q = p + dir * d, m = ((q % B) + B) % B, a = at(d, 3.1);
    if (Math.min(m, B - m) < 30 || segKind(...at(d, 0)) || !demo && !clearSpot(a[0], a[1], 8)) return false;
    SUR.push({ k: 'door', x: a[0], y: a[1], h: hd, open: 0, car: { x: a[0], y: a[1], h: hd, ty: 0, w: 1.8, l: 4.5, col: [60, 90, 170], brake: false, dmg: 0 } });
    return true;
  }
  if (demo) {                                           /* авто для демонстрації: гальмує, коли наздоженеш */
    const a = at(26, 0), c = mkCar(0, a[0], a[1], hd, { cv: 6, col: [235, 150, 30], trap: true }); c.v = 3; return true;
  }
  /* різко гальмує тільки авто, яке вже давно їде перед тобою, — нових машин не створюємо */
  const sp = Math.abs(S.speed) / 3.6, near = Math.max(22, sp * 2.2), fx = Math.sin(S.h), fy = Math.cos(S.h);
  let best = null, bf = near + 45;
  for (const c of cars) {
    if (c.mode !== 'lane' || c.cr || c.twk || c.cyc || c.amb || c.sbus || c.jam || c.panic !== undefined || c.axis !== ax || c.dir !== dir || c.tL !== undefined || c.v < 4 || segKind(c.x, c.y) === 'tunnel') continue;
    const dx = c.x - S.x, dy = c.y - S.y, f = dx * fx + dy * fy, r = dx * Math.cos(S.h) - dy * Math.sin(S.h), to = ax === 'v' ? (c.nj * B - c.y) * dir : (c.ni * B - c.x) * dir;
    if (f > near && f < bf && Math.abs(r) < 1.8 && to > 40) { best = c; bf = f; }
  }
  if (!best) return false;
  best.panic = .4; best.stopFor = 3.5; best.warned = 0; return true;
}
function surStep(dt, sp) {
  if (!EX && !isMall(Math.floor(S.x / B), Math.floor(S.y / B)) && S.time > (S.nextSur || 35) && sp > 18 && onRoad(S.x, S.y)) S.nextSur = surprise(['door', 'brake'][Math.random() * 2 | 0]) ? S.time + 50 + Math.random() * 40 : S.time + 3;
  for (const c of cars) if (c.trap && sp > 12 && Math.hypot(c.x - S.x, c.y - S.y) < Math.max(20, sp * .6)) { c.trap = false; c.panic = .3; c.stopFor = 4; }
  for (let n = SUR.length - 1; n >= 0; n--) {
    const o = SUR[n], dist = Math.hypot(o.x - S.x, o.y - S.y); if (dist > 340 || unseen(o.x, o.y) && (o.x - S.x) * Math.sin(S.h) + (o.y - S.y) * Math.cos(S.h) < 0) { SUR.splice(n, 1); continue; }
    {
      if (!o.said && dist < 70) { o.said = true; toast('🅿 Припаркована машина біля краю. Тримай боковий інтервал!', 'bad'); }
      const ahead = (o.x - S.x) * Math.sin(S.h) + (o.y - S.y) * Math.cos(S.h) > 4;
      if (ahead && sp > 5 && dist < Math.max(20, sp * .6)) o.go = true;
      if (o.go && o.open < 1) { if (o.open === 0) toast('🚪 Відчиняються дверцята!', 'bad'); o.open = Math.min(1, o.open + dt * 2.2); }
      const s = Math.sin(o.h), c = Math.cos(o.h), hx = o.x - c * .92 + s * .6, hy = o.y + s * .92 + c * .6, a = o.open * 1.15;
      o.door = { x: hx - c * Math.sin(a) * .6 - s * Math.cos(a) * .6, y: hy + s * Math.sin(a) * .6 - c * Math.cos(a) * .6, h: o.h + a, w: .14, l: 1.2 };
      const hitDoor = o.open > .2 && obb(PL(), o.door), hitCar = obb(PL(), o.car);
      if (hitDoor || hitCar) { const mine = contactZone(PL(), hitDoor ? o.door : o.car); if (can('doordm', 2)) addDamage(o.car, contactZone(o.car, PL()), 34); S.x = S.px; S.y = S.py; S.h = S.ph0; S.speed *= -.2; if (can('door', 2)) { S.shake = .8; S.flash = .6; thud(); hurt(10, mine); fine(15, hitDoor ? 'Удар у відчинені дверцята!' : 'Зачепив припарковане авто!'); } }
    }
  }
}
function surDraw(mini) {
  for (const o of SUR) {
    if (Math.hypot(o.x - CX, o.y - CY) < (mini ? 150 : 260)) { carItems(o.car, mini); if (o.door) { box(o.door.x, o.door.y, o.door.h, .12, 1.2, .35, 1.05, [90, 130, 215]); box(o.door.x, o.door.y, o.door.h, .08, 1, 1.05, 1.4, [150, 190, 215]); } }
  }
}

/* ---------- сцена ---------- */
/* ---------- v14: річка, набережні та великий арковий міст ---------- */
const WZ = -RIVD, RK = { water: -16, foam: -15, wall: -13, pier: -9, fascia: -8, deck: 12 };   /* порядок шарів землі (від нижчого до вищого) */
/* усе, що нижче дороги (вода, стіни набережної, опори), малюється шарами землі — тоді воно ховається під дорогою моста, а не просвічує крізь неї */
function gp(P, c, key, sh) {
  const q = col(c), arr = bucket(ground_, key), al = q[3] === undefined ? 1 : q[3];
  PSF = sh === undefined ? GSF : sh;
  for (let i = 1; i < P.length - 1; i++) for (const k of [0, i, i + 1]) vtx(arr, P[k], 0, 0, q, al, 0);
}
function gwall(x0, y0, x1, y1, z0, z1, nx, ny, c, key) {                    /* вертикальна стіна; видно лише з боку нормалі */
  if ((CX - x0) * nx + (CY - y0) * ny <= 0) return;
  const P = [[x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1]];
  gp(P, c, key, faceSun(P));
}
function gbox(cx, cy, w, l, z0, z1, c, key) {
  gwall(cx - w / 2, cy - l / 2, cx + w / 2, cy - l / 2, z0, z1, 0, -1, mul(c, .86), key);
  gwall(cx - w / 2, cy + l / 2, cx + w / 2, cy + l / 2, z0, z1, 0, 1, c, key);
  gwall(cx - w / 2, cy - l / 2, cx - w / 2, cy + l / 2, z0, z1, -1, 0, mul(c, .78), key);
  gwall(cx + w / 2, cy - l / 2, cx + w / 2, cy + l / 2, z0, z1, 1, 0, mul(c, .92), key);
}
function gcyl(x, y, r, z0, z1, c, key, n = 12) {
  for (let k = 0; k < n; k++) { const a = k * TAU / n, b = (k + 1) * TAU / n, m = (a + b) / 2; gwall(x + Math.sin(a) * r, y + Math.cos(a) * r, x + Math.sin(b) * r, y + Math.cos(b) * r, z0, z1, Math.sin(m), Math.cos(m), mul(c, .76 + .24 * Math.cos(m - .6)), key); }
}
function ring(x, y, r, z, c, key, n = 14) { gp(Array.from({ length: n }, (_, k) => [x + Math.sin(k * TAU / n) * r, y + Math.cos(k * TAU / n) * r, z]), c, key, GSF); }
/* балка між двома точками (ребро арки, підвіски, зв'язки) */
function strut(x0, y0, z0, x1, y1, z1, w, t, rgb, o) {
  let dx = x1 - x0, dy = y1 - y0, dz = z1 - z0; const Ln = Math.hypot(dx, dy, dz); if (Ln < 1e-6) return;
  dx /= Ln; dy /= Ln; dz /= Ln;
  let sx = 1, sy = 0, sz = 0; if (Math.abs(dx) > .9) { sx = 0; sy = 1; }
  const k = sx * dx + sy * dy + sz * dz; sx -= k * dx; sy -= k * dy; sz -= k * dz; const nn = Math.hypot(sx, sy, sz); sx /= nn; sy /= nn; sz /= nn;
  const ux = dy * sz - dz * sy, uy = dz * sx - dx * sz, uz = dx * sy - dy * sx, hw = w / 2, ht = t / 2;
  const C = (a, b, e) => [(e ? x1 : x0) + sx * a * hw + ux * b * ht, (e ? y1 : y0) + sy * a * hw + uy * b * ht, (e ? z1 : z0) + sz * a * hw + uz * b * ht];
  const Q = [[1, 1], [-1, 1], [-1, -1], [1, -1]], SH = [1.06, .9, .8, .95];
  for (let q = 0; q < 4; q++) { const a = Q[q], b = Q[(q + 1) % 4]; poly([C(a[0], a[1], 0), C(b[0], b[1], 0), C(b[0], b[1], 1), C(a[0], a[1], 1)], mul(rgb, SH[q]), o); }
}

/* ---------- декор: ліхтарі, огорожі, клумби, лавки, площадки ---------- */
const STONE = [196, 192, 182], GOLD = [196, 156, 62], IRON = [34, 40, 44];
function oldLamp(x, y, ax) {                         /* чавунний ліхтар старого стилю з двома плафонами; ax — вісь «рук» ('x' або 'y') */
  const g = [30, 52, 44], dx = ax === 'x' ? 1 : 0, dy = 1 - dx;
  cyl(x, y, .36, 0, .3, g, 8); cyl(x, y, .24, .3, 1, g, 8); cyl(x, y, .11, 1, 3.3, g, 6); cyl(x, y, .2, 1.9, 2.02, GOLD, 6); cyl(x, y, .18, 3.3, 3.42, GOLD, 6);
  for (const e of [-1, 1]) {
    box(x + dx * e * .5, y + dy * e * .5, 0, dx ? 1 : .07, dy ? 1 : .07, 2.75, 2.85, g);
    const lx = x + dx * e, ly = y + dy * e;
    box(lx, ly, 0, .3, .3, 2.9, 3.35, [255, 226, 150], { lit: nightV }); cone(lx, ly, .3, 3.35, 3.6, g, 4, PI / 4);
    if (nightV > .25) lamp3(lx, ly, 3.1, 1.5, [255, 212, 135], .55 * nightV);
  }
  box(x, y, 0, .34, .34, 3.42, 3.9, [255, 226, 150], { lit: nightV }); cone(x, y, .34, 3.9, 4.35, g, 4, PI / 4); cone(x, y, .08, 4.35, 4.65, GOLD, 5);
  if (nightV > .25) lamp3(x, y, 3.7, 2.3, [255, 214, 140], .7 * nightV);
}
function benchR(x, y, face) { box(x, y, 0, 1.8, .5, .4, .52, [150, 95, 50]); box(x, y - face * .24, 0, 1.8, .07, .52, .95, [150, 95, 50]); for (const e of [-.7, .7]) box(x + e, y, 0, .1, .45, 0, .4, IRON); }
function tubPlant(x, y, v) { box(x, y, 0, 1.2, 1.2, 0, .5, STONE); box(x, y, 0, 1, 1, .5, .56, [84, 60, 40]); tree(x, y, .62, v | 0); }
function flowerBed(x, y, w, l, seed) {              /* клумба з квітами (взимку — під снігом) */
  box(x, y, 0, w, l, 0, .32, STONE);
  if (S.season === 2) { box(x, y, 0, w - .3, l - .3, .32, .5, [236, 240, 244]); return; }
  box(x, y, 0, w - .3, l - .3, .32, .42, [84, 60, 40]);
  const cs = S.season === 1 ? [[214, 120, 30], [200, 60, 30], [226, 180, 40], [150, 50, 40]] : [[220, 50, 70], [245, 200, 50], [240, 120, 170], [150, 90, 200], [250, 250, 250]];
  cone(x, y, Math.min(w, l) * .42, .4, .62, [52, 120, 56], 6);
  for (let k = 0, n = Math.min(26, Math.round(w * l * 1.8)); k < n; k++) {
    const fx = x + (hs0(seed, k, 401) - .5) * (w - .6), fy = y + (hs0(seed, k, 402) - .5) * (l - .6), c = cs[(hs0(seed, k, 403) * cs.length) | 0];
    cone(fx, fy, .2, .4, .78 + hs0(seed, k, 404) * .2, c, 5);
  }
}
function glassRail(x0, y0, x1, y1) {                 /* скляна огорожа на кам'яному цоколі зі стовпчиками */
  const alx = y0 === y1, len = Math.hypot(x1 - x0, y1 - y0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, W = (t) => alx ? len : t, Lg = (t) => alx ? t : len;
  box(mx, my, 0, W(.3), Lg(.3), 0, .4, STONE); box(mx, my, 0, W(.08), Lg(.08), .4, 1.15, [176, 220, 236], { a: .34 }); box(mx, my, 0, W(.16), Lg(.16), 1.15, 1.27, [60, 70, 82]);
  const n = Math.max(1, Math.round(len / 3.4));
  for (let k = 0; k <= n; k++) { const px = x0 + (x1 - x0) * k / n, py = y0 + (y1 - y0) * k / n; box(px, py, 0, .3, .3, 0, 1.4, STONE); cone(px, py, .2, 1.4, 1.75, GOLD, 6); }
}
function ironRail(x0, y0, x1, y1) {                  /* кована огорожа: прути, поручні, золоті навершя */
  const alx = y0 === y1, len = Math.hypot(x1 - x0, y1 - y0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, near = Math.hypot(mx - CX, my - CY) < 90, W = (t) => alx ? len : t, Lg = (t) => alx ? t : len;
  box(mx, my, 0, W(.34), Lg(.34), 0, .3, STONE); box(mx, my, 0, W(.12), Lg(.12), 1.05, 1.15, IRON); box(mx, my, 0, W(.1), Lg(.1), .3, .4, IRON);
  if (near) { const n = Math.round(len / .5); for (let k = 1; k < n; k++) { const px = x0 + (x1 - x0) * k / n, py = y0 + (y1 - y0) * k / n; box(px, py, 0, .045, .045, .4, 1.05, IRON); if (k % 4 === 0) cone(px, py, .09, 1.15, 1.4, GOLD, 5); } }
  else box(mx, my, 0, W(.05), Lg(.05), .4, 1.05, IRON);
  for (const [px, py] of [[x0, y0], [x1, y1]]) { box(px, py, 0, .3, .3, 0, 1.3, STONE); cone(px, py, .18, 1.3, 1.6, GOLD, 6); }
}
const platW = (bank, e) => !bank && e === 1 ? 24 : 14;
function platform(i, bank, e) {                      /* оглядова площадка над водою біля мосту (одна з них — площа з фонтаном) */
  const cx = i * B, ys = bank ? (RJ + 1) * B - rwH(RJ + 1) - 3 : RJ * B + rwH(RJ) + 3, sg = bank ? -1 : 1, fo = !bank && e === 1;
  const W = platW(bank, e), D = fo ? 12 : 6, xa = cx + e * (hwOf(i) + 1.6), xb = xa + e * W, yf = ys + sg * D, xm = (xa + xb) / 2, ym = (ys + yf) / 2, sd = i * 7 + bank * 3 + e;
  gp([[xa, ys, 0], [xb, ys, 0], [xb, yf, 0], [xa, yf, 0]], [166, 160, 148], RK.deck, GSF);
  gp([[xa + e * .6, ys, 0], [xb - e * .6, ys, 0], [xb - e * .6, yf - sg * .6, 0], [xa + e * .6, yf - sg * .6, 0]], [210, 204, 190], RK.deck + 1, GSF);
  const wc = S.season === 2 ? [168, 172, 176] : [140, 136, 128];
  gwall(xa, ys, xa, yf, WZ, 0, -e, 0, wc, RK.fascia); gwall(xb, ys, xb, yf, WZ, 0, e, 0, wc, RK.fascia); gwall(xa, yf, xb, yf, WZ, 0, 0, sg, wc, RK.fascia);
  ironRail(xa + e * .2, ys, xa + e * .2, yf - sg * .2); ironRail(xa + e * .2, yf - sg * .2, xb - e * .2, yf - sg * .2); ironRail(xb - e * .2, yf - sg * .2, xb - e * .2, ys);
  oldLamp(xa + e * 1.2, yf - sg * 1.1, 'x'); oldLamp(xb - e * 1.2, yf - sg * 1.1, 'x');
  if (fo) {
    fountain(xm, ym);
    for (const k of [-6.5, 6.5]) benchR(xm + k, yf - sg * 1.2, sg);
    for (const k of [-1, 1]) { flowerBed(xm + k * 8.6, ym, 2.4, 5, sd + k); tubPlant(xm + k * 10.2, ys + sg * 1.4, sd + k); }
  } else {
    for (const k of [-2.6, 2.6]) benchR(xm + k, yf - sg * 1.3, sg);
    tubPlant(xm, yf - sg * 1.5, sd); flowerBed(xm, ys + sg * 1.2, 8, 1.1, sd);
  }
}
const hwOf = i => AVV(i) ? 13.6 : 8.4;       /* півширина мосту: проспект (арка) або звичайна вулиця */
function river(ci, mini) {
  const yA = RJ * B + rwH(RJ) + 3, yB = (RJ + 1) * B - rwH(RJ + 1) - 3, xa = CX - 560, xb = CX + 560, sn = S.season, ice = sn === 2;
  const wc = ice ? [206, 224, 236] : sn === 1 ? [56, 100, 124] : [42, 116, 168];
  gp([[xa, yA, WZ], [xb, yA, WZ], [xb, yB, WZ], [xa, yB, WZ]], wc, RK.water, GSF);
  if (!mini && !ice) {                                                           /* течія: світлі смуги пливуть уздовж річки */
    for (let r = 0; r < 11; r++) {
      const yy = yA + 5 + hs0(r, 3, 301) * (yB - yA - 10), sp = 1.2 + hs0(r, 1, 303) * 1.6, step = 44, base = Math.floor((CX - 230) / step) * step, sh = (S.time * sp) % step;
      for (let q = 0; q < 12; q++) { const x = base + q * step + hs0(q, r, 302) * 16 + sh, ln = 5 + hs0(q, r, 304) * 9; gp([[x, yy, WZ], [x + ln, yy, WZ], [x + ln, yy + .35, WZ], [x, yy + .35, WZ]], [214, 238, 252, .26], RK.foam, GSF); }
    }
  }
  const stone = sn === 2 ? [168, 172, 176] : [134, 130, 122];
  for (const [y, n] of [[yA, 1], [yB, -1]]) {                                    /* кам'яні стінки набережної */
    gwall(xa, y, xb, y, WZ, 0, 0, n, stone, RK.wall);
    gwall(xa, y, xb, y, WZ, WZ + .7, 0, n, [74, 88, 82], RK.wall);
    if (!mini) for (let z = WZ + 1.7; z < -.2; z += 1.3) gwall(xa, y, xb, y, z, z + .09, 0, n, mul(stone, .72), RK.wall);
  }
  const pv = sn === 2 ? '#d3dade' : '#aaa9a4';
  rect(xa, RJ * B + rwH(RJ), xb, yA, pv, 0); rect(xa, yB, xb, (RJ + 1) * B - rwH(RJ + 1), pv, 0);
  if (mini) return;
  for (const [ys, dl, bank] of [[yA, -1, 0], [yB, 1, 1]]) {      /* набережна: парапет, ліхтарі, дерева в кадках, лавки, клумби */
    const cuts = [];
    for (let i = ci - 4; i <= ci + 4; i++) if (AVV(i)) for (const e of [-1, 1]) { const a = i * B + e * (hwOf(i) + 1.6), b = a + e * platW(bank, e); cuts.push([Math.min(a, b), Math.max(a, b)]); }
    for (let i = ci - 3; i <= ci + 3; i++) {
      let pcs = [[i * B + hwOf(i) + .4, (i + 1) * B - hwOf(i + 1) - .4]];
      for (const [ca, cb] of cuts) pcs = pcs.flatMap(([a, b]) => cb <= a || ca >= b ? [[a, b]] : [[a, Math.min(b, ca)], [Math.max(a, cb), b]].filter(p => p[1] - p[0] > .5));
      for (const [a, b] of pcs) {
        const mx = (a + b) / 2; if (Math.abs(mx - CX) > 210 + (b - a) / 2) continue;
        box(mx, ys + dl * .4, 0, b - a, .5, 0, .55, [190, 186, 176]); box(mx, ys + dl * .4, 0, b - a, .16, .55, .7, [70, 78, 90]);
        for (let x = a + 6; x < b - 2; x += 22) {
          if (Math.abs(x - CX) > 130) continue;
          oldLamp(x, ys + dl * .95, 'x');
          if (x + 5.5 < b - 2) tubPlant(x + 5.5, ys + dl * 2.1, x);
          if (x + 11 < b - 2) benchR(x + 11, ys + dl * 1.5, -dl);
          if (x + 19.5 < b - 2) flowerBed(x + 16.5, ys + dl * 2.05, 6, 1.3, x);
        }
      }
    }
  }
}
function bridge(i, mini) {
  const cx = i * B, grand = AVV(i), hw = hwOf(i), y0 = RJ * B + rwH(RJ) + 2, y1 = (RJ + 1) * B - rwH(RJ + 1) - 2, L = y1 - y0, yc = (y0 + y1) / 2;
  const dd = Math.hypot(cx - CX, yc - CY); if (dd > (mini ? (grand ? 200 : 110) : grand ? 340 : 190)) return;
  const conc = [176, 173, 166], dk = [122, 120, 116];
  /* плита проїзної частини + бічні балки */
  gp([[cx - hw, y0, 0], [cx + hw, y0, 0], [cx + hw, y1, 0], [cx - hw, y1, 0]], [154, 153, 148], RK.deck, GSF);
  for (const e of [-1, 1]) { gwall(cx + e * hw, y0, cx + e * hw, y1, -1.75, 0, e, 0, conc, RK.fascia); gwall(cx + e * hw, y0, cx + e * hw, y1, -2.2, -1.75, e, 0, dk, RK.fascia); }
  /* опори в річці: пара колон і ригель */
  const fr = grand ? [.2, .4, .6, .8] : [.34, .66], cr = grand ? 1.7 : 1.1, cxs = grand ? 6.4 : 3.5, capL = grand ? 4.6 : 3.2, capW = 2 * (hw - 1.1);
  const ps = fr.map(f => ({ y: y0 + L * f })).sort((a, b) => Math.abs(b.y - CY) - Math.abs(a.y - CY));
  for (const p of ps) {
    const cs = [-cxs, cxs].sort((a, b) => Math.abs(cx + b - CX) - Math.abs(cx + a - CX));
    for (const e of cs) { gcyl(cx + e, p.y, cr, WZ, -3.1, [168, 166, 160], RK.pier, mini ? 8 : 12); if (!mini && S.season !== 2) ring(cx + e, p.y, cr + .8, WZ + .02, [236, 247, 251, .5], RK.foam); }
    gbox(cx, p.y, capW, capL, -3.1, -1.75, [158, 156, 150], RK.pier);
  }
  if (mini && !grand) return;
  /* перила, ліхтарі та арка — звичайні 3D-об'єкти над дорогою */
  if (grand) {
    for (const e of [-1, 1]) { if (mini || dd > 260) box(cx + e * 13.4, yc, 0, .4, L, 0, 1, [204, 202, 194]); else glassRail(cx + e * 13.4, y0, cx + e * 13.4, y1); }
    if (!mini && dd < 175) for (const e of [-1, 1]) {                           /* чавунні ліхтарі й клумби на тротуарах моста */
      oldLamp(cx + e * 11.05, y0 + 3, 'y'); oldLamp(cx + e * 11.05, y1 - 3, 'y');
      for (let y = y0 + 15.5; y < y1 - 12; y += 12.5) oldLamp(cx + e * 11.05, y, 'y');
      for (let y = y0 + 21.75; y < y1 - 14; y += 12.5) flowerBed(cx + e * 12.1, y, 1.3, 2.6, i + y);
    }
    if (!mini && dd < 210) for (const bank of [0, 1]) for (const e of [-1, 1]) platform(i, bank, e);
    arch(cx, y0, y1, mini, dd);
    if (!mini) dirMarks(cx, y0, y1, dd);
  }
  if (!mini && dd < 190) {                          /* знаки на початку моста: ліміт 50 і «Зупинку заборонено» (для кожного напрямку) */
    const sx = grand ? 11.9 : 8.0, d0 = grand ? 8.4 : 3.6;
    signB('limit50', cx + sx, y0 + d0); signB('nopark', cx + sx, y0 + d0 + 1.8);
    signB('limit50', cx - sx, y1 - d0); signB('nopark', cx - sx, y1 - d0 - 1.8);
  }
}
function dirMarks(cx, y0, y1, dd) {                 /* показники напрямку руху: стрілки по смугах і синє табло над проїздом */
  const yc = (y0 + y1) / 2, ar = (x, y, d) => {
    flat([[x - .15, y - d * 1.6, .04], [x + .15, y - d * 1.6, .04], [x + .15, y + d * .5, .04], [x - .15, y + d * .5, .04]], '#f0f0f0');
    flat([[x - .65, y + d * .5, .04], [x + .65, y + d * .5, .04], [x, y + d * 1.9, .04]], '#f0f0f0');
  };
  if (dd < 150) for (const yy of [yc - 26, yc, yc + 26]) { for (const x of [LIN, LOUT]) { ar(cx + x, yy, 1); ar(cx - x, yy, -1); } }
  if (dd > 230) return;
  const N = 24, zz = k => { const t = 2 * k / N - 1; return 23 * (1 - t * t); }, yy = k => y0 + 3 + (y1 - y0 - 6) * k / N;
  for (const [k, sd, txt] of [[3, -1, '⬆ ЦЕНТР · ВОКЗАЛ'], [N - 3, 1, '⬆ СТАРЕ МІСТО · РИНОК']]) {       /* sd — куди дивиться табло (до водія, що в’їжджає) */
    const z = zz(k), y = yy(k);
    box(cx, y - sd * .02, 0, 9.4, .2, z - 3.9, z - 1.1, [14, 66, 124]);
    for (const e of [-3.6, 3.6]) box(cx + e, y, 0, .12, .12, z - 1.1, z - .3, [120, 126, 136]);
    decal(cx, y + sd * .2, z - 3.7, 9, 2.4, 0, sd, board('dir' + k, txt, '#14427c', 512, 128), { lit: .45 });
  }
}
function arch(cx, y0, y1, mini, dd) {
  const H = 23, ya = y0 + 3, yb = y1 - 3, N = mini ? 10 : 24, xr = z => 12.9 - 3.8 * (z / H), yy = k => ya + (yb - ya) * k / N, zz = k => { const t = 2 * k / N - 1; return H * (1 - t * t); };
  const steel = [236, 239, 244], steel2 = [206, 212, 220], rope = [130, 136, 146], t = S.time, nl = nightV;
  for (const e of [-1, 1]) {
    for (let k = 0; k < N; k++) strut(cx + e * xr(zz(k)), yy(k), zz(k), cx + e * xr(zz(k + 1)), yy(k + 1), zz(k + 1), 1.2, 1.6, steel);
    for (const yEnd of [ya, yb]) box(cx + e * 12.9, yEnd + (yEnd === ya ? 1.4 : -1.4), 0, 2.6, 5.2, 0, 3.2, [196, 194, 186]);   /* п'яти арки */
  }
  if (mini) return;
  for (let k = 2; k <= N - 2; k += 2) for (const e of [-1, 1]) if (dd < 260) strut(cx + e * xr(zz(k)), yy(k), zz(k), cx + e * 12.9, yy(k), .5, .15, .15, rope);   /* підвіски */
  for (let k = 3; k <= N - 3; k += 3) {                                         /* поперечні зв'язки над проїздом */
    const z = zz(k), w = xr(z); box(cx, yy(k), 0, 2 * w, .6, z - .3, z + .3, steel2);
    if (k + 3 <= N - 3 && dd < 220) { const z2 = zz(k + 3), w2 = xr(z2); strut(cx - w, yy(k), z, cx + w2, yy(k + 3), z2, .3, .3, steel2); strut(cx + w, yy(k), z, cx - w2, yy(k + 3), z2, .3, .3, steel2); }
  }
  const km = N / 2, zm = zz(km), wm = xr(zm) - .9;                              /* табло на вершині арки */
  box(cx, yy(km), 0, 2 * wm, .3, zm - 3.6, zm - .9, [22, 56, 96]);
  for (const sd of [-1, 1]) decal(cx, yy(km) + sd * .24, zm - 3.4, 2 * wm - .6, 2.3, 0, sd, board('arch', '🌉 АРОЧНИЙ МІСТ', '#14406e'), { lit: .5 });
  if (nl > .2) for (let k = 1; k < N; k++) for (const e of [-1, 1]) {            /* нічна підсвітка арки: кольорова хвиля */
    const z = zz(k), x = cx + e * xr(z), y = yy(k), c = [150 + 90 * Math.sin(t * .9 + k * .35), 170 + 70 * Math.sin(t * 1.2 + k * .35 + 2), 235];
    box(x, y, 0, .5, .5, z + .7, z + 1.2, c, { lit: nl });
    if (k % 2 === 0 && dd < 200) lamp3(x, y, z + .95, 2.2, c, .75 * nl);
  }
}
function world(mini, ci, cj) {
  const sn = S.season, R = mini ? 2 : 3;
  /* земля: квартали */
  for (let i = ci - R; i < ci + R; i++) for (let j = cj - R; j < cj + R; j++) {
    const x0 = i * B + RW, x1 = (i + 1) * B - RW, y0 = j * B + RW, y1 = (j + 1) * B - RW;
    if (j === RJ) continue;                                    /* тут річка: малюється в river() */
    rect(x0, y0, x1, y1, sn === 2 ? '#d3dade' : '#aaa9a4', 0);
    if (isMall(i, j)) continue;
    if (isWater(i, j)) lake(x0 + 4.5, y0 + 4.5, x1 - 4.5, y1 - 4.5, i, j);
    else { rect(x0 + 6.5, y0 + 6.5, x1 - 6.5, y1 - 6.5, sn === 2 ? '#eef3f6' : sn === 1 ? '#8f8238' : '#558f47', .004);
      if (!mini && Math.hypot((x0 + x1) / 2 - CX, (y0 + y1) / 2 - CY) < 130) { const g = 'rgba(30,22,10,.16)'; rect(x0 + 6.5, y0 + 6.5, x1 - 6.5, y0 + 7.1, g, .005); rect(x0 + 6.5, y1 - 7.1, x1 - 6.5, y1 - 6.5, g, .005); rect(x0 + 6.5, y0 + 7.1, x0 + 7.1, y1 - 7.1, g, .005); rect(x1 - 7.1, y0 + 7.1, x1 - 6.5, y1 - 7.1, g, .005); if (!yardInfo(i, j)) LAWNS.push([x0 + 6.5, y0 + 6.5, x1 - 6.5, y1 - 6.5, i * 97 + j * 13 + 400]); } }
  }
  const rc = sn === 2 ? '#6b6f78' : raining() ? '#34373e' : '#4b4b50';
  if (Math.abs(CY - (RJ + .5) * B) < (mini ? 200 : 340)) {              /* річка та мости */
    river(ci, mini); const bl = []; for (let i = ci - R; i <= ci + R; i++) bl.push(i); bl.sort((a, b) => Math.abs(b * B - CX) - Math.abs(a * B - CX)); for (const i of bl) bridge(i, mini);
  }
  for (let i = ci - R; i <= ci + R; i++) rect(i * B - rwV(i), CY - 380, i * B + rwV(i), CY + 380, rc, .018);
  for (let j = cj - R; j <= cj + R; j++) rect(CX - 380, j * B - rwH(j), CX + 380, j * B + rwH(j), rc, .018);
  for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) if (isRB(i, j) && Math.hypot(i * B - CX, j * B - CY) < (mini ? 150 : 330)) rbBase(i, j, rc);
  /* будівлі */
  for (let i = ci - R; i < ci + R; i++) for (let j = cj - R; j < cj + R; j++) { const mx = (i + .5) * B, my = (j + .5) * B; if (Math.hypot(mx - CX, my - CY) < (mini ? 160 : 330)) blockB(i, j, mini); }
  for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) if (tunAt(i, j) && Math.hypot(i * B - CX, j * B + 60 - CY) < (mini ? 150 : 260)) tunnelB(i, j);
  if (mini) return;
  /* вулиці та їхні об’єкти */
  for (let j = cj - 2; j <= cj + 2; j++) if (hs(j, 0, 30) > .72) { for (const e of [-.75, .75]) rect(CX - 140, j * B + e - .07, CX + 140, j * B + e + .07, '#a8a8a8', .05); for (let i = ci - 2; i <= ci + 2; i++) signB('tram', i * B + B / 2, j * B + RW + 1.2); }
  for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) street(i, j);
  trees(ci, cj);
  if (!mini) lawnGrass(); else LAWNS.length = 0;
}
function trees(ci, cj) {
  for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) {
    const cx = i * B, cy = j * B, style = hs(i, j, 170) > .5 ? 1 : 0, kind = (hs(i, j, 171) * 3) | 0;
    /* уздовж вертикальної (e) та горизонтальної вулиць */
    for (let t = 22; t < B - 18; t += 11) for (const e of [-1, 1]) {
      const n = Math.round((t - 22) / 11), q = (hs(i + e, j + t, 172) * 12) | 0;
      for (const vert of [true, false]) {
        const x = vert ? cx + e * (rwV(i) + 4.2) : cx + t, y = vert ? cy + t : cy + e * (rwH(j) + 4.2);
        if (Math.hypot(x - CX, y - CY) > 105) continue;
        const bi = Math.floor(x / B), bj = Math.floor(y / B);
        if (vert && e === 1 && shopLot(bi, bj) && y - bj * B > 21 && y - bj * B < 53) continue;
        if (tunHill(x, y) || isMall(bi, bj) || offOk(x, y) || segKind(cx, y) === 'bridge' && vert || railB(bi, bj) && Math.abs(y - bj * B - 60) < 6 || isWater(bi, bj)) continue;
        if (n % 2) { if (!vert) lamp(x, y, 1, 0); else lamp(x, y, style, -e); }
        else plant(x, y, .75 + (q % 4) * .09, kind === 2 ? q : kind + 3 * (q % 4));
        if (vert && q === 5 && n % 2 === 0) { bush(x + e * 1.4, y + 3, .9); bench(x - e * .2, y + 5, -e); }
      }
    }
    if (hs(i, j, 173) > .7) { const x = cx - RW - 8, y = cy + 96; if (!tunHill(x, y) && !isMall(i - 1, j) && !isWater(i - 1, j) && Math.hypot(x - CX, y - CY) < 150) billboard(x, y, (hs(i, j, 174) * 60) | 0); }
  }
}
/* розмітка ділянки між перехрестями: звичайна вулиця (1.5 / 1.1) або проспект (1.3 + 1.5 + стрілки 1.18) */
function arrowM(x, y, fx, fy, kind) {
  const rx = fy, ry = -fx, P = (u, v) => [x + rx * u + fx * v, y + ry * u + fy * v, .036], q = pts => flat(pts.map(p => P(p[0], p[1])), '#ececec');
  q([[-.14, -2.8], [.14, -2.8], [.14, .9], [-.14, .9]]); q([[-.55, .9], [.55, .9], [0, 2.2]]);
  const s = kind === 'l' ? -1 : 1; q([[0, -.85], [0, -.45], [s * .95, .45], [s * .95, .05]]); q([[s * .62, .62], [s * 1.38, .58], [s * 1.25, -.25]]);
}
function segMarks(i, j, vert, dd) {
  const cx = i * B, cy = j * B, av = vert ? AVV(i) : AVH(j), w = av ? RA : RW;
  const r0 = isRB(i, j), r1 = isRB(vert ? i : i + 1, vert ? j + 1 : j);
  const a0 = r0 ? RBO + .4 : vert ? rwH(j) : rwV(i), a1 = B - (r1 ? RBO + .4 : vert ? rwH(j + 1) : rwV(i + 1));
  const s0 = r0 ? RBO + .8 : vert ? slOf(i, j, 'v') : slOf(i, j, 'h'), s1 = B - (r1 ? RBO + .8 : vert ? slOf(i, j + 1, 'v') : slOf(i + 1, j, 'h'));
  const Rr = (t0, t1, l0, l1, c) => vert ? rect(cx + l0, cy + t0, cx + l1, cy + t1, c, .03) : rect(cx + t0, cy + l0, cx + t1, cy + l1, c, .03);
  for (const e of [-1, 1]) Rr(a0, a1, e * (w - .5) - .1, e * (w - .5) + .1, '#eee');
  if (!av) {
    const cA = vert ? AVH(j) : AVV(i), cB = vert ? AVH(j + 1) : AVV(i + 1), sA = cA ? s0 + 20 : s0 + 2, sB = cB ? s1 - 20 : s1 - 2;
    if (cA) Rr(s0, sA, -.1, .1, '#fff'); if (cB) Rr(sB, s1, -.1, .1, '#fff');
    for (let t = sA; t < sB - 3; t += 8) Rr(t, Math.min(t + 3, sB), -.1, .1, '#fff');
    return;
  }
  for (const e of [-.22, .22]) Rr(s0, s1, e - .08, e + .08, '#fff');
  for (const e of [-1, 1]) { const l = e * LDIV; Rr(s0, s0 + 20, l - .08, l + .08, '#fff'); Rr(s1 - 20, s1, l - .08, l + .08, '#fff'); for (let t = s0 + 23; t < s1 - 24; t += 9) Rr(t, t + 3, l - .08, l + .08, '#fff'); }
  if (dd > 170) return;
  const sd = vert ? 1 : -1, W_ = (t, l) => vert ? [cx + l, cy + t] : [cx + t, cy + l], f = vert ? [0, 1] : [1, 0];
  for (const t of [s1 - 9, s1 - 33]) { let p = W_(t, sd * LIN); arrowM(p[0], p[1], f[0], f[1], 'l'); p = W_(t, sd * LOUT); arrowM(p[0], p[1], f[0], f[1], 'r'); }
  for (const t of [s0 + 9, s0 + 33]) { let p = W_(t, -sd * LIN); arrowM(p[0], p[1], -f[0], -f[1], 'l'); p = W_(t, -sd * LOUT); arrowM(p[0], p[1], -f[0], -f[1], 'r'); }
}
/* ---------- v20: малюнок великого кільця ---------- */
function rbBand(cx, cy, r0, r1, c, z, n = 56, from = 0, to = TAU) {
  for (let k = 0; k < n; k++) { const a = from + (to - from) * k / n, b = from + (to - from) * (k + 1) / n; flat([[...rbPt(cx, cy, a, r0), z], [...rbPt(cx, cy, a, r1), z], [...rbPt(cx, cy, b, r1), z], [...rbPt(cx, cy, b, r0), z]], c); }
}
function rbBase(i, j, road) {
  const cx = i * B, cy = j * B, sn = S.season;
  rbBand(cx, cy, RBO, RBO + 3.2, sn === 2 ? '#e2e8ec' : '#bdbbb4', .006);
  rbBand(cx, cy, RBI - .5, RBO, road, .019);
  rbBand(cx, cy, 0, RBI, sn === 2 ? '#eef3f6' : sn === 1 ? '#8f8238' : '#4f8a45', .062, 40);
}
function rbScene(i, j) {
  const cx = i * B, cy = j * B, dd = Math.hypot(cx - CX, cy - CY), sn = S.season;
  rbBand(cx, cy, RBI + .35, RBI + .55, '#f4f4f4', .064);
  for (let k = 0; k < 40; k++) rbBand(cx, cy, RBD - .09, RBD + .09, '#f4f4f4', .034, 1, k * TAU / 40, (k + .55) * TAU / 40);
  for (let q = 0; q < 4; q++) {                                          /* зовнішній край між в'їздами */
    const gapA = Math.asin((RW - .3) / RBO); rbBand(cx, cy, RBO - .5, RBO - .3, '#eee', .034, 10, q * PI / 2 + gapA, (q + 1) * PI / 2 - gapA);
  }
  for (let q = 0; q < 4; q++) {
    const hd = q * PI / 2, dx = Math.sin(hd), dy = Math.cos(hd), rx = Math.cos(hd), ry = -Math.sin(hd), P = (a, b, z = .05) => [cx - dx * a + rx * b, cy - dy * a + ry * b, z];
    for (let t = .5; t < RW - .8; t += 1.15) flat([P(RBO + .45, t), P(RBO + .45, t + .85), P(RBO - .55, t + .42)], '#fff');     /* розмітка «дати дорогу» */
    signB('yield', ...P(RBO + 3.6, RW + 1.2).slice(0, 2)); signB('round', ...P(RBO + 8, RW + 1.2).slice(0, 2));
    signB('round', ...P(RBI - 1.1, 3.5).slice(0, 2));
    const t2 = ['limit50', 'nopark'][(hs(i, j, q) * 2) | 0]; signB(t2, ...P(RBO + 22, RW + 1.2).slice(0, 2));
    if (dd < 170) for (const e of [-.42, .42]) { const p = rbPt(cx, cy, hd + e, RBO + 3.6); ISLE = true; lamp(p[0], p[1], 1, 0); ISLE = false; }
  }
  const n = dd < 120 ? 72 : 36;                                          /* бордюр острівця: чорно-білі блоки */
  for (let k = 0; k < n; k++) { const a = (k + .5) * TAU / n, p = rbPt(cx, cy, a, RBI - .2); box(p[0], p[1], a + PI / 2, .45, TAU * RBI / n, 0, .28, k % 2 ? [235, 235, 230] : [40, 42, 46]); }
  rbBand(cx, cy, 7.5, 9.4, sn === 2 ? '#d9dfe4' : '#c9b58a', .066, 36);
  ISLE = true;
  fountain(cx, cy);
  for (let k = 0; k < 12; k++) { const a = (k + .5) * TAU / 12, p = rbPt(cx, cy, a, 15.5); if (dd < 160 || k % 2 === 0) plant(p[0], p[1], .95 + (k % 3) * .12, k * 3 + i + j); }
  if (dd < 130) for (let k = 0; k < 8; k++) { const p = rbPt(cx, cy, k * TAU / 8, 11.8); flowerBed(p[0], p[1], 2.4, 2.4, i * 5 + j * 3 + k); const q = rbPt(cx, cy, (k + .5) * TAU / 8, 18.4); bush(q[0], q[1], .8); }
  ISLE = false;
}

/* ---------- v22: деталі дороги й узбіччя ---------- */
const TRK = ['rgba(14,13,12,.05)', 'rgba(14,13,12,.08)', 'rgba(14,13,12,.11)', 'rgba(14,13,12,.14)'];
/* ---------- v23: природна трава (кластери, різні види, не лізе крізь предмети) ---------- */
const FPM = new Map();
function fpAdd(cx, cy, yw, hw, hl) {
  if (Math.abs(cx - CX) > 110 || Math.abs(cy - CY) > 110) return;
  const r = Math.hypot(hw, hl), o = { x: cx, y: cy, s: Math.sin(yw), c: Math.cos(yw), hw, hl };
  for (let a = Math.floor((cx - r) / 4); a <= Math.floor((cx + r) / 4); a++) for (let b = Math.floor((cy - r) / 4); b <= Math.floor((cy + r) / 4); b++) { const k = a * 100003 + b; let l = FPM.get(k); if (!l) FPM.set(k, l = []); l.push(o); }
}
function fpFree(x, y, m) {
  const l = FPM.get(Math.floor(x / 4) * 100003 + Math.floor(y / 4)); if (!l) return true;
  for (const o of l) { const dx = x - o.x, dy = y - o.y, u = dx * o.c - dy * o.s, v = dx * o.s + dy * o.c; if (Math.abs(u) < o.hw + m && Math.abs(v) < o.hl + m) return false; }
  return true;
}
function vnz(x, y, sz, sd) {
  const gx = x / sz, gy = y / sz, ix = Math.floor(gx), iy = Math.floor(gy); let fx = gx - ix, fy = gy - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hs0(ix, iy, sd), b = hs0(ix + 1, iy, sd), c = hs0(ix, iy + 1, sd), d = hs0(ix + 1, iy + 1, sd);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const GRN = [[58, 108, 38], [80, 136, 48], [96, 150, 54], [118, 164, 66], [70, 124, 52], [52, 96, 40], [132, 168, 74]], DRY = [[150, 132, 56], [176, 146, 66], [124, 104, 44], [190, 160, 80]], WNT = [[142, 122, 84], [120, 104, 74], [160, 140, 100]];
const FLW = [[250, 246, 232], [250, 214, 60], [190, 130, 220], [240, 120, 140], [110, 150, 235], [230, 70, 60]];
function blade(x, y, a, h, w, lean, c) {
  const tx = Math.cos(a), ty = Math.sin(a), nx = -ty, ny = tx, mx = x + tx * lean * .3, my = y + ty * lean * .3, mh = h * .55, ex = x + tx * lean, ey = y + ty * lean;
  poly([[x - nx * w, y - ny * w, 0], [x + nx * w, y + ny * w, 0], [mx + nx * w * .6, my + ny * w * .6, mh], [mx - nx * w * .6, my - ny * w * .6, mh]], mul(c, .7));
  poly([[mx - nx * w * .6, my - ny * w * .6, mh], [mx + nx * w * .6, my + ny * w * .6, mh], [ex, ey, h]], mul(c, 1.1));
  return [ex, ey, h];
}
function clump(x, y, sc, q, pal, n, tall, wid) {
  for (let k = 0; k < n; k++) {
    const r = hs0(q * 91, k, 291), a = q * 6.283 + k * 6.283 / n + r, c = pal[Math.floor(hs0(q * 57, k, 292) * pal.length)], h = (.18 + hs0(q * 33, k, 293) * .3) * sc * (tall || 1), ox = Math.cos(a * 2.3) * .09 * sc, oy = Math.sin(a * 2.3) * .09 * sc;
    blade(x + ox, y + oy, a, h, .028 * sc * (wid || 1), h * (.25 + r * .55), c);
  }
}
function headB(x, y, z, c) { const hx = COS * .028, hy = -SIN * .028; poly([[x - hx, y - hy, z], [x + hx, y + hy, z], [x + hx * .6, y + hy * .6, z + .13], [x - hx * .6, y - hy * .6, z + .13]], c, { bb: 1 }); }
function flowerB(x, y, z, r, c) {
  const hx = COS * r, hy = -SIN * r;
  poly([[x - hx, y - hy, z], [x + hx, y + hy, z], [x + hx, y + hy, z + r * 2], [x - hx, y - hy, z + r * 2]], c, { bb: 1 });
}
function flower(x, y, h, r, c, ctr) {
  blade(x, y, 1, h, .006, .02, [60, 110, 40]);
  flowerB(x + .02, y, h, r, c); if (ctr) flowerB(x + .02 - SIN * .012, y - COS * .012, h + r * .5, r * .45, ctr);
}
/* одна «ділянка» трави: вид залежить від плями (zone) */
function patchAt(x, y, q1, q2, q3, d, sn, zone) {
  const pal = sn === 1 ? DRY : sn === 2 ? WNT : GRN, lod = d > 38 ? 1 : 0, sc = .8 + q2 * .9;
  if (sn === 2) { clump(x, y, sc * .8, q1, pal, lod ? 2 : 3, 1.3, .6); return; }
  if (zone < .26) clump(x, y, sc, q1, pal, lod ? 3 : 5);
  else if (zone < .5) { clump(x, y, sc, q1, pal, lod ? 3 : 5); if (!lod && sn === 0 && q3 < .5) flower(x + .15, y + .1, .22 + q2 * .1, .042, FLW[(q1 * 6 | 0) % 2 ? 0 : 1], [250, 205, 40]); }
  else if (zone < .68) { clump(x, y, sc * 1.2, q1, pal, lod ? 3 : 5, 1.9, .75); if (!lod) for (let k = 0; k < 2; k++) { const a = q1 * 6.28 + k * 2.1, e = blade(x, y, a, .5 * sc + k * .1, .012, .2, [150, 146, 84]); headB(e[0], e[1], e[2], sn === 1 ? [168, 120, 50] : [196, 178, 104]); } }
  else if (zone < .82) {
    if (lod) { clump(x, y, sc * .8, q1, pal, 3); return; }
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + q1, lx = Math.cos(a) * .17, ly = Math.sin(a) * .17, nx = -Math.sin(a) * .045, ny = Math.cos(a) * .045; poly([[x, y, .03], [x + lx * .5 + nx, y + ly * .5 + ny, .06], [x + lx, y + ly, .02], [x + lx * .5 - nx, y + ly * .5 - ny, .06]], mul(pal[k % pal.length], .9)); }
    if (sn === 0) { if (q3 < .6) flower(x, y, .2 + q2 * .12, .04, [250, 214, 40], null); else for (let k = 0; k < 3; k++) flower(x + (k - 1) * .13, y + k * .05, .09 + k * .03, .028, [240, 236, 236], null); }
  } else {
    if (lod) { clump(x, y, sc, q1, pal, 3, 1.4); return; }
    clump(x, y, sc * 1.1, q1, pal, 6, 1, 2.2);
    if (sn === 0) flower(x + .05, y, .45 + q2 * .35, .035, q3 < .5 ? [150, 90, 200] : [110, 150, 235], null);
  }
  if (!lod && q3 > .93 && d < 48 && zone > .3) { bush(x + .5, y, .8 + q2 * .7); return; }
  if (!lod && sn === 0 && q3 > .86) { const fc = FLW[(q1 * 91 | 0) % FLW.length]; for (let k = 0; k < 3; k++) flower(x + (hs0(q1, k, 294) - .5) * .9, y + (hs0(q2, k, 295) - .5) * .9, .16 + hs0(q1, k, 296) * .12, .04, fc, [250, 205, 40]); }
}
/* розсипає ділянки по прямокутнику (сітка з розкидом), густина — функція dens(x,y) */
function meadow(x0, y0, x1, y1, step, seed, dens) {
  const sn = S.season, R = 60, ax = Math.max(x0, CX - R), bx = Math.min(x1, CX + R), ay = Math.max(y0, CY - R), by = Math.min(y1, CY + R);
  if (ax >= bx || ay >= by) return;
  for (let gx = Math.floor(ax / step); gx <= Math.floor(bx / step); gx++) for (let gy = Math.floor(ay / step); gy <= Math.floor(by / step); gy++) {
    const q1 = hs0(gx, gy, seed), q2 = hs0(gx, gy, seed + 1), q3 = hs0(gx, gy, seed + 2), x = (gx + q1) * step, y = (gy + q2) * step;
    if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    const dx = x - CX, dy = y - CY, d2 = dx * dx + dy * dy; if (d2 > R * R || dx * SIN + dy * COS < -6) continue;
    const dn = dens(x, y), cl = vnz(x, y, 5, seed + 5); if (q3 > dn * (.25 + 1.3 * cl) * (sn === 2 ? .25 : 1)) continue;
    if (!fpFree(x, y, .3)) continue;
    if (onRoad(x, y)) continue; { const rb = nearRB(x, y, RBO + 3); if (rb && rb.d >= RBI - .5) continue; }      /* без трави на асфальті й кільці */
    patchAt(x, y, q1, q2, hs0(gx, gy, seed + 3), Math.sqrt(d2), sn, vnz(x, y, 14, seed + 7));
  }
}
const LAWNS = [];
function lawnGrass() {
  if (S.season === 2 && false) return;
  for (const [lx0, ly0, lx1, ly1, sd] of LAWNS) {
    const D = 5, f = (x, y) => Math.max(0, 1 - Math.min(x - lx0, lx1 - x, y - ly0, ly1 - y) / D);
    if (lx1 - lx0 < 2 * D || ly1 - ly0 < 2 * D) continue;
    meadow(lx0, ly0, lx1, ly0 + D, 1.05, sd, f); meadow(lx0, ly1 - D, lx1, ly1, 1.05, sd + 10, f);
    meadow(lx0, ly0 + D, lx0 + D, ly1 - D, 1.05, sd + 20, f); meadow(lx1 - D, ly0 + D, lx1, ly1 - D, 1.05, sd + 30, f);
  }
  LAWNS.length = 0;
}

function roadDetail(i, j, vert, dd) {
  if (dd > 150) return; const cx = i * B, cy = j * B, av = vert ? AVV(i) : AVH(j), w = av ? RA : RW, sn = S.season;
  const r0 = isRB(i, j), r1 = isRB(vert ? i : i + 1, vert ? j + 1 : j);
  const a0 = r0 ? RBO + .4 : vert ? rwH(j) : rwV(i), a1 = B - (r1 ? RBO + .4 : vert ? rwH(j + 1) : rwV(i + 1));
  if (a1 - a0 < 8 || vert && (tunAt(i, j) || segKind(cx, cy + 60) === 'bridge')) return;
  const R_ = (t0, t1, l0, l1, c, z) => vert ? rect(cx + l0, cy + t0, cx + l1, cy + t1, c, z) : rect(cx + t0, cy + l0, cx + t1, cy + l1, c, z);
  const key = (vert ? 1 : 2) * 977 + i * 31 + j * 7;
  for (const e of [-1, 1]) {
    R_(a0, a1, e > 0 ? w : -w - .3, e > 0 ? w + .3 : -w, sn === 2 ? '#e9eff2' : '#c4c2bb', .02);          /* бордюр */
    R_(a0, a1, e > 0 ? w + .3 : -w - .36, e > 0 ? w + .36 : -w - .3, 'rgba(0,0,0,.28)', .021);           /* тінь від бордюру */
    R_(a0, a1, e > 0 ? w - .5 : -w, e > 0 ? w : -w + .5, sn === 2 ? 'rgba(90,96,104,.5)' : 'rgba(18,16,14,.2)', .021);   /* жолоб із брудом */
    R_(a0, a1, e > 0 ? w - 1.7 : -w + .5, e > 0 ? w - .5 : -w + 1.7, 'rgba(40,34,26,.07)', .019);
  }
  if (dd > 110) return;
  const lanes = av ? [-LOUT, -LIN, LIN, LOUT] : [-LN, LN];
  lanes.forEach((c, n) => {
  });
  const q = hs(key, 5, 273);
  if (q > .55) {                                                   /* латка свіжого асфальту */
    const c = lanes[(q * 40 | 0) % lanes.length], t = a0 + 14 + (a1 - a0 - 32) * hs(key, 6, 274), L = 2.5 + q * 3;
    R_(t, t + L, c - 1.7, c + 1.7, sn === 2 ? 'rgba(60,64,72,.3)' : 'rgba(10,10,12,.1)', .0225);
  }
}
function street(i, j) {
  const cx = i * B, cy = j * B, dd = Math.hypot(cx - CX, cy + 55 - CY), sn = S.season; if (dd > 210) return;
  const tun = tunAt(i, j);
  const rb = isRB(i, j); if (rb) rbScene(i, j);
  segMarks(i, j, true, dd); segMarks(i, j, false, dd); roadDetail(i, j, true, dd); roadDetail(i, j, false, dd);
  drawDirt(i, j);
  if (dd < 150 && !rb) for (let q = 0; q < 4; q++) {
    const hd = q * PI / 2, dx = Math.sin(hd), dy = Math.cos(hd), rx = Math.cos(hd), ry = -Math.sin(hd), P = (a, b, z = .04) => [cx - dx * a + rx * b, cy - dy * a + ry * b, z];
    const ax = Math.abs(dx) > .5 ? 'h' : 'v', aw = armW(i, j, ax), cw = crossW(i, j, ax), sl = slOf(i, j, ax), b0 = aw > RW ? .4 : .2;
    flat([P(sl + .5, b0), P(sl + .5, aw - .2), P(sl - .1, aw - .2), P(sl - .1, b0)], '#fff');
    const ns = Math.ceil(aw / 1.3); for (let s = -ns; s < ns; s++) flat([P(cw + 2, s * 1.3 + .1), P(cw + 2, s * 1.3 + 1.1), P(cw + 5.5, s * 1.3 + 1.1), P(cw + 5.5, s * 1.3 + .1)], '#e8e8e8');
  }
  if (!tun) {
    if (segKind(cx, cy + 60) === 'bridge' && dd < 180) { const by0 = cy + rwH(j) + 2, by1 = cy + B - rwH(j + 1) - 2; for (const e of [-1, 1]) { const x = cx + e * (rwV(i) + .5); box(x, (by0 + by1) / 2, 0, .35, by1 - by0, 0, .35, [205, 200, 190]); box(x, (by0 + by1) / 2, 0, .2, by1 - by0, 1, 1.15, [60, 90, 110]); for (let y = by0; y <= by1; y += 2.5) if (Math.abs(y - CY) < 90) box(x, y, 0, .14, .14, .3, 1.05, [60, 90, 110]); for (let y = by0; y <= by1; y += 24.5) { box(x, y, 0, .7, .7, 0, 2, [212, 206, 194]); if (!AVV(i)) lamp(x, y, 1, 0); } } }
    if (hs(i, j, 50) > .9) { signB('works', cx + RW + 1.2, cy + 28); signB('limit30', cx + RW + 1.2, cy + 34); signB('works', cx - RW - 1.2, cy + 94); signB('limit30', cx - RW - 1.2, cy + 88); }
    if (hs(i, j, 31) > .8) { const x = cx + RW + 1.9; box(x + .7, cy + 52, 0, .1, 4, 0, 2.3, [150, 190, 210], { a: .55 }); box(x, cy + 52, 0, 1.7, 4.3, 2.35, 2.5, [40, 110, 170]); for (const e of [-1.9, 1.9]) box(x + .65, cy + 52 + e, 0, .12, .12, 0, 2.4, [60, 64, 72]); bench(x + .25, cy + 52, -1); signB('bus', cx + RW + .8, cy + 47); }
    if (hs(i, j, 60) > .8) { for (const yy of [73.2, 82]) rect(cx + RW + .8, cy + yy, cx + RW + 3.2, cy + yy + .15, '#fff', .04); rect(cx + RW + .8, cy + 73.2, cx + RW + .95, cy + 82.15, '#fff', .04); rect(cx + RW, cy + 66, cx + RW + 3.6, cy + 90, '#44464c', .02); signB('parking', cx + RW + .8, cy + 66); }
    if (hs(i, j, 1) > .6) { rect(cx + RW + .5, cy + 25, cx + RW + 6.5, cy + 38, '#3a3a3e', .03); for (let k = 0; k <= 4; k++) rect(cx + RW + .5, cy + 25 + k * 3.25 - .08, cx + RW + 6.5, cy + 25 + k * 3.25 + .08, '#fff', .04); signB('parking', cx + RW + .8, cy + 24); }
    if (hs(i, j, 7) > .82) drawStation({ geo: GSG.city, hw: false, mini: false, ex: cx - RW, nx: -1, ay: cy + GS_RY, fy: -1 });
    if (hasSTO(i, j)) {
      rect(cx - RW - 8.5, cy + 66, cx - RW, cy + 80, '#34506e', .035); for (const y of [66, 79.75]) rect(cx - RW - 8.5, cy + y, cx - RW, cy + y + .25, '#ffd83f', .045);
      box(cx - RW - 11, cy + 73, 0, 4, 15, 0, 4.4, [70, 110, 160]); box(cx - RW - 8.95, cy + 73, 0, .2, 6, 0, 3, [40, 45, 55]);
      decal(cx - RW - 8.88, cy + 73, 3.15, 8, 1.15, 1, 0, board('sto', '🔧 СТО «ГАЙКА»', '#14406e'), { lit: .6 }); signB('nopark', cx - RW - 1, cy + 83);
    }
  }
  if (hs(j, 0, 30) > .72) {
    const sx = cx + B / 2, sy = cy + RW + 1.6, tr = trams.find(t => t.st > 0 && Math.abs(t.x - sx) < 4 && Math.abs(t.y - cy) < 1);
    rect(sx - 5, cy + RW + .4, sx + 5, cy + RW + 3, '#c9b458', .04); box(sx, sy + 2.2, PI / 2, 1.2, 7, 2.5, 2.7, [60, 130, 160]); for (const e of [-3.3, 3.3]) box(sx + e, sy + 2.6, 0, .15, .15, 0, 2.5, [80, 80, 90]);
    const wait = tr ? Math.max(0, Math.ceil((tr.st - 2) / 1.2)) : 4;
    if (dd < 140) for (let n = 0; n < wait; n++) pedB3({ k: n === 2 ? 2 : 0, col: ['#c0392b', '#2980b9', '#27ae60', '#8e44ad'][n], ph: 0 }, sx - 3 + n * 1.8, sy + .3 + (n % 2) * .6);
  }
  if (hs(i, j, 9) > .93 && dd < 170) {
    const y0 = cy + 60, xa = (i - 1) * B + rwV(i - 1), xb = (i + 1) * B - rwV(i + 1), a = Math.max(xa, CX - 70), b = Math.min(xb, CX + 70);
    rect(xa, y0 - 1.8, xb, y0 + 1.8, '#7a746b', .03); for (let x = Math.ceil(a / 1.2) * 1.2; x < b; x += 1.2) rect(x, y0 - 1.3, x + .4, y0 + 1.3, '#5a4632', .04);
    rect(xa, y0 - .83, xb, y0 - .67, '#bbb', .05); rect(xa, y0 + .67, xb, y0 + .83, '#bbb', .05);
    const closed = xingClosed(i, j), bl = S.time % 1 < .5;
    for (const e of [-1, 1]) { const px = cx + e * (RW + .5), py = y0 - e * 3; box(px, py, 0, .25, .25, 0, 1.6, [200, 200, 200]); if (closed) { box(cx + e * RW / 2, py, PI / 2, .15, RW, 1.5, 1.7, bl ? [235, 235, 235] : [225, 40, 40]); lamp3(px, py, 1.9, .9, [255, 40, 40], bl ? .9 : .25); } else box(px, py, 0, .12, .12, 1.6, 3.4, [225, 40, 40]); }
    signB('rail', cx + RW + 1.5, y0 - 30);
    const tf = trainFront(i, j); if (tf !== null) for (let k = 0; k < 4; k++) { const tx = tf - 6 - 13 * k; if (tx > xa && tx < xb) { box(tx, y0, PI / 2, 3, 12, .6, 3.6, k ? [60, 90, 70] : [190, 40, 40]); box(tx, y0, PI / 2, 3.06, 10, 2, 2.9, [80, 120, 150]); } }
  }
  const inT = (x, y) => tunHill(x, y) || tunAt(Math.round(x / B), Math.floor(y / B)) && Math.abs(x - Math.round(x / B) * B) < RW + 2 && y - Math.floor(y / B) * B > TUN0 - 1 && y - Math.floor(y / B) * B < TUN1 + 1;
  for (let q = 0; q < 4 && !rb; q++) {
    const hd = q * PI / 2, dx = Math.sin(hd), dy = Math.cos(hd), rx = Math.cos(hd), ry = -Math.sin(hd), ax = Math.abs(dx) > .5 ? 'h' : 'v', rl = rule(i, j, ax);
    const aw = armW(i, j, ax) + 1.2, sl = slOf(i, j, ax), px = cx - dx * (sl + 1) + rx * aw, py = cy - dy * (sl + 1) + ry * aw;
    if (rl === 'light') {
      /* сигнал бачить лише той, хто їде саме по цій гілці до перехрестя (а не сусідня вулиця) */
      const st = lightSt(i, j, ax), al = (CX - cx) * -dx + (CY - cy) * -dy, lat = Math.abs((CX - cx) * rx + (CY - cy) * ry), face = al > 3 && lat < armW(i, j, ax) + 5;
      const cw = crossW(i, j, ax);
      if (face) lightB3(st, cx + dx * (cw + 1.3) + rx * aw, cy + dy * (cw + 1.3) + ry * aw);      /* один світлофор за перехрестям праворуч — видно зі стоп-лінії; чужим гілкам нічого не малюємо */
      if (dd < 150) { const a = cw + 3.75; pedLightB3(pedSt(i, j, ax), cx - dx * a + rx * (aw + .6), cy - dy * a + ry * (aw + .6)); }      /* один пішохідний світлофор на перехід */
    }
    else if (rl === 'reg') { if (q === 0) regB3(lightSt(i, j, 'v'), cx + RW + 1.5, cy + RW + 1.5); }
    else signB(rl, px, py);
    const onAvA = isAv(ax, ax === 'v' ? i : j), toAv = isAv(ax === 'v' ? 'h' : 'v', ax === 'v' ? j : i);
    if (rl === 'light' && (onAvA || toAv) && dd < 140) { const cw = crossW(i, j, ax) + 1; if ((CX - cx) * -dx + (CY - cy) * -dy > 3 && Math.abs((CX - cx) * rx + (CY - cy) * ry) < armW(i, j, ax) + 5) lightB3(lightSt(i, j, ax), cx + dx * cw - rx * aw, cy + dy * cw - ry * aw); }
    const schIn = !onAvA && schoolZone(cx - dx * 15, cy - dy * 15) && !schoolZone(cx - dx * (sl + 26), cy - dy * (sl + 26));   /* в'їзд у шкільну зону з цього боку */
    const t2 = onAvA ? 'limit60' : schIn ? 'limit20' : ['limit50', 'nopark', 'cross', 'limit50'][(hs(i, j, q) * 4) | 0], qx = cx - dx * (sl + 26) + rx * aw, qy = cy - dy * (sl + 26) + ry * aw;
    if (!inT(qx, qy) && segKind(qx, qy) !== 'bridge') { signB(t2, qx, qy); if (schIn) signB('school', cx - dx * (sl + 31) + rx * aw, cy - dy * (sl + 31) + ry * aw); }
    if (onAvA && dd < 160) signB('lanes', cx - dx * (sl + 42) + rx * aw, cy - dy * (sl + 42) + ry * aw);
    if (toAv && !onAvA && rl !== 'light' && dd < 160) { const lx = cx - dx * (sl + 40) + rx * aw, ly = cy - dy * (sl + 40) + ry * aw; if (!inT(lx, ly) && segKind(lx, ly) !== 'bridge') signB(rl === 'stop' ? 'yds' : 'yd', lx, ly); }
    if (hs(i, j, 11 + q) > .85) { const vx = cx - dx * (SL + 55) + rx * (aw + .3), vy = cy - dy * (SL + 55) + ry * (aw + .3); if (!inT(vx, vy)) camB3(vx, vy); }
    if (hs(i, j, 8) > .95 && q === 0) { signB('school', cx + rwV(i) + 1.5, cy + rwH(j) + 3); signB('limit20', cx + rwV(i) + 1.5, cy + rwH(j) + 6); }
  }
}

function flush(arr, t, vb, up) {
  if (!arr.n) return;
  GL.bindTexture(GL.TEXTURE_2D, t); GL.bindBuffer(GL.ARRAY_BUFFER, vb || VBO);
  if (!vb || up) GL.bufferData(GL.ARRAY_BUFFER, arr.a.subarray(0, arr.n), GL.STREAM_DRAW);
  GL.vertexAttribPointer(A.p, 3, GL.FLOAT, false, 44, 0); GL.vertexAttribPointer(A.t, 2, GL.FLOAT, false, 44, 12); GL.vertexAttribPointer(A.c, 4, GL.FLOAT, false, 44, 20); GL.vertexAttribPointer(A.lit, 1, GL.FLOAT, false, 44, 36); GL.vertexAttribPointer(A.sf, 1, GL.FLOAT, false, 44, 40);
  GL.drawArrays(GL.TRIANGLES, 0, arr.n / STRIDE);
}
/* ---------- кольори неба та світла за висотою сонця ---------- */
/* висота°, зеніт, горизонт, пряме світло, розсіяне світло, хмари освітлені, хмари в тіні */
const SKYK = [
  [-30, [3, 6, 20], [13, 21, 45], [0, 0, 0], [1, 1, 1], [44, 52, 80], [18, 24, 44]],
  [-9, [14, 22, 62], [62, 52, 98], [0, 0, 0], [.94, .93, 1.04], [98, 78, 120], [32, 34, 66]],
  [-2, [40, 62, 128], [226, 108, 96], [0, 0, 0], [.8, .72, .88], [255, 122, 112], [78, 62, 112]],
  [3, [68, 102, 172], [255, 146, 76], [.66, .30, .08], [.75, .65, .78], [255, 166, 92], [126, 86, 128]],
  [11, [84, 136, 206], [250, 192, 132], [.66, .42, .18], [.74, .68, .76], [255, 214, 160], [160, 134, 160]],
  [24, [76, 142, 224], [198, 218, 232], [.46, .40, .31], [.71, .73, .80], [255, 250, 240], [182, 196, 218]],
  [55, [64, 134, 224], [180, 212, 240], [.38, .37, .33], [.74, .77, .83], [255, 255, 255], [188, 204, 226]]];
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
function lightNow() {
  const A_ = sunAng(); let n = 1; while (n < SKYK.length - 1 && SKYK[n][0] < A_.el) n++;
  const a = SKYK[n - 1], b = SKYK[n], k = Math.max(0, Math.min(1, (A_.el - a[0]) / (b[0] - a[0])));
  const L_ = { el: A_.el, az: A_.az, u: A_.u, zen: mix3(a[1], b[1], k), hor: mix3(a[2], b[2], k), sun: mix3(a[3], b[3], k), amb: mix3(a[4], b[4], k), cl: mix3(a[5], b[5], k), cd: mix3(a[6], b[6], k) };
  if (A_.u < 100 || A_.u > 320) { const d = Math.max(0, 1 - Math.abs(A_.el - 3) / 12); L_.hor = mix3(L_.hor, [255, 152, 158], d * .5); L_.cl = mix3(L_.cl, [255, 168, 176], d * .4); }
  const cover = cloudCover(), oc = Math.max(0, Math.min(1, (cover - .5) / .5)), nf = night(), br = 1 - nf * .88;
  if (oc > 0) {
    L_.zen = mix3(L_.zen, [104 * br, 118 * br, 140 * br + 5], oc); L_.hor = mix3(L_.hor, [166 * br + 6, 176 * br + 8, 190 * br + 14], oc * .92);
    L_.cl = mix3(L_.cl, [186 * br + 10, 193 * br + 12, 204 * br + 18], oc); L_.cd = mix3(L_.cd, [92 * br + 8, 102 * br + 10, 120 * br + 18], oc);
    L_.amb = mix3(L_.amb, [.86, .89, .94], oc * (1 - nf)); L_.sun = mix3(L_.sun, [0, 0, 0], oc * .94);
  }
  L_.cover = cover; L_.oc = oc; L_.nf = nf;
  const e = A_.el * Math.PI / 180, es = Math.max(6, A_.el) * Math.PI / 180;
  L_.dir = [Math.sin(A_.az) * Math.cos(e), Math.cos(A_.az) * Math.cos(e), Math.sin(e)];
  L_.sdir = [Math.sin(A_.az) * Math.cos(es), Math.cos(A_.az) * Math.cos(es), Math.sin(es)];   /* для тіней: сонце не нижче 6° */
  const v = Math.max(0, Math.min(1, (A_.u - SUNSET) / (DAY - SUNSET))), maz = (-30 + 52 * v) * Math.PI / 180, mel = (7.6 + 2.6 * Math.sin(Math.PI * v)) * Math.PI / 180;
  L_.moon = [Math.sin(maz) * Math.cos(mel), Math.cos(maz) * Math.cos(mel), Math.sin(mel)];
  return L_;
}

/* ---------- небо: градієнт, сонце, місяць, зорі, хмари ---------- */
let SKYP, SKYU = {}, SKYB;
function skyInit() {
  SKYP = mkProg(`attribute vec2 q;void main(){gl_Position=vec4(q,0.0,1.0);}`, `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec4 view,vp;uniform vec3 zen,hor,sunD,moonD,cl,cd;uniform float nf,cover,oc,tm,el,fogk;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.0,a=0.52;for(int k=0;k<5;k++){s+=a*noise(p);p=p*2.07+vec2(17.3,9.1);a*=0.5;}return s;}
void main(){
 float sx=gl_FragCoord.x,sy=vp.y-(gl_FragCoord.y-vp.z);
 float r=(sx-vp.x*0.5)/view.z,u=(view.w-sy)/view.z;
 vec3 d=normalize(vec3(r*view.y+view.x,-r*view.x+view.y,u));
 float z=max(d.z,0.0);
 vec3 col=mix(hor,zen,pow(smoothstep(0.0,0.62,z),0.62));
 float cs=max(dot(d,sunD),0.0),clear=1.0-oc;
 float dusk=clamp(1.0-abs(el-2.0)/13.0,0.0,1.0);
 vec2 hd=normalize(d.xy+0.00001),hs_=normalize(sunD.xy+0.00001);
 float side=pow(max(dot(hd,hs_),0.0),3.0);
 col=mix(col,vec3(1.0,0.46,0.16),side*exp(-z*6.5)*dusk*0.85*clear);
 col+=vec3(0.55,0.12,0.30)*exp(-pow((z-0.2)*6.0,2.0))*dusk*0.28*clear;
 vec3 sunTint=mix(vec3(1.0,0.38,0.10),vec3(1.0,0.95,0.78),clamp(el/22.0,0.0,1.0));
 float up=smoothstep(-4.0,1.0,el);
 col+=sunTint*(pow(cs,10.0)*0.22+pow(cs,90.0)*0.38+pow(cs,900.0)*0.5)*clear*up;
 float disk=smoothstep(0.99935,0.99956,cs)*clear*up;
 col=mix(col,sunTint*1.15+vec3(0.0,0.05,0.04),disk);
 float night=nf*(1.0-fogk);
 if(night>0.02&&d.z>0.0){
  vec2 g=vec2(atan(d.x,d.y),asin(clamp(d.z,-1.0,1.0)))*58.0;
  for(int n=0;n<2;n++){
   float sc=n==0?1.0:2.3;vec2 gg=g*sc,c=floor(gg);float h=h21(c+float(n)*31.7);
   if(h>(n==0?0.86:0.9)){
    vec2 pos=c+0.5+(vec2(h21(c+3.1),h21(c+7.7))-0.5)*0.6;
    float big=h21(c+11.3),rad=n==0?0.07+big*big*0.13:0.11;
    float st=smoothstep(rad,rad*0.2,length(gg-pos));
    float tw=0.78+0.22*sin(tm*(1.5+big*3.0)+h*60.0);
    vec3 tint=mix(vec3(0.75,0.83,1.0),vec3(1.0,0.9,0.72),h21(c+5.5));
    col+=tint*st*tw*night*(n==0?0.65+big*0.8:0.42)*smoothstep(0.015,0.16,d.z);
   }
  }
  float band=dot(d,normalize(vec3(0.62,-0.35,0.70)));
  float mw=exp(-band*band*22.0)*(0.35+fbm(d.xy*7.0+d.z*5.0));
  col+=vec3(0.30,0.34,0.55)*mw*0.2*night*smoothstep(0.03,0.3,d.z);
  float md=acos(clamp(dot(d,moonD),-1.0,1.0)),R=0.028;
  col+=vec3(0.45,0.55,0.80)*(exp(-md*22.0)*0.28+exp(-md*5.0)*0.06)*night;
  if(md<R*1.1){
   vec3 mr=normalize(cross(moonD,vec3(0.0,0.0,1.0))),mu=cross(mr,moonD);
   vec2 m=vec2(dot(d,mr),dot(d,mu))/R;
   float edge=smoothstep(1.02,0.95,length(m));
   float spots=fbm(m*2.3+4.0),cr=smoothstep(0.55,0.75,noise(m*5.0+9.0));
   vec3 mc=vec3(0.96,0.95,0.86)*(0.72+0.42*spots)-cr*0.09;
   float shade=smoothstep(-0.25,0.35,m.x+0.55*sqrt(max(0.0,1.0-m.y*m.y)));
   col=mix(col,mc*(0.16+0.84*shade),edge*night);
  }
 }
 if(d.z>0.0){
  vec2 p=d.xy/(d.z+0.13);
  float n=fbm(p*1.15+vec2(tm*0.008,tm*0.003));
  float thr=mix(0.78,0.14,cover);
  float dens=smoothstep(thr,thr+0.24,n);
  dens=max(dens,oc*0.92)*smoothstep(0.0,0.09,d.z);
  float shapeL=fbm(p*1.15+vec2(tm*0.008,tm*0.003)-hs_*0.12);
  float lit=clamp(0.55+(n-shapeL)*3.2+side*0.25*clear,0.0,1.0);
  lit=mix(lit,fbm(p*2.6-vec2(tm*0.02,0.0))*0.9,oc);
  vec3 cc=mix(cd,cl,lit);
  cc+=sunTint*pow(cs,14.0)*0.35*clear*up*(1.0-dens*0.5);
  col=mix(col,cc,dens*mix(0.9,0.98,oc));
 }
 col=mix(col,hor,fogk*0.85);
 col+=(h21(gl_FragCoord.xy)-0.5)/255.0;
 gl_FragColor=vec4(col,1.0);}`, ['q']);
  for (const n of ['view', 'vp', 'zen', 'hor', 'sunD', 'moonD', 'cl', 'cd', 'nf', 'cover', 'oc', 'tm', 'el', 'fogk']) SKYU[n] = GL.getUniformLocation(SKYP, n);
  SKYB = GL.createBuffer(); GL.bindBuffer(GL.ARRAY_BUFFER, SKYB); GL.bufferData(GL.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), GL.STATIC_DRAW);
}
function drawSky(L_, w, h, fog) {
  if (!SKYP) skyInit();
  GL.useProgram(SKYP); GL.disable(GL.DEPTH_TEST); GL.disable(GL.BLEND);
  GL.bindBuffer(GL.ARRAY_BUFFER, SKYB); GL.enableVertexAttribArray(0); GL.vertexAttribPointer(0, 2, GL.FLOAT, false, 8, 0);
  const v3 = (n, c, k = 1) => GL.uniform3f(SKYU[n], c[0] / k, c[1] / k, c[2] / k);
  GL.uniform4f(SKYU.view, SIN, COS, FOC, HOR); GL.uniform4f(SKYU.vp, w, h, glc.height - h, 0);
  v3('zen', fog ? FOGC : L_.zen, 255); v3('hor', FOGC, 255); v3('sunD', L_.dir); v3('moonD', L_.moon); v3('cl', L_.cl, 255); v3('cd', L_.cd, 255);
  GL.uniform1f(SKYU.nf, L_.nf); GL.uniform1f(SKYU.cover, L_.cover); GL.uniform1f(SKYU.oc, L_.oc); GL.uniform1f(SKYU.tm, S.time % 3600); GL.uniform1f(SKYU.el, L_.el); GL.uniform1f(SKYU.fogk, fog ? 1 : 0);
  GL.drawArrays(GL.TRIANGLES, 0, 3);
  GL.useProgram(PRG); GL.enable(GL.BLEND);
}

/* ---------- карта тіней ---------- */
let SHP, SHU = {}, SHFB, SHTEX, SHSIZE = 0, shadowsOn = true;
const SHR = 58, SHD = 260;
function shadowInit() {
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  SHSIZE = Math.min(coarse ? 1024 : 2048, GL.getParameter(GL.MAX_TEXTURE_SIZE));
  SHP = mkProg(`attribute vec3 p;attribute vec2 t;attribute vec4 c;uniform vec3 lr,lu,ld,org;uniform vec2 rd;varying vec2 vt;varying float va;varying float vz;
void main(){float x=(dot(p,lr)-org.x)/rd.x,y=(dot(p,lu)-org.y)/rd.x,z=-(dot(p,ld)-org.z)/rd.y;vt=t;va=c.a;vz=z*0.5+0.5;gl_Position=vec4(x,y,z,1.0);}`, `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D s;varying vec2 vt;varying float va;varying float vz;
void main(){if(texture2D(s,vt).a*va<0.5)discard;vec3 e=fract(clamp(vz,0.0,0.999999)*vec3(1.0,255.0,65025.0));e-=e.yzz*vec3(1.0/255.0,1.0/255.0,0.0);gl_FragColor=vec4(e,1.0);}`, ['p', 't', 'c']);
  for (const n of ['lr', 'lu', 'ld', 'org', 'rd']) SHU[n] = GL.getUniformLocation(SHP, n);
  SHTEX = GL.createTexture(); GL.activeTexture(GL.TEXTURE1); GL.bindTexture(GL.TEXTURE_2D, SHTEX);
  GL.texImage2D(GL.TEXTURE_2D, 0, GL.RGBA, SHSIZE, SHSIZE, 0, GL.RGBA, GL.UNSIGNED_BYTE, null);
  for (const [k, v] of [[GL.TEXTURE_MIN_FILTER, GL.NEAREST], [GL.TEXTURE_MAG_FILTER, GL.NEAREST], [GL.TEXTURE_WRAP_S, GL.CLAMP_TO_EDGE], [GL.TEXTURE_WRAP_T, GL.CLAMP_TO_EDGE]]) GL.texParameteri(GL.TEXTURE_2D, k, v);
  GL.activeTexture(GL.TEXTURE0);
  SHFB = GL.createFramebuffer(); GL.bindFramebuffer(GL.FRAMEBUFFER, SHFB);
  const rb = GL.createRenderbuffer(); GL.bindRenderbuffer(GL.RENDERBUFFER, rb); GL.renderbufferStorage(GL.RENDERBUFFER, GL.DEPTH_COMPONENT16, SHSIZE, SHSIZE);
  GL.framebufferRenderbuffer(GL.FRAMEBUFFER, GL.DEPTH_ATTACHMENT, GL.RENDERBUFFER, rb);
  GL.framebufferTexture2D(GL.FRAMEBUFFER, GL.COLOR_ATTACHMENT0, GL.TEXTURE_2D, SHTEX, 0);
  if (GL.checkFramebufferStatus(GL.FRAMEBUFFER) !== GL.FRAMEBUFFER_COMPLETE) shadowsOn = false;
  GL.bindFramebuffer(GL.FRAMEBUFFER, null);
}
/* базис світла в координатах камери та прив’язка до сітки, щоб тіні не мерехтіли */
function shadowSetup(L_) {
  const s = L_.sdir, hl = Math.hypot(s[0], s[1]) || 1, r = [-s[1] / hl, s[0] / hl, 0], u = [s[1] * r[2] - s[2] * r[1], s[2] * r[0] - s[0] * r[2], s[0] * r[1] - s[1] * r[0]];
  const cam = v => [v[0] * COS - v[1] * SIN, v[2], v[0] * SIN + v[1] * COS];
  const C = [CX + SIN * 34, CY + COS * 34, 0], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], tx = 2 * SHR / SHSIZE;
  const rel = [C[0] - CX, C[1] - CY, -CZ], snap = v => { const w = dot(C, v); return dot(rel, v) + Math.floor(w / tx) * tx - w; };
  return { lr: cam(r), lu: cam(u), ld: cam(s), org: [snap(r), snap(u), dot(rel, s)] };
}
function shadowPass(M, list) {
  GL.bindFramebuffer(GL.FRAMEBUFFER, SHFB); GL.viewport(0, 0, SHSIZE, SHSIZE); GL.disable(GL.SCISSOR_TEST);
  GL.clearColor(1, 1, 1, 1); GL.enable(GL.DEPTH_TEST); GL.depthMask(true); GL.depthFunc(GL.LEQUAL); GL.clear(GL.COLOR_BUFFER_BIT | GL.DEPTH_BUFFER_BIT); GL.disable(GL.BLEND);
  GL.useProgram(SHP);
  GL.uniform3fv(SHU.lr, M.lr); GL.uniform3fv(SHU.lu, M.lu); GL.uniform3fv(SHU.ld, M.ld); GL.uniform3fv(SHU.org, M.org); GL.uniform2f(SHU.rd, SHR, SHD);
  for (let n = 0; n < 5; n++) GL.disableVertexAttribArray(n);
  for (const n of [0, 1, 2]) GL.enableVertexAttribArray(n);
  for (const q of list) {
    if (!q.arr.n) continue;
    GL.bindTexture(GL.TEXTURE_2D, q.t); GL.bindBuffer(GL.ARRAY_BUFFER, q.vb);
    if (q.up) GL.bufferData(GL.ARRAY_BUFFER, q.arr.a.subarray(0, q.arr.n), GL.STREAM_DRAW);
    GL.vertexAttribPointer(0, 3, GL.FLOAT, false, STRIDE * 4, 0); GL.vertexAttribPointer(1, 2, GL.FLOAT, false, STRIDE * 4, 12); GL.vertexAttribPointer(2, 4, GL.FLOAT, false, STRIDE * 4, 20);
    GL.drawArrays(GL.TRIANGLES, 0, q.arr.n / STRIDE);
  }
  GL.bindFramebuffer(GL.FRAMEBUFFER, null); GL.useProgram(PRG);
}
const VBOS = { solid: new Map(), no: new Map(), cast: new Map() };
const withVB = (m, store) => [...m].map(([t, arr]) => { let vb = store.get(t); if (!vb) store.set(t, vb = GL.createBuffer()); return { t, arr, vb, up: true }; });

/* ---------- плоскі м’які тіні під авто й людьми (щоб не «висіли» й уночі) ---------- */
function blob(x, y, h, w, l, a) {
  const s = Math.sin(h), c = Math.cos(h), P = (rx, f) => [x + c * rx * w / 2 + s * f * l / 2, y - s * rx * w / 2 + c * f * l / 2, .052];
  flat([P(-.7, 1), P(.7, 1), P(1, .78), P(1, -.78), P(.7, -1), P(-.7, -1), P(-1, -.78), P(-1, .78)], [6, 8, 18, a]);
}

/* ---------- калюжі та ґрунтовки ---------- */
function puddlesOn(x0, y0, rad, fn) {
  for (const vert of [true, false]) {
    const along = vert ? y0 : x0, cross = vert ? x0 : y0, ri = Math.round(cross / B);
    if (Math.abs(cross - ri * B) > rad + RW) continue;
    for (let k = Math.floor((along - rad) / 13); k <= Math.floor((along + rad) / 13); k++) {
      const q = hs(ri * 3 + (vert ? 0 : 7919), k, 201); if (q < .3) continue;
      const side = hs(k, ri, 202) > .5 ? 1 : -1, off = ri * B + side * (3.5 + (hs(k, ri, 203) - .5) * 3.4), pos = k * 13 + 3 + hs(ri, k, 204) * 7;
      const al = 1.7 + hs(k, ri, 205) * 2.6, ac = .85 + hs(ri, k, 206) * .95, x = vert ? off : pos, y = vert ? pos : off;
      const cx = Math.round(x / B), cy = Math.floor(y / B);
      if (vert && (tunAt(cx, cy) || dirtSeg(true, cx, cy) && onDirtSpan(y))) continue;
      if (!vert && dirtSeg(false, Math.floor(x / B), Math.round(y / B)) && onDirtSpan(x)) continue;
      if (nearRB(x, y, RBO + 3)) continue;
      if (fn(x, y, vert ? ac : al, vert ? al : ac, k + ri * 31)) return true;
    }
  }
  return false;
}
const puddleAt = (x, y) => onRoad(x, y) && puddlesOn(x, y, 4, (px, py, rx, ry) => ((x - px) / rx) ** 2 + ((y - py) / ry) ** 2 < 1);
const onDirtSpan = t => { const m = ((t % B) + B) % B; return m > SL + 6 && m < B - SL - 6; };
const DIRT = new Map();
function dirtSeg(vert, i, j) {
  const key = (vert ? 'v' : 'h') + i + ',' + j; let r = DIRT.get(key); if (r !== undefined) return r;
  if (isRB(i, j) || isRB(vert ? i : i + 1, vert ? j + 1 : j)) r = false;
  else if (vert) r = dist_(i, j) === 'private' && dist_(i - 1, j) === 'private' && hs(i, j, 207) > .3 && !(hs(i, j, 22) > .93) && !(hs(i, j, 9) > .93 || hs(i - 1, j, 9) > .93 || hs(i + 1, j, 9) > .93) && !(hs(i, j, 50) > .9 || hs(i, j, 31) > .8 || hs(i, j, 60) > .8 || hs(i, j, 1) > .6 || hs(i, j, 7) > .82) && !hasSTO(i, j) && !isMall(i, j) && !isMall(i - 1, j);
  else r = dist_(i, j) === 'private' && dist_(i, j - 1) === 'private' && hs(i, j, 208) > .4 && !(hs(j, 0, 30) > .72) && !isMall(i, j) && !isMall(i, j - 1);
  if (DIRT.size > 500) DIRT.clear(); DIRT.set(key, r); return r;
}
function dirtAt(x, y) {
  if (HWON) return false;
  const ri = Math.round(x / B), rj = Math.round(y / B);
  if (Math.abs(x - ri * B) < RW) return onDirtSpan(y) && dirtSeg(true, ri, Math.floor(y / B));
  if (Math.abs(y - rj * B) < RW) return onDirtSpan(x) && dirtSeg(false, Math.floor(x / B), rj);
  return false;
}
function drawDirt(i, j) {
  for (const vert of [true, false]) {
    if (!dirtSeg(vert, i, j)) continue;
    const cx = i * B, cy = j * B, a = SL + 6, b = B - SL - 6, wetD = Math.min(1, S.wet || 0), snow = S.season === 2;
    const base = snow ? [196, 196, 190] : mix3([164, 128, 90], [104, 80, 58], wetD), rut = mul(base, .8), edge = mul(base, .9);
    const P = (c, t, z) => vert ? [cx + c, cy + t, z] : [cx + t, cy + c, z];
    const Q = (c0, c1, t0, t1, col_, z) => flat([P(c0, t0, z), P(c1, t0, z), P(c1, t1, z), P(c0, t1, z)], col_);
    Q(-RW, RW, a, b, base, .036);
    for (const c of [-4.3, -2.7, 2.7, 4.3]) Q(c - .26, c + .26, a, b, rut, .038);
    Q(-.35, .35, a, b, snow ? base : mix3(base, [112, 128, 70], .45), .038);
    for (let t = a; t < b; t += 2.4) {
      const px = vert ? cx : cx + t, py = vert ? cy + t : cy; if (Math.hypot(px - CX, py - CY) > 60) continue;
      for (const e of [-1, 1]) flat([P(e * RW, t, .037), P(e * (RW + .25 + hs(t | 0, e, 209) * .8), t + 1.2, .037), P(e * RW, t + 2.4, .037)], edge);
      for (let n = 0; n < 4; n++) { const c = (hs(t | 0, n, 210) - .5) * (RW * 2 - 1), tt = t + hs(n, t | 0, 211) * 2.2, sz = .08 + hs(n, i + j, 212) * .14; Q(c, c + sz, tt, tt + sz, mul(base, n % 2 ? 1.2 : .68), .039); }
    }
  }
}
function drawPuddles(L_) {
  const wet = S.wet || 0; if (wet < .04 || S.season === 2) return;
  const sky = mix3(L_.hor, L_.zen, .55), water = mix3([50, 56, 66], sky, .62), shine = mix3(sky, [255, 255, 255], .3 * (1 - L_.nf));
  puddlesOn(CX + SIN * 30, CY + COS * 30, 46, (x, y, rx, ry, id) => {
    const grow = .45 + .55 * Math.min(1, wet * 1.3), ring = (k, z, c, dx, dy) => flat(Array.from({ length: 14 }, (_, n) => { const a = n * TAU / 14, w = (.82 + hs(id, n, 213) * .34) * k * grow; return [x + dx + Math.sin(a) * rx * w, y + dy + Math.cos(a) * ry * w, z]; }), c);
    ring(1.14, .046, [30, 32, 40, .3 * Math.min(1, wet * 2)], 0, 0); ring(1, .047, [water[0], water[1], water[2], .86 * Math.min(1, wet * 1.6)], 0, 0); ring(.45, .048, [shine[0], shine[1], shine[2], .4 * Math.min(1, wet * 1.6)], rx * .12, ry * .18);
    if (raining() && Math.hypot(x - CX, y - CY) < 28) for (let n = 0; n < 2; n++) { const t = (S.time * 1.4 + hs(id, n) * 3) % 1, ph = Math.floor(S.time * 1.4 + hs(id, n) * 3), ox = (hs(id + ph, n, 214) - .5) * rx, oy = (hs(n, id + ph, 215) - .5) * ry, R_ = .06 + t * .34, c = [shine[0], shine[1], shine[2], .6 * (1 - t)]; for (let s = 0; s < 10; s++) { const a = s * TAU / 10, b = (s + 1) * TAU / 10; flat([[x + ox + Math.sin(a) * R_, y + oy + Math.cos(a) * R_, .049], [x + ox + Math.sin(b) * R_, y + oy + Math.cos(b) * R_, .049], [x + ox + Math.sin(b) * (R_ + .035), y + oy + Math.cos(b) * (R_ + .035), .049], [x + ox + Math.sin(a) * (R_ + .035), y + oy + Math.cos(a) * (R_ + .035), .049]], c); } }
    return false;
  });
}

/* ---------- частинки: іскри, бризки, пил, дим ---------- */
function splashSound(k) {
  if (!AC) return;
  try { const n = AC.sampleRate * .45 | 0, buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2); const src = AC.createBufferSource(), f = AC.createBiquadFilter(), v = AC.createGain(); src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .6; v.gain.value = .04 + .14 * k; src.connect(f); f.connect(v); v.connect(AC.destination); src.start(); } catch (e) { }
}
const rnd = (a, b) => a + Math.random() * (b - a);
function emit(p) { if (parts.length < 800) parts.push(p); }
function wheelFx(dt) {
  S.splash = Math.max(0, (S.splash || 0) - dt);
  const wet = S.wet || 0, snow = S.season === 2;
  const one = (c, v, me) => {
    if (Math.abs(v) < 1.6) return;
    const s = Math.sin(c.h), co = Math.cos(c.h), dir = v < 0 ? -1 : 1, sp = Math.abs(v), soft = Math.min(1, sp / 14);
    for (const front of [1, -1]) for (const e of [-1, 1]) {
      const x = c.x + co * e * c.w * .47 + s * front * c.l * .33, y = c.y - s * e * c.w * .47 + co * front * c.l * .33;
      if (!snow && wet > .15 && puddleAt(x, y)) {
        const n = Math.floor(dt * (35 + sp * 17) * Math.min(1, wet * 1.5) + Math.random());
        for (let k = 0; k < n; k++) { const out = e * rnd(.6, 2.2 + sp * .16), fw = sp * rnd(.2, .55) * dir; emit({ k: 'w', x, y, z: .12, vx: co * out + s * fw, vy: -s * out + co * fw, vz: rnd(.8, 1.4 + soft * 3.4), l: rnd(.35, .75), m: .75, r: rnd(.05, .13) }); }
        if (sp > 6 && Math.random() < dt * 14) emit({ k: 'mi', x, y, z: .4, vx: co * e * 1.4 + s * sp * .3 * dir, vy: -s * e * 1.4 + co * sp * .3 * dir, vz: rnd(.5, 1.3), l: .7, m: .7, r: .4 });
        if (me && front === 1 && sp > 7 && !(S.inPud > 0)) { S.splash = .75; S.splashK = Math.min(1, sp / 18); S.splashE = e; splashSound(S.splashK); }
        if (me) S.inPud = .25;
      } else if (front === -1) {
        const road = onRoad(x, y), dirt = road && dirtAt(x, y), off = !road && !offOk(x, y) && !solidAt(x, y);
        if (dirt || off) {
          if (wet > .35 && !snow) { if (Math.random() < dt * sp * 2.4) emit({ k: 'm', x, y, z: .15, vx: -s * dir * rnd(.5, 2.5) + co * e * rnd(0, 1.4), vy: -co * dir * rnd(.5, 2.5) - s * e * rnd(0, 1.4), vz: rnd(.8, 2.6) * soft + .5, l: rnd(.4, .8), m: .8, r: rnd(.06, .13) }); }
          else { const n = Math.floor(dt * (9 + sp * 3.4) + Math.random()); for (let k = 0; k < n; k++) emit({ k: 'd', x: x + rnd(-.2, .2), y: y + rnd(-.2, .2), z: .25, vx: -s * dir * sp * rnd(.02, .2) + co * e * rnd(0, .9), vy: -co * dir * sp * rnd(.02, .2) - s * e * rnd(0, .9), vz: rnd(.25, 1.1), l: rnd(1, 2.1), m: 2.1, r: rnd(.36, .62) * (.6 + soft * .65) }); }
        } else if (!snow && wet > .55 && road && sp > 11 && Math.random() < dt * sp * .9) emit({ k: 'mi', x, y, z: .3, vx: s * dir * sp * .25 + rnd(-.6, .6), vy: co * dir * sp * .25 + rnd(-.6, .6), vz: rnd(.3, 1), l: .6, m: .6, r: .35 });
      }
    }
  };
  S.inPud = Math.max(0, (S.inPud || 0) - dt);
  one({ x: S.x, y: S.y, h: S.h, w: S.car.w, l: S.car.l }, S.speed / 3.6, true);
  for (const c of cars) if (!c.cyc && Math.abs(c.x - S.x) < 45 && Math.abs(c.y - S.y) < 45) one(c, c.v || 0, false);
}
function stepParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += (p.vz || 0) * dt;
    if (p.s) { p.vz -= 11 * dt; if (p.z < .04 && p.vz < 0) { p.z = .04; p.vz = -p.vz * .38; p.vx *= .72; p.vy *= .72; } }
    else if (p.k === 'w' || p.k === 'm') p.vz -= 9.8 * dt;
    else { const f = Math.pow(p.k === 'd' ? .22 : .45, dt); p.vx *= f; p.vy *= f; if (p.k === 'd') p.vz *= Math.pow(.4, dt); }
    if (p.l <= 0 || p.z < 0) parts.splice(i, 1);
  }
}
function burst(x, y, n) {
  for (let k = 0; k < n * 2.6; k++) { const a = Math.random() * TAU, v = rnd(2, 11); emit({ s: true, x: x + rnd(-.3, .3), y: y + rnd(-.3, .3), z: rnd(.35, 1), vx: Math.sin(a) * v, vy: Math.cos(a) * v, vz: rnd(.5, 6), l: rnd(.3, 1.2), m: 1.2 }); }
  for (let k = 0; k < n * .6; k++) emit({ s: false, x, y, z: .5 + Math.random() * .6, vx: rnd(-3, 3), vy: rnd(-3, 3), vz: rnd(.4, 2), l: rnd(.8, 2.2), m: 2.2 });
  emit({ k: 'f', x, y, z: .8, vx: 0, vy: 0, vz: 0, l: .16, m: .16 });
}
function drawParts(L_) {
  if (!parts.length) return;
  const soft = newBuf(), day = 1 - L_.nf * .65, tint = [(L_.amb[0] + L_.sun[0] * .8) * day, (L_.amb[1] + L_.sun[1] * .8) * day, (L_.amb[2] + L_.sun[2] * .8) * day];
  const puff = (x, y, z, r, c, a) => { const hx = COS * r, hy = -SIN * r, P = [[x - hx, y - hy, z - r], [x + hx, y + hy, z - r], [x + hx, y + hy, z + r], [x - hx, y - hy, z + r]]; PSF = 2; for (const k of [0, 1, 2, 0, 2, 3]) vtx(soft, P[k], FULL[k][0], FULL[k][1], c, a, 1); };
  const C = (r, g_, b) => [Math.min(255, r * tint[0]), Math.min(255, g_ * tint[1]), Math.min(255, b * tint[2])];
  for (const p of parts) {
    const d = (p.x - CX) * SIN + (p.y - CY) * COS; if (d < .6 || d > 120) continue;
    const q = Math.max(0, Math.min(1, p.l / p.m));
    if (p.s) {
      const k = .035, tx = p.x - p.vx * k, ty = p.y - p.vy * k, tz = p.z - p.vz * k, dx = p.x - tx, dy = p.y - ty, dz = p.z - tz, vx = p.x - CX, vy = p.y - CY, vz = p.z - CZ;
      let sx = dy * vz - dz * vy, sy = dz * vx - dx * vz, sz = dx * vy - dy * vx; const m = .022 / (Math.hypot(sx, sy, sz) || 1); sx *= m; sy *= m; sz *= m;
      poly([[tx, ty, tz], [p.x - sx, p.y - sy, p.z - sz], [p.x + dx * .12, p.y + dy * .12, p.z + dz * .12], [p.x + sx, p.y + sy, p.z + sz]], [255, 120 + q * 130, 20 + q * 120], { add: 1, a: Math.min(1, q * 2.2) });
      if (d < 40) lamp3(p.x, p.y, p.z, .11, [255, 170, 60], q * .9);
    } else if (p.k === 'f') { lamp3(p.x, p.y, p.z, 2.4, [255, 190, 90], q * .9); lamp3(p.x, p.y, p.z, .8, [255, 250, 220], q); }
    else if (p.k === 'w') puff(p.x, p.y, p.z, p.r * 1.5, C(214, 232, 248), .95 * Math.min(1, q * 2));
    else if (p.k === 'm') puff(p.x, p.y, p.z, p.r * 1.4, C(98, 70, 46), Math.min(1, q * 2.4));
    else if (p.k === 'mi') puff(p.x, p.y, p.z, p.r * (1 + (1 - q) * 2.4), C(205, 216, 228), .34 * q);
    else if (p.k === 'd') puff(p.x, p.y, p.z + p.r * (1 - q), p.r * (1 + (1 - q) * 2.8), C(...(S.season === 2 ? [232, 236, 242] : [222, 194, 152])), .72 * q);
    else if (p.k === 'sk') puff(p.x, p.y, p.z, .28 + (1 - q) * 1.0, C(52, 52, 56), .62 * Math.min(1, q * 1.6));
    else if (p.k === 'sw') puff(p.x, p.y, p.z, .25 + (1 - q) * 1.1, C(226, 230, 234), .5 * Math.min(1, q * 1.6));
    else puff(p.x, p.y, p.z, .3 + (1 - q) * .8, [115, 115, 118], Math.min(.8, q));
  }
  if (soft.n) glass_.push({ t: GLOWT, arr: soft, d: 0 });
}
/* краплі на склі, коли заїхав у калюжу (вид із салону) */
function splashOverlay(w, h) {
  if (!(S.splash > 0) || S.view === 2) return;
  const t = .75 - S.splash, k = S.splashK || .5, e = S.splashE || 1, a = Math.min(1, S.splash * 2.2);
  for (let n = 0; n < 150 * k; n++) {
    const bx = w * (.5 + e * (.12 + hs(n, 1, 220) * .38)), vx = e * w * (hs(n, 2, 221) - .25) * .55, vy = h * (1 + hs(n, 3, 222) * 1.5) * (.5 + k * .5);
    const x = bx + vx * t, y = h * .96 - vy * t + h * 1.55 * t * t, r = 2.5 + hs(n, 4, 223) * 9 * k;
    X.fillStyle = 'rgba(228,240,255,' + (a * (.4 + hs(n, 5, 224) * .5)) + ')'; X.beginPath(); X.ellipse(x, y, r * .7, r * (1.1 + t), -e * .35, 0, TAU); X.fill();
  }
}

function render(cx2, w, h, cam, foc, mini) {
  if (!GL) return;
  if (!PRG) glInit();
  CX = cam.x; CY = cam.y; CZ = cam.z; SIN = Math.sin(cam.yaw); COS = Math.cos(cam.yaw); FOC = foc; W2 = w / 2; HOR = h * (cam.hor || .5);
  FPM.clear(); ground_.clear(); solid_.clear(); solidNo_.clear(); cast_.clear(); glass_.length = 0; glow_.length = 0; poolN = 0; CASTONLY = false;
  const fog = foggy(), wet = raining(), nf = night(), sn = S.season, tk = segKind(CX, CY) === 'tunnel'; nightV = nf;
  const L_ = lightNow();
  FOGD = fog ? 90 : 420; FOGC = fog ? mix3([196, 200, 206], [16, 22, 42], nf * .9) : L_.hor;
  SUNW = L_.sdir; GSF = .62 + .38 * L_.sdir[2]; SUNSIDE = [Math.cos(L_.az), -Math.sin(L_.az)];
  CASTING = shadowsOn && !mini && !S.shop && !fog && Math.max(...L_.sun) > .05;
  rect(CX - 640, CY - 640, CX + 640, CY + 640, sn === 2 ? '#e4eaee' : sn === 1 ? '#857b50' : '#6f8a64', -.02);
  const ci = Math.round(CX / B), cj = Math.round(CY / B);
  if (HWON) HW.world(mini); else if (S.shop) shopDraw(); else world(mini, ci, cj);
  if (typeof HW !== 'undefined' && !S.shop) HW.gates(mini);
  if (!mini && !S.shop && typeof ROADFX !== 'undefined') ROADFX.draw();
  for (const c of cars) if (Math.hypot(c.x - CX, c.y - CY) < (mini ? 150 : 260)) { if (c.cyc) cycB3(c, c.x, c.y); else carItems(c, mini); }
  if (!mini && typeof GAS !== 'undefined') GAS.drawCars();
  for (const o of STAT) if (Math.hypot(o.x - CX, o.y - CY) < (mini ? 70 : 150)) { if (o.pillar) { box(o.x, o.y, 0, .55, .55, 0, 4.4, [120, 122, 134]); box(o.x, o.y, 0, .6, .6, .35, .75, [244, 196, 30], { lit: .4 }); box(o.x, o.y, 0, .59, .59, 1.1, 1.3, [20, 20, 24]); if (!mini) { box(o.x, o.y, 0, .24, 10.6, 4.25, 4.45, [74, 76, 90]); box(o.x, o.y, 0, .12, 3, 4.12, 4.25, [150, 240, 255], { lit: 1 }); } } else if (o.isle) { box(o.x, o.y, 0, o.w, o.l, 0, .3, [196, 192, 182]); box(o.x, o.y, 0, o.w - .35, o.l - .35, .3, .38, S.season === 2 ? [236, 242, 246] : [82, 140, 66]); if (!mini) { if (o.small) bush(o.x, o.y, .7); else plant(o.x, o.y, .75, Math.abs(o.y | 0) % 5 + 1); if (!o.small) { bush(o.x, o.y - 2.4, .6); bush(o.x, o.y + 2.4, .6); } } } else if (o.ob) { box(o.x, o.y, 0, o.w * .35, o.l, .25, 1, (o.y / 5 | 0) % 2 ? [235, 120, 20] : [240, 240, 240]); cone(o.x - 1.1, o.y, .4, 0, .9, [240, 110, 20], 6); } else carItems(o, mini || Math.hypot(o.x - CX, o.y - CY) > 55); }
  if (!HWON && !S.shop) surDraw(mini); debrisDraw(mini); if (!mini && !S.walk) cabHood();
  if (!mini && !S.shop) drawPuddles(L_);
  if (CASTING && S.view !== 2 && !S.walk) { CASTONLY = true; carItems({ x: S.x, y: S.y, h: S.h, ty: S.car.ty, w: S.car.w, l: S.car.l, col: S.car.col, brake: false, dmg: 0 }, true); CASTONLY = false; }
  for (const t of trams) for (let k = 0; k < 3; k++) { const tx = t.x - t.dir * k * 8.6; box(tx, t.y, PI / 2, 2.4, 8.4, .5, 3.4, k ? [235, 235, 240] : [215, 45, 45]); box(tx, t.y, PI / 2, 2.46, 8, 1.6, 2.6, [60, 85, 115]); box(tx, t.y, PI / 2, 2.2, 7, .15, .5, [30, 30, 34]); }
  if (S.pol) { carItems(S.pol.car, mini); if (!mini) regB3('y', S.pol.x, S.pol.y); }
  if (S.view === 2 && !mini && !S.walk) carItems({ x: S.x, y: S.y, h: S.h, ty: S.car.ty, w: S.car.w, l: S.car.l, col: S.car.col, brake: !!keys.ArrowDown, dmg: S.dmg, hz: S.haz, dz: S.dz, lost: S.lost, dn: S.dn }, false);
  if (!mini) {
    for (const b of birds) bill(b.x, b.y, b.z, 'bird' + (b.fl ? (S.time * 8 | 0) % 2 : 2), .5, .4, 80, (x, y, k) => { X.strokeStyle = '#555'; X.lineWidth = 3; const wv = b.fl && (S.time * 8 | 0) % 2 ? .14 * k : .03 * k; X.beginPath(); X.moveTo(x - .2 * k, y - .15 * k - wv); X.lineTo(x, y - .1 * k); X.lineTo(x + .2 * k, y - .15 * k - wv); X.stroke(); circ(x, y - .1 * k, .08 * k, '#7d818a'); });
    for (const w_ of walkers) if (Math.hypot(w_.x - CX, w_.y - CY) < 100) { pedB3(w_, w_.x, w_.y); if (w_.dog) pedB3({ k: 3, col: '#a0713f', ph: w_.ph }, w_.x + .8, w_.y + w_.dir * .9); }
    for (const p of peds) pedB3(p, p.x, p.y);
    if (S.walk && S.wv) pedB3({ k: 0, col: '#2f6fb3', ph: S.wph || 0 }, S.x, S.y);
    drawParts(L_);
    if (!S.shop && (S.season === 2 || S.season === 1)) seasonGround();
  }
  /* ---- вивід на відеокарту ---- */
  const dpr = 1; if (glc.width < w * dpr || glc.height < h * dpr) { glc.width = Math.max(glc.width, w); glc.height = Math.max(glc.height, h); }
  GL.viewport(0, glc.height - h, w, h); GL.enable(GL.SCISSOR_TEST); GL.scissor(0, glc.height - h, w, h);
  const lists = { solid: withVB(solid_, VBOS.solid), no: withVB(solidNo_, VBOS.no), cast: withVB(cast_, VBOS.cast) };
  let M = null;
  if (CASTING) { M = shadowSetup(L_); shadowPass(M, lists.solid.concat(lists.cast)); for (const q of lists.solid) q.up = false; }
  GL.viewport(0, glc.height - h, w, h); GL.enable(GL.SCISSOR_TEST); GL.scissor(0, glc.height - h, w, h);
  GL.clearColor(FOGC[0] / 255, FOGC[1] / 255, FOGC[2] / 255, 1); GL.depthMask(true); GL.clear(GL.COLOR_BUFFER_BIT | GL.DEPTH_BUFFER_BIT);
  /* небо */
  for (let n = 1; n < 5; n++) GL.disableVertexAttribArray(n);
  drawSky(L_, w, h, fog);
  GL.activeTexture(GL.TEXTURE1); GL.bindTexture(GL.TEXTURE_2D, SHTEX); GL.activeTexture(GL.TEXTURE0);
  for (let n = 0; n < 5; n++) GL.enableVertexAttribArray(n);
  GL.uniform4f(U.k, 2 * FOC / w, 2 * FOC / h, 1 - 2 * HOR / h, 0); GL.uniform3f(U.fog, FOGC[0] / 255, FOGC[1] / 255, FOGC[2] / 255);
  GL.uniform1f(U.fd, FOGD); GL.uniform1f(U.dark, .7 * nf); GL.uniform1f(U.headl, S.lights && !S.walk && !(S.br.hl && S.br.hr) && !mini ? 1 : 0); GL.uniform1f(U.add, 0); GL.uniform1f(U.cut, .01);
  GL.uniform3f(U.amb, L_.amb[0], L_.amb[1], L_.amb[2]); GL.uniform3f(U.sunc, L_.sun[0], L_.sun[1], L_.sun[2]);
  GL.uniform1f(U.shOn, M ? 1 : 0); GL.uniform1f(U.texel, 1.35 / (SHSIZE || 2048));
  if (M) { GL.uniform3fv(U.lr, M.lr); GL.uniform3fv(U.lu, M.lu); GL.uniform3fv(U.ld, M.ld); GL.uniform3fv(U.org, M.org); GL.uniform2f(U.rd, SHR, SHD); } else GL.uniform2f(U.rd, SHR, SHD);
  GL.blendFunc(GL.SRC_ALPHA, GL.ONE_MINUS_SRC_ALPHA); GL.enable(GL.BLEND);
  GL.disable(GL.DEPTH_TEST);
  { const sx = Math.floor(CX / 480) * 480, sy = Math.floor(CY / 480) * 480; GL.uniform4f(U.cw, CX - sx, CY - sy, SIN, COS); GL.uniform1f(U.hwf, HWON ? 1 : 0); if (HWON) GL.uniform3f(U.gp, HW.HX - sx, HW.blend(CY), HW.laneLat(0, CY) - 1.85); else GL.uniform3f(U.gp, 0, 0, 0); GL.uniform1f(U.wetk, wet ? 1 : 0); GL.uniform1f(U.gnd, 1); }
  for (const z of [...ground_.keys()].sort((a, b) => a - b)) flush(ground_.get(z), WHITE);
  GL.uniform1f(U.gnd, 0);
  GL.enable(GL.DEPTH_TEST); GL.depthFunc(GL.LEQUAL);
  GL.disable(GL.BLEND); GL.uniform1f(U.cut, .5);
  for (const q of lists.solid) flush(q.arr, q.t, q.vb, q.up);
  for (const q of lists.no) flush(q.arr, q.t, q.vb, true);
  GL.enable(GL.BLEND); GL.depthMask(false); GL.uniform1f(U.cut, .01);
  glass_.sort((a, b) => b.d - a.d); for (const q of glass_) flush(q.arr, q.t);
  GL.blendFunc(GL.SRC_ALPHA, GL.ONE); GL.uniform1f(U.add, 1);
  const byT = new Map(); for (const q of glow_) { const a = bucket(byT, q.t); a.room(q.arr.n); a.a.set(q.arr.a.subarray(0, q.arr.n), a.n); a.n += q.arr.n; } for (const [t, arr] of byT) flush(arr, t);
  GL.depthMask(true);
  X = cx2; X.drawImage(glc, 0, 0, w, h, 0, 0, w, h);
  /* ---- ефекти поверх сцени ---- */
  const roof = tk || segKind(S.x, S.y) === 'tunnel';
  if (fog && !roof) { X.fillStyle = 'rgba(200,204,208,.14)'; X.fillRect(0, 0, w, h); }
  if (S.lights && !mini && (nf > .2 || roof)) beams(w, h, nf);
  if (!mini && wet && sn !== 2 && !roof) { X.fillStyle = 'rgba(190,200,215,.1)'; X.fillRect(0, 0, w, h); X.strokeStyle = 'rgba(200,215,255,.5)'; X.lineWidth = 1; X.beginPath(); for (let i = 0; i < (S.wipers ? 30 : 110); i++) { const x = Math.random() * w, y = Math.random() * h; X.moveTo(x, y); X.lineTo(x - 4, y + 14); } X.stroke(); }
  if (!mini && !S.walk && S.wipers && S.view === 0) { const an = PI * (.15 + .7 * (.5 + .5 * Math.sin(S.time * 5))); X.strokeStyle = '#000'; X.lineWidth = 5; X.beginPath(); X.moveTo(w * .5, h); X.lineTo(w * .5 + Math.cos(PI + an) * h * .8, h + Math.sin(PI + an) * h * .8); X.stroke(); }
  if (!mini) screen5(w, h, roof);
}
function drawIce(p) {
  const z = (c, sc, du, dv, zz) => flat(icePoly(p, sc, du, dv).map(q => [q[0], q[1], zz]), c);
  z('rgba(200,228,245,.16)', 1.18, 0, 0, .044);               /* м'який край: мокрий асфальт навколо */
  z('rgba(175,222,252,.66)', 1, 0, 0, .045);                    /* сама крига */
  z('rgba(240,250,255,.5)', .58, -p.a * .12, -p.b * .1, .046); /* блиск */
}
function seasonGround() {
  const i0 = Math.round(CX / B), j0 = Math.round(CY / B);
  if (S.season === 2) {
    for (let k = Math.floor((CY - 70) / 24); k < (CY + 70) / 24; k++) if (iceAt(i0, k, true) && segKind(i0 * B, k * 24 + 12) !== 'tunnel') drawIce(icePatch(i0, k, true));
    for (let k = Math.floor((CX - 70) / 24); k < (CX + 70) / 24; k++) if (iceAt(j0, k, false)) drawIce(icePatch(j0, k, false));
    for (let y = Math.floor((CY - 45) / 4) * 4; y < CY + 45; y += 4) for (const e of [-1, 1]) { const x = i0 * B + e * (rwV(i0) + .35); if (!nearRB(x, y, RBO + 2) && !offOk(x, y) && !tunHill(x + e, y) && !isMall(Math.floor(x / B), Math.floor(y / B)) && Math.abs(y - Math.round(y / B) * B) > rwH(Math.round(y / B)) + 1) cone(x + e * .25, y + hs(y, e) * 1.5, .55 + hs(e, y) * .35, 0, .28 + hs(e, y) * .25, [296, 302, 308], 5, y); }
  } else for (let y = Math.floor((CY - 40) / 1.3) * 1.3; y < CY + 40; y += 1.3) { if (segKind(i0 * B, y) === 'tunnel') continue; const q = Math.round(y / 1.3), x = i0 * B + (hs(q, i0, 96) > .5 ? 1 : -1) * (4.8 + hs(q, i0, 97) * 4.5); if (!nearRB(x, y, RBO)) rect(x, y, x + .22, y + .22, ['#d9831f', '#b5451b', '#e0b42b'][(hs(q, i0, 98) * 3) | 0], .05); }
}
/* ---------- приладова панель ---------- */
function gauge(c, cx, cy, r, max, val, step, lab, red, unit) {
  let gr = c.createRadialGradient(cx - r * .3, cy - r * .4, r * .1, cx, cy, r * 1.08); gr.addColorStop(0, '#b8c0c9'); gr.addColorStop(.5, '#444a52'); gr.addColorStop(1, '#0c0e11');
  c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, r + 6, 0, 7); c.fill();
  gr = c.createRadialGradient(cx, cy - r * .25, r * .1, cx, cy, r); gr.addColorStop(0, '#22334a'); gr.addColorStop(1, '#04070b');
  c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
  const a0 = .75 * PI, a1 = 2.25 * PI, at = v => a0 + (a1 - a0) * v / max;
  if (red) { c.strokeStyle = 'rgba(235,50,50,.85)'; c.lineWidth = r * .07; c.beginPath(); c.arc(cx, cy, r * .9, at(red), a1); c.stroke(); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineCap = 'butt';
  for (let v = 0; v <= max; v += step) {
    const a = at(v), rd = red && v >= red; c.strokeStyle = rd ? '#ff6a5a' : '#e8eef5'; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(cx + Math.cos(a) * r * .8, cy + Math.sin(a) * r * .8); c.lineTo(cx + Math.cos(a) * r * .94, cy + Math.sin(a) * r * .94); c.stroke();
    if (v + step / 2 < max) { const b2 = at(v + step / 2); c.strokeStyle = 'rgba(200,210,225,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(cx + Math.cos(b2) * r * .87, cy + Math.sin(b2) * r * .87); c.lineTo(cx + Math.cos(b2) * r * .94, cy + Math.sin(b2) * r * .94); c.stroke(); }
    c.fillStyle = rd ? '#ff8a7a' : '#dfe7f0'; c.font = '11px sans-serif'; c.fillText(lab ? v / 1000 : v, cx + Math.cos(a) * r * .66, cy + Math.sin(a) * r * .66);
  }
  c.fillStyle = '#8fa3b8'; c.font = '10px sans-serif'; c.fillText(unit, cx, cy + r * .56);
  if (!lab) { c.fillStyle = '#fff'; c.font = 'bold 20px sans-serif'; c.fillText(Math.round(val), cx, cy + r * .33); }
  const a = at(Math.min(val, max)), ca = Math.cos(a), sa = Math.sin(a);
  c.save(); c.shadowColor = 'rgba(255,70,50,.95)'; c.shadowBlur = 9; c.strokeStyle = '#ff4638'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - ca * r * .14, cy - sa * r * .14); c.lineTo(cx + ca * r * .86, cy + sa * r * .86); c.stroke(); c.restore();
  gr = c.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 8); gr.addColorStop(0, '#eee'); gr.addColorStop(1, '#555'); c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, 7, 0, 7); c.fill();
}
const gc = $('gauges').getContext('2d');
let stnTxt = '';
function nearStn() {
  const ci = Math.round(S.x / B), cj = Math.round(S.y / B); let best = null;
  for (let i = ci - 5; i <= ci + 5; i++) for (let j = cj - 5; j <= cj + 5; j++) if (hs(i, j, 7) > .82) { const x = i * B - RW - 5.5, y = j * B + GS_RY, d = Math.hypot(x - S.x, y - S.y); if (!best || d < best.d) best = { d, a: Math.atan2(x - S.x, y - S.y) }; }
  if (!best) return ''; const rel = (angd(best.a, S.h) + TAU) % TAU; return '⛽ АЗС: ' + Math.round(best.d) + ' м ' + ['⬆', '↗', '➡', '↘', '⬇', '↙', '⬅', '↖'][Math.round(rel / (PI / 4)) % 8];
}
function drawDash() {
  gc.clearRect(0, 0, 420, 250); gauge(gc, 105, 100, 80, 240, Math.abs(S.speed), 20, false, 0, 'км/год'); gauge(gc, 315, 100, 70, 8000, S.rpm, 1000, true, 6500, '×1000 об/хв');
  gc.font = '18px sans-serif'; gc.textAlign = 'center'; gc.textBaseline = 'middle'; const bl = S.blink < .45;
  gc.fillStyle = (S.sL || S.haz) && bl ? '#3f3' : '#232'; gc.fillText('◀', 150, 18); gc.fillStyle = (S.sR || S.haz) && bl ? '#3f3' : '#232'; gc.fillText('▶', 270, 18);
  gc.fillStyle = S.lights ? '#3cf' : '#223'; gc.fillText('💡', 190, 18); gc.fillStyle = S.belt ? '#232' : '#f33'; gc.fillText('🔒', 230, 18);
  gc.fillStyle = S.hb ? '#f33' : '#322'; gc.fillText('(P)', 210, 165); gc.fillStyle = S.on ? '#232' : '#fa0'; gc.fillText('ENG', 150, 165);
  TX.draw(gc);                                              /* передача, селектор, педалі, стан КПП */
  gc.fillStyle = '#333'; gc.fillRect(160, 176, 100, 10); gc.fillStyle = S.fuel < 8 ? '#f33' : '#3c3'; gc.fillRect(160, 176, 100 * S.fuel / S.car.fuel, 10); gc.fillStyle = '#fff'; gc.font = '10px sans-serif'; gc.fillText('⛽ ' + S.fuel.toFixed(0) + ' л', 210, 181);
  gc.fillStyle = '#333'; gc.fillRect(280, 176, 100, 10); gc.fillStyle = S.dmg > 60 ? '#f33' : '#fa0'; gc.fillRect(280, 176, S.dmg, 10); gc.fillStyle = '#fff'; gc.fillText('🔧 ' + S.dmg.toFixed(0) + '%', 330, 181);
  $('wheel').style.transform = 'rotate(' + S.steer * 140 + 'deg)';
}

/* =====================================================================
   ВЕРСІЯ 5: меню ситуацій, екзамен з паркування, СТО і поломки,
   пробки, самокати, документи, лід і листя, життя міста, звуки
   ===================================================================== */
const walkers = [], flakes = [];
let EX = null;
S.br = { hl: false, hr: false, glass: false, bumper: false, pull: false };
const BRN = { hl: 'ліва фара', hr: 'права фара', glass: 'лобове скло', bumper: 'бампер', pull: 'розвал (тягне вбік)' };
const rnd_ = a => a[Math.random() * a.length | 0];

/* ---------- місця, куди можна заїхати з дороги ---------- */
const cell = (x, y) => { const i = Math.round(x / B), j = Math.floor(y / B); return { i, j, rx: x - i * B, ry: y - j * B }; };
const hasSTO = (i, j) => hs(i, j, 80) > .85 && !(hs(i, j, 9) > .93) && !(hs(i, j, 22) > .93);
function inSTO(x, y) { if (HWON) return HW.padAt(x, y) === 'sto'; const c = cell(x, y); return hasSTO(c.i, c.j) && c.rx < -RW - .3 && c.rx > -RW - 8.5 && c.ry >= 66 && c.ry <= 80; }
function inPar(x, y) { const c = cell(x, y); return hs(c.i, c.j, 60) > .8 && c.rx > RW - .2 && c.rx < RW + 3.8 && c.ry > 64 && c.ry < 92; }
function offOk(x, y) {
  if (HWON) return HW.apron(x, y);
  if (yardAt(x, y)) return true;
  const c = cell(x, y), edge = c.ry >= 18 && c.ry <= 61;
  if (isMall(Math.floor(x / B), Math.floor(y / B))) return true;
  if (hs(c.i, c.j, 22) > .93) return false;
  if (inPar(x, y) || inSTO(x, y)) return true;
  if (hs(c.i, c.j, 1) > .6 && edge && c.rx > RW - .2 && c.rx < RW + 7) return true;
  return hs(c.i, c.j, 7) > .82 && edge && c.rx < -RW + .2 && c.rx > -RW - 12.3;
}

/* ---------- точні зіткнення з нерухомими перешкодами (прямокутники) ---------- */
function corners(a) { const s = Math.sin(a.h), c = Math.cos(a.h), w = a.w / 2, l = a.l / 2; return [[-w, l], [w, l], [w, -l], [-w, -l]].map(([r, f]) => [a.x + c * r + s * f, a.y - s * r + c * f]); }
function obb(a, b) {
  if (Math.hypot(a.x - b.x, a.y - b.y) > (a.l + b.l) / 2 + 1) return false;
  const A = corners(a), Bc = corners(b);
  for (const h of [a.h, a.h + PI / 2, b.h, b.h + PI / 2]) {
    const ux = Math.sin(h), uy = Math.cos(h), p = A.map(q => q[0] * ux + q[1] * uy), r = Bc.map(q => q[0] * ux + q[1] * uy);
    if (Math.max(...p) < Math.min(...r) || Math.max(...r) < Math.min(...p)) return false;
  }
  return true;
}
function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); }
function gapTo(a, b) { const A = corners(a), Bc = corners(b); let m = 99; for (let k = 0; k < 4; k++) for (let n = 0; n < 4; n++) m = Math.min(m, segDist(A[k], Bc[n], Bc[(n + 1) % 4]), segDist(Bc[k], A[n], A[(n + 1) % 4])); return m; }

/* ---------- лід ---------- */
const iceAt = (i, k, ax) => hs(i, k, ax ? 90 : 91) > .8;
/* ожеледиця: неправильна пляма в межах однієї 24-метрової ділянки, в довільному місці смуги (а не поперек усієї дороги) */
const ICE_N = 14;
function icePatch(i, k, ax) {
  const s = ax ? 90 : 91, w = ax ? rwV(i) : rwH(i), a = 2.6 + hs(i, k, s + 3) * 3.6, b = Math.min(w - 1.2, 1.1 + hs(i, k, s + 4) * 2.6);
  const rad = []; for (let n = 0; n < ICE_N; n++) rad.push(.72 + hs(i * 7 + n, k, s + 6) * .5);
  return { u: k * 24 + a + .8 + hs(i, k, s + 1) * (22.4 - 2 * a), v: (hs(i, k, s + 2) * 2 - 1) * Math.max(0, w - b - .8), a, b, rad, ax, i };
}
function icePoly(p, sc, shiftU, shiftV) {                /* контур плями у світових координатах */
  const pts = [];
  for (let n = 0; n < ICE_N; n++) {
    const th = n * TAU / ICE_N, r = p.rad[n] * sc, u = p.u + (shiftU || 0) + Math.cos(th) * p.a * r, v = p.v + (shiftV || 0) + Math.sin(th) * p.b * r;
    pts.push(p.ax ? [p.i * B + v, u] : [u, p.i * B + v]);
  }
  return pts;
}
function inIce(p, x, y) {
  const u = p.ax ? y : x, v = (p.ax ? x : y) - p.i * B, du = (u - p.u) / p.a, dv = (v - p.v) / p.b, th = (Math.atan2(dv, du) + TAU) % TAU, f = th / TAU * ICE_N, n0 = Math.floor(f) % ICE_N, n1 = (n0 + 1) % ICE_N;
  const r = p.rad[n0] + (p.rad[n1] - p.rad[n0]) * (f - Math.floor(f));
  return Math.hypot(du, dv) < r;
}
function onIce(x, y) {
  if (HWON) return false;
  if (S.season !== 2) return false;
  const i = Math.round(x / B), j = Math.round(y / B);
  if (Math.abs(x - i * B) < rwV(i)) { const k = Math.floor(y / 24); return iceAt(i, k, true) && inIce(icePatch(i, k, true), x, y); }
  if (Math.abs(y - j * B) < rwH(j)) { const k = Math.floor(x / 24); return iceAt(j, k, false) && inIce(icePatch(j, k, false), x, y); }
  return false;
}

/* ---------- звуки ---------- */
function tone(f, d, ty, v, delay, f2) {
  if (!AC || S.mute) return;
  try { const o = AC.createOscillator(), a = AC.createGain(), t = AC.currentTime + (delay || 0); o.type = ty || 'square'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(a); a.connect(AC.destination); o.start(t); o.stop(t + d); } catch (e) { }
}
function noise(d, freq, v, type) {
  if (!AC || S.mute) return;
  try { const n = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, n, AC.sampleRate), q = b.getChannelData(0); for (let k = 0; k < n; k++) q[k] = (Math.random() * 2 - 1) * (1 - k / n); const s = AC.createBufferSource(), f = AC.createBiquadFilter(), a = AC.createGain(); s.buffer = b; f.type = type || 'bandpass'; f.frequency.value = freq; a.gain.value = v; s.connect(f); f.connect(a); a.connect(AC.destination); s.start(); } catch (e) { }
}
const volAt = (x, y, m) => Math.max(0, 1 - Math.hypot(x - S.x, y - S.y) / (m || 90));
function honk(x, y) { const v = .09 * volAt(x, y); if (v < .005) return; const f = 330 + Math.random() * 140; for (const t of [0, .28]) { tone(f, .2, 'sawtooth', v, t); tone(f * 1.26, .2, 'square', v * .5, t); } }
function tramBell(x, y) { const v = .12 * volAt(x, y); for (const t of [0, .22]) { tone(1320, .3, 'sine', v, t); tone(1980, .2, 'sine', v * .4, t); } }
function glassSnd() { for (let k = 0; k < 7; k++) tone(2200 + Math.random() * 3000, .12, 'triangle', .05, k * .03); noise(.35, 5000, .25, 'highpass'); }
function barkSnd(x, y) { const v = .14 * volAt(x, y, 40); if (v < .01) return; for (const t of [0, .25]) tone(480, .12, 'sawtooth', v, t, 220); }

/* ---------- районні підказки та вереск гальм ---------- */
function feel(dt, sp) {
  const accel = (sp - (S.sp0 || 0)) / Math.max(dt, .001); S.sp0 = sp;
  if (accel < -28 && sp > 12 && S.shake < .1 && can('screech', 2.5)) noise(.45, 1700, .12);
  const d = dist_(Math.floor(S.x / B), Math.round(S.y / B));
  if (d !== S.dist) { S.dist = d; if (can('dist', 12)) toast('📍 ' + DN[d]); }
}
const DN = { center: 'Центр', private: 'Приватний сектор', normal: 'Спальний район', industry: 'Промзона', water: 'Набережна' };

/* ---------- поломки і СТО ---------- */
function breakPart(n) {
  if (n < 8) return;
  const free = Object.keys(S.br).filter(k => !S.br[k]); if (!free.length || Math.random() > Math.min(.9, n / 22)) return;
  const k = rnd_(free); S.br[k] = true; if (k === 'hl' || k === 'hr' || k === 'glass') glassSnd();
  setTimeout(() => toast('🔧 Поломка: ' + BRN[k] + '. Потрібне СТО', 'bad'), 900);
}
const broken = () => Object.keys(S.br).filter(k => S.br[k]);
function service(dt, sp) {
  if (!inSTO(S.x, S.y) || sp > 1) return;
  if (S.dmg <= 0 && S.txd <= 0 && !broken().length) { repairBody(0); if (can('stook', 12)) toast('СТО: авто справне', 'ok'); return; }
  if (S.on) { if (can('stoeng', 4)) toast('СТО: заглуши двигун (I), щоб почати ремонт'); return; }
  TX.repair(dt); const before = S.dmg; S.rep = (S.rep || 0) + dt; S.dmg = Math.max(0, S.dmg - 14 * dt); repairBody(before > 0 ? S.dmg / before : 0);
  if (can('ratchet', .5)) noise(.09, 900 + Math.random() * 900, .18);
  if (S.rep > 2) { S.rep = 0; const b = broken()[0]; if (b) { S.br[b] = false; toast('🔧 Відремонтовано: ' + BRN[b], 'ok'); } else if (S.dmg > 0) toast('Ремонт кузова...', 'ok'); else if (S.txd > 0) toast('Ремонт коробки передач...', 'ok'); }
  if (S.dmg <= 0 && S.txd <= 0 && !broken().length) { toast('✅ СТО: авто як нове!', 'ok'); }
}
function nearSTO() {
  const ci = Math.round(S.x / B), cj = Math.round(S.y / B); let best = null;
  for (let i = ci - 6; i <= ci + 6; i++) for (let j = cj - 6; j <= cj + 6; j++) if (hasSTO(i, j)) { const x = i * B - RW - 4, y = j * B + 73, d = Math.hypot(x - S.x, y - S.y); if (!best || d < best.d) best = { d, a: Math.atan2(x - S.x, y - S.y) }; }
  if (!best) return ''; const rel = (angd(best.a, S.h) + TAU) % TAU; return ' · 🔧 СТО: ' + Math.round(best.d) + ' м ' + ['⬆', '↗', '➡', '↘', '⬇', '↙', '⬅', '↖'][Math.round(rel / (PI / 4)) % 8];
}

/* ---------- телепорт до ситуацій ---------- */
function findCell(pred) {
  const ci = Math.round(S.x / B), cj = Math.round(S.y / B);
  for (let r = 1; r < 90; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r && pred(ci + a, cj + b)) return [ci + a, cj + b];
  return null;
}
const noTun = (i, j) => !(hs(i, j, 22) > .93);
const clean = (i, j) => !AVV(i) && !railB(i - 1, j) && !(hs(i, j, 9) > .93) && !tunB(i - 1, j) && !tunB(i, j);
const quiet = (i, j) => clean(i, j) && !(hs(i, j, 50) > .9) && rule(i, j, 'v') !== 'round';
function tp(x, y, h) {
  S.tpN = (S.tpN || 0) + 1; SUR = []; S.nextSur = S.time + 35;
  Object.assign(S, { x, y, px: x, py: y, h, speed: 0, steer: 0, inZ: false, ent: null, minSp: 99, pol: null, started: false, ambSp: 0, tLane: 0, tSp: 0, sL: false, sR: false, haz: false, k0: segKind(x, y), dist: dist_(Math.floor(x / B), Math.floor(y / B)) });
  S.nextTow = 0; S.nextAiCrash = S.time + 90; S.nextAcc = S.time + 150; S.nextBrk = S.time + 190; S.nextPol = S.time + 110; S.nextAmb = S.time + 70; S.nextJ = S.time + 60;
  cars.length = 0; S.jam = null; S.nextJam = S.time + 22; S.chk = 0; trams.length = 0; TP = []; peds.length = 0; birds.length = 0; walkers.length = 0; parts.length = 0; DEBRIS.length = 0;
  S.rb = null;
  TX.reset();                                               /* МКПП: N + ручник, АКПП: D */
}
function mkCar(ty, x, y, h, o) {
  const T = TY[ty], ax = Math.abs(Math.cos(h)) > .7 ? 'v' : 'h', dir = ax === 'v' ? Math.sign(Math.cos(h)) : Math.sign(Math.sin(h)), p = ax === 'v' ? y : x, idx = Math.round((ax === 'v' ? x : y) / B), nx = dir > 0 ? Math.ceil(p / B) : Math.floor(p / B);
  const c = Object.assign({ ty, cyc: !!T.cyc, sbus: !!T.sbus, w: T.w, l: T.l, col: rnd_(COLS), cv: T.v, x, y, h, v: 0, axis: ax, dir, L: ax === 'v' ? x : y, ni: ax === 'v' ? idx : nx, nj: ax === 'v' ? nx : idx, mode: 'lane', plan: 's', go: false, wt: 0, ln: isAv(ax, idx) ? (Math.abs((ax === 'v' ? x : y) - idx * B) > LDIV ? 1 : 0) : 1 }, o); if (c.cr && towable(c)) wreck(c, 'crash'); cars.push(c); return c;
}
function spawnJam(x, y) {
  sceneDamage(mkCar(0, x, y + 30, .5, { cr: true, crt: 28 }), 'F', 82, .6); sceneDamage(mkCar(2, x + .6, y + 36, -.6, { cr: true, crt: 28 }), 'L', 78, -.4);
  for (let k = 0; k < 5; k++) mkCar([0, 1, 2, 3, 6][k], x, y + 22 - k * 7.5, 0, { cv: 4, jam: 1 });
  toast('🚗🚗🚗 Пробка через ДТП! Увімкни Q і обережно об’їдь ліворуч', 'bad');
}
const SKYSIT = { dawn: [10, 2, 0, '🌅 Світанок'], noon: [95, 0, 0, '☀️ Ясний день'], sunset: [220, 2, 0, '🌇 Захід сонця. Довгі тіні й тепле світло'], stars: [292, 5, 0, '🌙 Зоряна ніч. Увімкни фари (L)'], rainy: [75, 1, .8, '🌧 Дощ: увімкни двірники (V). У калюжах будуть бризки'] };
const SITS = [
  ['dawn', '🌅 Світанок'], ['noon', '☀️ Ясний день'], ['sunset', '🌇 Захід сонця'], ['stars', '🌙 Зоряна ніч і місяць'], ['rainy', '🌧 Дощ, хмари й калюжі'], ['dirt', '🟤 Ґрунтовка: пил з-під коліс'],
  ['par', '🅿️ Екзамен: паралельна парковка'], ['bay', '🅿️ Екзамен: заднім ходом між авто'], ['round', '↻ Велике кільце (2 смуги)'], ['tram', '🚋 Трамвай і зупинка'],
  ['works', '🚧 Дорожні роботи'], ['sbus', '🚌 Шкільний автобус'], ['bikes', '🚲 Велосипедист і самокат'], ['jam', '🚗 Пробка і аварія'],
  ['police', '👮 Поліція: документи'], ['avenue', '🛣 Проспект на 4 смуги'], ['rush', '🚦 Година пік і затор'], ['tunnel', '🚇 Тунель'], ['bridge', '🌉 Великий міст-арка'], ['bridgeN', '🌃 Міст-арка вночі'], ['tow', '🚛 Евакуатор після ДТП'], ['broke', '🔧 Зламане авто з аварійкою'], ['sto', '🔧 СТО (ремонт)'], ['gas', '⛽ АЗС'],
  ['mall0', '🛍 ТРЦ «Лазур»: тісні місця'], ['mall1', '🏛 Пасаж «Сонячний»: коса'], ['mall2', '🌃 ТРЦ «Квант»: колони'], ['mall3', '🌳 Екомол «Каштан»: паралельна'], ['normal', '🏢 Житлові квартали (6 і 9 поверхів)'], ['door', '🚪 Несподіванка: дверцята'], ['brake', '🛑 Різке гальмування попереду'],
  ['hw2', '🛣 Траса: 2 смуги, обгін по зустрічній'], ['hw4', '🛣 Траса: 4 смуги'], ['hw4n', '🛣 Траса: 4 смуги без огорожі'], ['hwv', '🏘 Село на трасі'], ['hwn', '🦌 Траса вночі: лосі'], ['hwt', '🚛 Фура й колона'], ['hwr', '🚗 Година пік на трасі'], ['nbp', '🤪 Неумілий: криво паркується'], ['nbr', '🤪 Неумілий: їде задом'],
  ['center', '🏙 Центр'], ['private', '🏡 Приватний сектор'], ['industry', '🏭 Промзона'], ['water', '🌊 Набережна']
];
function goSit(id) {
  EX = null; $('exam').hidden = true;
  if (id.startsWith('hw')) { HW.go(id); return; }
  if (HWON) { HW.leave(); tp(0, 0, 0); }
  else if (Math.abs(S.y) > 600) tp(S.x, 0, 0);               /* ситуації шукаємо всередині міста */
  const at = (pred, fn) => { const c = findCell(pred); if (!c) { toast('Поруч не знайдено такого місця', 'bad'); return false; } fn(c[0] * B, c[1] * B, c[0], c[1]); return true; };
  const north = (cx, y) => tp(cx + LN, y, 0);
  if (id === 'avenue' || id === 'rush') { at((i, j) => AVV(i) && !AVH(j) && rule(i, j + 1, 'v') === 'light' && !isWater(i - 1, j) && !isWater(i, j) && ![-1, 0].some(a => [-1, 0, 1].some(b => hs(i + a, j + b, 8) > .88)), (cx, cy, i, j) => { tp(cx + LOUT, cy + 26, 0); if (id === 'rush') { setTime(205, 0); S.nextJam = S.time + 2; startJam({ ax: 'v', idx: i, dir: 1 }, false, true); } else { setTime(120, 0); toast('🛣 Проспект: 4 смуги. Ліва смуга — для обгону й лівого повороту, права — для руху й правого повороту'); } }); }
  else if (id === 'par') startExam('par');
  else if (id === 'bay') startExam('bay');
  else if (id === 'round') at((i, j) => rule(i, j, 'v') === 'round' && ![-1, 0].some(a => [-2, -1, 0].some(b => hs(i + a, j + b, 8) > .88)) && clean(i, j) && clean(i, j - 1) && !(hs(i, j, 50) > .9) && !(hs(i, j - 1, 50) > .9), (cx, cy) => { north(cx, cy - 66); toast('↻ Попереду велике коло: дай дорогу тим, хто вже на ньому'); });
  else if (id === 'tram') at((i, j) => hs(j, 0, 30) > .72 && quiet(i, j - 1) && clean(i, j), (cx, cy) => { north(cx, cy - 34); trams.push({ x: cx - 75, y: cy, dir: 1, v: 6, st: 0 }); toast('🚋 Трамвай зліва! Пропусти його перед коліями'); setTimeout(() => showQuiz('tram', true), 7000); });
  else if (id === 'works') at((i, j) => hs(i, j, 50) > .9 && clean(i, j) && rule(i, j, 'v') !== 'round', (cx, cy) => north(cx, cy + 20));
  else if (id === 'sbus') at(quiet, (cx, cy) => { north(cx, cy + 14); mkCar(9, cx + LN, cy + 40, 0, { bt: .3, cv: 7 }); toast('🚌 Шкільний автобус: біля нього не швидше 20 км/год'); });
  else if (id === 'bikes') at(quiet, (cx, cy) => { north(cx, cy + 14); mkCar(10, cx + LN + 2.2, cy + 34, 0, { cv: 4 }); mkCar(11, cx + LN + 2.2, cy + 52, 0, { cv: 5 }); toast('🚲🛴 Тримай боковий інтервал'); });
  else if (id === 'jam') at((i, j) => quiet(i, j) && quiet(i, j + 1), (cx, cy) => { north(cx, cy + 20); spawnJam(cx + LN, cy + 45); });
  else if (id === 'tow') at((i, j) => quiet(i, j) && quiet(i, j + 1), (cx, cy) => { north(cx, cy + 20); spawnJam(cx + LN, cy + 45); for (const q of cars) if (q.kind) q.towAt = S.time + 3; toast('🚛 ДТП і пробка: за кілька секунд приїде евакуатор', 'bad'); });
  else if (id === 'broke') at(quiet, (cx, cy) => { north(cx, cy + 20); const q = mkCar(rnd_([0, 1, 12, 15, 17, 19]), cx + LN + .7, cy + 62, 0, { cr: true }); wreck(q, 'broke'); q.towAt = S.time + 25; toast('🔧 Зламане авто: аварійка, відкритий капот, водій поруч. Об’їдь із лівим поворотником (Q)'); });
  else if (id === 'police') at(quiet, (cx, cy) => { north(cx, cy + 15); const x = cx + RW + .8, y = cy + 62; S.pol = { x, y, done: false, car: { ty: 7, w: 1.85, l: 4.6, col: [235, 235, 240], x: x + 1.8, y: y + 7, h: 0, brake: false, dmg: 0 } }; toast('👮 Інспектор показує жезлом: зупинись біля нього!', 'bad'); });
  else if (id === 'nbp') at(quiet, (cx, cy) => { north(cx, cy - 30); setTime(95, 0); S.wet = 0; mkCar(0, cx + LN, cy + 50, 0, { nb: 'park', nbs: 'idle', nbAt: 0, cv: 9 }); toast('🤪 Попереду авто з неуважним водієм: може криво припаркуватись і раптом виїхати'); });
  else if (id === 'nbr') at(quiet, (cx, cy) => { north(cx, cy + 14); setTime(95, 0); S.wet = 0; mkCar(0, cx + LN, cy + 21, 0, { nb: 'rev', nbs: 'idle', cv: 0 }); toast('🤪 Авто попереду може раптом поїхати назад: тримай дистанцію, сигналь (C)'); });
  else if (id === 'tunnel') at((i, j) => hs(i, j, 22) > .93 && !railB(i, j - 1) && !railB(i, j) && !tunB(i - 1, j - 1) && !(hs(i, j - 1, 50) > .9), (cx, cy) => north(cx, cy - 24));
  else if (id === 'bridge' || id === 'bridgeN') at((i, j) => AVV(i) && j === RJ, (cx, cy) => { tp(cx + LOUT, cy - 46, 0); if (id === 'bridge') { setTime(110, 0); toast('🌉 Великий арковий міст: 4 смуги, до 50 км/год. Перестроюватись і випереджати можна, на зустрічну — ні'); } else { setTime(262, 0); toast('🌃 Арка підсвічена. Увімкни фари (L)'); } });
  else if (SKYSIT[id]) at((i, j) => dist_(i, j) === 'private' && !AVH(j) && quiet(i, j) && clean(i, j) && !(hs(j, 0, 30) > .72) && !dirtSeg(false, i, j) && !dirtSeg(false, i - 1, j) && !dirtSeg(true, i, j), (cx, cy) => { const q = SKYSIT[id]; if (id === 'dawn') tp(cx + 20, cy - LN, PI / 2); else if (id === 'sunset') tp(cx + 100, cy + LN, -PI / 2); else north(cx, cy + 22); setTime(q[0], q[1]); S.wet = q[2]; toast(q[3]); });
  else if (id === 'dirt') at((i, j) => dirtSeg(true, i, j), (cx, cy) => { north(cx, cy + SL + 3); setTime(70, 0); S.wet = 0; toast('🟤 Ґрунтовка: розженись і подивись у дзеркала або натисни F'); });
  else if (id.startsWith('mall')) at((i, j) => isMall(i, j) && mallType(i, j) === +id[4], (cx, cy, i, j) => goMall(i, j));
  else if (id === 'door' || id === 'brake') at((i, j) => quiet(i, j) && quiet(i, j + 1) && !isMall(i, j) && !isWater(i, j), (cx, cy) => { north(cx, cy + 22); surprise(id, true); toast(id === 'door' ? '🚪 Попереду припаркована машина: тримай боковий інтервал' : '🛑 Їдь за помаранчевою машиною й тримай дистанцію'); });
  else if (id === 'sto') at((i, j) => hasSTO(i, j) && quiet(i, j), (cx, cy) => { tp(cx - LN, cy + 100, PI); toast('СТО праворуч: заїдь на синій майданчик і заглуши двигун'); });
  else if (id === 'gas') at((i, j) => hs(i, j, 7) > .82 && quiet(i, j), (cx, cy) => { tp(cx - LN, cy + 85, PI); toast('АЗС праворуч: заїдь під навіс і заглуши двигун'); });
  else if (id === 'center') { const high = (i, j) => dist_(i, j) === 'center' && !isMall(i, j) && !isWater(i, j) && !tunB(i, j) && !railB(i, j) && !(hs(i, j, 8) > .95) && hs(i, j, 137) <= .84; at((i, j) => high(i, j) && high(i - 1, j) && high(i, j + 1) && high(i - 1, j + 1) && quiet(i, j), (cx, cy) => { north(cx, cy + 20); toast('📍 ' + DN[id]); }); }
  else if (id === 'normal') { const home = (i, j) => dist_(i, j) === 'normal' && !isMall(i, j) && !isWater(i, j) && !tunB(i, j) && !railB(i, j) && !(hs(i, j, 8) > .95) && hs(i, j, 137) <= .84; at((i, j) => home(i, j) && home(i - 1, j) && home(i, j + 1) && home(i - 1, j + 1) && quiet(i, j), (cx, cy) => { north(cx, cy + 20); toast('📍 ' + DN[id]); }); }
  else at((i, j) => dist_(i, j) === id && dist_(i - 1, j) === id && clean(i, j) && (id !== 'water' || (isWater(i, j) && !isWater(i - 1, j))), (cx, cy) => { north(cx, cy + 20); toast('📍 ' + DN[id]); });
}
function openSit() { if (!S.run || !$('quiz').hidden) return; const o = $('sit'); o.hidden = !o.hidden; S.paused = !o.hidden; }
function closeSit() { $('sit').hidden = true; S.paused = false; }
function tow() {
  if (HWON) { HW.leave(); tp(0, 0, 0); }
  const c = findCell((i, j) => hasSTO(i, j) && quiet(i, j)); if (!c) return;
  closeSit(); EX = null; $('exam').hidden = true; tp(c[0] * B - RW - 4, c[1] * B + 73, PI); S.on = false;
  if (!S.free) { S.score -= 10; $('score').textContent = 'Бали: ' + S.score; } toast('Евакуатор доставив авто на СТО (−10)');
}

/* ---------- екзамен з паркування ---------- */
function startExam(type, same) {
  const c = same ? same : type === 'par' ? findCell((i, j) => hs(i, j, 60) > .8 && quiet(i, j) && !(hs(i, j, 80) > .85)) : findCell((i, j) => hs(i, j, 1) > .6 && quiet(i, j));
  if (!c) return;
  const [i, j] = c, cx = i * B, cy = j * B;
  tp(cx + (type === 'par' ? 6 : 5.6), cy + (type === 'par' ? 66 : 18), 0); S.dmg = Math.min(S.dmg, 60); S.fuel = Math.max(S.fuel, 10);
  if (S.mode === 'auto') { S.on = true; S.rpm = 900; }
  EX = { type, i, j, t: 0, moves: 0, dir: 0, rev: false, res: null, hold: 0 };
  $('exam').hidden = false; examText();
}
function examText() {
  if (!EX) return;
  const p = EX.type === 'par';
  const steps = p ? ['Увімкни правий поворотник (E).', 'Порівняйся з переднім припаркованим авто.', 'Задом: кермо праворуч, заїжджай у проміжок.', 'Коли авто під кутом близько 45°, крути ліворуч і вирівнюйся.', 'Стань у зеленій зоні та підніми ручник (Пробіл).']
    : ['Увімкни правий поворотник (E).', 'Проїдь трохи далі за вільне місце.', 'Поверни ліворуч, носом від місця.', 'Задом: кермо праворуч, заїжджай між авто.', 'Стань рівно в зеленій зоні та підніми ручник (Пробіл).'];
  $('exText').innerHTML = '<b>' + (p ? 'Паралельна парковка' : 'Задом між двома авто') + '</b><ol>' + steps.map(s => '<li>' + s + '</li>').join('') + '</ol><div id="exStat"></div>';
}
function zones(type, i, j) {
  const cx = i * B, cy = j * B;
  return type === 'par' ? [[cx + RW + .5, cy + 73.75, cx + RW + 3.8, cy + 81.55]] : [1, 3].map(k => [cx + RW + .3, cy + 25 + k * 3.25 - .2, cx + RW + 6.8, cy + 25 + (k + 1) * 3.25 + .2]);
}
function parkedOK() {
  const me = corners(PL()), hd = EX.type === 'par' ? [0] : [-PI / 2];
  if (!hd.some(h => Math.abs(angd(S.h, h)) < (EX.type === 'par' ? .17 : .2))) return false;
  return zones(EX.type, EX.i, EX.j).some(z => me.every(p => p[0] >= z[0] && p[0] <= z[2] && p[1] >= z[1] && p[1] <= z[3]));
}
function examEnd(ok, msg) {
  if (!EX || EX.res) return;
  EX.res = ok ? 'ok' : 'bad'; $('exStat').innerHTML = '<b class="' + EX.res + '">' + (ok ? '✅ СКЛАДЕНО. ' : '❌ НЕ СКЛАДЕНО. ') + msg + '</b>';
  $('exAgain').textContent = '🔁 Ще раз';
  if (ok) { const pts = EX.moves <= 3 ? 20 : 10; S.score += pts; toast('Екзамен складено! +' + pts, 'ok'); tone(660, .15, 'sine', .1); tone(880, .3, 'sine', .1, .16); }
  else { toast(msg, 'bad'); }
  $('score').textContent = 'Бали: ' + S.score;
}
function examStep(dt, sp) {
  if (!EX || EX.res) return;
  EX.t += dt;
  const d = S.speed > .6 ? 1 : S.speed < -.6 ? -1 : 0;
  if (d && d !== EX.dir) { EX.dir = d; EX.moves++; if (d < 0) EX.rev = true; }
  $('exStat').textContent = '⏱ ' + Math.max(0, 150 - EX.t | 0) + ' с · маневрів: ' + EX.moves;
  if (EX.t > 150) return examEnd(false, 'Час вийшов.');
  if (Math.hypot(S.x - EX.i * B, S.y - EX.j * B - 55) > 75) return examEnd(false, 'Ти виїхав із зони екзамену.');
  if (S.hb && sp < .5 && EX.moves) { EX.hold += dt; if (EX.hold > .7) { if (!parkedOK()) { if (can('exh', 4)) toast('Ще не в зеленій зоні або стоїш криво. Опусти ручник і поправ.', 'bad'); } else if (!EX.rev) examEnd(false, 'Треба заїжджати заднім ходом.'); else examEnd(true, 'Маневрів: ' + EX.moves + ', час: ' + (EX.t | 0) + ' с.'); } } else EX.hold = 0;
}
function sensors(sp) {
  S.near = 99; if (sp > 12) return;
  const me = PL(); for (const o of STAT.concat(cars)) if (Math.hypot(o.x - S.x, o.y - S.y) < 9) S.near = Math.min(S.near, gapTo(me, o));
  if ((S.speed < -.3 || EX && !EX.res && sp > .3) && S.near < 1.5 && can('pdc', Math.max(.12, S.near * .45))) tone(S.near < .35 ? 1850 : 1500, S.near < .35 ? .2 : .07, 'square', .05);
}
function drawTop() {
  const cv = $('top'), show = !!EX || (S.run && (S.speed < -.3 || S.time - S.revT < 2) && S.near < 4);
  cv.hidden = !show; if (!show) return;
  const c = cv.getContext('2d'), k = 9, s = Math.sin(S.h), co = Math.cos(S.h), W_ = cv.width, H_ = cv.height;
  const P = (x, y) => { const dx = x - S.x, dy = y - S.y; return [W_ / 2 + (dx * co - dy * s) * k, H_ / 2 - (dx * s + dy * co) * k]; };
  const poly = (pts, f, st) => { c.beginPath(); pts.forEach((p, n) => { const q = P(p[0], p[1]); n ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); if (f) { c.fillStyle = f; c.fill(); } if (st) { c.strokeStyle = st; c.lineWidth = 2; c.stroke(); } };
  c.fillStyle = '#2b2f36'; c.fillRect(0, 0, W_, H_);
  const i = Math.round(S.x / B), w_ = rwV(i); poly([[i * B - w_, S.y - 30], [i * B + w_, S.y - 30], [i * B + w_, S.y + 30], [i * B - w_, S.y + 30]], '#4b4b50');
  poly([[i * B - .1, S.y - 30], [i * B + .1, S.y - 30], [i * B + .1, S.y + 30], [i * B - .1, S.y + 30]], '#ddd');
  if (EX) for (const z of zones(EX.type, EX.i, EX.j)) poly([[z[0], z[1]], [z[2], z[1]], [z[2], z[3]], [z[0], z[3]]], 'rgba(46,204,113,.28)', '#2ecc71');
  for (const o of STAT.concat(cars)) if (Math.hypot(o.x - S.x, o.y - S.y) < 18) poly(corners(o), o.ob ? '#e67e22' : '#8b95a5');
  const me = PL(); poly(corners(me), '#e74c3c', '#fff');
  const fx = S.x + s * me.l * .28, fy = S.y + co * me.l * .28; poly(corners({ x: fx, y: fy, h: S.h, w: me.w * .75, l: .5 }), '#9fd3ff');
  /* траєкторія коліс за поточного кута керма */
  if (Math.abs(S.speed) < 15) { const dir = S.speed < -.1 || S.ag === 'R' && S.mode === 'auto' || S.gear === -1 ? -1 : 1; let x = S.x, y = S.y, h = S.h; const tr = [[], []]; for (let n = 0; n < 14; n++) { h += dir * .35 / S.car.wb * Math.tan(S.steer * S.car.st); x += Math.sin(h) * dir * .35; y += Math.cos(h) * dir * .35; const ex = x + Math.sin(h) * dir * me.l / 2, ey = y + Math.cos(h) * dir * me.l / 2; for (const e of [0, 1]) tr[e].push(P(ex + Math.cos(h) * (e - .5) * me.w, ey - Math.sin(h) * (e - .5) * me.w)); } c.strokeStyle = '#ffd83f'; c.lineWidth = 1.5; for (const t of tr) { c.beginPath(); t.forEach((q, n) => n ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); } }
  if (S.near < 3) { c.fillStyle = S.near < .35 ? '#f55' : S.near < .9 ? '#fa0' : '#7dff9a'; c.font = 'bold 14px sans-serif'; c.textAlign = 'center'; c.fillText(S.near.toFixed(1) + ' м', W_ / 2, H_ - 8); }
}

/* ---------- перевірка документів ---------- */
function polCheck() {
  if (!S.run || S.free) return;
  S.paused = true; $('qq').textContent = '👮 «Доброго дня! Пред’явіть, будь ласка, документи.» Обери, що треба показати:'; $('qe').textContent = '';
  const docs = [['🪪 Посвідчення водія', 1], ['📄 Свідоцтво про реєстрацію авто (техпаспорт)', 1], ['🛡 Поліс обов’язкового страхування (поліс автоцивілки)', 1], ['📘 Паспорт сусіда', 0], ['🧾 Чек з АЗС', 0]].sort(() => Math.random() - .5);
  const box = $('qo'); box.innerHTML = ''; const bt = docs.map(d => { const b = document.createElement('button'); b.textContent = d[0]; b.onclick = () => b.classList.toggle('pick'); box.appendChild(b); return b; });
  const go = document.createElement('button'); go.textContent = '➡ Передати інспектору'; go.className = 'give'; box.appendChild(go);
  go.onclick = () => {
    const ok = docs.every((d, n) => !!d[1] === bt[n].classList.contains('pick'));
    bt.forEach((b, n) => { b.disabled = true; b.classList.add(docs[n][1] ? 'right' : b.classList.contains('pick') ? 'wrong' : 'dim'); }); go.remove();
    const notes = []; let pen = 0;
    if (!S.belt) { notes.push('ремінь не пристебнутий'); pen += 10; }
    if (S.br.hl || S.br.hr) { notes.push('розбита фара'); pen += 5; }
    S.score += (ok ? 10 : -10) - pen; $('score').textContent = 'Бали: ' + S.score;
    $('qe').textContent = (ok ? '✅ Документи в порядку, +10. ' : '❌ Не той набір документів, −10. ') + (notes.length ? 'Інспектор зауважив: ' + notes.join(', ') + ' (−' + pen + '). ' : '') + 'Щасливої дороги!';
    $('qc').hidden = false;
  };
  $('qc').hidden = true; $('qc').onclick = () => { $('quiz').hidden = true; S.paused = false; if (S.score <= 0) { S.run = false; $('end').hidden = false; } };
  $('quiz').hidden = false;
}

/* ---------- перехожі на тротуарах ---------- */
function newWalker() {
  const i = Math.round(S.x / B) + (Math.random() * 3 | 0) - 1, sd = Math.random() < .5 ? 1 : -1, r = Math.random();
  const y = S.y + (walkers.length < 20 && !S.started ? (Math.random() - .5) * 150 : (Math.random() < .5 ? -1 : 1) * (50 + Math.random() * 70));
  const k = r < .15 ? 4 : r < .25 ? 2 : r < .37 ? 1 : 0, dir = Math.random() < .5 ? 1 : -1;
  const w = { x: i * B + sd * (rwV(i) + (Math.random() < .5 ? 1.9 : 4.8) + Math.random() * 1.6), y, dir, k, sp: [1.2, 1.5, .7, 0, 1][k], col: rnd_(['#c0392b', '#2980b9', '#27ae60', '#f39c12', '#8e44ad', '#ecf0f1', '#16a085', '#34495e']), ph: Math.random() * 6, dog: r > .72 && r < .86 };
  if (!isWalkable(w.x, w.y)) return; walkers.push(w);
}
const isWalkable = (x, y) => !nearRB(x, y, RBO + .5) && !onRoad(x, y) && !offOk(x, y) && !solidAt(x, y) && !tunHill(x, y) && !isMall(Math.floor(x / B), Math.floor(y / B));
function walk(dt, sp) {
  for (let n = 0; n < 4 && walkers.length < 22; n++) newWalker();
  for (let n = walkers.length - 1; n >= 0; n--) {
    const w = walkers[n]; if (Math.abs(w.y - S.y) > 140 || Math.abs(w.x - S.x) > 190) { walkers.splice(n, 1); continue; }
    const ny = w.y + w.dir * w.sp * dt; if (isWalkable(w.x, ny)) { w.y = ny; w.ph += dt * w.sp * 4; } else w.dir *= -1;
    if (w.dog && Math.hypot(w.x - S.x, w.y - S.y) < 14 && (S.horn || sp > 25) && can('bark', 7)) barkSnd(w.x, w.y);
    if (sp > 2 && Math.hypot(w.x - S.x, w.y - S.y) < 1.5) { walkers.splice(n, 1); S.speed *= .2; S.shake = 1; S.flash = 1; thud(); hurt(6, zoneOf(PL(), w.x, w.y)); fine(40, 'Наїзд на пішохода на тротуарі!'); }
  }
}

/* ---------- щокадрове оновлення v5 ---------- */
function upd5(dt, sp) {
  walk(dt, sp); feel(dt, sp); surStep(dt, sp); mallStep(dt, sp); service(dt, sp); sensors(sp); examStep(dt, sp);
  if (S.br.pull && sp > 8) S.h += .018 * dt * Math.min(1, sp / 40);
  if (onIce(S.x, S.y) && sp > 18) { S.h += Math.sin(S.time * 4) * .22 * dt * Math.min(1, sp / 50) * (1 + Math.abs(S.steer) * 2); if (can('icet', 20)) toast('🧊 Ожеледь! Без різких рухів', 'bad'); }
  for (const c of cars) {
    if (c.sbus && c.stp > 0 && sp > 20 && Math.hypot(c.x - S.x, c.y - S.y) < 11 && can('sbf', 12)) { fine(15, 'Занадто швидко біля шкільного автобуса!'); showQuiz('bus', true); }
    if (c.jam && c.v < .5 && Math.random() < dt * .08 && can('jamh', 2.5)) honk(c.x, c.y);
  }
  for (const t of trams) { const d = Math.hypot(t.x - S.x, t.y - S.y); if (d < 45 && t.v > 2 && (t.x - S.x) * -t.dir > 0 && can('bell', 6)) tramBell(t.x, t.y); }
}

/* ---------- малювання v5: поверх сцени ---------- */
function screen5(w, h, roof) {
  splashOverlay(w, h);
  if (S.season && !roof) {
    const snow = S.season === 2, n = snow ? (raining() ? 150 : 0) : 22;
    while (flakes.length < n) flakes.push({ x: Math.random(), y: Math.random(), s: .5 + Math.random(), p: Math.random() * 7 });
    flakes.length = n; const mv = Math.abs(S.speed) / 200;
    for (const f of flakes) {
      if (!S.paused) { f.y += (snow ? .0028 : .002) * f.s + mv * .004 * (f.y - .35); f.x += Math.sin(S.time * 2 + f.p) * .0012 + mv * .008 * (f.x - .5) - S.steer * mv * .006; if (f.y > 1 || f.x < 0 || f.x > 1) { f.x = Math.random(); f.y = Math.random() * .4; } }
      if (snow) circ(f.x * w, f.y * h, 1 + f.s * 1.3, 'rgba(255,255,255,.85)'); else { X.fillStyle = ['#d9831f', '#b5451b', '#e0b42b'][(f.p | 0) % 3]; X.beginPath(); X.ellipse(f.x * w, f.y * h, 6 * f.s, 3 * f.s, S.time * 2 + f.p, 0, TAU); X.fill(); }
    }
  }
  windshieldDamage(w, h);
  if (S.dmg > 55 && S.view !== 2) for (let n = 0; n < 7; n++) { const a = (S.time * .35 + n / 7) % 1; X.fillStyle = 'rgba(120,120,120,' + .28 * (1 - a) + ')'; X.beginPath(); X.arc(w * (.45 + hs(n, 2) * .1), h * (1 - a * .45), 12 + a * 45, 0, TAU); X.fill(); }
}
/* світло фар окремо для лівої і правої */
function beams(w, h, nf) {
  X.globalCompositeOperation = 'lighter';
  const a = .1 + .3 * nf + (S.high ? .15 : 0), top = S.high ? .15 : .1, gr = X.createLinearGradient(0, h, 0, HOR); gr.addColorStop(0, 'rgba(255,240,170,' + a + ')'); gr.addColorStop(1, 'rgba(255,240,170,0)'); X.fillStyle = gr;
  for (const [on, x0, x1, t0, t1] of [[!S.br.hl, .1, .5, .5 - top, .5], [!S.br.hr, .5, .9, .5, .5 + top]]) if (on) { X.beginPath(); X.moveTo(w * x0, h); X.lineTo(w * x1, h); X.lineTo(w * t1, HOR); X.lineTo(w * t0, HOR); X.fill(); }
  X.globalCompositeOperation = 'source-over';
}

/* ---------- меню ситуацій ---------- */
for (const [id, name] of SITS) { const b = document.createElement('button'); b.textContent = name; b.onclick = () => { closeSit(); goSit(id); }; $('sitList').appendChild(b); }
$('sitBtn').onclick = e => { openSit(); e.target.blur(); };
$('sitClose').onclick = closeSit;
$('sitTow').onclick = tow;
$('muteBtn').onclick = e => { toggleMute(); e.target.blur(); };
$('exAgain').onclick = e => { if (EX) startExam(EX.type, [EX.i, EX.j]); e.target.blur(); };
$('exExit').onclick = () => { EX = null; $('exam').hidden = true; };
let mirrorFr = 0;
/* тріщини на дзеркалі домальовуються лише на щойно оновлений кадр, щоб не накопичувались */
function mirrorRefresh() { const which = fr % 3 === 1 ? 'L' : fr % 3 === 2 ? 'R' : fr < 4 ? 'LR' : ''; if (which) mirrorDamage(which); }
function toggleMute() { S.mute = !S.mute; if (AC) S.mute ? AC.suspend() : AC.resume(); $('muteBtn').textContent = S.mute ? '🔇 Звук (M)' : '🔊 Звук (M)'; }
addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'KeyT') openSit(); else if (e.code === 'KeyM') toggleMute(); });

/* ---------- цикл ---------- */
let W = 0, H = 0, last = 0, fr = 0;
function resize() { W = sc.width = sc.clientWidth; H = sc.height = sc.clientHeight; }
addEventListener('resize', resize);
function loop(t) {
  const dt = Math.max(0, Math.min(.05, (t - last) / 1000 || 0)); last = t; fr++;
  if (S.run && !S.paused) update(dt);
  if (W) {
    const s = Math.sin(S.h), c = Math.cos(S.h), sh = S.shake * .25, rnd = () => (Math.random() - .5) * sh;
    const cam = S.walk ? walkCam() : S.view === 2 ? { x: S.x - s * 10 + rnd(), y: S.y - c * 10 + rnd(), z: 3.6, yaw: S.h, hor: .3, foc: Math.min(W * .8, H * 1.3) } : S.view === 1 ? { x: S.x + s * 2.2 + rnd(), y: S.y + c * 2.2 + rnd(), z: .95, yaw: S.h } : { x: S.x - c * .4 + s * .3 + rnd(), y: S.y + s * .4 + c * .3 + rnd(), z: S.car.ch + rnd() * .5, yaw: S.h };
    $('cab').classList.toggle('ext', S.view === 2 || !!S.walk); $('cab').classList.toggle('walk', !!S.walk); walkHud();
    render(g, W, H, cam, cam.foc || W * .8, false);
    drawDash(); drawTop(); const fl = $('flash'); fl.style.background = S.dazzle > S.flash ? '#fff' : '#f22'; fl.style.opacity = Math.max(S.flash * .5, S.dazzle * .8);
    if (!S.walk && (fr % 3 === 0 || fr < 4)) render($('mC').getContext('2d'), 240, 60, { x: S.x, y: S.y, z: 1.25, yaw: S.h + PI }, 150, true);
    if (!S.walk && (fr % 3 === 1 || fr < 4)) render($('mL').getContext('2d'), 90, 70, { x: S.x - c * 1, y: S.y + s * 1, z: 1.1, yaw: S.h + PI + .35 }, 70, true);
    if (!S.walk && (fr % 3 === 2 || fr < 4)) render($('mR').getContext('2d'), 90, 70, { x: S.x + c * 1, y: S.y - s * 1, z: 1.1, yaw: S.h + PI - .35 }, 70, true);
    mirrorRefresh();
    document.querySelectorAll('[data-a]').forEach(b => b.classList.toggle('on', !!(b.dataset.a === 'engine' ? S.on : b.dataset.a.startsWith('tx:') ? TX.btnOn(b.dataset.a.slice(3)) : S[b.dataset.a])));
    if (fr % 20 === 0) stnTxt = nearStn() + nearSTO() + (broken().length ? ' · ⚠ ' + broken().map(k => BRN[k]).join(', ') : '');
    $('hint').textContent = TX.hint() + (HWON ? HW.hintText() : stnTxt);
    $('wx').textContent = dayIcon() + ' ' + clockText() + ' ' + ['', '🍂 ', '❄️ '][S.season] + (raining() ? (S.season === 2 ? '🌨 сніг (слизько)' : '🌧 дощ (слизько)') : foggy() ? '🌫 туман' : S.season === 2 ? 'ожеледь' : '');
    if (AC) {
      osc.frequency.value = 30 + S.rpm / 22; gn.gain.value = S.on ? (.05 + S.thr * .05) * (TX.st.lim && Math.sin(S.time * 70) > 0 ? .25 : 1) : 0; S.o2.frequency.value = (30 + S.rpm / 22) / 2; hgn.gain.value = S.horn ? .045 : 0; S.h2.gain.value = S.horn ? .035 : 0;
      const am = cars.find(q => q.amb); sgn.gain.value = am ? Math.max(0, .05 * (1 - Math.hypot(am.x - S.x, am.y - S.y) / 220)) : 0; sosc.frequency.value = 800 + 300 * Math.sin(S.time * 6); ngn.gain.value = raining() && S.season !== 2 ? .07 : 0; if (raining() && S.season !== 2 && Math.random() < .12) tone(2500 + Math.random() * 2500, .02, 'sine', .015);
      if (S.paused) { gn.gain.value = 0; hgn.gain.value = 0; S.h2.gain.value = 0; sgn.gain.value = 0; ngn.gain.value = 0; }
    }
  }
  requestAnimationFrame(loop);
}
/* випадкове місце старту: вільне місце на якійсь парковці міста (мала парковка, велика біля магазину, паралельна) */
function randomParkingSpot() {
  const spots = [], R0 = 7;
  for (let i = -R0; i <= R0; i++) for (let j = -R0; j <= R0; j++) {
    if (j === RJ || AVV(i) || hs(i, j, 22) > .93 || isWater(i, j) || isRB(i, j) || isRB(i, j + 1)) continue;
    const cx = i * B, cy = j * B, sgn = () => -PI / 2;                    /* носом до дороги, щоб можна було одразу виїжджати */
    if (shopLot(i, j)) for (let k = 0; k < SLN; k++) if (lotFree(i, j, k)) spots.push([cx + RW + 3.4, cy + 25 + SLW * k + SLW / 2, sgn()]);
    if (hs(i, j, 1) > .6) for (const k of [1, 3]) spots.push([cx + RW + 3.5, cy + 25 + 3.25 * k + 1.625, sgn()]);
    if (hs(i, j, 60) > .8) spots.push([cx + RW + 2.2, cy + 77.65, Math.random() < .5 ? 0 : PI]);
  }
  return spots.length ? spots[Math.random() * spots.length | 0] : null;
}
function start(mode) {
  S.free = !!document.querySelector('#gamePick .sel[data-g="free"]'); document.body.classList.toggle('free', S.free); if (S.free) S.score = 100;
  S.mode = mode; S.run = true; S.fuel = S.car.fuel; $('menu').hidden = true; resize(); audioInit(); TX.init(mode); $('cab').dataset.tx = mode;
  const sp = randomParkingSpot();
  if (sp) {                                              /* початок: стоїш на парковці, двигун вимкнено, ручник піднято */
    tp(sp[0], sp[1], sp[2]); S.on = false; S.rpm = 0; S.hb = true; S.speed = 0;
    { const sl = shopSlot(S.x, S.y), bay = inBay(S.x, S.y); if (sl) done[sl.key] = 1; if (bay) done[bay + Math.floor((S.y - Math.floor(S.y / B) * B - 25) / 3.25)] = 1; done['p' + Math.round(S.x / B) + ',' + Math.floor(S.y / B)] = 1; }      /* стартове місце не дає балів за паркування */
    if (mode === 'auto') { S.ag = 'P'; S.gear = 0; }
    toast(mode === 'manual' ? '🅿️ Ти на парковці. Роззирнись, пристебни ремінь (B), стисни зчеплення (Shift) і заведи двигун (I), увімкни 1-шу, зніми ручник (Пробіл) і виїжджай' : '🅿️ Ти на парковці. Роззирнись, пристебни ремінь (B), заведи двигун (I), обери D (4), зніми ручник (Пробіл) і виїжджай');
    return;
  }
  if (mode === 'manual') { S.gear = 0; S.hb = true; toast('Пристебни ремінь (B), Shift + I — запуск, 1 — передача, зніми ручник (Пробіл)'); }
  else { S.on = true; S.rpm = 900; toast('Пристебни ремінь (B) і їдь: ↑ вперед · селектор: 1–5 або Z / X'); }
}
document.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { S.season = +b.dataset.s; document.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('sel', x === b)); });
const SW = [null, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
SW.forEach(k => { const b = document.createElement('button'); if (k === null) { b.textContent = '↺'; b.title = 'Колір за замовчуванням'; b.style.background = '#333'; b.className = 'sel'; } else { b.style.background = 'rgb(' + COLS[k] + ')'; } b.onclick = () => { CARS.forEach((q, i) => { q.col = k === null ? CARS0[i] : COLS[k]; }); document.querySelectorAll('#colPick button').forEach(x => x.classList.toggle('sel', x === b)); }; $('colPick').appendChild(b); });
document.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { S.car = CARS[+b.dataset.c]; document.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('sel', x === b)); });
document.querySelectorAll('[data-g]').forEach(b => b.onclick = () => document.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('sel', x === b)));
$('startM').onclick = () => start('manual'); $('startA').onclick = () => start('auto');
resize();
/* цикл стартує після завантаження всіх скриптів (transmission.js іде слідом за цим файлом) */
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => requestAnimationFrame(loop)); else requestAnimationFrame(loop);
