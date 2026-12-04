'use strict';
/* =========================================================
   Qudrat merosi — Kirish animatsiyasi (aniq 40 soniya)
   Sahnalar:
    0–10s   Nur va Zulmat qo'shinlarining katta jangi
   10–18s   Qudrat sohibi va Zulmat lordi duel — kuchlar teng
   18–23.5s Sulh: qo'l berib ko'rishish
   23.5–28.5s Xiyonat
   28.5–36s Ota o'g'lini portal orqali qutqaradi
   36–40s   "Qudrat merosi" sarlavhasi
   Hammasi vaqt (T) ga bog'liq, shuning uchun davomiylik aniq.
   ========================================================= */
(function (QM) {
  const W = 960, H = 540, GY = 430, TAU = Math.PI * 2, DUR = 40;
  const A = QM.Audio;
  const clamp = QM.clamp, lerp = QM.lerp, ease = QM.ease, rand = QM.rand;
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1); // [a,b] oraliqdagi progress

  // ---------- Kamera kalit kadrlari: [vaqt, x, y, zoom] ----------
  const CAM = [
    [0, 290, 300, 1.55], [3.5, 480, 282, 1.0], [6.5, 660, 292, 1.28], [9.6, 480, 282, 1.0],
    [10.6, 480, 305, 1.4], [13, 480, 312, 1.8], [14.6, 480, 292, 1.25], [17, 480, 285, 1.15],
    [18, 480, 300, 1.3], [20.6, 480, 345, 2.15], [23.6, 480, 332, 1.75], [24.7, 480, 330, 2.25],
    [27, 450, 312, 1.5], [28.6, 300, 302, 1.25], [30.4, 240, 322, 1.55], [32.6, 190, 322, 1.65],
    [34.8, 220, 302, 1.35], [36, 480, 270, 1], [40, 480, 270, 1],
  ];
  function camAt(t) {
    for (let i = 0; i < CAM.length - 1; i++) {
      const a = CAM[i], b = CAM[i + 1];
      if (t <= b[0]) { const k = ease(seg(t, a[0], b[0])); return { x: lerp(a[1], b[1], k), y: lerp(a[2], b[2], k), z: lerp(a[3], b[3], k) }; }
    }
    const l = CAM[CAM.length - 1]; return { x: l[1], y: l[2], z: l[3] };
  }

  // ---------- Subtitrlar: [boshlanish, tugash, so'zlovchi, matn] ----------
  const SUBS = [
    [0.8, 4.6, '', 'Qadim zamonlarda Nur va Zulmat o‘rtasida ayovsiz jang bo‘lib o‘tdi...'],
    [4.8, 9.8, '', 'Qilichbozlar, kamonchilar, nayzachilar, sehrgarlar va katapultalar — barchasi Qudrat sohibi ortidan bordi.'],
    [10.2, 14.2, '', 'Qudrat sohibi va Zulmat lordi yakkama-yakka to‘qnashdi...'],
    [14.4, 17.8, '', '...ammo kuchlari teng edi. Hech biri g‘olib chiqa olmadi.'],
    [18.2, 20.6, '', 'Behuda qon to‘kilmasin deb, ikki hukmdor sulh tuzishga kelishdi.'],
    [20.8, 23.4, 'Qudrat sohibi', 'Bugundan boshlab bu zaminda tinchlik bo‘lsin.'],
    [23.6, 24.6, 'Zulmat lordi', 'Tinchlik?..'],
    [24.8, 26.6, '', 'Zulmat lordi to‘satdan xiyonat qildi!'],
    [26.7, 28.5, 'Zulmat lordi', 'Qudrat faqat menga tegishli bo‘ladi!'],
    [28.7, 31, 'Qudrat sohibi', 'O‘g‘lim! Vaqt qolmadi...'],
    [31.1, 33.6, 'Qudrat sohibi', 'Qudratim senda yashaydi. Bir kun qaytasan...'],
    [33.8, 35.9, '', 'Ota so‘nggi kuchi bilan portalni yopdi — o‘g‘li zulmatdan omon qoldi.'],
    [37.6, 39.8, '', 'Yillar o‘tdi... Meros uyg‘onmoqda.'],
  ];

  // ---------- Bir martalik hodisalar ----------
  const EVENTS = [
    [0.0, () => { A.startMusic('intro'); A.play('roar'); }],
    [1.2, () => lightning(rand(500, 800))], [5.0, () => lightning(rand(150, 400))], [8.6, () => lightning(rand(600, 850))],
    [11.0, () => clash(14, true)], [11.7, () => clash(7)], [12.4, () => { clash(7); lightning(300); }], [13.1, () => clash(7)], [13.8, () => clash(8)],
    [14.6, () => { A.play('magic'); A.tone(110, 2.4, { type: 'sawtooth', vol: 0.12, attack: 0.3, verb: 1 }); }],
    [17.0, () => duelExplosion()],
    [20.5, () => { A.play('chime'); parts.burst(480, GY - 40, 30, { color: ['#fff3c0', '#ffd36b'], glow: 1, min: 20, max: 90, life: 1.2, size: 2.5 }); }],
    [23.7, () => A.tone(55, 1.2, { type: 'sawtooth', vol: 0.15, attack: 0.4 })],
    [24.75, () => betrayal()],
    [26.7, () => { A.play('roar'); shake = Math.max(shake, 6); }],
    [30.3, () => A.play('portal')],
    [32.6, () => A.play('dash')],
    [33.2, () => { flash = 0.8; flashCol = '170,230,255'; A.play('magic'); parts.burst(115, 372, 50, { color: ['#bfefff', '#ffe39a'], glow: 1, min: 60, max: 260, life: 0.9 }); }],
    [34.7, () => portalClose()],
    [36.0, () => { A.stopMusic(); A.play('title'); }],
  ];

  // ---------- Holat ----------
  let T = 0, fired = 0, onDone = null, running = false;
  let parts, rain, arrows, rocks, orbs, bolts, soldiers, clouds, tufts, debris, embers;
  let shake = 0, flash = 0, flashCol = '255,255,255', ridgeFar, ridgeMid;
  let lastArrow = 0, lastRock = 0, lastOrb = 0, catFire = [-9, -9];
  let vignette = null;

  const Intro = {};

  Intro.start = function (done) {
    onDone = done; T = 0; fired = 0; running = true; shake = 0; flash = 0;
    lastArrow = lastRock = lastOrb = 0; catFire = [-9, -9];
    parts = new QM.Particles(1800); arrows = []; rocks = []; orbs = []; bolts = []; embers = [];
    const r = QM.seeded(7), R = (a, b) => a + r() * (b - a);
    ridgeFar = QM.makeRidge(3, 1400, 330, 60, 28);
    ridgeMid = QM.makeRidge(9, 1400, 372, 40, 22);
    // Yomg'ir tomchilari (ekran koordinatalarida)
    rain = []; for (let i = 0; i < 230; i++) rain.push({ x: R(0, W), y: R(0, H), l: R(10, 22), s: R(700, 1000) });
    // Bulutlar
    clouds = []; for (let i = 0; i < 16; i++) clouds.push({ x: R(-200, 1300), y: R(20, 170), r: R(60, 140), s: R(6, 18) });
    // Maysa va jang qoldiqlari
    tufts = []; for (let i = 0; i < 160; i++) tufts.push([R(-500, 1500), R(0, 90), R(3, 8)]);
    debris = []; for (let i = 0; i < 26; i++) debris.push([R(-200, 1200), R(4, 80), R(-0.6, 0.6), r() < 0.5]);
    // Qo'shinlar
    soldiers = [];
    const nurTypes = ['qilich', 'qilich', 'nayza', 'qilich', 'nayza', 'kamon', 'sehr'];
    for (let i = 0; i < 34; i++) {
      const type = nurTypes[i % nurTypes.length], ranged = type === 'kamon' || type === 'sehr', row = i % 3;
      const x0 = ranged ? R(40, 250) : R(150, 330);
      soldiers.push({ side: 0, type, row, x0, stop: ranged ? x0 : R(395, 462), sp: R(55, 85), ph: R(0, 1), die: r() < 0.33 ? R(3, 15) : 99, sh: R(0.9, 1.06) });
    }
    for (let i = 0; i < 38; i++) {
      const type = i % 6 === 5 ? 'kamon' : 'qilich', ranged = type === 'kamon', row = i % 3;
      const x0 = ranged ? R(790, 930) : R(620, 880);
      soldiers.push({ side: 1, type, row, x0, stop: ranged ? x0 : R(498, 565), sp: R(60, 95), ph: R(0, 1), die: r() < 0.33 ? R(3, 15) : 99, sh: R(0.9, 1.08) });
    }
    soldiers.sort((a, b) => a.row - b.row);
  };

  Intro.skip = function () { if (running) finish(); };
  function finish() { running = false; A.stopMusic(); if (onDone) onDone(); }

  // ---------- Effekt yordamchilari ----------
  function lightning(x) {
    bolts.push({ b: QM.makeBolt(x + rand(-40, 40), -40, x, GY - rand(0, 30), 36), life: 0.4 });
    flash = Math.max(flash, 0.7); flashCol = '200,215,255'; A.play('thunder');
  }
  function clash(s, big) {
    shake = Math.max(shake, s); A.play('clash'); if (big) A.play('impact');
    parts.burst(480, GY - 48, big ? 60 : 30, { color: ['#fff6c8', '#ffd36b', '#c78bff'], glow: 1, shape: 'spark', min: 150, max: big ? 520 : 380, life: 0.5, size: 3, grav: 600 });
    if (big) parts.add({ x: 480, y: GY - 48, life: 0.5, size: 8, grow: 120, color: '#fff3c0', shape: 'ring', glow: 1 });
    flash = Math.max(flash, big ? 0.35 : 0.15); flashCol = '255,240,200';
  }
  function duelExplosion() {
    flash = 1; flashCol = '255,250,235'; shake = 24; A.play('blast'); A.play('boom');
    for (let i = 0; i < 3; i++) parts.add({ x: 480, y: GY - 45, life: 0.7 + i * 0.25, size: 10, grow: 260 + i * 120, color: i % 2 ? '#c78bff' : '#ffd36b', shape: 'ring', glow: 1 });
    parts.burst(480, GY - 45, 140, { color: ['#ffd36b', '#ffffff', '#b45cff', '#7fd8ff'], glow: 1, min: 100, max: 700, life: 1.2, size: 4, drag: 0.94 });
    parts.burst(480, GY, 50, { color: ['#4a3d36', '#2e2622'], min: 60, max: 260, angle: -Math.PI / 2, spread: 1.4, life: 1.6, size: 9, grav: 200, drag: 0.95 });
  }
  function betrayal() {
    flash = 1; flashCol = '255,40,60'; shake = 20; A.play('hit'); A.play('boom');
    lightning(470);
    parts.burst(468, GY - 50, 80, { color: ['#ff2a4a', '#b45cff', '#3a0016'], glow: 1, min: 80, max: 420, life: 1, size: 4, angle: Math.PI, spread: 1.1 });
  }
  function portalClose() {
    flash = 1; flashCol = '210,240,255'; shake = 16; A.play('boom'); lightning(150);
    parts.add({ x: 115, y: 372, life: 0.8, size: 6, grow: 220, color: '#bfefff', shape: 'ring', glow: 1 });
    parts.burst(115, 372, 90, { color: ['#bfefff', '#ffe39a', '#ffffff'], glow: 1, min: 80, max: 480, life: 1, size: 3.5 });
  }
  function arc(sx, sy, tx, ty, ft, g) { return { x: sx, y: sy, vx: (tx - sx) / ft, vy: (ty - sy - 0.5 * g * ft * ft) / ft, g, life: ft }; }

  // ---------- Askar holati ----------
  function soldierPos(s, t) {
    const dir = s.side ? -1 : 1;
    const bx = s.side ? Math.max(s.stop, s.x0 + dir * s.sp * t) : Math.min(s.stop, s.x0 + dir * s.sp * t);
    if (t < 10) return bx;
    const watch = s.side ? 690 + (s.x0 - 620) * 0.55 : 110 + s.x0 * 0.45;
    let x = lerp(bx, watch, ease(seg(t, 10, 11.6)));
    if (s.side && t > 25) x = Math.max(560 - s.row * 10, x - (t - 25) * 55); // xiyonatdan keyin Zulmat qo'shini yana hujumga o'tadi
    return x;
  }
  function soldierLook(s) {
    if (s.side === 0) {
      switch (s.type) {
        case 'kamon': return { body: '#355a2e', legs: '#2a2a1e', helm: 'hood', hoodC: '#2a4424', weapon: 'bow', armAng: -Math.PI / 2 };
        case 'sehr': return { body: '#3b2f7a', legs: '#221c40', helm: 'hood', hoodC: '#2c2460', cape: '#2c2460', weapon: 'staff', orb: '#7fd8ff', armAng: -2.4 };
        case 'nayza': return { body: '#2a4a86', armor: '#b9c3cf', legs: '#1e2a40', helm: 'helm', weapon: 'spear' };
        default: return { body: '#2a4a86', armor: '#c9d1da', legs: '#1e2a40', helm: 'helm', plume: '#d9b44a', weapon: 'sword', cape: '#22396a' };
      }
    }
    if (s.type === 'kamon') return { body: '#2a1630', legs: '#150a18', helm: 'hood', hoodC: '#1a0c22', weapon: 'bow', armAng: -Math.PI / 2, eyes: '#ff3a4a', eyeGlow: 0.6 };
    return { body: '#2a1630', armor: '#46304e', legs: '#150a18', helm: 'horns', helmC: '#140c18', hornC: '#6a5a60', weapon: 'sword', blade: '#8a7a9a', eyes: '#ff3a4a', eyeGlow: 0.7, cape: '#3a0f1f' };
  }

  // ---------- Yetakchilar holati (vaqtga bog'liq) ----------
  const swing = x => { const p = ((x % 1) + 1) % 1; return p < 0.45 ? p / 0.45 : 0; };
  function leaders(t) {
    const F = { x: 330, pose: 'idle', attack: 0, face: 1, weapon: 'sword' };
    const L = { x: 640, pose: 'idle', attack: 0, face: -1, weapon: 'sword', eyeGlow: 0.8 };
    if (t < 10) {
      F.x = 330 + Math.min(t, 4) * 15; L.x = 640 - Math.min(t, 4) * 15;
      F.pose = L.pose = t < 4 ? 'run' : 'idle';
      if (t >= 4) { F.attack = swing(t * 1.4); L.attack = swing(t * 1.3 + 0.5); }
    } else if (t < 11) {
      const k = ease(t - 10); F.x = lerp(390, 452, k); L.x = lerp(580, 508, k); F.pose = L.pose = 'run';
    } else if (t < 14.5) {
      const c = (t - 11) / 0.7, k = Math.abs(Math.sin((c % 1) * Math.PI)) * 18;
      F.x = 452 - k; L.x = 508 + k; F.attack = swing(c + 0.55); L.attack = swing(c + 0.05);
    } else if (t < 17) {
      const k = ease(seg(t, 14.5, 14.9)); F.x = 452 - k * 70; L.x = 508 + k * 70;
      F.armAng = L.armAng = -Math.PI / 2 - 0.1; F.cast = L.cast = seg(t, 14.6, 15);
      F.capeBlow = L.capeBlow = -6 + Math.sin(t * 30) * 2;
    } else if (t < 18.3) {
      const k = ease(seg(t, 17, 17.5)); F.x = 382 - k * 50; L.x = 578 + k * 50; F.kneel = L.kneel = t < 17.9;
    } else if (t < 20.4) {
      const k = seg(t, 18.4, 20.2); F.x = lerp(332, 462, k); L.x = lerp(628, 498, k);
      F.weapon = L.weapon = null; if (k > 0 && k < 1) F.pose = L.pose = 'run'; F.slow = L.slow = 0.55;
    } else if (t < 24.4) {
      F.x = 462; L.x = 498; F.weapon = L.weapon = null; F.armAng = L.armAng = -1.5;
      L.eyeGlow = 0.8 + seg(t, 23.5, 24.4) * 2.5;
    } else if (t < 28.6) {
      L.x = 498; L.weapon = 'dagger'; L.eyeGlow = 3; F.weapon = null;
      const st = seg(t, 24.4, 24.75); L.attack = t < 25.2 ? Math.max(0.01, st) : 0;
      const hit = seg(t, 24.75, 25.2); F.x = 462 - ease(hit) * 50; F.kneel = t > 25.1; F.hurt = t > 24.75;
      if (t > 25.2) { L.armAng = -2.6 + Math.sin(t * 9) * 0.1; L.weapon = 'sword'; } // g'olibona kulgi
    } else {
      // Ota o'g'li tomon yuguradi
      const k = seg(t, 28.6, 30.0);
      F.x = lerp(412, 240, ease(k)); F.face = -1; F.weapon = null; F.hurt = true;
      if (k > 0 && k < 1) F.pose = 'run';
      if (t > 30.1 && t < 32.5) F.armAng = -2.5 + Math.sin(t * 20) * 0.05;   // portal ochish
      if (t >= 32.5 && t < 33.0) F.attack = Math.max(0.01, seg(t, 32.5, 32.85)); // otish
      if (t > 34.9) F.kneel = true;
      L.x = 498 - (t - 28.6) * 24; L.pose = 'run'; L.slow = 0.35; L.weapon = 'sword'; L.eyeGlow = 2.5;
    }
    return { F, L };
  }

  // ---------- Yangilash ----------
  Intro.update = function (dt) {
    if (!running) return;
    T += dt;
    while (fired < EVENTS.length && T >= EVENTS[fired][0]) { EVENTS[fired][1](); fired++; }
    if (T >= DUR) { finish(); return; }

    shake = Math.max(0, shake - dt * 28);
    flash = Math.max(0, flash - dt * 2.2);
    parts.update(dt);
    bolts.forEach(b => (b.life -= dt)); bolts = bolts.filter(b => b.life > 0);

    // Yomg'ir kuchi (sulh paytida to'xtaydi)
    const rk = rainK();
    for (const d of rain) { d.y += d.s * dt; d.x -= d.s * 0.22 * dt; if (d.y > H) { d.y = -20; d.x = rand(0, W + 200); } }

    // Uchqunlar (doim ko'tariladi)
    if (T < 36 && Math.random() < dt * 30) parts.add({ x: rand(-100, 1060), y: GY + rand(0, 30), vx: rand(-20, 20), vy: rand(-90, -40), life: rand(1.5, 3), size: rand(1, 2.2), color: Math.random() < 0.5 ? '#ffb347' : '#ff7a2a', glow: 1, drag: 0.995 });

    // Jang: o'qlar, katapulta toshlari, sehr sharlari
    if (T < 10) {
      if (T - lastArrow > 0.12) {
        lastArrow = T;
        const side = Math.random() < 0.55 ? 0 : 1;
        const sx = side ? rand(790, 930) : rand(40, 250), tx = side ? rand(250, 460) : rand(500, 800);
        arrows.push(Object.assign(arc(sx, GY - 40, tx, GY - rand(0, 8), rand(0.9, 1.3), 420), { side }));
      }
      if (T - lastRock > 1.7 && T > 0.5) {
        lastRock = T; const ci = Math.floor(T / 1.7) % 2, cx = ci ? 150 : 70; catFire[ci] = T;
        rocks.push(arc(cx + 20, GY - 70, rand(640, 880), GY, 1.8, 380));
        A.tone(140, 0.3, { type: 'triangle', slide: 70, vol: 0.12 });
      }
      if (T - lastOrb > 0.9 && T > 1) {
        lastOrb = T; orbs.push({ x: rand(90, 240), y: GY - 46, vx: 380, tx: rand(560, 760), side: 0 });
        if (Math.random() < 0.5) orbs.push({ x: rand(800, 920), y: GY - 46, vx: -360, tx: rand(200, 420), side: 1 });
      }
    }
    for (const a of arrows) { a.vy += a.g * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.life -= dt; }
    arrows = arrows.filter(a => a.life > 0);
    for (const r of rocks) {
      r.vy += r.g * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.life -= dt;
      if (Math.random() < 0.8) parts.add({ x: r.x, y: r.y, vx: rand(-20, 20), vy: rand(-30, 0), life: 0.5, size: 4, color: Math.random() < 0.5 ? '#ff8a2a' : '#ffcf5a', glow: 1 });
      if (r.life <= 0) {
        A.play('impact'); shake = Math.max(shake, 5);
        parts.burst(r.x, GY - 5, 40, { color: ['#ff7a2a', '#ffcf5a', '#fff2b0'], glow: 1, min: 60, max: 300, angle: -Math.PI / 2, spread: 1.3, life: 0.8, size: 4, grav: 500 });
        parts.burst(r.x, GY - 10, 16, { color: ['#3a302a', '#2a2420'], min: 20, max: 90, angle: -Math.PI / 2, spread: 1, life: 1.6, size: 12, drag: 0.96 });
      }
    }
    rocks = rocks.filter(r => r.life > 0);
    for (const o of orbs) {
      o.x += o.vx * dt; o.y = GY - 46 + Math.sin(o.x * 0.05) * 4;
      parts.add({ x: o.x, y: o.y, life: 0.35, size: 3, color: o.side ? '#c45cff' : '#7fd8ff', glow: 1 });
      if ((o.vx > 0 && o.x > o.tx) || (o.vx < 0 && o.x < o.tx)) {
        o.dead = true;
        parts.burst(o.x, o.y, 22, { color: o.side ? ['#c45cff', '#ff5aa0'] : ['#7fd8ff', '#ffffff'], glow: 1, min: 50, max: 220, life: 0.6, size: 3 });
      }
    }
    orbs = orbs.filter(o => !o.dead);

    // Duel paytidagi nur to'qnashuvi uchqunlari
    if (T > 14.9 && T < 17) {
      const m = 480 + Math.sin(T * 7) * 12;
      parts.burst(m, GY - 52, 3, { color: ['#ffd36b', '#c45cff', '#ffffff'], glow: 1, min: 80, max: 300, life: 0.5, size: 2.5, shape: 'spark' });
    }
    // Zahar/zulmat tumani yaralangan ota atrofida
    if (T > 24.8 && T < 36 && Math.random() < 0.6) {
      const { F } = leaders(T);
      parts.add({ x: F.x + rand(-12, 12), y: GY - rand(10, 50), vx: rand(-10, 10), vy: rand(-40, -15), life: 1, size: 3, color: '#8a2aff', glow: 1 });
    }
    // Portal energiyasi
    if (T > 30.2 && T < 34.3) {
      const pr = portalR(T);
      for (let i = 0; i < 3; i++) {
        const a = rand(0, TAU), d = pr * rand(1.2, 2.2);
        parts.add({ x: 115 + Math.cos(a) * d * 0.62, y: 372 + Math.sin(a) * d, vx: -Math.cos(a) * d * 1.6, vy: -Math.sin(a) * d * 1.6, life: 0.55, size: 2, color: Math.random() < 0.5 ? '#bfefff' : '#ffe39a', glow: 1, drag: 1 });
      }
      if (T < 31.3) parts.add({ x: 228 + rand(-4, 4), y: GY - 66, vx: rand(-260, -180), vy: rand(-30, 40), life: 0.5, size: 2.5, color: '#ffd36b', glow: 1 });
    }
  };

  const rainK = () => (T < 18 ? 1 : T < 18.6 ? 1 - seg(T, 18, 18.6) : T < 24.7 ? 0 : seg(T, 24.7, 25.3)) * (T < 36 ? 1 : 0);
  function portalR(t) {
    if (t < 30.3 || t > 34.7) return 0;
    if (t < 31.3) { const k = seg(t, 30.3, 31.3); return 70 * (1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2)); } // easeOutBack
    if (t < 34.2) return 70 + Math.sin(t * 6) * 3;
    return 70 * (1 - ease(seg(t, 34.2, 34.7)));
  }

  // ---------- Chizish ----------
  Intro.draw = function (ctx) {
    if (!running && T < DUR) return;
    ctx.save();
    if (T >= 36) { drawTitle(ctx); drawBars(ctx); drawSubs(ctx); ctx.restore(); return; }

    const c = camAt(T);
    const sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
    drawSky(ctx, c);

    // Parallaks tog'lar
    const par = (f, fn) => {
      ctx.save(); const z = 1 + (c.z - 1) * f;
      ctx.translate(W / 2 + sx * f, H / 2 + sy * f); ctx.scale(z, z); ctx.translate(-lerp(480, c.x, f), -lerp(270, c.y, f));
      fn(); ctx.restore();
    };
    const wTruce = truceK(), wBet = betrayK();
    par(0.25, () => QM.drawRidge(ctx, ridgeFar, QM.mix(QM.mix('#1a1630', '#4a3a5a', wTruce), '#2a0a14', wBet), 900));
    par(0.5, () => {
      QM.drawRidge(ctx, ridgeMid, QM.mix(QM.mix('#100e1e', '#2a2236', wTruce), '#1a060c', wBet), 900);
      // Uzoqdagi qal'alar siluetlari
      ctx.fillStyle = QM.mix('#0c0a16', '#1e1828', wTruce);
      [[60, 70], [110, 95], [850, 90], [905, 120]].forEach(([x, h]) => { ctx.fillRect(x - 10, 372 - h, 20, h); ctx.beginPath(); ctx.moveTo(x - 13, 372 - h); ctx.lineTo(x, 352 - h); ctx.lineTo(x + 13, 372 - h); ctx.fill(); });
    });

    // ---- Dunyo (to'liq kamera) ----
    ctx.save();
    ctx.translate(W / 2 + sx, H / 2 + sy); ctx.scale(c.z, c.z); ctx.translate(-c.x, -c.y);
    drawGround(ctx, wTruce, wBet);
    QM.drawBanner(ctx, 30, GY - 5, 110, T, '#1f3d7a', '#ffd35a', 'sun');
    QM.drawBanner(ctx, 905, GY - 5, 110, T + 1, '#3a0f2a', '#ff3a4a', 'eye');
    drawTent(ctx, 165, GY);
    QM.drawCatapult(ctx, 70, GY + 4, 1, T - catFire[0] < 0.3 ? 0.9 : -0.6);
    QM.drawCatapult(ctx, 150, GY + 4, 1, T - catFire[1] < 0.3 ? 0.9 : -0.6);

    // Askarlar qatorlari (orqadan oldinga), qatorlar orasida havo tumani
    for (let row = 0; row < 3; row++) {
      for (const s of soldiers) if (s.row === row) drawSoldier(ctx, s);
      ctx.fillStyle = `rgba(${wBet > 0.5 ? '40,8,14' : '20,18,40'},${0.14 - row * 0.04})`;
      ctx.fillRect(-1000, -1000, 3000, 3000);
    }

    // O'g'il va yetakchilar
    drawSon(ctx);
    const { F, L } = leaders(T);
    drawLord(ctx, L); drawFather(ctx, F);
    drawBeams(ctx, F, L);

    // Portal
    const pr = portalR(T);
    if (pr > 0) QM.drawPortal(ctx, 115, 372, pr, T * 1.4);

    // Snaryadlar
    ctx.strokeStyle = '#d8c8a8'; ctx.lineWidth = 1.5;
    for (const a of arrows) {
      const ang = Math.atan2(a.vy, a.vx);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x - Math.cos(ang) * 12, a.y - Math.sin(ang) * 12); ctx.stroke();
    }
    for (const r of rocks) {
      QM.glow(ctx, r.x, r.y, 22, 'rgba(255,140,40,0.8)');
      ctx.fillStyle = '#4a3a30'; ctx.beginPath(); ctx.arc(r.x, r.y, 6, 0, TAU); ctx.fill();
    }
    for (const o of orbs) {
      QM.glow(ctx, o.x, o.y, 20, o.side ? 'rgba(196,92,255,0.9)' : 'rgba(127,216,255,0.9)');
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(o.x, o.y, 3, 0, TAU); ctx.fill();
    }
    parts.draw(ctx);
    ctx.restore();

    // Chaqmoqlar (ekran ustida, kamera bilan)
    ctx.save(); ctx.translate(W / 2 + sx, H / 2 + sy); ctx.scale(c.z, c.z); ctx.translate(-c.x, -c.y);
    for (const b of bolts) QM.drawBolt(ctx, b.b, b.life / 0.4);
    ctx.restore();

    drawRain(ctx);
    drawLightRays(ctx, wTruce);

    // Rang tusi (xiyonat — qizg'ish)
    if (wBet > 0) { ctx.fillStyle = `rgba(120,0,20,${0.18 * wBet})`; ctx.fillRect(0, 0, W, H); }
    if (flash > 0) { ctx.fillStyle = `rgba(${flashCol},${Math.min(0.85, flash)})`; ctx.fillRect(0, 0, W, H); }
    drawVignette(ctx);

    // Kirishdagi qora fade va sarlavhaga o'tish
    const fade = Math.max(1 - T / 1.2, seg(T, 35.5, 36));
    if (fade > 0) { ctx.fillStyle = `rgba(0,0,0,${fade})`; ctx.fillRect(0, 0, W, H); }

    drawBars(ctx); drawSubs(ctx);
    ctx.restore();
  };

  const truceK = () => seg(T, 18, 19.5) * (1 - seg(T, 24.6, 25.3));
  const betrayK = () => seg(T, 24.7, 25.6);

  function drawSky(ctx, c) {
    const wt = truceK(), wb = betrayK();
    const top = QM.mix(QM.mix('#07060f', '#1c2a4a', wt), '#1a0307', wb);
    const mid = QM.mix(QM.mix('#1d1630', '#7a5a6a', wt), '#4a0d16', wb);
    const bot = QM.mix(QM.mix('#3a2a44', '#e0a060', wt), '#7a1a1a', wb);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, bot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Quyosh (sulh paytida) yoki xira oy
    if (wt > 0) QM.glow(ctx, 480 - (c.x - 480) * 0.1, 300, 260, `rgba(255,190,110,${0.55 * wt})`);
    QM.glow(ctx, 760 - (c.x - 480) * 0.08, 90, 120, `rgba(170,170,255,${0.15 * (1 - wt)})`);
    // Bulutlar
    for (const cl of clouds) {
      const x = ((cl.x - (c.x - 480) * 0.15 + T * cl.s) % 1500) - 200;
      ctx.fillStyle = flash > 0.3 && flashCol.startsWith('200') ? `rgba(120,120,170,0.55)` : QM.mix(QM.mix('#14101f', '#6a5060', wt), '#2a0810', wb);
      ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.ellipse(x, cl.y, cl.r, cl.r * 0.35, 0, 0, TAU); ctx.ellipse(x + cl.r * 0.5, cl.y + 10, cl.r * 0.7, cl.r * 0.3, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function drawGround(ctx, wt, wb) {
    const g = ctx.createLinearGradient(0, GY, 0, GY + 140);
    g.addColorStop(0, QM.mix(QM.mix('#2a2420', '#4a3a2a', wt), '#2a1214', wb)); g.addColorStop(1, '#070506');
    ctx.fillStyle = g; ctx.fillRect(-700, GY, 2400, 400);
    ctx.fillStyle = QM.mix('#3a3a2a', '#6a6a3a', wt); ctx.fillRect(-700, GY - 2, 2400, 4);
    ctx.strokeStyle = QM.mix('#2a3a22', '#4a5a2a', wt); ctx.lineWidth = 1.5;
    for (const [x, y, h] of tufts) { ctx.beginPath(); ctx.moveTo(x, GY + y); ctx.lineTo(x - 2, GY + y - h); ctx.moveTo(x, GY + y); ctx.lineTo(x + 3, GY + y - h * 0.8); ctx.stroke(); }
    // Yerga sanchilgan nayza va qalqonlar
    for (const [x, y, a, sh] of debris) {
      ctx.save(); ctx.translate(x, GY + y * 0.3 + 2); ctx.rotate(a);
      if (sh) { ctx.fillStyle = '#3a3a44'; ctx.beginPath(); ctx.ellipse(0, -5, 6, 8, 0, 0, TAU); ctx.fill(); }
      else { ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke(); }
      ctx.restore();
    }
  }

  function drawTent(ctx, x, y) {
    ctx.fillStyle = '#5a4a36'; ctx.beginPath(); ctx.moveTo(x - 45, y); ctx.lineTo(x, y - 70); ctx.lineTo(x + 45, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a2e22'; ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.lineTo(x, y - 46); ctx.lineTo(x + 12, y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 70); ctx.lineTo(x, y - 86); ctx.stroke();
    ctx.fillStyle = '#c9a23a'; ctx.beginPath(); ctx.moveTo(x, y - 86); ctx.lineTo(x + 16, y - 81 + Math.sin(T * 5) * 2); ctx.lineTo(x, y - 76); ctx.fill();
  }

  function drawSoldier(ctx, s) {
    const dead = T > s.die, tt = dead ? s.die : T;
    const x = soldierPos(s, tt);
    const ys = [GY - 12, GY - 5, GY + 4][s.row], sc = [0.8, 0.9, 1.0][s.row] * s.sh;
    const dirFace = s.side ? -1 : 1;
    const moving = !dead && ((T < 10 && Math.abs(x - s.stop) > 1 && s.type !== 'kamon' && s.type !== 'sehr') || (T > 10 && T < 11.6) || (s.side && T > 25 && x > 560));
    const look = soldierLook(s);
    const o = Object.assign({ x, y: ys, s: sc, face: (T > 10 && T < 11.6) ? -dirFace : dirFace, t: T + s.ph * 10, pose: moving ? 'run' : 'idle' }, look);
    if (dead) { o.lie = Math.min(1, (T - s.die) / 0.35); o.weapon = null; o.eyes = null; o.alpha = 1 - seg(T, s.die + 6, s.die + 8); }
    else if (T < 10 && !moving && s.type !== 'kamon' && s.type !== 'sehr') o.attack = swing(T * 1.2 + s.ph);
    else if (s.type === 'kamon' && T < 10) o.draw = ((T + s.ph) % 1) < 0.6;
    QM.drawFigure(ctx, o);
  }

  function drawFather(ctx, F) {
    QM.drawFigure(ctx, {
      x: F.x, y: GY + 6, s: 1.28, face: F.face, t: T * (F.slow || 1), pose: F.pose, attack: F.attack, armAng: F.armAng, kneel: F.kneel,
      body: '#1f3d7a', armor: '#e6c26a', cape: '#d4a83a', legs: '#1a2440', skin: '#e3b68c', hair: '#3b2616', helm: 'crown', emblem: '#fff3c0',
      eyes: '#1a1a1a', weapon: F.weapon, blade: '#f4f0e0', bladeGlow: '#ffd36b', trail: '#ffd36b', capeBlow: F.capeBlow,
      glow: F.hurt ? 'rgba(160,60,255,0.25)' : 'rgba(255,215,120,0.32)',
    });
    if (F.cast) QM.glow(ctx, F.x + 30, GY - 48, 40 * F.cast, 'rgba(255,215,120,0.9)');
  }
  function drawLord(ctx, L) {
    QM.drawFigure(ctx, {
      x: L.x, y: GY + 6, s: 1.34, face: L.face, t: T * (L.slow || 1), pose: L.pose, attack: L.attack, armAng: L.armAng, kneel: L.kneel,
      body: '#24132e', armor: '#5b2a6e', cape: '#4a0f22', legs: '#120a16', skin: '#a89ab0', helm: 'horns', helmC: '#120a18', hornC: '#e8e0d0',
      eyes: '#ff2a3a', eyeGlow: L.eyeGlow, weapon: L.weapon, blade: '#9a8aaa', bladeGlow: '#b45cff', trail: '#b45cff', capeBlow: L.capeBlow,
      glow: 'rgba(160,40,220,0.35)',
    });
    if (L.cast) QM.glow(ctx, L.x - 30, GY - 48, 40 * L.cast, 'rgba(190,80,255,0.9)');
  }

  /** Duel paytidagi ikki nur to'qnashuvi */
  function drawBeams(ctx, F, L) {
    if (!(T > 14.9 && T < 17)) return;
    const m = 480 + Math.sin(T * 7) * 12, y = GY - 52, w = 8 + Math.sin(T * 40) * 2;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    [[F.x + 30, '#ffd36b'], [L.x - 30, '#b45cff']].forEach(([sx, c]) => {
      ctx.strokeStyle = c; ctx.globalAlpha = 0.45; ctx.lineWidth = w * 2.4; ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(m, y); ctx.stroke();
      ctx.globalAlpha = 1; ctx.strokeStyle = '#fff'; ctx.lineWidth = w * 0.5; ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(m, y); ctx.stroke();
    });
    ctx.restore();
    QM.glow(ctx, m, y, 70 + Math.sin(T * 25) * 8, 'rgba(255,240,220,0.95)');
  }

  /** Qudrat sohibining kichik o'g'li */
  function drawSon(ctx) {
    if (T > 33.25) return;
    let x = 200, y = GY + 4, rot = 0, s = 0.62, alpha = 1, face = 1, pose = 'idle';
    if (T > 28.6 && T < 32.5) face = 1;
    if (T > 31.2 && T < 32.5) { x = lerp(200, 212, seg(T, 31.2, 31.8)); face = 1; }
    if (T >= 32.5) {
      const k = seg(T, 32.55, 33.2);
      x = lerp(212, 115, k); y = lerp(GY + 4, 400, k) - Math.sin(k * Math.PI) * 70;
      rot = -k * 7; s = 0.62 * (1 - k * 0.6); alpha = 1 - seg(T, 33.0, 33.25); pose = 'jump';
    }
    QM.drawFigure(ctx, {
      x, y, s, face, t: T, pose, rot, alpha, noShadow: T >= 32.5,
      body: '#4a78b8', armor: '#d9b45a', cape: '#e8b54a', legs: '#2a2a3a', skin: '#ecc29c', hair: '#3b2616', helm: 'hair', eyes: '#1a1a1a',
    });
  }

  function drawRain(ctx) {
    const k = rainK(); if (k <= 0) return;
    ctx.strokeStyle = `rgba(170,190,230,${0.35 * k})`; ctx.lineWidth = 1;
    ctx.beginPath();
    for (const d of rain) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.l * 0.22, d.y - d.l); }
    ctx.stroke();
  }
  function drawLightRays(ctx, wt) {
    if (wt <= 0) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const x = 300 + i * 110 + Math.sin(T * 0.5 + i) * 20;
      const g = ctx.createLinearGradient(x, 0, x - 120, H);
      g.addColorStop(0, `rgba(255,220,150,${0.12 * wt})`); g.addColorStop(1, 'rgba(255,220,150,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x + 50, -10); ctx.lineTo(x - 60, H); ctx.lineTo(x - 150, H); ctx.fill();
    }
    ctx.restore();
  }
  function drawVignette(ctx) {
    if (!vignette) {
      vignette = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
      vignette.addColorStop(0, 'rgba(0,0,0,0)'); vignette.addColorStop(1, 'rgba(0,0,0,0.75)');
    }
    ctx.fillStyle = vignette; ctx.fillRect(0, 0, W, H);
  }

  /** Kinematografik qora chiziqlar */
  function drawBars(ctx) {
    const h = 62 * ease(Math.min(1, T / 1.2));
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, h); ctx.fillRect(0, H - h, W, h);
  }

  function drawSubs(ctx) {
    for (const [a, b, who, txt] of SUBS) {
      if (T < a || T > b) continue;
      const al = Math.min(seg(T, a, a + 0.35), 1 - seg(T, b - 0.35, b));
      ctx.save(); ctx.globalAlpha = al; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const y = H - 31;
      ctx.font = '600 19px Georgia, "Times New Roman", serif';
      const full = who ? `${who}: «${txt}»` : txt;
      // Matn uzun bo'lsa — kichraytiramiz
      let size = 19; while (ctx.measureText(full).width > 900 && size > 13) { size--; ctx.font = `600 ${size}px Georgia, serif`; }
      if (who) {
        const wn = who + ': ', ww = ctx.measureText(wn).width, tw = ctx.measureText(`«${txt}»`).width, x0 = W / 2 - (ww + tw) / 2;
        ctx.textAlign = 'left';
        ctx.fillStyle = who === 'Zulmat lordi' ? '#ff6a7a' : '#ffd36b'; ctx.fillText(wn, x0, y);
        ctx.fillStyle = '#f4ead2'; ctx.fillText(`«${txt}»`, x0 + ww, y);
      } else {
        ctx.fillStyle = '#f4ead2'; ctx.fillText(txt, W / 2, y);
      }
      ctx.restore();
    }
  }

  function drawTitle(ctx) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const k = ease(seg(T, 36.2, 37.4)), out = 1 - seg(T, 39.4, 40);
    QM.glow(ctx, W / 2, H / 2 - 10, 380, `rgba(255,190,90,${0.35 * k * out})`);
    // Oltin uchqunlar
    if (Math.random() < 0.7) parts.add({ x: rand(150, 810), y: rand(320, 420), vx: rand(-15, 15), vy: rand(-70, -30), life: rand(1.5, 2.5), size: rand(1, 2.5), color: Math.random() < 0.5 ? '#ffd36b' : '#fff0c0', glow: 1, drag: 0.995 });
    parts.draw(ctx);
    ctx.save();
    ctx.globalAlpha = k * out; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.translate(W / 2, H / 2 - 12); const s = lerp(1.18, 1, k); ctx.scale(s, s);
    ctx.font = 'bold 84px Georgia, "Times New Roman", serif';
    const g = ctx.createLinearGradient(0, -45, 0, 45);
    g.addColorStop(0, '#fff6d0'); g.addColorStop(0.45, '#ffd36b'); g.addColorStop(1, '#a8701e');
    ctx.shadowColor = 'rgba(255,190,80,0.9)'; ctx.shadowBlur = 30;
    ctx.fillStyle = g; ctx.fillText('QUDRAT MEROSI', 0, 0);
    ctx.shadowBlur = 0; ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(80,40,0,0.7)'; ctx.strokeText('QUDRAT MEROSI', 0, 0);
    // Bezak chiziqlari
    ctx.fillStyle = '#ffd36b'; ctx.globalAlpha *= 0.8;
    ctx.fillRect(-300 * k, 52, 600 * k, 1.5);
    ctx.beginPath(); ctx.moveTo(0, 46); ctx.lineTo(7, 53); ctx.lineTo(0, 60); ctx.lineTo(-7, 53); ctx.fill();
    ctx.restore();
    // Flesh boshida
    const fl = 1 - seg(T, 36.15, 36.8);
    if (T > 36.15 && fl > 0) { ctx.fillStyle = `rgba(255,240,210,${fl * 0.6})`; ctx.fillRect(0, 0, W, H); }
  }

  Intro.isRunning = () => running;
  QM.Intro = Intro;
})(window.QM);
