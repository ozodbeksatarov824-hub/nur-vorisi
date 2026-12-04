'use strict';
/* =========================================================
   Nur vorisi — Syujet sahnalari (kanvasda): fon, qahramonlar,
   matn qutisi (yozuv mashinkasi effekti), bosib davom ettirish.
   ========================================================= */
(function (QM) {
  const W = 960, H = 540, TAU = Math.PI * 2;

  /* ---------- Qahramonlar ---------- */
  const HERO = { body: '#2d4f8e', armor: '#e4c46c', cape: '#e8b54a', legs: '#22283a', skin: '#e8bf98', hair: '#3a2414', helm: 'hair', weapon: 'sword', blade: '#eef4ff', bladeGlow: '#ffd36b', emblem: '#fff3c0', trimC: '#fff3c0', eyes: '#ffe08a', eyeGlow: 0.5, power: { color: '#ffd36b', level: 0.6 } };
  const FATHER = { body: '#efe4c8', armor: '#e4c46c', cape: '#d8a03a', legs: '#5a4a3a', skin: '#e0b48a', hair: '#6a5a4a', helm: 'crown', weapon: 'sword', blade: '#fff6d0', bladeGlow: '#ffd36b', emblem: '#fff3c0', trimC: '#fff3c0', power: { color: '#ffd36b', level: 0.9 } };
  const CHARS = {
    hero: { name: 'Nur vorisi', color: '#ffd36b', look: HERO },
    father: { name: 'Qudrat sohibi', color: '#ffe9a0', look: FATHER },
    fatherChained: { name: 'Qudrat sohibi', color: '#ffe9a0', look: Object.assign({}, FATHER, { power: null, kneel: true, weapon: null, armAng: 0.4 }), chains: true },
    sorc: { name: 'Zulmat sehrgari', color: '#7aff5a', look: Object.assign({}, QM.SORC_LOOK, { power: { color: '#7aff5a', level: 0.8 } }) },
    lord: { name: 'Zulmat lordi', color: '#c25cff', look: Object.assign({}, QM.BOSS_LIST[39].look, { power: { color: '#7aff5a', level: 0.6 } }) },
    lordFree: { name: 'Zulmat lordi', color: '#d8c8f0', look: Object.assign({}, QM.BOSS_LIST[39].look, { eyes: undefined, eyeGlow: 0, bladeGlow: null, kneel: true }) },
    sage: { name: 'Keksa donishmand', color: '#ffe6b0', look: { body: '#5a4030', robe: '#4a3428', trim: '#e8c88a', legs: '#3a2a1e', skin: '#d8b090', hair: '#e8e8e8', helm: 'crown', weapon: 'staff', orb: '#ffe9a0', cape: '#3a2a1e' } },
    prisoner: { name: 'Zindon asiri', color: '#e0d0b8', look: { body: '#5a5048', legs: '#3a3028', skin: '#c8a080', hair: '#2a2a2a', helm: 'hair', weapon: null, kneel: true, armAng: 0.3 }, chains: true },
    minion: { name: 'Sehrgar xizmatkori', color: '#c77dff', look: Object.assign({}, QM.ZLOOK.zsehr, { eyeGlow: 0.6 }) },
  };
  QM.CHARS = CHARS;

  /* ---------- Sahnalar ---------- */
  const S = {
    prolog: [
      { bg: { img: 'years', tint: 'rgba(0,0,0,0.45)' }, left: 'hero', lines: [
        [null, 'Portal bolani begona dunyoga — qorong‘i o‘rmon chetiga tashladi. Yillar o‘tdi. Bola ulg‘aydi.'],
        ['hero', 'Otam... Qudrat sohibi. Uning so‘nggi so‘zlari hamon qulog‘imda: «Yasha. Kuchli bo‘l!»'],
        ['hero', 'Men qaytaman. Otamning qasosini olaman!'],
      ] },
      { bg: { theme: 'void' }, right: 'sorc', left: 'minion', lines: [
        ['sorc', 'Portal yopildi... ammo men bolaning izini sezyapman. Qudrat sohibining qoni hali tirik.'],
        ['minion', 'Hukmdorim, u hali yosh. Uning kuchi juda kichik — atigi 10.'],
        ['sorc', 'Kichik uchqundan ulkan olov yonadi. Ovchilarimni yuboring! U kuchga to‘lmasidan oldin topinglar!'],
        [null, 'Shunday qilib, Zulmat sehrgari Nur vorisini qidira boshladi...'],
      ] },
    ],
    w2: [
      { bg: { theme: 'void' }, right: 'sorc', left: 'minion', lines: [
        ['minion', 'Hukmdorim... bola o‘rmon qo‘riqchisini yengdi. Uning qilichi oltin nur sochadi.'],
        ['sorc', 'Demak otasining qudrati uyg‘onmoqda. Ko‘zlarimni har bir zonaga yuboraman. U qayerga bormasin, men ko‘raman.'],
      ] },
      { bg: { theme: 'ice' }, left: 'hero', lines: [
        ['hero', 'Osmonda allaqanday ko‘z... Kimdir meni kuzatyapti.'],
        [null, 'Maslahat: Sehrgar ko‘zining yashil nuriga tushma — tushsang, ovchilar keladi!'],
      ] },
    ],
    w3: [
      { bg: { theme: 'desert' }, left: 'hero', right: 'sage', lines: [
        ['sage', 'To‘xta, yigit. Sening ko‘zlaringda Qudrat sohibining nuri bor.'],
        ['hero', 'Otamni tanirmidingiz?!'],
        ['sage', 'Men uning donishmandi edim. Bil: Zulmat sehrgari sening ortingdan. U doim lordning soyasida turadi...'],
        ['sage', 'Kuchingni oshir. Sahroning ortida seni og‘ir sinovlar kutmoqda.'],
      ] },
    ],
    z100: [
      { bg: { theme: 'desert' }, left: 'hero', right: 'sorc', lines: [
        ['sorc', 'Qiziq... Sen otangdan ham kuchliroq bo‘lishing mumkin. Seni hozir o‘ldirishim kerak edi.'],
        ['hero', 'Kimsan o‘zing?!'],
        ['sorc', 'Men — Zulmat sehrgari. Bu faqat mening soyam edi. Hali ko‘p uchrashamiz, vorisi.'],
      ] },
    ],
    w4: [
      { bg: { theme: 'fire' }, left: 'hero', right: 'sage', lines: [
        ['sage', 'Olovli qoyalar ortida Zulmat lordining qo‘shini turadi. Sehrgarning ovchilari ham shu yerda.'],
        ['hero', 'Qancha ko‘p bo‘lsa ham — o‘taman.'],
      ] },
    ],
    w5: [
      { bg: { theme: 'swamp' }, left: 'hero', right: 'sage', lines: [
        ['sage', 'Mish-mishlar bor... Abadiy zindonda Nur dunyosining asirlari saqlanadi.'],
        ['hero', 'Asirlar? Balki ular otam haqida biror narsa bilar.'],
      ] },
    ],
    z200: [
      { bg: { theme: 'prison' }, left: 'hero', right: 'prisoner', lines: [
        ['prisoner', 'Sen... Qudrat sohibining o‘g‘limisan? Yuzing xuddi unikidek!'],
        ['hero', 'Otamni bilasanmi?!'],
        ['prisoner', 'U TIRIK! Portalni yopgandan keyin Zulmat sehrgari uni asir oldi.'],
        ['prisoner', 'Uni Abadiy zindonning eng tubida zanjirband qilib saqlashadi!'],
        ['hero', 'Otam... tirik?!'],
        [null, 'Vorisining yuragida nimadir uyg‘ondi. Ulkan, tushunib bo‘lmas bir kuch...'],
      ] },
    ],
    z210pre: [
      { bg: { theme: 'prison' }, left: 'hero', lines: [
        ['hero', 'Abadiy zindon... Ota, kutib tur. Men keldim!'],
      ] },
    ],
    z210post: [
      { bg: { theme: 'prison', ruin: true }, left: 'hero', lines: [
        [null, 'Abadiy zindon yer bilan yakson bo‘ldi. Bir lahzaga vorisining qudrati 10 000 000 ga yetdi.'],
        ['hero', 'Otam... bu yerda yo‘q edi.'],
      ] },
      { bg: { theme: 'void' }, left: 'hero', right: 'sorc', lines: [
        ['sorc', 'Ha-ha-ha! Ko‘rdingmi kuchingni? Aynan shu kuch menga kerak.'],
        ['sorc', 'Otang mening minoramda. Kel, olib ket — agar qila olsang!'],
      ] },
      { bg: { theme: 'sky' }, left: 'hero', right: 'sage', lines: [
        ['sage', 'Bu kuch hali seniki emas, o‘g‘lim. U g‘azabdan tug‘ildi va yana uxladi.'],
        ['hero', 'Unda men yana kuchayaman. Har bir jangda. Toki otamni qutqarmagunimcha.'],
      ] },
    ],
    w7: [
      { bg: { theme: 'void' }, left: 'minion', right: 'sorc', lines: [
        ['minion', 'Bola kristall vodiyga yetdi, hukmdorim!'],
        ['sorc', 'Oynalarimni qo‘ying. U o‘z aksi bilan jang qilsin.'],
      ] },
    ],
    w8: [
      { bg: { theme: 'ruins' }, left: 'hero', right: 'sage', lines: [
        ['sage', 'Bu shahar bir paytlar Nur poytaxti edi. Urushda vayron bo‘ldi...'],
        ['hero', 'Zulmat lordi... Uni topib, hammasiga javob berdiraman.'],
        ['sage', 'Lekin yodingda tut: ba’zan haqiqiy dushman ko‘rinmay turadi.'],
      ] },
    ],
    w9: [
      { bg: { theme: 'dark' }, left: 'hero', lines: [
        ['hero', 'Zulmat qal’asi. Mana u — lordning uyi.'],
      ] },
    ],
    w10: [
      { bg: { theme: 'dark' }, left: 'hero', lines: [
        ['hero', 'Zulmat taxti... Lord shu yerda. Uning ortida — Sehrgarning minorasi.'],
      ] },
    ],
    z400: [
      { bg: { theme: 'dark' }, left: 'hero', right: 'lordFree', lines: [
        [null, 'Lord yiqildi. Uning ko‘zlaridagi yashil olov so‘ndi.'],
        ['lordFree', 'Men... qayerdaman? Ko‘zlarimdan parda ko‘tarilgandek...'],
        ['hero', 'Sen otamga xiyonat qilding!'],
        ['lordFree', 'Yo‘q... u men emasdim. Yillar davomida Zulmat sehrgari ongimni boshqarib keldi.'],
        ['lordFree', 'O‘sha kuni sulh tuzganimizda qilichimni uning sehri harakatga keltirdi. Qudrat sohibi mening do‘stim edi!'],
      ] },
      { bg: { img: 'betray', tint: 'rgba(40,120,40,0.35)' }, lines: [
        [null, 'Xiyonat kuni... Lordning ortida, soyada, Zulmat sehrgari turgan edi. Hamma ipni u tortgan.'],
      ] },
      { bg: { theme: 'void' }, left: 'lordFree', right: 'sorc', lines: [
        ['sorc', 'Ajoyib! Rahmat, bola — lordni zaiflashtirib, menga xizmat qilding.'],
        [null, 'Sehrgar lordning zulmat qudratini so‘rib oldi...'],
      ] },
      { bg: { theme: 'void' }, left: 'hero', right: 'fatherChained', lines: [
        [null, '...so‘ng minorasida zanjirband qilingan Qudrat sohibining nurini ham.'],
        ['fatherChained', 'O‘g‘lim... sen... ulg‘ayibsan...'],
        ['hero', 'OTA!!!'],
        ['sorc', 'Endi menda uch qudrat bor! Minoram cho‘qqisida kutaman, vorisi.'],
        ['lordFree', 'Bor... Uni to‘xtat. Men qilolmadim.'],
      ] },
    ],
    z420pre: [
      { bg: { theme: 'void' }, left: 'hero', right: 'sorc', lines: [
        ['sorc', 'Otangning nuri, lordning zulmati, mening sehrim. Sen yolg‘izsan, bola.'],
        ['hero', 'Yolg‘iz emasman. Otamning nuri — mening qalbimda. Uni sen o‘g‘irlay olmaysan!'],
      ] },
    ],
    ending: [
      { bg: { theme: 'void' }, left: 'hero', right: 'sorc', lines: [
        ['sorc', 'Yo‘q... bu mumkin emas... Uch qudrat... qanday qilib?!'],
        ['hero', 'Qudrat o‘g‘irlanmaydi. U meros bo‘lib o‘tadi.'],
        [null, 'Sehrgarning tanasi nurga aylanib, sochilib ketdi. O‘g‘irlangan qudratlar o‘z egalariga qaytdi.'],
      ] },
      { bg: { img: 'handshake', tint: 'rgba(255,200,120,0.15)' }, left: 'hero', right: 'father', lines: [
        ['father', 'O‘g‘lim... sen men kutgandan ham kuchli bo‘libsan.'],
        ['hero', 'Ota! Men sizni bir kun ham unutmadim.'],
        ['lordFree', 'Sehrgar yo‘q bo‘ldi. Endi Nur va Zulmat urushmaydi.'],
        ['father', 'Do‘stim... yana birga bo‘lamiz. Bu safar haqiqiy sulh bilan.'],
        [null, 'Shunday qilib, Nur vorisi otasini qutqardi. Ikki dunyo o‘rtasida abadiy tinchlik o‘rnatildi.'],
      ] },
    ],
  };
  QM.STORY = S;

  /* ---------- Ijrochi ---------- */
  const IMGS = {};
  function img(name) {
    if (!IMGS[name]) { const i = new Image(); i.src = name === 'battle' ? 'intro/battle.jpg' : `intro/scenes/${name}.jpg`; IMGS[name] = i; }
    return IMGS[name];
  }
  const ridges = {};
  const parts = new QM.Particles(200);

  const Story = {
    active: null,
    play(key, then) {
      const sc = S[key]; if (!sc) { then && then(); return; }
      sc.forEach(f => f.bg.img && img(f.bg.img));
      this.active = { key, sc, fi: 0, li: 0, shown: 0, t: 0, then };
      QM.Audio.play('chime');
    },
    get line() { const a = this.active; return a && a.sc[a.fi].lines[a.li]; },
    advance() {
      const a = this.active; if (!a) return;
      const ln = this.line, full = ln[1].length;
      if (a.shown < full) { a.shown = full; return; }
      a.li++; a.shown = 0;
      if (a.li >= a.sc[a.fi].lines.length) { a.fi++; a.li = 0; a.t = 0; }
      if (a.fi >= a.sc.length) return this.finish();
      QM.Audio.play('select');
    },
    finish() { const a = this.active; this.active = null; if (a && a.then) a.then(); },
    update(dt, I) {
      const a = this.active; if (!a) return;
      a.t += dt; a.shown = Math.min(this.line[1].length, a.shown + dt * 46);
      if (I.pressed.attack || I.pressed.jump || I.pressed.enter || I.pressed.special) this.advance();
      if (I.pressed.pause) this.finish();
      if (Math.random() < 0.4) parts.add({ x: QM.rand(0, W), y: H + 5, vx: QM.rand(-10, 10), vy: QM.rand(-60, -25), life: QM.rand(3, 6), size: QM.rand(1, 2.4), color: Math.random() < 0.5 ? '#ffb347' : '#ffd36b', glow: 1, drag: 1 });
      parts.update(dt);
    },
    draw(ctx) {
      const a = this.active; if (!a) return;
      const fr = a.sc[a.fi], ln = this.line, t = a.t;
      drawBg(ctx, fr.bg, t);
      parts.draw(ctx);
      // Qahramonlar: gapirayotgani yorqin, qolgani xira
      const who = ln[0];
      const slot = (key, x, face) => {
        if (!key) return;
        const c = CHARS[key], speak = who === key || (who && CHARS[who] && CHARS[who].name === c.name);
        ctx.save(); ctx.globalAlpha = speak || !who ? 1 : 0.55;
        const s = 4.1, y = 470 + (speak ? 0 : 6);
        if (speak) QM.glow(ctx, x, y - 120, 190, QM.hexA(c.color, 0.22));
        QM.drawFigure(ctx, Object.assign({}, c.look, { x, y, s, face, t: t + x, pose: 'idle' }));
        if (c.chains) drawChains(ctx, x, y, s, t);
        ctx.restore();
      };
      // Sahnada yo'q, lekin gapirayotgan qahramon (masalan, sehrgarning ovozi)
      const onStage = [fr.left, fr.right];
      slot(fr.left, 230, 1); slot(fr.right, 730, -1);
      if (who && !onStage.includes(who) && CHARS[who] && !onStage.some(k => k && CHARS[k].name === CHARS[who].name)) {
        ctx.save(); ctx.globalAlpha = 0.45 + 0.1 * Math.sin(t * 3); QM.drawFigure(ctx, Object.assign({}, CHARS[who].look, { x: 480, y: 420, s: 3.2, face: -1, t, pose: 'idle' })); ctx.restore();
      }
      // Kino chiziqlari
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 34);
      // Matn qutisi
      const bx = 60, by = 388, bw = W - 120, bh = 128;
      const g = ctx.createLinearGradient(0, by, 0, by + bh); g.addColorStop(0, 'rgba(8,6,16,0.82)'); g.addColorStop(1, 'rgba(4,2,10,0.94)');
      ctx.fillStyle = g; QM.rr(ctx, bx, by, bw, bh, 14); ctx.fill();
      ctx.strokeStyle = who && CHARS[who] ? QM.hexA(CHARS[who].color, 0.7) : 'rgba(255,211,107,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
      let ty = by + 34;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      if (who && CHARS[who]) {
        ctx.font = 'bold 19px Georgia, serif'; ctx.fillStyle = CHARS[who].color; ctx.fillText(CHARS[who].name, bx + 24, ty); ty += 28;
        ctx.font = '18px Georgia, serif'; ctx.fillStyle = '#f4ead2';
      } else { ctx.font = 'italic 19px Georgia, serif'; ctx.fillStyle = '#e8dcc0'; ty += 8; }
      wrap(ctx, ln[1].slice(0, Math.floor(a.shown)), bx + 24, ty, bw - 48, 25);
      if (a.shown >= ln[1].length && Math.sin(t * 6) > -0.3) {
        ctx.textAlign = 'right'; ctx.font = 'bold 13px sans-serif'; ctx.fillStyle = '#ffd36b';
        ctx.fillText(QM.isTouch ? 'Bosing ▶' : 'Enter / J ▶', bx + bw - 18, by + bh - 14);
      }
    },
  };
  QM.Story = Story;

  function wrap(ctx, text, x, y, mw, lh) {
    const words = text.split(' '); let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > mw && line) { ctx.fillText(line, x, y); line = w; y += lh; } else line = test;
    }
    if (line) ctx.fillText(line, x, y);
  }
  QM.wrapText = wrap;

  function drawChains(ctx, x, y, s, t) {
    ctx.save(); ctx.strokeStyle = '#6a6a78'; ctx.lineWidth = 3;
    for (const sx of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x + sx * 18 * s / 4, y - 120);
      for (let i = 0; i < 10; i++) ctx.lineTo(x + sx * (18 + i * 9) * s / 4 + Math.sin(t + i) * 1.5, y - 120 - i * 26);
      ctx.stroke();
    }
    QM.glow(ctx, x, y - 130, 60, 'rgba(122,255,90,0.25)');
    ctx.restore();
  }

  function drawBg(ctx, bg, t) {
    if (bg.img) {
      const im = img(bg.img);
      if (im.complete && im.naturalWidth) {
        const iw = im.naturalWidth, ih = im.naturalHeight, z = 1 + t * 0.012, sw = Math.min(iw, ih * 16 / 9) / z, sh = sw * 9 / 16;
        ctx.drawImage(im, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, W, H);
      } else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
      if (bg.tint) { ctx.fillStyle = bg.tint; ctx.fillRect(0, 0, W, H); }
      return;
    }
    const th = QM.THEMES[bg.theme] || QM.THEMES.dark;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, th.sky[0]); g.addColorStop(0.6, th.sky[1]); g.addColorStop(1, th.sky[2]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    QM.glow(ctx, 760, 120, 170, QM.hexA(th.orb, 0.35));
    ctx.fillStyle = th.orb; ctx.beginPath(); ctx.arc(760, 120, 36, 0, TAU); ctx.fill();
    const k = bg.theme;
    if (!ridges[k]) ridges[k] = [QM.makeRidge(k.length * 7 + 1, 1100, 330, 70, 28), QM.makeRidge(k.length * 7 + 2, 1100, 400, 50, 22)];
    QM.drawRidge(ctx, ridges[k][0], th.far, 600);
    if (bg.theme === 'void' || bg.theme === 'dark' || bg.theme === 'prison') { // minora
      ctx.fillStyle = th.far; ctx.beginPath(); ctx.moveTo(560, 400); ctx.lineTo(585, 120); ctx.lineTo(600, 90); ctx.lineTo(615, 120); ctx.lineTo(640, 400); ctx.fill();
      QM.glow(ctx, 600, 100, 40 + Math.sin(t * 3) * 6, QM.hexA(th.orb, 0.7));
    }
    QM.drawRidge(ctx, ridges[k][1], th.mid, 600);
    ctx.fillStyle = QM.dk(th.ground, 0.3); ctx.fillRect(0, 470, W, 70);
    if (bg.ruin) { // vayronalar ustida tutun va olov
      for (let i = 0; i < 6; i++) QM.glow(ctx, 80 + i * 170, 470, 70 + Math.sin(t * 2 + i) * 10, 'rgba(255,140,60,0.35)');
    }
    const fg = ctx.createLinearGradient(0, 300, 0, H); fg.addColorStop(0, `rgba(${th.fog},0)`); fg.addColorStop(1, `rgba(${th.fog},0.15)`);
    ctx.fillStyle = fg; ctx.fillRect(0, 300, W, 240);
  }
})(window.QM);
