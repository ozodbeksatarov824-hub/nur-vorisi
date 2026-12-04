'use strict';
/* =========================================================
   Nur vorisi — Asosiy o'yin sikli va holatlar boshqaruvi
   Holatlar: menu → intro → story → play ⇄ pause → shop / map / dead / win
   ========================================================= */
(function (QM) {
  const W = 960, H = 540, TAU = Math.PI * 2, A = QM.Audio, I = QM.Input, UI = QM.UI, ST = QM.Story;
  const canvas = document.getElementById('c'), ctx = canvas.getContext('2d');

  const G = {
    state: 'menu', lv: null, player: null, enemies: [], boss: null, projs: [], pickups: [], texts: [], warnings: [], hazards: [],
    parts: new QM.Particles(1600), cam: { x: 0, y: 0 }, shake: 0, hitstop: 0, redFlash: 0, whiteFlash: 0,
    time: 0, snapshot: null, banners: [], exitPortal: null, arrival: null, kills: 0, bossTriggered: false, slowmo: 0,
    prog: null, eye: null, siege: null, cine: null, cinematic: false, awakened: false, spawnTotal: 0,
  };
  QM.Game = G;
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  QM.fmt = fmt;

  /* ================= Saqlash / taraqqiyot ================= */
  G.loadProg = function () {
    const s = QM.Save.load();
    G.prog = s || { v: 2, st: QM.defaultStats(), unlocked: 1, stars: {}, seen: {}, cur: 1 };
    QM.calcUnlocked(G.prog);
    return G.prog;
  };
  G.saveProg = function () { return QM.Save.save(G.prog); };

  /* ================= Holatlar ================= */
  G.hideHud = function () { UI.el('pauseBtn').classList.add('hidden'); UI.el('touch').classList.remove('play'); };
  G.toMenu = function () {
    G.state = 'menu'; G.lv = null; UI.refreshMenu(); UI.show('scr-menu'); G.hideHud();
    A.startMusic('menu');
  };
  /** "Nur vorisi" kirish animatsiyasi (intro/ papkasi) butun ekranli oynada ochiladi */
  G.playIntro = function (then) {
    G.state = 'intro'; UI.hideAll(); A.stopMusic(); G.hideHud();
    const old = document.getElementById('introFrame'); if (old) old.remove();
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
  G.playStory = function (key, then, force) {
    const p = G.prog;
    if (!QM.STORY[key] || (!force && p.seen[key])) { then(); return; }
    p.seen[key] = 1; G.saveProg();
    G.state = 'story'; UI.hideAll(); G.hideHud(); UI.el('storySkip').classList.remove('hidden');
    A.startMusic('intro');
    ST.play(key, () => { UI.el('storySkip').classList.add('hidden'); then(); });
  };
  G.newGame = function () {
    QM.Save.clear();
    G.prog = { v: 2, st: QM.defaultStats(), unlocked: 1, stars: {}, seen: {}, cur: 1 };
    G.saveProg();
    G.playIntro(() => G.enterZone(1));
  };
  G.continueGame = function () { G.loadProg(); UI.openMap(G, Math.floor((G.prog.unlocked - 1) / QM.ZPW)); G.state = 'map'; };

  /** Zonaga kirish: oldin syujet sahnasi (agar bo'lsa) */
  G.enterZone = function (z) {
    const info = QM.zoneInfo(z);
    const key = z === 1 ? 'prolog' : z === 210 ? 'z210pre' : z === 420 ? 'z420pre' : info.wi === 1 ? 'w' + (info.wIdx + 1) : null;
    if (key) G.playStory(key, () => G.startZone(z)); else G.startZone(z);
  };

  /** Zonani boshlash */
  G.startZone = function (z, stats) {
    stats = Object.assign(QM.defaultStats(), stats || G.prog.st);
    G.prog.cur = z; G.saveProg();
    G.snapshot = { z, st: JSON.parse(JSON.stringify(stats)) };
    const lv = G.lv = QM.buildLevel(z);
    G.player = new QM.Player(stats, 140, -80);
    G.player.frozen = 0.9;
    G.enemies = lv.spawns.map(s => new QM.Enemy(s.type, s.x, s.y, z, s.elite));
    G.spawnTotal = G.enemies.length;
    G.pickups = lv.coins.map(c => ({ kind: 'coin', x: c.x, y: c.y, w: 12, h: 12, vx: 0, vy: 0, val: Math.max(1, Math.round(3 * QM.goldMul(z))), fixed: true, t: Math.random() * 6 }));
    G.boss = null; G.projs = []; G.texts = []; G.warnings = []; G.hazards = []; G.banners = []; G.parts.list = [];
    G.exitPortal = null; G.bossTriggered = false; G.kills = 0; G.time = 0; G.cam.x = 0;
    G.siege = null; G.cine = null; G.cinematic = false; G.awakened = false;
    G.eye = lv.info.eye ? { t: Math.random() * 10, catchT: 0, cool: 6, open: 0 } : null;
    if (lv.info.kind === 'run') G.exitPortal = { x: lv.width - 120, y: QM.GY - 80, r: 70, t: 0, end: true };
    G.arrival = { x: 151, y: 70, t: 0 };
    G.shake = 0; G.redFlash = 0; G.whiteFlash = 0.8;
    G.state = 'play'; UI.hideAll(); I.reset();
    UI.el('pauseBtn').classList.remove('hidden'); UI.el('touch').classList.add('play');
    A.startMusic('game'); A.play('portal');
    const kindTxt = { run: 'Zona', siege: 'Qamal', boss: 'Boss zonasi', awaken: 'Abadiy zindon' }[lv.info.kind];
    const sub = lv.info.kind === 'run' ? 'Zona oxiridagi portalga yet' : lv.info.kind === 'siege' ? 'Oxirida qamal: 3 to‘lqin dushmanni yeng' : `Oxirida: ${QM.BOSS_LIST[lv.info.bossIdx].name}`;
    G.banner(`${z}-zona · ${lv.info.name}`, `${lv.info.world.name} — ${kindTxt}. ${sub}`, '#ffd36b', 3.6);
    if (stats.lvl < lv.info.rec - 3) G.banner('Ehtiyot bo‘l!', `Tavsiya etilgan daraja: ${lv.info.rec}. Oldingi zonalarda kuch to‘pla.`, '#ff8a6a', 3);
    if (G.eye) G.banner('«Seni ko‘ryapman...»', 'Zulmat sehrgarining ko‘zi bu zonani kuzatmoqda', '#7aff5a', 2.6);
  };
  G.retry = function () { G.startZone(G.snapshot.z, G.snapshot.st); };
  G.togglePause = function () { if (G.state === 'play') G.pause(); else if (G.state === 'pause') G.resume(); };
  G.pause = function () { if (G.cine && G.cine.phase !== 'avatar') return; G.state = 'pause'; UI.show('scr-pause'); UI.el('saveMsg').textContent = ''; A.stopMusic(); };
  G.resume = function () { G.state = 'play'; UI.hideAll(); I.reset(); A.startMusic(G.boss && !G.boss.dead ? 'boss' : 'game'); };
  G.saveNow = function () {
    const ok = G.saveProg();
    UI.el('saveMsg').textContent = ok ? `✔ Saqlandi! (${G.prog.unlocked}-zonagacha ochiq)` : 'Saqlab bo‘lmadi';
  };
  G.onPlayerDeath = function () {
    G.state = 'dying'; G.deathT = 1.4; A.stopMusic(); A.play('boom'); G.slowmo = 1.4;
    G.parts.burst(G.player.cx, G.player.cy, 60, { color: ['#ffd36b', '#ff4a4a', '#fff'], glow: 1, min: 60, max: 300, life: 1, size: 3 });
  };

  /* ================= O'yin mexanikasi ================= */
  G.banner = function (title, sub, color, dur) { G.banners.push({ title, sub, color: color || '#ffd36b', t: 0, dur: dur || 2.6 }); };
  G.text = function (x, y, s, color, size) { G.texts.push({ x, y, s, color, size: size || 16, t: 0 }); };
  G.addProj = function (p) { G.projs.push(p); };

  function rollDmg(p, mult) {
    if (p.awaken > 0) return { dmg: QM.AWAKEN_POWER, crit: true };
    const critCh = 0.1 + (p.has('fury') ? 0.15 : 0), crit = Math.random() < critCh;
    return { dmg: Math.round(p.st.dmg * mult * (p.has('sun') ? 1.3 : 1) * QM.rand(0.9, 1.1) * (crit ? 1.8 : 1)), crit };
  }
  function hitFx(x, y, crit, color) {
    G.parts.burst(x, y, crit ? 22 : 12, { color: [color || '#fff3c0', '#ffffff', '#ffd36b'], glow: 1, shape: 'spark', min: 120, max: crit ? 520 : 360, life: 0.3, size: 3 });
    G.parts.add({ x, y, life: 0.18, size: 4, grow: crit ? 50 : 30, color: '#fff', shape: 'ring', glow: 1 });
  }
  function targets() { const t = G.enemies.filter(e => !e.dead); if (G.boss && !G.boss.dead) t.push(G.boss); return t; }
  const dmgTxt = (d) => (d >= 1e6 ? fmt(d) : '' + d);

  G.playerMelee = function (p) {
    const aw = p.awaken > 0, reach = (p.combo === 3 ? 74 : 60) * (p.has('sun') ? 1.4 : 1) * (aw ? 2 : 1);
    const hb = { x: p.face > 0 ? p.cx - 6 : p.cx - reach + 6, y: p.y - 12 - (aw ? 30 : 0), w: reach, h: p.h + 16 + (aw ? 40 : 0) };
    let hit = false;
    for (const e of targets()) {
      if (!QM.overlap(hb, e)) continue;
      const { dmg, crit } = rollDmg(p, p.combo === 3 ? 1.8 : 1);
      const dealt = e.hurt(dmg, p.face * (p.combo === 3 ? 420 : 240), G, { pierce: p.combo === 3 || aw });
      hitFx(e.cx - p.face * e.w * 0.3, p.y + 20, crit);
      G.text(e.cx, e.y - 4, crit ? dmgTxt(dealt) + '!' : dmgTxt(dealt), crit ? '#ffcf3a' : '#ffffff', aw ? 26 : crit ? 22 : 16);
      hit = true;
    }
    for (const pr of G.projs) {
      if (pr.from === 'enemy' && pr.kind !== 'wave' && QM.overlap(hb, { x: pr.x - pr.r, y: pr.y - pr.r, w: pr.r * 2, h: pr.r * 2 })) {
        pr.dead = true; hitFx(pr.x, pr.y, false, '#9fe4ff'); A.play('clash'); hit = true;
      }
    }
    // Nur to'lqini (15-daraja): uchinchi zarbada qilichdan oltin to'lqin uchadi
    if (p.combo === 3 && (p.has('wave') || aw)) {
      G.addProj({ x: p.cx + p.face * 20, y: p.y + 20, vx: p.face * 520, vy: 0, r: 14, dmg: aw ? QM.AWAKEN_POWER : p.st.dmg * 1.4, from: 'player', kind: 'slash', color: '#ffd36b', life: 0.7, pierce: true, hitSet: new Set() });
    }
    if (hit) { G.hitstop = p.combo === 3 ? 0.09 : 0.05; G.shake = Math.max(G.shake, p.combo === 3 ? 9 : 5); A.play('hit'); }
  };
  G.playerBlast = function (p) {
    const aw = p.awaken > 0, R = aw ? 900 : 210;
    A.play('blast'); G.shake = aw ? 30 : 18; G.whiteFlash = aw ? 0.9 : 0.5; G.hitstop = 0.08;
    for (let i = 0; i < 3; i++) G.parts.add({ x: p.cx, y: p.cy, life: 0.5 + i * 0.15, size: 10, grow: (180 + i * 50) * (aw ? 4 : 1), color: i === 1 ? '#fff' : '#ffd36b', shape: 'ring', glow: 1 });
    G.parts.burst(p.cx, p.cy, aw ? 160 : 80, { color: ['#ffd36b', '#fff3c0', '#ff9a3a'], glow: 1, min: 150, max: aw ? 1400 : 600, life: 0.7, size: 4 });
    for (const e of targets()) {
      const d = Math.hypot(e.cx - p.cx, e.cy - p.cy);
      if (d < R) {
        const { dmg, crit } = rollDmg(p, 3.6);
        const dealt = e.hurt(dmg, Math.sign(e.cx - p.cx) * 520, G, { pierce: true }); hitFx(e.cx, e.cy, crit);
        G.text(e.cx, e.y - 4, dmgTxt(dealt) + (crit ? '!' : ''), '#ffcf3a', 22);
      }
    }
    // Nur bo'roni (75-daraja): yaqin dushmanlarga chaqmoq tushadi
    if (p.has('storm') && !aw) targets().filter(e => Math.abs(e.cx - p.cx) < 520).slice(0, 6).forEach((e, i) => G.warnings.push({ type: 'lbolt', x: e.cx, t: 0.15 + i * 0.1, dmg: p.st.dmg * 2.2 }));
    G.projs.forEach(pr => { if (pr.from === 'enemy' && Math.hypot(pr.x - p.cx, pr.y - p.cy) < R) pr.dead = true; });
    if (G.cine && G.cine.phase === 'avatar' && G.cine.bossDown) G.startDestruction();
  };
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
      st.maxHp += 12; st.maxEn += 4; st.dmg += 2;
      const p = G.player; p.hp = st.maxHp; p.en = st.maxEn;
      A.play('levelup'); G.whiteFlash = 0.3;
      for (let i = 0; i < 40; i++) G.parts.add({ x: p.cx + QM.rand(-20, 20), y: p.y + p.h, vx: QM.rand(-20, 20), vy: QM.rand(-300, -120), life: 1, size: 3, color: '#ffd36b', glow: 1 });
      const ab = QM.ABILITIES.find(a => a.lvl === st.lvl);
      if (ab) G.banner(`Yangi qobiliyat: ${ab.name}!`, `${ab.desc}. Otangning qudrati uyg‘onmoqda...`, '#7fe0ff', 3.5);
      else G.banner(`Daraja ${st.lvl}!`, `Qudrat ${st.dmg} · Jon ${st.maxHp}`, '#ffd36b', 2.2);
    }
  };
  G.onEnemyDeath = function (e) {
    G.kills++; A.play('enemyDie'); G.shake = Math.max(G.shake, 4);
    G.parts.burst(e.cx, e.cy, 26, { color: ['#1a0c22', '#5a2a7a', e.tint.eye], min: 40, max: 260, life: 0.8, size: 5, grav: 300 });
    if (e.d.clone) return;
    if (e.xp) { G.gainXp(e.xp); G.text(e.cx, e.y - 18, `+${e.xp} XP`, '#ffe48a', 14); }
    const [a, b] = e.gold, gold = Math.round(QM.rand(a, b)), n = Math.min(4, Math.ceil(gold / 3));
    for (let i = 0; i < n; i++) G.pickups.push({ kind: 'coin', x: e.cx, y: e.cy, w: 12, h: 12, vx: QM.rand(-120, 120), vy: QM.rand(-380, -220), val: Math.ceil(gold / n), t: 0 });
    if (Math.random() < (e.elite ? 0.25 : 0.06)) G.pickups.push({ kind: 'potion', x: e.cx, y: e.cy, w: 12, h: 16, vx: 0, vy: -300, t: 0 });
  };
  G.onBossDeath = function (b) {
    const z = G.lv.z;
    if (b.B.awaken) { // Uyg'onish paytida zindon qo'riqchisi yiqildi
      A.play('boom'); G.shake = 30; G.whiteFlash = 1;
      G.parts.burst(b.cx, b.cy, 160, { color: ['#b45cff', '#ffffff', '#ffd36b'], glow: 1, min: 100, max: 900, life: 1.4, size: 5 });
      G.gainXp(b.d.xp);
      if (G.cine) { G.cine.bossDown = true; G.cine.downT = 0; }
      G.banner('Qo‘riqchi bir zarbada yo‘q bo‘ldi!', QM.isTouch ? '✸ tugmasini bos — ZINDONNI YO‘Q QIL!' : 'I / V — ZINDONNI YO‘Q QIL!', '#ffd36b', 4);
      return;
    }
    A.stopMusic(); A.play('boom'); A.play('blast'); G.shake = 26; G.whiteFlash = 1; G.slowmo = 1.6;
    for (let i = 0; i < 4; i++) G.parts.add({ x: b.cx, y: b.cy, life: 0.8 + i * 0.3, size: 10, grow: 300 + i * 100, color: i % 2 ? '#fff' : b.d.proj, shape: 'ring', glow: 1 });
    G.parts.burst(b.cx, b.cy, 160, { color: [b.d.proj, '#ffffff', '#ffd36b'], glow: 1, min: 100, max: 700, life: 1.4, size: 5 });
    G.enemies.forEach(e => { if (!e.dead) { e.dead = true; G.parts.burst(e.cx, e.cy, 15, { color: '#2a1030', min: 40, max: 160, life: 0.6 }); } });
    G.projs = G.projs.filter(p => p.from === 'player'); G.warnings = []; G.hazards = [];
    G.gainXp(b.d.xp);
    for (let i = 0; i < 10; i++) G.pickups.push({ kind: 'coin', x: b.cx, y: b.cy, w: 12, h: 12, vx: QM.rand(-260, 260), vy: QM.rand(-520, -260), val: Math.ceil(b.d.gold / 10), t: 0 });
    G.pickups.push({ kind: 'potion', x: b.cx, y: b.cy, w: 12, h: 16, vx: 40, vy: -400, t: 0 });
    const msg = b.escaped ? ['Sehrgar qochdi!', 'Uning soyasi zulmatga singib ketdi...'] : b.B.final ? ['ZULMAT SEHRGARI YENGILDI!', 'Uch qudrat o‘z egalariga qaytmoqda...'] : b.B.controlled ? ['Zulmat lordi yiqildi!', 'Uning ko‘zlaridagi yashil olov so‘nmoqda...'] : ['G‘alaba!', `${b.d.name} mag‘lub bo‘ldi`];
    G.banner(msg[0], msg[1], '#ffd36b', 3.5);
    setTimeout(() => { if (G.lv && G.lv.z === z && G.boss === b) { G.exitPortal = { x: G.lv.arena + 480, y: QM.GY - 80, r: 0, t: 0 }; A.play('portal'); } }, 2200);
  };

  /* ================= Uyg'onish (210-zona) ================= */
  G.onPlayerLow = function (p) {
    if (G.lv.info.kind !== 'awaken' || G.awakened || !G.boss) return false;
    p.hp = 1; G.startAwakening(); return true;
  };
  G.startAwakening = function () {
    if (G.awakened) return;
    G.awakened = true; G.cinematic = true;
    G.cine = { phase: 'down', t: 0, power: 10 };
    G.projs = G.projs.filter(p => p.from === 'player'); G.warnings = []; G.hazards = [];
    const p = G.player; p.vx = 0; p.atk = 0;
    A.stopMusic(); A.play('roar');
    G.banner('Zulmat sehrgari:', '«Otang bu yerda emas, bola! Uni allaqachon olib ketdim. Endi sen ham shu zindonda chirib ketasan!»', '#7aff5a', 3.4);
  };
  G.startDestruction = function () {
    if (G.cine.phase === 'destroy') return;
    G.cine.phase = 'destroy'; G.cine.t = 0; G.cinematic = true;
    A.play('thunder'); A.play('boom');
    G.banner('ZINDON YO‘Q BO‘LMOQDA!', 'Qudrat: 10 000 000', '#ffffff', 3);
  };
  function updateCine(dt) {
    const c = G.cine, p = G.player; c.t += dt;
    if (c.phase === 'down') { // qahramon yiqilgan, sehrgar kuladi
      p.vx = 0; p.kneel = true;
      if (c.t > 3.4) { c.phase = 'rise'; c.t = 0; A.play('portal'); A.play('thunder'); G.banner('OTAM... TIRIK!', 'Ichingda nimadir portlamoqda...', '#ffd36b', 2.5); }
    } else if (c.phase === 'rise') { // qudrat hisoblagichi 10 → 10 000 000
      p.kneel = c.t < 2.6; p.vx = 0;
      const k = Math.min(1, c.t / 3.6); c.power = Math.round(Math.pow(10, 1 + 6 * k * k));
      G.shake = Math.max(G.shake, 4 + k * 22);
      if (Math.random() < 0.6) G.parts.add({ x: p.cx + QM.rand(-200, 200), y: QM.GY, vx: 0, vy: -QM.rand(300, 900), life: 1, size: 4, color: '#ffd36b', glow: 1 });
      if (Math.random() < 0.15) A.play('impact');
      if (c.t > 4.2) {
        c.phase = 'avatar'; c.t = 0; c.power = QM.AWAKEN_POWER; G.cinematic = false; p.kneel = false;
        p.awaken = 24; p.hp = p.st.maxHp; G.whiteFlash = 1; G.shake = 30;
        A.play('blast'); A.play('levelup'); A.startMusic('boss');
        G.banner('QUDRAT: 10 000 000', 'Otaning qoni uyg‘ondi! Zindonni yer bilan yakson qil!', '#ffd36b', 3.6);
        for (let i = 0; i < 5; i++) G.parts.add({ x: p.cx, y: p.cy, life: 0.6 + i * 0.2, size: 10, grow: 800, color: i % 2 ? '#fff' : '#ffd36b', shape: 'ring', glow: 1 });
      }
    } else if (c.phase === 'avatar') { // 10 million kuch bilan jang
      c.spawn = (c.spawn || 0) - dt;
      if (c.spawn <= 0 && G.enemies.length < 14) {
        c.spawn = 0.9;
        const types = ['zqilichE', 'znayzaE', 'zqalqon', 'arvoh', 'ovchi'];
        for (const side of [-1, 1]) {
          const x = QM.clamp(p.cx + side * QM.rand(380, 520), G.lv.minX + 20, G.lv.width - 60), type = types[Math.floor(Math.random() * types.length)];
          const e = new QM.Enemy(type, x, type === 'arvoh' ? 260 : null, 230, Math.random() < 0.3); e.active = true; e.aggro = true; e.state = type === 'arvoh' ? 'hover' : 'chase';
          G.enemies.push(e); G.parts.burst(x, QM.GY - 30, 20, { color: ['#b45cff', '#000'], glow: 1, min: 40, max: 200, life: 0.5 });
        }
      }
      if (c.bossDown) { c.downT += dt; if (c.downT > 6) G.startDestruction(); }
      if (p.awaken < 3 && !c.bossDown && G.boss && !G.boss.dead) G.boss.hurt(G.boss.hp, 0, G);
    } else if (c.phase === 'destroy') { // zindon qulaydi
      G.lv.destroyT = c.t;
      G.shake = Math.max(G.shake, 26); p.vx = 0;
      if (Math.random() < 0.35) A.play('impact');
      if (Math.random() < 0.1) G.whiteFlash = 0.6;
      G.enemies.forEach(e => { if (!e.dead) { e.dead = true; G.parts.burst(e.cx, e.cy, 20, { color: ['#ffd36b', '#fff'], glow: 1, min: 60, max: 300, life: 0.6 }); } });
      for (let i = 0; i < 3; i++) G.parts.add({ x: G.cam.x + QM.rand(0, W), y: QM.rand(-20, 200), vx: QM.rand(-40, 40), vy: QM.rand(100, 400), life: 1.4, size: QM.rand(3, 7), color: Math.random() < 0.5 ? '#3a3036' : '#ffcf7a', glow: Math.random() < 0.3 ? 1 : 0, grav: 600 });
      if (Math.random() < 0.3) G.parts.add({ x: p.cx, y: p.cy, life: 0.6, size: 10, grow: 900, color: '#ffd36b', shape: 'ring', glow: 1 });
      if (c.t > 5.5) {
        G.whiteFlash = 1; p.awaken = 0; G.cine = null; G.cinematic = false;
        completeZone(() => G.playStory('z210post', () => openResult(), true));
      }
    }
  }

  /* ================= Sehrgar ko'zi ================= */
  function updateEye(dt) {
    const e = G.eye, p = G.player; if (!e || G.bossTriggered) return;
    e.t += dt; e.cool -= dt;
    e.open = QM.clamp(e.open + (e.cool <= 0 ? dt * 1.5 : -dt * 2), 0, 1);
    e.bx = G.cam.x + W / 2 + Math.sin(e.t * 0.55) * 420;
    if (e.open > 0.8 && Math.abs(p.cx - e.bx) < 42 && p.dashT <= 0) {
      e.catchT += dt;
      if (e.catchT > 0.45) {
        e.catchT = 0; e.cool = 16; A.play('roar');
        G.banner('Sehrgar seni topdi!', 'Uning ovchilari kelmoqda!', '#7aff5a', 2.4);
        const n = 2 + Math.min(2, Math.floor(G.lv.info.wIdx / 3));
        for (let i = 0; i < n; i++) {
          const side = i % 2 ? 1 : -1, x = QM.clamp(p.cx + side * QM.rand(260, 420), G.lv.minX + 20, G.lv.width - 60);
          const en = new QM.Enemy('ovchi', x, null, G.lv.z, G.lv.z > 120 && Math.random() < 0.3); en.active = true; en.aggro = true; en.state = 'chase';
          G.enemies.push(en); G.parts.burst(x + 12, QM.GY - 30, 26, { color: ['#7aff5a', '#000'], glow: 1, min: 40, max: 200, life: 0.6 });
        }
      }
    } else e.catchT = Math.max(0, e.catchT - dt);
  }
  function drawEye(t) {
    const e = G.eye; if (!e || G.bossTriggered) return;
    const sx = W / 2 + Math.sin(e.t * 0.55) * 120, sy = 70, o = e.open;
    // Ko'z
    QM.glow(ctx, sx, sy, 70, `rgba(122,255,90,${0.2 + o * 0.3})`);
    ctx.save(); ctx.translate(sx, sy);
    ctx.fillStyle = '#081208'; ctx.beginPath(); ctx.ellipse(0, 0, 38, 4 + 16 * o, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2a5a2a'; ctx.lineWidth = 2; ctx.stroke();
    if (o > 0.1) {
      ctx.beginPath(); ctx.ellipse(0, 0, 38, 4 + 16 * o, 0, 0, TAU); ctx.clip();
      const px = (e.bx - G.cam.x - sx) / 30;
      ctx.fillStyle = '#7aff5a'; ctx.beginPath(); ctx.arc(QM.clamp(px, -16, 16), 0, 11, 0, TAU); ctx.fill();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(QM.clamp(px, -16, 16), 0, 2.5, 9, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
    // Qidiruv nuri
    if (o > 0.3) {
      const bx = e.bx - G.cam.x;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, sy, 0, QM.GY);
      g.addColorStop(0, `rgba(122,255,90,${0.05 * o})`); g.addColorStop(1, `rgba(122,255,90,${(0.22 + e.catchT * 0.6) * o})`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx - 6, sy + 10); ctx.lineTo(bx - 46, QM.GY); ctx.lineTo(bx + 46, QM.GY); ctx.lineTo(sx + 6, sy + 10); ctx.fill();
      ctx.fillStyle = `rgba(160,255,120,${0.35 * o})`; ctx.beginPath(); ctx.ellipse(bx, QM.GY, 46, 8, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  /* ================= Qamal (har 5-zona) ================= */
  function startSiege() {
    const lv = G.lv;
    G.siege = { wave: 0, t: 1.2 }; lv.minX = lv.arena;
    G.enemies.forEach(e => { if (!e.dead && e.x < lv.arena) e.dead = true; });
    A.startMusic('boss'); A.play('roar'); G.shake = 10;
    G.banner('QAMAL!', 'Uch to‘lqin dushmanni yeng — portal ochiladi', '#ff8a6a', 2.6);
  }
  function updateSiege(dt) {
    const s = G.siege, lv = G.lv;
    if (s.done) return;
    if (G.enemies.some(e => !e.dead)) return;
    s.t -= dt; if (s.t > 0) return;
    if (s.wave >= 3) {
      s.done = true; A.play('portal'); G.banner('Qamal yorildi!', 'Portalga kir', '#ffd36b', 2.2);
      G.exitPortal = { x: lv.arena + 480, y: QM.GY - 80, r: 0, t: 0 }; return;
    }
    s.wave++; s.t = 1.4;
    const types = Object.keys(lv.info.types), n = 4 + s.wave * 2 + Math.floor(lv.info.wIdx / 2);
    for (let i = 0; i < n; i++) {
      const type = types[Math.floor(Math.random() * types.length)], x = lv.arena + 60 + Math.random() * 840;
      const e = new QM.Enemy(type, x, type === 'korshapalak' || type === 'arvoh' ? QM.rand(200, 290) : null, lv.z, Math.random() < lv.info.eliteCh + 0.05 * s.wave);
      e.active = true; e.aggro = true; if (e.state === 'patrol') e.state = 'chase'; G.enemies.push(e); G.spawnTotal++;
      G.parts.burst(x + 12, QM.GY - 30, 18, { color: ['#c25cff', '#000'], glow: 1, min: 40, max: 180, life: 0.5 });
    }
    G.banner(`${s.wave}-to‘lqin`, '', '#ff8a6a', 1.4); A.play('portal');
  }

  /* ================= Zona yakuni ================= */
  function calcStars() {
    const p = G.player, killK = G.spawnTotal ? G.kills / G.spawnTotal : 1;
    const hitLim = G.lv.info.kind === 'boss' ? 7 : 5;
    return 1 + (killK >= 0.7 ? 1 : 0) + (p.hitsTaken <= hitLim ? 1 : 0);
  }
  function completeZone(then) {
    const z = G.lv.z, p = G.player, pr = G.prog;
    G.lastStars = Math.max(pr.stars[z] || 0, calcStars()); pr.stars[z] = G.lastStars; G.lastGot = calcStars();
    pr.st = Object.assign({}, p.st);
    QM.calcUnlocked(pr);
    G.saveProg();
    then();
  }
  function openResult() {
    const z = G.lv.z, pr = G.prog;
    if (z >= QM.TOTAL_ZONES) return showWin();
    G.state = 'shop'; G.hideHud(); A.startMusic('menu');
    UI.openShop(G, pr.st, `${z}-zona yakunlandi!`, G.lastGot);
    const gateMsg = pr.gate && z === pr.unlocked ? `🔒 Keyingi dunyo yopiq: bu dunyoda ★ ${QM.GATE_STARS} kerak, sizda ${QM.worldStars(pr, pr.gate - 1)}. Zonalarni qayta o‘tib, yulduz yig‘ing!` : '';
    UI.el('shopGate').textContent = gateMsg;
    UI.el('btnNext').style.display = z + 1 > pr.unlocked ? 'none' : '';
  }
  function showWin() {
    const st = G.prog.st, stars = Object.values(G.prog.stars).reduce((a, b) => a + b, 0);
    G.state = 'win'; G.prog.won = 1; G.saveProg();
    UI.el('winStats').textContent = `Yakuniy daraja: ${st.lvl} · Qudrat: ${fmt(st.dmg)} · Yulduzlar: ${stars}/${QM.TOTAL_ZONES * 3}`;
    UI.show('scr-win'); G.hideHud(); A.startMusic('menu');
  }
  function enterExit() {
    const z = G.lv.z;
    A.play('portal'); A.stopMusic();
    const after = z === 100 ? 'z100' : z === 200 ? 'z200' : z === 400 ? 'z400' : z === 420 ? 'ending' : null;
    completeZone(() => { if (after) G.playStory(after, openResult, true); else openResult(); });
  }
  G.nextZone = function () { G.enterZone(Math.min(QM.TOTAL_ZONES, G.lv ? G.lv.z + 1 : G.prog.unlocked)); };

  /* ================= Yangilash ================= */
  G.update = function (dt) {
    G.time += dt;
    const p = G.player, lv = G.lv;
    if (I.pressed.pause) { G.pause(); if (G.state === 'pause') return; }

    if (G.cine) updateCine(dt);
    if (!G.cinematic) p.update(dt, G, I); else { p.t += dt; QM.moveBody(p, dt, lv); }
    if (!G.cine && lv.info.kind !== 'run') {
      if (!G.bossTriggered && p.x > lv.arena + 120) {
        G.bossTriggered = true;
        if (lv.info.kind === 'siege') startSiege();
        else {
          lv.minX = lv.arena;
          G.boss = new QM.Boss(lv.info.bossIdx, lv.arena + 760, lv);
          A.startMusic('boss'); A.play('roar'); G.shake = 14;
          G.banner(G.boss.d.name, '«' + G.boss.B.say.replace(/^«|»$/g, '') + '»', '#ff6a5a', 3.2);
          G.enemies.forEach(e => { if (!e.dead && e.x < lv.arena) e.dead = true; });
        }
      }
    }
    if (G.siege) updateSiege(dt);
    updateEye(dt);
    // Uyg'onishni boshlash sharti (210-zona)
    if (lv.info.kind === 'awaken' && G.boss && !G.awakened && G.boss.state !== 'intro' && (G.boss.hp < G.boss.maxHp * 0.6 || p.hp < p.st.maxHp * 0.35 || G.boss.fightT > 40)) G.startAwakening();

    const frozen = G.cine && (G.cine.phase === 'down' || G.cine.phase === 'rise');
    if (!frozen) {
      G.enemies.forEach(e => !e.dead && e.update(dt, G));
      if (G.boss && !G.boss.dead) G.boss.update(dt, G);
    }
    G.enemies = G.enemies.filter(e => !e.dead);

    // Snaryadlar
    for (const pr of G.projs) {
      pr.life -= dt; if (pr.grav) pr.vy += pr.grav * dt;
      if (pr.home && pr.from === 'enemy' && pr.life > 2) {
        const want = Math.atan2(p.cy - pr.y, p.cx - pr.x), cur = Math.atan2(pr.vy, pr.vx), sp = Math.hypot(pr.vx, pr.vy);
        let da = want - cur; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
        const na = cur + QM.clamp(da, -pr.home * dt, pr.home * dt);
        pr.vx = Math.cos(na) * sp; pr.vy = Math.sin(na) * sp;
        if (Math.random() < 0.5) G.parts.add({ x: pr.x, y: pr.y, life: 0.35, size: 4, color: '#5a1a8a', glow: 1 });
      }
      pr.x += pr.vx * dt; pr.y += pr.vy * dt;
      if (pr.life <= 0) { pr.dead = true; continue; }
      const box = { x: pr.x - pr.r, y: pr.y - pr.r, w: pr.r * 2, h: pr.r * 2 };
      if (pr.kind !== 'wave' && pr.kind !== 'slash' && !(pr.from === 'enemy' && G.lv.info.theme === 'void') && lv.solids.some(s => QM.overlap(box, s))) { pr.dead = true; G.parts.burst(pr.x, pr.y, 8, { color: pr.color, glow: 1, min: 40, max: 150, life: 0.3, size: 2.5 }); continue; }
      if (pr.from === 'player') {
        G.parts.add({ x: pr.x, y: pr.y, vx: -pr.vx * 0.05, life: 0.25, size: 5, color: pr.color, glow: 1 });
        for (const e of targets()) {
          if (pr.hitSet && pr.hitSet.has(e)) continue;
          if (QM.overlap(box, e)) {
            const aw = pr.dmg >= QM.AWAKEN_POWER, crit = aw || Math.random() < 0.12, dmg = aw ? pr.dmg : Math.round(pr.dmg * (crit ? 1.8 : 1) * QM.rand(0.9, 1.1));
            const dealt = e.hurt(dmg, Math.sign(pr.vx) * 200, G, { pierce: pr.kind === 'slash' || aw }); hitFx(pr.x, pr.y, crit, '#ffd36b');
            G.text(e.cx, e.y - 4, dmgTxt(dealt) + (crit ? '!' : ''), crit ? '#ffcf3a' : '#ffe9a8', crit ? 22 : 16);
            G.hitstop = 0.03; A.play('hit');
            if (pr.hitSet) pr.hitSet.add(e); else if (!pr.pierce) { pr.dead = true; break; }
          }
        }
      } else {
        if (pr.kind === 'wave' && Math.random() < 0.7) G.parts.add({ x: pr.x, y: QM.GY - QM.rand(0, 30), vx: 0, vy: -80, life: 0.4, size: 5, color: pr.color, glow: 1 });
        if (QM.overlap(box, p)) { p.hurt(pr.dmg, Math.sign(pr.vx) || 1, G); if (pr.kind !== 'wave') pr.dead = true; }
      }
    }
    G.projs = G.projs.filter(pr => !pr.dead);

    // Ogohlantirishlar → hujumlar
    for (const w of G.warnings) {
      w.t -= dt;
      if (w.t > 0 || w.done) continue;
      w.done = true;
      if (w.type === 'pillar') { G.hazards.push({ kind: 'pillar', x: w.x - 22, w: 44, y0: QM.GY - 140, y1: QM.GY, life: 0.4, max: 0.4, dmg: w.dmg, color: w.color }); A.play('impact'); G.shake = Math.max(G.shake, 5); }
      else if (w.type === 'bolt') { G.hazards.push({ kind: 'bolt', x: w.x - 18, w: 36, y0: 0, y1: QM.GY, life: 0.3, max: 0.3, dmg: w.dmg, color: w.color, bolt: QM.makeBolt(w.x, 0, w.x, QM.GY, 30) }); G.whiteFlash = Math.max(G.whiteFlash, 0.15); A.play('thunder'); }
      else if (w.type === 'beam') { const x0 = w.dir > 0 ? w.x : w.x - 1100; G.hazards.push({ kind: 'beam', x: x0, w: 1100, y0: w.y - 10, y1: w.y + 10, life: w.dur, max: w.dur, dmg: w.dmg, color: w.color }); A.play('blast'); G.shake = Math.max(G.shake, 8); }
      else if (w.type === 'lbolt') { // o'yinchining chaqmog'i
        G.hazards.push({ kind: 'bolt', mine: true, x: w.x - 20, w: 40, y0: 0, y1: QM.GY, life: 0.3, max: 0.3, dmg: w.dmg, color: '#ffe9a0', bolt: QM.makeBolt(w.x, 0, w.x, QM.GY, 30) }); A.play('thunder');
      }
      else G.addProj({ x: w.x, y: -20, vx: 0, vy: 700, r: 12, dmg: w.dmg, from: 'enemy', kind: 'orb', color: w.color, life: 1.5 });
    }
    G.warnings = G.warnings.filter(w => !w.done);
    for (const hz of G.hazards) {
      hz.life -= dt;
      const box = { x: hz.x, y: hz.y0, w: hz.w, h: hz.y1 - hz.y0 };
      if (hz.mine) { if (!hz.hit) { hz.hit = true; targets().forEach(e => { if (QM.overlap(box, e)) { const d = e.hurt(Math.round(hz.dmg), 0, G, { pierce: true }); G.text(e.cx, e.y - 4, dmgTxt(d), '#ffe9a0', 18); } }); } }
      else if (!hz.hit && QM.overlap(box, p)) { hz.hit = true; p.hurt(hz.dmg, Math.sign(p.cx - (hz.x + hz.w / 2)) || 1, G); }
    }
    G.hazards = G.hazards.filter(h => h.life > 0);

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
      if (Math.random() < 0.5 && Math.abs(ep.x - G.cam.x - W / 2) < W) G.parts.add({ x: ep.x + QM.rand(-40, 40), y: ep.y + QM.rand(-70, 70), vx: 0, vy: -30, life: 0.8, size: 2, color: '#bfefff', glow: 1 });
      if (ep.r > 50 && Math.abs(p.cx - ep.x) < 36 && Math.abs(p.cy - ep.y) < 95) { enterExit(); return; }
    }
    if (G.arrival) { G.arrival.t += dt; if (G.arrival.t > 1.8) G.arrival = null; }

    let tx = p.cx - W * 0.4 + p.face * 60;
    if (G.bossTriggered && ((G.boss && !G.boss.dead) || (G.siege && !G.siege.done))) tx = lv.arena;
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
    if (G.banners.length > 4) G.banners.splice(1, G.banners.length - 4);
  }

  /* ================= Chizish ================= */
  G.draw = function () {
    const lv = G.lv, p = G.player, t = G.time;
    const sx = (Math.random() - 0.5) * G.shake, sy = (Math.random() - 0.5) * G.shake;
    const cam = { x: G.cam.x, y: 0 };
    QM.drawLevelBack(ctx, lv, cam, t);
    drawEye(t);

    ctx.save(); ctx.translate(-Math.round(cam.x) + sx, sy);
    QM.drawLevelWorld(ctx, lv, cam, t);
    for (const w of G.warnings) {
      const a = 0.25 + 0.25 * Math.sin(t * 30);
      if (w.type === 'beam') {
        const x0 = w.dir > 0 ? w.x : w.x - 1100;
        ctx.fillStyle = `rgba(255,60,60,${a})`; ctx.fillRect(x0, w.y - 2, 1100, 4);
        ctx.fillStyle = `rgba(255,60,60,${a * 0.3})`; ctx.fillRect(x0, w.y - 11, 1100, 22);
        continue;
      }
      if (w.type === 'lbolt') continue;
      const gr = ctx.createLinearGradient(0, 0, 0, QM.GY); gr.addColorStop(0, 'rgba(255,60,60,0)'); gr.addColorStop(1, `rgba(255,60,60,${a})`);
      ctx.fillStyle = gr; ctx.fillRect(w.x - (w.type === 'pillar' ? 22 : 14), w.type === 'pillar' ? QM.GY - 140 : 0, w.type === 'pillar' ? 44 : 28, w.type === 'pillar' ? 140 : QM.GY);
      ctx.fillStyle = `rgba(255,80,80,${a + 0.3})`; ctx.beginPath(); ctx.ellipse(w.x, QM.GY, 22, 5, 0, 0, TAU); ctx.fill();
    }
    if (G.arrival) {
      const k = G.arrival.t, r = k < 0.4 ? k / 0.4 * 60 : k > 1.3 ? Math.max(0, 60 * (1 - (k - 1.3) / 0.5)) : 60;
      QM.drawPortal(ctx, G.arrival.x, G.arrival.y, r, t * 1.5);
    }
    if (G.exitPortal && Math.abs(G.exitPortal.x - cam.x - W / 2) < W) {
      QM.drawPortal(ctx, G.exitPortal.x, G.exitPortal.y, G.exitPortal.r, t * 1.5);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(G.exitPortal.end ? 'Keyingi zona ▶' : 'Portalga kiring ▶', G.exitPortal.x, G.exitPortal.y - 90);
    }
    for (const c of G.pickups) {
      if (Math.abs(c.x - cam.x - W / 2) > W * 0.6) continue;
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
    // Uyg'onish: sehrgar soyasi qahramon tepasida kuladi
    if (G.cine && (G.cine.phase === 'down' || G.cine.phase === 'rise')) {
      const a = G.cine.phase === 'down' ? Math.min(1, G.cine.t * 2) : Math.max(0, 1 - G.cine.t);
      ctx.save(); ctx.globalAlpha = a * 0.85;
      QM.drawFigure(ctx, Object.assign({}, QM.SORC_LOOK, { x: p.cx + 140, y: QM.GY - 30 + Math.sin(t * 2) * 6, s: 1.9, face: -1, t, pose: 'idle', armAng: -2.4, noShadow: true, power: { color: '#7aff5a', level: 1, bolts: true } }));
      ctx.restore();
    }
    if (G.state !== 'dying' || G.deathT > 1.0) {
      if (p.kneel) { QM.drawFigure(ctx, { x: p.cx, y: p.y + p.h, s: 0.9, face: p.face, t: p.t, pose: 'idle', kneel: true, body: '#2d4f8e', armor: '#e4c46c', cape: '#e8b54a', legs: '#22283a', skin: '#e8bf98', hair: '#3a2414', helm: 'hair', weapon: 'sword', blade: '#eef4ff', armAng: 0.5, power: G.cine && G.cine.phase === 'rise' ? { color: '#ffd36b', level: 1, bolts: true } : null }); }
      else p.draw(ctx);
    }
    if (G.cine && G.cine.phase === 'rise') { // osmonga ketgan nur ustuni
      const k = Math.min(1, G.cine.t / 3);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const gr = ctx.createLinearGradient(p.cx - 70 * k, 0, p.cx + 70 * k, 0); gr.addColorStop(0, 'rgba(255,220,120,0)'); gr.addColorStop(0.5, `rgba(255,240,200,${0.6 * k})`); gr.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = gr; ctx.fillRect(p.cx - 70 * k, -50, 140 * k, QM.GY + 50); ctx.restore();
    }

    for (const hz of G.hazards) {
      const a = hz.life / hz.max;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
      if (hz.kind === 'bolt') { QM.drawBolt(ctx, hz.bolt, a); QM.glow(ctx, hz.x + hz.w / 2, QM.GY, 60, hz.color, a); }
      else {
        const vertical = hz.kind === 'pillar';
        const gr = vertical ? ctx.createLinearGradient(hz.x, 0, hz.x + hz.w, 0) : ctx.createLinearGradient(0, hz.y0, 0, hz.y1);
        gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, hz.color); gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr; ctx.fillRect(hz.x, hz.y0 - (vertical ? 0 : 6), hz.w, hz.y1 - hz.y0 + (vertical ? 0 : 12));
        ctx.fillStyle = 'rgba(255,255,255,0.8)'; if (vertical) ctx.fillRect(hz.x + hz.w / 2 - 3, hz.y0, 6, hz.y1 - hz.y0); else ctx.fillRect(hz.x, (hz.y0 + hz.y1) / 2 - 2, hz.w, 4);
      }
      ctx.restore();
    }
    for (const pr of G.projs) {
      if (pr.kind === 'arrow') {
        const a = Math.atan2(pr.vy, pr.vx);
        ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(pr.x, pr.y); ctx.lineTo(pr.x - Math.cos(a) * 16, pr.y - Math.sin(a) * 16); ctx.stroke();
        QM.glow(ctx, pr.x, pr.y, 8, pr.color, 0.7);
      } else if (pr.kind === 'wave') {
        QM.glow(ctx, pr.x, QM.GY - 16, 34, pr.color, 0.9);
        ctx.fillStyle = pr.color; ctx.beginPath(); ctx.moveTo(pr.x - 14, QM.GY); ctx.lineTo(pr.x, QM.GY - 34 - Math.sin(t * 40) * 4); ctx.lineTo(pr.x + 14, QM.GY); ctx.fill();
      } else if (pr.kind === 'slash') { // nur to'lqini — yarim oy shaklida
        const f = Math.sign(pr.vx) || 1;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, pr.life * 2);
        QM.glow(ctx, pr.x, pr.y, 40, pr.color, 0.8);
        ctx.fillStyle = '#fff3c0'; ctx.beginPath(); ctx.ellipse(pr.x, pr.y, 10, 26, 0, -Math.PI / 2, Math.PI / 2, f < 0); ctx.ellipse(pr.x - f * 6, pr.y, 5, 22, 0, Math.PI / 2, -Math.PI / 2, f > 0); ctx.fill();
        ctx.restore();
      } else if (pr.kind === 'rock') {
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
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (p.hp < p.st.maxHp * 0.25 && G.state === 'play' && !G.cine) { ctx.fillStyle = `rgba(160,0,0,${0.12 + 0.08 * Math.sin(t * 6)})`; ctx.fillRect(0, 0, W, H); }
    if (G.redFlash > 0) { ctx.fillStyle = `rgba(255,30,30,${G.redFlash * 0.5})`; ctx.fillRect(0, 0, W, H); }
    if (G.whiteFlash > 0) { ctx.fillStyle = `rgba(255,248,230,${G.whiteFlash * 0.7})`; ctx.fillRect(0, 0, W, H); }

    if (!(G.cine && G.cine.phase === 'rise')) QM.HUD.draw(ctx, G);
    drawCineOverlay();
    drawBanner();
    if (G.state === 'dying') { ctx.fillStyle = `rgba(0,0,0,${1 - G.deathT / 1.4})`; ctx.fillRect(0, 0, W, H); }
  };

  /** Qudrat hisoblagichi (10 → 10 000 000) */
  function drawCineOverlay() {
    const c = G.cine; if (!c) return;
    if (c.phase === 'down' || c.phase === 'rise' || c.phase === 'destroy') { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 44); ctx.fillRect(0, H - 44, W, 44); }
    if (c.phase !== 'rise') return;
    const k = Math.min(1, c.t / 3.6);
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 22px Georgia, serif'; ctx.fillStyle = '#fff3c0'; ctx.shadowColor = '#ffb43a'; ctx.shadowBlur = 20;
    ctx.fillText('QUDRAT', W / 2, 190);
    ctx.font = `bold ${46 + k * 34}px Georgia, serif`;
    const gr = ctx.createLinearGradient(0, 210, 0, 290); gr.addColorStop(0, '#fffbe8'); gr.addColorStop(0.5, '#ffd36b'); gr.addColorStop(1, '#c0801a');
    ctx.fillStyle = gr; ctx.fillText(fmt(c.power), W / 2 + (Math.random() - 0.5) * k * 8, 250);
    ctx.restore();
  }

  function drawBanner() {
    const b = G.banners[0]; if (!b) return;
    const a = Math.min(1, b.t / 0.3, (b.dur - b.t) / 0.4);
    ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const y = 150;
    ctx.font = 'italic 15px Georgia, serif';
    const subW = b.sub ? Math.min(820, ctx.measureText(b.sub).width) : 0, two = b.sub && ctx.measureText(b.sub).width > 820;
    const bw = Math.max(680, subW + 80);
    const gr = ctx.createLinearGradient(W / 2 - bw / 2, 0, W / 2 + bw / 2, 0);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.65)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr; ctx.fillRect(W / 2 - bw / 2, y - 34, bw, b.sub ? (two ? 96 : 74) : 52);
    ctx.font = 'bold 30px Georgia, serif'; ctx.fillStyle = b.color; ctx.shadowColor = b.color; ctx.shadowBlur = 14;
    ctx.fillText(b.title, W / 2, y - 6); ctx.shadowBlur = 0;
    if (b.sub) {
      ctx.font = 'italic 15px Georgia, serif'; ctx.fillStyle = '#f4ead2';
      if (two) { ctx.textAlign = 'left'; QM.wrapText(ctx, b.sub, W / 2 - 410, y + 24, 820, 20); } else ctx.fillText(b.sub, W / 2, y + 24);
    }
    ctx.restore();
  }

  /** Bosh menyu foni */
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
  G.frame = function (dt) {
    ctx.setTransform(QM.pxScale, 0, 0, QM.pxScale, 0, 0);
    switch (G.state) {
      case 'intro':
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
        break;
      case 'story':
        ST.update(dt, I); if (G.state === 'story') ST.draw(ctx);
        break;
      case 'play':
        if (G.slowmo > 0) { G.slowmo -= dt; dt *= 0.35; }
        if (G.hitstop > 0) { G.hitstop -= dt; updateFx(dt * 0.2); } else G.update(dt);
        if (G.lv && (G.state === 'play' || G.state === 'dying' || G.state === 'pause')) G.draw();
        break;
      case 'dying':
        G.slowmo -= dt; G.deathT -= dt; updateFx(dt * 0.4); G.draw();
        if (G.deathT <= 0) { G.state = 'dead'; UI.show('scr-dead'); G.hideHud(); }
        break;
      case 'pause': case 'shop': case 'dead': case 'win': case 'map':
        if (G.lv) G.draw(); else drawMenu(dt);
        if (G.state === 'pause' && I.pressed.pause) G.resume();
        break;
      default:
        drawMenu(dt);
    }
    I.endFrame();
  };
  function frame(ts) {
    const dt = Math.min(0.033, (ts - last) / 1000 || 0); last = ts;
    G.frame(dt);
    requestAnimationFrame(frame);
  }

  /* ================= Ishga tushirish ================= */
  window.addEventListener('resize', () => QM.fit(canvas));
  window.addEventListener('orientationchange', () => setTimeout(() => QM.fit(canvas), 200));
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play') G.pause(); });
  canvas.addEventListener('pointerdown', () => { if (G.state === 'story') ST.advance(); });
  QM.fit(canvas);
  G.loadProg();
  UI.init(G);
  const unlock = () => { QM.Audio.init(); if (G.state === 'menu' && !QM.Audio.musicTimer) A.startMusic('menu'); };
  window.addEventListener('pointerdown', unlock); window.addEventListener('keydown', unlock);
  G.state = 'menu'; UI.refreshMenu(); UI.show('scr-menu');
  requestAnimationFrame(frame);
})(window.QM);
