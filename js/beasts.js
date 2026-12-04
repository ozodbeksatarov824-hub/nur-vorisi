'use strict';
/* =========================================================
   Nur vorisi — Maxluq bosslar: bo'ri, golem, chayon, ajdaho, ilon.
   Hammasi silliq egri chiziqlar, soya va yaltirash bilan chiziladi.
   Mahalliy koordinatalar: o'ngga qaraydi, oyoqlari y=0 da.
   ========================================================= */
(function (QM) {
  const TAU = Math.PI * 2, dk = QM.dk, limb = QM.limb;

  /** Butun shakl ustiga hajm beruvchi soya-yorug'lik */
  function volume(ctx, x0, y0, x1, y1) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(0.45, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = g; ctx.fill();
  }
  function eyeGlow(ctx, x, y, r, c) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.6, -0.2, 0, TAU); ctx.fill();
    QM.glow(ctx, x, y, r * 6, c, 0.9);
    ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, r * 0.8, r * 0.45, -0.2, 0, TAU); ctx.fill();
  }

  /* ---------- Bo'ri ---------- */
  function wolf(ctx, o) {
    const t = o.t, run = o.pose === 'run' ? Math.sin(t * 14) : 0, c = o.col(o.color), d = o.col(o.dark), atk = o.atk || 0;
    const bob = o.pose === 'run' ? -Math.abs(Math.cos(t * 14)) * 3 : Math.sin(t * 2) * 0.8;
    ctx.translate(0, bob);
    // Dum (paxmoq)
    ctx.fillStyle = d;
    ctx.beginPath(); ctx.moveTo(-28, -34); ctx.bezierCurveTo(-44, -38 + run * 4, -56, -30, -60, -18 + run * 5);
    ctx.bezierCurveTo(-50, -24, -40, -24, -30, -26); ctx.closePath(); ctx.fill();
    // Uzoq oyoqlar
    const legs = (x, ph, far) => {
      const a = Math.sin(t * 14 + ph) * (o.pose === 'run' ? 10 : 0);
      ctx.fillStyle = far ? dk(o.color, 0.4) : c;
      limb(ctx, x, -26, x + a * 0.5 - 2, -12, 9, 5, 0.3, 0.1); ctx.fill();
      limb(ctx, x + a * 0.5 - 2, -12, x + a, -1, 5, 3.5, 0.1, 0); ctx.fill();
      ctx.fillStyle = d; ctx.beginPath(); ctx.ellipse(x + a + 2, -1, 4.5, 2, 0, 0, TAU); ctx.fill();
    };
    legs(-20, 0, true); legs(18, 2.2, true);
    // Gavda
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(-30, -30);
    ctx.bezierCurveTo(-30, -46, -10, -48, 6, -46); ctx.bezierCurveTo(18, -52, 28, -50, 32, -40);
    ctx.bezierCurveTo(34, -30, 28, -20, 18, -20); ctx.bezierCurveTo(6, -22, -6, -18, -18, -20);
    ctx.bezierCurveTo(-28, -20, -32, -24, -30, -30); ctx.closePath(); ctx.fill(); if (!o.fl) volume(ctx, 0, -50, 0, -18);
    if (!o.fl) { // jun chiziqlari
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 0.8;
      for (let i = 0; i < 7; i++) { const x = -24 + i * 7; ctx.beginPath(); ctx.moveTo(x, -44 + Math.abs(i - 3)); ctx.quadraticCurveTo(x + 3, -38, x + 1, -32); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.ellipse(22, -30, 9, 8, 0.3, 0, TAU); ctx.fill(); // ko'krak juni
    }
    legs(-16, 3.1, false); legs(22, 5.3, false);
    // Bosh
    ctx.save(); ctx.translate(30, -44); ctx.rotate(-0.1 - atk * 0.25);
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(-8, 6); ctx.bezierCurveTo(-10, -8, 2, -12, 10, -8); ctx.bezierCurveTo(16, -6, 24, -2, 28, 2);
    ctx.lineTo(26, 6 + atk * 3); ctx.bezierCurveTo(18, 8, 8, 12, -2, 12); ctx.closePath(); ctx.fill(); if (!o.fl) volume(ctx, 0, -10, 0, 12);
    // Pastki jag' (hujumda ochiladi)
    ctx.fillStyle = d; ctx.beginPath(); ctx.moveTo(4, 9); ctx.quadraticCurveTo(16, 10 + atk * 9, 24, 7 + atk * 10); ctx.quadraticCurveTo(14, 15 + atk * 8, 2, 12); ctx.fill();
    if (atk > 0.1 && !o.fl) { ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(10 + i * 4, 7.5); ctx.lineTo(11.5 + i * 4, 10.5); ctx.lineTo(13 + i * 4, 7.5); ctx.fill(); } }
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(28, 2, 2.4, 2, 0, 0, TAU); ctx.fill(); // burun
    ctx.fillStyle = d; // quloqlar
    ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(-6, -18); ctx.lineTo(4, -8); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2, -7); ctx.lineTo(4, -20); ctx.lineTo(10, -8); ctx.fill();
    if (!o.fl) eyeGlow(ctx, 12, -3, 2.2, o.eye);
    ctx.restore();
  }

  /* ---------- Golem (tosh / muz / kristall) ---------- */
  function rock(ctx, x, y, rx, ry, rot, c, fl) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = c; ctx.beginPath();
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, k = 0.85 + 0.15 * Math.sin(i * 2.7 + rx); ctx.lineTo(Math.cos(a) * rx * k, Math.sin(a) * ry * k); }
    ctx.closePath(); ctx.fill(); if (!fl) volume(ctx, -rx, -ry, rx, ry);
    ctx.restore();
  }
  function golem(ctx, o) {
    const t = o.t, run = o.pose === 'run' ? Math.sin(t * 8) : 0, c = o.col(o.color), d = o.col(o.dark), atk = o.atk || 0;
    const bob = o.pose === 'run' ? -Math.abs(Math.cos(t * 8)) * 3 : Math.sin(t * 1.6) * 1;
    ctx.translate(0, bob);
    // Oyoqlar
    rock(ctx, -12 - run * 6, -14, 11, 15, 0.1, d, o.fl); rock(ctx, 14 + run * 6, -14, 12, 15, -0.1, c, o.fl);
    rock(ctx, -13 - run * 6, -3, 13, 5, 0, d, o.fl); rock(ctx, 15 + run * 6, -3, 14, 5, 0, c, o.fl);
    // Orqa qo'l
    const armA = o.pose === 'run' ? run * 0.4 : Math.sin(t * 1.6) * 0.1;
    ctx.save(); ctx.translate(-20, -66); ctx.rotate(0.2 - armA);
    rock(ctx, 0, 12, 10, 14, 0, d, o.fl); rock(ctx, 0, 34, 9, 13, 0, d, o.fl); rock(ctx, 0, 52, 12, 11, 0, d, o.fl);
    ctx.restore();
    // Gavda
    rock(ctx, 0, -46, 30, 26, 0, c, o.fl); rock(ctx, 2, -76, 24, 14, 0.1, c, o.fl);
    // Yorilgan joylardan nur chiqadi (yurak)
    if (!o.fl) {
      QM.glow(ctx, 4, -50, 34 + Math.sin(t * 4) * 4, o.eye, 0.55);
      ctx.strokeStyle = o.eye; ctx.lineWidth = 1.6; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(-14, -60); ctx.lineTo(-4, -52); ctx.lineTo(-8, -42); ctx.lineTo(4, -34); ctx.moveTo(-4, -52); ctx.lineTo(10, -56); ctx.lineTo(16, -46); ctx.stroke();
    }
    // Bosh
    rock(ctx, 8, -96, 12, 11, 0, c, o.fl);
    if (!o.fl) { eyeGlow(ctx, 13, -97, 2.2, o.eye); eyeGlow(ctx, 6, -97, 1.8, o.eye); }
    // Old qo'l (hujumda ko'tarilib uriladi)
    const swing = atk > 0 ? -2.6 + QM.easeOut(Math.min(1, atk)) * 2.9 : 0.1 + armA;
    ctx.save(); ctx.translate(24, -68); ctx.rotate(-swing * 0.9 - 0.1);
    rock(ctx, 0, 12, 11, 15, 0, c, o.fl); rock(ctx, 0, 34, 10, 14, 0, c, o.fl); rock(ctx, 0, 54, 14, 12, 0, c, o.fl);
    ctx.restore();
  }

  /* ---------- Chayon ---------- */
  function scorpion(ctx, o) {
    const t = o.t, c = o.col(o.color), d = o.col(o.dark), atk = o.atk || 0, walk = o.pose === 'run' ? t * 16 : t * 2;
    // Oyoqlar (6 ta, ingichka va bo'g'imli)
    ctx.strokeStyle = d; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      for (const far of [1, 0]) {
        const bx = -18 + i * 11, ph = Math.sin(walk + i * 1.3 + far * 3) * 5;
        ctx.lineWidth = far ? 2.4 : 3; ctx.strokeStyle = far ? dk(o.color, 0.5) : d;
        ctx.beginPath(); ctx.moveTo(bx, -16); ctx.quadraticCurveTo(bx - 4 + ph, -28, bx - 9 + ph * 1.4, -1); ctx.stroke();
      }
    }
    // Dum (bo'g'inlar yoyi, uchida zaharli nayza)
    const sting = atk > 0 ? Math.sin(Math.min(1, atk) * Math.PI) : 0;
    let px = -24, py = -20;
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI * 0.75 + i * 0.36 + sting * 0.25 + Math.sin(t * 2 + i) * 0.04;
      const nx = px + Math.cos(a) * 10 * (1 + sting * 0.25), ny = py + Math.sin(a) * 10 * (1 + sting * 0.25);
      ctx.fillStyle = i % 2 ? c : dk(o.color, 0.15); ctx.beginPath(); ctx.ellipse((px + nx) / 2, (py + ny) / 2, 7.5 - i * 0.6, 5.5 - i * 0.4, a, 0, TAU); ctx.fill();
      px = nx; py = ny;
    }
    ctx.fillStyle = d; ctx.beginPath(); ctx.moveTo(px - 4, py); ctx.quadraticCurveTo(px + 8, py - 6, px + 14 + sting * 6, py + 8); ctx.quadraticCurveTo(px + 4, py + 4, px - 4, py); ctx.fill();
    if (!o.fl) QM.glow(ctx, px + 12, py + 6, 16, o.proj, 0.8);
    // Gavda bo'laklari
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? c : dk(o.color, 0.1);
      ctx.beginPath(); ctx.ellipse(-16 + i * 11, -18, 11, 9 - Math.abs(i - 1.5) * 0.8, 0, 0, TAU); ctx.fill();
      if (!o.fl) { ctx.beginPath(); ctx.ellipse(-16 + i * 11, -18, 11, 9, 0, 0, TAU); volume(ctx, 0, -27, 0, -9); }
    }
    // Qisqichlar
    const pinch = Math.abs(Math.sin(t * 3)) * 0.3 + atk * 0.5;
    for (const far of [1, 0]) {
      const yy = far ? -22 : -14;
      ctx.fillStyle = far ? dk(o.color, 0.35) : c;
      limb(ctx, 22, yy, 34, yy - 8, 5, 4, 0.2, 0.1); ctx.fill();
      ctx.save(); ctx.translate(36, yy - 9); ctx.rotate(-0.3);
      ctx.beginPath(); ctx.moveTo(0, -5); ctx.bezierCurveTo(10, -10 - pinch * 6, 18, -6, 20, -1 - pinch * 4); ctx.quadraticCurveTo(10, -2, 2, 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 3); ctx.bezierCurveTo(10, 8 + pinch * 6, 16, 6, 18, 2 + pinch * 4); ctx.quadraticCurveTo(10, 1, 2, -1); ctx.fill();
      ctx.restore();
    }
    // Bosh va ko'zlar
    ctx.fillStyle = dk(o.color, 0.05); ctx.beginPath(); ctx.ellipse(24, -19, 8, 7, 0, 0, TAU); ctx.fill();
    if (!o.fl) { eyeGlow(ctx, 28, -22, 1.6, o.eye); eyeGlow(ctx, 25, -23, 1.3, o.eye); }
  }

  /* ---------- Ajdaho ---------- */
  function dragon(ctx, o) {
    const t = o.t, c = o.col(o.color), d = o.col(o.dark), atk = o.atk || 0, flap = Math.sin(t * (o.pose === 'jump' ? 9 : 3.2));
    const bob = Math.sin(t * 2) * 1.5;
    ctx.translate(0, bob);
    // Orqa qanot
    const wing = (sx, far) => {
      ctx.fillStyle = far ? dk(o.color, 0.45) : d;
      const wy = -70 - flap * 26 * (far ? 0.8 : 1);
      ctx.beginPath(); ctx.moveTo(sx, -58);
      ctx.bezierCurveTo(sx - 10, wy - 18, sx - 30, wy - 30, sx - 56, wy - 8);
      ctx.quadraticCurveTo(sx - 48, wy + 6, sx - 46, wy + 16); ctx.quadraticCurveTo(sx - 36, wy + 8, sx - 32, wy + 24);
      ctx.quadraticCurveTo(sx - 22, wy + 16, sx - 16, wy + 30); ctx.quadraticCurveTo(sx - 8, -60, sx + 10, -52); ctx.closePath(); ctx.fill();
      if (!o.fl) {
        ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(sx, -58); ctx.lineTo(sx - 56, wy - 8); ctx.moveTo(sx - 6, -58); ctx.lineTo(sx - 46, wy + 16); ctx.moveTo(sx - 4, -56); ctx.lineTo(sx - 32, wy + 24); ctx.stroke();
      }
    };
    wing(-4, true);
    // Dum
    const sw = Math.sin(t * 2.5) * 6;
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(-30, -38); ctx.bezierCurveTo(-52, -34, -66, -18 + sw, -86, -12 + sw);
    ctx.lineTo(-96, -14 + sw); ctx.lineTo(-86, -8 + sw); ctx.bezierCurveTo(-66, -8 + sw, -50, -20, -28, -24); ctx.closePath(); ctx.fill();
    // Oyoqlar
    const leg = (x, far, ph) => {
      const a = o.pose === 'run' ? Math.sin(t * 10 + ph) * 8 : 0;
      ctx.fillStyle = far ? dk(o.color, 0.4) : c;
      limb(ctx, x, -32, x - 6 + a * 0.5, -16, 13, 8, 0.4, 0.2); ctx.fill();
      limb(ctx, x - 6 + a * 0.5, -16, x + 2 + a, -2, 8, 5, 0.1, 0); ctx.fill();
      ctx.fillStyle = d; ctx.beginPath(); ctx.ellipse(x + 5 + a, -1.5, 7, 2.5, 0, 0, TAU); ctx.fill();
    };
    leg(-18, true, 0); leg(14, true, 2);
    // Gavda
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(-34, -32); ctx.bezierCurveTo(-36, -54, -12, -62, 10, -58); ctx.bezierCurveTo(26, -56, 34, -48, 32, -34);
    ctx.bezierCurveTo(30, -22, 10, -18, -8, -20); ctx.bezierCurveTo(-24, -20, -34, -24, -34, -32); ctx.closePath(); ctx.fill();
    if (!o.fl) {
      volume(ctx, 0, -62, 0, -18);
      ctx.fillStyle = 'rgba(255,220,160,0.18)'; ctx.beginPath(); ctx.ellipse(12, -28, 18, 7, -0.1, 0, TAU); ctx.fill(); // qorin tangachalari
      ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 0.7; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-2 + i * 6, -34); ctx.quadraticCurveTo(1 + i * 6, -27, -2 + i * 6, -21); ctx.stroke(); }
      ctx.fillStyle = d; for (let i = 0; i < 6; i++) { const x = -26 + i * 9; ctx.beginPath(); ctx.moveTo(x, -55 + Math.abs(i - 2) * 1.5); ctx.lineTo(x + 3, -63 + Math.abs(i - 2) * 1.5); ctx.lineTo(x + 6, -55 + Math.abs(i - 2) * 1.5); ctx.fill(); } // tikanlar
    }
    leg(-12, false, 3); leg(20, false, 5);
    // Bo'yin va bosh
    const lift = atk * 0.35;
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(18, -54); ctx.bezierCurveTo(30, -70, 34, -86 + lift * 10, 46, -92 + lift * 14);
    ctx.lineTo(54, -84 + lift * 14); ctx.bezierCurveTo(44, -76, 38, -60, 32, -38); ctx.closePath(); ctx.fill(); if (!o.fl) volume(ctx, 20, -90, 40, -40);
    ctx.save(); ctx.translate(50, -90 + lift * 14); ctx.rotate(0.15 - lift);
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(-8, -6); ctx.bezierCurveTo(0, -12, 14, -10, 26, -4); ctx.lineTo(28, 0); ctx.bezierCurveTo(18, 2, 8, 4, -4, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = d; ctx.beginPath(); ctx.moveTo(-2, 6); ctx.quadraticCurveTo(12, 4 + atk * 10, 26, 2 + atk * 12); ctx.quadraticCurveTo(12, 12 + atk * 8, -4, 9); ctx.fill(); // jag'
    ctx.fillStyle = o.col('#e8dcc8'); // shoxlar
    ctx.beginPath(); ctx.moveTo(-4, -6); ctx.quadraticCurveTo(-14, -16, -22, -14); ctx.quadraticCurveTo(-12, -10, -6, -2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2, -8); ctx.quadraticCurveTo(-4, -20, -12, -22); ctx.quadraticCurveTo(-2, -14, 6, -6); ctx.fill();
    if (!o.fl) {
      eyeGlow(ctx, 10, -5, 2.2, o.eye);
      if (atk > 0.05) QM.glow(ctx, 30, 3, 26 + atk * 20, o.proj, 0.9); // og'zida olov
    }
    ctx.restore();
    wing(6, false);
  }

  /* ---------- Ilon-malika (kobra) ---------- */
  function serpent(ctx, o) {
    const t = o.t, c = o.col(o.color), d = o.col(o.dark), atk = o.atk || 0, sway = Math.sin(t * 2.2) * 4;
    // Yerdagi halqalar
    ctx.fillStyle = d;
    ctx.beginPath(); ctx.ellipse(-14, -9, 34, 10, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(-6, -13, 28, 9, 0.05, 0, TAU); ctx.fill(); if (!o.fl) volume(ctx, 0, -22, 0, -4);
    // Tik turgan gavda
    const lean = atk * 14;
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(4, -16);
    ctx.bezierCurveTo(16 + sway, -40, -4 + sway, -64, 8 + sway + lean, -90);
    ctx.lineTo(22 + sway + lean, -88); ctx.bezierCurveTo(12 + sway, -62, 32 + sway, -40, 22, -12); ctx.closePath(); ctx.fill();
    if (!o.fl) {
      volume(ctx, 0, -90, 30, -10);
      ctx.fillStyle = 'rgba(255,240,180,0.25)'; // qorin plastinkalari
      for (let i = 0; i < 7; i++) { const k = i / 7, x = QM.lerp(20, 16 + sway + lean, k) + Math.sin(k * 3) * 4, y = QM.lerp(-16, -84, k); ctx.beginPath(); ctx.ellipse(x, y, 4.5, 2.4, 0, 0, TAU); ctx.fill(); }
    }
    // Kapyushon (kobra bo'yni)
    ctx.save(); ctx.translate(15 + sway + lean, -94);
    ctx.fillStyle = d;
    ctx.beginPath(); ctx.moveTo(0, 16); ctx.bezierCurveTo(-22, 8, -18, -16, -2, -18); ctx.lineTo(2, -18); ctx.bezierCurveTo(18, -16, 22, 8, 0, 16); ctx.fill();
    if (!o.fl) { ctx.strokeStyle = o.eye; ctx.globalAlpha = 0.6; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(-6, -2, 4, 6, 0, 0, TAU); ctx.ellipse(6, -2, 4, 6, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
    // Bosh
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(-6, -12); ctx.bezierCurveTo(-2, -24, 14, -24, 20, -14 + atk * 2); ctx.lineTo(16, -8); ctx.bezierCurveTo(8, -6, 0, -6, -6, -12); ctx.fill();
    if (atk > 0.1) { ctx.fillStyle = '#5a0a1a'; ctx.beginPath(); ctx.moveTo(10, -10); ctx.lineTo(20, -10 + atk * 8); ctx.lineTo(14, -6); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(14, -11); ctx.lineTo(15, -6); ctx.lineTo(16, -11); ctx.fill(); }
    if (!o.fl) { eyeGlow(ctx, 9, -16, 1.8, o.eye); }
    // Ikki shoxli til
    if (Math.sin(t * 5) > 0.5 && !o.fl) { ctx.strokeStyle = '#ff3a5a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(19, -12); ctx.lineTo(26, -12); ctx.lineTo(29, -15); ctx.moveTo(26, -12); ctx.lineTo(29, -10); ctx.stroke(); }
    ctx.restore();
  }

  const DRAW = { wolf, golem, scorpion, dragon, serpent };
  /** Maxluqning to'qnashuv qutisi (s=1 da) */
  QM.BEAST_BOX = { wolf: [70, 50], golem: [56, 100], scorpion: [80, 34], dragon: [80, 70], serpent: [44, 100] };

  QM.drawBeast = function (ctx, kind, o) {
    const fn = DRAW[kind]; if (!fn) return;
    ctx.save(); ctx.translate(o.x, o.y);
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    ctx.scale((o.face || 1) * o.s, o.s);
    // Soya
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(0, 0, 44, 6, 0, 0, TAU); ctx.fill();
    if (o.power) { // oyoq ostidagi kuch halqasi
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * (o.power.level || 0.6); ctx.strokeStyle = o.power.color; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(0, 0, 50 + Math.sin(o.t * 3) * 3, 9, 0, 0, TAU); ctx.stroke(); ctx.restore();
    }
    const fl = o.flash;
    const oo = Object.assign({}, o, { fl, col: c => (fl ? '#ffffff' : c) });
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    fn(ctx, oo);
    ctx.restore();
    if (o.power && !fl) { // ko'tarilayotgan nur zarralari
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const y = o.y - ((o.t * 50 + i * 17) % (90 * o.s)), x = o.x + Math.sin(o.t * 3 + i * 2) * 40 * o.s;
        ctx.globalAlpha = 0.6; ctx.fillStyle = i % 2 ? '#fff' : o.power.color; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
  };
})(window.QM);
