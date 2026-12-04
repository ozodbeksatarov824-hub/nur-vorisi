'use strict';
/* =========================================================
   Nur vorisi — O'yinchi (Qudrat sohibining o'g'li)
   ========================================================= */
(function (QM) {
  const A = QM.Audio;

  /** Daraja oshgan sari ochiladigan qobiliyatlar */
  QM.ABILITIES = [
    { lvl: 1, key: 'attack', name: 'Qilich zarbasi', desc: '3 zarbali kombo' },
    { lvl: 1, key: 'special', name: 'Nur o‘qi', desc: 'Uzoqqa uchuvchi nur (15 energiya)' },
    { lvl: 2, key: 'dash', name: 'Chaqmoq siljish', desc: 'Bir zumda oldinga otilish, zarar olmaysan' },
    { lvl: 3, key: 'double', name: 'Ikki karra sakrash', desc: 'Havoda yana bir marta sakra' },
    { lvl: 5, key: 'blast', name: 'Qudrat portlashi', desc: 'Atrofdagi barcha dushmanlarga zarba (45 energiya)' },
    { lvl: 7, key: 'fury', name: 'Otaning g‘azabi', desc: 'Nur o‘qi uchtalik, kritik zarba ko‘proq' },
    { lvl: 15, key: 'wave', name: 'Nur to‘lqini', desc: '3-zarbada qilichdan nur to‘lqini otilib chiqadi' },
    { lvl: 30, key: 'shield', name: 'Otaning qalqoni', desc: 'Olinadigan zarar 20% kamayadi' },
    { lvl: 50, key: 'revive', name: 'Nur ruhi', desc: 'Har zonada bir marta yiqilganda qayta turasan' },
    { lvl: 75, key: 'storm', name: 'Nur bo‘roni', desc: 'Qudrat portlashi dushmanlarga chaqmoq yog‘diradi' },
    { lvl: 100, key: 'sun', name: 'Quyosh qilichi', desc: 'Qilich zarbasi uzunroq va 30% kuchliroq' },
  ];
  QM.xpNeed = l => Math.round(34 * Math.pow(l, 1.55) + 20);
  QM.defaultStats = () => ({ lvl: 1, xp: 0, gold: 0, maxHp: 100, maxEn: 60, dmg: 10, potions: 2, def: 0, buys: {} });
  /** Uyg'ongan paytdagi qudrat */
  QM.AWAKEN_POWER = 10000000;

  const approach = (v, t, d) => (v < t ? Math.min(v + d, t) : Math.max(v - d, t));

  class Player {
    constructor(stats, x, y) {
      this.st = Object.assign({}, stats);
      this.hp = this.st.maxHp; this.en = this.st.maxEn;
      this.x = x; this.y = y; this.w = 22; this.h = 46; this.vx = 0; this.vy = 0; this.face = 1;
      this.onGround = false; this.t = 0;
      this.atk = 0; this.atkHit = false; this.atkCool = 0; this.combo = 0; this.comboT = 0;
      this.dashT = 0; this.dashCool = 0; this.specCool = 0; this.blastCool = 0;
      this.invul = 0; this.hurtT = 0; this.jumps = 0; this.coyote = 0; this.jumpBuf = 0; this.dropT = 0;
      this.safeX = x; this.ghosts = []; this.frozen = 0;
      this.awaken = 0; this.revived = false; this.hitsTaken = 0;
    }
    /** Ekranda ko'rsatiladigan qudrat */
    get power() { return this.awaken > 0 ? QM.AWAKEN_POWER : this.st.dmg; }
    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }
    has(k) { const a = QM.ABILITIES.find(a => a.key === k); return !!a && this.st.lvl >= a.lvl; }

    update(dt, g, I) {
      this.t += dt;
      const st = this.st;
      if (this.awaken > 0) { this.awaken -= dt; this.invul = Math.max(this.invul, 0.1); this.en = st.maxEn; if (this.awaken <= 0) this.awaken = 0; }
      this.invul -= dt; this.specCool -= dt; this.dashCool -= dt; this.blastCool -= dt; this.atkCool -= dt; this.comboT -= dt; this.dropT -= dt;
      if (this.frozen > 0) { this.frozen -= dt; I = { down: {}, pressed: {} }; } // portaldan tushish paytida boshqaruv yo'q

      const mx = (I.down.right ? 1 : 0) - (I.down.left ? 1 : 0);
      if (this.dashT > 0) {
        this.dashT -= dt; this.vy = 0;
        this.ghosts.push({ x: this.cx, y: this.y + this.h, face: this.face, life: 0.25 });
        g.parts.add({ x: this.cx, y: this.cy + QM.rand(-15, 15), vx: -this.face * 80, life: 0.3, size: 2.5, color: '#9fe4ff', glow: 1 });
      } else if (this.hurtT > 0) {
        this.hurtT -= dt; this.vx *= Math.pow(0.05, dt);
      } else {
        let target = mx * (this.awaken > 0 ? 380 : 260);
        if (this.atk > 0 && this.onGround) target *= 0.3;
        this.vx = approach(this.vx, target, (this.onGround ? 2600 : 1700) * dt);
        if (mx && this.atk <= 0) this.face = mx;
      }

      // ---- Sakrash (coyote time + bufer — boshqaruv "yumshoq" bo'lishi uchun) ----
      if (this.onGround) { this.coyote = 0.1; this.jumps = 0; } else this.coyote -= dt;
      if (I.pressed.jump) this.jumpBuf = 0.13; else this.jumpBuf -= dt;
      if (this.jumpBuf > 0 && this.dashT <= 0 && this.hurtT <= 0) {
        if (I.down.down && this.onPlat) { this.dropT = 0.25; this.jumpBuf = 0; }
        else if (this.coyote > 0) {
          this.vy = -700; this.coyote = 0; this.jumpBuf = 0; this.jumps = 1; A.play('jump');
          g.parts.burst(this.cx, this.y + this.h, 8, { color: 'rgba(200,200,200,0.6)', min: 20, max: 80, angle: -Math.PI / 2, spread: 1.4, life: 0.4, size: 3 });
        } else if (this.has('double') && this.jumps < 2) {
          this.vy = -640; this.jumps = 2; this.jumpBuf = 0; A.play('jump');
          g.parts.add({ x: this.cx, y: this.y + this.h, life: 0.4, size: 4, grow: 30, color: '#ffd36b', shape: 'ring', glow: 1 });
        }
      }
      if (!I.down.jump && this.vy < -300 && this.dashT <= 0) this.vy = -300; // tugmani qo'yib yuborsa — past sakrash

      // ---- Hujum: 3 zarbali kombo ----
      if (I.pressed.attack && this.atkCool <= 0 && this.dashT <= 0 && this.hurtT <= 0) {
        this.combo = this.comboT > 0 ? (this.combo % 3) + 1 : 1;
        this.atk = 0.0001; this.atkHit = false; this.atkCool = this.combo === 3 ? 0.42 : 0.24; this.comboT = 0.65;
        if (mx) this.face = mx;
        if (this.combo === 3) this.vx = this.face * 300; // uchinchi zarbada oldinga intilish
        A.play('swing');
      }
      if (this.atk > 0) {
        this.atk += dt / (this.combo === 3 ? 0.3 : 0.22);
        if (!this.atkHit && this.atk > 0.35) { this.atkHit = true; g.playerMelee(this); }
        if (this.atk >= 1) this.atk = 0;
      }

      if (I.pressed.special) this.trySpecial(g);
      if (I.pressed.dash) this.tryDash(g);
      if (I.pressed.blast) this.tryBlast(g);
      if (I.pressed.potion) this.usePotion(g);

      // Energiya tiklanishi
      this.en = Math.min(st.maxEn, this.en + (7 + st.lvl * 0.6) * dt);

      // ---- Fizika ----
      this.dropThrough = this.dropT > 0;
      const wasGround = this.onGround, vyBefore = this.vy;
      QM.moveBody(this, dt, g.lv, this.dashT > 0);
      if (!wasGround && this.onGround && vyBefore > 500) {
        A.play('land'); g.parts.burst(this.cx, this.y + this.h, 6, { color: 'rgba(200,200,200,0.5)', min: 30, max: 90, angle: -Math.PI / 2, spread: 1.5, life: 0.35, size: 3 });
      }
      if (this.onGround && !this.onPlat) this.safeX = this.x;
      // Jarlikka tushib ketsa
      if (this.y > 640) {
        this.hurt(Math.round(st.maxHp * 0.15), 0, g, true);
        if (this.hp > 0) { this.x = this.safeX - this.face * 40; this.y = 200; this.vx = 0; this.vy = 0; this.invul = 1.2; }
      }
      this.ghosts.forEach(gh => (gh.life -= dt)); this.ghosts = this.ghosts.filter(gh => gh.life > 0);
    }

    trySpecial(g) {
      if (this.specCool > 0) return;
      if (this.en < 15) return g.text(this.cx, this.y - 10, 'Energiya yetmaydi', '#7fb8ff', 13);
      this.en -= 15; this.specCool = this.awaken > 0 ? 0.12 : 0.35; A.play('magic');
      const dmg = this.awaken > 0 ? QM.AWAKEN_POWER : this.st.dmg * 1.6, angs = this.awaken > 0 ? [-0.3, -0.15, 0, 0.15, 0.3] : this.has('fury') ? [-0.18, 0, 0.18] : [0];
      angs.forEach(a => g.addProj({ x: this.cx + this.face * 16, y: this.y + 18, vx: Math.cos(a) * 640 * this.face, vy: Math.sin(a) * 640, r: this.awaken > 0 ? 16 : 9, dmg, from: 'player', kind: 'light', color: '#ffd36b', life: 1.1, pierce: this.awaken > 0 }));
      g.parts.burst(this.cx + this.face * 20, this.y + 18, 12, { color: ['#ffd36b', '#fff'], glow: 1, min: 40, max: 160, life: 0.3, size: 2.5 });
    }
    tryDash(g) {
      if (!this.has('dash')) return g.text(this.cx, this.y - 10, '2-darajada ochiladi', '#aaa', 13);
      if (this.dashCool > 0 || this.en < 8) return;
      this.en -= 8; this.dashT = 0.17; this.dashCool = 0.65; this.invul = Math.max(this.invul, 0.25);
      const mx = (QM.Input.down.right ? 1 : 0) - (QM.Input.down.left ? 1 : 0); if (mx) this.face = mx;
      this.vx = this.face * 760; this.vy = 0; A.play('dash');
    }
    tryBlast(g) {
      if (!this.has('blast')) return g.text(this.cx, this.y - 10, '5-darajada ochiladi', '#aaa', 13);
      if (this.blastCool > 0) return;
      if (this.en < 45) return g.text(this.cx, this.y - 10, 'Energiya yetmaydi', '#7fb8ff', 13);
      this.en -= 45; this.blastCool = this.awaken > 0 ? 0.6 : 2.5;
      g.playerBlast(this);
    }
    usePotion(g) {
      if (this.st.potions <= 0) return g.text(this.cx, this.y - 10, 'Ichimlik yo‘q', '#ff8a8a', 13);
      if (this.hp >= this.st.maxHp) return;
      this.st.potions--; const h = Math.round(this.st.maxHp * 0.45);
      this.hp = Math.min(this.st.maxHp, this.hp + h); A.play('potion');
      g.text(this.cx, this.y - 10, '+' + h, '#6aff8a', 18);
      g.parts.burst(this.cx, this.cy, 25, { color: ['#6aff8a', '#d0ffd8'], glow: 1, min: 30, max: 120, angle: -Math.PI / 2, spread: 1.2, life: 0.8, size: 2.5 });
    }

    hurt(dmg, dir, g, ignoreInvul) {
      if (this.awaken > 0 || g.cinematic) return;
      if (!ignoreInvul && (this.invul > 0 || this.dashT > 0)) return;
      if (g.state !== 'play') return;
      const red = Math.min(0.6, (this.has('shield') ? 0.2 : 0) + (this.st.def || 0));
      dmg = Math.max(1, Math.round(dmg * (1 - red)));
      this.hp -= dmg; this.invul = 0.9; this.hurtT = 0.22; this.hitsTaken++;
      if (dir) { this.vx = dir * 320; this.vy = -330; }
      this.atk = 0; A.play('hurt'); g.shake = Math.max(g.shake, 9); g.redFlash = 0.35;
      g.text(this.cx, this.y - 6, '-' + dmg, '#ff5a5a', 18);
      g.parts.burst(this.cx, this.cy, 14, { color: ['#ff4a4a', '#ffffff'], min: 60, max: 220, life: 0.4, size: 2.5 });
      if (this.hp <= 0 && g.onPlayerLow && g.onPlayerLow(this)) return; // maxsus voqea (masalan, uyg'onish)
      if (this.hp <= 0 && this.has('revive') && !this.revived) {
        this.revived = true; this.hp = Math.round(this.st.maxHp * 0.5); this.invul = 2;
        g.banner('Nur ruhi!', 'Otangning ruhi seni yana oyoqqa turg‘izdi', '#ffd36b', 2.4); A.play('levelup'); g.whiteFlash = 0.5;
        return;
      }
      if (this.hp <= 0) { this.hp = 0; g.onPlayerDeath(); }
    }

    draw(ctx) {
      const lvl = this.st.lvl, aw = this.awaken > 0, s = (0.76 + Math.min(lvl, 10) * 0.012 + Math.min(lvl, 120) * 0.0006) * (aw ? 1.25 : 1); // qahramon kuchaygan sari o'sadi
      if (aw) { // Uyg'ongan qudrat: ulkan oltin nur ustuni
        const t = this.t;
        QM.glow(ctx, this.cx, this.cy, 160 + Math.sin(t * 12) * 20, 'rgba(255,220,120,0.55)');
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const gr = ctx.createLinearGradient(this.cx - 40, 0, this.cx + 40, 0); gr.addColorStop(0, 'rgba(255,220,120,0)'); gr.addColorStop(0.5, `rgba(255,240,190,${0.35 + 0.15 * Math.sin(t * 20)})`); gr.addColorStop(1, 'rgba(255,220,120,0)');
        ctx.fillStyle = gr; ctx.fillRect(this.cx - 40, -60, 80, this.y + this.h + 60); ctx.restore();
      }
      const look = {
        body: '#2d4f8e', armor: '#e4c46c', cape: '#e8b54a', legs: '#22283a', skin: '#e8bf98', helm: 'hair',
        eyes: aw ? '#ffffff' : lvl >= 5 ? '#ffe08a' : '#1a1a1a', eyeGlow: aw ? 3 : lvl >= 5 ? 0.8 : 0, hair: aw ? '#ffe9a0' : '#3a2414', weapon: 'sword', blade: '#eef4ff',
        bladeGlow: lvl >= 3 ? '#ffd36b' : null, trail: lvl >= 7 ? '#ffb43a' : '#9fd8ff', emblem: '#fff3c0',
        glow: `rgba(255,215,120,${Math.min(0.4, 0.06 + lvl * 0.03)})`,
        // Otaning qudrati: oltin aura alangasi, daraja oshgani sari kuchayadi; 5-darajadan chaqmoq ham chaqnaydi
        power: { color: aw ? '#fff1b0' : lvl >= 7 ? '#ffb43a' : '#ffd36b', level: aw ? 1 : Math.min(1, 0.3 + lvl * 0.1), bolts: aw || lvl >= 5 },
        trimC: '#fff3c0',
      };
      for (const gh of this.ghosts) QM.drawFigure(ctx, Object.assign({}, look, { x: gh.x, y: gh.y, s, face: gh.face, pose: 'run', alpha: gh.life * 1.6, flash: true, noShadow: true, glow: null }));
      const pose = this.dashT > 0 ? 'run' : !this.onGround ? 'jump' : Math.abs(this.vx) > 30 ? 'run' : 'idle';
      const blink = !aw && this.invul > 0 && Math.floor(this.t * 20) % 2 === 0;
      QM.drawFigure(ctx, Object.assign(look, { x: this.cx, y: this.y + this.h, s, face: this.face, t: this.t, pose, attack: this.atk, alpha: blink ? 0.4 : 1 }));
    }
  }
  QM.Player = Player;
})(window.QM);
