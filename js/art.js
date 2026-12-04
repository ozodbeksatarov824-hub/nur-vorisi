'use strict';
/* =========================================================
   Qudrat merosi — Umumiy grafika: yordamchi funksiyalar,
   qahramon figurasi, zarrachalar, portal, chaqmoq, tog'lar.
   Intro va o'yin ikkalasi shu fayldan foydalanadi.
   ========================================================= */
window.QM = window.QM || {};
(function (QM) {
  const TAU = Math.PI * 2;
  QM.TAU = TAU;
  QM.W = 960; QM.H = 540; // mantiqiy ekran o'lchami

  // ---------- Matematik yordamchilar ----------
  QM.rand = (a, b) => a + Math.random() * (b - a);
  QM.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  QM.lerp = (a, b, t) => a + (b - a) * t;
  QM.ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  QM.easeOut = t => 1 - Math.pow(1 - t, 3);
  QM.overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  /** Takrorlanuvchi tasodifiy sonlar generatori (bir xil seed — bir xil dunyo) */
  QM.seeded = function (seed) {
    seed = seed % 2147483647; if (seed <= 0) seed += 2147483646;
    return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  };
  /** Ikki hex rangni aralashtirish */
  QM.mix = function (a, b, k) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const r = Math.round(QM.lerp(pa >> 16, pb >> 16, k)), g = Math.round(QM.lerp((pa >> 8) & 255, (pb >> 8) & 255, k)), bl = Math.round(QM.lerp(pa & 255, pb & 255, k));
    return `rgb(${r},${g},${bl})`;
  };

  /** Yumaloq burchakli to'rtburchak yo'li */
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  QM.rr = rr;

  /** Yumshoq nur (radial gradient) */
  QM.glow = function (ctx, x, y, r, color, alpha = 1) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.globalAlpha *= alpha; ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
  };

  /* =========================================================
     Qahramon / jangchi figurasi.
     Oyoqlari (x, y) nuqtada. Balandligi taxminan 60*s piksel.
     o: { x,y,s,face,t,pose:'idle'|'run'|'jump', attack:0..1,
          body, armor, cape, legs, skin, hair, helm, eyes,
          weapon:'sword'|'spear'|'bow'|'staff'|'dagger'|null,
          armAng, kneel, lie, rot, alpha, flash, glow, trail, ... }
     ========================================================= */
  QM.drawFigure = function (ctx, o) {
    const t = o.t || 0, s = o.s || 1, f = o.face || 1, pose = o.pose || 'idle';
    const fl = o.flash;
    const col = c => (fl ? '#ffffff' : c);
    const run = pose === 'run' ? Math.sin(t * 13) : 0;
    const bob = pose === 'run' ? -Math.abs(Math.cos(t * 13)) * 2.2 : pose === 'idle' ? Math.sin(t * 2.6) * 0.7 : 0;

    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    ctx.scale(f * s, s);

    // Soya
    if (!o.noShadow && !o.lie) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(0, 0, 15, 3.5, 0, 0, TAU); ctx.fill();
    }
    // Aura
    if (o.glow) {
      const g = ctx.createRadialGradient(0, -30, 2, 0, -30, 52);
      g.addColorStop(0, o.glow); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(-55, -85, 110, 95); ctx.restore();
    }
    if (o.lie) { ctx.rotate(-Math.PI / 2 * o.lie); ctx.translate(0, o.lie * 4); }
    if (o.rot) { ctx.translate(0, -30); ctx.rotate(o.rot); ctx.translate(0, 30); }
    const kneel = o.kneel ? 1 : 0;
    ctx.translate(0, bob + kneel * 9);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // Plash (orqada)
    if (o.cape) {
      const sw = Math.sin(t * 4 + 1) * 3 + (pose === 'run' ? -7 : 0) + (o.capeBlow || 0);
      ctx.fillStyle = col(o.cape);
      ctx.beginPath(); ctx.moveTo(-5, -45);
      ctx.quadraticCurveTo(-11 + sw * 0.4, -25, -15 + sw, -3 + kneel * -6);
      ctx.lineTo(-1, -6); ctx.lineTo(5, -45); ctx.closePath(); ctx.fill();
    }

    // Oyoqlar
    const legC = col(o.legs || '#2b2420'), bootC = col(o.boots || '#17110e');
    const leg = (hx, kx, ky, fx, fy) => {
      ctx.strokeStyle = legC; ctx.lineWidth = 5.5;
      ctx.beginPath(); ctx.moveTo(hx, -22); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
      ctx.fillStyle = bootC; ctx.fillRect(fx - 3, fy - 3, 8, 3.5);
    };
    if (kneel) { leg(-2, -9, -3, -15, -1); leg(2, 9, -12, 9, 0); }
    else if (pose === 'jump') { leg(-2, -1, -12, -6, -4); leg(2, 8, -15, 6, -7); }
    else { const a = run * 9; leg(-2, -1 - a * 0.5, -11, -2 - a, 0); leg(2, 2 + a * 0.5, -11, 2 + a, 0); }

    // Orqa qo'l
    ctx.strokeStyle = col(o.sleeve || o.body); ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(-1, -42); ctx.lineTo(-3 - run * 6 + (o.backArmX || 0), -30 + (o.backArmY || 0)); ctx.stroke();

    // Tana
    ctx.fillStyle = col(o.body); rr(ctx, -8, -47, 16, 27, 4); ctx.fill();
    if (o.armor) {
      ctx.fillStyle = col(o.armor); rr(ctx, -8.5, -47.5, 17, 11, 4); ctx.fill();
      ctx.fillRect(-8, -25, 16, 3);
    }
    if (o.emblem) { ctx.fillStyle = col(o.emblem); ctx.beginPath(); ctx.arc(1, -32, 2.6, 0, TAU); ctx.fill(); }

    // Bosh
    const hy = -54;
    ctx.fillStyle = col(o.skin || '#e0b48a'); ctx.beginPath(); ctx.arc(1, hy, 7, 0, TAU); ctx.fill();
    const hair = col(o.hair || '#2a1a10');
    switch (o.helm) {
      case 'hair':
        ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(0.5, hy - 1.5, 7.4, Math.PI * 0.92, Math.PI * 2.08); ctx.fill();
        ctx.fillRect(-7, hy - 2, 4.5, 7); break;
      case 'crown':
        ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(0.5, hy - 1.5, 7.4, Math.PI * 0.92, Math.PI * 2.08); ctx.fill();
        ctx.fillRect(-7, hy - 2, 4.5, 8);
        ctx.beginPath(); ctx.arc(3, hy + 4.5, 4.2, 0, Math.PI); ctx.fill(); // soqol
        ctx.fillStyle = col('#ffd35a');
        ctx.beginPath(); ctx.moveTo(-6, hy - 5); ctx.lineTo(-6, hy - 12); ctx.lineTo(-3, hy - 8.5); ctx.lineTo(0.5, hy - 14);
        ctx.lineTo(4, hy - 8.5); ctx.lineTo(7, hy - 12); ctx.lineTo(7, hy - 5); ctx.closePath(); ctx.fill(); break;
      case 'horns':
        ctx.fillStyle = col(o.helmC || '#1b1622');
        ctx.beginPath(); ctx.arc(1, hy - 1, 8, Math.PI, 0); ctx.lineTo(9, hy + 5); ctx.lineTo(4.5, hy + 3); ctx.lineTo(4.5, hy - 1);
        ctx.lineTo(-7, hy + 1); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = col(o.hornC || '#d8cfc0'); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-4, hy - 6); ctx.quadraticCurveTo(-13, hy - 10, -10, hy - 21);
        ctx.moveTo(5, hy - 6); ctx.quadraticCurveTo(13, hy - 12, 9, hy - 22); ctx.stroke(); break;
      case 'helm':
        ctx.fillStyle = col(o.helmC || '#9aa3ad');
        ctx.beginPath(); ctx.arc(1, hy - 1, 7.8, Math.PI * 1.02, -0.05); ctx.lineTo(8.5, hy + 1); ctx.lineTo(-7, hy + 1); ctx.closePath(); ctx.fill();
        ctx.fillRect(4, hy - 1, 2, 6);
        if (o.plume) { ctx.fillStyle = col(o.plume); ctx.beginPath(); ctx.ellipse(-2, hy - 10, 6, 2.5, -0.5, 0, TAU); ctx.fill(); }
        break;
      case 'hood':
        ctx.fillStyle = col(o.hoodC || o.cape || '#333');
        ctx.beginPath(); ctx.moveTo(-8, hy + 7); ctx.quadraticCurveTo(-11, hy - 11, 2, hy - 12);
        ctx.quadraticCurveTo(11, hy - 9, 9.5, hy + 1); ctx.lineTo(5, hy + 1); ctx.quadraticCurveTo(5, hy - 6, -1, hy - 5);
        ctx.lineTo(-2, hy + 7); ctx.closePath(); ctx.fill(); break;
    }
    // Ko'zlar
    if (o.eyes) {
      ctx.fillStyle = col(o.eyes); ctx.fillRect(3.5, hy - 1.8, 2.4, 2);
      if (o.eyeGlow) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(5, hy - 1, 0, 5, hy - 1, 8 * o.eyeGlow);
        g.addColorStop(0, o.eyes); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(-5, hy - 11, 20, 20); ctx.restore();
      }
    }

    // Oldingi qo'l va qurol
    let ang = o.armAng != null ? o.armAng : (pose === 'run' ? -0.45 + run * 0.5 : -0.75);
    if (o.attack > 0) ang = -3.3 + QM.easeOut(Math.min(1, o.attack)) * 2.9;
    ctx.save(); ctx.translate(2, -42);
    // Qilich izi (trail)
    if (o.attack > 0.12 && o.attack < 0.9 && o.trail) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.55 * (1 - o.attack);
      ctx.strokeStyle = o.trail; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(0, 0, 38, -3.3 + Math.PI / 2, ang + Math.PI / 2); ctx.stroke();
      ctx.lineWidth = 3; ctx.globalAlpha = Math.min(1, ctx.globalAlpha * 1.8); ctx.strokeStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, 0, 40, Math.max(-3.3, ang - 1) + Math.PI / 2, ang + Math.PI / 2); ctx.stroke();
      ctx.restore();
    }
    ctx.rotate(ang);
    ctx.strokeStyle = col(o.sleeve || o.body); ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 13); ctx.stroke();
    ctx.fillStyle = col(o.skin || '#e0b48a'); ctx.beginPath(); ctx.arc(0, 14, 2.7, 0, TAU); ctx.fill();
    ctx.translate(0, 14);
    switch (o.weapon) {
      case 'sword':
        ctx.fillStyle = col(o.blade || '#dfe6ee');
        ctx.beginPath(); ctx.moveTo(-1.7, 2); ctx.lineTo(-1.7, 31); ctx.lineTo(0, 36); ctx.lineTo(1.7, 31); ctx.lineTo(1.7, 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = col(o.guard || '#c9a23a'); ctx.fillRect(-5, 0, 10, 2.5);
        if (o.bladeGlow) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = o.bladeGlow; ctx.globalAlpha *= 0.6; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(0, 35); ctx.stroke(); ctx.restore();
        }
        break;
      case 'dagger':
        ctx.fillStyle = col(o.blade || '#a080c0');
        ctx.beginPath(); ctx.moveTo(-1.4, 2); ctx.lineTo(0, 17); ctx.lineTo(1.4, 2); ctx.closePath(); ctx.fill();
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#c45cff'; ctx.lineWidth = 4; ctx.globalAlpha *= 0.6;
        ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, 17); ctx.stroke(); ctx.restore(); break;
      case 'spear':
        ctx.strokeStyle = col('#6a4a2a'); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, 40); ctx.stroke();
        ctx.fillStyle = col(o.blade || '#cfd6de');
        ctx.beginPath(); ctx.moveTo(-3, 40); ctx.lineTo(0, 52); ctx.lineTo(3, 40); ctx.closePath(); ctx.fill(); break;
      case 'bow':
        ctx.strokeStyle = col('#6a4422'); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(-17, -2); ctx.quadraticCurveTo(0, 15, 17, -2); ctx.stroke();
        ctx.strokeStyle = col('#ddd'); ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(-17, -2); ctx.lineTo(0, o.draw ? -8 : -2); ctx.lineTo(17, -2); ctx.stroke(); break;
      case 'staff':
        ctx.strokeStyle = col('#5a3a20'); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(0, 26); ctx.stroke();
        ctx.fillStyle = col(o.orb || '#7fd8ff'); ctx.beginPath(); ctx.arc(0, 29, 3.5, 0, TAU); ctx.fill();
        if (!fl) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createRadialGradient(0, 29, 0, 0, 29, 14); g.addColorStop(0, o.orb || '#7fd8ff'); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.fillRect(-14, 15, 28, 28); ctx.restore();
        }
        break;
    }
    ctx.restore();
    ctx.restore();
  };

  /** Katapulta */
  QM.drawCatapult = function (ctx, x, y, s, armAng) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 0, 36, 5, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#4a301a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(0, -40); ctx.lineTo(10, -14); ctx.stroke();
    ctx.fillStyle = '#5a3b22'; ctx.fillRect(-32, -16, 64, 8);
    ctx.save(); ctx.translate(0, -38); ctx.rotate(armAng);
    ctx.strokeStyle = '#6a4626'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(22, 0); ctx.stroke();
    ctx.fillStyle = '#3a2414'; ctx.beginPath(); ctx.arc(-36, -3, 6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5a5248'; ctx.fillRect(16, -6, 12, 12);
    ctx.restore();
    ctx.fillStyle = '#2a1a0e';
    [-20, 20].forEach(wx => { ctx.beginPath(); ctx.arc(wx, -5, 7, 0, TAU); ctx.fill(); });
    ctx.fillStyle = '#7a5a3a'; [-20, 20].forEach(wx => { ctx.beginPath(); ctx.arc(wx, -5, 2, 0, TAU); ctx.fill(); });
    ctx.restore();
  };

  /** Bayroq */
  QM.drawBanner = function (ctx, x, y, h, t, cloth, emblem, kind) {
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
    ctx.fillStyle = cloth; ctx.beginPath(); ctx.moveTo(x, y - h);
    const L = 46;
    for (let i = 0; i <= 10; i++) { const k = i / 10; ctx.lineTo(x + L * k, y - h + Math.sin(t * 4 + k * 5) * 4 * k); }
    for (let i = 10; i >= 0; i--) { const k = i / 10; ctx.lineTo(x + L * k, y - h + 32 + Math.sin(t * 4 + k * 5) * 4 * k); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = emblem;
    const ex = x + 22, ey = y - h + 16 + Math.sin(t * 4 + 2.4) * 2;
    if (kind === 'sun') {
      ctx.beginPath(); ctx.arc(ex, ey, 6, 0, TAU); ctx.fill();
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ctx.fillRect(ex + Math.cos(a) * 9 - 1, ey + Math.sin(a) * 9 - 1, 2.5, 2.5); }
    } else {
      ctx.beginPath(); ctx.ellipse(ex, ey, 9, 4.5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(ex, ey, 1.8, 4, 0, 0, TAU); ctx.fill();
    }
  };

  /* ---------- Zarrachalar tizimi ---------- */
  QM.Particles = class {
    constructor(max = 1400) { this.list = []; this.max = max; }
    add(p) {
      p.life = p.life || 1; p.maxLife = p.life; p.vx = p.vx || 0; p.vy = p.vy || 0; p.size = p.size || 3;
      p.grav = p.grav || 0; p.drag = p.drag == null ? 0.97 : p.drag;
      this.list.push(p); if (this.list.length > this.max) this.list.shift();
    }
    /** n ta zarrachani bir nuqtadan sochish */
    burst(x, y, n, o) {
      for (let i = 0; i < n; i++) {
        const a = o.angle != null ? o.angle + QM.rand(-(o.spread || 0), o.spread || 0) : Math.random() * TAU;
        const sp = QM.rand(o.min || 40, o.max || 200);
        this.add({
          x: x + QM.rand(-(o.jx || 0), o.jx || 0), y: y + QM.rand(-(o.jy || 0), o.jy || 0),
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          life: QM.rand(o.lifeMin || 0.3, o.life || 0.8), size: QM.rand(o.sizeMin || 1.5, o.size || 4),
          color: Array.isArray(o.color) ? o.color[i % o.color.length] : o.color,
          grav: o.grav || 0, drag: o.drag, glow: o.glow, shape: o.shape, grow: o.grow,
        });
      }
    }
    update(dt) {
      const L = this.list;
      for (let i = L.length - 1; i >= 0; i--) {
        const p = L[i];
        p.life -= dt;
        if (p.life <= 0) { L.splice(i, 1); continue; }
        p.vy += p.grav * dt;
        const d = Math.pow(p.drag, dt * 60); p.vx *= d; p.vy *= d;
        p.x += p.vx * dt; p.y += p.vy * dt;
      }
    }
    draw(ctx) {
      for (const p of this.list) {
        const k = p.life / p.maxLife;
        ctx.globalAlpha = Math.min(1, k * 1.6);
        ctx.globalCompositeOperation = p.glow ? 'lighter' : 'source-over';
        if (p.shape === 'spark') {
          ctx.strokeStyle = p.color; ctx.lineWidth = p.size * 0.6;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); ctx.stroke();
        } else if (p.shape === 'ring') {
          ctx.strokeStyle = p.color; ctx.lineWidth = 4 * k;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size + (1 - k) * p.grow, 0, TAU); ctx.stroke();
        } else {
          const r = p.grow ? p.size + (1 - k) * p.grow : p.size * (0.3 + 0.7 * k);
          ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
        }
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  };

  /* ---------- Portal (aylanuvchi sehrli eshik) ---------- */
  QM.drawPortal = function (ctx, x, y, r, t, alpha = 1) {
    if (r <= 0.5) return;
    ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y);
    // Tashqi nur
    const g0 = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 2.2);
    g0.addColorStop(0, 'rgba(120,210,255,0.55)'); g0.addColorStop(0.5, 'rgba(255,200,90,0.18)'); g0.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g0; ctx.fillRect(-r * 2.2, -r * 2.2, r * 4.4, r * 4.4);
    ctx.scale(0.62, 1);
    // Ichki qorong'i yadro (yulduzli)
    ctx.globalCompositeOperation = 'source-over';
    const g1 = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g1.addColorStop(0, '#0a0620'); g1.addColorStop(0.6, '#1a2a6a'); g1.addColorStop(0.92, '#6fd3ff'); g1.addColorStop(1, 'rgba(111,211,255,0)');
    ctx.fillStyle = g1; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    // Aylanuvchi spiral qo'llar
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      ctx.save(); ctx.rotate(t * (2.2 + i * 0.15) + i * TAU / 6);
      ctx.strokeStyle = i % 2 ? 'rgba(255,214,107,0.8)' : 'rgba(130,220,255,0.85)';
      ctx.lineWidth = r * 0.07;
      ctx.beginPath(); ctx.arc(0, 0, r * (0.55 + (i % 3) * 0.15), 0, 1.6); ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < 12; i++) {
      const a = t * 1.3 + i * 2.39, d = ((t * 0.5 + i * 0.083) % 1) * r * 0.85;
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 1.6, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,240,200,0.9)'; ctx.lineWidth = r * 0.05;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.97, 0, TAU); ctx.stroke();
    ctx.restore();
  };

  /* ---------- Chaqmoq ---------- */
  QM.makeBolt = function (x1, y1, x2, y2, rough = 40) {
    const pts = [[x1, y1]], n = 14;
    for (let i = 1; i < n; i++) { const k = i / n; pts.push([QM.lerp(x1, x2, k) + QM.rand(-rough, rough), QM.lerp(y1, y2, k)]); }
    pts.push([x2, y2]);
    // Tarmoqlar
    const branches = [];
    for (let b = 0; b < 3; b++) {
      const s = pts[2 + Math.floor(Math.random() * (n - 4))], br = [s.slice()];
      let bx = s[0], by = s[1]; const dir = Math.random() < 0.5 ? -1 : 1;
      for (let i = 0; i < 5; i++) { bx += dir * QM.rand(10, 30); by += QM.rand(15, 30); br.push([bx, by]); }
      branches.push(br);
    }
    return { pts, branches };
  };
  QM.drawBolt = function (ctx, bolt, alpha) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
    const path = pts => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts) ctx.lineTo(p[0], p[1]); ctx.stroke(); };
    [[14, 'rgba(120,140,255,0.25)'], [6, 'rgba(180,200,255,0.6)'], [2, '#ffffff']].forEach(([w, c]) => {
      ctx.globalAlpha = alpha; ctx.lineWidth = w; ctx.strokeStyle = c; path(bolt.pts);
      ctx.lineWidth = w * 0.5; bolt.branches.forEach(path);
    });
    ctx.restore();
  };

  /* ---------- Tog' tizmalari (parallaks fon) ---------- */
  QM.makeRidge = function (seed, len, base, amp, step) {
    const r = QM.seeded(seed), pts = [];
    let y = base;
    for (let x = -50; x <= len + step; x += step) {
      y += (r() - 0.5) * amp; y = QM.lerp(y, base, 0.18);
      pts.push([x, y - r() * amp * 0.4]);
    }
    return pts;
  };
  QM.drawRidge = function (ctx, pts, color, bottom = 700) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(pts[0][0], bottom);
    for (const p of pts) ctx.lineTo(p[0], p[1]);
    ctx.lineTo(pts[pts.length - 1][0], bottom); ctx.closePath(); ctx.fill();
  };
})(window.QM);
