#!/usr/bin/env node
'use strict';
/* Contrat d'identité des événements — pas de modification du générateur V2. */
const { load } = require('./load.js');
const { GTS3, E } = load();
let pass = 0, fail = 0;
const ok = (condition, label) => { if (condition) { pass++; console.log('ok   ', label); } else { fail++; console.error('FAIL ', label); } };
const throws = (fn, re) => { try { fn(); return false; } catch (e) { return !re || re.test(String(e && e.message)); } };
const I = GTS3.eventIdentity;

ok(!!I && typeof I.normalize === 'function' && typeof I.assert === 'function',
  'API eventIdentity disponible dans le moteur portable');

const source = [{ id: 'acid', note: 61 }, { id: 'lead', note: 64 }];
const before = JSON.stringify(source);
const legacy = I.normalize(source);
ok(legacy !== source && legacy[0] !== source[0] && legacy[0].roleId === 'acid' &&
  legacy[0].id === legacy[0].roleId && legacy[0].trackId === 'legacy-track:acid' &&
  legacy[0].instrumentId === 'legacy-instrument:acid',
  'normalisation legacy : rôle, alias id et identifiants stables distincts');
ok(JSON.stringify(source) === before && !source[0].trackId,
  'normalisation immuable : les événements d’origine ne sont pas modifiés');
ok(I.assert(legacy) === true,
  'assert() accepte uniquement le contrat complet roleId/id/trackId/instrumentId');

const again = I.normalize(legacy);
ok(again === legacy && again[0] === legacy[0],
  'normaliser deux fois des événements déjà identifiés préserve tableau et références');

const duplicateRoles = [
  { id: 'acid', sourceSlot: 'A', note: 60 },
  { id: 'acid', sourceSlot: 'B', note: 65 }
];
const resolved = I.normalize(duplicateRoles, (event, index, roleId) => ({
  trackId: 'track:' + event.sourceSlot,
  instrumentId: 'instrument:' + event.sourceSlot
}));
ok(resolved[0].roleId === 'acid' && resolved[1].roleId === 'acid' &&
  resolved[0].trackId !== resolved[1].trackId &&
  resolved[0].instrumentId !== resolved[1].instrumentId,
  'resolver hôte : deux instances de même rôle reçoivent des IDs distincts');
ok(I.assert(resolved) && duplicateRoles.every(e => !e.trackId && !e.instrumentId),
  'IDs distincts validés sans mutation des sources');

const existing = [{ id: 'lead', roleId: 'lead', trackId: 'track-x', instrumentId: 'synth-x' }];
ok(I.normalize(existing) === existing,
  'les identifiants complets déjà présents sont conservés sans copie');

ok(throws(() => I.normalize([{ note: 60 }]), /roleId\/id/),
  'un événement sans rôle est refusé');
ok(throws(() => I.normalize([{ id: 'acid', trackId: 'track-only' }]), /both trackId/),
  'un événement partiellement identifié est refusé');
ok(throws(() => I.normalize([{ id: 'acid', roleId: 'lead' }]), /conflicts with roleId/),
  'un alias id contradictoire est refusé');
ok(throws(() => I.normalize([{ id: 'acid' }], () => ({ trackId: 'track-only' })), /non-empty trackId/),
  'un resolver qui ne fournit pas les deux IDs est refusé');
ok(throws(() => I.normalize(source, {}), /resolver must be/),
  'un resolver hôte de forme invalide est refusé');

const S = E.newState(); S.seed = 303; E.applyStyle(S, 'acid'); E.generateAll(S);
const raw = GTS3.v2.rawTickEvents(S, null, null, 0);
const p = GTS3.createEventPipeline();
let seen = null;
p.add('capture', (state, events) => { seen = events; return events; });
const output = GTS3.tickEventsWithPipeline(S, null, null, 0, p, I.legacyResolver);
ok(output === seen && I.assert(output) && output.every(e => e.id === e.roleId),
  'tickEventsWithPipeline enrichit explicitement les événements bruts via legacyResolver');
ok(raw.every(e => !e.trackId && !e.instrumentId),
  'l’enrichissement du pipeline ne modifie pas la sortie brute du générateur');

let rawSeen = null;
const p2 = GTS3.createEventPipeline();
p2.add('capture-raw', (state, events) => { rawSeen = events; return events; });
const rawOutput = GTS3.tickEventsWithPipeline(S, null, null, 0, p2);
ok(rawOutput === rawSeen && rawOutput.every(e => !e.trackId && !e.instrumentId),
  'sans resolver, le chemin explicite conserve strictement le schéma historique');
p.dispose(); p2.dispose();

console.log('Résumé EventIdentity : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
if (fail) process.exit(1);
