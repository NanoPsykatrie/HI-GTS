#!/usr/bin/env node
'use strict';
/* Contrat EventPipeline — Node/vm, sans navigateur, sans audio ni MIDI physique. */
const { load } = require('./load.js');
const { GTS3, E } = load();
let pass = 0, fail = 0;
const ok = (condition, label) => { if (condition) { pass++; console.log('ok   ', label); } else { fail++; console.error('FAIL ', label); } };
const throws = (fn, re) => { try { fn(); return false; } catch (e) { return !re || re.test(String(e && e.message)); } };

ok(typeof GTS3.createEventPipeline === 'function', 'factory createEventPipeline disponible dans le bundle portable');
const S = E.newState(); S.seed = 303; E.applyStyle(S, 'acid'); E.generateAll(S);
const before = E.tickEvents(S, null, null, 0);
const p = GTS3.createEventPipeline(), other = GTS3.createEventPipeline();
ok(p.size === 0 && other.size === 0 && !p.disposed, 'chaque pipeline démarre avec un registre privé vide');

const input = [{ id: 'source', note: 60 }];
p.add('late', (state, evs) => evs.concat({ id: 'late' }), { priority: 10 });
p.add('early', { filter: (state, evs) => evs.concat({ id: 'early' }) }, { priority: -10 });
p.add('same-a', (state, evs) => evs.concat({ id: 'same-a' }), { priority: 0 });
p.add('same-b', (state, evs) => evs.concat({ id: 'same-b' }), { priority: 0 });
const ordered = p.process(S, input, 0).map(e => e.id);
ok(ordered.join('|') === 'source|early|same-a|same-b|late', 'ordre déterministe : priorité puis ordre d’enregistrement');
ok(input.length === 1 && input[0].id === 'source', 'le pipeline ne modifie pas le tableau source si les filtres respectent le contrat');
ok(other.process(S, input, 0) === input && other.size === 0, 'le pipeline B reste indépendant du registre et de la sortie de A');

const ghiA = GTS3.createGhiFilter({ on: true, beh: 'TENSION', amount: 100 });
const ghiB = GTS3.createGhiFilter({ on: true, beh: 'TRANSFORM', amount: 100 });
const ghiPipeline = GTS3.createEventPipeline();
ghiPipeline.add('ghi-a', ghiA, { priority: 10 });
ghiPipeline.add('ghi-b', ghiB, { priority: 20 });
const melodicInput = [{ id: 'acid', note: 60, prev: 59, acc: true }, { id: 'lead', note: 64, prev: 62, acc: false }];
const melodicOutput = ghiPipeline.process(S, melodicInput, 16);
ok(Array.isArray(melodicOutput) && ghiPipeline.size === 2 && ghiA.cacheSize > 0 && ghiB.cacheSize > 0,
  'le pipeline accepte des instances GHI réelles et chacune peuple son FilterContext privé');
ok(GTS3.ghi.get().on === false, 'l’usage du pipeline GHI ne modifie pas le singleton historique');
ghiPipeline.dispose(); ghiA.dispose(); ghiB.dispose();

const routedA = GTS3.createGhiFilter({ on: true, beh: 'STABLE', amount: 100, root: 0, structure: 'mineure' });
const routedB = GTS3.createGhiFilter({ on: true, beh: 'TENSION', amount: 100, root: 0, structure: 'mineure' });
const fcA = GTS3.GHI.createFilterContext({ seed: 303, root: 0, scale: 'mineure', instrumentId: 'acid-instance-A', trackId: 'track-A', hash01: () => 0 });
const fcB = GTS3.GHI.createFilterContext({ seed: 303, root: 0, scale: 'mineure', instrumentId: 'acid-instance-B', trackId: 'track-B', hash01: () => 0 });
const routedEvents = [
  { id: 'acid', instrumentId: 'acid-instance-A', trackId: 'track-A', note: 61, prev: 61 },
  { id: 'acid', instrumentId: 'acid-instance-B', trackId: 'track-B', note: 61, prev: 61 },
  { id: 'acid', instrumentId: 'acid-instance-A', trackId: 'other-track', note: 61, prev: 61 }
];
const routedPipeline = GTS3.createEventPipeline();
routedPipeline.add('acid-A', (state, evs, tick) => routedA.filterWithContext(fcA, evs, tick), { priority: 10 });
routedPipeline.add('acid-B', (state, evs, tick) => routedB.filterWithContext(fcB, evs, tick), { priority: 20 });
const routedOutput = routedPipeline.process(S, routedEvents, 0);
ok(routedOutput[0].note !== 61 && routedOutput[1].note !== 61 && routedOutput[2] === routedEvents[2],
  'FilterContext instrumentId + trackId : le pipeline route chaque instance GHI à son instrument/track, sans toucher les autres');
ok(routedEvents.every(e => e.note === 61) && routedOutput[0].instrumentId === 'acid-instance-A' &&
  routedOutput[1].instrumentId === 'acid-instance-B',
  'le routage multi-instance conserve les événements source et leurs identifiants stables');
routedPipeline.dispose(); routedA.dispose(); routedB.dispose();

ok(p.remove('same-a') && !p.remove('absent'), 'remove() retire une inscription existante et signale une ID absente');
ok(p.setEnabled('same-b', false) && !p.setEnabled('absent', true), 'setEnabled() contrôle explicitement une inscription');
ok(p.process(S, input, 0).map(e => e.id).join('|') === 'source|early|late',
  'un filtre désactivé ne participe plus au traitement');
ok(throws(() => p.add('late', () => input), /already registered/), 'les identifiants dupliqués sont refusés');
const uniqueFilter = (state, evs) => evs;
p.add('unique-once', uniqueFilter);
ok(throws(() => p.add('unique-twice', uniqueFilter), /instance already registered/),
  'une même instance de filtre ne peut pas être enregistrée deux fois sous des IDs différents');
p.remove('unique-once');
ok(throws(() => p.add('bad-priority', () => input, { priority: Infinity }), /finite/), 'les priorités non finies sont refusées');
ok(throws(() => p.add('bad-filter', null), /function/), 'les filtres invalides sont refusés');

let errors = [];
const fault = GTS3.createEventPipeline({ onError: e => errors.push({ id: e.id, tick: e.tick }) });
fault.add('broken', () => { throw new Error('simulated filter fault'); }, { priority: 0 });
fault.add('survivor', (state, evs) => evs.concat({ id: 'survivor' }), { priority: 1 });
const recovered = fault.process(S, input, 23);
ok(recovered.map(e => e.id).join('|') === 'source|survivor', 'une exception isole le filtre fautif et laisse passer les filtres suivants');
ok(errors.length === 1 && errors[0].id === 'broken' && errors[0].tick === 23, 'onError reçoit l’ID et le tick du filtre fautif');
ok(fault.list().find(x => x.id === 'broken').enabled === false && fault.list().find(x => x.id === 'broken').failures === 1,
  'un filtre fautif est désactivé et son compteur d’erreurs est incrémenté');
fault.process(S, input, 24);
ok(errors.length === 1, 'un filtre désactivé ne relance pas la même panne à chaque tick');
fault.setEnabled('broken', true); fault.process(S, input, 25);
ok(errors.length === 2, 'la réactivation explicite réautorise un filtre après correction');

const badReturn = GTS3.createEventPipeline();
badReturn.add('not-array', () => ({ nope: true }));
ok(badReturn.process(S, input, 0) === input && badReturn.list()[0].enabled === false,
  'un résultat qui n’est pas un tableau est traité comme une panne fail-open');

const snapshot = GTS3.createEventPipeline(); let lateCalls = 0;
snapshot.add('installer', (state, evs) => { if (!snapshot.list().some(x => x.id === 'installed-during-tick')) snapshot.add('installed-during-tick', (s, a) => { lateCalls++; return a.concat({ id: 'new' }); }); return evs; });
const first = snapshot.process(S, input, 1);
ok(lateCalls === 0 && first.length === 1, 'un filtre ajouté pendant process() ne s’exécute qu’au tick suivant');
const second = snapshot.process(S, input, 2);
ok(lateCalls === 1 && second.length === 2, 'les nouvelles inscriptions sont visibles au traitement suivant');

const reentrant = GTS3.createEventPipeline();
reentrant.add('recursive', (state, evs) => reentrant.process(state, evs, 99));
const reentrantResult = reentrant.process(S, input, 98);
ok(reentrantResult === input && reentrant.list()[0].enabled === false,
  'la réentrance est refusée et isolée comme panne de filtre');

const owned = { calls: 0, filter(state, evs) { this.calls++; return evs; }, dispose() { this.disposed = true; } };
const lifecycle = GTS3.createEventPipeline();
lifecycle.add('owned-by-caller', owned);
lifecycle.process(S, input, 3); lifecycle.clear();
ok(owned.calls === 1 && !owned.disposed && lifecycle.size === 0,
  'clear() retire les références sans détruire implicitement les filtres possédés par l’appelant');
lifecycle.add('final', () => input);
lifecycle.dispose(); lifecycle.dispose();
ok(lifecycle.disposed && lifecycle.size === 0 && throws(() => lifecycle.process(S, input, 4), /disposed/) &&
  throws(() => lifecycle.add('after', () => input), /disposed/),
  'dispose() est idempotent, vide le registre et interdit les opérations ultérieures');

const globalTickEvents = E.tickEvents;
const explicitOff = GTS3.createEventPipeline();
let offSame = true;
for (let tk = 0; tk < 128; tk++) {
  if (JSON.stringify(GTS3.tickEventsWithPipeline(S, null, null, tk, explicitOff)) !==
      JSON.stringify(E.tickEvents(S, null, null, tk))) offSame = false;
}
ok(offSame && E.tickEvents === globalTickEvents,
  'tickEventsWithPipeline avec pipeline vide est strictement égal au chemin historique GHI OFF et ne remplace pas tickEvents');

const filterA = GTS3.createGhiFilter({ on: true, beh: 'TENSION', amount: 100 });
const filterB = GTS3.createGhiFilter({ on: true, beh: 'TRANSFORM', amount: 100 });
const pipelineA = GTS3.createEventPipeline(), pipelineB = GTS3.createEventPipeline();
pipelineA.add('ghi', filterA); pipelineB.add('ghi', filterB);
let independentOutputs = false;
for (let tk = 0; tk < 256; tk++) {
  const a = GTS3.tickEventsWithPipeline(S, null, null, tk, pipelineA);
  const b = GTS3.tickEventsWithPipeline(S, null, null, tk, pipelineB);
  if (JSON.stringify(a) !== JSON.stringify(b)) { independentOutputs = true; break; }
}
ok(independentOutputs && filterA.cacheSize > 0 && filterB.cacheSize > 0,
  'deux pipelines explicites appliquent deux filtres GHI indépendants au même projet/tick');
ok(E.tickEvents === globalTickEvents && GTS3.ghi.get().on === false,
  'le chemin explicite n’active ni ne remplace le singleton GHI legacy');
pipelineA.dispose(); pipelineB.dispose(); filterA.dispose(); filterB.dispose(); explicitOff.dispose();

const after = E.tickEvents(S, null, null, 0);
ok(JSON.stringify(after) === JSON.stringify(before), 'créer et utiliser des pipelines ne modifie pas tickEvents ni le runtime V2/V3');

console.log('Résumé EventPipeline : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
if (fail) process.exit(1);
