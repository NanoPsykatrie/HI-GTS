#!/usr/bin/env node
'use strict';
/* HIGTS — test navigateur (Chromium headless, file://) : section GHI, bascule OFF/ON/comportements PENDANT la lecture, secours sans AudioWorklet. Niveau S ; aucune écoute. */
const { chromium } = require('playwright'), path = require('path'); const URL = 'file://' + path.resolve(__dirname, '../..', 'index.html');
let fail = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log('ÉCHEC  ' + m); } else console.log('ok     ' + m); };
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), p = await (await b.newContext({ viewport: { width: 1100, height: 900 } })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/fonts\.|ERR_|Failed to load/.test(m.text())) errs.push(m.text()); });
  await p.goto(URL); await p.waitForTimeout(300); const ev = f => p.evaluate(f);
  const meas = async ms => { let mx = 0; const t0 = Date.now(); while (Date.now() - t0 < ms) { mx = Math.max(mx, await ev(() => { const a = new Float32Array(2048); window.__an.getFloatTimeDomainData(a); let s = 0; for (const v of a) s += v * v; return Math.sqrt(s / a.length); })); await p.waitForTimeout(30); } return mx; };
  console.log('== Section GHI');
  ok(await ev(() => ['ghiOn', 'ghiBeh', 'ghiRoot', 'ghiSt', 'ghiAmt', 'ghiBpc', 'ghiCmp', 'ghiCv', 'ghiState'].every(i => !!document.getElementById(i))), 'section GHI présente (marche/arrêt, comportement, tonique, structure, intensité, mesures/accord, comparer, état)');
  ok(await ev(() => document.title.startsWith('HIGTS') && !GTS3.ghi.get().on), 'titre HIGTS ; GHI OFF au démarrage');
  ok(/GHI OFF/.test(await p.textContent('#ghiState')), 'état affiché : « GHI OFF : génération actuelle de GTS »');
  await ev(() => { initAudio(); window.__an = ac.createAnalyser(); window.__an.fftSize = 2048; bus.connect(window.__an); return ac.resume(); });
  await ev(() => { S.bpm = 150; startPlay(); }); const off = await meas(1500); ok(off > 0.02, `lecture GHI OFF : signal (${off.toFixed(3)})`);
  await p.check('#ghiOn'); await p.waitForTimeout(300); ok(await ev(() => GTS3.ghi.get().on === true), 'GHI ON activé PENDANT la lecture (sans redémarrage)');
  ok(await ev(() => playing === true), 'le séquenceur continue de jouer'); const on = await meas(1500); ok(on > 0.02, `lecture GHI ON : signal (${on.toFixed(3)})`);
  for (const beh of ['TENSION', 'TRANSFORM', 'EXPLORE', 'STABLE']) { await p.selectOption('#ghiBeh', beh); await p.fill('#ghiAmt', '85'); await p.dispatchEvent('#ghiAmt', 'input'); const m = await meas(700); ok(m > 0.02 && await ev(() => playing), `bascule vers ${beh} en lecture : le séquenceur continue (signal ${m.toFixed(3)})`); }
  ok(/mesure \d+/.test(await p.textContent('#ghiState')), 'l\'état harmonique courant (région, accord, mesure) s\'affiche pendant la lecture');
  await p.click('#ghiCmp'); const cmp = await p.textContent('#ghiRes'); ok(/rythme identique : oui/.test(cmp) && /notes Acid\/Lead modifiées/.test(cmp), 'Comparer OFF/ON : ' + cmp.slice(0, 90));
  await p.uncheck('#ghiOn'); await p.waitForTimeout(200); ok(await ev(() => playing && !GTS3.ghi.get().on), 'GHI OFF de nouveau en cours de lecture'); await ev(() => stopPlay());
  console.log('== Synthé expérimental : secours sans AudioWorklet');
  const p2 = await (await b.newContext()).newPage(); p2.on('pageerror', e => errs.push(String(e))); await p2.goto(URL);
  await p2.evaluate(() => { document.getElementById('s5mode').closest('details').open = true; initAudio(); Object.defineProperty(ac, 'audioWorklet', { value: undefined }); window.__an = ac.createAnalyser(); bus.connect(window.__an); return ac.resume(); });
  await p2.selectOption('#s5mode', 'enh'); await p2.waitForFunction(() => S5.state === 'ready' || S5.state === 'failed', null, { timeout: 8000 });
  ok(await p2.evaluate(() => S5.state === 'ready' && S5.fallback === true), 'AudioWorklet absent : bascule sur le ScriptProcessor (secours), état « ready »'); ok(/secours/.test(await p2.textContent('#s5msg')), 'message d\'état visible : ' + (await p2.textContent('#s5msg')).slice(0, 70));
  await p2.click('#s5test'); let mx = 0; const t0 = Date.now(); while (Date.now() - t0 < 1600) { mx = Math.max(mx, await p2.evaluate(() => { const a = new Float32Array(2048); window.__an.getFloatTimeDomainData(a); let s = 0; for (const v of a) s += v * v; return Math.sqrt(s / a.length); })); await p2.waitForTimeout(30); }
  ok(mx > 0.01, `bouton Tester en mode de secours : son sur le bus (${mx.toFixed(3)})`);
  console.log('== Erreurs JS'); ok(errs.length === 0, 'erreurs JS : ' + (errs.length ? errs.join(' | ') : 'aucune'));
  await b.close(); console.log(fail ? fail + ' échec(s) sur ' + n : 'tout est vert (' + n + ')'); process.exit(fail ? 1 : 0);
})();
