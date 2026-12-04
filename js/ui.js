'use strict';
/* =========================================================
   Nur vorisi — Interfeys: boshqaruv (klaviatura + sensor),
   saqlash (localStorage), HUD paneli, menyular, ekran o'lchami.
   ========================================================= */
(function (QM) {
  const W = 960, H = 540, TAU = Math.PI * 2;

  /* ---------- Boshqaruv ---------- */
  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ArrowDown: 'down', KeyS: 'down',
    KeyJ: 'attack', KeyX: 'attack', KeyK: 'special', KeyC: 'special',
    KeyL: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash', KeyI: 'blast', KeyV: 'blast',
    KeyH: 'potion', KeyE: 'potion', Escape: 'pause', KeyP: 'pause', Enter: 'enter',
  };
  const Input = {
    down: {}, pressed: {},
    set(k, v) { if (v && !this.down[k]) this.pressed[k] = true; this.down[k] = v; },
    endFrame() { this.pressed = {}; },
    reset() { this.down = {}; this.pressed = {}; },
  };
  QM.Input = Input;
  window.addEventListener('keydown', e => {
    const k = KEYMAP[e.code]; if (!k) return;
    e.preventDefault(); if (!e.repeat) Input.set(k, true);
  });
  window.addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) Input.set(k, false); });
  window.addEventListener('blur', () => Input.reset());

  /* ---------- Saqlash (v2: taraqqiyot + qahramon kuchi) ---------- */
  const KEY = 'nurVorisi.save.v2', OLD = ['nurVorisi.save.v1', 'qudratMerosi.save.v1'];
  QM.Save = {
    load() {
      try {
        const s = JSON.parse(localStorage.getItem(KEY));
        if (s && s.v === 2 && s.st) return Object.assign({ stars: {}, seen: {}, unlocked: 1, cur: 1 }, s);
        for (const k of OLD) { // eski saqlash: qahramon kuchi saqlanadi, zonalar boshidan
          const o = JSON.parse(localStorage.getItem(k));
          if (o && o.lvl) return { v: 2, st: Object.assign(QM.defaultStats(), o, { stage: undefined }), unlocked: 1, stars: {}, seen: {}, cur: 1 };
        }
      } catch (e) { /* */ }
      return null;
    },
    save(prog) { try { localStorage.setItem(KEY, JSON.stringify(prog)); return true; } catch (e) { return false; } },
    clear() { try { localStorage.removeItem(KEY); OLD.forEach(k => localStorage.removeItem(k)); } catch (e) { /* */ } },
  };

  /* ---------- Ekranni moslashtirish (16:9) ---------- */
  const isTouch = ('ontouchstart' in window) || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
  QM.isTouch = isTouch;
  QM.fit = function (canvas) {
    const stage = document.getElementById('stage');
    const vw = window.innerWidth, vh = window.innerHeight;
    const sc = Math.min(vw / W, vh / H);
    stage.style.width = W * sc + 'px'; stage.style.height = H * sc + 'px';
    stage.style.setProperty('--u', sc + 'px');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    QM.pxScale = Math.max(1, Math.min(2.2, sc * dpr));
    canvas.width = Math.round(W * QM.pxScale); canvas.height = Math.round(H * QM.pxScale);
    document.getElementById('rotate').classList.toggle('show', isTouch && vh > vw);
  };

  /* ---------- Sensor tugmalar ---------- */
  function initTouch() {
    const pad = document.getElementById('touch');
    if (!isTouch) return;
    pad.classList.add('on');
    // Barcha barmoqlarni har safar qayta hisoblaymiz — barmoqni bir tugmadan boshqasiga surish ham ishlaydi
    const update = e => {
      e.preventDefault();
      const active = {};
      for (const t of e.touches) {
        const el = document.elementFromPoint(t.clientX, t.clientY);
        const b = el && el.closest('[data-k]'); if (b) active[b.dataset.k] = true;
      }
      ['left', 'right', 'jump', 'attack', 'special', 'dash', 'blast', 'potion'].forEach(k => Input.set(k, !!active[k]));
      pad.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('press', !!active[b.dataset.k]));
    };
    ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(ev => pad.addEventListener(ev, update, { passive: false }));
  }

  /* ---------- Menyular (DOM) ---------- */
  const UI = {};
  UI.show = function (id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('show', s.id === id));
  };
  UI.hideAll = () => UI.show(null);
  UI.el = id => document.getElementById(id);
  QM.UI = UI;

  UI.init = function (G) {
    initTouch();
    const on = (id, fn) => UI.el(id).addEventListener('click', e => { e.preventDefault(); QM.Audio.init(); QM.Audio.play('select'); fn(); });
    on('btnNew', () => G.newGame());
    on('btnContinue', () => G.continueGame());
    on('btnIntro', () => G.playIntro(() => G.toMenu()));
    on('btnHelp', () => UI.show('scr-help'));
    on('btnHelpBack', () => UI.show('scr-menu'));
    on('btnSound', () => { QM.Audio.setMuted(!QM.Audio.muted); UI.refreshSound(); });
    on('btnResume', () => G.resume());
    on('btnSave', () => { G.saveNow(); });
    on('btnRestart', () => G.retry());
    on('btnPauseSound', () => { QM.Audio.setMuted(!QM.Audio.muted); UI.refreshSound(); });
    on('btnMenu', () => G.toMenu());
    on('btnRetry', () => G.retry());
    on('btnDeadMenu', () => G.toMenu());
    on('btnNext', () => G.nextZone());
    on('btnShopMap', () => { UI.openMap(G); G.state = 'map'; });
    on('btnMapBack', () => G.toMenu());
    on('btnMapGo', () => { UI.hideAll(); G.enterZone(UI.mapSel || G.prog.unlocked); });
    on('btnPauseMap', () => { UI.openMap(G); G.state = 'map'; G.hideHud(); });
    on('storySkip', () => QM.Story.finish());
    on('btnWinMenu', () => G.toMenu());
    UI.el('pauseBtn').addEventListener('click', e => { e.preventDefault(); G.togglePause(); });
    UI.refreshSound();
  };
  UI.refreshSound = function () {
    const t = QM.Audio.muted ? 'Ovoz: o‘chiq 🔇' : 'Ovoz: yoqiq 🔊';
    UI.el('btnSound').textContent = t; UI.el('btnPauseSound').textContent = t;
  };
  UI.refreshMenu = function () {
    const s = QM.Save.load(), b = UI.el('btnContinue');
    b.style.display = s ? '' : 'none';
    if (s) b.textContent = `Davom ettirish — ${s.unlocked}-zona, ${s.st.lvl}-daraja`;
  };

  /* ---------- Xarita: 10 dunyo × 42 zona ---------- */
  UI.openMap = function (G, wIdx) {
    const pr = G.prog, maxW = Math.floor((pr.unlocked - 1) / QM.ZPW);
    if (wIdx == null) wIdx = UI.mapW != null ? Math.min(UI.mapW, maxW) : maxW;
    UI.mapW = wIdx;
    const tabs = UI.el('mapWorlds'); tabs.innerHTML = '';
    QM.WORLDS.forEach((w, i) => {
      const b = document.createElement('button'); b.textContent = w.id; b.title = w.name;
      b.className = (i === wIdx ? 'on ' : '') + (i > maxW ? 'lock' : ''); b.disabled = i > maxW;
      b.addEventListener('click', () => { QM.Audio.play('select'); UI.openMap(G, i); });
      tabs.appendChild(b);
    });
    const w = QM.WORLDS[wIdx];
    UI.el('mapTitle').textContent = `${w.id}-dunyo: ${w.name}`;
    const grid = UI.el('mapZones'); grid.innerHTML = '';
    const z0 = wIdx * QM.ZPW + 1;
    if (!UI.mapSel || UI.mapSel < z0 || UI.mapSel >= z0 + QM.ZPW) UI.mapSel = Math.min(pr.unlocked, z0 + QM.ZPW - 1);
    for (let z = z0; z < z0 + QM.ZPW; z++) {
      const info = QM.zoneInfo(z), b = document.createElement('button'), st = pr.stars[z] || 0;
      const lock = z > pr.unlocked;
      b.className = 'zone ' + info.kind + (lock ? ' lock' : '') + (z === UI.mapSel ? ' sel' : '');
      b.disabled = lock;
      b.innerHTML = `<b>${z}</b><i>${info.kind === 'boss' || info.kind === 'awaken' ? '☠' : info.kind === 'siege' ? '⚔' : ''}</i><s>${'★'.repeat(st)}${'☆'.repeat(lock ? 0 : 3 - st)}</s>`;
      b.addEventListener('click', () => { QM.Audio.play('select'); UI.mapSel = z; UI.openMap(G, wIdx); });
      grid.appendChild(b);
    }
    const info = QM.zoneInfo(UI.mapSel), boss = info.bossIdx >= 0 ? QM.BOSS_LIST[info.bossIdx].name : null;
    const total = Object.values(pr.stars).reduce((a, b) => a + b, 0);
    UI.el('mapInfo').innerHTML = `<b>${UI.mapSel}-zona: ${info.name}</b> — ${boss ? 'Boss: ' + boss : info.kind === 'siege' ? 'Qamal (3 to‘lqin)' : 'Oddiy zona'}${info.eye ? ' · 👁 Sehrgar ko‘zi' : ''}<br>Tavsiya etilgan daraja: ${info.rec} · Sening darajang: ${pr.st.lvl} · Qudrat: ${QM.fmt(pr.st.dmg)} · Yulduzlar: ${total}/${QM.TOTAL_ZONES * 3}<br>Bu dunyo yulduzlari: ★ ${QM.worldStars(pr, wIdx)}/126 (keyingi dunyo uchun ${QM.GATE_STARS} kerak) · ★ zonani tugatish, ★ 70% dushmanni yengish, ★ kam zarar olish`;
    UI.el('btnMapGo').textContent = `${UI.mapSel}-zonaga kirish ▶`;
    UI.show('scr-map');
  };

  /* ---------- Do'kon (narx har xariddan keyin oshadi) ---------- */
  const SHOP = [
    { id: 'potion', name: 'Jon ichimligi', desc: s => `+1 ichimlik (${s.potions}/9)`, price: 40, grow: 1.04, ok: s => s.potions < 9, buy: s => s.potions++ },
    { id: 'hp', name: 'Temir yurak', desc: s => `Maksimal jon +${20 + s.lvl * 2}`, price: 80, grow: 1.12, buy: s => (s.maxHp += 20 + s.lvl * 2) },
    { id: 'dmg', name: 'O‘tkir tig‘', desc: () => 'Qudrat +3', price: 90, grow: 1.12, buy: s => (s.dmg += 3) },
    { id: 'en', name: 'Nur bulog‘i', desc: () => 'Maksimal energiya +15', price: 70, grow: 1.12, buy: s => (s.maxEn += 15) },
    { id: 'def', name: 'Nur zirhi', desc: s => `Zarar −2% (hozir ${Math.round((s.def || 0) * 100)}%/30%)`, price: 150, grow: 1.18, ok: s => (s.def || 0) < 0.3, buy: s => (s.def = Math.round(((s.def || 0) + 0.02) * 100) / 100) },
  ];
  const priceOf = (it, s) => Math.round(it.price * Math.pow(it.grow, (s.buys && s.buys[it.id]) || 0));
  UI.openShop = function (G, stats, title, stars) {
    UI.el('shopTitle').textContent = title;
    UI.el('shopStars').textContent = stars ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '';
    const box = UI.el('shopItems');
    stats.buys = stats.buys || {};
    const render = () => {
      UI.el('shopGold').textContent = QM.fmt(stats.gold);
      box.innerHTML = '';
      SHOP.forEach(it => {
        const b = document.createElement('button'), pr = priceOf(it, stats), ok = !it.ok || it.ok(stats);
        b.className = 'shop-item'; b.disabled = stats.gold < pr || !ok;
        b.innerHTML = `<b>${it.name}</b><span>${it.desc(stats)}</span><i>${ok ? QM.fmt(pr) + ' oltin' : 'To‘liq'}</i>`;
        b.addEventListener('click', () => {
          if (stats.gold < pr || !ok) return;
          stats.gold -= pr; it.buy(stats); stats.buys[it.id] = (stats.buys[it.id] || 0) + 1;
          QM.Audio.play('coin'); G.saveProg(); render();
        });
        box.appendChild(b);
      });
      UI.el('shopStats').textContent = `Daraja ${stats.lvl} · Qudrat ${QM.fmt(stats.dmg)} · Jon ${stats.maxHp} · Energiya ${stats.maxEn} · Ichimlik ${stats.potions}`;
    };
    render(); UI.show('scr-shop');
  };

  /* ---------- Sensor tugmalar holati (qulf / qayta tiklanish) ---------- */
  UI.updateTouch = function (p) {
    if (!isTouch || !p) return;
    const set = (k, locked, cd) => {
      const b = document.querySelector(`#touch [data-k="${k}"]`); if (!b) return;
      b.classList.toggle('locked', locked); b.classList.toggle('cd', !locked && cd);
    };
    set('dash', !p.has('dash'), p.dashCool > 0);
    set('blast', !p.has('blast'), p.blastCool > 0 || p.en < 45);
    set('special', false, p.en < 15);
    const pb = document.querySelector('#touch [data-k="potion"] small'); if (pb) pb.textContent = p.st.potions;
  };

  /* ---------- HUD (kanvasda) ---------- */
  function bar(ctx, x, y, w, h, k, c1, c2, label) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; QM.rr(ctx, x - 1, y - 1, w + 2, h + 2, h / 2); ctx.fill();
    if (k > 0) {
      const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, c1); g.addColorStop(1, c2);
      ctx.fillStyle = g; QM.rr(ctx, x, y, Math.max(h, w * QM.clamp(k, 0, 1)), h, h / 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x + 3, y + 1, w * QM.clamp(k, 0, 1) - 6, Math.max(1, h * 0.3));
    }
    if (label) {
      ctx.font = `bold ${Math.max(9, h - 3)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff'; ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
    }
  }
  QM.HUD = {
    draw(ctx, G) {
      const p = G.player; if (!p) return;
      const st = p.st;
      // Asosiy panel
      ctx.fillStyle = 'rgba(8,6,14,0.6)'; QM.rr(ctx, 10, 10, 292, 74, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(255,211,107,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
      // Daraja medali
      const g = ctx.createRadialGradient(44, 44, 4, 44, 44, 28); g.addColorStop(0, '#fff0c0'); g.addColorStop(0.5, '#e0aa3a'); g.addColorStop(1, '#7a4a10');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(44, 46, 27, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2a1606'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = 'bold 22px Georgia, serif'; ctx.fillText(st.lvl, 44, 43);
      ctx.font = 'bold 8px sans-serif'; ctx.fillText('DARAJA', 44, 60);
      bar(ctx, 80, 20, 210, 15, p.hp / st.maxHp, '#ff6a6a', '#a8141e', `JON ${Math.ceil(p.hp)}/${st.maxHp}`);
      bar(ctx, 80, 40, 210, 12, p.en / st.maxEn, '#7fd0ff', '#1e5ab0', `ENERGIYA ${Math.floor(p.en)}`);
      bar(ctx, 80, 57, 210, 8, st.xp / QM.xpNeed(st.lvl), '#ffe48a', '#c08a1a');
      ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffe48a';
      ctx.fillText(`XP ${st.xp}/${QM.xpNeed(st.lvl)}`, 82, 75);
      // Oltin va ichimlik
      ctx.fillStyle = '#ffd36b'; ctx.beginPath(); ctx.arc(188, 75, 5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(QM.fmt(st.gold), 197, 76);
      ctx.fillStyle = '#ff5a6a'; QM.rr(ctx, 243, 69, 9, 12, 3); ctx.fill(); ctx.fillStyle = '#ddd'; ctx.fillRect(245, 66, 5, 3);
      ctx.fillStyle = '#fff'; ctx.fillText('×' + st.potions, 256, 76);

      // Zona nomi va Qudrat
      const rx = W - (QM.isTouch ? 64 : 16), info = G.lv.info;
      ctx.textAlign = 'right'; ctx.font = 'bold 15px Georgia, serif'; ctx.fillStyle = '#f4e6c4';
      ctx.fillText(`${info.z}/${QM.TOTAL_ZONES}-zona: ${info.name}`, rx, 26);
      ctx.font = '12px sans-serif'; ctx.fillStyle = 'rgba(244,230,196,0.7)';
      ctx.fillText(`${info.world.name} · Dushmanlar: ${G.kills}`, rx, 44);
      const aw = p.awaken > 0;
      ctx.font = `bold ${aw ? 20 : 14}px Georgia, serif`; ctx.fillStyle = aw ? '#fff3c0' : '#ffd36b';
      if (aw) { ctx.shadowColor = '#ffb43a'; ctx.shadowBlur = 16; }
      ctx.fillText(`⚡ Qudrat: ${QM.fmt(p.power)}`, rx, aw ? 68 : 62); ctx.shadowBlur = 0;

      // Boss jon chizig'i
      if (G.boss && !G.boss.dead && G.boss.state !== 'intro') {
        const b = G.boss, bw = 440, bx = W / 2 - bw / 2 + 40, by = 58;
        ctx.textAlign = 'center'; ctx.font = 'bold 16px Georgia, serif'; ctx.fillStyle = '#ffb3a0';
        ctx.fillText(b.d.name + (b.B.final ? ` (${b.form + 1}/3)` : ''), W / 2, by - 10);
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(bx - 2, by - 2, bw + 4, 16);
        ctx.fillStyle = '#fff3'; ctx.fillRect(bx, by, bw * b.shownHp / b.maxHp, 12);
        const gg = ctx.createLinearGradient(0, by, 0, by + 12); gg.addColorStop(0, b.phase === 2 ? '#ff5a3a' : '#c84aff'); gg.addColorStop(1, '#5a0a2a');
        ctx.fillStyle = gg; ctx.fillRect(bx, by, bw * b.hp / b.maxHp, 12);
      }

      // Qobiliyatlar paneli (faqat kompyuterda; telefonda tugmalarning o'zida)
      if (!QM.isTouch) {
        const ab = [
          ['J', 'Zarba', true, 0], ['K', 'Nur o‘qi', true, p.en < 15 ? 1 : 0],
          ['L', 'Siljish', p.has('dash'), p.dashCool > 0 ? 1 : 0], ['I', 'Portlash', p.has('blast'), p.blastCool > 0 ? p.blastCool / 2.5 : p.en < 45 ? 1 : 0],
          ['H', 'Ichimlik', st.potions > 0, 0],
        ];
        const sx = W - 10 - ab.length * 58;
        ab.forEach(([k, n, ok, cd], i) => {
          const x = sx + i * 58, y = H - 62;
          ctx.fillStyle = ok ? 'rgba(20,16,32,0.7)' : 'rgba(20,16,32,0.35)'; QM.rr(ctx, x, y, 52, 52, 8); ctx.fill();
          ctx.strokeStyle = ok ? 'rgba(255,211,107,0.6)' : 'rgba(255,255,255,0.15)'; ctx.stroke();
          if (ok && cd > 0) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x, y + 52 * (1 - Math.min(1, cd)), 52, 52 * Math.min(1, cd)); }
          ctx.textAlign = 'center'; ctx.fillStyle = ok ? '#ffd36b' : '#777'; ctx.font = 'bold 18px sans-serif'; ctx.fillText(ok ? k : '🔒', x + 26, y + 22);
          ctx.fillStyle = ok ? '#eee' : '#777'; ctx.font = '10px sans-serif'; ctx.fillText(n, x + 26, y + 42);
        });
      }
    },
  };
})(window.QM);
