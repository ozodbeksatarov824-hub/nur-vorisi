'use strict';
/* Tutun testi: barcha zonalar quriladi, har bir boss jangi, qamal, uyg'onish va syujet sahnalari ishlatiladi.
   Ishga tushirish: node test/smoke.js */
const { boot } = require('./harness');
const { QM, G } = boot();
const I = QM.Input, DT = 1 / 30;
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('  ✗ ' + m); } };
const step = (n, drive) => { for (let i = 0; i < n; i++) { if (drive) drive(i); G.frame(DT); } };
function autopilot(i, opts = {}) {
  const p = G.player; if (!p) return;
  let tgt = G.boss && !G.boss.dead ? G.boss : null;
  if (G.siege && !G.siege.done && G.enemies.length) { tgt = G.enemies.reduce((a, e) => (Math.abs(e.cx - p.cx) < Math.abs(a.cx - p.cx) ? e : a)); opts = { stay: true }; }
  if (G.exitPortal && G.exitPortal.r > 50 && !G.exitPortal.end) { const dx = G.exitPortal.x - p.cx; I.set('right', dx > 10); I.set('left', dx < -10); I.set('attack', false); return; }
  if (opts.stay && tgt) { const dx = tgt.cx - p.cx; I.set('right', dx > 40 || (Math.abs(dx) <= 40 && dx > 0 && i % 10 === 0)); I.set('left', dx < -40 || (Math.abs(dx) <= 40 && dx < 0 && i % 10 === 0)); }
  else { I.set('right', !opts.stay && (i % 90) < 80); I.set('left', !!opts.stay && (i % 60) < 20); }
  if (i % 7 === 0) I.set('attack', true); else I.set('attack', false);
  I.set('jump', i % 23 < 2 || (p.hitWall && i % 3 === 0));
  I.set('special', i % 41 === 0); I.set('dash', i % 53 === 0); I.set('blast', i % 97 === 0); I.set('potion', i % 300 === 0);
}
function strong(st, k = 1) { return Object.assign(QM.defaultStats(), st, { lvl: 120, maxHp: 1e9, maxEn: 9999, dmg: Math.round(400 * k), potions: 9 }); }

console.log('1) Zonalar ro‘yxati');
const kinds = {}; let bosses = 0;
for (let z = 1; z <= QM.TOTAL_ZONES; z++) { const inf = QM.zoneInfo(z); kinds[inf.kind] = (kinds[inf.kind] || 0) + 1; if (inf.bossIdx >= 0) bosses++; }
console.log('   ', QM.TOTAL_ZONES, 'zona', JSON.stringify(kinds), '— boss:', bosses, '— boss ro‘yxati:', QM.BOSS_LIST.length);
ok(QM.TOTAL_ZONES >= 400, '400+ zona'); ok(bosses >= 40 && QM.BOSS_LIST.length === bosses, '40+ boss va ro‘yxat mos');
ok(QM.BOSS_LIST[39].name === 'Zulmat lordi' && QM.BOSS_LIST[41].final && QM.BOSS_LIST[20].awaken, 'lord=400, final=420, uyg‘onish=210');

console.log('2) Har bir zonani qurish');
let t0 = Date.now();
for (let z = 1; z <= QM.TOTAL_ZONES; z++) {
  try { const lv = QM.buildLevel(z); ok(lv.spawns.length > 3, z + '-zona: dushman bor'); ok(lv.width > 1900, z + ': kenglik'); }
  catch (e) { ok(false, z + '-zona qurilmadi: ' + e.stack); }
}
console.log('    ', Date.now() - t0, 'ms');

console.log('3) Syujet sahnalari');
G.loadProg();
for (const key of Object.keys(QM.STORY)) {
  let done = false;
  try { G.playStory(key, () => (done = true), true); step(3); let n = 0; while (!done && n++ < 400) { QM.Story.advance(); step(2); } }
  catch (e) { ok(false, key + ': ' + e.stack); }
  ok(done, key + ' sahnasi tugadi');
}

console.log('4) Oddiy va qamal zonalari (avtopilot)');
for (const z of [1, 2, 5, 15, 43, 77, 95, 135, 175, 215, 255, 305, 345, 385, 415]) {
  try {
    G.prog.st = strong({}); G.startZone(z, G.prog.st);
    let n = 0; while (G.state === 'play' && n++ < 30 * 150) { autopilot(n); G.frame(DT); }
    ok(G.state === 'shop', `${z}-zona (${G.lv.info.kind}) yakunlandi [holat: ${G.state}, x=${Math.round(G.player.x)}/${G.lv.width}, ${Math.round(n / 30)}s]`);
  } catch (e) { ok(false, z + ': ' + e.stack); }
}

console.log('5) 42 ta boss jangi');
const seenStates = {};
for (let b = 0; b < QM.BOSS_LIST.length; b++) {
  const z = (b + 1) * 10;
  if (z === 210) continue;
  try {
    G.prog.st = strong({}, 0.5 + b * 0.08); G.startZone(z, G.prog.st);
    const lv = G.lv; G.player.x = lv.arena + 200; G.player.y = 300;
    let n = 0; const st = new Set();
    const real = G.player.st.dmg; G.player.st.dmg = 1; // avval 20 soniya: boss barcha hujumlarini ko'rsatsin
    while (G.state === 'play' && n++ < 30 * 140) {
      if (n === 600) G.player.st.dmg = real;
      autopilot(n, { stay: true });
      if (G.boss && !G.boss.dead) st.add(G.boss.state);
      G.frame(DT);
    }
    st.forEach(s => (seenStates[s] = 1));
    ok(G.state === 'shop' || G.state === 'story', `${z}: ${QM.BOSS_LIST[b].name} yengildi [${G.state}, ${Math.round(n / 30)}s, ${[...st].length} holat]`);
    if (G.state === 'story') { let k = 0; while (G.state === 'story' && k++ < 500) { QM.Story.advance(); step(2); } }
  } catch (e) { ok(false, `${z}-boss: ${e.stack}`); }
}
console.log('    boss holatlari:', Object.keys(seenStates).sort().join(' '));
for (const s of ['ring_w', 'beaming', 'pillar_w', 'dashing', 'clone_w', 'bolt_w', 'tele_in', 'slam', 'charge', 'rain_w', 'summon_w', 'volley_w']) ok(seenStates[s], 'hujum ishladi: ' + s);

console.log('6) Uyg‘onish (210-zona): qudrat 10 → 10 000 000');
try {
  G.prog.stars = {}; for (let z = 1; z < 210; z++) G.prog.stars[z] = 1; QM.calcUnlocked(G.prog);
  ok(G.prog.unlocked === 42 && G.prog.gate === 1, 'dunyo darvozasi: 1 yulduz bilan yopiq (' + G.prog.unlocked + ')');
  for (let z = 1; z < 210; z++) G.prog.stars[z] = 3; QM.calcUnlocked(G.prog);
  ok(G.prog.unlocked === 210, 'yulduzlar yetarli — 210 ochiq (' + G.prog.unlocked + ')');
  G.prog.st = Object.assign(QM.defaultStats(), { lvl: 50, maxHp: 700, dmg: 110, maxEn: 260 }); G.startZone(210, G.prog.st);
  G.player.x = G.lv.arena + 200;
  let n = 0, maxPow = 0, phases = new Set(), destroyed = false;
  while ((G.state === 'play' || G.state === 'dying') && n++ < 30 * 120) {
    autopilot(n, { stay: true }); G.frame(DT);
    if (G.cine) phases.add(G.cine.phase);
    if (G.player) maxPow = Math.max(maxPow, G.player.power);
    if (G.lv && G.lv.destroyT > 0) destroyed = true;
  }
  console.log('    fazalar:', [...phases].join(' → '), '· eng katta qudrat:', QM.fmt(maxPow), '· holat:', G.state);
  ok(maxPow === 10000000, 'qudrat 10 000 000 ga yetdi');
  ok(destroyed, 'zindon vayron bo‘ldi');
  ok(G.state === 'story', 'keyin syujet sahnasi');
  let k = 0; while (G.state === 'story' && k++ < 500) { QM.Story.advance(); step(2); }
  ok(G.state === 'shop', 'natija oynasi ochildi');
  ok(G.prog.unlocked >= 211, '211-zona ochildi');
  ok(G.prog.st.dmg === 110 || G.prog.st.dmg > 110, 'kuch normal holatga qaytdi (' + G.prog.st.dmg + ')');
} catch (e) { ok(false, 'uyg‘onish: ' + e.stack); }

console.log('7) O‘lim va qayta urinish, xarita, do‘kon');
try {
  G.prog.st = QM.defaultStats(); G.startZone(300, G.prog.st);
  let n = 0; while (G.state === 'play' && n++ < 30 * 60) { autopilot(n); G.frame(DT); }
  step(60);
  ok(G.state === 'dead', 'zaif qahramon 300-zonada yiqildi (' + G.state + ')');
  G.retry(); ok(G.state === 'play', 'qayta urinish');
  QM.UI.openMap(G, 0); G.state = 'map'; step(3); ok(true, 'xarita');
} catch (e) { ok(false, '7: ' + e.stack); }

console.log(fails ? `\n${fails} ta XATO` : '\nHammasi joyida ✔');
process.exit(fails ? 1 : 0);
