#!/usr/bin/env node
'use strict';
/* P0/P1 - contrat de donnees des instances (InstanceModel) + persistance canonique (serialize). */
const { load, FILES } = require('./load.js');
const { GTS3, E } = load({ files: FILES.concat(['src/synth3.js']) });
let pass = 0, fail = 0;
const ok = (condition, label) => { if (condition) { pass++; console.log('ok   ', label); } else { fail++; console.error('FAIL ', label); } };
const eq = (a, b, label) => ok(JSON.stringify(a) === JSON.stringify(b), label + (JSON.stringify(a) === JSON.stringify(b) ? '' : ' [obtenu ' + JSON.stringify(a) + ' attendu ' + JSON.stringify(b) + ']'));
const M = GTS3.InstanceModel, TM = GTS3.TrackModel, schema = GTS3.synth.BYID;

console.log('== InstanceModel : definitions et instances');
ok(M.ENGINE_ID === 'gts-synth' && M.ENGINES['gts-synth'] && M.ENGINES['gts-synth'].schema === 'GTS3.synth', 'definition de moteur gts-synth distincte de l\'instance');
const instA = { instanceId: 'acid-A', engineId: 'gts-synth', params: { 'acid.cut': 0.62, 'acid.res': 0.4 } };
const r1 = M.sanitize([instA], { paramSchema: schema });
ok(r1.ok && r1.instances.length === 1 && r1.instances[0].instanceId === 'acid-A' && r1.instances[0].params['acid.cut'] === 0.62, 'instance valide conservee');
ok(r1.notes.length === 0, 'aucune note sur une instance valide');
const r1b = M.sanitize(r1.instances, { paramSchema: schema });
eq(r1b.instances, r1.instances, 'sanitize idempotent');
ok(!M.sanitize([instA, { instanceId: 'acid-A', engineId: 'gts-synth', params: {} }], { paramSchema: schema }).ok, 'instanceId duplique refuse');
ok(!M.sanitize([{ instanceId: 'acid-X', engineId: 'other-engine', params: {} }], { paramSchema: schema }).ok, 'engineId inconnu refuse');
ok(!M.sanitize([{ instanceId: 'acid-X', engineId: 'gts-synth', params: { 'acid.inconnu': 1 } }], { paramSchema: schema }).ok, 'parametre inconnu refuse (aucune suppression silencieuse)');
ok(!M.sanitize([{ instanceId: 'acid-X', engineId: 'gts-synth', params: { 'acid.cut': '0.5' } }], { paramSchema: schema }).ok, 'parametre non numerique refuse');
ok(!M.sanitize([{ instanceId: 'acid-X', engineId: 'gts-synth', params: { 'acid.cut': NaN } }], { paramSchema: schema }).ok, 'parametre NaN refuse');
ok(!M.sanitize([{ instanceId: 'acid-X', engineId: 'gts-synth', params: {}, extra: 1 }], { paramSchema: schema }).ok, 'cle de descripteur inconnue refusee');
const rClamp = M.sanitize([{ instanceId: 'acid-X', engineId: 'gts-synth', params: { 'acid.cut': 5, 'acid.decay': 0.01 } }], { paramSchema: schema });
ok(rClamp.ok && rClamp.instances[0].params['acid.cut'] === 1 && Math.abs(rClamp.instances[0].params['acid.decay'] - 0.08) < 1e-12 && rClamp.notes.length === 2, 'hors plage borne avec note explicite');
const rNoSchema = M.sanitize([instA], {});
ok(rNoSchema.ok && rNoSchema.instances[0].params['acid.cut'] === 0.62 && rNoSchema.notes.length === 1, 'sans schema : structure validee, params conserves, note de validation differee');
ok(!M.sanitize('nope', { paramSchema: schema }).ok, 'v3instances non tableau refuse');

console.log('== Liaison Track <-> Instance (1:1)');
const mkTrack = (trackId, instrumentId, roleId, engineId, extra) => Object.assign({
  trackId, instrumentId, roleId, name: trackId,
  generator: { type: 'manual', id: 'manual', params: {} },
  pattern: { patternId: trackId + ':p1', length: 4, steps: [{ on: true, note: 45, velocity: 100, duration: 1 }] },
  instrument: { family: 'synth', engineId: engineId === undefined ? 'gts-synth' : engineId, presetId: null, params: {} },
  mixer: { gain: 0.8, pan: 0, mute: false }, midi: { enabled: false, port: '', channel: 1 }
}, extra || {});
const tracks = [mkTrack('track-A', 'acid-A', 'acid'), mkTrack('track-B', 'acid-B', 'acid')];
const insts = [instA, { instanceId: 'acid-B', engineId: 'gts-synth', params: { 'acid.cut': 0.2 } }];
const ts = TM.sanitize(tracks); ok(ts.ok, 'pistes V3 valides');
const b1 = M.bind(insts, ts.tracks);
ok(b1.ok && b1.bindings.length === 2 && b1.bindings[0].instanceId === 'acid-A' && b1.bindings[0].trackId === 'track-A' && b1.bindings[1].instanceId === 'acid-B' && b1.unbound.length === 0, 'deux liaisons 1:1');
const canonicalAcidTracks = [mkTrack('track-acid-1', 'acid-1', 'acid_1'), mkTrack('track-acid-2', 'acid-2', 'acid_2')];
const canonicalAcidInstances = [
  { instanceId: 'acid-1', engineId: 'gts-synth', params: { 'acid.cut': 0.68 } },
  { instanceId: 'acid-2', engineId: 'gts-synth', params: { 'acid.cut': 0.32 } }
];
const bCanonicalAcid = M.bind(canonicalAcidInstances, TM.sanitize(canonicalAcidTracks).tracks);
ok(bCanonicalAcid.ok && bCanonicalAcid.bindings.length === 2 &&
  bCanonicalAcid.bindings[0].roleId === 'acid_1' && bCanonicalAcid.bindings[1].roleId === 'acid_2',
  'les rôles canoniques ACID 1 et ACID 2 acceptent chacun une liaison d’instance indépendante');
eq(b1.bindings.map(b => b.gain), [0.8, 0.8], 'gain/mute de piste repris dans la liaison');
const dupTracks = [mkTrack('t1', 'acid-A', 'acid'), mkTrack('t2', 'acid-A', 'acid')]; // deux pistes revendiquant acid-A (hors sanitize qui deduplique deja instrumentId)
const bDup = M.bind([instA], dupTracks);
ok(!bDup.ok && /plusieurs pistes/.test(bDup.error), 'une instance liee a deux pistes refusee');
ok(!TM.sanitize(dupTracks).ok, 'TrackModel refuse deja instrumentId duplique');
const bRole = M.bind([instA], TM.sanitize([mkTrack('t1', 'acid-A', 'lead')]).tracks);
ok(!bRole.ok, 'piste non-acid liee a une instance refusee');
const bEng = M.bind([instA], TM.sanitize([mkTrack('t1', 'acid-A', 'acid', 'gts-synth-acid')]).tracks);
ok(!bEng.ok, 'engineId de piste divergent refuse');
const bNoEng = M.bind([instA], TM.sanitize([mkTrack('t1', 'acid-A', 'acid', null)]).tracks);
ok(bNoEng.ok && bNoEng.notes.some(n => /engineId absent/.test(n)), 'engineId de piste absent : instance fait foi + note');
const bLegacy = M.bind([instA], TM.sanitize([mkTrack('legacy-acid', 'legacy-instrument:acid', 'acid', null)]).tracks);
ok(bLegacy.ok && bLegacy.bindings.length === 0 && bLegacy.unbound[0] === 'acid-A', 'piste legacy non liee : aucune liaison, instance conservee non liee');
const bOrphan = M.bind([], TM.sanitize([mkTrack('t-orphan', 'ghost', 'acid')]).tracks);
ok(bOrphan.ok && bOrphan.bindings.length === 0 && bOrphan.notes.some(n => /declare gts-synth sans instance/.test(n)), 'piste declarant gts-synth sans instance : conservee, non jouee, note explicite');
const bParams = M.bind([instA], TM.sanitize([mkTrack('t1', 'acid-A', 'acid', 'gts-synth', { instrument: { family: 'synth', engineId: 'gts-synth', presetId: null, params: { 'acid.cut': 0.1 } } })]).tracks);
ok(bParams.ok && bParams.notes.some(n => /instrument.params ignores/.test(n)), 'params de piste ignores avec note (instance = source unique)');

console.log('== Persistance canonique');
const S = E.newState(); S.seed = 303; E.applyStyle(S, 'hardtek'); E.generateAll(S); S.genVersion = 3; S.dna = GTS3.dna.sanitize(undefined, []);
S.v3tracks = ts.tracks; S.v3instances = insts;
const p1 = GTS3.toProject(S);
ok(p1.v === 3 && p1.genVersion === 3 && Array.isArray(p1.v3instances) && p1.v3instances.length === 2 && p1.v3instances[0].instanceId === 'acid-A', 'toProject inclut v3instances (v:3)');
ok(!JSON.stringify(p1).includes('"engine"') && !JSON.stringify(p1).includes('"gainNode"'), 'aucune instance vivante serialisee');
const back = GTS3.sanitizeProject(JSON.parse(JSON.stringify(p1)));
ok(back.ok && back.isV3 && back.state.v3instances.length === 2 && back.state.v3tracks.length === 2 && back.state.v3instances[0].params['acid.cut'] === 0.62, 'sanitizeProject restaure instances + pistes');
const canon1 = GTS3.canonicalProjectJSON(S);
const back2 = GTS3.sanitizeProject(JSON.parse(canon1));
ok(back2.ok && GTS3.canonicalProjectJSON(back2.state) === canon1, 'canon stable : toProject -> JSON -> sanitizeProject -> toProject');
const ex = GTS3.exportV2(S);
ok(ex.v === 2 && ex.v3instances === undefined && ex.v3tracks === undefined && ex.genVersion === undefined, 'exportV2 retire v3instances (compatibilite V2)');
const legacy = GTS3.sanitizeProject(JSON.parse(JSON.stringify(E.newState())));
ok(legacy.ok && !legacy.isV3 && legacy.state.v3instances === undefined, 'projet V2 sans instances inchange');
const S2 = GTS3.util.deep(S); S2.genVersion = 2; // mode V2 avec reglages V3 dormants
const dormant = GTS3.toProject(S2);
ok(dormant.v === 2 && dormant.genVersion === 2 && dormant.v3instances && dormant.v3instances.length === 2 && dormant.v3tracks, 'toProject en mode V2 conserve les instances dormantes (v:2, genVersion:2)');
const dr = GTS3.sanitizeProject(JSON.parse(JSON.stringify(dormant)));
ok(dr.ok && dr.state.v3instances && dr.state.v3instances.length === 2 && dr.state.genVersion === 2 && dr.state.v3tracks.length === 2, 'conteneur V2 avec v3instances dormantes : conserve sans perte');
const bad = GTS3.util.deep(p1); bad.v3instances[0].params['acid.mystere'] = 1;
const br = GTS3.sanitizeProject(bad);
ok(!br.ok && /inconnu/.test(br.error), 'projet avec parametre inconnu refuse explicitement');
const badBind = GTS3.util.deep(p1); badBind.v3tracks[0].instrumentId = 'ghost';
const bb = GTS3.sanitizeProject(badBind);
ok(bb.ok && bb.notes.some(n => /sans instance/.test(n)) && bb.state.v3instances.some(i => i.instanceId === 'acid-A'), 'reference orpheline : projet conserve + note, instance non perdue');
const badRole = GTS3.util.deep(p1); badRole.v3tracks[0].roleId = 'lead';
ok(!GTS3.sanitizeProject(badRole).ok, 'liaison vers role non-acid refusee');
const thrown = (() => { try { GTS3.toProject(bad); return false; } catch (e) { return true; } })();
ok(thrown, 'toProject refuse un projet avec parametre inconnu');
console.log(fail ? fail + ' echec(s) sur ' + pass + ' ok' : 'tout est vert (' + pass + ')');
process.exit(fail ? 1 : 0);
