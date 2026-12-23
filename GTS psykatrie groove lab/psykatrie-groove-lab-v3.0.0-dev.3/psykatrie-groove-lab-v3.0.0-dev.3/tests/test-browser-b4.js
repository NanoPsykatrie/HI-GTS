#!/usr/bin/env node
'use strict';
/* v2.2 · B4 — tests navigateur (Playwright, Chromium) : `NODE_PATH=$(npm root -g) node tests/test-browser-b4.js [index.html]`
   Démarrage tolérant sur localStorage corrompu / nocif, sauvegarde pgl1.corrupt (jamais écrasée), import refusé = état intact,
   import assaini = note visible, projet valide restauré tel quel. LIMITE : Chromium headless ; pas de test sur Firefox/Safari. */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const URL = 'file://' + path.resolve(__dirname, '..', process.argv[2] || 'index.html');
let fail = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('ÉCHEC  ' + m); } else console.log('ok     ' + m); };
(async () => {
  const b = await chromium.launch(), good = await (async () => { const p = await b.newPage(); await p.goto(URL); const g = await p.evaluate(() => JSON.stringify(newState())); await p.close(); return JSON.parse(g); })();
  const mut = f => { const o = JSON.parse(JSON.stringify(good)); f(o); return JSON.stringify(o); };
  const START = [
    ['tronqué', '{"v":2,"tracks":[', 'corrupt'],
    ['pas null', mut(o => o.tracks[4].steps[0] = null), 'corrupt'],
    ['len 7', mut(o => { o.tracks[4].len = 7; o.tracks[4].steps = o.tracks[4].steps.slice(0, 7); }), 'corrupt'],
    ['notes absentes', mut(o => { delete o.tracks[0].notes; }), 'corrupt'],
    ['style constructor', mut(o => o.style = 'constructor'), 'corrupt'],
    ['bpm/swing texte', mut(o => { o.bpm = 'abc'; o.swing = 'x'; }), 'clamp'],
    ['evo vide', mut(o => o.evo = {}), 'clamp'],
    ['canal 99', mut(o => o.tracks[0].ch = 99), 'clamp'],
    ['valide', JSON.stringify(good), 'same'],
  ];
  for (const [name, val, kind] of START) {
    const ctx = await b.newContext(), p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(([v]) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('pgl1', v); sessionStorage.setItem('seeded', '1'); } }, [val]);
    await p.goto(URL); await p.waitForTimeout(400);
    const info = await p.evaluate(() => ({ cells: document.querySelectorAll('.cell').length, bpm: S.bpm, swing: S.swing, ch0: S.tracks[0].ch, msg: document.getElementById('msg').textContent, pgl1: localStorage.getItem('pgl1'), corrupt: localStorage.getItem('pgl1.corrupt') }));
    const demarre = info.cells > 0 && !errs.length;
    ok(demarre, `B4-8 [${name}] : démarre, grille construite (${info.cells} cases), aucune erreur page${errs[0] ? ' — ' + errs[0].slice(0, 80) : ''}`);
    if (kind === 'corrupt') ok(info.corrupt === val && info.pgl1 === null && /invalide|échouer/.test(info.msg), `B4-9 [${name}] : copie brute conservée dans pgl1.corrupt, pgl1 retiré, message affiché`);
    if (kind === 'clamp') ok(info.corrupt === null && /correction/.test(info.msg) && info.bpm >= 100 && info.bpm <= 220 && info.swing >= 50 && info.swing <= 75 && info.ch0 >= 1 && info.ch0 <= 16, `B4-10 [${name}] : valeurs ramenées dans les plages, note visible (« ${info.msg.slice(0, 60)} … »)`);
    if (kind === 'same') ok(info.corrupt === null && !/correction|invalide/.test(info.msg), `B4-11 [${name}] : projet valide restauré sans message`);
    // la lecture démarre et s'arrête sans erreur
    await p.evaluate(() => { startPlay(); }); await p.waitForTimeout(250); await p.evaluate(() => { stopPlay(); });
    ok(!errs.length, `B4-12 [${name}] : lecture/arrêt sans erreur`);
    await ctx.close();
  }
  // une sauvegarde précédente n'est jamais écrasée
  {
    const ctx = await b.newContext(), p = await ctx.newPage();
    await p.addInitScript(() => { if (!sessionStorage.getItem('s')) { localStorage.setItem('pgl1.corrupt', 'ANCIENNE'); localStorage.setItem('pgl1', '{"v":2,"tracks":['); sessionStorage.setItem('s', '1'); } });
    await p.goto(URL); await p.waitForTimeout(300);
    const r = await p.evaluate(() => ({ c: localStorage.getItem('pgl1.corrupt'), p: localStorage.getItem('pgl1'), m: document.getElementById('msg').textContent }));
    ok(r.c === 'ANCIENNE' && r.p === null && /existe déjà/.test(r.m), 'B4-13 : pgl1.corrupt existant non écrasé, pgl1 retiré, message explicite');
    await ctx.close();
  }
  // import de fichier
  {
    const ctx = await b.newContext(), p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(String(e)));
    await p.goto(URL); await p.waitForTimeout(300);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'b4-'));
    const imp = async (name, content) => { const f = path.join(tmp, name + '.json'); fs.writeFileSync(f, content); await p.setInputFiles('#loadJson', f); await p.waitForTimeout(250); return p.evaluate(() => ({ s: JSON.stringify(S), m: document.getElementById('msg').textContent, u: undoStack.length })); };
    const before = await p.evaluate(() => ({ s: JSON.stringify(S), u: undoStack.length }));
    for (const [name, c, re] of [['pas-null', mut(o => o.tracks[2].steps[3] = null), /pas 4/], ['len7', mut(o => { o.tracks[4].len = 7; o.tracks[4].steps = o.tracks[4].steps.slice(0, 7); }), /len/], ['json-casse', '{"v":2', /illisible/], ['scale-proto', mut(o => o.scale = 'constructor'), /scale/]]) {
      const r = await imp(name, c);
      ok(r.s === before.s && r.u === before.u && /refusé/.test(r.m) && re.test(r.m), `B4-14 [import ${name}] : refusé, état et historique intacts, message nomme le champ (« ${r.m.slice(0, 70)} »)`);
    }
    const r = await imp('clamp', mut(o => { o.bpm = 9999; o.tracks[0].ch = 99; o.swing = 'x'; }));
    const st = JSON.parse(r.s);
    ok(st.bpm === 220 && st.tracks[0].ch === 16 && st.swing === 54 && /Projet chargé/.test(r.m) && /correction/.test(r.m) && r.u === before.u + 1, 'B4-15 [import clamp] : chargé, valeurs corrigées, note visible, 1 niveau d\'annulation');
    await p.evaluate(() => undo()); await p.waitForTimeout(100);
    ok(await p.evaluate(s => JSON.stringify(S) === s, before.s), 'B4-16 : Annuler après un import restitue l\'état d\'avant');
    ok(!errs.length, 'B4-17 : aucune erreur page pendant les imports');
    await ctx.close();
  }
  await b.close();
  console.log(fail ? fail + ' échec(s) sur ' + n : 'tout est vert (' + n + ')'); process.exit(fail ? 1 : 0);
})();
