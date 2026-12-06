'use strict';
/* =====================================================================
   ТРАНСМІСІЯ (версія 19): МКПП (6 + R + N, зчеплення) і АКПП (P R N D M)

   Модуль підключається ПІСЛЯ script.js і користується його глобальними
   S, keys, toast(), can(), fine(). Власних слухачів клавіатури / кнопок
   він не створює: script.js передає йому клавіші (TX.key) та кнопки
   панелі (TX.act), а update() викликає TX.pedals() і TX.drive().

   Одиниці: швидкість S.speed — км/год, обороти S.rpm — об/хв,
   моменти — у частках від піку моменту двигуна (1.0 = максимум).
   ===================================================================== */
Object.assign(S, { thr: 0, txd: 0, txDmg: true, atAssist: true });

const TX = (() => {
  /* ---------- конструкція ---------- */
  const FD = 3.7, WR = .31, KK = 60 / 3.6 / (2 * Math.PI * WR);      /* головна пара, радіус колеса, об/хв на км/год */
  const RATIO = { R: 3.55, 1: 3.62, 2: 2.19, 3: 1.52, 4: 1.14, 5: .91, 6: .75 };   /* передавальні числа */
  const K = {}; for (const g in RATIO) K[g] = RATIO[g] * FD * KK;     /* об/хв двигуна на 1 км/год у кожній передачі */
  const kOf = g => g < 0 ? K.R : K[g];
  const IDLE = 930, LIM = 6600, LIM_OFF = 6350, STALL = 260, OVERREV = 7000, SYNC_MAX = 8500;
  const ACC = .18;       /* км/год·с⁻¹ на одиницю моменту й одиницю K */
  const CAP = 1.35;      /* максимальний момент, що передає зчеплення */
  const GE = 8000;       /* інертність двигуна: об/хв·с⁻¹ на одиницю моменту */
  const CONVK = .16;     /* гідротрансформатор */
  const SHIFT_AT = .5;   /* тривалість перемикання АКПП, с */
  const CURVE = [[0, .3], [600, .45], [1000, .62], [2000, .82], [3000, .94], [4000, 1], [5000, .98], [6000, .86], [6600, .74], [7500, .5], [9000, .2]];
  const torque = r => { for (let i = 1; i < CURVE.length; i++) if (r <= CURVE[i][0]) { const a = CURVE[i - 1], b = CURVE[i]; return a[1] + (b[1] - a[1]) * (r - a[0]) / (b[0] - a[0]); } return .2; };
  const fric = (r, thr) => (.06 + .32 * Math.min(r, 9000) / 6600) * (thr < .05 && r > 1300 ? 1.3 : 1);   /* гальмування двигуном */
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sat = x => clamp(x, -1, 1), sm = x => x * x * (3 - 2 * x);
  const engage = p => sm(clamp((1 - p - .30) / .45, 0, 1));          /* педаль → ступінь зчеплення (точка схоплювання ≈ 50 %) */
  const ORDER_AT = ['P', 'R', 'N', 'D', 'M'], ORDER_MT = [-1, 0, 1, 2, 3, 4, 5, 6];

  const fresh = () => ({ sync: 0, g: 0, shiftT: 0, shiftDur: SHIFT_AT, shiftTo: 0, lastShift: 9, lock: 0, lim: false, heat: 0, maxSlip: 0, e: 0, revT: 0, br: 0, w35: false, w60: false, broken: false, burn: false });
  let st = fresh();

  const capMul = () => S.txDmg && S.txd > 60 ? Math.max(.3, 1 - (S.txd - 60) / 55) : 1;   /* зношене зчеплення буксує */

  /* ---------- пошкодження трансмісії ---------- */
  function hurt(n, key, msg) {
    if (!S.txDmg || n <= 0 || S.txd >= 100) return;
    S.txd = Math.min(100, S.txd + n);
    if (msg && can('tx_' + key, 3)) toast(msg, 'bad');
    if (S.txd >= 100) { if (!st.broken) { st.broken = true; toast('Трансмісія зламана! Натисни T і виклич евакуатор на СТО', 'bad'); } }
    else if (S.txd >= 60 && !st.w60) { st.w60 = true; toast('Коробка в поганому стані: зчеплення буксує. Їдь на СТО', 'bad'); }
    else if (S.txd >= 35 && !st.w35) { st.w35 = true; toast('Коробка пошкоджена: передачі можуть вилітати', 'bad'); }
  }

  /* ---------- вибір передачі: МКПП ---------- */
  function selMT(g) {
    if (S.mode !== 'manual' || g === S.gear) return;
    if (st.broken) { toast('Коробка зламана: потрібне СТО (T)', 'bad'); return; }
    const sp = Math.abs(S.speed);
    if (g !== 0 && S.on && S.clutch < .6) { hurt(.6, 'grind'); fine(1, 'Скрегіт коробки! Стисни зчеплення (Shift)', 'gr', 2); return; }
    if (g === -1 && sp > 3) { toast('Задню передачу вмикай лише на зупинці', 'bad'); hurt(1.2, 'rev', 'Скрегіт задньої передачі!'); return; }
    if (g > 0 && sp * kOf(g) > SYNC_MAX) { toast('Синхронізатор не пускає: надто швидко для цієї передачі', 'bad'); return; }
    S.gear = g; st.sync = g === 0 ? 0 : .22 + (S.txDmg ? S.txd / 300 : 0);
  }
  function stepMT(dir) { const i = ORDER_MT.indexOf(S.gear), j = clamp(i + dir, 0, ORDER_MT.length - 1); selMT(ORDER_MT[j]); }

  /* ---------- вибір режиму: АКПП ---------- */
  function bestGear(sp) { for (let g = 6; g >= 2; g--) if (sp * K[g] >= 1600) return g; return 1; }
  function setSel(s) {
    if (S.mode !== 'auto' || s === S.ag) return;
    if (st.broken && s !== 'N' && s !== 'P') { toast('Коробка зламана: потрібне СТО (T)', 'bad'); return; }
    const v = S.speed, sp = Math.abs(v);
    if (s === 'P' && sp > 3) { toast('P — лише на зупинці (швидкість < 3 км/год)', 'bad'); return; }
    if (s === 'R' && v > 5) { toast('R — лише на зупинці', 'bad'); return; }
    if ((s === 'D' || s === 'M') && v < -5) { toast('D — лише після зупинки заднього ходу', 'bad'); return; }
    if (s === 'M' && S.ag !== 'D') { toast('Режим M вмикається з D', 'bad'); return; }
    if (S.on && (S.ag === 'N' || S.ag === 'P') && s !== 'N' && s !== 'P') {          /* вмикання D/R з N на ходу */
      const g = s === 'R' ? -1 : bestGear(sp), mis = Math.abs(S.rpm - (g < 0 ? -1 : 1) * v * kOf(g));
      if (mis > 2800) hurt((mis - 2800) / 1000 * 3, 'nd', 'Удар у трансмісії! Не вмикай D на ходу з високими обертами');
    }
    S.ag = s; st.revT = 0;
  }
  function lever(dir) { const i = ORDER_AT.indexOf(S.ag), j = clamp(i + dir, 0, 3); setSel(ORDER_AT[j]); if (S.ag === 'D' && dir > 0 && i === 3) setSel('M'); }
  function startShift(ng) { st.shiftTo = ng; st.shiftDur = SHIFT_AT * (1 + (S.txDmg ? Math.max(0, S.txd - 35) / 65 : 0)); st.shiftT = st.shiftDur; st.lastShift = 0; }
  function shiftM(dir) {
    if (S.ag !== 'M' || st.shiftT > 0) return;
    const ng = st.g + dir; if (ng < 1 || ng > 6) return;
    const after = Math.max(0, S.speed) * K[ng];
    if (dir < 0 && after > 6800) { toast('Блокування: надто високі обороти для цієї передачі', 'bad'); return; }
    if (dir > 0 && after < 1000 && S.speed > 1) { toast('Надто мала швидкість для цієї передачі', 'bad'); return; }
    startShift(ng);
  }

  /* ---------- керування: клавіші та кнопки ---------- */
  function key(c) {        /* true — клавішу оброблено */
    if (S.mode === 'manual') {
      if (/^Digit[0-6]$/.test(c)) { selMT(+c[5]); return true; }
      if (c === 'KeyR') { selMT(-1); return true; }
      if (c === 'KeyX') { stepMT(1); return true; }
      if (c === 'KeyZ') { stepMT(-1); return true; }
    } else {
      const m = { Digit1: 'P', Digit2: 'R', Digit3: 'N', Digit4: 'D', Digit5: 'M', KeyR: 'R' }[c];
      if (m) { setSel(m === 'M' && S.ag === 'M' ? 'D' : m); return true; }
      if (c === 'KeyX') { S.ag === 'M' ? shiftM(1) : lever(1); return true; }
      if (c === 'KeyZ') { S.ag === 'M' ? shiftM(-1) : lever(-1); return true; }
    }
    return false;
  }
  function act(n) {        /* кнопки панелі (data-a="tx:…") */
    if (S.mode === 'manual') { if (n === 'R') selMT(-1); else if (n === 'N') selMT(0); else if (n === 'up') stepMT(1); else if (n === 'down') stepMT(-1); }
    else if (n === 'up') key('KeyX'); else if (n === 'down') key('KeyZ'); else if (n === 'M') setSel(S.ag === 'M' ? 'D' : 'M'); else setSel(n);
  }
  const btnOn = n => S.mode === 'manual' ? (n === 'R' && S.gear === -1 || n === 'N' && S.gear === 0 || n === 'clutch' && S.clutch > .5) : n === S.ag;

  /* ---------- педалі ---------- */
  function pedals(dt, up, dn) {
    let thrT = up, br = dn;
    if (S.mode === 'manual') {
      const t = keys.Shift || keys.Clutch ? 1 : 0;                       /* Shift або кнопка на екрані */
      S.clutch = clamp(S.clutch + (t > S.clutch ? Math.min(t - S.clutch, 5 * dt) : -Math.min(S.clutch - t, 1.15 * dt)), 0, 1);
    } else {
      S.clutch = 0;
      if (S.atAssist && !st.broken && (S.ag === 'D' || S.ag === 'R')) {                /* помічник: як у старій версії — ↓ на зупинці вмикає R, ↑ вмикає D */
        if (S.ag === 'D' && dn && !up && S.speed < .5) { st.revT += dt; if (st.revT > .35) setSel('R'); } else st.revT = 0;
        if (S.ag === 'R' && up && S.speed > -.5) setSel('D');
        if (S.ag === 'R') { thrT = dn; br = up; }
      }
    }
    S.thr = clamp(S.thr + clamp(thrT - S.thr, -8 * dt, 3.5 * dt), 0, 1);  /* клавіша → плавний педальний газ */
    st.br = br;
    return { thr: S.thr, br };
  }

  /* ---------- логіка автомата ---------- */
  function atLogic(dt, thr, br) {
    const ag = S.ag, v = Math.max(0, S.speed); st.lastShift += dt;
    if (st.shiftT > 0) { st.shiftT = Math.max(0, st.shiftT - dt); if (st.shiftTo && st.shiftT < st.shiftDur / 2) { st.g = st.shiftTo; st.shiftTo = 0; } }
    if (ag === 'P' || ag === 'N') { st.g = 0; st.shiftT = 0; st.shiftTo = 0; st.lock = 0; return; }
    if (ag === 'R') { st.g = -1; st.shiftT = 0; st.shiftTo = 0; st.lock = 0; return; }
    if (st.g <= 0) { st.g = bestGear(v); st.lastShift = 0; st.shiftTo = 0; }
    const g = st.g, rW = v * K[g];
    if (st.shiftT <= 0 && st.lastShift > .7 && S.on) {
      if (ag === 'D') {
        const upR = 2300 + 3100 * Math.pow(thr, 1.2), dnR = 1050 + 1500 * thr + (br ? 700 : 0);
        if (g < 6 && !br && rW > upR && rW * K[g + 1] / K[g] > Math.max(dnR + 500, 1300)) startShift(g + 1);
        else if (g > 1 && (rW < dnR || (thr > .88 && rW < 3300 && rW * K[g - 1] / K[g] < 6000))) startShift(g - 1);
      } else if (g > 1 && rW < 1000) startShift(g - 1);                   /* M: захист від глухнення */
    }
    const tgt = g >= 2 && v > 32 && st.shiftT <= 0 && thr < .92 && S.on && rW > 1100 ? 1 : 0;   /* блокування гідротрансформатора */
    st.lock = clamp(st.lock + clamp(tgt - st.lock, -4 * dt, 2.5 * dt), 0, 1);
  }

  /* ---------- головний розрахунок: двигун + зчеплення/гідротрансформатор + колесо ---------- */
  function drive(dt, P, dec) {
    const man = S.mode === 'manual', thr = P.thr, br = P.br, pw = S.car.acc * (S.dmg > 70 ? .5 : 1), cap = capMul();
    let g;
    if (man) { if (st.sync > 0) st.sync = Math.max(0, st.sync - dt); g = st.sync > 0 || st.broken ? 0 : S.gear; st.e = engage(S.clutch); }
    else { atLogic(dt, thr, br); g = st.broken ? 0 : st.g; S.gear = S.ag === 'P' || S.ag === 'N' ? 0 : S.ag === 'R' ? -1 : st.shiftTo || st.g; }
    const dirG = g < 0 ? -1 : g > 0 ? 1 : 0, Kg = g ? kOf(g) : 0, park = !man && S.ag === 'P';
    const cut = !man && st.shiftT > 0 ? .5 : 1;                            /* зниження моменту під час перемикання */
    const n = Math.max(1, Math.ceil(dt / (1 / 240))), h = dt / n;
    let stalled = false;
    for (let i = 0; i < n; i++) {
      const wr = dirG * S.speed * Kg;                                      /* обороти вхідного валу коробки (зі знаком) */
      if (S.on) {
        const r = S.rpm;
        if (!st.lim && r >= LIM) st.lim = true; else if (st.lim && r < LIM_OFF) st.lim = false;   /* відсічка палива */
        const Te = st.lim ? 0 : Math.max(thr * (torque(r) + fric(r, 1)) * cut, clamp((IDLE - r) * .0035, 0, .28));   /* індикаторний момент = ефективний + втрати */
        let Tc = 0, Tw = 0;
        if (dirG) {
          const slip = r - wr;
          if (man) { Tc = Tw = st.e * CAP * cap * sat(slip / 120); }
          else {
            const lk = st.lock * CAP * cap * sat(slip / 120), sr = clamp(wr / Math.max(r, 300), 0, 1.3);
            const cv = Math.max(-.4, CONVK * (r / 1000) * (r / 1000) * (1 - sr * sr)), mult = cv > 0 ? 1 + .6 * Math.pow(1 - Math.min(sr, 1), 2) : 1;
            Tc = lk + (1 - st.lock) * cv; Tw = lk + (1 - st.lock) * cv * mult;
          }
          S.speed += dirG * Tw * Kg * ACC * pw * h;
          if (man) {                                                        /* перегрів і удар зчеплення */
            st.heat += Math.abs(Tc * slip) * h * .014;
            if (st.e > .15) st.maxSlip = Math.max(st.maxSlip, Math.abs(slip)); else st.maxSlip = 0;
            if (Math.abs(slip) < 150 && st.maxSlip > 4200 && st.e > .7) { hurt((st.maxSlip - 4200) / 1000 * 2.5 + 1, 'shock', 'Удар у трансмісії! Різко відпущене зчеплення на великих обертах'); st.maxSlip = 0; }
          }
        }
        S.rpm = Math.max(0, r + GE * (Te - fric(r, thr) - Tc) * h);
        if (man && S.rpm < STALL) { stalled = true; S.on = false; S.rpm = 0; break; }
      } else {
        S.rpm += (0 - S.rpm) * Math.min(1, h * 4);
        if (man && dirG && wr > 0 && st.e > .02) { const d = ACC * Kg * fric(wr, 0) * st.e; S.speed -= Math.sign(S.speed) * Math.min(d * h, Math.abs(S.speed)); }   /* двигун вимкнено: гальмує колеса */
      }
      S.speed -= Math.sign(S.speed) * Math.min((dec + (park ? 90 : 0)) * h, Math.abs(S.speed));
    }
    if (stalled) toast('Двигун заглох! Стисни зчеплення й запусти (I)', 'bad');
    if (g > 0 && S.speed < 0) S.speed = 0;
    st.heat = Math.max(0, st.heat - 6 * dt);                                /* охолодження */
    if (st.heat > 100) {                                                    /* зчеплення горить */
      if (!st.burn) { st.burn = true; toast('Зчеплення перегріте! Не буксуй зчепленням', 'bad'); }
      hurt((st.heat - 100) * .03 * dt, 'heat');
    } else if (st.heat < 60) st.burn = false;
    if (S.on && S.rpm > OVERREV) { hurt((S.rpm - OVERREV) / 1000 * 6 * dt, 'rev', 'Перекрут двигуна! Не вмикай низьку передачу на швидкості'); }
    if (man && S.txDmg && S.txd > 35 && g > 0 && thr > .85 && Math.random() < dt * (S.txd - 35) / 65 * .25) { S.gear = 0; toast('Передача вилетіла!', 'bad'); }
    if (S.hb && thr > .3 && S.on && (dirG && (man ? st.e > .5 : true)) && can('hbw', 4)) toast('Ручник піднято! Опусти його (Пробіл)', 'bad');
  }

  /* ---------- сервіс ---------- */
  function repair(dt) { if (S.txd > 0) { S.txd = Math.max(0, S.txd - 14 * dt); if (S.txd < 100) st.broken = false; if (S.txd < 60) st.w60 = false; if (S.txd < 35) st.w35 = false; } }
  function reset() {       /* телепорт / евакуатор / старт */
    const keep = { w35: st.w35, w60: st.w60, broken: st.broken }; st = fresh(); Object.assign(st, keep);
    S.clutch = 0; S.thr = 0;
    if (S.mode === 'manual') { S.gear = 0; S.hb = true; } else { S.ag = 'D'; S.gear = 0; S.hb = false; }
  }
  function init(mode) { st = fresh(); S.txd = 0; S.clutch = 0; S.thr = 0; S.gear = 0; if (mode === 'auto') S.ag = 'D'; }

  /* ---------- підказка та приладова панель ---------- */
  const gearTxt = () => S.mode === 'manual' ? (S.gear === -1 ? 'R' : S.gear === 0 ? 'N' : '' + S.gear) : S.ag;
  const hint = () => S.mode === 'manual'
    ? 'Механіка: Shift — зчеплення · 1–6 / 0 / R або Z–X — передачі · ↑ газ, ↓ гальмо · '
    : 'Автомат: ↑ газ, ↓ гальмо/назад · 1–5 або Z–X — P R N D M (у M: Z = −, X = +) · ';
  function pedal(c, x, y, w, h, v, col, lab) {
    c.fillStyle = '#1a1d22'; c.fillRect(x, y, w, h); c.fillStyle = col; c.fillRect(x, y + h * (1 - v), w, h * v);
    c.strokeStyle = '#667'; c.lineWidth = 1; c.strokeRect(x + .5, y + .5, w - 1, h - 1);
    c.fillStyle = '#9ab'; c.font = '9px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(lab, x + w / 2, y + h + 8);
  }
  function draw(c) {       /* нижня смуга панелі: 420×(190…250) */
    const man = S.mode === 'manual', items = man ? ORDER_MT : ORDER_AT, cur = man ? S.gear : S.ag;
    const w = man ? 33 : 52, x0 = 12;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    items.forEach((it, i) => {
      const on = it === cur, x = x0 + i * (w + 2);
      c.fillStyle = on ? (it === 'R' || it === -1 ? '#e8523a' : '#2ecc71') : '#1b2029'; c.fillRect(x, 198, w, 26);
      c.strokeStyle = on ? '#fff' : '#445'; c.lineWidth = 1; c.strokeRect(x + .5, 198.5, w - 1, 25);
      c.fillStyle = on ? '#04180d' : '#8fa3b8'; c.font = 'bold 15px sans-serif'; c.fillText(it === -1 ? 'R' : it === 0 ? 'N' : '' + it, x + w / 2, 211);
    });
    const dmgCol = S.txd > 60 ? '#f33' : S.txd > 30 ? '#fa0' : '#3c3';
    c.fillStyle = '#333'; c.fillRect(12, 234, 120, 10); c.fillStyle = dmgCol; c.fillRect(12, 234, 120 * S.txd / 100, 10);
    c.fillStyle = '#fff'; c.font = '10px sans-serif'; c.fillText('⚙ КПП ' + S.txd.toFixed(0) + '%', 72, 239);
    let msg = '', col = '#fa0';
    if (st.broken) { msg = 'КПП ЗЛАМАНА'; col = '#f33'; } else if (st.lim && S.on) { msg = 'ЛІМІТ ОБЕРТІВ'; col = '#f33'; } else if (man && st.heat > 70) { msg = 'ЗЧЕПЛЕННЯ ГАРЯЧЕ'; } else if (!man && st.shiftT > 0) { msg = 'перемикання…'; col = '#9ab'; } else if (!man && st.lock > .8) { msg = 'блок. гідротр.'; col = '#9ab'; } else if (man && st.sync > 0) { msg = 'синхронізація…'; col = '#9ab'; }
    c.fillStyle = col; c.font = 'bold 11px sans-serif'; c.fillText(msg, 215, 239);
    if (man) pedal(c, 300, 196, 24, 36, S.clutch, '#4aa3ff', 'ЗЧ'); pedal(c, man ? 332 : 340, 196, 24, 36, st.br, '#ff5a4a', 'ГАЛ'); pedal(c, man ? 364 : 380, 196, 24, 36, S.thr, '#6bd66b', 'ГАЗ');
    if (st.lim && S.on) { c.fillStyle = '#f33'; c.font = 'bold 12px sans-serif'; c.fillText('LIM', 315, 62); }
    c.fillStyle = '#fff'; c.font = 'bold 34px sans-serif'; c.fillText(gearTxt(), 210, 100);
    c.fillStyle = '#8fa3b8'; c.font = '10px sans-serif'; c.fillText(man ? 'МКПП' : 'АКПП' + (S.ag === 'D' || S.ag === 'M' ? ' · ' + (st.shiftTo || st.g) : ''), 210, 128);
  }

  return { key, act, btnOn, pedals, drive, repair, reset, init, hint, draw, K, torque, get st() { return st; }, _t: { selMT, setSel, shiftM, stepMT, lever } };
})();
