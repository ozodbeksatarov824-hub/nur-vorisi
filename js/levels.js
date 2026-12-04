'use strict';
/* =========================================================
   Qudrat merosi — Bosqichlar: ma'lumotlar, generatsiya,
   fizika (to'qnashuv) va bosqich fonini chizish.
   ========================================================= */
(function (QM) {
  const GY = 460, W = 960, TAU = Math.PI * 2;
  QM.GY = GY; QM.GRAV = 1850;

  /* ---------- Bosqichlar ro'yxati ---------- */
  QM.LEVELS = [
    {
      id: 1, name: 'Sirli o‘rmon', seed: 11, width: 4300, boss: 'qoriqchi',
      types: { soya: 3, korshapalak: 2, zqilich: 3, znayza: 2 }, gap: [260, 380], pit: [90, 120],
      story: 'Portal meni noma’lum o‘rmonga tashladi... Otamning qudrati menda uyg‘onishi kerak.',
      theme: { key: 'forest', sky: ['#040b14', '#10303a', '#2f5a4e'], orb: '#dff5e6', far: '#10283a', mid: '#0a1c1e', ground: '#1a2414', top: '#4e8a34', plat: '#3a2c1e', platTop: '#5e9a3e', fog: '160,230,190', part: '#c8ff8a' },
    },
    {
      id: 2, name: 'Muz g‘orlari', seed: 23, width: 4700, boss: 'muz',
      types: { soya: 1, korshapalak: 2, kamonchi: 1, zqilich: 2, znayza: 2, zkamon: 3, zsehr: 2 }, gap: [240, 360], pit: [95, 130],
      story: 'Sovuq g‘orlarda ham zulmat izlari bor. Men kuchayib boryapman.',
      theme: { key: 'ice', sky: ['#02070f', '#0b2236', '#1d4a63'], orb: '#cdeeff', far: '#0c2233', mid: '#0e2c40', ground: '#1b3346', top: '#cfeeff', plat: '#2a4a60', platTop: '#e2f6ff', fog: '170,220,255', part: '#ffffff' },
    },
    {
      id: 3, name: 'Olovli qoyalar', seed: 37, width: 5000, boss: 'olov',
      types: { korshapalak: 1, zqilich: 2, znayza: 2, zkamon: 2, zsehr: 2, zirhli: 2, zqilichE: 1, znayzaE: 1, zkatapulta: 1 }, gap: [230, 340], pit: [100, 135],
      story: 'Lava daryolari ortida Zulmat lordining qal’asi ko‘rinmoqda.',
      theme: { key: 'fire', sky: ['#120303', '#3a0a06', '#8a2a0a'], orb: '#ffb36b', far: '#2a0806', mid: '#1c0604', ground: '#24120c', top: '#7a3a1a', plat: '#3a1a10', platTop: '#a0461e', fog: '255,140,60', part: '#ffae4a' },
    },
    {
      id: 4, name: 'Zulmat qal’asi', seed: 53, width: 5300, boss: 'lord',
      types: { soya: 2, korshapalak: 1, zkamon: 1, zsehr: 2, zirhli: 1, zqilichE: 2, znayzaE: 2, zkamonE: 2, zkatapulta: 1 }, gap: [210, 320], pit: [100, 140],
      story: 'Mana u — otamga xiyonat qilgan zolim. Qasos vaqti keldi!',
      theme: { key: 'dark', sky: ['#05020a', '#1a0a26', '#3a1036'], orb: '#ff4a5a', far: '#140a1c', mid: '#0e0614', ground: '#1a1420', top: '#4a3a5a', plat: '#2a2032', platTop: '#6a5a7a', fog: '180,90,220', part: '#c77dff' },
    },
  ];

  /* ---------- Bosqichni qurish (seed asosida generatsiya) ---------- */
  QM.buildLevel = function (idx) {
    const def = QM.LEVELS[idx], r = QM.seeded(def.seed), R = (a, b) => a + r() * (b - a);
    const width = def.width, arena = width - W;
    const solids = [], plats = [], spawns = [];

    // Yer bo'laklari va jarliklar
    let start = 0, x = R(750, 950);
    const pits = [];
    while (x < arena - 350) {
      const pw = R(def.pit[0], def.pit[1]);
      solids.push({ x: start, y: GY, w: x - start, h: 300 });
      pits.push([x, x + pw]);
      start = x + pw; x = start + R(520, 900);
    }
    solids.push({ x: start, y: GY, w: width - start, h: 300 });

    // Jarlik ustidagi yordamchi platformalar
    pits.forEach(([a, b], i) => { if (i % 2 === 0) plats.push({ x: (a + b) / 2 - 55, y: R(350, 372), w: 110, h: 16 }); });
    // Tasodifiy platformalar (ba'zan ikki qavatli)
    for (let px = 500; px < arena - 300; px += R(300, 520)) {
      if (pits.some(([a, b]) => px > a - 160 && px < b + 60)) continue;
      const w = R(110, 170), y = R(345, 375);
      plats.push({ x: px, y, w, h: 16 });
      if (r() < 0.45) plats.push({ x: px + R(60, 140), y: y - R(85, 100), w: R(100, 140), h: 16, coins: true });
    }
    // To'siq bloklar (sakrab o'tish uchun)
    for (let bx = 900; bx < arena - 400; bx += R(700, 1100)) {
      if (pits.some(([a, b]) => bx > a - 120 && bx < b + 120)) continue;
      const h = R(36, 56);
      solids.push({ x: bx, y: GY - h, w: R(50, 80), h: h + 1, block: true });
    }

    // Dushmanlar
    const types = Object.entries(def.types), total = types.reduce((s, [, w]) => s + w, 0);
    const pick = () => { let v = r() * total; for (const [t, w] of types) { if ((v -= w) < 0) return t; } return types[0][0]; };
    for (let ex = 620; ex < arena - 150; ex += R(def.gap[0], def.gap[1])) {
      if (pits.some(([a, b]) => ex > a - 40 && ex < b + 40)) continue;
      const type = pick();
      spawns.push({ type, x: ex, y: type === 'korshapalak' ? R(230, 300) : null });
      if (def.id >= 3 && r() < 0.3) spawns.push({ type: 'soya', x: ex + 60, y: null }); // guruh bo'lib hujum
    }
    // Platformalar ustidagi oltinlar
    const coins = [];
    plats.forEach(p => { if (p.coins) for (let i = 0; i < 3; i++) coins.push({ x: p.x + 20 + i * ((p.w - 40) / 2), y: p.y - 28 }); });

    // Dekor (fon siluetlari)
    const decor = [];
    for (let dx = -100; dx < width * 0.6 + W; dx += R(60, 140)) decor.push({ x: dx, h: R(80, 220), w: R(30, 70), v: r() });
    const near = [];
    for (let dx = 0; dx < width; dx += R(90, 220)) near.push({ x: dx, h: R(20, 60), v: r() });

    return {
      def, idx, width, arena, solids, plats, spawns, coins, pits, decor, near,
      minX: 0, maxX: width,
      ridgeFar: QM.makeRidge(def.seed + 1, width * 0.15 + W + 100, 300, 70, 30),
      ridgeMid: QM.makeRidge(def.seed + 2, width * 0.3 + W + 100, 350, 50, 24),
      stars: Array.from({ length: 80 }, () => [R(0, W), R(0, 260), R(0.5, 1.6), R(0, 6)]),
    };
  };

  /* ---------- Fizika: tana harakati va to'qnashuvlar ---------- */
  QM.moveBody = function (b, dt, lv, noGrav) {
    if (!noGrav) b.vy = Math.min(b.vy + QM.GRAV * dt, 1100);
    b.hitWall = false;
    // Gorizontal
    b.x += b.vx * dt;
    for (const s of lv.solids) {
      if (QM.overlap(b, s)) {
        if (b.vx > 0) b.x = s.x - b.w; else if (b.vx < 0) b.x = s.x + s.w;
        b.vx = 0; b.hitWall = true;
      }
    }
    if (b.x < lv.minX) { b.x = lv.minX; b.vx = 0; b.hitWall = true; }
    if (b.x + b.w > lv.maxX) { b.x = lv.maxX - b.w; b.vx = 0; b.hitWall = true; }
    // Vertikal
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
  /** (x, y) nuqta ostida yer bormi? (dushmanlar jarlikka tushmasligi uchun) */
  QM.groundAt = function (lv, x, y) {
    for (const s of lv.solids) if (x > s.x && x < s.x + s.w && y >= s.y - 2 && y <= s.y + 12) return true;
    for (const p of lv.plats) if (x > p.x && x < p.x + p.w && y >= p.y - 2 && y <= p.y + 8) return true;
    return false;
  };

  /* ---------- Fonni chizish ---------- */
  QM.drawLevelBack = function (ctx, lv, cam, t) {
    const th = lv.def.theme;
    const g = ctx.createLinearGradient(0, 0, 0, 540);
    g.addColorStop(0, th.sky[0]); g.addColorStop(0.6, th.sky[1]); g.addColorStop(1, th.sky[2]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 540);
    // Yulduzlar
    if (th.key !== 'fire') {
      ctx.fillStyle = '#fff';
      for (const [x, y, s, p] of lv.stars) { ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 0.8 + p)); ctx.fillRect((x - cam.x * 0.02 + W) % W, y, s, s); }
      ctx.globalAlpha = 1;
    }
    // Oy / quyosh
    const mx = 720 - cam.x * 0.03;
    QM.glow(ctx, mx, 110, 160, th.key === 'dark' ? 'rgba(255,60,80,0.35)' : th.key === 'fire' ? 'rgba(255,150,60,0.4)' : 'rgba(200,240,255,0.25)');
    ctx.fillStyle = th.orb; ctx.beginPath(); ctx.arc(mx, 110, th.key === 'fire' ? 46 : 34, 0, TAU); ctx.fill();

    // Uzoq tog'lar
    ctx.save(); ctx.translate(-cam.x * 0.15, 0); QM.drawRidge(ctx, lv.ridgeFar, th.far, 600);
    if (th.key === 'fire') { // vulqonlar
      [400, 1100].forEach(vx => {
        ctx.fillStyle = th.far; ctx.beginPath(); ctx.moveTo(vx - 200, 400); ctx.lineTo(vx - 30, 200); ctx.lineTo(vx + 30, 200); ctx.lineTo(vx + 200, 400); ctx.fill();
        QM.glow(ctx, vx, 200, 80 + Math.sin(t * 3) * 10, 'rgba(255,110,30,0.6)');
      });
    }
    ctx.restore();
    // O'rta qatlam: tema siluetlari
    ctx.save(); ctx.translate(-cam.x * 0.3, 0);
    QM.drawRidge(ctx, lv.ridgeMid, th.mid, 600);
    ctx.fillStyle = th.mid;
    for (const d of lv.decor) {
      const sx = d.x - cam.x * 0.3;
      if (sx < -150 || sx > W + 150) continue; // ekrandan tashqaridagilarni chizmaymiz
      drawDecor(ctx, th.key, d.x, 440, d, t);
    }
    ctx.restore();
    // Tuman
    const fg = ctx.createLinearGradient(0, 300, 0, 540);
    fg.addColorStop(0, `rgba(${th.fog},0)`); fg.addColorStop(1, `rgba(${th.fog},0.12)`);
    ctx.fillStyle = fg; ctx.fillRect(0, 300, W, 240);
  };

  function drawDecor(ctx, key, x, base, d, t) {
    switch (key) {
      case 'forest': // qarag'ay daraxtlari
        for (let i = 0; i < 4; i++) {
          const w = d.w * (1 - i * 0.18), y = base - d.h * (i / 4) - 10;
          ctx.beginPath(); ctx.moveTo(x - w / 2, y + 10); ctx.lineTo(x, y - d.h * 0.4); ctx.lineTo(x + w / 2, y + 10); ctx.fill();
        }
        ctx.fillRect(x - 3, base - 12, 6, 20); break;
      case 'ice': // muz kristallari va stalaktitlar
        ctx.beginPath(); ctx.moveTo(x - d.w * 0.3, base); ctx.lineTo(x, base - d.h * 0.9); ctx.lineTo(x + d.w * 0.3, base); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x + 30 - d.w * 0.25, 0); ctx.lineTo(x + 30, d.h * 0.6 * d.v + 30); ctx.lineTo(x + 30 + d.w * 0.25, 0); ctx.fill(); break;
      case 'fire': // qirrali qoyalar
        ctx.beginPath(); ctx.moveTo(x - d.w * 0.5, base); ctx.lineTo(x - d.w * 0.2, base - d.h * 0.7); ctx.lineTo(x + 4, base - d.h); ctx.lineTo(x + d.w * 0.3, base - d.h * 0.5); ctx.lineTo(x + d.w * 0.5, base); ctx.fill(); break;
      case 'dark': { // qal'a minoralari, derazalarida nur
        const w = d.w * 0.7, h = d.h * 1.1;
        ctx.fillRect(x - w / 2, base - h, w, h);
        for (let i = 0; i < 3; i++) ctx.fillRect(x - w / 2 + i * (w / 2.5), base - h - 10, w / 5, 10);
        if (d.v > 0.4) { ctx.save(); ctx.fillStyle = `rgba(255,80,120,${0.5 + 0.3 * Math.sin(t * 2 + d.v * 9)})`; ctx.fillRect(x - 3, base - h * 0.7, 6, 10); ctx.restore(); }
        break;
      }
    }
  }

  /** Yer, platformalar, lava — dunyo koordinatalarida (kamera qo'llangan) */
  QM.drawLevelWorld = function (ctx, lv, cam, t) {
    const th = lv.def.theme, x0 = cam.x - 50, x1 = cam.x + W + 50;
    // Lava yoki tubsiz jarlik nuri
    if (th.key === 'fire') {
      const lg = ctx.createLinearGradient(0, 490, 0, 540); lg.addColorStop(0, '#ffb03a'); lg.addColorStop(1, '#a8200a');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(x0, 540);
      for (let x = x0; x <= x1; x += 20) ctx.lineTo(x, 505 + Math.sin(x * 0.03 + t * 3) * 5);
      ctx.lineTo(x1, 540); ctx.fill();
    }
    // Yer bloklari
    for (const s of lv.solids) {
      if (s.x > x1 || s.x + s.w < x0) continue;
      const g = ctx.createLinearGradient(0, s.y, 0, s.y + 120);
      g.addColorStop(0, th.ground); g.addColorStop(1, '#050405');
      ctx.fillStyle = g; QM.rr(ctx, s.x, s.y, s.w, s.h, s.block ? 4 : 2); ctx.fill();
      ctx.fillStyle = th.top; ctx.fillRect(s.x, s.y, s.w, 6);
      // Tema bo'yicha qirra detallari
      ctx.fillStyle = th.top;
      const from = Math.max(s.x, x0), to = Math.min(s.x + s.w, x1);
      for (let x = Math.ceil(from / 14) * 14; x < to - 4; x += 14) {
        const h = 3 + Math.abs(Math.sin(x * 12.9898)) * 5;
        if (th.key === 'forest') ctx.fillRect(x, s.y - h + 3, 2, h);
        else if (th.key === 'ice') { ctx.beginPath(); ctx.moveTo(x, s.y + 5); ctx.lineTo(x + 3, s.y + 5 + h * 1.4); ctx.lineTo(x + 6, s.y + 5); ctx.fill(); }
        else if (th.key === 'fire' && Math.sin(x) > 0.6) { ctx.save(); ctx.fillStyle = `rgba(255,120,30,${0.5 + 0.4 * Math.sin(t * 4 + x)})`; ctx.fillRect(x, s.y + 12 + (x % 30), 8, 2); ctx.restore(); }
        else if (th.key === 'dark') { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x, s.y + 16 + ((x / 14) % 2) * 18, 13, 1.5); ctx.restore(); }
      }
    }
    // Uchuvchi platformalar
    for (const p of lv.plats) {
      if (p.x > x1 || p.x + p.w < x0) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(p.x + 6, p.y + p.h, p.w - 12, 6);
      ctx.fillStyle = th.plat; QM.rr(ctx, p.x, p.y, p.w, p.h, 5); ctx.fill();
      ctx.fillStyle = th.platTop; QM.rr(ctx, p.x, p.y, p.w, 5, 3); ctx.fill();
    }
  };

  /** Old plandagi tuman va zarrachalar effekti */
  QM.drawLevelFore = function (ctx, lv, cam, t) {
    const th = lv.def.theme;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const sp = th.key === 'ice' ? 40 : th.key === 'fire' ? -50 : 15;
      const x = ((i * 137.5 + t * (10 + i % 5 * 6) - cam.x * 0.8) % W + W) % W;
      const y = ((i * 83.1 + t * sp) % 540 + 540) % 540;
      const a = 0.25 + 0.25 * Math.sin(t * 2 + i);
      ctx.fillStyle = th.part; ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(x, y, th.key === 'ice' ? 1.6 : 1.8, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };
})(window.QM);
