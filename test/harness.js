'use strict';
/* Node.js uchun soxta brauzer: kanvas, DOM va audio — o'yin kodini xatolarsiz ishlashini tekshirish uchun. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');

function fakeCtx() {
  const grad = { addColorStop() {} };
  const target = {
    canvas: { width: 960, height: 540 }, globalAlpha: 1, filter: 'none',
    createLinearGradient: () => grad, createRadialGradient: () => grad, createPattern: () => ({}),
    measureText: s => ({ width: String(s).length * 8 }), getImageData: () => ({ data: new Uint8ClampedArray(4) }),
  };
  let calls = 0;
  const ctx = new Proxy(target, {
    get(t, k) { if (k in t) return t[k]; return () => { calls++; }; },
    set(t, k, v) {
      if (typeof v === 'number' && !Number.isFinite(v) && k !== 'lineDashOffset') throw new Error(`ctx.${String(k)} = ${v}`);
      t[k] = v; return true;
    },
  });
  ctx.__calls = () => calls;
  return ctx;
}

function makeEl(id) {
  const el = {
    id, style: { setProperty() {} }, dataset: {}, children: [], innerHTML: '', textContent: '', disabled: false, className: '',
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle(c, v) { if (v === undefined ? !this._s.has(c) : v) this._s.add(c); else this._s.delete(c); }, contains(c) { return this._s.has(c); } },
    listeners: {}, addEventListener(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); },
    appendChild(c) { this.children.push(c); return c; }, remove() {}, closest() { return null; }, querySelectorAll() { return []; }, focus() {},
    getContext: () => fakeCtx(), click() { (this.listeners.click || []).forEach(f => f({ preventDefault() {} })); },
  };
  return el;
}

function boot() {
  const els = {};
  const document = {
    getElementById: id => (els[id] = els[id] || makeEl(id)),
    createElement: tag => makeEl(tag), querySelectorAll: () => [], querySelector: () => null,
    body: makeEl('body'), addEventListener() {}, hidden: false, fonts: { ready: Promise.resolve() }, elementFromPoint: () => null,
  };
  const audioNode = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'gain' || k === 'frequency' || k === 'detune' || k === 'Q' ? { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} } : () => audioNode()) });
  class AudioContext { constructor() { this.currentTime = 0; this.sampleRate = 44100; this.state = 'running'; this.destination = {}; }
    createBuffer() { return { getChannelData: () => new Float32Array(10) }; } resume() {} }
  ['createGain', 'createOscillator', 'createBiquadFilter', 'createBufferSource', 'createConvolver', 'createDynamicsCompressor', 'createDelay', 'createStereoPanner', 'createWaveShaper']
    .forEach(m => (AudioContext.prototype[m] = () => audioNode()));
  let raf = null;
  const storage = {};
  const window = {
    QM: {}, innerWidth: 960, innerHeight: 540, devicePixelRatio: 1, addEventListener() {}, removeEventListener() {},
    matchMedia: () => ({ matches: false }), AudioContext, localStorage: { getItem: k => (k in storage ? storage[k] : null), setItem: (k, v) => (storage[k] = String(v)), removeItem: k => delete storage[k] },
  };
  const sandbox = {
    window, document, console, Math, JSON, Date, Set, Map, WeakMap, Promise, Object, Array, String, Number, Proxy, Float32Array, Uint8ClampedArray, parseInt, isFinite,
    localStorage: window.localStorage, requestAnimationFrame: f => (raf = f), setTimeout: (f, ms) => sandbox.__timers.push({ f, t: ms / 1000 }), clearInterval() {}, setInterval: () => 0,
    matchMedia: () => ({ matches: false }), AudioContext: window.AudioContext,
    Image: class { constructor() { this.complete = false; this.naturalWidth = 0; } }, addEventListener() {}, removeEventListener() {}, performance: { now: () => 0 }, __timers: [],
  };
  sandbox.self = sandbox; window.document = document;
  Object.assign(window, { AudioContext, webkitAudioContext: AudioContext });
  vm.createContext(sandbox);
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  for (const s of scripts) vm.runInContext(fs.readFileSync(path.join(ROOT, s), 'utf8'), sandbox, { filename: s });
  const QM = window.QM;
  // setTimeout'larni o'yin vaqti bilan yurgizish
  const origFrame = QM.Game.frame;
  QM.Game.frame = function (dt) {
    origFrame(dt);
    const due = sandbox.__timers.filter(x => (x.t -= dt) <= 0);
    sandbox.__timers = sandbox.__timers.filter(x => x.t > 0);
    due.forEach(x => x.f());
  };
  return { QM, G: QM.Game, els, storage, sandbox };
}
module.exports = { boot };
