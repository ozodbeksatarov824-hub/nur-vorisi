'use strict';
/* =========================================================
   Qudrat merosi — Ovoz tizimi (Web Audio API)
   Barcha ovozlar fayl ishlatmasdan, sintez orqali yaratiladi.
   ========================================================= */
window.QM = window.QM || {};
(function (QM) {
  const A = { ctx: null, muted: false, musicNodes: [], musicTimer: null };

  try { A.muted = localStorage.getItem('qm_muted') === '1'; } catch (e) { /* e'tiborsiz */ }

  /** Audio kontekstni foydalanuvchi bosganda ishga tushiradi */
  A.init = function () {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.6; this.master.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.gain.value = 0.9; this.sfx.connect(this.master);
    this.musicGain = c.createGain(); this.musicGain.gain.value = 0.35; this.musicGain.connect(this.master);

    // Oq shovqin buferi (portlash, shamol, momaqaldiroq uchun)
    const len = c.sampleRate * 2, nb = c.createBuffer(1, len, c.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = nb;

    // Sun'iy aks-sado (reverb) — kinematografik chuqurlik beradi
    this.verb = c.createConvolver();
    const il = c.sampleRate * 2.2, ib = c.createBuffer(2, il, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const x = ib.getChannelData(ch);
      for (let i = 0; i < il; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / il, 3);
    }
    this.verb.buffer = ib;
    const vg = c.createGain(); vg.gain.value = 0.35; this.verb.connect(vg); vg.connect(this.master);
  };

  A.setMuted = function (m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.6;
    try { localStorage.setItem('qm_muted', m ? '1' : '0'); } catch (e) { /* */ }
  };

  /** Oddiy ton (osillyator) */
  A.tone = function (f, dur, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + (o.delay || 0);
    const osc = c.createOscillator(); osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t + dur);
    const g = c.createGain(), v = o.vol == null ? 0.3 : o.vol;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o.music ? this.musicGain : this.sfx);
    if (o.verb) g.connect(this.verb);
    osc.start(t); osc.stop(t + dur + 0.05);
  };

  /** Filtrlangan shovqin */
  A.noise = function (dur, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + (o.delay || 0);
    const src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const fl = c.createBiquadFilter(); fl.type = o.filter || 'lowpass';
    fl.frequency.setValueAtTime(o.freq || 1000, t);
    if (o.slide) fl.frequency.exponentialRampToValueAtTime(o.slide, t + dur);
    fl.Q.value = o.q || 1;
    const g = c.createGain(), v = o.vol == null ? 0.3 : o.vol;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(fl); fl.connect(g); g.connect(o.music ? this.musicGain : this.sfx);
    if (o.verb) g.connect(this.verb);
    src.start(t, Math.random()); src.stop(t + dur + 0.05);
  };

  /** Nomlangan ovoz effektlari */
  A.play = function (n) {
    if (!this.ctx || this.muted) return;
    switch (n) {
      case 'swing': this.noise(0.15, { filter: 'bandpass', freq: 2500, slide: 600, vol: 0.25, q: 2 }); break;
      case 'hit': this.noise(0.12, { freq: 1800, vol: 0.4 }); this.tone(160, 0.15, { type: 'square', slide: 60, vol: 0.18 }); break;
      case 'hurt': this.tone(300, 0.25, { type: 'sawtooth', slide: 90, vol: 0.22 }); break;
      case 'jump': this.tone(280, 0.14, { type: 'square', slide: 560, vol: 0.1 }); break;
      case 'land': this.noise(0.08, { freq: 400, vol: 0.15 }); break;
      case 'coin': this.tone(988, 0.08, { type: 'square', vol: 0.1 }); this.tone(1319, 0.2, { type: 'square', vol: 0.1, delay: 0.07 }); break;
      case 'magic': this.tone(600, 0.35, { slide: 1500, vol: 0.2, verb: 1 }); this.noise(0.3, { filter: 'highpass', freq: 3000, vol: 0.1 }); break;
      case 'dash': this.noise(0.2, { filter: 'bandpass', freq: 800, slide: 3000, vol: 0.25 }); break;
      case 'blast': this.noise(1.0, { freq: 2000, slide: 80, vol: 0.6, verb: 1 }); this.tone(90, 0.8, { type: 'sawtooth', slide: 30, vol: 0.3 }); break;
      case 'levelup': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.35, { type: 'triangle', vol: 0.2, delay: i * 0.1, verb: 1 })); break;
      case 'boom': this.noise(1.2, { freq: 600, slide: 40, vol: 0.7, verb: 1 }); this.tone(60, 1.0, { slide: 25, vol: 0.6 }); break;
      case 'impact': this.noise(0.5, { freq: 500, slide: 60, vol: 0.35 }); this.tone(70, 0.4, { slide: 35, vol: 0.3 }); break;
      case 'clash': this.tone(1800, 0.5, { type: 'triangle', slide: 1200, vol: 0.16, verb: 1 }); this.tone(2650, 0.4, { vol: 0.1, verb: 1 }); this.noise(0.1, { filter: 'highpass', freq: 4000, vol: 0.3 }); break;
      case 'thunder': this.noise(2.2, { freq: 900, slide: 50, vol: 0.7, attack: 0.02, verb: 1 }); break;
      case 'portal': this.tone(200, 2.0, { slide: 900, vol: 0.25, attack: 0.5, verb: 1 }); this.tone(300, 2.0, { type: 'triangle', slide: 1200, vol: 0.1, attack: 0.5, verb: 1 }); break;
      case 'roar': this.noise(1.2, { filter: 'bandpass', freq: 300, q: 3, vol: 0.5, attack: 0.1 }); this.tone(70, 1.2, { type: 'sawtooth', slide: 40, vol: 0.25, attack: 0.1 }); break;
      case 'enemyDie': this.tone(400, 0.3, { type: 'square', slide: 60, vol: 0.13 }); this.noise(0.25, { freq: 1200, vol: 0.2 }); break;
      case 'shoot': this.tone(900, 0.12, { type: 'square', slide: 300, vol: 0.08 }); break;
      case 'potion': this.tone(400, 0.4, { slide: 900, vol: 0.2 }); break;
      case 'select': this.tone(660, 0.08, { type: 'triangle', vol: 0.15 }); break;
      case 'chime': [784, 988, 1175].forEach((f, i) => this.tone(f, 1.4, { vol: 0.1, delay: i * 0.12, verb: 1, attack: 0.02 })); break;
      case 'title':
        [131, 196, 262, 392].forEach((f, i) => this.tone(f, 3.5, { type: 'sawtooth', vol: 0.07, attack: 0.3, verb: 1, delay: i * 0.05 }));
        this.noise(2, { freq: 400, vol: 0.3, verb: 1 }); break;
    }
  };

  /** Generativ fon musiqasi: menu | game | boss | intro */
  A.startMusic = function (mode) {
    this.stopMusic();
    if (!this.ctx) return;
    const c = this.ctx;
    const scales = { menu: [0, 3, 5, 7, 10], game: [0, 2, 3, 7, 8], boss: [0, 1, 3, 6, 7], intro: [0, 3, 7, 8, 10] };
    const roots = { menu: 110, game: 98, boss: 82.4, intro: 73.4 };
    const sc = scales[mode] || scales.game, root = roots[mode] || 110;
    const tempo = mode === 'boss' ? 0.2 : mode === 'intro' ? 0.45 : 0.3;

    // Past "dron" — doimiy qorong'i fon
    const g = c.createGain(); g.gain.value = 0.0001;
    g.gain.exponentialRampToValueAtTime(mode === 'intro' ? 0.18 : 0.1, c.currentTime + 2);
    g.connect(this.musicGain);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 480; lp.connect(g);
    [root / 2, root / 2 * 1.006, root * 0.75].forEach(f => {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start();
      this.musicNodes.push(o);
    });
    this.musicNodes.push({ stop: () => { try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setValueAtTime(g.gain.value, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.5); } catch (e) { /* */ } } });

    let step = 0;
    this.musicTimer = setInterval(() => {
      if (this.muted) return;
      step++;
      if (mode === 'intro') {
        // Sekin, dramatik nota + har 8 qadamda baraban
        if (step % 2 === 0) this.tone(root * 2 * Math.pow(2, sc[(step >> 1) % sc.length] / 12), 1.3, { vol: 0.06, music: 1, verb: 1, attack: 0.2 });
        if (step % 4 === 0) this.tone(55, 0.6, { slide: 30, vol: 0.4, music: 1 });
        return;
      }
      if (step % 2 === 0 || mode === 'boss') {
        const n = sc[(step * 3 + ((step >> 3) % 3)) % sc.length], oct = (step % 8 < 4) ? 1 : 2;
        this.tone(root * oct * Math.pow(2, n / 12), tempo * 1.8, { type: 'triangle', vol: 0.06, music: 1, verb: 1 });
      }
      if (step % 4 === 0) this.tone(root / 2, 0.3, { slide: root / 4, vol: 0.25, music: 1 });
      if (mode === 'boss' && step % 2 === 1) this.noise(0.06, { filter: 'highpass', freq: 5000, vol: 0.05, music: 1 });
    }, tempo * 1000);
  };

  A.stopMusic = function () {
    clearInterval(this.musicTimer); this.musicTimer = null;
    const t = this.ctx ? this.ctx.currentTime + 0.6 : 0;
    this.musicNodes.forEach(n => { try { n.stop(t); } catch (e) { /* */ } });
    this.musicNodes = [];
  };

  QM.Audio = A;
})(window.QM);
