#!/usr/bin/env node
'use strict';
/* Compatibilité V2 ↔ V3 : `node tests/v3/test-v3-compat.js`. Les fonctions V2 (sanitizeState, generateAll, exportFiles…) sont celles du
   moteur V2.2 NON modifié, chargées dans le même contexte que V3. */
const { load } = require('./load.js'), { ok, eq, fin } = require('./h.js');
const { E, GTS3 } = load(); const J = JSON.stringify;
const fresh = (st, seed) => { const S = E.newState(); S.seed = seed; E.applyStyle(S, st); E.generateAll(S); return S; };
const v3of = (st, seed) => { const S = fresh(st, seed); S.genVersion = 3; S.dna = GTS3.dna.sanitize(undefined, []); GTS3.run(S, { mode: 'all' }); return S; };

console.log('== C1 projets V2 : le chemin V3 ne change rien');
for (const st of ['acid', 'hardtek', 'core', 'tribe']) for (const seed of [1, 303, 54321]) {
  const S = fresh(st, seed), o = JSON.parse(J(S));
  const a = E.sanitizeState(JSON.parse(J(o))), b = GTS3.sanitizeProject(JSON.parse(J(o)));
  ok(b.isV3 === false && J(a.state) === J(b.state) && J(a.notes) === J(b.notes), 'C1 ' + st + '/' + seed + ' : sanitizeProject(V2) ≡ sanitizeState(V2), même état, mêmes notes');
}
{ const S = fresh('hardtek', 5); const before = J(E.exportFiles(S, 8, false).map(f => [f.name, Array.from(f.data)])); load(); // recharge V3 : les exports V2 restent identiques
  ok(J(E.exportFiles(fresh('hardtek', 5), 8, false).map(f => [f.name, Array.from(f.data)])) === before, 'C1b export MIDI V2 identique avec les modules V3 chargés (génération V2 non perturbée)'); }

console.log('== C2 aller-retour V3');
{ const S = v3of('hardtek', 303), p = GTS3.toProject(S);
  ok(p.v === 3 && p.genVersion === 3 && p.dna.grammar === 'hardtek' && p.v3.generator === GTS3.GENERATOR_VERSION, 'C2 fichier V3 : v:3, genVersion, dna, v3{app,generator,format}');
  const r = GTS3.sanitizeProject(JSON.parse(J(p))); ok(r.ok && r.isV3 && r.notes.length === 0, 'C2 relecture V3 sans note');
  ok(J(r.state.tracks) === J(S.tracks) && J(r.state.dna) === J(S.dna) && r.state.genVersion === 3, 'C2 pistes et DNA identiques après aller-retour');
  const r2 = GTS3.sanitizeProject(JSON.parse(J(r.state))); ok(r2.ok && r2.isV3 && J(r2.state.tracks) === J(S.tracks), 'C2 forme « sauvegarde auto » (v:2 + genVersion:3 + dna) acceptée');
  const down = E.sanitizeState(JSON.parse(J(p))); ok(!down.ok, 'C2 V2.2 REFUSE explicitement un fichier v:3 (' + down.error + ') au lieu de perdre le DNA en silence'); }


console.log('== C3b export V2 refuse les instruments V3 non representables');
{
  const S = v3of('hardtek', 303);
  S.v3tracks = [{
    trackId: 'v3-drum-kick', instrumentId: 'v3-drum-kick-inst', roleId: 'kick',
    name: 'Kick V3', enabled: true,
    generator: { type: 'manual', id: 'manual', params: {} },
    pattern: { patternId: 'kick-pattern', length: 1, steps: [{ on: true, velocity: 110, note: 36, duration: 1, accent: false, slide: false, probability: 100, offset: 0, ratchet: 1, n: 0 }] },
    instrument: { family: 'drum', engineId: 'drum-808-v1', presetId: null, params: {} },
    mixer: { gain: 1, pan: 0, mute: false, solo: false, groupId: null, sends: {} },
    midi: { enabled: false, port: '', channel: 10 }
  }];
  let rejected = false, message = '';
  try { GTS3.exportV2(S); } catch (e) { rejected = true; message = e.message; }
  ok(rejected && message.includes('piste(s) V3') && message.includes('perte de donnees'),
    'C3b exportV2 refuse une piste V3 non representable au lieu de la supprimer silencieusement');
  ok(S.v3tracks.length === 1 && S.v3tracks[0].trackId === 'v3-drum-kick',
    'C3b un refus exportV2 ne modifie pas le projet source');
}
{
  const S = v3of('hardtek', 304);
  S.v3instances = [{ instanceId: 'acid-instance', engineId: 'gts-synth', params: { 'acid.cut': 0.7 } }];
  let rejected = false;
  try { GTS3.exportV2(S); } catch (e) { rejected = true; }
  ok(rejected, 'C3b exportV2 refuse aussi de perdre une instance V3 meme sans piste liee');
}

console.log('== C3 export compatible V2');
{ const S = v3of('hardtek', 303), x = GTS3.exportV2(S);
  ok(x.v === 2 && !('dna' in x) && !('genVersion' in x) && !('v3' in x), 'C3 export V2 : v:2, sans dna/genVersion/v3');
  const r = E.sanitizeState(JSON.parse(J(x))); ok(r.ok && r.notes.length === 0, 'C3 lisible par sanitizeState V2 sans aucune note');
  ok(J(r.state.tracks.map(t => t.steps)) === J(S.tracks.map(t => t.steps)), 'C3 tous les pas conservés');
  ok(J(S).includes('"dna"') && S.genVersion === 3, 'C3 l\'export ne modifie pas S'); }

console.log('== C4 entrées hostiles / futures');
{ const base = GTS3.toProject(v3of('hardtek', 7));
  const t = (mut, m, expectOk) => { const o = JSON.parse(J(base)); mut(o); const r = GTS3.sanitizeProject(o); ok(r.ok === expectOk, 'C4 ' + m + (r.ok ? ' (notes : ' + r.notes.length + ')' : ' → refusé : ' + r.error)); return r; };
  t(o => { o.v = 4; }, 'v:4 inconnu refusé', false); t(o => { o.genVersion = 9; }, 'genVersion inconnue refusée', false); t(o => { o.genVersion = '3'; }, 'genVersion texte refusée', false);
  let r = t(o => { delete o.dna; }, 'dna absent → préréglage + note', true); ok(r.notes.some(n => /DNA absent/.test(n)) && r.state.dna.grammar === 'hardtek', 'C4 note « DNA absent » et préréglage appliqué');
  r = t(o => { o.dna.grammar = 'zzz'; o.dna.energy = 7; }, 'DNA corrompu → corrigé', true); ok(r.notes.length >= 1 && r.state.dna.energy === 1, 'C4 corrections notées');
  t(o => { o.tracks = 'x'; }, 'pistes invalides refusées (comme V2)', false);
  for (const junk of [null, 5, 'x', [], undefined]) { const r2 = GTS3.sanitizeProject(junk); ok(r2.ok === false, 'C4 entrée ' + J(junk) + ' refusée sans exception'); } }

console.log('== C5 format de pas, évolution, polymétrie, export MIDI');
{ for (const seed of [1, 99, 303]) {
    const S = v3of('hardtek', seed);
    ok(S.tracks.every(t => t.steps.length === t.len && t.steps.every(s => Object.keys(s).sort().join() === 'a,l,n,o,on,p,s,v')), 'C5 seed ' + seed + ' : tous les pas respectent le format V2');
    ok(E.cycleSteps(S) === 32 || E.cycleSteps(S) === 96 || E.cycleSteps(S) % 32 === 0, 'C5 cycle polymétrique calculé par V2 sur pistes 32/32/32/16/16/32 : ' + E.cycleSteps(S) + ' pas');
    const files = E.exportFiles(S, 8, false); ok(files.some(f => f.name.endsWith('.mid')) && files.every(f => f.data.length > 0), 'C5 export MIDI fonctionne sur un projet V3 (' + files.length + ' fichiers)');
    const ev = E.renderEvents(S, 8, false); ok(ev.length > 100, 'C5 renderEvents : ' + ev.length + ' événements sur 8 mesures'); }
  const S = v3of('hardtek', 303); S.evo.on = 1; S.evo.bars = 1; S.evo.amt = .5;
  const ps = E.playState(S); const kickBase = J(S.tracks.find(t => t.id === 'kick').steps.map(s => s.on).filter((x, i) => i % 4 === 0)); 
  for (let b = 1; b <= 16; b++) E.evoBar(S, ps.P, ps.B, b);
  const kickEvo = ps.P.tracks.find(t => t.id === 'kick'); ok([0, 4, 8, 12, 16, 20, 24, 28].filter(i => kickEvo.steps[i].on).length >= 7, 'C5 évolution V2 sur piste V3 : les ancres (core) résistent (≥ 7/8 après 16 mesures à 50 %)');
  ok(J(S.tracks.find(t => t.id === 'kick').steps.map(s => s.on).filter((x, i) => i % 4 === 0)) === kickBase, 'C5 l\'évolution ne modifie pas la base S'); }
console.log('== C6 bascule V2 <-> V3 sans perte');
{ const S = v3of('hardtek', 303); S.dna.relations[2].strength = .25; S.dna.energy = .8; const tracks0 = J(S.tracks);
  S.genVersion = 2;                                            // retour explicite en mode V2 : DNA conservé en mémoire
  const p = GTS3.toProject(S); ok(p.v === 2 && p.genVersion === 2 && p.dna.energy === .8, 'C6 fichier en mode V2 : v:2, genVersion:2, DNA dormant conservé');
  const down = E.sanitizeState(JSON.parse(J(p))); ok(down.ok && down.state.tracks.length === 6, 'C6 un V2.2 lit ce fichier comme un projet V2 (DNA ignoré, pistes intactes)');
  const r = GTS3.sanitizeProject(JSON.parse(J(p))); ok(r.ok && r.state.genVersion === 2 && r.state.dna.energy === .8 && r.state.dna.relations[2].strength === .25 && J(r.state.tracks) === tracks0, 'C6 relecture V3 : DNA et force 25 % retrouvés, pistes identiques');
  r.state.genVersion = 3; ok(J(r.state.tracks) === tracks0, 'C6 repasser en V3 ne modifie aucune piste'); }
console.log('== C7 réglages MIDI dans les projets');
{ const S = fresh('hardtek', 21); S.v3midi = GTS3.midi.sanitizeConf({ sync: { mode: 'master', outputs: ['A'] }, routes: { kick: { port: 'B' } }, ccMaps: [{ id: 'x', cc: 21, target: { type: 'track', id: 'acid' } }] }, []);
  const auto = GTS3.sanitizeProject(JSON.parse(J(S))); ok(auto.ok && !auto.isV3 && J(auto.state.v3midi) === J(S.v3midi) && auto.state.genVersion === undefined, 'C7 autosave d\'un projet en mode V2 : réglages MIDI conservés, toujours en mode V2');
  const p = GTS3.toProject(S); ok(p.v === 2 && p.genVersion === 2 && !!p.v3midi, 'C7 fichier en mode V2 : réglages MIDI conservés (v:2, genVersion:2)'); ok(E.sanitizeState(JSON.parse(J(p))).ok, 'C7 … et lisible par V2.2');
  const V = v3of('hardtek', 21); V.v3midi = S.v3midi; const r = GTS3.sanitizeProject(JSON.parse(J(GTS3.toProject(V)))); ok(r.ok && r.isV3 && J(r.state.v3midi) === J(S.v3midi), 'C7 fichier V3 : réglages MIDI aller-retour identiques');
  ok(!('v3midi' in GTS3.exportV2(V)), 'C7 export compatible V2 : sans réglages MIDI');
  const bad = GTS3.sanitizeProject({ ...JSON.parse(J(S)), v3midi: { sync: { mode: 'x' }, routes: { zz: 1 }, ccMaps: 'n' } }); ok(bad.ok && bad.state.v3midi.sync.mode === 'internal' && bad.notes.length >= 1, 'C7 réglages MIDI corrompus : corrigés avec notes'); }
fin();
