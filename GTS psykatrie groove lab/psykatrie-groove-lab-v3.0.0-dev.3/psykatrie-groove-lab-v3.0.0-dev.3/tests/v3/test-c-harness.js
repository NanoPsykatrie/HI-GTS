#!/usr/bin/env node
'use strict';
/* Test de l'ANALYSEUR MIDI (tools/c-reel/analyseur-midi.html) — niveau S (simulation) : vérifie les CALCULS et le branchement de l'outil,
   avec des données synthétiques et un faux Web MIDI. Ne prouve rien sur Chrome réel ni sur le matériel : l'outil sert justement à le mesurer.
   `NODE_PATH=$(npm root -g) node tests/v3/test-c-harness.js` */
const { chromium } = require('playwright'); const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../../tools/c-reel/analyseur-midi.html');
let fail = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log('ÉCHEC  ' + m); } else console.log('ok     ' + m); };
const near = (a, b, tol) => typeof a === 'number' && Math.abs(a - b) <= tol;
const FAKE = () => {
  window.__t = { outs: {}, ins: {}, cleared: false, clearWorks: true };
  const mkIn = n => ({ id: 'i-' + n, name: n, manufacturer: 'Fake', state: 'connected', connection: 'closed', type: 'input', onmidimessage: null, emit(d, t) { if (this.onmidimessage) this.onmidimessage({ data: new Uint8Array(d), timeStamp: t === undefined ? performance.now() : t }); } });
  const loopIn = mkIn('Loop In'); window.__t.ins['Loop In'] = loopIn;
  const mkOut = n => ({ id: 'o-' + n, name: n, manufacturer: 'Fake', state: 'connected', connection: 'closed', type: 'output', sent: [], pend: [],
    send(d, ts) { this.sent.push({ d: Array.from(d), ts }); const delay = ts === undefined ? 0 : Math.max(0, ts - performance.now()); const p = { alive: true }; this.pend.push(p);
      if (d[0] >= 0x80 && d[0] < 0xF0) setTimeout(() => { if (p.alive) loopIn.emit(d, ts === undefined ? performance.now() : ts); }, delay); },
    clear() { window.__t.cleared = true; if (window.__t.clearWorks) this.pend.forEach(p => { p.alive = false; }); } });
  const out = mkOut('Loop Out'); window.__t.outs['Loop Out'] = out;
  const acc = { inputs: new Map([[loopIn.id, loopIn]]), outputs: new Map([[out.id, out]]), onstatechange: null }; window.__t.acc = acc;
  navigator.requestMIDIAccess = async () => acc;
};
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext()).newPage(), errs = []; await p.addInitScript(FAKE);
  p.on('pageerror', e => errs.push(String(e))); await p.goto(URL); const ev = (f, a) => p.evaluate(f, a);

  console.log('== Calculs (données synthétiques)');
  const R1 = await ev(() => { const iv = 60000 / 140 / 24, m = [{ t: 1000, d: [0xFA] }]; for (let k = 0; k < 2400; k++) m.push({ t: 1000 + k * iv * 1.0001, d: [0xF8] }); m.push({ t: 1000 + 2400 * iv, d: [0xFC] }); return ANA.analyze(m, { bpm: 140 }); });
  ok(near(R1.clock.ppmVsNominal, 100, 1) && near(R1.clock.bpmMeasured, 140 / 1.0001, .001), 'dérive de +100 ppm retrouvée : ' + R1.clock.ppmVsNominal.toFixed(2) + ' ppm ; tempo ' + R1.clock.bpmMeasured.toFixed(4));
  ok(R1.clock.bursts === 0 && R1.clock.holes === 0 && R1.clock.residualMaxMs < 1e-6 && R1.clockBeforeFirstStart === null, 'horloge parfaite : 0 rafale, 0 trou, résidu nul');
  const R2 = await ev(() => { const iv = 60000 / 140 / 24, m = []; for (let k = 0; k < 2400; k++) m.push({ t: 1000 + k * iv + 0.3 * Math.sin(k), d: [0xF8] }); return ANA.analyze(m, {}); });
  ok(near(R2.clock.residualMaxMs, 0.3, .02) && near(R2.clock.bpmMeasured, 140, .01), 'gigue ±0,3 ms retrouvée (résidu max ' + R2.clock.residualMaxMs.toFixed(3) + ' ms)');
  const R3 = await ev(() => { const iv = 60000 / 140 / 24, m = []; for (let k = 0; k < 600; k++) { if (k >= 300 && k < 305) continue; m.push({ t: 1000 + k * iv, d: [0xF8] }); if (k === 100) m.push({ t: 1000 + k * iv + .2, d: [0xF8] }); } return ANA.analyze(m, {}); });
  ok(R3.clock.holes === 1 && R3.clock.bursts === 1, 'un trou de 5 impulsions et une rafale détectés (trous ' + R3.clock.holes + ', rafales ' + R3.clock.bursts + ')');
  const R4 = await ev(() => { const m = [{ t: 0, d: [0xF8] }, { t: 10, d: [0xFA] }, { t: 100, d: [0x90, 60, 100] }, { t: 200, d: [0x80, 60, 0] }, { t: 300, d: [0x91, 64, 90] }, { t: 1000, d: [0xFC] }, { t: 1030, d: [0x90, 62, 90] }, { t: 1100, d: [0x92, 40, 90] }, { t: 1100, d: [0x82, 40, 0] }, { t: 1200, d: [0x83, 11, 0] }]; return ANA.analyze(m, {}); });
  ok(R4.clockBeforeFirstStart === 1, 'impulsion avant le premier Start comptée');
  ok(R4.notes.stopsWithHeldNotes === 1 && R4.notes.stops[0].held.sort().join() === '0:62,1:64', 'après Stop : notes tenues 300 ms plus tard détectées (' + R4.notes.stops[0].held + ')');
  ok(R4.notes.noteOnAfterStop === 2 && R4.notes.offWithoutOn === 1 && R4.notes.heldAtEnd.sort().join() === '0:62,1:64', 'Note-On après Stop : 2 ; Note-Off orphelin : 1 ; tenues à la fin : ' + R4.notes.heldAtEnd);
  const R5 = await ev(() => ANA.analyze([{ t: 1040, d: [0x90, 60, 100] }, { t: 1040, d: [0x80, 60, 0] }, { t: 1000, d: [0xFC] }], {}));
  ok(R5.notes.stopsWithHeldNotes === 0 && R5.notes.heldAtEnd.length === 0, 'Note-On + Note-Off de même horodatage, dans cet ordre d\'arrivée : rien de tenu');
  const R6 = await ev(() => { const m = []; for (let k = 0; k < 50; k++) { m.push({ t: 1000 + k * 100 + 12, d: [0x90, 36, 100] }); m.push({ t: 1000 + k * 100 + 100, d: [0x80, 36, 0] }); } return ANA.analyze(m, { grid: { t0: 1000, stepMs: 100 } }); });
  ok(near(R6.phaseVsGrid.offsetMs.p50, 12, 1e-6) && R6.phaseVsGrid.offsetMs.sd < 1e-6, 'phase : Note-On à +12 ms de la grille → médiane 12 ms, σ 0');
  const R7 = await ev(() => ANA.analyze([{ t: 1088, d: [0x90, 36, 100] }, { t: 1195, d: [0x90, 36, 100] }], { grid: { t0: 1000, stepMs: 100 } }));
  ok(near(R7.phaseVsGrid.offsetMs.min, -12, 1e-9) && near(R7.phaseVsGrid.offsetMs.max, -5, 1e-9), 'phase : une note en avance est ramenée dans ]−pas/2 ; +pas/2] (+88 ms → −12 ms, +95 ms → −5 ms ; obtenu ' + R7.phaseVsGrid.offsetMs.min + ' / ' + R7.phaseVsGrid.offsetMs.max + ')');

  console.log('== Interface (faux Web MIDI)');
  await p.locator('#bAcc').click(); await p.waitForTimeout(100);
  ok(await ev(() => document.querySelectorAll('#tPorts tbody tr').length === 2 && /clear\(\) (EXISTE|ABSENT)/.test(document.getElementById('accState').textContent)), 'C1 : accès accordé, 2 ports listés, existence de clear() affichée');
  await ev(() => { __t.acc.onstatechange({ port: { type: 'output', name: 'Loop Out', state: 'disconnected', connection: 'closed' } }); });
  ok(await ev(() => /statechange output « Loop Out » → disconnected/.test(document.getElementById('stLog').textContent)), 'C1 : un branchement/débranchement est journalisé avec son heure');
  await p.locator('#nomBpm').fill('120'); await p.locator('#bRec').click();
  await ev(() => { const i = __t.ins['Loop In'], iv = 60000 / 120 / 24, t0 = performance.now(); i.emit([0xFA], t0); for (let k = 0; k < 96; k++) i.emit([0xF8], t0 + k * iv); i.emit([0x90, 36, 100], t0 + 5); i.emit([0xFC], t0 + 96 * iv); });
  await p.locator('#bStop').click(); await p.locator('#bAna').click();
  const txt = await p.locator('#anaOut').textContent();
  ok(/impulsions 96/.test(txt) && /tempo mesuré \(régression\) 120\.000 BPM/.test(txt) && /ppm/.test(txt) && /NOTE BLOQUÉE/.test(txt), 'C2/C4 : l\'enregistrement analysé affiche 96 impulsions, 120,000 BPM, l\'écart en ppm et signale la note tenue après Stop');
  await p.locator('#bClr').click();
  await ev(() => { __t.outs['Loop Out'].sent.length = 0; }); await p.locator('#genBpm').fill('140'); await p.locator('#gStart').click(); await p.waitForTimeout(700);
  const g1 = await ev(() => __t.outs['Loop Out'].sent.slice()); const f8 = g1.filter(x => x.d[0] === 0xF8), t0 = await ev(() => st.grid.t0), iv = 60000 / 140 / 24;
  ok(g1[0].d[0] === 0xFA && f8.length >= 20 && f8.every((x, k) => near(x.ts, t0 + k * iv, 1e-6)), 'générateur : Start en premier, ' + f8.length + ' impulsions exactement sur la grille de ' + iv.toFixed(4) + ' ms');
  await p.locator('#lossMs').fill('300'); await p.locator('#gLoss').click(); await p.waitForTimeout(900);
  const f8b = (await ev(() => __t.outs['Loop Out'].sent)).filter(x => x.d[0] === 0xF8); const gaps = f8b.slice(1).map((x, i) => x.ts - f8b[i].ts), big = Math.max(...gaps);
  ok(near(big, 300 + iv, iv + 1) && f8b.every(x => near((x.ts - t0) / iv, Math.round((x.ts - t0) / iv), 1e-6)), 'coupure de 300 ms : trou de ' + big.toFixed(1) + ' ms et les impulsions reprennent SUR la même grille (le maître simulé garde son temps)');
  await p.locator('#gStop').click(); ok((await ev(() => __t.outs['Loop Out'].sent.at(-1).d[0])) === 0xFC, 'générateur : Stop (FC) envoyé');

  console.log('== C7 clear()');
  await p.locator('#selIn').selectOption({ index: 0 }); await ev(() => { __t.cleared = false; __t.clearWorks = true; }); await p.locator('#bRec').click();
  await p.locator('#bClear').click(); await p.waitForTimeout(2900);
  let t1 = await p.locator('#clearOut').textContent(); ok(/existe/.test(t1) && /NON reçu/.test(t1) && await ev(() => __t.cleared), 'clear() qui annule : le Note-On futur n\'est pas reçu → « NON reçu »');
  await p.locator('#bClr').click(); await p.locator('#bRec').click(); await ev(() => { __t.clearWorks = false; });
  await p.locator('#bClear').click(); await p.waitForTimeout(2900);
  t1 = await p.locator('#clearOut').textContent(); ok(/REÇU malgré clear/.test(t1), 'clear() sans effet : « REÇU malgré clear() »');

  console.log('== Rapport');
  await p.locator('#note').fill('essai de simulation'); await p.locator('#bRep').click(); await p.waitForTimeout(200);
  const rep = await ev(() => window.__lastReport);
  ok(rep && rep.note === 'essai de simulation' && rep.ports.sorties.length === 1 && rep.testClear && 'clearExiste' in rep && /simulation/.test(rep.niveau) && !errs.length, 'rapport JSON complet (ports, test clear, grille, analyse), mention du niveau ; erreurs JS : ' + (errs.length ? errs.join(' | ') : 'aucune'));
  await b.close(); console.log(fail ? 'ÉCHEC : ' + fail + ' sur ' + n : 'tout est vert (' + n + ')'); process.exit(fail ? 1 : 0);
})();
