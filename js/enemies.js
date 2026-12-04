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
          if (d.ai === 'archer') {
            // Kamonchi masofa saqlaydi
            this.vx = adx < 190 ? -this.face * d.speed : adx > 360 ? this.face * d.speed : 0;
            const backOk = QM.groundAt(g.lv, this.cx + Math.sign(this.vx) * (this.w / 2 + 6), this.y + this.h + 2);
            if (!backOk) this.vx = 0;
            if (this.cool <= 0 && adx < 560) { this.state = 'windup'; this.timer = 0.55; this.vx = 0; }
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
            if (d.ai === 'archer') { this.shoot(g, p); this.state = 'chase'; this.cool = 2.0; }
            else { this.state = 'strike'; this.timer = 0.22; this.vx = this.face * 160; g.enemyMelee(this, d.range + 8); }
          }
          break;
        case 'strike':
          this.timer -= dt; this.vx *= 0.85;
          if (this.timer <= 0) { this.state = 'chase'; this.cool = d.cool; }
          break;
      }
      QM.moveBody(this, dt, g.lv);
      if (this.y > 700) this.dead = true;
      this.atk = this.state === 'windup' && d.ai !== 'archer' ? 0.02 : this.state === 'strike' ? 0.1 + (1 - this.timer / 0.22) * 0.9 : 0;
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
      const sp = 430, tt = Math.max(0.3, Math.abs(dx) / sp), grav = 320;
      g.addProj({ x: sx, y: sy, vx: Math.sign(dx) * sp, vy: (dy - 0.5 * grav * tt * tt) / tt, grav, r: 5, dmg: this.dmg, from: 'enemy', kind: 'arrow', color: this.tint.eye, life: 3 });
      A.play('shoot');
    }

    /** Zarba olish. kx — itarib yuborish tezligi */
    hurt(dmg, kx, g) {
      if (this.dead) return;
      this.hp -= dmg; this.flash = 0.12;
      const heavy = this.d.heavy;
      this.vx = kx * (heavy ? 0.35 : 1);
      if (this.d.ai !== 'flyer') this.vy = heavy ? -60 : -220; else this.vy = -60;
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
              const e = new QM.Enemy('soya', x, null, this.lv.idx); e.active = true; e.state = 'chase'; g.enemies.push(e);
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
        armAng: this.state === 'rain_w' || this.state === 'summon_w' ? -3 : undefined,
      }));
    }
  }
  QM.Boss = Boss;
})(window.QM);
