#!/usr/bin/env node
'use strict';
/* Contrat portable du FilterContext : GHI CORE + CONFIG + FILTER seuls, sans engine V2, DOM, tickEvents ou adaptateur. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '../..');
const files = ['src/v3/ghi-core.js', 'src/v3/ghi-config.js', 'src/v3/ghi-filter.js'];
const source = files.map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n') + '\n;GTS3;';
const G = vm.runInContext(source, vm.createContext({ GTS3: {} }), { filename: 'ghi-portable-context.js' });
let n = 0, fail = 0;
const ok = (condition, label) => { n++; if (condition) console.log('ok   ', label); else { fail++; console.error('FAIL ', label); } };

ok(!G.v2 && typeof G.createGhiFilter === 'function' && typeof G.GHI.createFilterContext === 'function',
  'chargement CORE/CONFIG/FILTER sans adaptateur V2, DOM ni tickEvents');

const filter = G.createGhiFilter({ on: true, beh: 'STABLE', amount: 100, root: 0, structure: 'mineure' });
const fc = G.GHI.createFilterContext({ seed: 303, root: 0, scale: 'mineure', locks: {}, hash01: () => 0 });
ok(Object.isFrozen(fc) && Object.isFrozen(fc.locks) && fc.seed === 303 && fc.root === 0 && fc.scale === 'mineure',
  'FilterContext est un snapshot immuable des données hôte nécessaires');

const events = [{ id: 'acid', note: 61, prev: 61, acc: true, vel: 100, dur: 4, custom: { keep: true } }];
const before = JSON.stringify(events);
const out = filter.filterWithContext(fc, events, 0);
ok(Array.isArray(out) && out.length === 1 && out[0].id === 'acid' && out[0].vel === 100 && out[0].dur === 4 &&
  JSON.stringify(events) === before,
  'filterWithContext traite les événements sans muter les entrées ni supprimer les champs hôte');
ok(out[0].note !== 61,
  'FilterContext portable déclenche effectivement la re-harmonisation sans V2');

const ctx = filter.ctxAtContext(fc, 0);
ok(ctx.scale === 'mineure' && Array.isArray(ctx.chord) && Array.isArray(ctx.scaleSet),
  'ctxAtContext calcule le contexte harmonique depuis FilterContext uniquement');

const locked = G.GHI.createFilterContext({ seed: 303, root: 0, scale: 'mineure', locks: { acid: true }, hash01: () => 0 });
ok(filter.filterWithContext(locked, events, 0) === events,
  'le verrou Acid fourni par FilterContext respecte le tableau d’événements d’origine');

filter.rebaseContext(fc, 16);
ok(filter.get().anchor && filter.get().anchor.bar === 1,
  'rebaseContext ancre la progression sans recevoir ni lire un état V2');

const sane = G.GHIConfig.sane({ on: true, amount: 140, structure: 'mineure' });
ok(sane.amount === 100 && sane.structure === 'mineure',
  'GHIConfig.sane ne requiert pas GTS3.v2');

const defaultHash = G.GHI.createFilterContext({ seed: 303, root: 0, scale: 'mineure' });
const h1 = defaultHash.hash01('acid', 17, defaultHash.seed), h2 = defaultHash.hash01('acid', 17, defaultHash.seed);
ok(h1 === h2 && h1 >= 0 && h1 < 1,
  'le hash interne du FilterContext est déterministe et borné dans [0,1)');

filter.dispose();
ok(filter.disposed, 'le cycle de vie dispose reste disponible sur le chemin portable');
console.log(fail ? fail + ' échec(s) sur ' + n : 'tout est vert (' + n + ')');
process.exit(fail ? 1 : 0);
