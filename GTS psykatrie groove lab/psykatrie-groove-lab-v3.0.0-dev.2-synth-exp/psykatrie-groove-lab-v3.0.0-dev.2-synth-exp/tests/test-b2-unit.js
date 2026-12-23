#!/usr/bin/env node
'use strict';
/* v2.2 · B2 — preuve DÉTERMINISTE (horloges simulées) : `node tests/test-b2-unit.js`
   Charge audio.js (v2.1 figé dans tests/ref-v21/, et v2.2) dans un contexte vm avec horloges et sortie MIDI factices.
   B2U-1 : mêmes messages, mêmes horodatages EXACTS qu'en v2.1 (le timing nominal est inchangé) ;
   B2U-2 : jamais confié au port à plus de MIDI_HORIZON_MS ; B2U-3 : ordre à horodatage égal (Note-Off avant Note-On) ;
   B2U-4 : arrêt (sans / avec clear()) : toute note dont le Note-On est parti est refermée ; rien de non-parti ne part ;
   B2U-5 : redémarrage : première note programmée après le dernier horodatage déjà confié.
   LIMITE : modèle logiciel ; le comportement du navigateur, du pilote et de l'interface MIDI réels n'est pas simulé. */
const vm = require('vm'), fs = require('fs'), path = require('path');
let fail = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('ÉCHEC  ' + m); } else console.log('ok     ' + m); };
function load(audioPath) {
  const T = { now: 1000 }, sent = [], out = { send(d, ts) { sent.push({ d: Array.from(d), ts: ts === undefined ? null : ts, at: T.now }); } };
  const ctx = vm.createContext({ performance: { now: () => T.now }, console, Math, window: {}, document: {}, setInterval, clearInterval });
  const eng = fs.readFileSync(path.join(__dirname, '../src/engine.js'), 'utf8').replace(/if\(typeof module[\s\S]*$/, '');
  vm.runInContext(eng, ctx);
  vm.runInContext(fs.readFileSync(audioPath, 'utf8'), ctx);
  vm.runInContext('var __acObj={get currentTime(){return __T.now/1000-0.0;}};', Object.assign(ctx, { __T: T }));
  vm.runInContext('ac=__acObj;', ctx);
  ctx.__out = out; vm.runInContext('midiOut=__out;', ctx);
  return { ctx, T, sent, run: c => vm.runInContext(c, ctx) };
}
const EVENTS = []; for (let i = 0; i < 200; i++) EVENTS.push({ ch: 1 + (i % 3), note: 36 + (i * 7) % 40, vel: 90 + (i % 30), dur: [.25, .5, .9, 1.12, 1.8, 3.2][i % 6] });
function scenario(h, ticksMs, pumpFn) {
  // 200 événements, un toutes les 125 ms ; sched() les programme 120 ms à l'avance, la pompe tourne toutes les 25 ms
  const sd = 0.125;
  let k = 0;
  for (let t = 1000; t < 1000 + 200 * 125 + 400; t += 25) {
    h.T.now = t;
    while (k < EVENTS.length && 1000 + k * 125 - 120 <= t) { const when = (1000 + k * 125) / 1000 - 0; h.ctx.__e = EVENTS[k]; h.ctx.__w = when; h.ctx.__sd = sd; h.run('midiSend(__e,__w,__sd)'); k++; }
    pumpFn(h);
  }
}
const ref = load(path.join(__dirname, 'ref-v21/audio.js')), v22 = load(path.join(__dirname, '../src/audio.js'));
scenario(ref, 0, () => {}); scenario(v22, 0, h => h.run('midiPump()'));
const key = m => m.d.join(',') + '@' + m.ts;
const A = ref.sent.map(key).sort(), B = v22.sent.map(key).sort();
ok(A.length === B.length && A.every((x, i) => x === B[i]), `B2U-1 : ${A.length} messages, mêmes données et mêmes horodatages EXACTS qu'en v2.1 (timing nominal inchangé)`);
const lead = Math.max(...v22.sent.map(m => m.ts - m.at)), leadRef = Math.max(...ref.sent.map(m => m.ts - m.at));
ok(lead <= v22.run('MIDI_HORIZON_MS') && leadRef > 120, `B2U-2 : avance maximale confiée au port : v2.2 = ${lead.toFixed(1)} ms (≤ ${v22.run('MIDI_HORIZON_MS')} ms) ; v2.1 = ${leadRef.toFixed(1)} ms`);
{ // ordre à horodatage égal
  const h = load(path.join(__dirname, '../src/audio.js')); h.T.now = 1000;
  h.ctx.__a = { ch: 1, note: 40, vel: 100, dur: .5 }; h.ctx.__b = { ch: 1, note: 40, vel: 100, dur: .5 };
  h.run('midiSend(__a,1.02,.125);midiSend(__b,1.02+.5*.125,.125);'); h.T.now = 1050; h.run('midiPump()');   // Off de a et On de b tombent au même horodatage
  const same = h.sent.filter(m => m.ts === h.sent.find(x => x.d[0] === 0x80).ts).map(m => m.d[0] & 0xF0);
  ok(same[0] === 0x80 && same.includes(0x90), 'B2U-3 : à horodatage égal, le Note-Off part avant le Note-On');
}
function stopCase(withClear, stopAt) {
  const h = load(path.join(__dirname, '../src/audio.js')); const sent = h.sent; let clears = 0;
  if (withClear) { h.ctx.__out.clear = () => { clears++; sent.push({ clear: true, at: h.T.now }); }; }
  const sd = .125; let k = 0;
  for (let t = 1000; t <= stopAt; t += 25) { h.T.now = t; while (k < EVENTS.length && 1000 + k * 125 - 120 <= t) { h.ctx.__e = EVENTS[k]; h.ctx.__w = (1000 + k * 125) / 1000; h.ctx.__sd = sd; h.run('midiSend(__e,__w,__sd)'); k++; } h.run('midiPump()'); }
  h.T.now = stopAt; const before = sent.length; const queued = h.run('midiQ.length'); h.run('midiStopAll()');
  const after = sent.slice(before), msgs = sent.filter(m => !m.clear);
  // récepteur modèle
  const deliv = m => (m.ts === null || m.ts === 0 || m.ts < m.at) ? m.at : m.ts;
  let list = msgs.map((m, i) => ({ ...m, i, dv: deliv(m) }));
  const clearAt = sent.find(m => m.clear); if (clearAt) list = list.filter(m => !(m.at <= clearAt.at && m.dv > clearAt.at));
  list.sort((a, b) => a.dv - b.dv || a.i - b.i);
  const st = {}; let maxSound = 0, onsAfter = 0, audible = 0;
  for (const m of list) { const s = m.d[0] & 0xF0, key = (m.d[0] & 15) + ':' + m.d[1];
    if (s === 0x90 && m.d[2] > 0) { if (m.dv > stopAt) onsAfter++; st[key] = m.dv; }
    else if (s === 0x80 && st[key] !== undefined) { const on = st[key]; if (m.dv > stopAt) { const d = m.dv - Math.max(on, stopAt); maxSound = Math.max(maxSound, d); if (on > stopAt && m.dv - on > 0) audible++; } delete st[key]; } }
  return { stuck: Object.keys(st).length, maxSound, onsAfter, audible, queued, droppedUnsent: queued, clears };
}
for (const [wc, tag] of [[false, 'sans clear()'], [true, 'avec clear()']]) {
  const r = []; for (const stopAt of [2410, 2437, 2463, 2489, 2512, 2538, 2561, 2590, 2613]) r.push(stopCase(wc, stopAt));
  ok(r.every(x => x.stuck === 0), `B2U-4 [${tag}] : 9 instants d'arrêt, aucune note bloquée dans le modèle`);
  ok(r.every(x => x.maxSound <= 1e-9), `B2U-4b [${tag}] : son après Stop = 0 ms dans le modèle (max ${Math.max(...r.map(x => x.maxSound))} ms) ; Note-On encore délivrés après Stop : ${r.reduce((a, x) => a + x.onsAfter, 0)} ; file logicielle abandonnée : ${r.reduce((a, x) => a + x.queued, 0)} messages jamais partis`);
  if (wc) ok(r.every(x => x.clears === 1), 'B2U-4c : clear() appelé exactement une fois par arrêt');
}
{ // redémarrage après arrêt
  const h = load(path.join(__dirname, '../src/audio.js')); h.T.now = 1000;
  h.ctx.__e = { ch: 1, note: 50, vel: 100, dur: .5 }; h.run('midiSend(__e,1.05,.125);'); h.T.now = 1010; h.run('midiPump();midiStopAll();');
  const last = h.run('midiLastTs'); ok(last > 1010 && last <= 1010 + 60, `B2U-5 : dernier horodatage confié au port mémorisé (${(last - 1010).toFixed(0)} ms après l'arrêt, ≤ horizon) ; startPlay programme après lui (+5 ms)`);
}
{ // B2U-6 : changement de sortie MIDI en cours de lecture (même séquence que ui2.js : midiStopAll() puis midiOut = nouvelle sortie)
  const h = load(path.join(__dirname, '../src/audio.js')), A = h.sent, Bsent = [], outB = { send(d, ts) { Bsent.push({ d: Array.from(d), ts: ts === undefined ? null : ts, at: h.T.now }); } };
  const sd = .125; let k = 0, switchAt = 2037, queuedAtSwitch = 0, lostOns = 0;
  for (let t = 1000; t <= 3000; t += 25) {
    h.T.now = t;
    if (t >= switchAt && !h.ctx.__sw) { h.ctx.__sw = 1; h.T.now = switchAt; queuedAtSwitch = h.run('midiQ.length'); lostOns = h.run('midiQ.filter(m=>m.k===1&&!m.led.onSent).length'); h.run('midiStopAll()'); h.ctx.__outB = outB; h.run('midiOut=__outB'); h.T.now = t; }
    while (k < EVENTS.length && 1000 + k * 125 - 120 <= t) { h.ctx.__e = EVENTS[k]; h.ctx.__w = (1000 + k * 125) / 1000; h.ctx.__sd = sd; h.run('midiSend(__e,__w,__sd)'); k++; }
    h.run('midiPump()');
  }
  const afterOnA = A.filter(m => m.at > switchAt && (m.d[0] & 0xF0) === 0x90).length;
  const state = {}; for (const m of A) { const s = m.d[0] & 0xF0, key = (m.d[0] & 15) + ':' + m.d[1]; if (s === 0x90 && m.d[2] > 0) state[key] = 1; else if (s === 0x80) delete state[key]; else if (s === 0xB0 && m.d[1] === 123) for (const q of Object.keys(state)) if (q.startsWith((m.d[0] & 15) + ':')) delete state[q]; }
  const cc123A = A.filter(m => (m.d[0] & 0xF0) === 0xB0 && m.d[1] === 123).length;
  let strayOffB = 0; { const on = {}; for (const m of Bsent.slice().sort((x, y) => x.ts - y.ts)) { const s = m.d[0] & 0xF0, key = (m.d[0] & 15) + ':' + m.d[1]; if (s === 0x90 && m.d[2] > 0) on[key] = (on[key] || 0) + 1; else if (s === 0x80) { if (!on[key]) strayOffB++; else on[key]--; } } }
  ok(afterOnA === 0 && Object.keys(state).length === 0 && cc123A === 16, `B2U-6a : changement de sortie : l'ancienne sortie ne reçoit plus aucun Note-On après le changement, est refermée (CC123 ×16, aucune note bloquée dans le modèle)`);
  ok(Bsent.length > 0 && Bsent.every(m => m.at >= switchAt) && strayOffB === 0, `B2U-6b : la nouvelle sortie ne reçoit que des messages postérieurs au changement, sans Note-Off orphelin`);
  console.log(`mesure B2U-6 : à l'instant du changement, ${queuedAtSwitch} messages étaient dans la file logicielle dont ${lostOns} Note-On jamais partis ; ils sont ABANDONNÉS (ni l'ancienne ni la nouvelle sortie ne les reçoit) : trou possible de quelques notes sur la nouvelle sortie (jusqu'à ~120 ms de programmation). Limite documentée, pas de correction en v2.2.`);
}
console.log(fail ? fail + ' échec(s) sur ' + n : 'tout est vert (' + n + ')'); process.exit(fail ? 1 : 0);
