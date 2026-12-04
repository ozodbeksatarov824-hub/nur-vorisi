'use strict';
/* =========================================================
   Qudrat merosi — Asosiy o'yin sikli va holatlar boshqaruvi
   Holatlar: menu → intro → play ⇄ pause → shop / dead / win
   ========================================================= */
(function (QM) {
  const W = 960, H = 540, TAU = Math.PI * 2, A = QM.Audio, I = QM.Input, UI = QM.UI;
  const canvas = document.getElementById('c'), ctx = canvas.getContext('2d');

  const G = {
    state: 'menu', lv: null, player: null, enemies: [], boss: null, projs: [], pickups: [], texts: [], warnings: [],
    parts: new QM.Particles(1600), cam: { x: 0, y: 0 }, shake: 0, hitstop: 0, redFlash: 0, whiteFlash: 0,
    time: 0, snapshot: null, banners: [], exitPortal: null, arrival: null, kills: 0, bossTriggered: false, slowmo: 0,
  };
  QM.Game = G;

  /* ================= Holatlar ================= */
  G.toMenu = function () {
    G.state = 'menu'; UI.refreshMenu(); UI.show('scr-menu');
    UI.el('pauseBtn').classList.add('hidden'); UI.el('touch').classList.remove('play');
    A.startMusic('menu');
  };
  /** "Nur vorisi" kirish animatsiyasi (intro/ papkasi) butun ekranli oynada ochiladi */
  G.playIntro = function (then) {
    G.state = 'intro'; UI.hideAll(); A.stopMusic();
    const fr = document.createElement('iframe');
    fr.id = 'introFrame'; fr.src = 'intro/index.html?embed=1'; fr.allow = 'autoplay; fullscreen';
    document.body.appendChild(fr);
    const done = e => {
      if (e.data !== 'nv-intro-done') return;
      removeEventListener('message', done); fr.remove(); then();
    };
    addEventListener('message', done);
    fr.addEventListener('load', () => { try { fr.contentWindow.focus(); } catch (err) { /* boshqa manba */ } });
  };
  G.newGame = function () {
    const st = QM.defaultStats();
    G.playIntro(() => G.startStage(0, st));
  };
  G.continueGame = function () {
    const s = QM.Save.load(); if (!s) return;
    G.startStage(Math.min(s.stage, QM.LEVELS.length - 1), s);
  };

  /** Bosqichni boshlash */
  G.startStage = function (idx, stats) {
    stats = Object.assign(QM.defaultStats(), stats, { stage: idx });
    G.snapshot = JSON.parse(JSON.stringify(stats));
    QM.Save.save(stats);
    const lv = G.lv = QM.buildLevel(idx);
    G.player = new QM.Player(stats, 140, -80);
    G.player.frozen = 0.9;
    G.enemies = lv.spawns.map(s => new QM.Enemy(s.type, s.x, s.y, idx));
    G.pickups = lv.coins.map(c => ({ kind: 'coin', x: c.x, y: c.y, w: 12, h: 12, vx: 0, vy: 0, val: 3, fixed: true, t: Math.random() * 6 }));
    G.boss = null; G.projs = []; G.texts = []; G.warnings = []; G.banners = []; G.parts.list = [];
    G.exitPortal = null; G.bossTriggered = false; G.kills = 0; G.time = 0; G.cam.x = 0;
    G.arrival = { x: 151, y: 70, t: 0 }; // o'yinchi tushadigan portal
    G.shake = 0; G.redFlash = 0; G.whiteFlash = 0.8;
    G.state = 'play'; UI.hideAll(); I.reset();
    UI.el('pauseBtn').classList.remove('hidden'); UI.el('touch').classList.add('play');
    A.startMusic('game'); A.play('portal');
    G.banner(`${lv.def.id}-bosqich: ${lv.def.name}`, lv.def.story, '#ffd36b', 4);
  };
  G.retry = function () { G.startStage(G.snapshot.stage, G.snapshot); };
  G.togglePause = function () { if (G.state === 'play') G.pause(); else if (G.state === 'pause') G.resume(); };
  G.pause = function () { G.state = 'pause'; UI.show('scr-pause'); UI.el('saveMsg').textContent = ''; A.stopMusic(); };
  G.resume = function () { G.state = 'play'; UI.hideAll(); I.reset(); A.startMusic(G.boss && !G.boss.dead ? 'boss' : 'game'); };
  G.saveNow = function () {
    // Bosqich ichidagi holat emas, qahramon kuchi saqlanadi; o'yin shu bosqich boshidan davom etadi
    const st = Object.assign({}, G.player.st, { stage: G.lv.idx });
    const ok = QM.Save.save(st);
    UI.el('saveMsg').textContent = ok ? '✔ Saqlandi! (Davom ettirganda shu bosqich boshidan boshlanadi)' : 'Saqlab bo‘lmadi';
  };
  G.onPlayerDeath = function () {
    G.state = 'dying'; G.deathT = 1.4; A.stopMusic(); A.play('boom'); G.slowmo = 1.4;
    G.parts.burst(G.player.cx, G.player.cy, 60, { color: ['#ffd36b', '#ff4a4a', '#fff'], glow: 1, min: 60, max: 300, life: 1, size: 3 });
  };
  G.nextStage = function () {
    const st = G.pendingStats; G.startStage(st.stage, st);
  };

  /* ================= O'yin mexanikasi ================= */
  G.banner = function (title, sub, color, dur) { G.banners.push({ title, sub, color: color || '#ffd36b', t: 0, dur: dur || 2.6 }); };
  G.text = function (x, y, s, color, size) { G.texts.push({ x, y, s, color, size: size || 16, t: 0 }); };
  G.addProj = function (p) { G.projs.push(p); };

  function rollDmg(p, mult) {
    const critCh = 0.1 + (p.has('fury') ? 0.15 : 0), crit = Math.random() < critCh;
    return { dmg: Math.round(p.st.dmg * mult * QM.rand(0.9, 1.1) * (crit ? 1.8 : 1)), crit };
  }
  function hitFx(x, y, crit, color) {
    G.parts.burst(x, y, crit ? 22 : 12, { color: [color || '#fff3c0', '#ffffff', '#ffd36b'], glow: 1, shape: 'spark', min: 120, max: crit ? 520 : 360, life: 0.3, size: 3 });
    G.parts.add({ x, y, life: 0.18, size: 4, grow: crit ? 50 : 30, color: '#fff', shape: 'ring', glow: 1 });
  }
  function targets() { const t = G.enemies.filter(e => !e.dead); if (G.boss && !G.boss.dead) t.push(G.boss); return t; }

  /** O'yinchining qilich zarbasi */
  G.playerMelee = function (p) {
    const reach = p.combo === 3 ? 74 : 60;
    const hb = { x: p.face > 0 ? p.cx - 6 : p.cx - reach + 6, y: p.y - 12, w: reach, h: p.h + 16 };
    let hit = false;
    for (const e of targets()) {
      if (!QM.overlap(hb, e)) continue;
      const { dmg, crit } = rollDmg(p, p.combo === 3 ? 1.8 : 1);
      e.hurt(dmg, p.face * (p.combo === 3 ? 420 : 240), G);
      hitFx(e.cx - p.face * e.w * 0.3, p.y + 20, crit);
      G.text(e.cx, e.y - 4, crit ? dmg + '!' : '' + dmg, crit ? '#ffcf3a' : '#ffffff', crit ? 22 : 16);
      hit = true;
    }
    // Dushman o'qlarini qilich bilan qaytarish
    for (const pr of G.projs) {
      if (pr.from === 'enemy' && pr.kind !== 'wave' && QM.overlap(hb, { x: pr.x - pr.r, y: pr.y - pr.r, w: pr.r * 2, h: pr.r * 2 })) {
        pr.dead = true; hitFx(pr.x, pr.y, false, '#9fe4ff'); A.play('clash'); hit = true;
      }
    }
    if (hit) { G.hitstop = p.combo === 3 ? 0.09 : 0.05; G.shake = Math.max(G.shake, p.combo === 3 ? 9 : 5); A.play('hit'); }
  };
  /** Qudrat portlashi — atrofdagi hammaga zarba */
  G.playerBlast = function (p) {
    A.play('blast'); G.shake = 18; G.whiteFlash = 0.5; G.hitstop = 0.08;
    for (let i = 0; i < 3; i++) G.parts.add({ x: p.cx, y: p.cy, life: 0.5 + i * 0.15, size: 10, grow: 180 + i * 50, color: i === 1 ? '#fff' : '#ffd36b', shape: 'ring', glow: 1 });
    G.parts.burst(p.cx, p.cy, 80, { color: ['#ffd36b', '#fff3c0', '#ff9a3a'], glow: 1, min: 150, max: 600, life: 0.7, size: 4 });
    for (const e of targets()) {
      const d = Math.hypot(e.cx - p.cx, e.cy - p.cy);
      if (d < 210) {
        const { dmg, crit } = rollDmg(p, 3.6);
        e.hurt(dmg, Math.sign(e.cx - p.cx) * 520, G); hitFx(e.cx, e.cy, crit);
        G.text(e.cx, e.y - 4, dmg + (crit ? '!' : ''), '#ffcf3a', 22);
      }
    }
    G.projs.forEach(pr => { if (pr.from === 'enemy' && Math.hypot(pr.x - p.cx, pr.y - p.cy) < 210) pr.dead = true; });
  };
  /** Dushmanning yaqin zarbasi */
  G.enemyMelee = function (e, reach) {
    const p = G.player;
    const hb = { x: e.face > 0 ? e.cx : e.cx - reach, y: e.y, w: reach, h: e.h };
    if (QM.overlap(hb, p)) p.hurt(e.dmg, e.face, G);
    A.play('swing');
  };

  G.gainXp = function (n) {
    const st = G.player.st; st.xp += n;
    while (st.xp >= QM.xpNeed(st.lvl)) {
      st.xp -= QM.xpNeed(st.lvl); st.lvl++;
      st.maxHp += 12; st.maxEn += 6; st.dmg += 3;
      const p = G.player; p.hp = st.maxHp; p.en = st.maxEn;
      A.play('levelup'); G.whiteFlash = 0.3;
      for (let i = 0; i < 40; i++) G.parts.add({ x: p.cx + QM.rand(-20, 20), y: p.y + p.h, vx: QM.rand(-20, 20), vy: QM.rand(-300, -120), life: 1, size: 3, color: '#ffd36b', glow: 1 });
      const ab = QM.ABILITIES.find(a => a.lvl === st.lvl);
      if (ab) G.banner(`Yangi qobiliyat: ${ab.name}!`, `${ab.desc}. Otangning qudrati uyg‘onmoqda...`, '#7fe0ff', 3.5);
      else G.banner(`Daraja ${st.lvl}!`, 'Jon, energiya va kuch oshdi', '#ffd36b', 2.2);
    }
  };
  G.onEnemyDeath = function (e) {
    G.kills++; A.play('enemyDie'); G.shake = Math.max(G.shake, 4);
    G.parts.burst(e.cx, e.cy, 26, { color: ['#1a0c22', '#5a2a7a', e.tint.eye], min: 40, max: 260, life: 0.8, size: 5, grav: 300 });
    G.gainXp(e.xp); G.text(e.cx, e.y - 18, `+${e.xp} XP`, '#ffe48a', 14);
    const [a, b] = e.d.gold, gold = Math.round(QM.rand(a, b) * (1 + e.stage * 0.3)), n = Math.min(4, Math.ceil(gold / 3));
    for (let i = 0; i < n; i++) G.pickups.push({ kind: 'coin', x: e.cx, y: e.cy, w: 12, h: 12, vx: QM.rand(-120, 120), vy: QM.rand(-380, -220), val: Math.ceil(gold / n), t: 0 });
    if (Math.random() < 0.07) G.pickups.push({ kind: 'potion', x: e.cx, y: e.cy, w: 12, h: 16, vx: 0, vy: -300, t: 0 });
  };
  G.onBossDeath = function (b) {
    A.stopMusic(); A.play('boom'); A.play('blast'); G.shake = 26; G.whiteFlash = 1; G.slowmo = 1.6;
    for (let i = 0; i < 4; i++) G.parts.add({ x: b.cx, y: b.cy, life: 0.8 + i * 0.3, size: 10, grow: 300 + i * 100, color: i % 2 ? '#fff' : b.d.proj, shape: 'ring', glow: 1 });
    G.parts.burst(b.cx, b.cy, 160, { color: [b.d.proj, '#ffffff', '#ffd36b'], glow: 1, min: 100, max: 700, life: 1.4, size: 5 });
    G.enemies.forEach(e => { if (!e.dead) { e.dead = true; G.parts.burst(e.cx, e.cy, 15, { color: '#2a1030', min: 40, max: 160, life: 0.6 }); } });
    G.projs = G.projs.filter(p => p.from === 'player'); G.warnings = [];
    G.gainXp(b.d.xp);
    for (let i = 0; i < 10; i++) G.pickups.push({ kind: 'coin', x: b.cx, y: b.cy, w: 12, h: 12, vx: QM.rand(-260, 260), vy: QM.rand(-520, -260), val: Math.ceil(b.d.gold / 10), t: 0 });
    G.pickups.push({ kind: 'potion', x: b.cx, y: b.cy, w: 12, h: 16, vx: 40, vy: -400, t: 0 });
    const last = G.lv.idx === QM.LEVELS.length - 1;
    G.banner(last ? 'Zulmat lordi yengildi!' : 'G‘alaba!', last ? 'Otangning qasosi olindi...' : `${b.d.name} mag‘lub bo‘ldi`, '#ffd36b', 3.5);
    setTimeout(() => { if (G.lv && G.boss === b) { G.exitPortal = { x: G.lv.arena + 480, y: QM.GY - 80, r: 0, t: 0 }; G.lv.minX = 0; A.play('portal'); } }, 2200);
  };

  /** O'yinchi chiqish portaliga kirdi */
  function enterExit() {
    const p = G.player, st = Object.assign({}, p.st);
    A.play('portal'); A.stopMusic();
    if (G.lv.idx === QM.LEVELS.length - 1) {
      G.state = 'win'; QM.Save.clear();
      UI.el('winStats').textContent = `Yakuniy daraja: ${st.lvl} · Oltin: ${st.gold}`;
      UI.show('scr-win'); UI.el('pauseBtn').classList.add('hidden'); UI.el('touch').classList.remove('play');
      return;
    }
    st.stage = G.lv.idx + 1; G.pendingStats = st; QM.Save.save(st);
    G.state = 'shop'; UI.el('pauseBtn').classList.add('hidden'); UI.el('touch').classList.remove('play');
    UI.openShop(G, st, `${G.lv.def.id}-bosqich yakunlandi!`);
  }

  /* ================= Yangilash ================= */
  G.update = function (dt) {
    G.time += dt;
    const p = G.player, lv = G.lv;
    if (I.pressed.pause) { G.pause(); return; }

    p.update(dt, G, I);

    // Boss arenasi
    if (!G.bossTriggered && p.x > lv.arena + 120) {
      G.bossTriggered = true; lv.minX = lv.arena;
      G.boss = new QM.Boss(lv.def.boss, lv.arena + 760, lv);
      A.startMusic('boss'); A.play('roar'); G.shake = 14;
      G.banner(G.boss.d.name, lv.idx === 3 ? '«Otangdek sen ham yiqilasan, bola!»' : 'Boss jangi!', '#ff6a5a', 2.6);
      G.enemies.forEach(e => { if (!e.dead && e.x < lv.arena) e.dead = true; }); // arenadan tashqaridagilar
    }
    G.enemies.forEach(e => !e.dead && e.update(dt, G));
    G.enemies = G.enemies.filter(e => !e.dead);
    if (G.boss && !G.boss.dead) G.boss.update(dt, G);

    // Snaryadlar
    for (const pr of G.projs) {
      pr.life -= dt; if (pr.grav) pr.vy += pr.grav * dt;
      if (pr.home && pr.from === 'enemy' && pr.life > 2) { // sehrgar shari o'yinchiga burilib boradi
        const want = Math.atan2(p.cy - pr.y, p.cx - pr.x), cur = Math.atan2(pr.vy, pr.vx), sp = Math.hypot(pr.vx, pr.vy);
        let da = want - cur; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
        const na = cur + QM.clamp(da, -pr.home * dt, pr.home * dt);
        pr.vx = Math.cos(na) * sp; pr.vy = Math.sin(na) * sp;
        if (Math.random() < 0.5) G.parts.add({ x: pr.x, y: pr.y, life: 0.35, size: 4, color: '#5a1a8a', glow: 1 });
      }
      pr.x += pr.vx * dt; pr.y += pr.vy * dt;
      if (pr.life <= 0) { pr.dead = true; continue; }
      const box = { x: pr.x - pr.r, y: pr.y - pr.r, w: pr.r * 2, h: pr.r * 2 };
      if (pr.kind !== 'wave' && lv.solids.some(s => QM.overlap(box, s))) { pr.dead = true; G.parts.burst(pr.x, pr.y, 8, { color: pr.color, glow: 1, min: 40, max: 150, life: 0.3, size: 2.5 }); continue; }
      if (pr.from === 'player') {
        G.parts.add({ x: pr.x, y: pr.y, vx: -pr.vx * 0.05, life: 0.25, size: 5, color: pr.color, glow: 1 });
        for (const e of targets()) {
          if (QM.overlap(box, e)) {
            const crit = Math.random() < 0.12, dmg = Math.round(pr.dmg * (crit ? 1.8 : 1) * QM.rand(0.9, 1.1));
            e.hurt(dmg, Math.sign(pr.vx) * 200, G); hitFx(pr.x, pr.y, crit, '#ffd36b');
            G.text(e.cx, e.y - 4, dmg + (crit ? '!' : ''), crit ? '#ffcf3a' : '#ffe9a8', crit ? 22 : 16);
            pr.dead = true; G.hitstop = 0.03; A.play('hit'); break;
          }
        }
      } else {
        if (pr.kind === 'wave' && Math.random() < 0.7) G.parts.add({ x: pr.x, y: QM.GY - QM.rand(0, 30), vx: 0, vy: -80, life: 0.4, size: 5, color: pr.color, glow: 1 });
        if (QM.overlap(box, p)) { p.hurt(pr.dmg, Math.sign(pr.vx) || 1, G); if (pr.kind !== 'wave') pr.dead = true; }
      }
    }
    G.projs = G.projs.filter(pr => !pr.dead);

    // Osmondan yog'iluvchi hujum ogohlantirishlari
    for (const w of G.warnings) {
      w.t -= dt;
      if (w.t <= 0 && !w.done) { w.done = true; G.addProj({ x: w.x, y: -20, vx: 0, vy: 700, r: 12, dmg: w.dmg, from: 'enemy', kind: 'orb', color: w.color, life: 1.5 }); }
    }
    G.warnings = G.warnings.filter(w => !w.done);

    // Oltin va ichimliklar
    for (const c of G.pickups) {
      c.t += dt;
      const d = Math.hypot(p.cx - c.x, p.cy - c.y);
      if (d < 110 && c.t > 0.3) { c.fixed = false; c.x += (p.cx - c.x) * Math.min(1, dt * 9); c.y += (p.cy - c.y) * Math.min(1, dt * 9); }
      else if (!c.fixed) {
        const box = { x: c.x - 6, y: c.y - 6, w: 12, h: 12, vx: c.vx, vy: c.vy };
        QM.moveBody(box, dt, lv); c.x = box.x + 6; c.y = box.y + 6; c.vx = box.vx * (box.onGround ? 0.85 : 1); c.vy = box.vy;
        if (box.onGround && Math.abs(c.vx) < 5) c.vx = 0;
      }
      if (d < 24) {
        c.dead = true;
        if (c.kind === 'coin') { p.st.gold += c.val; A.play('coin'); G.text(c.x, c.y - 10, '+' + c.val, '#ffd36b', 13); }
        else { p.st.potions++; A.play('potion'); G.text(c.x, c.y - 10, '+1 ichimlik', '#ff8a9a', 14); }
      }
      if (c.y > 700) c.dead = true;
    }
    G.pickups = G.pickups.filter(c => !c.dead);

    // Chiqish portali
    if (G.exitPortal) {
      const ep = G.exitPortal; ep.t += dt; ep.r = Math.min(70, ep.r + dt * 90);
      if (Math.random() < 0.5) G.parts.add({ x: ep.x + QM.rand(-40, 40), y: ep.y + QM.rand(-70, 70), vx: 0, vy: -30, life: 0.8, size: 2, color: '#bfefff', glow: 1 });
      if (ep.r > 50 && Math.abs(p.cx - ep.x) < 36 && Math.abs(p.cy - ep.y) < 95) { enterExit(); return; }
    }
    if (G.arrival) { G.arrival.t += dt; if (G.arrival.t > 1.8) G.arrival = null; }

    // Kamera — o'yinchini oldinga qarab kuzatadi
    let tx = p.cx - W * 0.4 + p.face * 60;
    if (G.bossTriggered && G.boss && !G.boss.dead) tx = lv.arena;
    tx = QM.clamp(tx, lv.minX, lv.width - W);
    G.cam.x += (tx - G.cam.x) * (1 - Math.exp(-dt * 6));

    updateFx(dt);
    UI.updateTouch(p);
  };

  function updateFx(dt) {
    G.parts.update(dt);
    G.shake = Math.max(0, G.shake - dt * 40);
    G.redFlash = Math.max(0, G.redFlash - dt * 1.5);
    G.whiteFlash = Math.max(0, G.whiteFlash - dt * 2);
    G.texts.forEach(t => { t.t += dt; t.y -= dt * 40; }); G.texts = G.texts.filter(t => t.t < 0.9);
    if (G.banners.length) { G.banners[0].t += dt; if (G.banners[0].t > G.banners[0].dur) G.banners.shift(); }
  }

  /* ================= Chizish ================= */
  G.draw = function () {
    const lv = G.lv, p = G.player, t = G.time;
    const sx = (Math.random() - 0.5) * G.shake, sy = (Math.random() - 0.5) * G.shake;
    const cam = { x: G.cam.x, y: 0 };
    QM.drawLevelBack(ctx, lv, cam, t);

    ctx.save(); ctx.translate(-Math.round(cam.x) + sx, sy);
    QM.drawLevelWorld(ctx, lv, cam, t);
    // Ogohlantirish ustunlari
    for (const w of G.warnings) {
      const a = 0.25 + 0.25 * Math.sin(t * 30);
      const gr = ctx.createLinearGradient(0, 0, 0, QM.GY); gr.addColorStop(0, 'rgba(255,60,60,0)'); gr.addColorStop(1, `rgba(255,60,60,${a})`);
      ctx.fillStyle = gr; ctx.fillRect(w.x - 14, 0, 28, QM.GY);
      ctx.fillStyle = `rgba(255,80,80,${a + 0.3})`; ctx.beginPath(); ctx.ellipse(w.x, QM.GY, 20, 5, 0, 0, TAU); ctx.fill();
    }
    // Portallar
    if (G.arrival) {
      const k = G.arrival.t, r = k < 0.4 ? k / 0.4 * 60 : k > 1.3 ? Math.max(0, 60 * (1 - (k - 1.3) / 0.5)) : 60;
      QM.drawPortal(ctx, G.arrival.x, G.arrival.y, r, t * 1.5);
    }
    if (G.exitPortal) {
      QM.drawPortal(ctx, G.exitPortal.x, G.exitPortal.y, G.exitPortal.r, t * 1.5);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Portalga kiring ▶', G.exitPortal.x, G.exitPortal.y - 90);
    }
    // Oltin va ichimliklar
    for (const c of G.pickups) {
      const bob = c.fixed ? Math.sin(c.t * 3) * 3 : 0;
      if (c.kind === 'coin') {
        const sq = Math.abs(Math.cos(c.t * 4));
        QM.glow(ctx, c.x, c.y + bob, 14, 'rgba(255,210,90,0.5)');
        ctx.fillStyle = '#e0a82a'; ctx.beginPath(); ctx.ellipse(c.x, c.y + bob, 6 * sq + 1, 6, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff2b0'; ctx.beginPath(); ctx.ellipse(c.x, c.y + bob, 3 * sq + 0.5, 3.5, 0, 0, TAU); ctx.fill();
      } else {
        QM.glow(ctx, c.x, c.y, 18, 'rgba(255,80,100,0.6)');
        ctx.fillStyle = '#e8364a'; QM.rr(ctx, c.x - 6, c.y - 5, 12, 13, 4); ctx.fill();
        ctx.fillStyle = '#ddd'; ctx.fillRect(c.x - 3, c.y - 9, 6, 4);
      }
    }
    G.enemies.forEach(e => { if (Math.abs(e.cx - cam.x - W / 2) < W) e.draw(ctx, G); });
    if (G.boss && !G.boss.dead) G.boss.draw(ctx, G);
    if (G.state !== 'dying' || G.deathT > 1.0) p.draw(ctx);

    // Snaryadlar
    for (const pr of G.projs) {
      if (pr.kind === 'arrow') {
        const a = Math.atan2(pr.vy, pr.vx);
        ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(pr.x, pr.y); ctx.lineTo(pr.x - Math.cos(a) * 16, pr.y - Math.sin(a) * 16); ctx.stroke();
        QM.glow(ctx, pr.x, pr.y, 8, pr.color, 0.7);
      } else if (pr.kind === 'wave') {
        QM.glow(ctx, pr.x, QM.GY - 16, 34, pr.color, 0.9);
        ctx.fillStyle = pr.color; ctx.beginPath(); ctx.moveTo(pr.x - 14, QM.GY); ctx.lineTo(pr.x, QM.GY - 34 - Math.sin(t * 40) * 4); ctx.lineTo(pr.x + 14, QM.GY); ctx.fill();
      } else if (pr.kind === 'rock') {
        // Katapulta toshi: yerga tushadigan joy belgisi, olovli dum
        const a = 0.35 + 0.25 * Math.sin(t * 25);
        ctx.fillStyle = `rgba(255,70,50,${a})`; ctx.beginPath(); ctx.ellipse(pr.tx, QM.GY, 22, 5, 0, 0, TAU); ctx.fill();
        QM.glow(ctx, pr.x, pr.y, 26, 'rgba(255,120,40,0.85)');
        ctx.fillStyle = '#4a3a30'; ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(pr.x + 2, pr.y + 2, pr.r * 0.6, 0, TAU); ctx.fill();
        if (Math.random() < 0.8) G.parts.add({ x: pr.x, y: pr.y, vx: -pr.vx * 0.1, vy: -pr.vy * 0.1, life: 0.4, size: 5, color: '#ff8a3a', glow: 1 });
      } else {
        QM.glow(ctx, pr.x, pr.y, pr.r * 2.6, pr.color, 0.95);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r * 0.45, 0, TAU); ctx.fill();
      }
    }
    G.parts.draw(ctx);
    // Raqamlar
    ctx.textAlign = 'center';
    for (const tx of G.texts) {
      ctx.globalAlpha = 1 - Math.max(0, tx.t - 0.5) / 0.4;
      const s = tx.size * (tx.t < 0.1 ? 1 + (0.1 - tx.t) * 5 : 1);
      ctx.font = `bold ${s}px sans-serif`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.strokeText(tx.s, tx.x, tx.y); ctx.fillStyle = tx.color; ctx.fillText(tx.s, tx.x, tx.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    QM.drawLevelFore(ctx, lv, cam, t);
    // Ekran effektlari
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (p.hp < p.st.maxHp * 0.25 && G.state === 'play') { ctx.fillStyle = `rgba(160,0,0,${0.12 + 0.08 * Math.sin(t * 6)})`; ctx.fillRect(0, 0, W, H); }
    if (G.redFlash > 0) { ctx.fillStyle = `rgba(255,30,30,${G.redFlash * 0.5})`; ctx.fillRect(0, 0, W, H); }
    if (G.whiteFlash > 0) { ctx.fillStyle = `rgba(255,248,230,${G.whiteFlash * 0.7})`; ctx.fillRect(0, 0, W, H); }

    QM.HUD.draw(ctx, G);
    drawBanner();
    if (G.state === 'dying') { ctx.fillStyle = `rgba(0,0,0,${1 - G.deathT / 1.4})`; ctx.fillRect(0, 0, W, H); }
  };

  function drawBanner() {
    const b = G.banners[0]; if (!b) return;
    const a = Math.min(1, b.t / 0.3, (b.dur - b.t) / 0.4);
    ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const y = 150;
    const gr = ctx.createLinearGradient(W / 2 - 340, 0, W / 2 + 340, 0);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.65)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr; ctx.fillRect(W / 2 - 340, y - 34, 680, b.sub ? 74 : 52);
    ctx.font = 'bold 30px Georgia, serif'; ctx.fillStyle = b.color; ctx.shadowColor = b.color; ctx.shadowBlur = 14;
    ctx.fillText(b.title, W / 2, y - 6); ctx.shadowBlur = 0;
    if (b.sub) { ctx.font = 'italic 15px Georgia, serif'; ctx.fillStyle = '#f4ead2'; ctx.fillText(b.sub, W / 2, y + 24); }
    ctx.restore();
  }

  /** Bosh menyu foni: portal va undan qarab turgan qahramon */
  let menuParts = new QM.Particles(300), menuT = 0;
  const menuRidge = QM.makeRidge(5, 1100, 380, 60, 26), menuRidge2 = QM.makeRidge(8, 1100, 420, 40, 20);
  function drawMenu(dt) {
    menuT += dt;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#05030c'); g.addColorStop(0.6, '#1e1030'); g.addColorStop(1, '#4a1e30');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    QM.drawRidge(ctx, menuRidge, '#120a1c', 600);
    QM.drawPortal(ctx, 700, 330, 95, menuT * 1.2);
    QM.drawRidge(ctx, menuRidge2, '#08050e', 600);
    ctx.fillStyle = '#050308'; ctx.fillRect(0, 470, W, 70);
    QM.drawFigure(ctx, { x: 560, y: 472, s: 1.25, face: 1, t: menuT, pose: 'idle', body: '#2d4f8e', armor: '#e4c46c', cape: '#e8b54a', legs: '#22283a', skin: '#e8bf98', hair: '#3a2414', helm: 'hair', weapon: 'sword', blade: '#eef4ff', bladeGlow: '#ffd36b', armAng: -0.4, glow: 'rgba(255,215,120,0.3)', emblem: '#fff3c0', trimC: '#fff3c0', power: { color: '#ffd36b', level: 0.9 } });
    if (Math.random() < 0.5) menuParts.add({ x: QM.rand(0, W), y: H + 5, vx: QM.rand(-10, 10), vy: QM.rand(-60, -25), life: QM.rand(4, 7), size: QM.rand(1, 2.4), color: Math.random() < 0.5 ? '#ffb347' : '#ffd36b', glow: 1, drag: 1 });
    menuParts.update(dt); menuParts.draw(ctx);
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.7)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  /* ================= Asosiy sikl ================= */
  let last = 0;
  function frame(ts) {
    let dt = Math.min(0.033, (ts - last) / 1000 || 0); last = ts;
    ctx.setTransform(QM.pxScale, 0, 0, QM.pxScale, 0, 0);
    switch (G.state) {
      case 'intro': // kirish alohida oynada ijro bo'ladi
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
        break;
      case 'play':
        if (G.slowmo > 0) { G.slowmo -= dt; dt *= 0.35; }
        if (G.hitstop > 0) { G.hitstop -= dt; updateFx(dt * 0.2); } else G.update(dt);
        if (G.state === 'play' || G.state === 'dying' || G.state === 'pause') G.draw();
        break;
      case 'dying':
        G.slowmo -= dt; G.deathT -= dt; updateFx(dt * 0.4); G.draw();
        if (G.deathT <= 0) {
          G.state = 'dead'; UI.show('scr-dead'); UI.el('pauseBtn').classList.add('hidden'); UI.el('touch').classList.remove('play');
        }
        break;
      case 'pause': case 'shop': case 'dead': case 'win':
        if (G.lv) G.draw(); else drawMenu(dt);
        if (G.state === 'pause' && I.pressed.pause) G.resume();
        break;
      default:
        drawMenu(dt);
    }
    I.endFrame();
    requestAnimationFrame(frame);
  }

  /* ================= Ishga tushirish ================= */
  window.addEventListener('resize', () => QM.fit(canvas));
  window.addEventListener('orientationchange', () => setTimeout(() => QM.fit(canvas), 200));
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play') G.pause(); });
  QM.fit(canvas);
  UI.init(G);
  // Birinchi bosishda audio yoqiladi (brauzer qoidasi)
  const unlock = () => { QM.Audio.init(); if (G.state === 'menu' && !QM.Audio.musicTimer) A.startMusic('menu'); };
  window.addEventListener('pointerdown', unlock); window.addEventListener('keydown', unlock);
  G.state = 'menu'; UI.refreshMenu(); UI.show('scr-menu');
  requestAnimationFrame(frame);
})(window.QM);
