#!/usr/bin/env node
'use strict';
/* v2.2 · B2 — file MIDI logicielle et arrêt : `NODE_PATH=$(npm root -g) node tests/test-browser-b2.js [index.html]`
   Chromium + sortie MIDI SIMULÉE (journal des send()) + MODÈLE de récepteur (livraison à l'horodatage ; passé/0 = tout de suite ;
   horodatages égaux dans l'ordre d'appel ; clear() abandonne ce qui est envoyé mais pas encore livré).
   ⚠ LIMITES (à lire) : ce test ne prouve PAS que Stop est instantané sur du vrai matériel. Il mesure (a) l'horizon d'envoi, (b) l'identité du
   timing nominal, (c) les notes qui restent allumées après Stop DANS LE MODÈLE, (d) le nombre de Note-On encore délivrés après Stop
   (risque résiduel). Le comportement réel de clear(), du pilote et de l'interface MIDI doit être mesuré sur matériel (page de diagnostic).
   Ordre de livraison entre horodatages différents : supposé chronologique (la spécification ne le garantit pas). */
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '..', process.argv[2] || 'index.html');
const HORIZON = 60, REF = !!process.argv[2];
let fail = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('ÉCHEC  ' + m); } else console.log('ok     ' + m); };
const info = m => console.log('mesure ' + m);
function model(log) {
  const msgs = []; let clears = [];
  log.forEach((x, i) => { if (x.k === 'clear') clears.push(x.at); else if (x.k === 'm') msgs.push({ ...x, i, deliv: (x.ts === null || x.ts === 0 || x.ts < x.at) ? x.at : x.ts }); });
  const kept = msgs.filter(m => !clears.some(c => m.at <= c && m.deliv > c));
  kept.sort((a, b) => a.deliv - b.deliv || a.i - b.i);
  return { kept, dropped: msgs.length - kept.length, msgs };
}
function analyse(log) {
  const { kept, dropped } = model(log), stop = log.filter(x => x.k === 'stop').map(x => x.at), res = [];
  const state = {}; const iv = [];
  for (const m of kept) {
    const s = m.d[0] & 0xF0, key = (m.d[0] & 15) + ':' + m.d[1];
    if (s === 0x90 && m.d[2] > 0) { if (state[key] === undefined) state[key] = m.deliv; else iv.push({ key, on: state[key], off: Infinity, x: 'double' }); state[key] = m.deliv; }
    else if (s === 0x80 || (s === 0x90 && m.d[2] === 0)) { if (state[key] !== undefined) { iv.push({ key, on: state[key], off: m.deliv }); delete state[key]; } }
    else if (s === 0xB0 && m.d[1] === 123) { for (const k of Object.keys(state)) if (k.startsWith((m.d[0] & 15) + ':')) { iv.push({ key: k, on: state[k], off: m.deliv, x: 'cc123' }); delete state[k]; } }
  }
  for (const k of Object.keys(state)) iv.push({ key: k, on: state[k], off: Infinity });
  return { kept, iv, stop };
}
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const run = async (withClear, f) => {
    const ctx = await b.newContext(), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(wc => { window.__log = []; let seq = 0; const out = { name: 'MOCK', send(d, ts) { window.__log.push({ k: 'm', d: Array.from(d), ts: ts === undefined ? null : ts, at: performance.now(), q: seq++ }); } };
      if (wc) out.clear = () => window.__log.push({ k: 'clear', at: performance.now() });
      navigator.requestMIDIAccess = async () => ({ outputs: new Map([['m', out]]) }); }, withClear);
    await p.goto(URL); await p.waitForTimeout(300); await p.click('#midiBtn'); await p.waitForTimeout(150);
    await p.evaluate(() => { S.evo.on = 0; S.swing = 54; });
    const r = await f(p); r.errs = errs; await ctx.close(); return r;
  };
  const play = (p, ms) => p.evaluate(() => { togglePlay(); }).then(() => p.waitForTimeout(ms));
  const stop = p => p.evaluate(() => { window.__log.push({ k: 'stop', at: performance.now() }); togglePlay(); });
  // (a)(b) régime établi : 2,6 s de lecture sans arrêt
  const steady = async (wc) => run(wc, async p => { await play(p, 2600); await stop(p); await p.waitForTimeout(400); return { log: await p.evaluate(() => window.__log) }; });
  const s1 = await steady(false);
  const mm = s1.log.filter(x => x.k === 'm' && x.ts !== null && x.ts !== 0 && !(x.d[0] === 0xB0));
  const lead = Math.max(...mm.map(x => x.ts - x.at)), late = Math.max(0, ...mm.map(x => x.at - x.ts));
  info(`horizon d'envoi observé : ${lead.toFixed(1)} ms (consigne v2.2 ≤ ${HORIZON} ms) ; retard maximal d'envoi : ${late.toFixed(1)} ms`);
  ok(lead <= HORIZON + 2, `B2-2 : aucun message n'est confié au port plus de ${HORIZON} ms à l'avance (observé ${lead.toFixed(1)} ms)`);
  // (b) identité du timing nominal v2.1 / v2.2 : référence = tests/ref-v21 index figé (chemin donné à part)
  const norm = arr => { const on = arr.filter(x => x.d[0] >= 0x90 && x.d[0] <= 0x9F && x.d[2] > 0); const t0 = Math.min(...on.map(x => x.ts)); return arr.filter(x => x.ts - t0 < 2200).map(x => ({ d: x.d.join(','), t: x.ts - t0 })).sort((a, b) => a.t - b.t || a.d.localeCompare(b.d)); };
  const tmp = require('os').tmpdir(), fs = require('fs');
  const save = (name, arr) => fs.writeFileSync(path.join(tmp, 'b2-steady-' + name + '.json'), JSON.stringify(norm(arr)));
  const cmp = (A, B) => { const g = a => { const m = {}; a.forEach(x => (m[x.d] = m[x.d] || []).push(x.t)); Object.values(m).forEach(v => v.sort((x, y) => x - y)); return m; };
    const GA = g(A), GB = g(B); let worst = 0, mism = 0; const keys = new Set([...Object.keys(GA), ...Object.keys(GB)]);
    for (const k of keys) { const a = GA[k] || [], bb = GB[k] || []; if (a.length !== bb.length) { mism += Math.abs(a.length - bb.length); continue; } a.forEach((t, i) => { worst = Math.max(worst, Math.abs(t - bb[i])); }); }
    return { worst, mism, na: A.length, nb: B.length }; };
  if (!REF) save('v22', mm);
  if (REF) { save('ref', mm); const s2 = await steady(false); save('ref2', s2.log.filter(x => x.k === 'm' && x.ts !== null && x.ts !== 0 && x.d[0] !== 0xB0));
    const nz = cmp(JSON.parse(fs.readFileSync(path.join(tmp, 'b2-steady-ref.json'))), JSON.parse(fs.readFileSync(path.join(tmp, 'b2-steady-ref2.json'))));
    info(`bruit de référence v2.1 contre lui-même (deux exécutions) : écart maximal ${nz.worst.toFixed(2)} ms, ${nz.mism} différence(s) de contenu`); }
  else if (fs.existsSync(path.join(tmp, 'b2-steady-ref.json'))) {
    const A = norm(mm), B = JSON.parse(fs.readFileSync(path.join(tmp, 'b2-steady-ref.json'), 'utf8')), nz = fs.existsSync(path.join(tmp, 'b2-steady-ref2.json')) ? cmp(B, JSON.parse(fs.readFileSync(path.join(tmp, 'b2-steady-ref2.json'), 'utf8'))) : { worst: 0 };
    const c = cmp(A, B);
    ok(c.na === c.nb && c.mism === 0, `B2-1 : régime établi, navigateur : mêmes ${c.na} messages que la v2.1 (${c.nb}), ${c.mism} différence(s) de contenu`);
    info(`B2-1b : écart d'horodatage maximal v2.2 / v2.1 = ${c.worst.toFixed(2)} ms ; bruit v2.1 contre lui-même = ${nz.worst.toFixed(2)} ms sur cette exécution (mesuré de 0,6 à 12,5 ms selon les lancements). Ce bruit (0 à ~12 ms selon la phase entre l'horloge audio et performance.now) existe aussi en v2.1 : la formule d'horodatage est identique ; l'identité EXACTE est prouvée de façon déterministe par tests/test-b2-unit.js`);
  } else info("B2-1 (identité du timing avec la v2.1) : lancer d'abord ce test sur la référence (argument = chemin de son index.html), puis sans argument sur v2.2");
  if (process.env.STEADY_ONLY) { await b.close(); process.exit(0); }
  // (c)(d) arrêt
  const results = {};
  for (const wc of [false, true]) {
    const tag = wc ? 'avec clear()' : 'sans clear()'; let stuck = 0, maxAfter = 0, sumOn = 0, runs = 0, maxLate = 0, onsAfter = 0, onsAfterAudible = 0, clearCalls = 0;
    for (const style of ['core', 'acid']) for (const wait of [1310, 1377, 1451, 1529, 1603, 1747]) {
      const r = await run(wc, async p => { await p.selectOption('#style', style); await p.evaluate(() => { S.evo.on = 0; S.swing = 54; }); await play(p, wait); await stop(p); await p.waitForTimeout(900); return { log: await p.evaluate(() => window.__log) }; });
      const a = analyse(r.log), st = a.stop[0]; runs++; clearCalls += r.log.filter(x => x.k === 'clear').length;
      stuck += a.iv.filter(v => v.off === Infinity).length;
      for (const v of a.iv) { if (v.off === Infinity) continue; const after = Math.max(0, v.off - Math.max(v.on, st)); if (v.off > st) maxAfter = Math.max(maxAfter, after); }
      for (const v of a.iv) if (v.on > st + 1) { onsAfter++; if (v.off - v.on > 1) onsAfterAudible++; }
      if (r.errs.length) { console.log('erreur page', r.errs[0]); fail++; }
    }
    results[tag] = { stuck, maxAfter, onsAfter, onsAfterAudible, clearCalls, runs };
    info(`arrêt ${tag} (${runs} essais, modèle) : notes bloquées=${stuck} ; son maximal après Stop=${maxAfter.toFixed(0)} ms ; Note-On délivrés après Stop=${onsAfter} dont audibles (durée > 1 ms)=${onsAfterAudible}`);
  }
  for (const [tag, r] of Object.entries(results)) {
    ok(r.stuck === 0, `B2-3 [${tag}] : aucune note bloquée après Stop (modèle)`);
    ok(r.maxAfter <= 40, `B2-4 [${tag}] : durée maximale de son après Stop ≤ 40 ms dans le modèle (observé ${r.maxAfter.toFixed(0)} ms)`);
  }
  ok(results['avec clear()'].clearCalls > 0 && results['sans clear()'].clearCalls === 0, `B2-5 : le Stop V2 seul préserve clear() quand disponible et fonctionne sans clear() sinon (observés ${results['avec clear()'].clearCalls} / ${results['sans clear()'].clearCalls})`);
  // redémarrage après arrêt
  {
    let bad = 0, worst = 1e9;
    for (const dt of [0, 25, 60, 120]) {
      const r = await run(false, async p => { await play(p, 1530); await stop(p); if (dt) await p.waitForTimeout(dt); await play(p, 900); await stop(p); await p.waitForTimeout(500); return { log: await p.evaluate(() => window.__log) }; });
      const a = analyse(r.log); bad += a.iv.filter(v => v.off === Infinity).length;
      const stops = a.stop, mm2 = a.kept.filter(m => (m.d[0] & 0xF0) === 0x90 && m.d[2] > 0 && m.deliv > stops[0] + 1);
      const second = mm2.filter(m => m.at > stops[0] + 1); if (second.length) worst = Math.min(worst, second[0].deliv - stops[0]);
    }
    ok(bad === 0, 'B2-6 : arrêt puis redémarrage après 0/25/60/120 ms : aucune note bloquée dans le modèle');
  }
  // robustesse : blocage du fil principal
  {
    const out = {};
    for (const blockMs of [40, 100]) {
      const r = await run(false, async p => { await play(p, 1200); await p.evaluate(ms => { const t = performance.now(); while (performance.now() - t < ms); }, blockMs); await p.waitForTimeout(900); await stop(p); await p.waitForTimeout(400); return { log: await p.evaluate(() => window.__log) }; });
      const mm3 = r.log.filter(x => x.k === 'm' && x.ts !== null && x.ts !== 0 && x.d[0] !== 0xB0); const late3 = Math.max(0, ...mm3.map(x => x.at - x.ts));
      const a = analyse(r.log); out[blockMs] = { late: late3, stuck: a.iv.filter(v => v.off === Infinity).length };
    }
    info(`blocage du fil principal : retard d'envoi maximal ${out[40].late.toFixed(0)} ms (blocage 40 ms) ; ${out[100].late.toFixed(0)} ms (blocage 100 ms) — l'horizon réduit la marge face à un onglet ralenti (compromis D2)`);
    ok(out[40].stuck === 0 && out[100].stuck === 0, 'B2-7 : un blocage du fil principal (40 / 100 ms) ne perd aucun message de fin de note (aucune note bloquée)');
  }
  await b.close();
  console.log(fail ? fail + ' échec(s) sur ' + n : 'tout est vert (' + n + ')'); process.exit(fail ? 1 : 0);
})();
