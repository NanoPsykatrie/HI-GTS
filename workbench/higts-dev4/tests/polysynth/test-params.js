'use strict';
/* Tests unitaires du contrat de paramètres POLYSYNTH (module pur, sans DOM ni Web Audio). */
const { loadPoly, createSuite } = require('./harness');
const { PolySynthParams: P } = loadPoly();
const s = createSuite('POLYSYNTH paramètres');

const fresh = () => P.defaults();
const has = (notes, needle) => notes.some(n => String(n).includes(needle));

/* ---------- 1. API et constantes ---------- */
for (const fn of ['defaults', 'sanitize', 'applyParam', 'getDefault', 'divisionCyclesPerBeat', 'activeOscCount', 'descriptors', 'groups', 'clone']) {
  s.eq(typeof P[fn], 'function', 'API : ' + fn + '() est une fonction');
}
s.eq(P.ENGINE_ID, 'polysynth-v1', 'ENGINE_ID');
s.eq(P.ENGINE_VERSION, 1, 'ENGINE_VERSION');
s.eq(P.SCHEMA_VERSION, 1, 'SCHEMA_VERSION');
s.eq(P.MAX_MATRIX_ROWS, 64, 'MAX_MATRIX_ROWS = 64');
s.ok(P.WAVES.includes('sine') && P.WAVES.includes('saw') && P.WAVES.includes('square') && P.WAVES.includes('pulse') && P.WAVES.includes('triangle') && P.WAVES.includes('noise'), 'les 6 formes d\'onde sont déclarées');
s.ok(P.FILTER_TYPES.join(',') === 'lp,hp,bp,notch', 'les 4 types de filtre sont déclarés');
s.ok(P.MOD_SOURCES.includes('lfo1') && P.MOD_SOURCES.includes('voiceRandom'), 'sources de modulation déclarées');
s.ok(Object.isFrozen(P.WAVES) && Object.isFrozen(P.LFO_WAVES) && Object.isFrozen(P.MOD_SOURCES) && Object.isFrozen(P.MOD_DESTINATIONS), 'les constantes exportées sont figées');
s.ok(Object.isFrozen(P.SPEC), 'SPEC est figé (pas de corruption externe)');
s.ok(Object.isFrozen(P.SPEC_LIST), 'SPEC_LIST est figé (pas de corruption externe)');

/* ---------- 2. defaults / getDefault / cohérence ---------- */
const d1 = fresh(), d2 = fresh();
s.deepEq(d1, d2, 'defaults() est déterministe');
s.ok(d1 !== d2, 'defaults() retourne un nouvel objet à chaque appel');
s.eq(Object.keys(d1).length, P.SPEC_LIST.length, 'defaults() contient exactement une clé par descripteur');
s.eq(d1['master.volume'], 0.8, 'default master.volume');
s.eq(d1.bpm, 120, 'default bpm');
s.eq(d1.polyphony, 16, 'default polyphonie');
s.eq(d1['voice.stealing'], 'oldest', 'default voice.stealing');
s.eq(d1['unison.count'], 1, 'default unison.count');
s.ok(d1['osc1.enabled'] === true && d1['osc2.enabled'] === true && d1['osc3.enabled'] === false, 'oscillateurs 1 et 2 actifs par défaut, osc3 inactif');
s.eq(d1['filter.cutoff'], 2400, 'default filter.cutoff');
s.eq(d1['ampEnv.sustain'], 0.75, 'default ampEnv.sustain');
s.ok(d1['lfo1.wave'] === 'sine' && d1['lfo2.wave'] === 'triangle' && d1['lfo3.wave'] === 'random', 'formes LFO par défaut');
s.eq(d1['fx.enabled'], false, 'default fx.enabled');
s.eq(d1['midi.bendRange'], 2, 'default midi.bendRange');
s.deepEq(d1.modMatrix, [], 'default modMatrix vide');
s.ok(d1.modMatrix !== d2.modMatrix, 'modMatrix : tableau neuf à chaque defaults()');
d1.bpm = 999; d1.modMatrix.push({ source: 'lfo1', destination: 'pitch', depth: 1 });
s.eq(fresh().bpm, 120, 'modifier un objet defaults() ne pollue pas le suivant');
s.eq(fresh().modMatrix.length, 0, 'modifier modMatrix retourné ne pollue pas le suivant');

const names = P.SPEC_LIST.map(d => d.name);
s.eq(new Set(names).size, names.length, 'aucun nom de descripteur dupliqué');
let defaultsOk = true, defaultProblems = [];
for (const d of P.SPEC_LIST) {
  const def = P.getDefault(d.name);
  const r = P.applyParam({}, d.name, def);
  if (!r.ok) { defaultsOk = false; defaultProblems.push(d.name + ' refusé: ' + r.error); continue; }
  const round = P.sanitize({ [d.name]: def });
  if (round.notes.length !== 0) { defaultsOk = false; defaultProblems.push(d.name + ' note inattendue: ' + round.notes.join('; ')); }
  if (d.type === 'matrix') { if (!Array.isArray(def) || def.length !== 0) { defaultsOk = false; defaultProblems.push(d.name + ' matrice par défaut non vide'); } }
  else if (d.type === 'number' || d.type === 'int') {
    if (!Number.isFinite(def) || def < d.min || def > d.max) { defaultsOk = false; defaultProblems.push(d.name + ' default hors bornes'); }
  } else if (d.type === 'bool') { if (typeof def !== 'boolean') { defaultsOk = false; defaultProblems.push(d.name + ' default non booléen'); } }
  else if (d.type === 'enum' || d.type === 'division') {
    if (!d.values.includes(def)) { defaultsOk = false; defaultProblems.push(d.name + ' default absent des valeurs'); }
  } else { defaultsOk = false; defaultProblems.push(d.name + ' type inconnu ' + d.type); }
  if (JSON.stringify(def) !== JSON.stringify(d.default)) { defaultsOk = false; defaultProblems.push(d.name + ' getDefault ≠ descriptor.default'); }
}
s.ok(defaultsOk, 'chaque valeur par défaut est valide, dans les bornes et acceptée sans note', defaultProblems.join(' | '));

const ga = P.getDefault('ampEnv.attack'), gb = P.getDefault('ampEnv.attack');
s.eq(ga, gb, 'getDefault() déterministe');
s.eq(P.getDefault('inconnu'), undefined, 'getDefault(paramètre inconnu) = undefined');
s.eq(P.getDefault('toString'), undefined, 'getDefault(clé prototype) = undefined');
s.eq(P.getDefault('__proto__'), undefined, 'getDefault(__proto__) = undefined');
const gm1 = P.getDefault('modMatrix'), gm2 = P.getDefault('modMatrix');
s.deepEq(gm1, [], 'getDefault(modMatrix) = []');
s.ok(gm1 !== gm2, 'getDefault(modMatrix) retourne un tableau neuf');

/* ---------- 3. descriptors / groups / SPEC ---------- */
const desc = P.descriptors();
s.eq(desc.length, P.SPEC_LIST.length, 'descriptors() a la même longueur que SPEC_LIST');
s.deepEq(desc.map(d => d.name), names, 'descriptors() conserve l\'ordre et les noms');
const d0 = P.SPEC_LIST[0];
s.ok(d0 !== desc[0], 'descriptors() retourne des copies');
s.ok(d0.default === desc[0].default, 'descripteurs : default scalaire identique');
let descOk = true, descProblems = [];
for (const d of desc) {
  if (typeof d.name !== 'string' || typeof d.group !== 'string' || typeof d.label !== 'string') { descOk = false; descProblems.push('métadonnées manquantes: ' + d.name); }
  if (d.type === 'number' || d.type === 'int') {
    if (!Number.isFinite(d.min) || !Number.isFinite(d.max) || d.min > d.max || d.default < d.min || d.default > d.max) { descOk = false; descProblems.push('bornes incohérentes: ' + d.name); }
  }
  if ((d.type === 'enum' || d.type === 'division') && (!Array.isArray(d.values) || d.values.length === 0 || !d.values.includes(d.default))) { descOk = false; descProblems.push('valeurs incohérentes: ' + d.name); }
}
s.ok(descOk, 'descripteurs : métadonnées, bornes et valeurs cohérentes', descProblems.join(' | '));
const waveDesc = desc.find(d => d.name === 'osc1.wave');
const waveValuesBefore = waveDesc.values.slice();
waveDesc.values.push('__pollue__');
waveDesc.label = 'pollué';
s.ok(!P.descriptors().find(d => d.name === 'osc1.wave').values.includes('__pollue__'), 'muter descriptors() ne pollue pas les appels suivants');
s.eq(P.descriptors().find(d => d.name === 'osc1.wave').label, "Forme d'onde OSC1", 'muter un label de descripteur ne pollue pas');
s.deepEq(P.descriptors().find(d => d.name === 'osc1.wave').values, waveValuesBefore, 'liste de valeurs des descripteurs non polluée');

const groups = P.groups();
for (const g of ['master', 'voice', 'unison', 'osc1', 'osc2', 'osc3', 'filter', 'ampEnv', 'filterEnv', 'modEnv', 'lfo1', 'lfo2', 'lfo3', 'matrix', 'fx', 'midi']) {
  s.ok(Array.isArray(groups[g]) && groups[g].length > 0, 'groupe présent et non vide : ' + g);
}
const flatGroups = Object.keys(groups).reduce((a, g) => a.concat(groups[g]), []);
s.eq(flatGroups.length, names.length, 'groups() couvre chaque paramètre une seule fois');
s.deepEq(flatGroups.slice().sort(), names.slice().sort(), 'groups() contient exactement les noms de SPEC_LIST');
let groupMapOk = true;
for (const d of P.SPEC_LIST) if (!groups[d.group] || !groups[d.group].includes(d.name)) groupMapOk = false;
s.ok(groupMapOk, 'chaque paramètre est dans le groupe déclaré par son descripteur');
groups.master.push('__pollue__');
s.ok(!P.groups().master.includes('__pollue__'), 'muter groups() ne pollue pas les appels suivants');
s.ok(Object.isFrozen(P.SPEC['bpm']) && P.SPEC['bpm'].name === 'bpm' && P.SPEC['inconnu'] === undefined, 'SPEC expose les descripteurs figés');

/* Paramètres fx.* conservés explicitement (décision mixer à venir, non supprimés) */
const fxNames = Object.keys(P.SPEC).filter(k => k.startsWith('fx.'));
s.ok(fxNames.length >= 20, 'les paramètres fx.* sont toujours présents (' + fxNames.length + ')');
s.ok('fx.enabled' in d1 && 'fx.chorus.mix' in d1 && 'fx.delay.time' in d1 && 'fx.reverb.decay' in d1 && 'fx.distortion.drive' in d1 && 'fx.saturation.drive' in d1 && 'fx.phaser.mix' in d1, 'paramètres fx principaux présents');
const fxDestinations = P.MOD_DESTINATIONS.filter(k => k.startsWith('fx.'));
s.ok(fxDestinations.length === 15, 'destinations de modulation fx.* toujours déclarées (15)');
s.ok(fxDestinations.every(k => !!P.SPEC[k]), 'chaque destination fx.* correspond à un paramètre fx.* déclaré');

/* ---------- 4. divisionCyclesPerBeat ---------- */
const divisions = [
  ['1/1', 0.25], ['1/2', 0.5], ['1/4', 1], ['1/8', 2], ['1/16', 4], ['1/32', 8],
  ['1/4T', 1.5], ['1/8T', 3], ['1/16T', 6],
  ['1/4D', 2 / 3], ['1/8D', 4 / 3], ['1/16D', 8 / 3]
];
for (const [div, expected] of divisions) s.near(P.divisionCyclesPerBeat(div), expected, 1e-12, 'division ' + div + ' = ' + expected + ' cycle(s)/temps');
for (const bad of ['', null, undefined, 0, 1, 123, {}, [], 'bogus', '1/0', '0/4', '00/00', '1/4X', '1/4TT', ' 1/4', '1 / 4', '1/-4', '1/4 ', 'T', 'D']) {
  s.eq(P.divisionCyclesPerBeat(bad), null, 'division invalide → null : ' + JSON.stringify(bad));
}

/* ---------- 5. sanitize ---------- */
const def = fresh();
const rMissing = P.sanitize(undefined);
s.deepEq(rMissing.params, def, 'sanitize(undefined) = defaults');
s.eq(rMissing.notes.length, 0, 'sanitize(undefined) sans note par défaut');
s.eq(P.sanitize(null).notes.length, 0, 'sanitize(null) sans note par défaut');
s.ok(has(P.sanitize(undefined, { strictMissing: true }).notes, 'absents'), 'strictMissing signale les paramètres absents');
for (const bad of [[], [1, 2], 'texte', 42, true, false, () => 1]) {
  const r = P.sanitize(bad);
  s.deepEq(r.params, def, 'entrée non-objet → defaults : ' + typeof bad);
  s.ok(r.notes.length === 1, 'entrée non-objet → une note : ' + typeof bad);
}
s.deepEq(P.sanitize({}), { params: def, notes: [] }, 'sanitize({}) = defaults sans note');

const inputPartial = {
  bpm: 140,
  'osc1.wave': 'pulse',
  'filter.enabled': false,
  modMatrix: [{ source: 'lfo1', destination: 'filter.cutoff', depth: 2.5 }]
};
const rPartial = P.sanitize(inputPartial);
s.eq(rPartial.params.bpm, 140, 'sanitize : valeur valide conservée');
s.eq(rPartial.params['osc1.wave'], 'pulse', 'sanitize : enum valide conservé');
s.eq(rPartial.params['filter.enabled'], false, 'sanitize : booléen valide conservé');
s.eq(rPartial.params['filter.cutoff'], 2400, 'sanitize : paramètre absent → défaut');
s.eq(rPartial.params.modMatrix.length, 1, 'sanitize : ligne de matrice valide conservée');
s.eq(rPartial.notes.length, 0, 'sanitize : entrée valide sans note');

for (const key of ['osc1.bogus', 'constructor', 'toString', 'hasOwnProperty']) {
  const r = P.sanitize({ [key]: 1 });
  s.ok(r.notes.length === 1 && has(r.notes, key), 'paramètre inconnu ignoré et noté : ' + key);
  s.deepEq(r.params, def, 'paramètre inconnu laisse les défauts intacts : ' + key);
}
const protoInput = JSON.parse('{"__proto__":{"bpm":999},"bpm":130}');
const protoRes = P.sanitize(protoInput);
s.eq(protoRes.params.bpm, 130, 'sanitize ignore la clé __proto__ comme paramètre');
s.ok(has(protoRes.notes, '__proto__'), 'sanitize note la clé __proto__ ignorée');
s.ok(!Object.prototype.hasOwnProperty.call(protoRes.params, '__proto__') && ({}).bpm === undefined, 'sanitize ne pollue pas Object.prototype');

const inherited = Object.create({ bpm: 200 });
s.eq(P.sanitize(inherited).params.bpm, 120, 'propriétés héritées ignorées');
s.eq(P.sanitize({ bpm: 150 }).params.bpm, 150, 'propriété propre conservée');

const invalidValues = [
  ['bpm', '120'], ['bpm', null], ['bpm', true], ['bpm', NaN], ['bpm', Infinity], ['bpm', -Infinity], ['bpm', {}],
  ['osc1.wave', 'sawtooth'], ['osc1.wave', null], ['osc1.wave', 1],
  ['filter.enabled', 1], ['filter.enabled', 'true'], ['filter.enabled', null],
  ['lfo1.sync', '1/64'], ['lfo1.sync', 4], ['lfo1.sync', null],
  ['polyphony', '16'], ['polyphony', NaN], ['polyphony', 3.2 + ''],
  ['modMatrix', 'pas-un-tableau'], ['modMatrix', {}], ['modMatrix', null], ['modMatrix', 42]
];
for (const [key, val] of invalidValues) {
  const r = P.sanitize({ [key]: val });
  const label = key + '=' + (typeof val === 'number' && Number.isNaN(val) ? 'NaN' : String(val));
  s.deepEq(r.params[key], def[key], 'valeur invalide → défaut : ' + label);
  s.ok(r.notes.length >= 1 && has(r.notes, key), 'valeur invalide → note : ' + label);
}

const clamps = [
  ['master.volume', -1, 0], ['master.volume', 5, 2],
  ['bpm', 0, 20], ['bpm', 1e9, 300],
  ['filter.cutoff', 0, 20], ['filter.cutoff', 1e9, 20000],
  ['filter.resonance', -5, 0], ['filter.resonance', 5, 1],
  ['osc1.pw', 0, 0.05], ['osc1.pw', 1, 0.95],
  ['voice.pan', -9, -1], ['voice.pan', 9, 1],
  ['unison.detune', -999, 0], ['unison.detune', 999, 100],
  ['polyphony', 0, 1], ['polyphony', 1000, 64], ['polyphony', -7, 1],
  ['unison.count', 0, 1], ['unison.count', 99, 8],
  ['osc1.semi', 100, 24], ['osc1.octave', -100, -4]
];
for (const [key, val, expected] of clamps) {
  const r = P.sanitize({ [key]: val });
  s.eq(r.params[key], expected, 'borne : ' + key + ' ' + val + ' → ' + expected);
  s.ok(r.notes.length >= 1 && has(r.notes, key) && has(r.notes, 'hors plage'), 'borne → note hors plage : ' + key + ' ' + val);
}
s.eq(P.sanitize({ polyphony: 3.6 }).params.polyphony, 4, 'entier : arrondi 3.6 → 4');
s.eq(P.sanitize({ polyphony: 3.6 }).notes.length, 0, 'entier dans les bornes : aucune note');
s.eq(P.sanitize({ polyphony: 16.4 }).params.polyphony, 16, 'entier : arrondi 16.4 → 16');

/* ---------- 6. matrice de modulation ---------- */
const rowValid = { source: 'lfo1', destination: 'filter.cutoff', depth: 1.5 };
const rowValid2 = { source: 'lfo2', destination: 'amp', depth: -3 };
const malformed = [
  rowValid,
  null,
  [],
  'ligne',
  { source: 'inconnue', destination: 'pitch', depth: 1 },
  { source: 'lfo1', destination: 'inconnue', depth: 1 },
  { source: 'lfo2', destination: 'pitch' },
  { source: 'lfo2', destination: 'pitch', depth: '2' },
  { source: 'lfo2', destination: 'pitch', depth: NaN },
  { source: 'lfo2', destination: 'pitch', depth: Infinity },
  { source: 'lfo2', destination: 'pitch', depth: -Infinity },
  rowValid2
];
const rm = P.sanitize({ modMatrix: malformed });
s.eq(rm.params.modMatrix.length, 2, 'modMatrix : seules les lignes valides sont conservées');
s.deepEq(rm.params.modMatrix[0], rowValid, 'modMatrix : première ligne valide conservée');
s.deepEq(rm.params.modMatrix[1], rowValid2, 'modMatrix : dernière ligne valide conservée');
s.eq(rm.notes.length, 10, 'modMatrix : une note par ligne invalide (10)');
for (const idx of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
  s.ok(has(rm.notes, 'modMatrix[' + idx + ']'), 'modMatrix : note indexée pour la ligne invalide ' + idx);
}
s.ok(rm.params.modMatrix[0] !== rowValid && rm.params.modMatrix[0] !== malformed[0], 'modMatrix : lignes copiées, pas aliasées');
s.ok(rm.params.modMatrix !== malformed, 'modMatrix : tableau copié, pas aliasé');

const depthClamp = P.sanitize({ modMatrix: [
  { source: 'lfo1', destination: 'pitch', depth: 1000 },
  { source: 'lfo1', destination: 'pitch', depth: -1000 },
  { source: 'lfo1', destination: 'pitch', depth: 64 },
  { source: 'lfo1', destination: 'pitch', depth: -64 }
] });
s.eq(depthClamp.params.modMatrix[0].depth, 64, 'modMatrix : depth > 64 borné à 64');
s.eq(depthClamp.params.modMatrix[1].depth, -64, 'modMatrix : depth < -64 borné à -64');
s.eq(depthClamp.params.modMatrix[2].depth, 64, 'modMatrix : depth = 64 accepté');
s.eq(depthClamp.params.modMatrix[3].depth, -64, 'modMatrix : depth = -64 accepté');
s.ok(has(depthClamp.notes, 'modMatrix[0]') && has(depthClamp.notes, 'modMatrix[1]'), 'modMatrix : borne de depth notée avec l\'index');
s.ok(!has(depthClamp.notes, 'modMatrix[2]') && !has(depthClamp.notes, 'modMatrix[3]'), 'modMatrix : depth dans les bornes sans note');

const extraRow = { source: 'lfo1', destination: 'pitch', depth: 1, extra: 'x', id: 7 };
const re = P.sanitize({ modMatrix: [extraRow] });
s.deepEq(Object.keys(re.params.modMatrix[0]), ['source', 'destination', 'depth'], 'modMatrix : champs supplémentaires retirés');
s.eq(extraRow.extra, 'x', 'modMatrix : ligne d\'entrée non mutée (champ extra intact)');
s.eq(Object.keys(extraRow).length, 5, 'modMatrix : ligne d\'entrée garde toutes ses clés');

const many = [];
for (let i = 0; i < 70; i++) many.push({ source: 'lfo1', destination: 'pitch', depth: i % 10 });
const rMany = P.sanitize({ modMatrix: many });
s.eq(rMany.params.modMatrix.length, 64, 'modMatrix : tronquée à 64 lignes');
s.eq(rMany.params.modMatrix[63].depth, 3, 'modMatrix : les 64 premières lignes sont conservées dans l\'ordre');
s.ok(rMany.notes.length === 1 && has(rMany.notes, 'tronqué'), 'modMatrix : troncature notée une fois');
const exact64 = many.slice(0, 64);
s.eq(P.sanitize({ modMatrix: exact64 }).notes.length, 0, 'modMatrix : 64 lignes exactement → aucune note');

/* absence de mutation et déterminisme */
const frozenRow = Object.freeze({ source: 'lfo1', destination: 'filter.cutoff', depth: 2 });
const frozenMatrix = Object.freeze([frozenRow]);
const frozenInput = Object.freeze({ bpm: 90, 'bpm.bogus': 1, modMatrix: frozenMatrix });
const snapshot = JSON.stringify(frozenInput);
const rf1 = P.sanitize(frozenInput), rf2 = P.sanitize(frozenInput);
s.deepEq(rf1, rf2, 'sanitize est déterministe');
s.eq(JSON.stringify(frozenInput), snapshot, 'sanitize ne mute pas l\'entrée (gelée)');
s.eq(rf1.params.bpm, 90, 'sanitize lit une entrée gelée');
const fixed = P.sanitize(rf1.params);
s.deepEq(fixed.params, rf1.params, 'sanitize est idempotent sur des paramètres assainis');
s.eq(fixed.notes.length, 0, 'sanitize(assaini) ne produit plus de note');

/* ---------- 7. applyParam ---------- */
const p = fresh();
const a1 = P.applyParam(p, 'bpm', 140);
s.ok(a1.ok === true && a1.value === 140 && a1.clamped === false, 'applyParam valide : {ok, value, clamped:false}');
s.eq(p.bpm, 140, 'applyParam valide : paramètre mis à jour sur place');
const aClamp = P.applyParam(p, 'bpm', 999);
s.ok(aClamp.ok === true && aClamp.value === 300 && aClamp.clamped === true, 'applyParam nombre hors borne : borné + clamped:true');
s.eq(p.bpm, 300, 'applyParam nombre hors borne : valeur bornée stockée');
const aIntClamp = P.applyParam(p, 'polyphony', 1000);
s.ok(aIntClamp.ok === true && aIntClamp.value === 64 && aIntClamp.clamped === true, 'applyParam entier hors borne : borné + clamped:true');
s.eq(p.polyphony, 64, 'applyParam entier hors borne : 64 stocké');
const aIntRound = P.applyParam(p, 'polyphony', 3.6);
s.ok(aIntRound.ok === true && aIntRound.value === 4 && aIntRound.clamped === false, 'applyParam entier : arrondi sans clamped');
const aIntLow = P.applyParam(p, 'polyphony', 0);
s.ok(aIntLow.ok === true && aIntLow.value === 1 && aIntLow.clamped === true, 'applyParam entier sous borne : borné + clamped:true');
s.eq(p.polyphony, 1, 'applyParam entier : 1 stocké');

const before = P.clone(p);
for (const [name, val] of [['bpm', '120'], ['bpm', NaN], ['bpm', Infinity], ['bpm', null], ['osc1.wave', 'x'], ['filter.enabled', 1], ['modMatrix', 'x'], ['modMatrix', [rowValid, null]], ['modMatrix', [{ source: 'lfo1', destination: 'pitch', depth: 1000 }]], ['modMatrix', many.slice(0, 65)]]) {
  const r = P.applyParam(p, name, val);
  s.ok(r.ok === false && typeof r.error === 'string' && r.error.includes(name), 'applyParam invalide refusé avec erreur : ' + name + ' (' + JSON.stringify(val) + ')');
}
s.deepEq(p, before, 'applyParam invalide ne modifie pas les paramètres');

const mBefore = p.modMatrix.slice();
const rowIn = [{ source: 'lfo1', destination: 'pitch', depth: 2 }];
const am = P.applyParam(p, 'modMatrix', rowIn);
s.ok(am.ok === true && p.modMatrix.length === 1 && p.modMatrix[0].source === 'lfo1', 'applyParam modMatrix valide');
s.ok(p.modMatrix !== rowIn && p.modMatrix[0] !== rowIn[0], 'applyParam modMatrix : copie sans aliasing');
rowIn[0].depth = 99; rowIn.push({ source: 'lfo2', destination: 'amp', depth: 1 });
s.eq(p.modMatrix.length, 1, 'applyParam modMatrix : muter l\'entrée après coup n\'affecte pas les paramètres');
s.eq(p.modMatrix[0].depth, 2, 'applyParam modMatrix : profondeur copiée intacte');
s.eq(p.modMatrix.length, 1, 'applyParam modMatrix a bien remplacé la matrice vide');
s.eq(mBefore.length, 0, 'la matrice d\'origine n\'a pas été mutée par applyParam');

for (const name of ['inconnu', 'toString', 'constructor', '__proto__', 'hasOwnProperty']) {
  const old = P.clone(p);
  const r = P.applyParam(p, name, 1);
  s.ok(r.ok === false && r.error.includes(name), 'applyParam nom inconnu/prototype refusé : ' + name);
  s.deepEq(p, old, 'applyParam nom inconnu ne mute pas : ' + name);
}

for (const badTarget of [null, undefined, 42, 'texte', true]) {
  let threw = false, res;
  try { res = P.applyParam(badTarget, 'bpm', 120); } catch (e) { threw = true; }
  s.ok(!threw && res && res.ok === false && typeof res.error === 'string', 'applyParam cible invalide (' + String(badTarget) + ') → erreur sans exception');
}
let threwArr = false, resArr;
try { resArr = P.applyParam([], 'bpm', 120); } catch (e) { threwArr = true; }
s.ok(!threwArr && resArr && resArr.ok === false, 'applyParam cible tableau → erreur sans exception');

/* ---------- 8. activeOscCount ---------- */
s.eq(P.activeOscCount(fresh()), 2, 'activeOscCount : 2 par défaut');
s.eq(P.activeOscCount({ 'osc1.enabled': true, 'osc2.enabled': false, 'osc3.enabled': false }), 1, 'activeOscCount : 1');
s.eq(P.activeOscCount({ 'osc1.enabled': true, 'osc2.enabled': true, 'osc3.enabled': true }), 3, 'activeOscCount : 3');
s.eq(P.activeOscCount({ 'osc1.enabled': false, 'osc2.enabled': false, 'osc3.enabled': false }), 0, 'activeOscCount : 0 si tous désactivés');
for (const bad of [null, undefined, 42, 'x']) {
  let threw = false, count;
  try { count = P.activeOscCount(bad); } catch (e) { threw = true; }
  s.ok(!threw && count === 0, 'activeOscCount : entrée invalide → 0 sans exception (' + String(bad) + ')');
}
s.eq(P.activeOscCount({ 'osc1.enabled': 1, 'osc2.enabled': 'oui', 'osc3.enabled': true }), 1, 'activeOscCount : seuls les booléens true comptent');

s.finish();
