'use strict';
/* =========================================================
   Nur vorisi — Zonalar: generatsiya (seed asosida), fizika
   (to'qnashuv) va 11 xil muhit fonini chizish.
   ========================================================= */
(function (QM) {
  const GY = 460, W = 960, TAU = Math.PI * 2;
  QM.GY = GY; QM.GRAV = 1850;

  /* ---------- Muhitlar (ranglar) ---------- */
  QM.THEMES = {
    forest: { sky: ['#040b14', '#10303a', '#2f5a4e'], orb: '#dff5e6', far: '#10283a', mid: '#0a1c1e', ground: '#1a2414', top: '#4e8a34', plat: '#3a2c1e', platTop: '#5e9a3e', fog: '160,230,190', part: '#c8ff8a' },
    ice: { sky: ['#02070f', '#0b2236', '#1d4a63'], orb: '#cdeeff', far: '#0c2233', mid: '#0e2c40', ground: '#1b3346', top: '#cfeeff', plat: '#2a4a60', platTop: '#e2f6ff', fog: '170,220,255', part: '#ffffff' },
    desert: { sky: ['#1a0e08', '#6a3a1a', '#e09a4a'], orb: '#fff0c0', far: '#7a4a24', mid: '#5a3418', ground: '#8a6a3a', top: '#e0b870', plat: '#7a5a30', platTop: '#e8c888', fog: '255,200,140', part: '#ffe0a0' },
    fire: { sky: ['#120303', '#3a0a06', '#8a2a0a'], orb: '#ffb36b', far: '#2a0806', mid: '#1c0604', ground: '#24120c', top: '#7a3a1a', plat: '#3a1a10', platTop: '#a0461e', fog: '255,140,60', part: '#ffae4a' },
    swamp: { sky: ['#030806', '#0e1e14', '#2a3a22'], orb: '#c8ffb0', far: '#0e1a12', mid: '#0a140e', ground: '#1a2016', top: '#4a5a2a', plat: '#2a2a1a', platTop: '#5a6a3a', fog: '140,200,120', part: '#b0ff8a' },
    sky: { sky: ['#0a1a3a', '#3a6ab0', '#a8d0f0'], orb: '#fffbe8', far: '#c8dcf0', mid: '#e8f0fa', ground: '#5a6a7a', top: '#e8f4ff', plat: '#8a9aaa', platTop: '#ffffff', fog: '255,255,255', part: '#ffffff' },
    crystal: { sky: ['#0a0618', '#2a1a4a', '#5a3a8a'], orb: '#ffd8ff', far: '#2a1a4a', mid: '#1a0e30', ground: '#2a1e40', top: '#c08aff', plat: '#3a2a5a', platTop: '#e0b8ff', fog: '220,160,255', part: '#ffb8ff' },
    ruins: { sky: ['#0e0606', '#3a1a12', '#7a3a22'], orb: '#ff8a5a', far: '#2a1410', mid: '#1a0c08', ground: '#2a2420', top: '#6a5a4a', plat: '#3a3028', platTop: '#8a7a6a', fog: '200,140,110', part: '#ffb08a' },
    dark: { sky: ['#05020a', '#1a0a26', '#3a1036'], orb: '#ff4a5a', far: '#140a1c', mid: '#0e0614', ground: '#1a1420', top: '#4a3a5a', plat: '#2a2032', platTop: '#6a5a7a', fog: '180,90,220', part: '#c77dff' },
    void: { sky: ['#000000', '#0a0a1a', '#1a0a2a'], orb: '#7aff5a', far: '#0a1a12', mid: '#060a0a', ground: '#0e0e16', top: '#3a6a4a', plat: '#1a1a26', platTop: '#5aff9a', fog: '90,255,140', part: '#7aff5a' },
    prison: { sky: ['#050305', '#1a0e14', '#2a1420'], orb: '#b45cff', far: '#140a10', mid: '#0c060a', ground: '#1e1a1e', top: '#4a3e4a', plat: '#2a242a', platTop: '#5a4e5a', fog: '180,120,200', part: '#c8a0ff' },
  };
  Object.keys(QM.THEMES).forEach(k => (QM.THEMES[k].key = k));

  /* ---------- Zonani qurish ---------- */
  QM.buildLevel = function (z) {
    const info = QM.zoneInfo(z), r = QM.seeded(info.seed), R = (a, b) => a + r() * (b - a);
    const def = Object.assign({}, info, { theme: QM.THEMES[info.theme] });
    const width = info.width, hasArena = info.kind !== 'run', arena = width - W;
    const runEnd = hasArena ? arena : width - 260;
    const solids = [], plats = [], spawns = [];

    // Yer bo'laklari va jarliklar (osmon orollarida jarliklar ko'proq)
    let start = 0, x = R(700, 900);
    const pits = [], gapK = info.theme === 'sky' ? 0.7 : 1;
    while (x < runEnd - 350) {
      const pw = R(info.pit[0], info.pit[1]);
      solids.push({ x: start, y: GY, w: x - start, h: 300 });
      pits.push([x, x + pw]);
      start = x + pw; x = start + R(520, 900) * gapK;
    }
    solids.push({ x: start, y: GY, w: width - start, h: 300 });

    pits.forEach(([a, b], i) => { if (i % 2 === 0 || info.theme === 'sky') plats.push({ x: (a + b) / 2 - 55, y: R(350, 372), w: 110, h: 16 }); });
    for (let px = 500; px < runEnd - 300; px += R(300, 520)) {
      if (pits.some(([a, b]) => px > a - 160 && px < b + 60)) continue;
      const w = R(110, 170), y = R(345, 375);
      plats.push({ x: px, y, w, h: 16 });
      if (r() < 0.45) plats.push({ x: px + R(60, 140), y: y - R(85, 100), w: R(100, 140), h: 16, coins: true });
    }
    for (let bx = 900; bx < runEnd - 400; bx += R(700, 1100)) {
      if (pits.some(([a, b]) => bx > a - 120 && bx < b + 120)) continue;
      const h = R(36, 56);
      solids.push({ x: bx, y: GY - h, w: R(50, 80), h: h + 1, block: true });
    }

    // Dushmanlar
    const types = Object.entries(info.types), total = types.reduce((s, [, w]) => s + w, 0);
    const pick = () => { let v = r() * total; for (const [t, w] of types) { if ((v -= w) < 0) return t; } return types[0][0]; };
    const flyers = { korshapalak: 1, arvoh: 1 };
    for (let ex = 620; ex < runEnd - 150; ex += R(info.gap[0], info.gap[1])) {
      if (pits.some(([a, b]) => ex > a - 40 && ex < b + 40)) continue;
      const type = pick();
      spawns.push({ type, x: ex, y: flyers[type] ? R(230, 300) : null, elite: r() < info.eliteCh });
      if (info.wIdx >= 1 && r() < 0.18 + info.wIdx * 0.03) spawns.push({ type: r() < 0.5 ? 'soya' : 'zqilich', x: ex + 60, y: null }); // guruh bo'lib hujum
    }
    // Kamida 5 ta dushman bo'lsin (jarliklar ko'p bo'lgan zonalar uchun)
    for (let tries = 0; spawns.length < 5 && tries < 60; tries++) {
      const ex = R(500, runEnd - 120);
      if (pits.some(([a, b]) => ex > a - 40 && ex < b + 40)) continue;
      spawns.push({ type: pick(), x: ex, y: null });
    }
    spawns.forEach(sp => { if (flyers[sp.type] && sp.y == null) sp.y = R(230, 300); });
    const coins = [];
    plats.forEach(p => { if (p.coins) for (let i = 0; i < 3; i++) coins.push({ x: p.x + 20 + i * ((p.w - 40) / 2), y: p.y - 28 }); });

    const decor = [];
    for (let dx = -100; dx < width * 0.6 + W; dx += R(60, 140)) decor.push({ x: dx, h: R(80, 220), w: R(30, 70), v: r() });
    const near = [];
    for (let dx = 0; dx < width; dx += R(90, 220)) near.push({ x: dx, h: R(20, 60), v: r() });

    return {
      def, info, idx: z, z, width, arena, runEnd, hasArena, solids, plats, spawns, coins, pits, decor, near,
      minX: 0, maxX: width, destroyT: 0,
      ridgeFar: QM.makeRidge(info.seed + 1, width * 0.15 + W + 100, 300, 70, 30),
      ridgeMid: QM.makeRidge(info.seed + 2, width * 0.3 + W + 100, 350, 50, 24),
      stars: Array.from({ length: 80 }, () => [R(0, W), R(0, 260), R(0.5, 1.6), R(0, 6)]),
    };
  };

  /* ---------- Fizika ---------- */
  QM.moveBody = function (b, dt, lv, noGrav) {
    if (!noGrav) b.vy = Math.min(b.vy + QM.GRAV * dt, 1100);
    b.hitWall = false;
    b.x += b.vx * dt;
    for (const s of lv.solids) {
      if (QM.overlap(b, s)) {
        if (b.vx > 0) b.x = s.x - b.w; else if (b.vx < 0) b.x = s.x + s.w;
        b.vx = 0; b.hitWall = true;
      }
    }
    if (b.x < lv.minX) { b.x = lv.minX; b.vx = 0; b.hitWall = true; }
    if (b.x + b.w > lv.maxX) { b.x = lv.maxX - b.w; b.vx = 0; b.hitWall = true; }
    const prevBottom = b.y + b.h;
    b.y += b.vy * dt; b.onGround = false; b.onPlat = false;
    for (const s of lv.solids) {
      if (QM.overlap(b, s)) {
        if (b.vy > 0) { b.y = s.y - b.h; b.vy = 0; b.onGround = true; }
        else if (b.vy < 0) { b.y = s.y + s.h; b.vy = 0; }
      }
    }
    if (b.vy >= 0 && !b.dropThrough) {
      for (const p of lv.plats) {
        if (b.x + b.w > p.x && b.x < p.x + p.w && prevBottom <= p.y + 2 && b.y + b.h >= p.y) {
          b.y = p.y - b.h; b.vy = 0; b.onGround = true; b.onPlat = true;
        }
      }
    }
  };
  QM.groundAt = function (lv, x, y) {
    for (const s of lv.solids) if (x > s.x && x < s.x + s.w && y >= s.y - 2 && y <= s.y + 12) return true;
    for (const p of lv.plats) if (x > p.x && x < p.x + p.w && y >= p.y - 2 && y <= p.y + 8) return true;
    return false;
  };

  /* ---------- Fon ---------- */
  QM.drawLevelBack = function (ctx, lv, cam, t) {
    const th = lv.def.theme, key = th.key, dT = lv.destroyT;
    const g = ctx.createLinearGradient(0, 0, 0, 540);
    g.addColorStop(0, th.sky[0]); g.addColorStop(0.6, th.sky[1]); g.addColorStop(1, th.sky[2]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 540);
    if (key !== 'fire' && key !== 'desert' && key !== 'sky') {
      ctx.fillStyle = '#fff';
      for (const [x, y, s, p] of lv.stars) { ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 0.8 + p)); ctx.fillRect((x - cam.x * 0.02 + W) % W, y, s, s); }
      ctx.globalAlpha = 1;
    }
    // Oy / quyosh / sehrgar ko'zi
    const mx = 720 - cam.x * 0.03;
    const orbGlow = { dark: 'rgba(255,60,80,0.35)', fire: 'rgba(255,150,60,0.4)', desert: 'rgba(255,230,150,0.5)', sky: 'rgba(255,255,230,0.6)', void: 'rgba(90,255,120,0.3)', prison: 'rgba(180,90,255,0.35)', crystal: 'rgba(255,170,255,0.35)' }[key] || 'rgba(200,240,255,0.25)';
    QM.glow(ctx, mx, 110, 160, orbGlow);
    if (key === 'void') { // qora quyosh
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(mx, 110, 40, 0, TAU); ctx.fill();
      ctx.strokeStyle = th.orb; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(mx, 110, 41 + Math.sin(t * 2) * 1.5, 0, TAU); ctx.stroke();
    } else { ctx.fillStyle = th.orb; ctx.beginPath(); ctx.arc(mx, 110, key === 'fire' || key === 'desert' ? 46 : 34, 0, TAU); ctx.fill(); }

    ctx.save(); ctx.translate(-cam.x * 0.15, 0);
    if (key === 'sky') drawClouds(ctx, lv, t, 0.15, 'rgba(255,255,255,0.55)', 300);
    else QM.drawRidge(ctx, lv.ridgeFar, th.far, 600);
    if (key === 'fire') {
      [400, 1100].forEach(vx => {
        ctx.fillStyle = th.far; ctx.beginPath(); ctx.moveTo(vx - 200, 400); ctx.lineTo(vx - 30, 200); ctx.lineTo(vx + 30, 200); ctx.lineTo(vx + 200, 400); ctx.fill();
        QM.glow(ctx, vx, 200, 80 + Math.sin(t * 3) * 10, 'rgba(255,110,30,0.6)');
      });
    }
    if (key === 'desert') { // uzoqdagi ehromlar
      [300, 900, 1500].forEach((vx, i) => {
        const h = 120 + i * 30; ctx.fillStyle = QM.dk(th.far, -0.1);
        ctx.beginPath(); ctx.moveTo(vx - h, 360); ctx.lineTo(vx, 360 - h); ctx.lineTo(vx + h, 360); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.moveTo(vx, 360 - h); ctx.lineTo(vx + h, 360); ctx.lineTo(vx + h * 0.3, 360); ctx.fill();
      });
    }
    ctx.restore();
    ctx.save(); ctx.translate(-cam.x * 0.3, 0);
    if (key === 'sky') drawClouds(ctx, lv, t, 0.3, 'rgba(255,255,255,0.8)', 380);
    else QM.drawRidge(ctx, lv.ridgeMid, th.mid, 600);
    ctx.fillStyle = th.mid;
    let i = 0;
    for (const d of lv.decor) {
      i++;
      const sx = d.x - cam.x * 0.3;
      if (sx < -150 || sx > W + 150) continue;
      if (dT > 0) { // vayron bo'lish: binolar qulab tushadi
        const k = Math.max(0, dT - d.v * 1.6);
        if (k > 2.5) continue;
        ctx.save(); ctx.translate(d.x, 440 + k * k * 120); ctx.rotate((d.v - 0.5) * k * 0.9); ctx.translate(-d.x, -440);
        drawDecor(ctx, key, d.x, 440, d, t); ctx.restore();
        if (k > 0 && k < 2 && i % 3 === 0) QM.glow(ctx, d.x, 440 - d.h * 0.5, 50, 'rgba(255,220,140,0.5)');
      } else drawDecor(ctx, key, d.x, 440, d, t);
    }
    ctx.restore();
    const fg = ctx.createLinearGradient(0, 300, 0, 540);
    fg.addColorStop(0, `rgba(${th.fog},0)`); fg.addColorStop(1, `rgba(${th.fog},${key === 'swamp' ? 0.22 : 0.12})`);
    ctx.fillStyle = fg; ctx.fillRect(0, 300, W, 240);
  };

  function drawClouds(ctx, lv, t, par, col, base) {
    ctx.fillStyle = col;
    for (const d of lv.decor) {
      if (d.v > 0.55) continue;
      const x = d.x * 1.3 + Math.sin(t * 0.1 + d.v * 9) * 20, y = base - d.h * 0.4;
      ctx.beginPath();
      ctx.ellipse(x, y, d.w * 1.4, d.w * 0.45, 0, 0, TAU);
      ctx.ellipse(x - d.w * 0.7, y + 6, d.w * 0.8, d.w * 0.35, 0, 0, TAU);
      ctx.ellipse(x + d.w * 0.8, y + 4, d.w * 0.9, d.w * 0.38, 0, 0, TAU);
      ctx.fill();
    }
  }

  function drawDecor(ctx, key, x, base, d, t) {
    switch (key) {
      case 'forest':
        for (let i = 0; i < 4; i++) {
          const w = d.w * (1 - i * 0.18), y = base - d.h * (i / 4) - 10;
          ctx.beginPath(); ctx.moveTo(x - w / 2, y + 10); ctx.lineTo(x, y - d.h * 0.4); ctx.lineTo(x + w / 2, y + 10); ctx.fill();
        }
        ctx.fillRect(x - 3, base - 12, 6, 20); break;
      case 'ice':
        ctx.beginPath(); ctx.moveTo(x - d.w * 0.3, base); ctx.lineTo(x, base - d.h * 0.9); ctx.lineTo(x + d.w * 0.3, base); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x + 30 - d.w * 0.25, 0); ctx.lineTo(x + 30, d.h * 0.6 * d.v + 30); ctx.lineTo(x + 30 + d.w * 0.25, 0); ctx.fill(); break;
      case 'fire':
        ctx.beginPath(); ctx.moveTo(x - d.w * 0.5, base); ctx.lineTo(x - d.w * 0.2, base - d.h * 0.7); ctx.lineTo(x + 4, base - d.h); ctx.lineTo(x + d.w * 0.3, base - d.h * 0.5); ctx.lineTo(x + d.w * 0.5, base); ctx.fill(); break;
      case 'desert': // qum tepaliklari va kaktuslar
        ctx.beginPath(); ctx.moveTo(x - d.w * 1.6, base); ctx.quadraticCurveTo(x, base - d.h * 0.45, x + d.w * 1.6, base); ctx.fill();
        if (d.v > 0.6) {
          ctx.save(); ctx.strokeStyle = ctx.fillStyle; ctx.lineCap = 'round'; ctx.lineWidth = 9;
          ctx.beginPath(); ctx.moveTo(x, base - d.h * 0.2); ctx.lineTo(x, base - d.h * 0.2 - 60); ctx.stroke();
          ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, base - d.h * 0.2 - 25); ctx.quadraticCurveTo(x - 18, base - d.h * 0.2 - 25, x - 18, base - d.h * 0.2 - 45); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x, base - d.h * 0.2 - 35); ctx.quadraticCurveTo(x + 15, base - d.h * 0.2 - 35, x + 15, base - d.h * 0.2 - 52); ctx.stroke();
          ctx.restore();
        }
        break;
      case 'swamp': { // qurigan daraxtlar, osilgan mox
        ctx.save(); ctx.strokeStyle = ctx.fillStyle; ctx.lineCap = 'round';
        const h = d.h * 0.9;
        ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, base); ctx.quadraticCurveTo(x + d.v * 20 - 10, base - h * 0.5, x + (d.v - 0.5) * 30, base - h); ctx.stroke();
        ctx.lineWidth = 3;
        for (let i = 0; i < 3; i++) {
          const yy = base - h * (0.45 + i * 0.18), s = i % 2 ? 1 : -1;
          ctx.beginPath(); ctx.moveTo(x + (d.v - 0.5) * 15, yy); ctx.quadraticCurveTo(x + s * 25, yy - 15, x + s * (35 + i * 6), yy - 5); ctx.stroke();
        }
        ctx.globalAlpha = 0.5; ctx.lineWidth = 1.2;
        for (let i = 0; i < 4; i++) { const mx = x - 20 + i * 13; ctx.beginPath(); ctx.moveTo(mx, base - h * 0.62); ctx.quadraticCurveTo(mx + Math.sin(t + i) * 3, base - h * 0.5, mx, base - h * 0.4 + i * 4); ctx.stroke(); }
        ctx.restore(); break;
      }
      case 'sky': // kichik uchar orollar
        if (d.v > 0.55) {
          const y = base - d.h * 0.9 + Math.sin(t * 0.7 + d.v * 10) * 6;
          ctx.save(); ctx.fillStyle = '#7a8a9a';
          ctx.beginPath(); ctx.moveTo(x - d.w, y); ctx.quadraticCurveTo(x, y + d.w * 1.4, x + d.w, y); ctx.fill();
          ctx.fillStyle = '#c8e8c0'; ctx.fillRect(x - d.w, y - 4, d.w * 2, 5);
          ctx.restore();
        }
        break;
      case 'crystal': { // nur sochayotgan kristallar
        const h = d.h, w = d.w * 0.35;
        for (let i = -1; i <= 1; i++) {
          const hh = h * (i ? 0.6 : 1), xx = x + i * w * 1.1, lean = i * 0.25;
          ctx.beginPath(); ctx.moveTo(xx - w * 0.5, base); ctx.lineTo(xx - w * 0.45 + lean * hh * 0.3, base - hh * 0.85); ctx.lineTo(xx + lean * hh * 0.35, base - hh);
          ctx.lineTo(xx + w * 0.45 + lean * hh * 0.3, base - hh * 0.85); ctx.lineTo(xx + w * 0.5, base); ctx.fill();
        }
        if (d.v > 0.5) QM.glow(ctx, x, base - h * 0.6, 40 + Math.sin(t * 2 + d.v * 9) * 8, 'rgba(220,150,255,0.35)');
        break;
      }
      case 'ruins': // singan ustunlar va arkalar
        if (d.v < 0.5) {
          const h = d.h * (0.4 + d.v), w = 18;
          ctx.fillRect(x - w / 2, base - h, w, h); ctx.fillRect(x - w / 2 - 5, base - h - 6, w + 10, 6);
          ctx.beginPath(); ctx.moveTo(x - w / 2, base - h); ctx.lineTo(x - 2, base - h - 10); ctx.lineTo(x + w / 2, base - h - 3); ctx.fill();
        } else {
          const h = d.h * 0.8, w = d.w * 1.2;
          ctx.fillRect(x - w, base - h, 14, h); ctx.fillRect(x + w - 14, base - h, 14, h);
          ctx.beginPath(); ctx.moveTo(x - w, base - h); ctx.quadraticCurveTo(x, base - h - w * 0.9, x + w, base - h); ctx.lineTo(x + w - 14, base - h); ctx.quadraticCurveTo(x, base - h - w * 0.6, x - w + 14, base - h); ctx.fill();
        }
        break;
      case 'void': { // uchib yuruvchi siniq toshlar
        const y = base - d.h - 40 + Math.sin(t * 0.8 + d.v * 7) * 12;
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.2 * (d.v - 0.5));
        ctx.beginPath(); ctx.moveTo(-d.w * 0.5, 0); ctx.lineTo(-d.w * 0.2, -d.w * 0.4); ctx.lineTo(d.w * 0.4, -d.w * 0.2); ctx.lineTo(d.w * 0.5, d.w * 0.2); ctx.lineTo(0, d.w * 0.6); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(90,255,140,0.35)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.restore(); break;
      }
      case 'dark': case 'prison': {
        const w = d.w * 0.7, h = d.h * 1.1;
        ctx.fillRect(x - w / 2, base - h, w, h);
        for (let i = 0; i < 3; i++) ctx.fillRect(x - w / 2 + i * (w / 2.5), base - h - 10, w / 5, 10);
        if (d.v > 0.4) {
          ctx.save(); ctx.fillStyle = key === 'prison' ? `rgba(190,120,255,${0.4 + 0.3 * Math.sin(t * 2 + d.v * 9)})` : `rgba(255,80,120,${0.5 + 0.3 * Math.sin(t * 2 + d.v * 9)})`;
          ctx.fillRect(x - 5, base - h * 0.7, 10, 14);
          if (key === 'prison') { ctx.fillStyle = 'rgba(0,0,0,0.8)'; for (let b = 0; b < 3; b++) ctx.fillRect(x - 4 + b * 3.5, base - h * 0.7, 1.2, 14); } // panjara
          ctx.restore();
        }
        break;
      }
    }
  }

  /** Yer, platformalar */
  QM.drawLevelWorld = function (ctx, lv, cam, t) {
    const th = lv.def.theme, key = th.key, x0 = cam.x - 50, x1 = cam.x + W + 50;
    if (key === 'fire' || key === 'swamp') {
      const lg = ctx.createLinearGradient(0, 490, 0, 540);
      if (key === 'fire') { lg.addColorStop(0, '#ffb03a'); lg.addColorStop(1, '#a8200a'); } else { lg.addColorStop(0, '#4a7a2a'); lg.addColorStop(1, '#0a200a'); }
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x0, 540);
      for (let x = x0; x <= x1; x += 20) ctx.lineTo(x, 505 + Math.sin(x * 0.03 + t * 3) * 5);
      ctx.lineTo(x1, 540); ctx.fill();
    }
    if (key === 'sky') { ctx.fillStyle = 'rgba(255,255,255,0.7)'; for (let x = Math.floor(x0 / 90) * 90; x < x1; x += 90) { ctx.beginPath(); ctx.ellipse(x, 530 + Math.sin(x + t) * 4, 70, 22, 0, 0, TAU); ctx.fill(); } }
    for (const s of lv.solids) {
      if (s.x > x1 || s.x + s.w < x0) continue;
      const g = ctx.createLinearGradient(0, s.y, 0, s.y + 120);
      g.addColorStop(0, th.ground); g.addColorStop(1, key === 'sky' ? '#2a3a4a' : '#050405');
      ctx.fillStyle = g; QM.rr(ctx, s.x, s.y, s.w, s.h, s.block ? 4 : 2); ctx.fill();
      ctx.fillStyle = th.top; ctx.fillRect(s.x, s.y, s.w, 6);
      ctx.fillStyle = th.top;
      const from = Math.max(s.x, x0), to = Math.min(s.x + s.w, x1);
      for (let x = Math.ceil(from / 14) * 14; x < to - 4; x += 14) {
        const h = 3 + Math.abs(Math.sin(x * 12.9898)) * 5;
        if (key === 'forest' || key === 'swamp') ctx.fillRect(x, s.y - h + 3, 2, h);
        else if (key === 'ice') { ctx.beginPath(); ctx.moveTo(x, s.y + 5); ctx.lineTo(x + 3, s.y + 5 + h * 1.4); ctx.lineTo(x + 6, s.y + 5); ctx.fill(); }
        else if (key === 'fire' && Math.sin(x) > 0.6) { ctx.save(); ctx.fillStyle = `rgba(255,120,30,${0.5 + 0.4 * Math.sin(t * 4 + x)})`; ctx.fillRect(x, s.y + 12 + (x % 30), 8, 2); ctx.restore(); }
        else if (key === 'crystal' && Math.sin(x * 3.1) > 0.5) { ctx.beginPath(); ctx.moveTo(x, s.y + 1); ctx.lineTo(x + 2, s.y - h * 1.6); ctx.lineTo(x + 4, s.y + 1); ctx.fill(); }
        else if (key === 'desert') { ctx.save(); ctx.fillStyle = 'rgba(120,80,30,0.35)'; ctx.fillRect(x, s.y + 14 + (x % 28), 9, 1.5); ctx.restore(); }
        else if (key === 'dark' || key === 'ruins' || key === 'prison' || key === 'void') { ctx.save(); ctx.fillStyle = key === 'void' ? 'rgba(90,255,140,0.12)' : 'rgba(0,0,0,0.35)'; ctx.fillRect(x, s.y + 16 + ((x / 14) % 2) * 18, 13, 1.5); ctx.restore(); }
      }
      // Vayron bo'lish paytida yer yorilib, ichidan nur chiqadi
      if (lv.destroyT > 0) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,220,140,${Math.min(1, lv.destroyT * 0.5)})`; ctx.lineWidth = 2;
        for (let x = Math.ceil(from / 70) * 70; x < to; x += 70) {
          ctx.beginPath(); ctx.moveTo(x, s.y); ctx.lineTo(x + 8, s.y + 20); ctx.lineTo(x - 4, s.y + 40); ctx.lineTo(x + 10, s.y + 70); ctx.stroke();
        }
        ctx.restore();
      }
    }
    for (const p of lv.plats) {
      if (p.x > x1 || p.x + p.w < x0) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(p.x + 6, p.y + p.h, p.w - 12, 6);
      ctx.fillStyle = th.plat; QM.rr(ctx, p.x, p.y, p.w, p.h, 5); ctx.fill();
      ctx.fillStyle = th.platTop; QM.rr(ctx, p.x, p.y, p.w, 5, 3); ctx.fill();
    }
  };

  QM.drawLevelFore = function (ctx, lv, cam, t) {
    const th = lv.def.theme, key = th.key;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const sp = key === 'ice' ? 40 : key === 'fire' ? -50 : key === 'desert' ? 8 : key === 'void' ? -20 : 15;
      const x = ((i * 137.5 + t * (10 + i % 5 * 6) * (key === 'desert' ? 6 : 1) - cam.x * 0.8) % W + W) % W;
      const y = ((i * 83.1 + t * sp) % 540 + 540) % 540;
      const a = 0.25 + 0.25 * Math.sin(t * 2 + i);
      ctx.fillStyle = th.part; ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(x, y, key === 'ice' ? 1.6 : 1.8, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };
})(window.QM);
