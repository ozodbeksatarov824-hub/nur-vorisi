'use strict';
/* =========================================================
   Qudrat merosi — Dushmanlar va bosslar
   ========================================================= */
(function (QM) {
  const TAU = Math.PI * 2, A = QM.Audio;

  /* ---------- Oddiy dushman turlari ---------- */
  const TYPES = {
    soya: { name: 'Soya jangchi', w: 24, h: 48, hp: 34, dmg: 10, speed: 85, xp: 12, gold: [2, 5], ai: 'walker', range: 44, cool: 1.1, s: 0.8 },
    korshapalak: { name: 'Qon ko‘rshapalagi', w: 30, h: 22, hp: 20, dmg: 8, speed: 150, xp: 10, gold: [1, 4], ai: 'flyer' },
    kamonchi: { name: 'Suyak kamonchi', w: 22, h: 48, hp: 28, dmg: 9, speed: 60, xp: 16, gold: [3, 6], ai: 'archer', s: 0.8 },
    zirhli: { name: 'Zirhli qo‘riqchi', w: 32, h: 62, hp: 95, dmg: 18, speed: 55, xp: 34, gold: [6, 12], ai: 'walker', range: 56, cool: 1.6, heavy: true, s: 1.05 },
    // ---- Zulmat qo'shini ----
    zqilich: { name: 'Zulmat qilichbozi', w: 24, h: 50, hp: 42, dmg: 11, speed: 95, xp: 15, gold: [3, 6], ai: 'walker', range: 46, cool: 1.0, s: 0.84 },
    zqilichE: { name: 'Elita zulmat qilichbozi', w: 28, h: 58, hp: 115, dmg: 16, speed: 108, xp: 42, gold: [8, 14], ai: 'walker', range: 52, cool: 0.9, s: 0.96, elite: true, combo: 2 },
    znayza: { name: 'Zulmat nayzachisi', w: 24, h: 50, hp: 40, dmg: 12, speed: 80, xp: 16, gold: [3, 6], ai: 'walker', range: 74, cool: 1.3, s: 0.84, thrust: true },
    znayzaE: { name: 'Elita zulmat nayzachisi', w: 28, h: 58, hp: 105, dmg: 18, speed: 92, xp: 42, gold: [8, 14], ai: 'walker', range: 84, cool: 1.1, s: 0.96, elite: true, thrust: true, lunge: true },
    zkamon: { name: 'Zulmat kamonchisi', w: 22, h: 50, hp: 30, dmg: 10, speed: 65, xp: 17, gold: [3, 7], ai: 'archer', s: 0.84 },
    zkamonE: { name: 'Elita zulmat kamonchisi', w: 26, h: 56, hp: 80, dmg: 13, speed: 75, xp: 40, gold: [8, 13], ai: 'archer', s: 0.94, elite: true, volley: 3 },
    zsehr: { name: 'Zulmat sehrgari', w: 24, h: 52, hp: 48, dmg: 14, speed: 60, xp: 26, gold: [5, 9], ai: 'caster', s: 0.86 },
    zkatapulta: { name: 'Zulmat katapultasi', w: 64, h: 44, hp: 170, dmg: 22, speed: 0, xp: 48, gold: [10, 18], ai: 'siege', heavy: true },
  };
  QM.ENEMY_TYPES = TYPES;

  // Bosqichga qarab dushman ranglari
  const TINT = [
    { cape: '#1e3a24', eye: '#ff3a4a' },
    { cape: '#1e2e4a', eye: '#6ff3ff' },
    { cape: '#4a1a0e', eye: '#ffcc3a' },
    { cape: '#3a0f2a', eye: '#ff2a3a' },
  ];

  class Enemy {
    constructor(type, x, y, stage) {
      const d = TYPES[type];
      this.type = type; this.d = d; this.w = d.w; this.h = d.h;
      this.x = x; this.y = y == null ? QM.GY - d.h - 1 : y; this.baseY = this.y; this.home = x;
      this.vx = 0; this.vy = 0; this.face = -1; this.t = Math.random() * 5;
      this.state = d.ai === 'flyer' ? 'hover' : 'patrol'; this.timer = 0; this.cool = 0.5 + Math.random();
      this.flash = 0; this.stun = 0; this.dead = false; this.atk = 0; this.stage = stage;
      const m = 1 + 0.5 * stage;
      this.maxHp = this.hp = Math.round(d.hp * m);
      this.dmg = Math.round(d.dmg * (1 + 0.32 * stage));
      this.xp = Math.round(d.xp * (1 + 0.3 * stage));
      this.tint = TINT[stage] || TINT[0];
      this.active = false; // faqat kamera yaqinida ishlaydi
    }
    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }

    update(dt, g) {
      this.t += dt; this.flash -= dt; this.cool -= dt;
      const p = g.player, dx = p.cx - this.cx, adx = Math.abs(dx), ady = Math.abs(p.cy - this.cy);
      if (!this.active) { if (Math.abs(this.cx - (g.cam.x + 480)) < 640) this.active = true; else return; }

      if (this.stun > 0) {
        this.stun -= dt; this.vx *= Math.pow(0.01, dt);
        if (this.d.ai === 'flyer') { this.x += this.vx * dt; this.y += this.vy * dt; this.vy *= 0.9; }
        else QM.moveBody(this, dt, g.lv);
        return;
      }

      const d = this.d;
      if (d.ai === 'flyer') return this.updateFlyer(dt, g, dx, p);
      if (d.ai === 'siege') return this.updateSiege(dt, g, dx, p);
      this.blink = (this.blink || 0) - dt;

      const edgeOk = QM.groundAt(g.lv, this.cx + this.face * (this.w / 2 + 6), this.y + this.h + 2);
      switch (this.state) {
        case 'patrol':
          this.vx = this.face * d.speed * 0.45;
          if (this.x < this.home - 130) this.face = 1;
          if (this.x > this.home + 130) this.face = -1;
          if (!edgeOk || this.hitWall) { this.face *= -1; this.vx = 0; }
          if (adx < 360 && ady < 110) this.state = 'chase';
          break;
        case 'chase':
          this.face = Math.sign(dx) || 1;
          if (d.ai === 'archer' || d.ai === 'caster') {
            // Kamonchi va sehrgar masofa saqlaydi
            const near = d.ai === 'caster' ? 240 : 190, far = d.ai === 'caster' ? 420 : 360;
            this.vx = adx < near ? -this.face * d.speed : adx > far ? this.face * d.speed : 0;
            const backOk = QM.groundAt(g.lv, this.cx + Math.sign(this.vx) * (this.w / 2 + 6), this.y + this.h + 2);
            if (!backOk) this.vx = 0;
            // Sehrgar juda yaqinlashganda orqaga sakrab ko'chadi
            if (d.ai === 'caster' && adx < 120 && this.blink <= 0) this.teleport(g, -this.face * 230);
            if (this.cool <= 0 && adx < 560) { this.state = 'windup'; this.timer = d.ai === 'caster' ? 0.75 : 0.55; this.vx = 0; }
          } else {
            this.vx = adx > d.range - 8 ? this.face * d.speed : 0;
            if (!edgeOk) this.vx = 0;
            if (adx < d.range && ady < 60 && this.cool <= 0) { this.state = 'windup'; this.timer = d.heavy ? 0.6 : 0.38; this.vx = 0; }
          }
          if (adx > 560) this.state = 'patrol';
          break;
        case 'windup':
          this.vx = 0; this.timer -= dt; this.face = Math.sign(dx) || this.face;
          if (this.timer <= 0) {
            if (d.ai === 'archer') { this.shoot(g, p); this.state = 'chase'; this.cool = d.volley ? 2.4 : 2.0; }
            else if (d.ai === 'caster') { this.cast(g, p); this.state = 'chase'; this.cool = 2.6; }
            else {
              this.state = 'strike'; this.timer = 0.22; this.vx = this.face * (d.lunge ? 430 : 160);
              g.enemyMelee(this, d.range + (d.lunge ? 26 : 8));
            }
          }
          break;
        case 'strike':
          this.timer -= dt; this.vx *= 0.85;
          if (this.timer <= 0) {
            // Elita qilichboz ketma-ket ikki marta uradi
            this.hits = (this.hits || 0) + 1;
            if (d.combo && this.hits < d.combo) { this.state = 'windup'; this.timer = 0.16; }
            else { this.hits = 0; this.state = 'chase'; this.cool = d.cool; }
          }
          break;
      }
      QM.moveBody(this, dt, g.lv);
      if (this.y > 700) this.dead = true;
      const ranged = d.ai === 'archer' || d.ai === 'caster';
      this.atk = this.state === 'windup' && !ranged ? 0.02 : this.state === 'strike' ? 0.1 + (1 - this.timer / 0.22) * 0.9 : 0;
      // Teginish zarari
      if (QM.overlap(this, p) && this.state !== 'patrol') p.hurt(Math.round(this.dmg * 0.5), Math.sign(dx) || 1, g);
    }

    updateFlyer(dt, g, dx, p) {
      const dist = Math.hypot(dx, p.cy - this.cy);
      if (this.state === 'hover') {
        this.vx = Math.cos(this.t * 0.9) * 70; this.vy = (this.baseY + Math.sin(this.t * 2.2) * 22 - this.y) * 3;
        this.face = Math.sign(dx) || 1;
        if (dist < 360 && this.cool <= 0) {
          this.state = 'swoop'; this.timer = 1.2;
          const n = Math.max(1, dist); this.vx = dx / n * this.d.speed * 1.9; this.vy = (p.cy - this.cy) / n * this.d.speed * 1.9;
          A.play('shoot');
        }
      } else if (this.state === 'swoop') {
        this.timer -= dt;
        if (QM.overlap(this, p)) { p.hurt(this.dmg, Math.sign(this.vx) || 1, g); this.timer = 0; }
        if (this.timer <= 0) { this.state = 'return'; this.timer = 1.0; this.vy = -160; this.vx *= -0.3; }
      } else {
        this.timer -= dt; this.vy = (this.baseY - this.y) * 2;
        if (this.timer <= 0) { this.state = 'hover'; this.cool = 1.4 + Math.random(); }
      }
      this.x += this.vx * dt; this.y += this.vy * dt;
      this.y = Math.min(this.y, QM.GY - this.h - 4);
    }

    shoot(g, p) {
      const sx = this.cx + this.face * 14, sy = this.y + 16, dx = p.cx - sx, dy = p.cy - sy;
      const sp = 430, tt = Math.max(0.3, Math.abs(dx) / sp), grav = 320, n = this.d.volley || 1;
      for (let i = 0; i < n; i++) {
        const k = i - (n - 1) / 2; // elita kamonchi yelpig'ich shaklida 3 ta o'q otadi
        g.addProj({ x: sx, y: sy, vx: Math.sign(dx) * sp * (1 + k * 0.08), vy: (dy - 0.5 * grav * tt * tt) / tt + k * 70, grav, r: 5, dmg: this.dmg, from: 'enemy', kind: 'arrow', color: this.d.elite ? '#ff3a4a' : this.tint.eye, life: 3 });
      }
      A.play('shoot');
    }

    /** Sehrgar: nishonga intiluvchi zulmat shari */
    cast(g, p) {
      const sx = this.cx + this.face * 18, sy = this.y + 8, a = Math.atan2(p.cy - sy, p.cx - sx);
      g.addProj({ x: sx, y: sy, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 9, dmg: this.dmg, from: 'enemy', kind: 'orb', color: '#b45cff', life: 4, home: 1.6 });
      g.parts.burst(sx, sy, 14, { color: ['#b45cff', '#2a0a3a'], glow: 1, min: 40, max: 160, life: 0.4, size: 3 });
      A.play('magic');
    }

    /** Sehrgarning qisqa teleporti (faqat yer bor joyga) */
    teleport(g, off) {
      const nx = QM.clamp(this.x + off, g.lv.minX + 10, g.lv.maxX - this.w - 10);
      if (!QM.groundAt(g.lv, nx + this.w / 2, this.y + this.h + 2)) { this.blink = 1; return; }
      g.parts.burst(this.cx, this.cy, 22, { color: ['#b45cff', '#000000'], glow: 1, min: 40, max: 200, life: 0.5 });
      this.x = nx; this.blink = 4;
      g.parts.burst(this.cx, this.cy, 22, { color: ['#b45cff', '#000000'], glow: 1, min: 40, max: 200, life: 0.5 });
      A.play('dash');
    }

    /** Katapulta: joyidan qimirlamaydi, o'yinchiga tosh otadi */
    updateSiege(dt, g, dx, p) {
      this.face = Math.sign(dx) || -1; this.vx = 0; this.fired = (this.fired || 9) + dt;
      QM.moveBody(this, dt, g.lv);
      const adx = Math.abs(dx);
      if (this.state === 'windup') {
        this.timer -= dt;
        if (this.timer <= 0) {
          const sx = this.cx + this.face * 12, sy = this.y - 8, T = 1.15, grav = 620;
          const tx = p.cx + p.vx * 0.35, ty = QM.GY - 12;
          g.addProj({ x: sx, y: sy, vx: (tx - sx) / T, vy: (ty - sy - 0.5 * grav * T * T) / T, grav, r: 9, dmg: this.dmg, from: 'enemy', kind: 'rock', color: '#ff7a3a', life: 3, tx });
          A.play('impact'); g.shake = Math.max(g.shake, 3);
          this.state = 'chase'; this.cool = 3.2; this.fired = 0;
        }
      } else if (this.cool <= 0 && adx < 720 && adx > 90) { this.state = 'windup'; this.timer = 0.9; }
      this.arm = this.state === 'windup' ? -0.6 - (1 - this.timer / 0.9) * 0.45 : this.fired < 0.3 ? 0.9 : -0.6;
    }

    /** Zarba olish. kx — itarib yuborish tezligi */
    hurt(dmg, kx, g) {
      if (this.dead) return;
      this.hp -= dmg; this.flash = 0.12;
      const heavy = this.d.heavy || this.d.elite;
      this.vx = this.d.ai === 'siege' ? 0 : kx * (this.d.heavy ? 0.35 : this.d.elite ? 0.6 : 1);
      if (this.d.ai === 'siege') this.vy = 0; else if (this.d.ai !== 'flyer') this.vy = heavy ? -60 : -220; else this.vy = -60;
      this.stun = heavy ? 0.12 : 0.32;
      if (!heavy && this.state === 'windup') this.state = 'chase';
      if (this.state === 'patrol' || this.state === 'hover') this.state = this.d.ai === 'flyer' ? 'return' : 'chase';
      if (this.hp <= 0) { this.dead = true; g.onEnemyDeath(this); }
    }

    draw(ctx, g) {
      const fl = this.flash > 0, t = this.t;
      if (this.type === 'korshapalak') return drawBat(ctx, this.cx, this.cy, t, this.face, fl, this.tint.eye);
      const base = { x: this.cx, y: this.y + this.h, s: this.d.s, face: this.face, t, flash: fl, attack: this.atk, pose: Math.abs(this.vx) > 15 ? 'run' : 'idle', eyes: this.tint.eye, eyeGlow: 0.9 };
      if (this.type === 'soya') {
        // Soya jangchi — atrofida qora tutun
        QM.drawFigure(ctx, Object.assign(base, { body: '#16101e', legs: '#0c0810', helm: 'hood', hoodC: '#0d0812', cape: this.tint.cape, weapon: 'sword', blade: '#7a6a8a', trail: '#a04aff' }));
        if (Math.random() < 0.3) g.parts.add({ x: this.cx + QM.rand(-10, 10), y: this.y + QM.rand(10, this.h), vy: -30, life: 0.6, size: 4, color: 'rgba(20,10,30,0.6)' });
      } else if (this.type === 'kamonchi') {
        QM.drawFigure(ctx, Object.assign(base, { body: '#c8bea6', armor: '#6a5a44', legs: '#b8ae96', skin: '#ddd4c0', helm: 'helm', helmC: '#5a4a3a', weapon: 'bow', armAng: -Math.PI / 2, draw: this.state === 'windup' }));
      } else if (this.type === 'zirhli') {
        QM.drawFigure(ctx, Object.assign(base, { body: '#2a2a34', armor: '#6a6a78', legs: '#1a1a20', helm: 'horns', helmC: '#3a3a44', hornC: '#9a9aa8', cape: this.tint.cape, weapon: 'spear', blade: '#c0c8d0', trail: '#ff6a3a' }));
      } else if (this.type === 'zkatapulta') {
        this.drawSiege(ctx, g);
      } else if (ZLOOK[this.type]) {
        const L = ZLOOK[this.type], d = this.d;
        if (d.elite) QM.glow(ctx, this.cx, this.cy, 46, 'rgba(255,40,60,0.35)');
        const extra = { cape: L.cape || this.tint.cape, eyeGlow: d.elite ? 0.8 : 0.45 };
        if (d.elite) extra.power = { color: '#ff3a4a', level: 0.45, bolts: this.state === 'windup' };
        else if (d.ai === 'caster') extra.power = { color: '#b45cff', level: this.state === 'windup' ? 0.8 : 0.3, bolts: this.state === 'windup' };
        if (d.thrust) { // nayza oldinga sanchiladi
          const k = this.state === 'strike' ? 1 - this.timer / 0.22 : 0;
          extra.attack = 0; extra.thrust = this.state === 'windup' ? -0.6 : this.state === 'strike' ? Math.sin(k * Math.PI) : 0;
        }
        if (d.ai === 'archer') { extra.armAng = -Math.PI / 2; extra.draw = this.state === 'windup'; }
        if (d.ai === 'caster') { extra.armAng = this.state === 'windup' ? -2.5 : -0.5; extra.orbPow = this.state === 'windup' ? 1.6 + Math.sin(this.t * 30) * 0.3 : 1; }
        QM.drawFigure(ctx, Object.assign(base, L, extra));
        if (d.ai === 'caster' && this.state === 'windup') QM.glow(ctx, this.cx + this.face * 18, this.y + 4, 30, 'rgba(180,92,255,0.8)');
      }
      // Hujumga tayyorlanish belgisi
      if (this.state === 'windup') { ctx.fillStyle = '#ff4a4a'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', this.cx, this.y - 14); }
      // Jon chizig'i (zarba olgandan keyin)
      if (this.hp < this.maxHp) {
        const w = 30, k = this.hp / this.maxHp;
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(this.cx - w / 2 - 1, this.y - 10, w + 2, 5);
        ctx.fillStyle = '#e8364a'; ctx.fillRect(this.cx - w / 2, this.y - 9, w * k, 3);
      }
    }
  }
  QM.Enemy = Enemy;

  /* Zulmat askarlarining tashqi ko'rinishi: oqish-kulrang teri, qora po'lat,
     elitalarda qon-qizil zirh va qizil nur */
  const ZSKIN = '#b9a89c';
  const ZLOOK = {
    zqilich: { body: '#2a1a2e', armor: '#4a4250', legs: '#140c16', boots: '#0c070e', skin: ZSKIN, helm: 'helm', helmC: '#2e2834', weapon: 'sword', blade: '#9a8aaa', guard: '#5a4a60', trail: '#a04aff', eyes: '#ff3a4a' },
    zqilichE: { body: '#2a0f16', armor: '#7a1a26', legs: '#14080c', boots: '#0c0508', skin: ZSKIN, helm: 'horns', helmC: '#1a0a10', hornC: '#d8c8b8', cape: '#4a0812', weapon: 'sword', blade: '#c8b8c8', bladeGlow: '#ff3a4a', guard: '#d4a83a', trail: '#ff3a4a', emblem: '#ff3a4a', eyes: '#ff3a4a' },
    znayza: { body: '#22182a', armor: '#3e3846', legs: '#120c16', boots: '#0c070e', skin: ZSKIN, helm: 'helm', helmC: '#2a2430', plume: '#5a0f1f', weapon: 'spear', blade: '#a8a0b0', trail: '#c05aff', eyes: '#ff3a4a' },
    znayzaE: { body: '#2a0f16', armor: '#6a1420', legs: '#14080c', boots: '#0c0508', skin: ZSKIN, helm: 'helm', helmC: '#1a0a10', plume: '#ff3a4a', cape: '#4a0812', weapon: 'spear', blade: '#e0d0d8', trail: '#ff3a4a', emblem: '#ff3a4a', eyes: '#ff3a4a' },
    zkamon: { body: '#2a1e1a', legs: '#16100e', boots: '#0c0806', skin: ZSKIN, helm: 'hood', hoodC: '#1c1218', weapon: 'bow', bowC: '#3a2418', eyes: '#ff3a4a' },
    zkamonE: { body: '#2a0f16', armor: '#5a1420', legs: '#14080c', boots: '#0c0508', skin: ZSKIN, helm: 'hood', hoodC: '#3a0812', cape: '#3a0812', weapon: 'bow', bowC: '#1a0a0a', emblem: '#ff3a4a', eyes: '#ff3a4a' },
    zsehr: { body: '#1a0f24', robe: '#160c20', trim: '#7a3aa0', legs: '#0c0810', skin: '#a89ab0', helm: 'hood', hoodC: '#120a1a', cape: '#24102e', weapon: 'staff', orb: '#b45cff', emblem: '#b45cff', eyes: '#c77dff' },
  };

  /** Zulmat katapultasi va uni boshqaruvchi askar */
  Enemy.prototype.drawSiege = function (ctx) {
    const f = this.face, bx = this.cx, by = this.y + this.h, fl = this.flash > 0;
    QM.drawFigure(ctx, { x: bx - f * 40, y: by, s: 0.8, face: f, t: this.t, pose: 'idle', body: '#22182a', legs: '#120c16', skin: ZSKIN, helm: 'hood', hoodC: '#1c1218',
      armAng: this.state === 'windup' ? -1.6 : -0.9, eyes: '#ff3a4a', eyeGlow: 0.4, flash: fl, weapon: null });
    ctx.save(); ctx.translate(bx, by); ctx.scale(f, 1);
    if (fl) ctx.filter = 'brightness(3)';
    QM.drawCatapult(ctx, 0, 0, 0.95, this.arm == null ? -0.6 : this.arm);
    ctx.filter = 'none';
    // Zulmat ko'zi belgisi va temir qoplamalar
    ctx.fillStyle = '#2a2430'; ctx.fillRect(-30, -15, 6, 7); ctx.fillRect(24, -15, 6, 7);
    ctx.fillStyle = '#ff3a4a'; ctx.beginPath(); ctx.ellipse(0, -12, 4, 2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(0, -12, 0.9, 1.8, 0, 0, TAU); ctx.fill();
    ctx.restore();
    QM.glow(ctx, bx, by - 12, 14, 'rgba(255,40,60,0.6)');
  };

  function drawBat(ctx, x, y, t, face, fl, eye) {
    const f = Math.sin(t * 18);
    ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
    ctx.fillStyle = fl ? '#fff' : '#1a0c16';
    for (const sgn of [-1, 1]) {
      ctx.save(); ctx.scale(sgn, 1);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, -16 * f - 6, 24, -8 * f);
      ctx.lineTo(20, 2); ctx.lineTo(15, -1); ctx.lineTo(11, 4); ctx.lineTo(6, 1); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.beginPath(); ctx.ellipse(0, 1, 7, 9, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-5, -6); ctx.lineTo(-4, -13); ctx.lineTo(-1, -7); ctx.moveTo(5, -6); ctx.lineTo(4, -13); ctx.lineTo(1, -7); ctx.fill();
    ctx.fillStyle = eye; ctx.fillRect(1, -3, 2.5, 2); ctx.fillRect(-3.5, -3, 2.5, 2);
    ctx.restore();
    QM.glow(ctx, x, y - 2, 10, eye, 0.4);
  }

  /* =========================================================
     BOSSLAR
     Har boss hujum "pattern"lari ro'yxatidan tasodifiy tanlaydi.
     Joni 50% dan tushganda 2-faza: tezroq va shafqatsizroq.
     ========================================================= */
  const BOSSES = {
    qoriqchi: {
      name: 'O‘rmon qo‘riqchisi', hp: 460, dmg: 16, w: 46, h: 104, s: 1.75, speed: 120, xp: 160, gold: 60,
      patterns: ['charge', 'slam', 'volley'], proj: '#9be36b',
      look: { body: '#3b2a1a', armor: '#4f7f36', cape: '#2a4a1a', legs: '#2a1c10', helm: 'horns', helmC: '#2a1c10', hornC: '#8a6a3a', eyes: '#9dff7a', skin: '#5a4630', weapon: 'spear', blade: '#9be36b', trail: '#9be36b', glow: 'rgba(120,255,120,0.25)' },
    },
    muz: {
      name: 'Muz golemi', hp: 720, dmg: 20, w: 50, h: 110, s: 1.85, speed: 110, xp: 260, gold: 90,
      patterns: ['rain', 'charge', 'slam', 'volley'], proj: '#aeeaff',
      look: { body: '#4a6f8f', armor: '#bfe6ff', cape: '#2a4a6a', legs: '#2a4a6a', helm: 'helm', helmC: '#d8f2ff', plume: '#7ff3ff', eyes: '#7ff3ff', skin: '#9cc8e0', weapon: 'sword', blade: '#dff6ff', bladeGlow: '#7ff3ff', trail: '#7ff3ff', glow: 'rgba(120,220,255,0.3)' },
    },
    olov: {
      name: 'Olov sarkardasi', hp: 980, dmg: 24, w: 50, h: 112, s: 1.9, speed: 130, xp: 380, gold: 130,
      patterns: ['volley', 'rain', 'charge', 'slam', 'summon'], proj: '#ff8a3a',
      look: { body: '#4a1a10', armor: '#ff7a2a', cape: '#8a1a10', legs: '#2a0a06', helm: 'horns', helmC: '#2a0a06', hornC: '#ffb36b', eyes: '#ffd24a', skin: '#3a2a20', weapon: 'spear', blade: '#ffcf6a', trail: '#ff8a3a', glow: 'rgba(255,120,40,0.35)' },
    },
    lord: {
      name: 'Zulmat lordi', hp: 1500, dmg: 28, w: 50, h: 116, s: 1.95, speed: 140, xp: 600, gold: 250,
      patterns: ['teleport', 'volley', 'rain', 'charge', 'summon', 'slam', 'teleport'], proj: '#c25cff',
      look: { body: '#24132e', armor: '#5b2a6e', cape: '#4a0f22', legs: '#120a16', skin: '#a89ab0', helm: 'horns', helmC: '#120a18', hornC: '#e8e0d0', eyes: '#ff2a3a', weapon: 'sword', blade: '#9a8aaa', bladeGlow: '#b45cff', trail: '#b45cff', glow: 'rgba(160,40,220,0.4)' },
    },
  };
  QM.BOSSES = BOSSES;

  class Boss {
    constructor(kind, x, lv) {
      const d = BOSSES[kind];
      this.kind = kind; this.d = d; this.isBoss = true; this.lv = lv;
      this.w = d.w; this.h = d.h; this.x = x; this.y = QM.GY - d.h - 1;
      this.vx = 0; this.vy = 0; this.face = -1; this.t = 0;
      this.maxHp = this.hp = d.hp; this.state = 'intro'; this.timer = 2.0;
      this.flash = 0; this.alpha = 1; this.phase = 1; this.lastPat = ''; this.dead = false; this.atk = 0; this.air = 0;
      this.shownHp = this.hp; this.dmg = d.dmg;
    }
    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }

    update(dt, g) {
      this.t += dt; this.flash -= dt;
      this.shownHp = QM.lerp(this.shownHp, this.hp, Math.min(1, dt * 4));
      const p = g.player, dx = p.cx - this.cx, d = this.d, ar = this.lv.arena;
      // 2-faza
      if (this.phase === 1 && this.hp < this.maxHp * 0.5) {
        this.phase = 2; this.state = 'roar'; this.timer = 1.1; this.vx = 0; this.alpha = 1;
        A.play('roar'); g.shake = 16; g.banner(d.name + ' g‘azablandi!', 'Ikkinchi bosqich — ehtiyot bo‘l!', '#ff6a5a');
        g.parts.burst(this.cx, this.cy, 60, { color: [d.proj, '#ffffff'], glow: 1, min: 100, max: 500, life: 0.9, size: 4 });
      }
      const spd = this.phase === 2 ? 1.35 : 1;

      switch (this.state) {
        case 'intro': case 'roar':
          this.vx = 0; this.timer -= dt;
          if (this.timer <= 0) { this.state = 'idle'; this.timer = 0.7; }
          break;
        case 'idle':
          this.face = Math.sign(dx) || this.face;
          this.vx = Math.abs(dx) > 150 ? this.face * d.speed * 0.55 * spd : 0;
          this.timer -= dt * spd;
          if (this.timer <= 0) this.choose(g);
          break;
        case 'charge_w':
          this.vx = 0; this.timer -= dt;
          if (this.timer <= 0) { this.state = 'charge'; this.timer = 1.4; A.play('dash'); }
          break;
        case 'charge':
          this.vx = this.face * d.speed * 4.3 * spd; this.timer -= dt;
          if (Math.random() < 0.6) g.parts.add({ x: this.cx - this.face * 20, y: this.y + this.h - 4, vx: -this.face * 60, vy: -40, life: 0.5, size: 6, color: 'rgba(120,100,90,0.6)' });
          if (this.hitWall || this.timer <= 0) {
            if (this.hitWall) { g.shake = 12; A.play('impact'); this.state = 'recover'; this.timer = 1.0; } // devorga urilib, karaxt bo'ladi
            else { this.state = 'recover'; this.timer = 0.4; }
            this.vx = 0;
          }
          break;
        case 'slam_w':
          this.vx = 0; this.timer -= dt;
          if (this.timer <= 0) {
            this.state = 'slam'; this.air = 0; this.vy = -980;
            this.vx = QM.clamp(dx / 1.05, -560, 560); A.play('jump');
          }
          break;
        case 'slam':
          this.air += dt;
          if (this.onGround && this.air > 0.2) {
            g.shake = 16; A.play('boom'); this.vx = 0;
            for (const dir of [-1, 1]) g.addProj({ x: this.cx + dir * 30, y: QM.GY - 16, vx: dir * 400 * spd, vy: 0, r: 16, dmg: d.dmg, from: 'enemy', kind: 'wave', color: d.proj, life: 2.2 });
            g.parts.burst(this.cx, QM.GY, 40, { color: ['#8a7a6a', d.proj], min: 80, max: 360, angle: -Math.PI / 2, spread: 1.4, life: 0.8, size: 5, grav: 700 });
            this.state = 'recover'; this.timer = 0.6;
          }
          break;
        case 'volley_w':
          this.vx = 0; this.timer -= dt; this.face = Math.sign(dx) || this.face;
          if (this.timer <= 0) {
            const n = this.phase === 2 ? 5 : 3, base = Math.atan2(p.cy - (this.y + 30), dx);
            for (let i = 0; i < n; i++) {
              const a = base + (i - (n - 1) / 2) * 0.2;
              g.addProj({ x: this.cx + this.face * 30, y: this.y + 30, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, r: 10, dmg: d.dmg, from: 'enemy', kind: 'orb', color: d.proj, life: 4 });
            }
            A.play('magic'); this.state = 'recover'; this.timer = 0.7;
          }
          break;
        case 'rain_w':
          this.vx = 0; this.timer -= dt;
          if (this.timer <= 0) {
            const n = this.phase === 2 ? 10 : 7;
            const xs = [p.cx]; for (let i = 0; i < n; i++) xs.push(ar + 40 + Math.random() * 880);
            xs.forEach((x, i) => g.warnings.push({ x, t: 0.9 + i * 0.05, dmg: d.dmg, color: d.proj }));
            A.play('magic'); this.state = 'recover'; this.timer = 1.3;
          }
          break;
        case 'summon_w':
          this.vx = 0; this.timer -= dt;
          if (this.timer <= 0) {
            [ar + 70, ar + 860].forEach(x => {
              const e = new QM.Enemy(this.kind === 'lord' ? 'zqilich' : 'soya', x, null, this.lv.idx); e.active = true; e.state = 'chase'; g.enemies.push(e);
              g.parts.burst(x + 12, QM.GY - 30, 30, { color: ['#c25cff', '#000000'], glow: 1, min: 40, max: 200, life: 0.7 });
            });
            A.play('portal'); this.state = 'recover'; this.timer = 0.9;
          }
          break;
        case 'tele_out':
          this.vx = 0; this.alpha -= dt / 0.3;
          if (this.alpha <= 0) {
            this.alpha = 0;
            this.x = QM.clamp(p.cx - p.face * 110 - this.w / 2, ar + 10, ar + 950 - this.w);
            this.face = Math.sign(p.cx - this.cx) || 1; this.state = 'tele_in';
            g.parts.burst(this.cx, this.cy, 30, { color: ['#c25cff', '#ff2a3a'], glow: 1, min: 60, max: 240, life: 0.6 });
          }
          break;
        case 'tele_in':
          this.alpha += dt / 0.22;
          if (this.alpha >= 1) { this.alpha = 1; this.state = 'strike_w'; this.timer = 0.28; }
          break;
        case 'strike_w':
          this.timer -= dt;
          if (this.timer <= 0) { this.state = 'strike'; this.timer = 0.3; A.play('swing'); g.enemyMelee(this, 100); }
          break;
        case 'strike':
          this.timer -= dt; if (this.timer <= 0) { this.state = 'recover'; this.timer = 0.6; }
          break;
        case 'recover':
          this.vx *= Math.pow(0.02, dt); this.timer -= dt;
          if (this.timer <= 0) { this.state = 'idle'; this.timer = this.phase === 2 ? 0.45 : 0.85; }
          break;
      }
      QM.moveBody(this, dt, g.lv);

      // Animatsiya uchun qo'l holati
      this.atk = /_w$/.test(this.state) ? 0.03 : this.state === 'strike' ? 0.1 + (1 - this.timer / 0.3) * 0.9 : this.state === 'charge' ? 0.6 : 0;
      // Teginish zarari
      if (this.state !== 'intro' && this.alpha > 0.6 && QM.overlap(this, p)) p.hurt(Math.round(d.dmg * 0.6), Math.sign(dx) || 1, g);
    }

    choose() {
      const pats = this.d.patterns.filter(x => x !== this.lastPat);
      const pk = pats[Math.floor(Math.random() * pats.length)];
      this.lastPat = pk;
      const map = { charge: ['charge_w', 0.65], slam: ['slam_w', 0.45], volley: ['volley_w', 0.55], rain: ['rain_w', 0.7], summon: ['summon_w', 0.8], teleport: ['tele_out', 0] };
      const [st, tm] = map[pk];
      this.state = st; this.timer = tm * (this.phase === 2 ? 0.75 : 1);
    }

    hurt(dmg, kx, g) {
      if (this.state === 'intro' || this.dead || this.alpha < 0.5) return;
      this.hp -= dmg; this.flash = 0.1;
      if (this.hp <= 0) { this.hp = 0; this.dead = true; g.onBossDeath(this); }
    }

    draw(ctx, g) {
      const d = this.d;
      const pose = Math.abs(this.vx) > 20 ? 'run' : !this.onGround ? 'jump' : 'idle';
      // Ogohlantiruvchi nur (hujum oldidan)
      if (/_w$/.test(this.state)) QM.glow(ctx, this.cx, this.cy, 90 + Math.sin(this.t * 30) * 10, 'rgba(255,60,60,0.5)');
      if (this.phase === 2) QM.glow(ctx, this.cx, this.cy, 110, d.look.glow.replace(/[\d.]+\)$/, '0.6)'));
      QM.drawFigure(ctx, Object.assign({}, d.look, {
        x: this.cx, y: this.y + this.h, s: d.s, face: this.face, t: this.t, pose, attack: this.atk,
        flash: this.flash > 0, alpha: this.alpha, eyeGlow: this.phase === 2 ? 3 : 1.5,
        power: { color: d.proj, level: this.phase === 2 ? 1 : 0.6 },
        armAng: this.state === 'rain_w' || this.state === 'summon_w' ? -3 : undefined,
      }));
    }
  }
  QM.Boss = Boss;
})(window.QM);
