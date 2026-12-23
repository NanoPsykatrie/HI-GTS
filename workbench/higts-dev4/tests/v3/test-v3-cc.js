#!/usr/bin/env node
'use strict';
/* Control Change configurables V3 : `node tests/v3/test-v3-cc.js` — logique pure, SIMULATION (aucun matériel). */
const { load } = require('./load.js'), { ok, eq, fin } = require('./h.js');
const { E, GTS3 } = load(); const C = GTS3.cc, J = JSON.stringify;
const S = E.newState(); S.seed = 303; S.dna = GTS3.dna.sanitize(undefined, []); S.genVersion = 3; S.tracks.find(t => t.id === 'acid').ch = 5;
const conf = { routes: { acid: { port: 'MB33' }, lead: { port: 'Sub' } }, devices: [{ id: 'sh1', name: 'Shruti', port: 'USB-2', channel: 7, ccs: [] }] };
const M = (o) => C.sanitizeMaps([Object.assign({ id: 'a', cc: 74, target: { type: 'track', id: 'acid' } }, o)], [])[0];

console.log('== K1 valeurs');
{ const m = M({}); eq([0, .5, 1].map(x => C.scale(m, x)), [0, 64, 127], 'K1 0..127 : 0→0, .5→64, 1→127');
  const r = M({ min: 20, max: 100 }); eq([0, .5, 1].map(x => C.scale(r, x)), [20, 60, 100], 'K1 plage min/max');
  const inv = M({ min: 20, max: 100, invert: true }); eq([0, .5, 1].map(x => C.scale(inv, x)), [100, 60, 20], 'K1 inversion');
  const rev = M({ min: 100, max: 20 }); eq([0, 1].map(x => C.scale(rev, x)), [100, 20], 'K1 min > max : plage descendante');
  ok([-5, NaN, 'x', null, 9].every(x => { const v = C.scale(m, x); return v >= 0 && v <= 127 && Number.isInteger(v); }), 'K1 entrées hors plage / invalides : toujours un entier 0..127'); }
console.log('== K2 canal, port, appareil');
{ let g = C.message(M({}), 1, S, conf); eq(g, { port: 'MB33', bytes: [0xB4, 74, 127], mapId: 'a' }, 'K2 piste ACID : canal de la piste (5 → 0xB4), port de la route');
  g = C.message(M({ channel: 12 }), .5, S, conf); ok(g.bytes[0] === 0xBB && g.port === 'MB33', 'K2 canal explicite prioritaire (12 → 0xBB)');
  g = C.message(M({ target: { type: 'device', id: 'sh1' }, cc: 21 }), 0, S, conf); eq(g, { port: 'USB-2', bytes: [0xB6, 21, 0], mapId: 'a' }, 'K2 appareil : canal et port du profil');
  g = C.message(M({ port: 'Autre' }), 1, S, conf); ok(g.port === 'Autre', 'K2 port explicite prioritaire'); g = C.message(M({ target: { type: 'track', id: 'kick' } }), 1, S, conf); ok(g.port === null, 'K2 sans route : port null (défaut de l\'environnement)');
  const two = C.sanitizeMaps([{ id: 'x', cc: 74, target: { type: 'device', id: 'sh1' } }, { id: 'y', cc: 74, target: { type: 'track', id: 'lead' } }], []).map(m => C.message(m, 1, S, conf)); ok(two[0].port !== two[1].port && two[0].bytes[0] !== two[1].bytes[0], 'K2 plusieurs appareils : même numéro de CC, ports et canaux distincts'); }
console.log('== K3 init et désactivation');
{ const maps = C.sanitizeMaps([{ id: 'i1', cc: 71, init: 40, target: { type: 'track', id: 'acid' } }, { id: 'i2', cc: 74, init: 90, enabled: false }, { id: 'i3', cc: 10 }], []);
  eq(C.initMessages(maps, S, conf).map(x => x.bytes), [[0xB4, 71, 40]], 'K3 seuls les mappings actifs avec valeur initiale produisent un message'); }
console.log('== K4 automations (lanes)');
{ const ramp = { type: 'ramp', from: 0, to: 1, bars: 4, mode: 'loop' }; ok([0, 1, 2, 3, 4].map(b => +C.laneValue(ramp, b, 1, 'r').toFixed(2)).join() === '0,0.25,0.5,0.75,0', 'K4 rampe : 0→1 sur 4 mesures puis boucle');
  const pp = { type: 'ramp', from: 0, to: 1, bars: 4, mode: 'pingpong' }; ok([0, 1, 2, 3, 4].map(b => +C.laneValue(pp, b, 1, 'r').toFixed(2)).join() === '0,0.5,1,0.5,0', 'K4 aller-retour');
  const st = { type: 'steps', values: [0, 1, .5], every: 'bar' }; ok([0, 1, 2, 3].map(b => C.laneValue(st, b, 1, 's')).join() === '0,1,0.5,0', 'K4 pas par mesure, cyclique');
  const r1 = [0, 1, 2, 3, 4, 5].map(b => C.laneValue({ type: 'random', base: .5, amp: .4, every: 2 }, b, 303, 'z')), r2 = [0, 1, 2, 3, 4, 5].map(b => C.laneValue({ type: 'random', base: .5, amp: .4, every: 2 }, b, 303, 'z'));
  ok(J(r1) === J(r2) && r1[0] === r1[1] && r1[2] !== r1[0] && r1.every(x => x >= .1 && x <= .9), 'K4 aléatoire déterministe, constant pendant 2 mesures, borné par base ± amp');
  ok(C.laneValue({ type: 'random', base: .5, amp: .4, every: 1 }, 3, 1, 'z') !== C.laneValue({ type: 'random', base: .5, amp: .4, every: 1 }, 3, 2, 'z'), 'K4 la graine du projet change l\'aléatoire');
  const maps = C.sanitizeMaps([{ id: 'r', cc: 74, target: { type: 'track', id: 'acid' }, source: { kind: 'lane', lane: ramp } }, { id: 'd', cc: 20, target: { type: 'track', id: 'lead' }, source: { kind: 'dna', param: 'energy' } }, { id: 'm', cc: 30, source: { kind: 'manual' } }], []);
  const last = new Map(); const ev0 = C.eventsForTick(maps, S, conf, 0, last); ok(ev0.length === 2 && ev0.some(e => e.mapId === 'd' && e.bytes[2] === Math.round(S.dna.energy * 127)), 'K4 1er pas : lane + DNA émis, manuel jamais automatisé');
  ok(C.eventsForTick(maps, S, conf, 0, last).length === 0, 'K4 même position : rien (message envoyé seulement si la valeur MIDI change)');
  let total = 0; for (let t = 1; t <= 64; t++) total += C.eventsForTick(maps, S, conf, t, last).length; ok(total > 20 && total <= 64, 'K4 rampe sur 4 mesures : ' + total + ' changements de valeur sur 64 pas (≤ 1 par pas)');
  S.dna.energy = .2; ok(C.eventsForTick(maps, S, conf, 65, last).some(e => e.mapId === 'd' && e.bytes[2] === Math.round(.2 * 127)), 'K4 lien paramètre GTS : un changement de DNA.energy produit un CC'); S.dna.energy = .6; }
console.log('== K5 assainissement et profils');
{ const junk = [null, 5, 'x', [], { cc: 999, min: -4, max: 'z', channel: 40, target: { type: 'track', id: 'banjo' }, source: { kind: 'magie' } }, { id: 'a' }, { id: 'a' }];
  const notes = []; const out = C.sanitizeMaps(junk, notes); ok(out.length === 3 && out.every(m => m.cc >= 0 && m.cc <= 127 && m.min >= 0 && m.max <= 127 && (m.channel === null || (m.channel >= 1 && m.channel <= 16)) && m.target.id), 'K5 entrées hostiles : valeurs ramenées dans les plages, pistes inconnues corrigées'); ok(new Set(out.map(m => m.id)).size === 3, 'K5 identifiants uniques'); ok(notes.length >= 3, 'K5 corrections notées (' + notes.length + ')');
  ok(J(C.sanitizeMaps(out, [])) === J(out), 'K5 idempotent'); ok(C.sanitizeMaps('x', []).length === 0 && C.sanitizeDevices(undefined, []).length === 0, 'K5 non-tableaux : listes vides');
  const dev = C.sanitizeDevices([{ id: 'mb', name: 'MB33', port: 'p', channel: 3, ccs: [{ cc: 74, name: 'Cutoff', min: 0, max: 127, def: 64 }, { cc: 300 }] }], [])[0]; ok(dev.ccs.length === 2 && dev.ccs[1].cc === 127, 'K5 profil : CC hors plage ramené à 127 (pas inventé : à corriger par l\'utilisateur)');
  const back = C.importDevice(C.exportDevice(dev)); ok(back.ok && J(back.device) === J(dev), 'K5 export/import d\'un profil : aller-retour identique'); ok(!C.importDevice('{"a":1}').ok && !C.importDevice('pas du json').ok, 'K5 import : fichier étranger / illisible refusé');
  const mm = C.mapsFromDevice(dev); ok(mm.length === 2 && mm.every(m => !m.enabled && m.target.id === 'mb'), 'K5 maps depuis un profil : désactivées par défaut (le musicien décide)');
  ok(J(C.template().ccs) === '[]', 'K5 modèle de profil vide : AUCUN CC prédéfini (pas d\'invention)'); ok(C.learn([0xB2, 74, 90]).cc === 74 && C.learn([0xB2, 74, 90]).channel === 3 && C.learn([0x90, 1, 1]) === null, 'K5 MIDI learn : lit canal / CC / valeur, ignore les notes'); }
console.log('== K6 octets toujours valides (propriété)');
{ let bad = 0, n = 0; let seed = 99; const rnd = () => (seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296;
  for (let i = 0; i < 2000; i++) { const m = C.sanitizeMaps([{ cc: rnd() * 400 - 100, min: rnd() * 300 - 50, max: rnd() * 300 - 50, channel: rnd() < .3 ? null : rnd() * 30, invert: rnd() < .5, target: { type: 'track', id: ['kick', 'acid', 'lead'][i % 3] } }], [])[0]; const g = C.message(m, rnd() * 3 - 1, S, conf); n++; if (!GTS3.midi.validBytes(g.bytes)) bad++; }
  ok(bad === 0, 'K6 2000 mappings aléatoires : ' + n + ' messages, 0 octet invalide'); }
fin();
