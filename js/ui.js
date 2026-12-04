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

  /* ---------- Saqlash ---------- */
  const KEY = 'nurVorisi.save.v1', OLD_KEY = 'qudratMerosi.save.v1'; // eski nomdagi saqlashlar ham ochiladi
  QM.Save = {
    load() { try { const s = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY)); return s && s.lvl ? s : null; } catch (e) { return null; } },
    save(stats) { try { localStorage.setItem(KEY, JSON.stringify(stats)); return true; } catch (e) { return false; } },
    clear() { try { localStorage.removeItem(KEY); localStorage.removeItem(OLD_KEY); } catch (e) { /* */ } },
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
    on('btnNext', () => G.nextStage());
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
    if (s) b.textContent = `Davom ettirish — ${s.stage + 1}-bosqich, ${s.lvl}-daraja`;
  };

  /* ---------- Do'kon ---------- */
  const SHOP = [
    { id: 'potion', name: 'Jon ichimligi', desc: '+1 ichimlik (45% jon tiklaydi)', price: 40, buy: s => s.potions++ },
    { id: 'hp', name: 'Temir yurak', desc: 'Maksimal jon +20', price: 80, buy: s => (s.maxHp += 20) },
    { id: 'dmg', name: 'O‘tkir tig‘', desc: 'Zarba kuchi +4', price: 90, buy: s => (s.dmg += 4) },
    { id: 'en', name: 'Nur bulog‘i', desc: 'Maksimal energiya +15', price: 70, buy: s => (s.maxEn += 15) },
  ];
  UI.openShop = function (G, stats, title) {
    UI.el('shopTitle').textContent = title;
    const box = UI.el('shopItems');
    const render = () => {
      UI.el('shopGold').textContent = stats.gold;
      box.innerHTML = '';
      SHOP.forEach(it => {
        const b = document.createElement('button');
        b.className = 'shop-item'; b.disabled = stats.gold < it.price;
        b.innerHTML = `<b>${it.name}</b><span>${it.desc}</span><i>${it.price} oltin</i>`;
        b.addEventListener('click', () => {
          if (stats.gold < it.price) return;
          stats.gold -= it.price; it.buy(stats); QM.Audio.play('coin'); QM.Save.save(stats); render();
        });
        box.appendChild(b);
      });
      UI.el('shopStats').textContent = `Daraja ${stats.lvl} · Jon ${stats.maxHp} · Kuch ${stats.dmg} · Energiya ${stats.maxEn} · Ichimlik ${stats.potions}`;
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
      ctx.fillStyle = '#fff'; ctx.fillText(st.gold, 197, 76);
      ctx.fillStyle = '#ff5a6a'; QM.rr(ctx, 243, 69, 9, 12, 3); ctx.fill(); ctx.fillStyle = '#ddd'; ctx.fillRect(245, 66, 5, 3);
      ctx.fillStyle = '#fff'; ctx.fillText('×' + st.potions, 256, 76);

      // Bosqich nomi
      ctx.textAlign = 'right'; ctx.font = 'bold 15px Georgia, serif'; ctx.fillStyle = '#f4e6c4';
      ctx.fillText(`${G.lv.def.id}-bosqich: ${G.lv.def.name}`, W - (QM.isTouch ? 64 : 16), 26);
      ctx.font = '12px sans-serif'; ctx.fillStyle = 'rgba(244,230,196,0.7)';
      ctx.fillText(`Dushmanlar: ${G.kills}`, W - (QM.isTouch ? 64 : 16), 44);

      // Boss jon chizig'i
      if (G.boss && !G.boss.dead && G.boss.state !== 'intro') {
        const b = G.boss, bw = 440, bx = W / 2 - bw / 2 + 40, by = 58;
        ctx.textAlign = 'center'; ctx.font = 'bold 16px Georgia, serif'; ctx.fillStyle = '#ffb3a0';
        ctx.fillText(b.d.name, W / 2, by - 10);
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
