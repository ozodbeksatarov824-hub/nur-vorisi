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

  /* ---------- Rang soyalash yordamchilari ---------- */
  const DK = new Map();
  /** Hex rangni k ulushda qoraytirish (k<0 — oqartirish). Natija keshlanadi. */
  function dk(c, k) {
    if (!c || c[0] !== '#' || c.length !== 7) return c;
    const key = c + k; let v = DK.get(key);
    if (!v) { v = k >= 0 ? QM.mix(c, '#000000', k) : QM.mix(c, '#ffffff', -k); DK.set(key, v); }
    return v;
  }
  QM.dk = dk;
  /** Figuralar uchun bir martalik gradientlar (mahalliy koordinatalarda, har kontekstga bitta) */
  const GR = new WeakMap();
  function grads(ctx) {
    let g = GR.get(ctx); if (g) return g;
    // Yorug'lik old-yuqoridan tushadi: orqa tomon qorong'i, old tomonda yaltirash
    const torso = ctx.createLinearGradient(-9, 0, 9, 0);
    torso.addColorStop(0, 'rgba(0,0,0,0.5)'); torso.addColorStop(0.45, 'rgba(0,0,0,0.08)');
    torso.addColorStop(0.78, 'rgba(255,255,255,0.14)'); torso.addColorStop(1, 'rgba(0,0,0,0.2)');
    const metal = ctx.createLinearGradient(0, -49, 0, -28);
    metal.addColorStop(0, 'rgba(255,255,255,0.45)'); metal.addColorStop(0.3, 'rgba(255,255,255,0.05)');
    metal.addColorStop(0.62, 'rgba(255,255,255,0.18)'); metal.addColorStop(1, 'rgba(0,0,0,0.35)');
    const head = ctx.createRadialGradient(4.5, -57.5, 0.5, 1, -54, 8.6);
    head.addColorStop(0, 'rgba(255,240,220,0.28)'); head.addColorStop(0.5, 'rgba(0,0,0,0)'); head.addColorStop(1, 'rgba(50,15,0,0.45)');
    const robe = ctx.createLinearGradient(-10, 0, 10, 0);
    robe.addColorStop(0, 'rgba(0,0,0,0.55)'); robe.addColorStop(0.55, 'rgba(0,0,0,0.05)'); robe.addColorStop(1, 'rgba(0,0,0,0.25)');
    g = { torso, metal, head, robe }; GR.set(ctx, g); return g;
  }

  /** Mushakli, uchlari yumaloq qo'l-oyoq bo'lagi: (x1,y1)→(x2,y2), eni w1→w2.
      bA / bB — ikki tomondagi mushak bo'rtig'i (0 — tekis). */
  function limb(ctx, x1, y1, x2, y2, w1, w2, bA, bB) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const a = Math.atan2(ny, nx), mx = x1 + dx * 0.42, my = y1 + dy * 0.42, wm = (w1 + w2) / 4;
    ctx.beginPath();
    ctx.moveTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2);
    ctx.quadraticCurveTo(mx + nx * wm * (1 + bA) * 1.25, my + ny * wm * (1 + bA) * 1.25, x2 + nx * w2 / 2, y2 + ny * w2 / 2);
    ctx.arc(x2, y2, w2 / 2, a, a - Math.PI, true);
    ctx.quadraticCurveTo(mx - nx * wm * (1 + bB) * 1.25, my - ny * wm * (1 + bB) * 1.25, x1 - nx * w1 / 2, y1 - ny * w1 / 2);
    ctx.arc(x1, y1, w1 / 2, a + Math.PI, a, true);
    ctx.closePath();
  }
  QM.limb = limb;

  /* ---------- Super kuch effektlari ---------- */
  /** Orqa qatlam: yerga tushgan nurli halqa va tana atrofida yonayotgan aura alangasi */
  function powerBack(ctx, p, t) {
    const k = p.level == null ? 1 : p.level, c = p.color;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (k > 0.45) { // oyoq ostidagi sehrli doira
      ctx.globalAlpha = 0.55 * k; ctx.strokeStyle = c; ctx.lineWidth = 1.2;
      const r = 19 + Math.sin(t * 3) * 1.5;
      ctx.beginPath(); ctx.ellipse(1, 0, r, r * 0.22, 0, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(1, 0, r * 0.7, r * 0.15, 0, 0, TAU); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const an = t * 0.8 + i * TAU / 8;
        ctx.fillRect(1 + Math.cos(an) * r * 0.85 - 0.8, Math.sin(an) * r * 0.19 - 0.8, 1.6, 1.6);
      }
    }
    // Aura alangasi — tana siluetini o'rab, yuqoriga o'rlaydi
    for (let i = 0; i < 9; i++) {
      const ph = t * (3.1 + i * 0.41) + i * 1.9;
      const x = -10 + i * 2.6 + Math.sin(ph) * 1.6, base = -4 - (i % 3) * 13;
      const h = (16 + 12 * Math.sin(ph * 1.3 + i)) * (0.5 + k * 0.7) + 6;
      ctx.globalAlpha = (0.12 + 0.08 * Math.sin(ph * 2)) * (0.4 + k);
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(x - 5.5, base);
      ctx.quadraticCurveTo(x - 6, base - h * 0.55, x + Math.sin(ph) * 4, base - h);
      ctx.quadraticCurveTo(x + 6, base - h * 0.55, x + 5.5, base); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  /** Old qatlam: tana ustida chaqnaydigan chaqmoq va ko'tarilayotgan nur zarralari */
  function powerFront(ctx, p, t) {
    const k = p.level == null ? 1 : p.level, c = p.color;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) { // nur zarralari
      const y = -((t * 38 + i * 11) % 66), x = Math.sin(t * 4 + i * 2.1) * (10 + i % 3 * 3);
      ctx.globalAlpha = (1 - (-y) / 66) * 0.9 * k; ctx.fillStyle = i % 2 ? '#ffffff' : c;
      ctx.beginPath(); ctx.arc(x, y, 0.9 + (i % 3) * 0.35, 0, TAU); ctx.fill();
    }
    if (p.bolts !== false && Math.random() < 0.22 * k) { // tana bo'ylab chaqmoq
      let x = QM.rand(-9, 9), y = QM.rand(-56, -8);
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let j = 0; j < 4; j++) { x += QM.rand(-6, 6); y += QM.rand(-7, 7); ctx.lineTo(x, y); }
      ctx.globalAlpha = 0.9; ctx.strokeStyle = c; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.7; ctx.stroke();
    }
    ctx.restore();
  }

  /* =========================================================
     Inson figurasi: real nisbatlar (bosh ≈ bo'yning 1/7 qismi),
     mushakli silliq qo'l-oyoqlar, V shaklidagi gavda, naqshli zirh.
     Oyoqlari (x, y) nuqtada. Balandligi taxminan 60*s piksel.
     o: { x,y,s,face,t,pose:'idle'|'run'|'jump', attack:0..1, thrust:-1..1,
          body, armor, trimC, cape, legs, boots, skin, hair, helm, eyes, robe, belt,
          weapon:'sword'|'spear'|'bow'|'staff'|'dagger'|null,
          power:{ color, level:0..1, bolts }, armAng, kneel, lie, rot, alpha, flash, glow, trail, ... }
     eyes: undefined — oddiy inson ko'zi, null — ko'z chizilmaydi.
     ========================================================= */
  QM.drawFigure = function (ctx, o) {
    const t = o.t || 0, s = o.s || 1, f = o.face || 1, pose = o.pose || 'idle';
    const fl = o.flash, G = grads(ctx), pw = !fl && o.power;
    const col = c => (fl ? '#ffffff' : c);
    const run = pose === 'run' ? Math.sin(t * 13) : 0;
    const bob = pose === 'run' ? -Math.abs(Math.cos(t * 13)) * 2.2 : pose === 'idle' ? Math.sin(t * 2.6) * 0.7 : 0;
    const breathe = pose === 'idle' ? Math.sin(t * 2.6) * 0.35 : 0;
    const shade = grad => { if (!fl) { ctx.fillStyle = grad; ctx.fill(); } };
    const outline = (a = 0.35) => { if (!fl) { ctx.strokeStyle = `rgba(0,0,0,${a})`; ctx.lineWidth = 0.6; ctx.stroke(); } };
    const line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
    const trim = o.trimC || (o.armor ? dk(o.armor, -0.35) : null);

    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    ctx.scale(f * s, s);

    // Soya
    if (!o.noShadow && !o.lie) {
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath(); ctx.ellipse(1, 0, 14, 3.2, 0, 0, TAU); ctx.fill();
    }
    // Aura
    if (o.glow) {
      const g = ctx.createRadialGradient(0, -30, 2, 0, -30, 52);
      g.addColorStop(0, o.glow); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(-55, -85, 110, 95); ctx.restore();
    }
    if (pw && !o.lie) powerBack(ctx, pw, t);
    if (o.lie) { ctx.rotate(-Math.PI / 2 * o.lie); ctx.translate(0, o.lie * 4); }
    if (o.rot) { ctx.translate(0, -30); ctx.rotate(o.rot); ctx.translate(0, 30); }
    const kneel = o.kneel ? 1 : 0;
    ctx.translate(0, bob + kneel * 9);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const skin = o.skin || '#e0b48a';

    // Plash (orqada, yelkadan to'lqinlanib tushadi)
    if (o.cape) {
      const sw = Math.sin(t * 4 + 1) * 3 + (pose === 'run' ? -7 : 0) + (o.capeBlow || 0), w2 = Math.sin(t * 5.3) * 1.5;
      ctx.fillStyle = col(o.cape);
      ctx.beginPath(); ctx.moveTo(-6.5, -47);
      ctx.bezierCurveTo(-12 + sw * 0.3, -34, -13 + sw * 0.6, -18, -17 + sw, -2 + kneel * -6);
      ctx.quadraticCurveTo(-13 + sw * 0.8, -4 + w2 + kneel * -6, -10 + sw * 0.6, -1 + kneel * -6);
      ctx.quadraticCurveTo(-6 + sw * 0.4, -3 - w2 + kneel * -6, -1, -5);
      ctx.quadraticCurveTo(1, -26, 4, -47); ctx.closePath(); ctx.fill();
      if (!fl) {
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.beginPath(); ctx.moveTo(-3, -44); ctx.quadraticCurveTo(-9 + sw * 0.4, -24, -11 + sw * 0.8, -3); ctx.lineTo(-7 + sw * 0.6, -2.5); ctx.quadraticCurveTo(-5, -24, -1, -44); ctx.fill();
        if (trim) { ctx.strokeStyle = trim; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-17 + sw, -2 + kneel * -6); ctx.quadraticCurveTo(-13 + sw * 0.8, -4 + w2 + kneel * -6, -10 + sw * 0.6, -1 + kneel * -6); ctx.stroke(); }
      }
    }

    // Oyoqlar: mushakli son, boldir va etik
    const legC = o.legs || '#2b2420', bootC = o.boots || '#17110e';
    const leg = (hx, kx, ky, fx, fy, far) => {
      const lc = col(far ? dk(legC, 0.32) : legC), bc = col(far ? dk(bootC, 0.25) : bootC);
      ctx.fillStyle = lc;
      limb(ctx, hx, -23, kx, ky, 7.4, 4.8, 0.05, 0.4); ctx.fill();          // son (old tomoni bo'rtgan)
      limb(ctx, kx, ky, fx, fy - 4, 4.9, 3.2, 0.45, 0); ctx.fill();          // boldir (orqa mushak)
      if (o.armor) { ctx.fillStyle = col(far ? dk(o.armor, 0.35) : dk(o.armor, 0.1)); ctx.beginPath(); ctx.ellipse(kx + 0.8, ky, 2.6, 2.1, 0, 0, TAU); ctx.fill(); } // tizza qalqoni
      // Etik: yumaloq tumshuq va poshna
      ctx.fillStyle = bc;
      ctx.beginPath(); ctx.moveTo(fx - 2.6, fy - 8); ctx.quadraticCurveTo(fx + 0.2, fy - 8.6, fx + 2.6, fy - 8);
      ctx.lineTo(fx + 2.8, fy - 3.6); ctx.bezierCurveTo(fx + 5.4, fy - 3.6, fx + 7, fy - 2, fx + 6.6, fy - 0.2);
      ctx.lineTo(fx - 2.6, fy); ctx.quadraticCurveTo(fx - 3.6, fy - 3, fx - 2.6, fy - 8); ctx.closePath(); ctx.fill();
      if (!fl) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.ellipse(fx + 2, fy - 0.4, 4.6, 0.7, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 0.6; line(fx - 1.6, fy - 7.4, fx - 1.6, fy - 2.4);
      }
    };
    if (kneel) { leg(-2, -9, -3, -15, -1, true); leg(2, 9, -12, 9, 0); }
    else if (pose === 'jump') { leg(-2, -1, -12, -6, -4, true); leg(2, 8, -15, 6, -7); }
    else { const a = run * 9; leg(-2, -1 - a * 0.5, -12, -2 - a, 0, true); leg(2, 2 + a * 0.5, -12, 2 + a, 0); }

    // Uzun to'n (sehrgarlar uchun) yoki kamzul etagi
    if (o.robe) {
      const sw = run * 2.5, kk = kneel * -5, fold = Math.sin(t * 3) * 0.8;
      ctx.fillStyle = col(o.robe);
      ctx.beginPath(); ctx.moveTo(-5.8, -28); ctx.bezierCurveTo(-8, -18, -9.5, -9, -10.5 + sw, -1.5 + kk);
      ctx.quadraticCurveTo(-6 + sw, 0.6 + fold + kk, -1 + sw, -1 + kk); ctx.quadraticCurveTo(4 + sw, 0.8 - fold + kk, 10.5 + sw, -1.5 + kk);
      ctx.bezierCurveTo(9.5, -9, 8, -18, 6, -28); ctx.closePath(); ctx.fill();
      shade(G.robe); outline(0.3);
      if (!fl) {
        ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(-3, -25); ctx.quadraticCurveTo(-5, -12, -5 + sw, -1 + kk); ctx.moveTo(4, -25); ctx.quadraticCurveTo(5.5, -12, 5 + sw, -1 + kk); ctx.stroke();
        if (o.trim) { ctx.strokeStyle = o.trim; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-10.2 + sw, -2.2 + kk); ctx.quadraticCurveTo(-1 + sw, -0.4 + kk, 10.2 + sw, -2.2 + kk); ctx.stroke(); line(1.5, -26, 1.5 + sw * 0.6, -1 + kk); }
      }
    } else {
      ctx.fillStyle = col(dk(o.skirt || o.body, 0.12));
      ctx.beginPath(); ctx.moveTo(-6.2, -26); ctx.quadraticCurveTo(-8, -20, -8.2, -14.6 - run * 1.2);
      ctx.quadraticCurveTo(0, -12.6, 8.4, -14.6 + run * 1.2); ctx.quadraticCurveTo(8, -20, 6.4, -26); ctx.closePath(); ctx.fill();
      shade(G.torso);
      if (!fl) { ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 0.6; line(-2.5, -24, -3.4, -13.8); line(2.6, -24, 3.2, -13.6); }
      if (o.armor) { // zirh tasmalari (yumaloq uchli)
        ctx.fillStyle = col(dk(o.armor, 0.12));
        for (let i = 0; i < 3; i++) {
          const x0 = -5.8 + i * 4.4;
          ctx.beginPath(); ctx.moveTo(x0, -25.5); ctx.lineTo(x0 - 0.4, -18.5); ctx.quadraticCurveTo(x0 + 1.5, -16.2, x0 + 3.4, -18.5); ctx.lineTo(x0 + 3.4, -25.5); ctx.fill();
        }
        if (!fl && trim) { ctx.strokeStyle = trim; ctx.lineWidth = 0.6; for (let i = 0; i < 3; i++) { const x0 = -5.8 + i * 4.4; ctx.beginPath(); ctx.moveTo(x0 - 0.4, -18.5); ctx.quadraticCurveTo(x0 + 1.5, -16.2, x0 + 3.4, -18.5); ctx.stroke(); } }
      }
    }

    // Orqa qo'l (yelka → tirsak → musht), mushakli
    const sleeve = o.sleeve || o.body;
    {
      const ex = -2.6 - run * 4.5, ey = -36.2, hx = ex + 1.2 - run * 3.5 + (o.backArmX || 0), hy2 = -29.4 + (o.backArmY || 0);
      ctx.fillStyle = col(dk(sleeve, 0.35));
      limb(ctx, -0.5, -44.5, ex, ey, 6, 4.4, 0.35, 0.15); ctx.fill();
      limb(ctx, ex, ey, hx, hy2, 4.5, 3.4, 0.3, 0); ctx.fill();
      ctx.fillStyle = col(dk(o.glove || skin, 0.3)); ctx.beginPath(); ctx.ellipse(hx, hy2 + 0.8, 2.3, 2.6, 0.3, 0, TAU); ctx.fill();
    }

    // Gavda: keng yelka, ko'krak, ingichka bel (V shakli)
    ctx.save(); ctx.translate(0, breathe);
    ctx.fillStyle = col(o.body);
    ctx.beginPath(); ctx.moveTo(-3, -49);
    ctx.bezierCurveTo(-7.6, -49, -9.2, -46.5, -8.6, -42.5); ctx.bezierCurveTo(-7.8, -36, -6, -31, -5.4, -27.2);
    ctx.quadraticCurveTo(-6.4, -24.5, -6.3, -22.4); ctx.quadraticCurveTo(0, -21.6, 6.7, -22.4); ctx.quadraticCurveTo(6.4, -24.6, 5.7, -27.2);
    ctx.bezierCurveTo(7.6, -31, 9.6, -36, 9.2, -41.5); ctx.bezierCurveTo(9, -46.5, 7.6, -49, 3.6, -49); ctx.closePath();
    ctx.fill(); shade(G.torso); outline();
    if (o.armor) {
      // Naqshli ko'krak zirhi
      ctx.fillStyle = col(o.armor);
      ctx.beginPath(); ctx.moveTo(-7.2, -46.5); ctx.bezierCurveTo(-7, -39, -6, -33, -5, -29.4);
      ctx.quadraticCurveTo(1, -27.2, 6.2, -29.4); ctx.bezierCurveTo(8.4, -33, 9.6, -39, 8.6, -45.6); ctx.quadraticCurveTo(1, -49.2, -7.2, -46.5); ctx.closePath();
      ctx.fill(); shade(G.metal); shade(G.torso); outline(0.45);
      if (!fl) {
        ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(1, -47.6); ctx.quadraticCurveTo(2.2, -38, 1, -28.4); ctx.stroke();                 // markaziy qirra
        ctx.beginPath(); ctx.moveTo(-5.6, -38); ctx.quadraticCurveTo(-1, -35.4, 1.6, -38.6); ctx.quadraticCurveTo(4.6, -35.4, 8.2, -38.4); ctx.stroke(); // ko'krak chizig'i
        ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(5, -45); ctx.quadraticCurveTo(7.6, -39, 5.6, -31.5); ctx.stroke();
        if (trim) { ctx.strokeStyle = trim; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-7.2, -46.5); ctx.quadraticCurveTo(1, -49.2, 8.6, -45.6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-5, -29.4); ctx.quadraticCurveTo(1, -27.2, 6.2, -29.4); ctx.stroke(); }
      }
    } else if (!fl) {
      // Kiyim burmalari va ko'krak shakli
      ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(-2, -45); ctx.quadraticCurveTo(-0.6, -37, -1.2, -28.5); ctx.moveTo(3, -46); ctx.quadraticCurveTo(4.6, -38, 4, -29); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -40.5); ctx.quadraticCurveTo(4, -38.6, 8.4, -40.4); ctx.stroke();
    }
    // Kamar (egilgan tasma) va to'qa
    ctx.fillStyle = col(o.belt || '#2a1a10');
    ctx.beginPath(); ctx.moveTo(-5.9, -27.8); ctx.quadraticCurveTo(0.3, -26.4, 6.2, -28); ctx.lineTo(6.4, -25.2); ctx.quadraticCurveTo(0.3, -23.8, -6.1, -25.1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col(o.guard || '#c9a23a'); QM.rr(ctx, 2.6, -27.8, 3, 3.2, 0.9); ctx.fill();
    if (o.emblem) {
      ctx.fillStyle = col(o.emblem);
      ctx.beginPath(); for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4, r = i % 2 ? 1.2 : 2.8; ctx.lineTo(1.5 + Math.cos(an) * r, -38 + Math.sin(an) * r); } ctx.closePath(); ctx.fill();
      if (!fl) QM.glow(ctx, 1.5, -38, 7, o.emblem, 0.6);
    }
    // Bo'yin (silliq, trapetsiya emas)
    ctx.fillStyle = col(dk(skin, 0.15));
    ctx.beginPath(); ctx.moveTo(-1, -52); ctx.quadraticCurveTo(-1.4, -49.5, -2.6, -48.4); ctx.lineTo(4.6, -48.4); ctx.quadraticCurveTo(3.4, -49.5, 3.4, -52); ctx.closePath(); ctx.fill();
    ctx.restore();

    // ---------- Bosh ----------
    const hy = -54.6;
    ctx.save(); ctx.translate(1, hy); ctx.scale(0.8, 0.8); ctx.translate(-1, -hy);
    const hair = col(o.hair || '#2a1a10');
    if ((o.helm === 'hair' || o.helm === 'crown') && !fl) { // orqadagi sochlar (to'lqinli)
      ctx.fillStyle = hair;
      ctx.beginPath(); ctx.moveTo(-1, hy - 6); ctx.bezierCurveTo(-8, hy - 5, -8.6, hy + 3, -6.4, hy + 8.2 + Math.sin(t * 3) * 0.5);
      ctx.quadraticCurveTo(-3.6, hy + 6, -1.6, hy + 7.4); ctx.quadraticCurveTo(-1, hy + 2, 1, hy - 2); ctx.closePath(); ctx.fill();
    }
    // Yuz: kalla, jag', burun
    ctx.fillStyle = col(skin);
    ctx.beginPath(); ctx.ellipse(0.6, hy, 6.4, 7.2, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0.5, hy + 6.8); ctx.quadraticCurveTo(6.2, hy + 7.8, 6.9, hy + 3.4);
    ctx.lineTo(6.6, hy - 2.4); ctx.lineTo(2, hy); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6.5, hy - 2.8); ctx.quadraticCurveTo(8.2, hy - 0.4, 9, hy + 1.6); ctx.quadraticCurveTo(7.8, hy + 2.6, 6.6, hy + 2.3); ctx.closePath(); ctx.fill();
    if (!fl) {
      ctx.beginPath(); ctx.ellipse(0.6, hy, 6.4, 7.2, 0, 0, TAU); ctx.fillStyle = G.head; ctx.fill();
      ctx.fillStyle = 'rgba(70,25,10,0.25)'; ctx.beginPath(); ctx.ellipse(3.5, hy + 3.2, 3.2, 1.6, 0.3, 0, TAU); ctx.fill(); // yonoq soyasi
    }
    ctx.fillStyle = col(dk(skin, 0.2)); ctx.beginPath(); ctx.ellipse(-0.6, hy + 0.6, 1.5, 2.3, 0, 0, TAU); ctx.fill(); // quloq
    if (o.helm === 'hood' && !fl) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.ellipse(0.6, hy, 6.6, 7.4, 0, 0, TAU); ctx.fill(); }

    // Ko'z, qosh, og'iz
    const eyeC = o.eyes === undefined ? '#24160e' : o.eyes;
    if (eyeC && !fl) {
      if (o.eyeGlow) {
        ctx.fillStyle = eyeC;
        ctx.beginPath(); ctx.moveTo(3.8, hy - 1.2); ctx.quadraticCurveTo(5.4, hy - 2.6, 7.2, hy - 1.6); ctx.quadraticCurveTo(5.4, hy - 0.4, 3.8, hy - 1.2); ctx.fill();
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(5.5, hy - 1, 0, 5.5, hy - 1, 8 * o.eyeGlow);
        g.addColorStop(0, eyeC); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(-5, hy - 11, 20, 20); ctx.restore();
      } else {
        ctx.fillStyle = '#f1ebe2'; ctx.beginPath(); ctx.ellipse(5.3, hy - 1, 1.55, 1.05, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = eyeC; ctx.beginPath(); ctx.arc(5.9, hy - 1, 0.85, 0, TAU); ctx.fill();
      }
      if (o.helm !== 'hood') {
        ctx.strokeStyle = o.eyeGlow ? 'rgba(0,0,0,0.7)' : dk(o.hair || '#2a1a10', 0.1); ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(3.5, hy - 2.8); ctx.quadraticCurveTo(5.4, hy - 3.9, 7.2, hy - 3.3); ctx.stroke(); // qosh
        ctx.strokeStyle = 'rgba(100,35,25,0.65)'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(5, hy + 3.9); ctx.quadraticCurveTo(6, hy + 4.2, 7, hy + 3.7); ctx.stroke(); // og'iz
      }
    }

    // Soch / dubulg'a / toj / qalpoq
    switch (o.helm) {
      case 'hair': case 'crown':
        ctx.fillStyle = hair;
        ctx.beginPath(); ctx.moveTo(-6.6, hy + 3.4); ctx.bezierCurveTo(-9, hy - 4, -6, hy - 9.6, 1, hy - 8.6);
        ctx.bezierCurveTo(5.6, hy - 9, 8.6, hy - 6, 7.6, hy - 3);
        ctx.quadraticCurveTo(6.4, hy - 4.2, 5.2, hy - 3.6); ctx.quadraticCurveTo(4.6, hy - 5.6, 2.4, hy - 4.6);
        ctx.quadraticCurveTo(1, hy - 2.2, -1.2, hy - 2); ctx.quadraticCurveTo(-2.6, hy + 1, -4, hy + 4.6); ctx.closePath(); ctx.fill();
        if (!fl) {
          ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(-4, hy - 5); ctx.quadraticCurveTo(0, hy - 8.4, 5, hy - 6.4); ctx.moveTo(-5.4, hy - 1); ctx.quadraticCurveTo(-4.6, hy - 5.6, -0.6, hy - 6.6); ctx.stroke();
        }
        if (o.helm === 'crown') {
          // Soqol va mo'ylov
          ctx.fillStyle = hair;
          ctx.beginPath(); ctx.moveTo(0.4, hy + 1.6); ctx.bezierCurveTo(0.2, hy + 7, 2.4, hy + 10.4, 4.8, hy + 9.6);
          ctx.bezierCurveTo(7.6, hy + 9, 8.4, hy + 6, 7.4, hy + 3.4); ctx.lineTo(6.4, hy + 4.6);
          ctx.quadraticCurveTo(5, hy + 5.4, 3.4, hy + 4.4); ctx.lineTo(2.2, hy + 1.2); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(4, hy + 3); ctx.quadraticCurveTo(6.4, hy + 2.2, 8.2, hy + 3.6); ctx.quadraticCurveTo(6.4, hy + 3.6, 4, hy + 3.9); ctx.fill();
          // Oltin toj (uchli, qimmatbaho toshli)
          ctx.fillStyle = col('#ffd35a');
          ctx.beginPath(); ctx.moveTo(-6, hy - 5); ctx.lineTo(-6.4, hy - 12); ctx.quadraticCurveTo(-4.6, hy - 9.6, -3, hy - 9); ctx.lineTo(0.5, hy - 14.6);
          ctx.lineTo(4, hy - 9); ctx.quadraticCurveTo(5.6, hy - 9.6, 7.4, hy - 12); ctx.lineTo(7, hy - 5); ctx.quadraticCurveTo(0.5, hy - 6.4, -6, hy - 5); ctx.closePath(); ctx.fill();
          if (!fl) {
            ctx.fillStyle = 'rgba(120,70,0,0.4)'; ctx.beginPath(); ctx.moveTo(-6, hy - 5); ctx.quadraticCurveTo(0.5, hy - 6.4, 7, hy - 5); ctx.lineTo(7, hy - 6.4); ctx.quadraticCurveTo(0.5, hy - 7.8, -6, hy - 6.4); ctx.fill();
            ctx.fillStyle = '#e8364a'; ctx.beginPath(); ctx.arc(0.5, hy - 8, 1.2, 0, TAU); ctx.fill();
            ctx.fillStyle = '#7fd8ff'; ctx.beginPath(); ctx.arc(-3.6, hy - 7.4, 0.8, 0, TAU); ctx.arc(4.6, hy - 7.4, 0.8, 0, TAU); ctx.fill();
            QM.glow(ctx, 0.5, hy - 9, 10, 'rgba(255,220,120,0.7)');
          }
        }
        break;
      case 'horns':
        ctx.fillStyle = col(o.helmC || '#1b1622');
        ctx.beginPath(); ctx.moveTo(-7.4, hy + 6); ctx.bezierCurveTo(-9.4, hy - 4, -5, hy - 9.6, 1, hy - 9.2);
        ctx.bezierCurveTo(7, hy - 9.2, 10, hy - 4, 9.2, hy + 5); ctx.lineTo(4.6, hy + 3); ctx.lineTo(4.6, hy - 1);
        ctx.quadraticCurveTo(-1, hy - 1.6, -3, hy + 6); ctx.closePath(); ctx.fill();
        if (!fl) {
          ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(1, hy - 1, 6.6, Math.PI * 1.15, Math.PI * 1.6); ctx.stroke();
          ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(1, hy - 9); ctx.lineTo(1.6, hy - 1.2); ctx.stroke();
        }
        // Burama shoxlar (asosi yo'g'on, uchi o'tkir)
        ctx.fillStyle = col(o.hornC || '#d8cfc0');
        ctx.beginPath(); ctx.moveTo(-5.6, hy - 5); ctx.bezierCurveTo(-13, hy - 7, -14, hy - 14, -10.5, hy - 22.5);
        ctx.bezierCurveTo(-11, hy - 15, -8.6, hy - 9.6, -2.4, hy - 7.4); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(3.4, hy - 7.4); ctx.bezierCurveTo(11, hy - 9, 13, hy - 15, 9.4, hy - 23.5);
        ctx.bezierCurveTo(10.6, hy - 15, 8.6, hy - 9.6, 6.6, hy - 4.4); ctx.closePath(); ctx.fill();
        if (!fl) {
          ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 0.6;
          for (let i = 1; i < 4; i++) { line(-5 - i * 2, hy - 6 - i * 1.6, -3.6 - i * 2.2, hy - 8 - i * 1.6); line(4.6 + i * 1.8, hy - 7.6 - i * 2, 6.6 + i * 1.6, hy - 6.6 - i * 2.2); }
        }
        break;
      case 'helm':
        ctx.fillStyle = col(o.helmC || '#9aa3ad');
        ctx.beginPath(); ctx.moveTo(-7.8, hy + 6.4); ctx.bezierCurveTo(-9.4, hy - 4, -5, hy - 9.4, 1, hy - 9.2);
        ctx.bezierCurveTo(7, hy - 9, 9.4, hy - 4.4, 8.8, hy + 0.6); ctx.lineTo(7.9, hy + 0.6); ctx.lineTo(7.9, hy + 3.8);
        ctx.quadraticCurveTo(7, hy + 4.4, 6.3, hy + 3.8); ctx.lineTo(6.3, hy + 0.6); ctx.lineTo(-2.6, hy + 0.6);
        ctx.quadraticCurveTo(-3.2, hy + 4, -3.4, hy + 6.4); ctx.closePath(); ctx.fill();
        if (!fl) {
          ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.moveTo(-7.4, hy + 0.2); ctx.quadraticCurveTo(1, hy - 1, 8.8, hy + 0.2); ctx.lineTo(8.8, hy + 1); ctx.quadraticCurveTo(1, hy - 0.2, -7.4, hy + 1); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(1, hy - 1, 6.2, Math.PI * 1.2, Math.PI * 1.65); ctx.stroke();
          ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(1, hy - 9.2); ctx.quadraticCurveTo(2, hy - 5, 1.4, hy - 0.6); ctx.stroke();
        }
        if (o.plume) {
          const wv = Math.sin(t * 6) * 1.2;
          ctx.fillStyle = col(o.plume); ctx.beginPath(); ctx.moveTo(1, hy - 8.8);
          ctx.bezierCurveTo(-2, hy - 16, -8, hy - 14 + wv, -12, hy - 7 + wv); ctx.quadraticCurveTo(-6, hy - 10, 1, hy - 7); ctx.fill();
        }
        break;
      case 'hood':
        ctx.fillStyle = col(o.hoodC || o.cape || '#333');
        ctx.beginPath(); ctx.moveTo(-8.4, hy + 8); ctx.bezierCurveTo(-12, hy - 4, -8, hy - 12.6, 2, hy - 12.4);
        ctx.bezierCurveTo(8.6, hy - 12, 11.6, hy - 6, 9.8, hy + 1.4); ctx.lineTo(7.4, hy + 0.6); ctx.quadraticCurveTo(6, hy - 6.6, -0.6, hy - 5.6);
        ctx.quadraticCurveTo(-2.4, hy + 1, -2, hy + 8); ctx.closePath(); ctx.fill();
        if (!fl) { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.moveTo(-8.4, hy + 8); ctx.quadraticCurveTo(-11, hy - 8, -2, hy - 11); ctx.quadraticCurveTo(-6, hy - 4, -4, hy + 8); ctx.fill(); }
        break;
    }
    ctx.restore();

    // ---------- Oldingi qo'l va qurol ----------
    let ang = o.armAng != null ? o.armAng : (pose === 'run' ? -0.45 + run * 0.5 : -0.75);
    if (o.attack > 0) ang = -3.3 + QM.easeOut(Math.min(1, o.attack)) * 2.9;
    const thrust = o.thrust || 0;
    if (thrust) ang = -Math.PI / 2 + 0.06;
    ctx.save(); ctx.translate(2 + thrust * 8, -43.5 + breathe);
    // Qilich izi (trail)
    if (o.attack > 0.12 && o.attack < 0.9 && o.trail) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.55 * (1 - o.attack);
      ctx.strokeStyle = o.trail; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(0, 0, 38, -3.3 + Math.PI / 2, ang + Math.PI / 2); ctx.stroke();
      ctx.lineWidth = 3; ctx.globalAlpha = Math.min(1, ctx.globalAlpha * 1.8); ctx.strokeStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, 0, 40, Math.max(-3.3, ang - 1) + Math.PI / 2, ang + Math.PI / 2); ctx.stroke();
      ctx.restore();
    }
    if (thrust > 0.3 && o.trail) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.5 * thrust;
      ctx.strokeStyle = o.trail; ctx.lineWidth = 4; line(10, 0, 62, 0); ctx.restore();
    }
    ctx.rotate(ang);
    // Mushakli qo'l: yelka → tirsak → bilak
    ctx.fillStyle = col(sleeve);
    limb(ctx, 0, 0, 0.9, 7, 6.2, 4.6, 0.4, 0.2); ctx.fill();
    limb(ctx, 0.9, 7, 0, 12.4, 4.7, 3.6, 0.35, 0); ctx.fill();
    if (!fl) { ctx.fillStyle = 'rgba(255,255,255,0.1)'; limb(ctx, 1.2, 0.6, 1.6, 6.4, 2, 1.4, 0, 0); ctx.fill(); }
    if (o.armor) {
      ctx.fillStyle = col(dk(o.armor, 0.08)); limb(ctx, 0.75, 8.2, 0.2, 12, 5, 4.2, 0.1, 0.1); ctx.fill(); // bilakuzuk
      // Qatlamli yelka zirhi
      ctx.fillStyle = col(dk(o.armor, 0.15));
      ctx.beginPath(); ctx.moveTo(-5, 1.2); ctx.quadraticCurveTo(0, 8.6, 5.2, 1.6); ctx.quadraticCurveTo(0.2, 4.4, -5, 1.2); ctx.fill();
      ctx.fillStyle = col(o.armor);
      ctx.beginPath(); ctx.moveTo(-5.2, 0.6); ctx.bezierCurveTo(-5.4, -4.6, 5.6, -4.8, 5.4, 1); ctx.quadraticCurveTo(0, 5.6, -5.2, 0.6); ctx.fill();
      if (!fl) {
        ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(0.1, 0.6, 3.4, Math.PI * 1.1, Math.PI * 1.8); ctx.stroke();
        if (trim) { ctx.strokeStyle = trim; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-5.2, 0.6); ctx.quadraticCurveTo(0, 5.6, 5.4, 1); ctx.stroke(); }
      }
    }
    ctx.translate(0, 14);
    switch (o.weapon) {
      case 'sword':
        ctx.fillStyle = col(o.blade || '#dfe6ee');
        ctx.beginPath(); ctx.moveTo(-1.9, 2.6); ctx.quadraticCurveTo(-1.9, 20, -1.4, 31); ctx.quadraticCurveTo(-0.6, 34.6, 0, 36.8);
        ctx.quadraticCurveTo(0.6, 34.6, 1.4, 31); ctx.quadraticCurveTo(1.9, 20, 1.9, 2.6); ctx.closePath(); ctx.fill();
        if (!fl) {
          ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 0.6; line(0, 4, 0, 29);           // qilich ariqchasi
          ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.5; line(1.3, 3, 1.05, 30.5); // o'tkir tig'
        }
        ctx.strokeStyle = col('#3a2416'); ctx.lineWidth = 2.2; line(0, -3, 0, 1);                 // dasta
        ctx.fillStyle = col(o.guard || '#c9a23a');
        ctx.beginPath(); ctx.moveTo(-6, 0.2); ctx.quadraticCurveTo(-3, 1.6, 0, 1); ctx.quadraticCurveTo(3, 1.6, 6, 0.2); ctx.quadraticCurveTo(3.4, 3.6, 0, 3.1); ctx.quadraticCurveTo(-3.4, 3.6, -6, 0.2); ctx.fill(); // egilgan himoya
        ctx.beginPath(); ctx.arc(0, -3.6, 1.7, 0, TAU); ctx.fill();                             // dastak boshi
        if (o.bladeGlow) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = o.bladeGlow; ctx.globalAlpha *= 0.6; ctx.lineWidth = 5;
          line(0, 3, 0, 35);
          if (!fl && Math.random() < 0.5) { ctx.globalAlpha = 1; ctx.lineWidth = 1; ctx.strokeStyle = '#ffffff'; const y0 = QM.rand(6, 32); line(0, y0, QM.rand(-6, 6), y0 + QM.rand(-5, 5)); } // tig'dagi uchqun
          ctx.restore();
        }
        break;
      case 'dagger':
        ctx.fillStyle = col(o.blade || '#a080c0');
        ctx.beginPath(); ctx.moveTo(-1.4, 2); ctx.quadraticCurveTo(-1.2, 12, 0, 17); ctx.quadraticCurveTo(1.2, 12, 1.4, 2); ctx.closePath(); ctx.fill();
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#c45cff'; ctx.lineWidth = 4; ctx.globalAlpha *= 0.6;
        line(0, 2, 0, 17); ctx.restore(); break;
      case 'spear':
        ctx.strokeStyle = col('#6a4a2a'); ctx.lineWidth = 2.5; line(0, -24, 0, 38);
        if (!fl) { ctx.strokeStyle = 'rgba(255,230,190,0.25)'; ctx.lineWidth = 0.7; line(0.6, -22, 0.6, 36); }
        ctx.fillStyle = col('#3a3a40'); QM.rr(ctx, -1.8, 35.6, 3.6, 3, 1); ctx.fill(); QM.rr(ctx, -1.6, -26, 3.2, 2.4, 1); ctx.fill();
        ctx.fillStyle = col(o.blade || '#cfd6de');
        ctx.beginPath(); ctx.moveTo(0, 38.4); ctx.bezierCurveTo(4.6, 41.5, 3, 48, 0, 54); ctx.bezierCurveTo(-3, 48, -4.6, 41.5, 0, 38.4); ctx.fill();
        if (!fl) { ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 0.5; line(0, 39.5, 0, 52); }
        break;
      case 'bow':
        ctx.strokeStyle = col(o.bowC || '#6a4422'); ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(-18, -4); ctx.quadraticCurveTo(-16, 0.5, -10, 2); ctx.quadraticCurveTo(0, 5.5, 10, 2); ctx.quadraticCurveTo(16, 0.5, 18, -4); ctx.stroke();
        ctx.fillStyle = col('#2a1a10'); QM.rr(ctx, -1.8, 1.4, 3.6, 4, 1.2); ctx.fill(); // dasta o'rami
        ctx.strokeStyle = col('#ddd'); ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(-18, -4); ctx.lineTo(0, o.draw ? -9 : -2.5); ctx.lineTo(18, -4); ctx.stroke();
        if (o.draw) { // tortilgan o'q
          ctx.strokeStyle = col('#c8b48a'); ctx.lineWidth = 1; line(0, -9, 0, 14);
          ctx.fillStyle = col('#c0c8d0'); ctx.beginPath(); ctx.moveTo(-1.6, 13); ctx.lineTo(0, 17); ctx.lineTo(1.6, 13); ctx.fill();
          ctx.fillStyle = col('#a03030'); ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(-1.8, -9.6); ctx.lineTo(1.8, -9.6); ctx.fill();
        }
        break;
      case 'staff':
        ctx.strokeStyle = col('#4a2e18'); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, -22); ctx.quadraticCurveTo(1.4, 2, -0.4, 24); ctx.stroke();
        ctx.lineWidth = 1.4; ctx.beginPath();
        ctx.moveTo(-0.4, 24); ctx.quadraticCurveTo(-5, 27, -2.6, 33); ctx.moveTo(-0.4, 24); ctx.quadraticCurveTo(5, 27, 2.6, 33); ctx.stroke();
        ctx.fillStyle = col(o.orb || '#7fd8ff'); ctx.beginPath(); ctx.arc(0, 29, 3.5, 0, TAU); ctx.fill();
        if (!fl) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createRadialGradient(0, 29, 0, 0, 29, 14 * (o.orbPow || 1)); g.addColorStop(0, o.orb || '#7fd8ff'); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.fillRect(-16, 13, 32, 32); ctx.restore();
        }
        break;
    }
    // Musht (qurol dastasini ushlab turadi): kaft va bosh barmoq
    ctx.fillStyle = col(o.glove || skin); ctx.beginPath(); ctx.ellipse(0, 0, 2.7, 2.4, 0, 0, TAU); ctx.fill();
    if (!fl) {
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 0.5; line(-1.8, 0.4, 1.8, 0.4); line(-1.6, 1.4, 1.6, 1.4);
      ctx.fillStyle = col(dk(o.glove || skin, 0.12)); ctx.beginPath(); ctx.ellipse(1.6, -1.2, 1.2, 0.9, 0.6, 0, TAU); ctx.fill();
    }
    ctx.restore();
    if (pw && !o.lie) powerFront(ctx, pw, t);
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
