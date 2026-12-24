#!/usr/bin/env node
'use strict';
/* Contrat de séparation : le bundle embarquable ne doit pas auto-installer l'adaptateur UI/singleton GHI. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '../..');
const portablePath = path.join(root, 'dist/gts3-engine.js');
const appPath = path.join(root, 'index.html');
const portable = fs.readFileSync(portablePath, 'utf8');
const app = fs.readFileSync(appPath, 'utf8');
let n = 0, fail = 0;
const ok = (condition, label) => { n++; if (condition) console.log('ok   ', label); else { fail++; console.error('FAIL ', label); } };

ok(portable.includes('GTS3.createGhiFilter') && portable.includes('GTS3.GHI.createFilterContext') &&
  portable.includes('GTS3.createEventPipeline') && portable.includes('GTS3.eventIdentity') && portable.includes('GTS3.createInstrumentRegistry') && portable.includes('GTS3.createInstrumentRuntime') && portable.includes('GTS3.TrackModel'),
  'le moteur portable conserve factory GHI, FilterContext et EventPipeline');
ok(!portable.includes('GTS3.ghi = (() =>') && !portable.includes('GTS3.v2.installTickFilter((S, evs, tk)'),
  'le moteur portable ne crée pas de singleton GTS3.ghi et ne branche pas tickEvents');
ok(app.includes('GTS3.ghi = (() =>') && app.includes('GTS3.v2.installTickFilter((S, evs, tk)'),
  'le bundle application conserve l’adaptateur historique et son branchement tickEvents');

try {
  const sandbox = { console };
  vm.runInNewContext(portable, sandbox, { filename: 'gts3-engine.js' });
  const G = sandbox.GTS3;
  ok(!!G && typeof G.createGhiFilter === 'function' && typeof G.GHI.createFilterContext === 'function' &&
    typeof G.createEventPipeline === 'function' && typeof G.tickEventsWithPipeline === 'function' && !!G.eventIdentity && typeof G.createInstrumentRegistry === 'function' && typeof G.createInstrumentRuntime === 'function' && !!G.TrackModel,
    'le bundle portable s’évalue sous Node sans navigateur et expose les API explicites');
  ok(!G.ghi, 'l’évaluation portable ne crée aucune instance GHI globale');
  const filter = G.createGhiFilter({ on: true, amount: 100, acid: true });
  const fc = G.GHI.createFilterContext({ seed: 303, root: 0, scale: 'mineure', instrumentId: 'acid-1', trackId: 'track-1', hash01: () => 0 });
  const evs = [{ id: 'acid', instrumentId: 'acid-1', trackId: 'track-1', note: 61, vel: 100, dur: 4 }];
  const out = filter.filterWithContext(fc, evs, 0);
  ok(out.length === 1 && out[0].id === 'acid' && out[0].vel === 100,
    'une instance GHI traite un événement routé dans le bundle portable');
  const pipeline = G.createEventPipeline();
  pipeline.add('acid-1', (state, events, tick) => filter.filterWithContext(fc, events, tick));
  ok(G.tickEventsWithPipeline && pipeline.process({}, evs, 0).length === 1,
    'EventPipeline fonctionne sans adaptateur singleton dans le bundle portable');
  pipeline.dispose(); filter.dispose();
} catch (e) {
  ok(false, 'évaluation du bundle portable : ' + String(e && e.stack || e));
}
console.log(fail ? fail + ' échec(s) sur ' + n : 'tout est vert (' + n + ')');
process.exit(fail ? 1 : 0);
