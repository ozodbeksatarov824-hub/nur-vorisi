'use strict';
/* =========================================================
   Nur vorisi — Dushmanlar va 42 boss
   ========================================================= */
(function (QM) {
  const TAU = Math.PI * 2, A = QM.Audio;

  /* ---------- Oddiy dushman turlari ---------- */
  const TYPES = {
    soya: { name: 'Soya jangchi', w: 24, h: 48, hp: 34, dmg: 10, speed: 85, xp: 12, gold: [2, 5], ai: 'walker', range: 44, cool: 1.1, s: 0.8 },
    korshapalak: { name: 'Qon ko‘rshapalagi', w: 30, h: 22, hp: 20, dmg: 8, speed: 150, xp: 10, gold: [1, 4], ai: 'flyer' },
    kamonchi: { name: 'Suyak kamonchi', w: 22, h: 48, hp: 28, dmg: 9, speed: 60, xp: 16, gold: [3, 6], ai: 'archer', s: 0.8 },
    zirhli: { name: 'Zirhli qo‘riqchi', w: 32, h: 62, hp: 95, dmg: 18, speed: 55, xp: 34, gold: [6, 12], ai: 'walker', range: 56, cool: 1.6, heavy: true, s: 1.05 },
    zqilich: { name: 'Zulmat qilichbozi', w: 24, h: 50, hp: 42, dmg: 11, speed: 95, xp: 15, gold: [3, 6], ai: 'walker', range: 46, cool: 1.0, s: 0.84 },
    zqilichE: { name: 'Elita zulmat qilichbozi', w: 28, h: 58, hp: 115, dmg: 16, speed: 108, xp: 42, gold: [8, 14], ai: 'walker', range: 52, cool: 0.9, s: 0.96, elite: true, combo: 2 },
    znayza: { name: 'Zulmat nayzachisi', w: 24, h: 50, hp: 40, dmg: 12, speed: 80, xp: 16, gold: [3, 6], ai: 'walker', range: 74, cool: 1.3, s: 0.84, thrust: true },
    znayzaE: { name: 'Elita zulmat nayzachisi', w: 28, h: 58, hp: 105, dmg: 18, speed: 92, xp: 42, gold: [8, 14], ai: 'walker', range: 84, cool: 1.1, s: 0.96, elite: true, thrust: true, lunge: true },
    zkamon: { name: 'Zulmat kamonchisi', w: 22, h: 50, hp: 30, dmg: 10, speed: 65, xp: 17, gold: [3, 7], ai: 'archer', s: 0.84 },
    zkamonE: { name: 'Elita zulmat kamonchisi', w: 26, h: 56, hp: 80, dmg: 13, speed: 75, xp: 40, gold: [8, 13], ai: 'archer', s: 0.94, elite: true, volley: 3 },
    zsehr: { name: 'Zulmat sehrgari', w: 24, h: 52, hp: 48, dmg: 14, speed: 60, xp: 26, gold: [5, 9], ai: 'caster', s: 0.86 },
    zkatapulta: { name: 'Zulmat katapultasi', w: 64, h: 44, hp: 170, dmg: 22, speed: 0, xp: 48, gold: [10, 18], ai: 'siege', heavy: true },
    // ---- Zulmat sehrgarining odamlari ----
    ovchi: { name: 'Sehrgar ovchisi', w: 24, h: 50, hp: 52, dmg: 13, speed: 140, xp: 28, gold: [5, 10], ai: 'assassin', range: 46, cool: 1.6, s: 0.86 },
    zqalqon: { name: 'Qalqonli zulmat askari', w: 30, h: 56, hp: 90, dmg: 14, speed: 70, xp: 30, gold: [6, 11], ai: 'walker', range: 50, cool: 1.4, s: 0.94, shield: true, heavy: true },
    arvoh: { name: 'Zindon arvohi', w: 26, h: 46, hp: 38, dmg: 12, speed: 55, xp: 22, gold: [4, 8], ai: 'ghost', s: 0.84 },
    klon: { name: 'Soya nusxa', w: 26, h: 56, hp: 1, dmg: 12, speed: 60, xp: 0, gold: [0, 0], ai: 'caster', s: 1.1, clone: true },
  };
  QM.ENEMY_TYPES = TYPES;

  // Dunyoga qarab dushman ranglari
  const TINT = [
    { cape: '#1e3a24', eye: '#ff3a4a' }, { cape: '#1e2e4a', eye: '#6ff3ff' }, { cape: '#5a3a1a', eye: '#ffcf4a' },
    { cape: '#4a1a0e', eye: '#ffcc3a' }, { cape: '#1a2a1a', eye: '#aaff3a' }, { cape: '#2a3a5a', eye: '#9fd8ff' },
    { cape: '#3a1a5a', eye: '#ff8aff' }, { cape: '#3a1a10', eye: '#ff5a3a' }, { cape: '#3a0f2a', eye: '#ff2a3a' }, { cape: '#0a2a18', eye: '#7aff5a' },
  ];

  class Enemy {
    constructor(type, x, y, z, elite) {
      const d = TYPES[type];
      this.type = type; this.d = d; this.w = d.w; this.h = d.h; this.z = z;
      this.x = x; this.y = y == null ? QM.GY - d.h - 1 : y; this.baseY = this.y; this.home = x;
      this.vx = 0; this.vy = 0; this.face = -1; this.t = Math.random() * 5;
      this.state = d.ai === 'flyer' || d.ai === 'ghost' ? 'hover' : 'patrol'; this.timer = 0; this.cool = 0.5 + Math.random();
      this.flash = 0; this.stun = 0; this.dead = false; this.atk = 0;
      this.elite = !!elite && !d.elite && !d.clone;
      const em = this.elite ? 2.2 : 1;
      this.maxHp = this.hp = Math.max(1, Math.round(d.hp * QM.hpMul(z) * em));
      this.dmg = Math.round(d.dmg * QM.dmgMul(z) * (this.elite ? 1.35 : 1));
      this.xp = Math.round(d.xp * QM.xpMul(z) * (this.elite ? 2.5 : 1));
      this.gold = d.gold.map(v => Math.round(v * QM.goldMul(z) * (this.elite ? 2 : 1)));
      this.tint = TINT[Math.floor((z - 1) / QM.ZPW)] || TINT[0];
      this.active = false;
    }
    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }

    update(dt, g) {
      this.t += dt; this.flash -= dt; this.cool -= dt;
      const p = g.player, dx = p.cx - this.cx, adx = Math.abs(dx), ady = Math.abs(p.cy - this.cy);
      if (!this.active) { if (Math.abs(this.cx - (g.cam.x + 480)) < 640) this.active = true; else return; }
      if (this.d.clone) { this.life = (this.life == null ? 7 : this.life) - dt; if (this.life <= 0) { this.dead = true; g.parts.burst(this.cx, this.cy, 16, { color: ['#000', this.look ? this.look.trail || '#b45cff' : '#b45cff'], glow: 1, min: 40, max: 160, life: 0.4 }); return; } }

      if (this.stun > 0) {
        this.stun -= dt; this.vx *= Math.pow(0.01, dt);
        if (this.d.ai === 'flyer' || this.d.ai === 'ghost') { this.x += this.vx * dt; this.y += this.vy * dt; this.vy *= 0.9; }
        else QM.moveBody(this, dt, g.lv);
        return;
      }
      const d = this.d;
      if (d.ai === 'flyer') return this.updateFlyer(dt, g, dx, p);
      if (d.ai === 'ghost') return this.updateGhost(dt, g, dx, p);
      if (d.ai === 'siege') return this.updateSiege(dt, g, dx, p);
      this.blink = (this.blink || 0) - dt;

      const edgeOk = QM.groundAt(g.lv, this.cx + this.face * (this.w / 2 + 6), this.y + this.h + 2);
      switch (this.state) {
        case 'patrol':
          this.vx = this.face * d.speed * 0.45;
          if (this.x < this.home - 130) this.face = 1;
          if (this.x > this.home + 130) this.face = -1;
          if (!edgeOk || this.hitWall) { this.face *= -1; this.vx = 0; }
          if ((adx < 360 && ady < 110) || this.aggro) this.state = 'chase';
          break;
        case 'chase':
          this.face = Math.sign(dx) || 1;
          if (d.ai === 'archer' || d.ai === 'caster') {
            const near = d.ai === 'caster' ? 240 : 190, far = d.ai === 'caster' ? 420 : 360;
            this.vx = adx < near ? -this.face * d.speed : adx > far ? this.face * d.speed : 0;
            const backOk = QM.groundAt(g.lv, this.cx + Math.sign(this.vx) * (this.w / 2 + 6), this.y + this.h + 2);
            if (!backOk) this.vx = 0;
            if (d.ai === 'caster' && adx < 120 && this.blink <= 0) this.teleport(g, -this.face * 230);
            if (this.cool <= 0 && adx < 560) { this.state = 'windup'; this.timer = d.ai === 'caster' ? 0.75 : 0.55; this.vx = 0; }
          } else {
            // Ovchi: o'yinchining orqasiga sakrab o'tadi
            if (d.ai === 'assassin' && this.cool <= 0 && adx < 320 && adx > 70 && this.blink <= 0) {
              const tx = p.cx - p.face * 52 - this.w / 2;
              if (QM.groundAt(g.lv, tx + this.w / 2, this.y + this.h + 2)) {
                g.parts.burst(this.cx, this.cy, 18, { color: ['#5affc8', '#000'], glow: 1, min: 40, max: 180, life: 0.4 });
                this.x = tx; this.face = Math.sign(p.cx - this.cx) || 1; this.blink = 3;
                g.parts.burst(this.cx, this.cy, 18, { color: ['#5affc8', '#000'], glow: 1, min: 40, max: 180, life: 0.4 });
                A.play('dash'); this.state = 'windup'; this.timer = 0.32; this.vx = 0; break;
              }
            }
            this.vx = adx > d.range - 8 ? this.face * d.speed : 0;
            if (!edgeOk) this.vx = 0;
            if (adx < d.range && ady < 60 && this.cool <= 0) { this.state = 'windup'; this.timer = d.heavy ? 0.6 : 0.38; this.vx = 0; }
          }
          if (adx > 560 && !this.aggro) { this.state = 'patrol'; this.home = this.x; }
          break;
        case 'windup':
          this.vx = 0; this.timer -= dt; this.face = Math.sign(dx) || this.face;
          if (this.timer <= 0) {
            if (d.ai === 'archer') { this.shoot(g, p); this.state = 'chase'; this.cool = d.volley ? 2.4 : 2.0; }
            else if (d.ai === 'caster') { this.cast(g, p); this.state = 'chase'; this.cool = d.clone ? 1.6 : 2.6; }
            else {
              this.state = 'strike'; this.timer = 0.22; this.vx = this.face * (d.lunge ? 430 : 160);
              g.enemyMelee(this, d.range + (d.lunge ? 26 : 8));
            }
          }
          break;
        case 'strike':
          this.timer -= dt; this.vx *= 0.85;
          if (this.timer <= 0) {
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
      if (QM.overlap(this, p) && this.state !== 'patrol' && !d.clone) p.hurt(Math.round(this.dmg * 0.5), Math.sign(dx) || 1, g);
    }

    updateFlyer(dt, g, dx, p) {
      const dist = Math.hypot(dx, p.cy - this.cy);
      if (this.state === 'hover') {
        this.vx = Math.cos(this.t * 0.9) * 70 + (this.aggro && dist > 300 ? Math.sign(dx) * 130 : 0); this.vy = (this.baseY + Math.sin(this.t * 2.2) * 22 - this.y) * 3;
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

    /** Arvoh: devorlardan o'tib, sekin suzib keladi va sehr otadi */
    updateGhost(dt, g, dx, p) {
      const dist = Math.hypot(dx, p.cy - this.cy);
      this.face = Math.sign(dx) || 1;
      const want = dist > 220 ? 1 : dist < 140 ? -0.6 : 0;
      this.vx = QM.lerp(this.vx, this.face * this.d.speed * want, dt * 2);
      this.vy = (QM.clamp(p.y - 30, 160, QM.GY - 80) + Math.sin(this.t * 1.7) * 26 - this.y) * 1.2;
      this.x += this.vx * dt; this.y += this.vy * dt;
      if (this.state === 'windup') {
        this.timer -= dt;
        if (this.timer <= 0) { this.cast(g, p, '#c8a0ff', 170); this.state = 'hover'; this.cool = 2.8; }
      } else if (this.cool <= 0 && dist < 480) { this.state = 'windup'; this.timer = 0.6; }
      if (QM.overlap(this, p)) p.hurt(Math.round(this.dmg * 0.5), Math.sign(dx) || 1, g);
    }

    shoot(g, p) {
      const sx = this.cx + this.face * 14, sy = this.y + 16, dx = p.cx - sx, dy = p.cy - sy;
      const sp = 430, tt = Math.max(0.3, Math.abs(dx) / sp), grav = 320, n = this.d.volley || (this.elite ? 2 : 1);
      for (let i = 0; i < n; i++) {
        const k = i - (n - 1) / 2;
        g.addProj({ x: sx, y: sy, vx: Math.sign(dx) * sp * (1 + k * 0.08), vy: (dy - 0.5 * grav * tt * tt) / tt + k * 70, grav, r: 5, dmg: this.dmg, from: 'enemy', kind: 'arrow', color: this.d.elite || this.elite ? '#ff3a4a' : this.tint.eye, life: 3 });
      }
      A.play('shoot');
    }
    cast(g, p, color, speed) {
      const sx = this.cx + this.face * 18, sy = this.y + 8, a = Math.atan2(p.cy - sy, p.cx - sx);
      const c = color || (this.look && this.look.trail) || '#b45cff';
      g.addProj({ x: sx, y: sy, vx: Math.cos(a) * (speed || 230), vy: Math.sin(a) * (speed || 230), r: 9, dmg: this.dmg, from: 'enemy', kind: 'orb', color: c, life: 4, home: this.d.clone ? 0.8 : 1.6 });
      g.parts.burst(sx, sy, 14, { color: [c, '#2a0a3a'], glow: 1, min: 40, max: 160, life: 0.4, size: 3 });
      A.play('magic');
    }
    teleport(g, off) {
      const nx = QM.clamp(this.x + off, g.lv.minX + 10, g.lv.maxX - this.w - 10);
      if (!QM.groundAt(g.lv, nx + this.w / 2, this.y + this.h + 2)) { this.blink = 1; return; }
      g.parts.burst(this.cx, this.cy, 22, { color: ['#b45cff', '#000000'], glow: 1, min: 40, max: 200, life: 0.5 });
      this.x = nx; this.blink = 4;
      g.parts.burst(this.cx, this.cy, 22, { color: ['#b45cff', '#000000'], glow: 1, min: 40, max: 200, life: 0.5 });
      A.play('dash');
    }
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

    /** Zarba olish. kx — itarish tezligi (ishorasi — zarba yo'nalishi), o.pierce — qalqonni teshadi */
    hurt(dmg, kx, g, o) {
      if (this.dead) return 0;
      // Qalqonli askar oldidan kelgan oddiy zarbalarni to'sadi
      if (this.d.shield && !(o && o.pierce) && Math.sign(kx) === -this.face && this.state !== 'strike') {
        dmg = Math.max(1, Math.round(dmg * 0.15)); A.play('clash');
        g.parts.burst(this.cx + this.face * 14, this.cy, 10, { color: ['#ffffff', '#9fd8ff'], glow: 1, shape: 'spark', min: 80, max: 260, life: 0.25, size: 2 });
        if (Math.random() < 0.3) g.text(this.cx, this.y - 16, 'Qalqon! Orqadan ur', '#9fd8ff', 12);
      }
      this.hp -= dmg; this.flash = 0.12;
      const heavy = this.d.heavy || this.d.elite || this.elite;
      this.vx = this.d.ai === 'siege' ? 0 : kx * (this.d.heavy ? 0.35 : heavy ? 0.6 : 1);
      if (this.d.ai === 'siege') this.vy = 0; else if (this.d.ai !== 'flyer' && this.d.ai !== 'ghost') this.vy = heavy ? -60 : -220; else this.vy = -60;
      this.stun = heavy ? 0.12 : 0.32;
      if (!heavy && this.state === 'windup') this.state = 'chase';
      if (this.state === 'patrol' || this.state === 'hover') this.state = this.d.ai === 'flyer' ? 'return' : this.d.ai === 'ghost' ? 'hover' : 'chase';
      if (this.hp <= 0) { this.dead = true; g.onEnemyDeath(this); }
      return dmg;
    }

    draw(ctx, g) {
      const fl = this.flash > 0, t = this.t;
      if (this.type === 'korshapalak') return drawBat(ctx, this.cx, this.cy, t, this.face, fl, this.tint.eye);
      if (this.elite) QM.glow(ctx, this.cx, this.cy, 50, 'rgba(255,40,60,0.4)');
      const base = { x: this.cx, y: this.y + this.h, s: this.d.s, face: this.face, t, flash: fl, attack: this.atk, pose: Math.abs(this.vx) > 15 ? 'run' : 'idle', eyes: this.tint.eye, eyeGlow: 0.9 };
      if (this.elite) base.power = { color: '#ff3a4a', level: 0.5, bolts: this.state === 'windup' };
      if (this.type === 'soya') {
        QM.drawFigure(ctx, Object.assign(base, { body: '#16101e', legs: '#0c0810', helm: 'hood', hoodC: '#0d0812', cape: this.tint.cape, weapon: 'sword', blade: '#7a6a8a', trail: '#a04aff' }));
        if (Math.random() < 0.3) g.parts.add({ x: this.cx + QM.rand(-10, 10), y: this.y + QM.rand(10, this.h), vy: -30, life: 0.6, size: 4, color: 'rgba(20,10,30,0.6)' });
      } else if (this.type === 'kamonchi') {
        QM.drawFigure(ctx, Object.assign(base, { body: '#c8bea6', armor: '#6a5a44', legs: '#b8ae96', skin: '#ddd4c0', helm: 'helm', helmC: '#5a4a3a', weapon: 'bow', armAng: -Math.PI / 2, draw: this.state === 'windup' }));
      } else if (this.type === 'zirhli') {
        QM.drawFigure(ctx, Object.assign(base, { body: '#2a2a34', armor: '#6a6a78', legs: '#1a1a20', helm: 'horns', helmC: '#3a3a44', hornC: '#9a9aa8', cape: this.tint.cape, weapon: 'spear', blade: '#c0c8d0', trail: '#ff6a3a' }));
      } else if (this.type === 'zkatapulta') {
        this.drawSiege(ctx, g);
      } else if (this.type === 'arvoh') {
        const fy = Math.sin(t * 3) * 3;
        QM.glow(ctx, this.cx, this.cy, 40, 'rgba(180,140,255,0.3)');
        QM.drawFigure(ctx, Object.assign(base, { y: this.y + this.h + fy, alpha: 0.6 + Math.sin(t * 4) * 0.1, noShadow: true, body: '#3a3050', robe: '#2a2040', trim: '#c8a0ff', legs: '#2a2040', skin: '#c8c0d8', helm: 'hood', hoodC: '#2a2040', eyes: '#e0c8ff', eyeGlow: 1.2, weapon: null, armAng: this.state === 'windup' ? -2.4 : -0.3, pose: 'idle' }));
        if (Math.random() < 0.4) g.parts.add({ x: this.cx + QM.rand(-10, 10), y: this.y + this.h, vy: 20, life: 0.7, size: 4, color: 'rgba(180,150,255,0.4)', glow: 1 });
      } else if (this.type === 'klon') {
        QM.drawFigure(ctx, Object.assign({}, this.look, base, { alpha: 0.55 + Math.sin(t * 9) * 0.1, eyes: (this.look && this.look.eyes) || '#ff3a4a', eyeGlow: 1.3, armAng: this.state === 'windup' ? -2.6 : -0.6, attack: 0 }));
      } else if (ZLOOK[this.type]) {
        const L = ZLOOK[this.type], d = this.d;
        if (d.elite) QM.glow(ctx, this.cx, this.cy, 46, 'rgba(255,40,60,0.35)');
        const extra = { cape: L.cape || this.tint.cape, eyeGlow: d.elite ? 0.8 : 0.45 };
        if (d.elite) extra.power = { color: '#ff3a4a', level: 0.45, bolts: this.state === 'windup' };
        else if (d.ai === 'caster') extra.power = { color: '#b45cff', level: this.state === 'windup' ? 0.8 : 0.3, bolts: this.state === 'windup' };
        else if (d.ai === 'assassin') extra.power = { color: '#5affc8', level: this.state === 'windup' ? 0.7 : 0.25, bolts: false };
        if (this.elite) extra.power = base.power;
        if (d.thrust) {
          const k = this.state === 'strike' ? 1 - this.timer / 0.22 : 0;
          extra.attack = 0; extra.thrust = this.state === 'windup' ? -0.6 : this.state === 'strike' ? Math.sin(k * Math.PI) : 0;
        }
        if (d.ai === 'archer') { extra.armAng = -Math.PI / 2; extra.draw = this.state === 'windup'; }
        if (d.ai === 'caster') { extra.armAng = this.state === 'windup' ? -2.5 : -0.5; extra.orbPow = this.state === 'windup' ? 1.6 + Math.sin(this.t * 30) * 0.3 : 1; }
        QM.drawFigure(ctx, Object.assign(base, L, extra));
        if (d.ai === 'caster' && this.state === 'windup') QM.glow(ctx, this.cx + this.face * 18, this.y + 4, 30, 'rgba(180,92,255,0.8)');
        if (d.shield) drawShield(ctx, this.cx + this.face * 9, this.y + this.h * 0.52, this.face, fl, this.tint.eye);
      }
      if (this.state === 'windup' && this.type !== 'klon') { ctx.fillStyle = '#ff4a4a'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', this.cx, this.y - 14); }
      if (this.hp < this.maxHp && !this.d.clone) {
        const w = 30, k = this.hp / this.maxHp;
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(this.cx - w / 2 - 1, this.y - 10, w + 2, 5);
        ctx.fillStyle = this.elite ? '#ff9a3a' : '#e8364a'; ctx.fillRect(this.cx - w / 2, this.y - 9, w * k, 3);
      }
    }
  }
  QM.Enemy = Enemy;

  /** Qalqon (bodom shaklida, naqshli) */
  function drawShield(ctx, x, y, f, fl, eye) {
    ctx.save(); ctx.translate(x, y); ctx.scale(f, 1);
    ctx.fillStyle = fl ? '#fff' : '#2a2430';
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.bezierCurveTo(9, -19, 11, -10, 10, 0); ctx.bezierCurveTo(9, 10, 4, 16, 0, 21); ctx.bezierCurveTo(-4, 16, -6, 10, -6, 0); ctx.bezierCurveTo(-6, -10, -5, -19, 0, -20); ctx.fill();
    if (!fl) {
      const g = ctx.createLinearGradient(-6, 0, 10, 0); g.addColorStop(0, 'rgba(0,0,0,0.4)'); g.addColorStop(0.7, 'rgba(255,255,255,0.15)'); g.addColorStop(1, 'rgba(0,0,0,0.3)');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#6a5a70'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = eye; ctx.beginPath(); ctx.ellipse(2, -2, 3, 1.6, 0, 0, TAU); ctx.fill();
      QM.glow(ctx, 2, -2, 8, eye, 0.6);
    }
    ctx.restore();
  }

  const ZSKIN = '#b9a89c';
  const ZLOOK = {
    zqilich: { body: '#2a1a2e', armor: '#4a4250', legs: '#140c16', boots: '#0c070e', skin: ZSKIN, helm: 'helm', helmC: '#2e2834', weapon: 'sword', blade: '#9a8aaa', guard: '#5a4a60', trail: '#a04aff', eyes: '#ff3a4a' },
    zqilichE: { body: '#2a0f16', armor: '#7a1a26', legs: '#14080c', boots: '#0c0508', skin: ZSKIN, helm: 'horns', helmC: '#1a0a10', hornC: '#d8c8b8', cape: '#4a0812', weapon: 'sword', blade: '#c8b8c8', bladeGlow: '#ff3a4a', guard: '#d4a83a', trail: '#ff3a4a', emblem: '#ff3a4a', eyes: '#ff3a4a' },
    znayza: { body: '#22182a', armor: '#3e3846', legs: '#120c16', boots: '#0c070e', skin: ZSKIN, helm: 'helm', helmC: '#2a2430', plume: '#5a0f1f', weapon: 'spear', blade: '#a8a0b0', trail: '#c05aff', eyes: '#ff3a4a' },
    znayzaE: { body: '#2a0f16', armor: '#6a1420', legs: '#14080c', boots: '#0c0508', skin: ZSKIN, helm: 'helm', helmC: '#1a0a10', plume: '#ff3a4a', cape: '#4a0812', weapon: 'spear', blade: '#e0d0d8', trail: '#ff3a4a', emblem: '#ff3a4a', eyes: '#ff3a4a' },
    zkamon: { body: '#2a1e1a', legs: '#16100e', boots: '#0c0806', skin: ZSKIN, helm: 'hood', hoodC: '#1c1218', weapon: 'bow', bowC: '#3a2418', eyes: '#ff3a4a' },
    zkamonE: { body: '#2a0f16', armor: '#5a1420', legs: '#14080c', boots: '#0c0508', skin: ZSKIN, helm: 'hood', hoodC: '#3a0812', cape: '#3a0812', weapon: 'bow', bowC: '#1a0a0a', emblem: '#ff3a4a', eyes: '#ff3a4a' },
    zsehr: { body: '#1a0f24', robe: '#160c20', trim: '#7a3aa0', legs: '#0c0810', skin: '#a89ab0', helm: 'hood', hoodC: '#120a1a', cape: '#24102e', weapon: 'staff', orb: '#b45cff', emblem: '#b45cff', eyes: '#c77dff' },
    ovchi: { body: '#0e1a1a', armor: '#203030', legs: '#081010', boots: '#040808', skin: '#a8b8b0', helm: 'hood', hoodC: '#0a1414', cape: '#0a2a24', weapon: 'dagger', blade: '#5affc8', trail: '#5affc8', emblem: '#5affc8', eyes: '#5affc8' },
    zqalqon: { body: '#241a2a', armor: '#5a5068', legs: '#120c16', boots: '#0a060c', skin: ZSKIN, helm: 'helm', helmC: '#3a3244', plume: '#3a0a1a', weapon: 'sword', blade: '#a8a0b0', trail: '#c05aff', eyes: '#ff3a4a' },
  };
  QM.ZLOOK = ZLOOK;

  Enemy.prototype.drawSiege = function (ctx) {
    const f = this.face, bx = this.cx, by = this.y + this.h, fl = this.flash > 0;
    QM.drawFigure(ctx, { x: bx - f * 40, y: by, s: 0.8, face: f, t: this.t, pose: 'idle', body: '#22182a', legs: '#120c16', skin: ZSKIN, helm: 'hood', hoodC: '#1c1218',
      armAng: this.state === 'windup' ? -1.6 : -0.9, eyes: '#ff3a4a', eyeGlow: 0.4, flash: fl, weapon: null });
    ctx.save(); ctx.translate(bx, by); ctx.scale(f, 1);
    if (fl) ctx.filter = 'brightness(3)';
    QM.drawCatapult(ctx, 0, 0, 0.95, this.arm == null ? -0.6 : this.arm);
    ctx.filter = 'none';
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
     BOSSLAR — 42 ta (world.js dagi QM.BOSS_LIST)
     ========================================================= */
  const PAT = {
    charge: ['charge_w', 0.65], slam: ['slam_w', 0.45], volley: ['volley_w', 0.55], rain: ['rain_w', 0.7], summon: ['summon_w', 0.8],
    teleport: ['tele_out', 0], ring: ['ring_w', 0.6], beam: ['beam_w', 0.2], pillars: ['pillar_w', 0.5], dash3: ['dash_w', 0.4], clones: ['clone_w', 0.7], bolt: ['bolt_w', 0.5],
  };

  class Boss {
    constructor(idx, x, lv) {
      const B = QM.BOSS_LIST[idx], z = lv.z;
      this.idx = idx; this.isBoss = true; this.lv = lv; this.B = B;
      const s = B.s;
      if (B.kind === 'human') { this.w = Math.round(26 * s); this.h = Math.round(59 * s); }
      else { const [bw, bh] = QM.BEAST_BOX[B.kind]; this.w = Math.round(bw * s); this.h = Math.round(bh * s); }
      const look = B.look === 'sorc' ? QM.SORC_LOOK : B.look;
      const hpK = B.final ? 2.4 : B.awaken ? 60 : B.controlled ? 1.8 : 1 + idx * 0.015;
      this.d = {
        name: B.name, proj: B.proj, look, patterns: B.pats.slice(), s,
        hp: Math.round(430 * QM.hpMul(z) * hpK), dmg: Math.round(15 * QM.dmgMul(z) * (B.final ? 1.25 : 1)),
        speed: B.kind === 'golem' ? 105 : B.kind === 'wolf' ? 170 : 130,
        xp: Math.round(160 * QM.xpMul(z) * (B.final ? 3 : 1)), gold: Math.round(70 * QM.goldMul(z)),
        glow: 'rgba(200,120,255,0.35)',
      };
      this.x = x; this.y = QM.GY - this.h - 1;
      this.vx = 0; this.vy = 0; this.face = -1; this.t = 0;
      this.maxHp = this.hp = this.d.hp; this.state = 'intro'; this.timer = 2.0;
      this.flash = 0; this.alpha = 1; this.phase = 1; this.form = 0; this.lastPat = ''; this.dead = false; this.atk = 0; this.air = 0;
      this.shownHp = this.hp; this.dmg = this.d.dmg; this.fightT = 0;
      if (B.final) this.applyForm(0);
    }
    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }

    applyForm(i) {
      const F = QM.FINAL_FORMS[i]; this.form = i;
      this.d.name = F.name; this.d.proj = F.proj; this.d.look = F.look; this.d.patterns = F.pats.slice();
    }

    update(dt, g) {
      this.t += dt; this.flash -= dt; if (this.state !== 'intro') this.fightT += dt;
      this.shownHp = QM.lerp(this.shownHp, this.hp, Math.min(1, dt * 4));
      const p = g.player, dx = p.cx - this.cx, d = this.d, ar = this.lv.arena, B = this.B;
      // Yakuniy boss: uch qiyofa
      if (B.final) {
        const k = this.hp / this.maxHp, want = k < 0.33 ? 2 : k < 0.66 ? 1 : 0;
        if (want > this.form) {
          this.applyForm(want); this.state = 'roar'; this.timer = 1.6; this.vx = 0; this.alpha = 1;
          A.play('roar'); A.play('thunder'); g.shake = 22; g.whiteFlash = 0.6;
          g.banner(QM.FINAL_FORMS[want].name, QM.FINAL_FORMS[want].say, QM.FINAL_FORMS[want].proj, 3.2);
          g.parts.burst(this.cx, this.cy, 90, { color: [d.proj, '#ffffff'], glow: 1, min: 100, max: 600, life: 1.1, size: 4 });
        }
      } else if (this.phase === 1 && this.hp < this.maxHp * 0.5) {
        if (B.escape) { // Sehrgarning soyasi qochib ketadi
          this.state = 'escape'; this.timer = 1.6; this.phase = 2;
          g.banner('Zulmat sehrgari:', '«Hali erta... Sening qudrating endi uyg‘onmoqda. Biz yana uchrashamiz!»', '#7aff5a', 3.4);
          A.play('portal');
        } else {
          this.phase = 2; this.state = 'roar'; this.timer = 1.1; this.vx = 0; this.alpha = 1;
          A.play('roar'); g.shake = 16; g.banner(d.name + ' g‘azablandi!', 'Ikkinchi bosqich — ehtiyot bo‘l!', '#ff6a5a');
          g.parts.burst(this.cx, this.cy, 60, { color: [d.proj, '#ffffff'], glow: 1, min: 100, max: 500, life: 0.9, size: 4 });
        }
      }
      const spd = (this.phase === 2 ? 1.35 : 1) * (1 + this.form * 0.15);

      switch (this.state) {
        case 'intro': case 'roar':
          this.vx = 0; this.timer -= dt;
          if (this.timer <= 0) { this.state = 'idle'; this.timer = 0.7; }
          break;
        case 'escape':
          this.vx = 0; this.timer -= dt; this.alpha = Math.max(0, this.timer / 1.6);
          if (Math.random() < 0.8) g.parts.add({ x: this.cx + QM.rand(-20, 20), y: this.y + QM.rand(0, this.h), vy: -80, life: 0.7, size: 4, color: d.proj, glow: 1 });
          if (this.timer <= 0) { this.dead = true; this.escaped = true; g.onBossDeath(this); }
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
            if (this.hitWall) { g.shake = 12; A.play('impact'); this.state = 'recover'; this.timer = 1.0; }
            else { this.state = 'recover'; this.timer = 0.4; }
            this.vx = 0;
          }
          break;
        case 'slam_w':
          this.vx = 0; this.timer -= dt;
          if (this.timer <= 0) { this.state = 'slam'; this.air = 0; this.vy = -980; this.vx = QM.clamp(dx / 1.05, -560, 560); A.play('jump'); }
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
            const n = this.phase === 2 || this.form ? 5 : 3, base = Math.atan2(p.cy - (this.y + 30), dx);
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
            xs.forEach((x, i) => g.warnings.push({ type: 'orb', x, t: 0.9 + i * 0.05, dmg: d.dmg, color: d.proj }));
            A.play('magic'); this.state = 'recover'; this.timer = 1.3;
          }
          break;
        case 'summon_w':
          this.vx = 0; this.timer -= dt;
          if (this.timer <= 0) {
            const alive = g.enemies.filter(e => !e.dead).length;
            if (alive < 5) [ar + 70, ar + 860].forEach(x => {
              const type = this.lv.z >= 337 ? 'zqilichE' : this.lv.z >= 127 ? 'zqilich' : 'soya';
              const e = new QM.Enemy(type, x, null, Math.max(1, this.lv.z - 15)); e.active = true; e.aggro = true; e.state = 'chase'; g.enemies.push(e);
              g.parts.burst(x + 12, QM.GY - 30, 30, { color: [d.proj, '#000000'], glow: 1, min: 40, max: 200, life: 0.7 });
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
            g.parts.burst(this.cx, this.cy, 30, { color: [d.proj, '#ff2a3a'], glow: 1, min: 60, max: 240, life: 0.6 });
          }
          break;
        case 'tele_in':
          this.alpha += dt / 0.22;
          if (this.alpha >= 1) { this.alpha = 1; this.state = 'strike_w'; this.timer = 0.3; }
          break;
        case 'strike_w':
          this.timer -= dt;
          if (this.timer <= 0) { this.state = 'strike'; this.timer = 0.3; A.play('swing'); g.enemyMelee(this, this.w + 50); }
          break;
        case 'strike':
          this.timer -= dt; if (this.timer <= 0) { this.state = 'recover'; this.timer = 0.6; }
          break;
        // ---- Yangi hujumlar ----
        case 'ring_w': // atrofga halqa bo'lib uchadigan sharlar
          this.vx = 0; this.timer -= dt;
          if (this.timer <= 0) {
            const n = this.phase === 2 || this.form ? 16 : 12, off = Math.random() * TAU;
            for (let i = 0; i < n; i++) { const a = off + i / n * TAU; g.addProj({ x: this.cx, y: this.cy, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 9, dmg: d.dmg, from: 'enemy', kind: 'orb', color: d.proj, life: 4 }); }
            g.parts.add({ x: this.cx, y: this.cy, life: 0.5, size: 10, grow: 200, color: d.proj, shape: 'ring', glow: 1 });
            A.play('blast'); this.state = 'recover'; this.timer = 0.8;
          }
          break;
        case 'beam_w': { // gorizontal nur: past (sakrab o'tiladi) yoki baland (tik turib qolinadi)
          this.vx = 0; this.face = Math.sign(dx) || this.face;
          const low = Math.random() < 0.6;
          g.warnings.push({ type: 'beam', x: this.cx + this.face * this.w * 0.4, dir: this.face, y: low ? QM.GY - 22 : QM.GY - 84, t: 0.95, dmg: Math.round(d.dmg * 1.2), color: d.proj, dur: 0.55 });
          A.play('magic'); this.state = 'beaming'; this.timer = 1.6;
          break;
        }
        case 'beaming':
          this.vx = 0; this.timer -= dt; if (this.timer <= 0) { this.state = 'recover'; this.timer = 0.4; }
          break;
        case 'pillar_w': // yer ostidan o'yinchi tomon ketma-ket otilib chiquvchi ustunlar
          this.vx = 0; this.timer -= dt;
          if (this.timer <= 0) {
            const dir = Math.sign(dx) || 1, n = this.phase === 2 || this.form ? 9 : 7;
            for (let i = 1; i <= n; i++) { const x = this.cx + dir * i * 95; if (x > ar && x < ar + W960) g.warnings.push({ type: 'pillar', x, t: 0.45 + i * 0.13, dmg: d.dmg, color: d.proj }); }
            g.shake = 8; A.play('impact'); this.state = 'recover'; this.timer = 1.2;
          }
          break;
        case 'dash_w':
          this.vx = 0; this.timer -= dt; this.face = Math.sign(dx) || this.face;
          if (this.timer <= 0) { this.state = 'dashing'; this.timer = 0.22; this.dashN = (this.dashN || 0) + 1; this.vx = this.face * 900 * spd; A.play('dash'); g.enemyMelee(this, this.w + 40); }
          break;
        case 'dashing':
          this.timer -= dt;
          if (Math.random() < 0.8) g.parts.add({ x: this.cx, y: this.cy + QM.rand(-20, 20), vx: -this.vx * 0.1, life: 0.3, size: 4, color: d.proj, glow: 1 });
          if (this.timer <= 0 || this.hitWall) {
            this.vx = 0;
            if (this.dashN < 3) { this.state = 'dash_w'; this.timer = 0.28; } else { this.dashN = 0; this.state = 'recover'; this.timer = 0.8; }
          }
          break;
        case 'clone_w':
          this.vx = 0; this.timer -= dt;
          if (this.timer <= 0) {
            const n = g.enemies.filter(e => !e.dead && e.type === 'klon').length;
            if (n < 3) [-220, 220].forEach(off => {
              const x = QM.clamp(this.cx + off, ar + 40, ar + 900);
              const e = new QM.Enemy('klon', x, null, this.lv.z); e.look = d.look; e.active = true; e.aggro = true; e.state = 'chase'; e.dmg = Math.round(d.dmg * 0.6);
              g.enemies.push(e); g.parts.burst(x + 13, QM.GY - 30, 26, { color: [d.proj, '#000'], glow: 1, min: 40, max: 200, life: 0.6 });
            });
            A.play('portal'); this.state = 'recover'; this.timer = 0.7;
          }
          break;
        case 'bolt_w': // chaqmoqlar: o'yinchi turgan joyga va atrofga
          this.vx = 0; this.timer -= dt;
          if (this.timer <= 0) {
            const xs = [p.cx, p.cx + p.vx * 0.5]; for (let i = 0; i < (this.phase === 2 ? 5 : 3); i++) xs.push(ar + 60 + Math.random() * 840);
            xs.forEach((x, i) => g.warnings.push({ type: 'bolt', x, t: 0.7 + i * 0.12, dmg: d.dmg, color: d.proj }));
            A.play('thunder'); this.state = 'recover'; this.timer = 1.1;
          }
          break;
        case 'recover':
          this.vx *= Math.pow(0.02, dt); this.timer -= dt;
          if (this.timer <= 0) { this.state = 'idle'; this.timer = this.phase === 2 || this.form ? 0.45 : 0.85; }
          break;
      }
      if (B.kind === 'dragon' && this.state !== 'slam') { this.vy = 0; this.y = QM.lerp(this.y, QM.GY - this.h - 30 - Math.sin(this.t * 1.5) * 10, dt * 3); this.x += this.vx * dt; this.x = QM.clamp(this.x, ar, ar + 960 - this.w); this.hitWall = this.x <= ar || this.x >= ar + 960 - this.w; this.onGround = true; }
      else QM.moveBody(this, dt, g.lv);

      this.atk = /_w$/.test(this.state) ? 0.03 : this.state === 'strike' || this.state === 'dashing' ? 0.1 + (1 - this.timer / 0.3) * 0.9 : this.state === 'charge' ? 0.6 : this.state === 'beaming' ? 0.8 : 0;
      if (this.state !== 'intro' && this.state !== 'escape' && this.alpha > 0.6 && QM.overlap(this, p)) p.hurt(Math.round(d.dmg * 0.6), Math.sign(dx) || 1, g);
    }

    choose() {
      const pats = this.d.patterns.filter(x => x !== this.lastPat);
      const pk = pats[Math.floor(Math.random() * pats.length)] || this.d.patterns[0];
      this.lastPat = pk;
      const [st, tm] = PAT[pk];
      this.state = st; this.timer = tm * (this.phase === 2 || this.form ? 0.75 : 1);
    }

    hurt(dmg, kx, g) {
      if (this.state === 'intro' || this.state === 'escape' || this.dead || this.alpha < 0.5) return 0;
      this.hp -= dmg; this.flash = 0.1;
      if (this.hp <= 0) { this.hp = 0; this.dead = true; g.onBossDeath(this); }
      return dmg;
    }

    draw(ctx, g) {
      const d = this.d, B = this.B;
      const pose = Math.abs(this.vx) > 20 ? 'run' : !this.onGround ? 'jump' : 'idle';
      if (/_w$/.test(this.state)) QM.glow(ctx, this.cx, this.cy, 90 + Math.sin(this.t * 30) * 10, 'rgba(255,60,60,0.5)');
      if (this.phase === 2 || this.form) QM.glow(ctx, this.cx, this.cy, 120, hexA(d.proj, 0.45));
      if (B.controlled) { // Sehrgar boshqaruvi: boshida yashil belgi, osmonga ketgan iplar
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(122,255,90,0.5)'; ctx.lineWidth = 1.2;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(this.cx + (i - 1) * 14, this.y + 10); ctx.quadraticCurveTo(this.cx + (i - 1) * 40 + Math.sin(this.t * 2 + i) * 20, this.y - 120, this.cx + (i - 1) * 80, -10); ctx.stroke(); }
        ctx.restore();
        QM.glow(ctx, this.cx, this.y - 14, 26, 'rgba(122,255,90,0.8)');
        ctx.strokeStyle = '#7aff5a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(this.cx, this.y - 14, 8, 0, TAU); ctx.moveTo(this.cx - 8, this.y - 14); ctx.lineTo(this.cx + 8, this.y - 14); ctx.stroke();
      }
      if (this.state === 'beaming') QM.glow(ctx, this.cx + this.face * this.w * 0.4, this.cy, 50, hexA(d.proj, 0.9));
      if (B.kind !== 'human') {
        QM.drawBeast(ctx, B.kind, {
          x: this.cx, y: this.y + this.h, s: d.s, face: this.face, t: this.t, pose, atk: this.atk, flash: this.flash > 0, alpha: this.alpha,
          color: B.color, dark: B.dark, eye: B.eye, proj: d.proj, power: { color: d.proj, level: this.phase === 2 ? 1 : 0.6 },
        });
        return;
      }
      QM.drawFigure(ctx, Object.assign({}, d.look, {
        x: this.cx, y: this.y + this.h, s: d.s, face: this.face, t: this.t, pose, attack: this.state === 'beaming' ? 0 : this.atk,
        flash: this.flash > 0, alpha: this.alpha, eyeGlow: this.phase === 2 || this.form ? 3 : 1.5,
        power: { color: d.proj, level: this.phase === 2 || this.form ? 1 : 0.6, bolts: B.sorc || this.phase === 2 },
        armAng: /rain_w|summon_w|ring_w|bolt_w|clone_w|beaming/.test(this.state) ? -2.6 : undefined,
      }));
    }
  }
  const W960 = 960;
  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
  }
  QM.hexA = hexA;
  QM.Boss = Boss;
})(window.QM);
