#!/usr/bin/env node
'use strict';
/* Portabilité du moteur V3 : `node tests/v3/test-portabilite.js`
   P1 : exécution dans un contexte vm VIDE (ni window/document/navigator/localStorage/AudioContext/module/process).
   P2 : analyse statique de src/v3/*.js : aucun accès aux API d'environnement, ni à l'aléa/horloge (déterminisme).
   P3 : les modules V3 autres que core3.js n'utilisent AUCUN global V2 : exécutés dans un 2e contexte où seuls GTS3 (et ses adaptateurs) existent.
   P4 : dist/gts3-engine.js (bundle portable) se charge seul dans un contexte vide et produit le même résultat que les sources.
   LIMITE : prouve l'absence de dépendance au navigateur dans CE moteur ; ne prouve pas qu'un moteur JS embarqué (QuickJS, etc.) l'exécutera tel quel dans un plugin. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const { load, ROOT, FILES } = require('./load.js'), { ok, fin } = require('./h.js');
const V3FILES = FILES.filter(f => f.startsWith('src/v3/'));
const J = JSON.stringify;
const mkS = (E, GTS3) => { const S = E.newState(); S.seed = 303; E.applyStyle(S, 'hardtek'); E.generateAll(S); S.genVersion = 3; S.dna = GTS3.dna.sanitize(undefined, []); return S; };

console.log('== P1 contexte vide');
const probe = vm.runInNewContext('[typeof window,typeof document,typeof navigator,typeof localStorage,typeof AudioContext,typeof module,typeof process,typeof require,typeof setTimeout,typeof performance].join()');
ok(probe === 'undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined', 'P1 le bac à sable ne contient aucune API d\'environnement (' + probe + ')');
const { E, GTS3 } = load();
const S = mkS(E, GTS3); const rep = GTS3.run(S, { mode: 'all' });
ok(rep.relations.length === 4 && S.tracks.length === 6, 'P1 composition complète exécutée dans ce contexte');

console.log('== P2 analyse statique');
const BAN = [['window', /\bwindow\b/], ['document', /\bdocument\b/], ['navigator', /\bnavigator\b/], ['localStorage', /\blocalStorage\b|\bsessionStorage\b|\bindexedDB\b/], ['AudioContext', /\bAudioContext\b|\bwebkitAudioContext\b/],
  ['Math.random', /Math\.random/], ['Date', /\bDate\b/], ['performance', /\bperformance\b/], ['setTimeout/setInterval', /\bset(Timeout|Interval)\b/], ['requestAnimationFrame', /requestAnimationFrame/], ['fetch/XMLHttpRequest', /\bfetch\(|XMLHttpRequest/], ['process/require', /\bprocess\.|\brequire\(/], ['console', /\bconsole\./]];
V3FILES.forEach(f => { const code = fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/'(?:[^'\\\n]|\\.)*'/g, "''");
  const hits = BAN.filter(([n, re]) => re.test(code)).map(x => x[0]); ok(hits.length === 0, 'P2 ' + f + ' : aucune API interdite' + (hits.length ? ' → ' + hits : '')); });

console.log('== P3 aucun global V2 hors adaptateur');
{ const ctx2 = vm.createContext({}); vm.runInContext(fs.readFileSync(path.join(ROOT, 'src/v3/core3.js'), 'utf8').replace('const GTS3', 'var GTS3'), ctx2);
  // le contexte 2 ne contient NI engine.js NI styles.js : core3 ne s'y résout qu'à l'appel (adaptateur) ; on remplace l'adaptateur par celui du contexte 1
  ctx2.GTS3.v2 = GTS3.v2; ctx2.GTS3.util = GTS3.util;
  const names = Object.getOwnPropertyNames(ctx2); ok(!names.includes('blank') && !names.includes('genTrack') && !names.includes('STYLES'), 'P3 le 2ᵉ contexte ne contient aucun global V2');
  for (const f of V3FILES.filter(x => !/core3/.test(x))) { try { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx2, { filename: f }); ok(true, 'P3 ' + f + ' se charge sans global V2'); } catch (e) { ok(false, 'P3 ' + f + ' : ' + e.message); } }
  const S2 = mkS(E, GTS3); ctx2.S = JSON.parse(J(S2)); ctx2.GTS3.seed3 = GTS3.seed3;
  const out = vm.runInContext('JSON.stringify(GTS3.compose(S,{mode:"all"}))', ctx2); ok(out === J(GTS3.compose(S2, { mode: 'all' })), 'P3 composition complète exécutée SANS global V2 = même résultat (aucun accès caché au moteur V2)');
  const out2 = vm.runInContext('JSON.stringify(GTS3.sanitizeProject(GTS3.toProject(Object.assign(S,{genVersion:3}))).ok)', ctx2); ok(out2 === 'true', 'P3 serialize.js sans global V2 (hors adaptateur sanitizeState)'); }

console.log('== P4 bundle portable');
{ const b = fs.readFileSync(path.join(ROOT, 'dist/gts3-engine.js'), 'utf8'); const ctx = vm.createContext({ TextEncoder });
  vm.runInContext(b, ctx, { filename: 'gts3-engine.js' }); ok(typeof ctx.GTS3 === 'object' && ctx.GTS3.APP_VERSION, 'P4 le bundle expose GTS3 dans un contexte vide (' + ctx.GTS3.APP_VERSION + ')');
  vm.runInContext('S=newState();S.seed=303;applyStyle(S,"hardtek");generateAll(S);S.genVersion=3;S.dna=GTS3.dna.sanitize(undefined,[]);R=JSON.stringify(GTS3.compose(S,{mode:"all"}))', ctx);
  ok(typeof ctx.R === 'string' && ctx.R.length > 1000, 'P4 bundle exécuté (composition complète dans un contexte vide)');
  const S3 = mkS(E, GTS3); ok(ctx.R === J(GTS3.compose(S3, { mode: 'all' })), 'P4 le bundle produit EXACTEMENT le même résultat que les sources (déterminisme inter-chargements)'); }
fin();
