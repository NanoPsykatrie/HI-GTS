#!/usr/bin/env node
'use strict';
/* DrumKitFactory V2 — contrat de routage par piste, prouvé sur un faux Web Audio À GRAPHE (tests/v3/fake-audio.js)
   branché sur le VRAI code des voix 808, du canal de piste, du registre et du runtime.
   Preuve de topologie et de cycle de vie uniquement : la qualité sonore et les niveaux réels sont testés en navigateur
   (tests/v3/test-browser-drum-routing.js, OfflineAudioContext). */
const { load } = require('./load.js');
const { createFakeAudio } = require('./fake-audio.js');
const { ok, eq, throws, fin } = require('./h.js');
const { GTS3 } = load();

const deepFreeze = o => { Object.values(o).forEach(v => { if (v && typeof v === 'object') deepFreeze(v); }); return Object.freeze(o); };
const ev = (b, extra) => Object.assign({ id: b.roleId, roleId: b.roleId, trackId: b.trackId, instrumentId: b.instrumentId, vel: 100, acc: false }, extra);
function setup(opts) {
  opts = opts || {};
  const ac = opts.ac || createFakeAudio();
  const registry = GTS3.createInstrumentRegistry();
  const kit = GTS3.createDrumKitFactory(Object.assign({ ac, registry, kitId: 'kit-A', output: ac.destination }, opts.kit || {}));
  return { ac, registry, kit };
}

/* ---- 1. Quatre pistes, un kit, quatre chemins distincts ---- */
{
  const { ac, registry, kit } = setup();
  const roles = ['kick', 'clap', 'hat', 'perc'];
  const b = roles.map(r => kit.bindTrack({ trackId: 't-' + r, instrumentId: 'i-' + r, roleId: r, mixer: { gain: 0.5 + roles.indexOf(r) * 0.1, pan: -0.6 + roles.indexOf(r) * 0.4 } }));
  ok(kit.trackCount === 4 && registry.size === 4 && kit.listBindings().length === 4, 'un kit possède quatre bindings de piste distincts, une entrée de registre chacun');
  eq(b.map(x => x.voiceId), ['kick', 'snare', 'hat', 'tom'], 'mapping explicite kick→kick, clap→snare, hat→hat, perc→tom');
  const taps = b.map(x => kit.getTrackTaps(x.trackId));
  ok(new Set(taps.map(t => t.voiceOutput)).size === 4 && new Set(taps.map(t => t.gainNode)).size === 4 && new Set(taps.map(t => t.panNode)).size === 4 && new Set(taps.map(t => t.voiceBus)).size === 4,
    'chaque piste a sa propre voix, son gain et son pan (aucun nœud partagé)');
  const sets = taps.map(t => ac.reach(t.voiceOutput, kit.out));
  let shared = 0; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) sets[i].forEach(n => { if (sets[j].has(n)) shared++; });
  ok(shared === 0, 'aucun nœud atteignable en commun entre deux pistes AVANT la somme du kit (chemins disjoints)');
  ok(taps.every(t => ac.reach(t.voiceOutput, null).has(kit.out)) && kit.out.out.has(ac.destination), 'chaque chemin de piste converge vers la somme du kit puis vers la destination');
  ok(taps.every((t, i) => t.voiceOutput.out.size === 1 && t.voiceOutput.out.has(t.channelInput) && t.gainNode.out.has(t.panNode) && t.panNode.out.has(kit.out)),
    'topologie exacte : voix → gain → pan → somme du kit');
  ok(taps.every((t, i) => Math.abs(t.gainNode.gain.value - (0.5 + i * 0.1)) < 1e-9 && Math.abs(t.panNode.pan.value - (-0.6 + i * 0.4)) < 1e-9), 'gain et pan initiaux appliqués par piste');
  kit.dispose(); 
}

/* ---- 2. Deux pistes de même rôle : états et contrôles séparés ---- */
{
  const { ac, registry, kit } = setup();
  const A = kit.bindTrack({ trackId: 'kA', instrumentId: 'iA', roleId: 'kick' }), B = kit.bindTrack({ trackId: 'kB', instrumentId: 'iB', roleId: 'kick' });
  const hA = kit.bindTrack({ trackId: 'hA', instrumentId: 'ihA', roleId: 'hat' }), hB = kit.bindTrack({ trackId: 'hB', instrumentId: 'ihB', roleId: 'hat' });
  const tA = kit.getTrackTaps('kA'), tB = kit.getTrackTaps('kB');
  ok(tA.voiceBus !== tB.voiceBus && tA.voiceOutput !== tB.voiceOutput && tA.gainNode !== tB.gainNode && tA.panNode !== tB.panNode, 'deux pistes kick : bus de voix, filtres, gain et pan distincts');
  ok(kit.setTrackGain('kA', 0.2) && kit.setTrackPan('kA', -1) && tA.gainNode.gain.value === 0.2 && tA.panNode.pan.value === -1 && tB.gainNode.gain.value === 1 && tB.panNode.pan.value === 0,
    'gain/pan de la piste A ne touchent pas la piste B');
  ok(kit.setTrackParam('kA', 'kick.cut', 900) && kit.getTrackState('kA').params['kick.cut'] === 900 && kit.getTrackState('kB').params['kick.cut'] === 18000 && tB.voiceOutput.frequency.value === 18000,
    'un paramètre de voix (filtre kick.cut) reste propre à sa piste');
  ok(!kit.setTrackParam('kA', 'snare.tune', 200) && !kit.setTrackParam('kA', 'nope', 1) && !kit.setTrackGain('absent', 1), 'paramètre d’une autre voix, clé inconnue ou piste inconnue : refus explicite');
  const before = ac.count('osc'), reachB0 = ac.reach(tB.voiceBus, kit.out); registry.dispatchAudio(ev(A), 1, .125);
  ok(ac.count('osc') === before + 1, 'un déclenchement kick alloue un seul oscillateur ponctuel (voix utile uniquement)');
  const reachB1 = ac.reach(tB.voiceBus, kit.out), started = ac.nodes.filter(n => n.kind === 'osc' && n.started);
  ok(started.length === 1 && reachB1.size === reachB0.size && [...reachB1].every(n => reachB0.has(n)) && !ac.reach(started[0], kit.out).has(tB.voiceBus), 'déclencher A ne modifie pas le chemin de B et ne l’atteint pas');
  registry.dispatchAudio(ev(hA), 1, .125); const oscAfterHatA = ac.count('osc'); registry.dispatchAudio(ev(hB), 1, .125);
  ok(oscAfterHatA === before + 1 + 6 && ac.count('osc') === oscAfterHatA + 6, 'chaque piste hat possède sa propre banque métallique (6 oscillateurs chacune) ; aucune pour les pistes kick');
  kit.dispose();
}

/* ---- 3. Mute / solo ---- */
{
  const { registry, kit } = setup();
  ['a', 'b', 'c'].forEach(x => kit.bindTrack({ trackId: 't' + x, instrumentId: 'i' + x, roleId: 'perc' }));
  const g = id => kit.getTrackTaps(id).gainNode.gain.value;
  kit.setTrackGain('ta', 0.7);
  ok(kit.setTrackMute('ta', true) && g('ta') === 0 && g('tb') === 1 && kit.getTrackState('ta').silent, 'mute coupe uniquement la piste visée');
  kit.setTrackMute('ta', false); ok(g('ta') === 0.7, 'unmute restitue le gain mémorisé de la piste');
  kit.setTrackSolo('tb', true); ok(g('ta') === 0 && g('tb') === 1 && g('tc') === 0, 'solo supprime les autres pistes du MÊME kit');
  kit.setTrackSolo('tc', true); ok(g('ta') === 0 && g('tb') === 1 && g('tc') === 1, 'deux solos coexistent');
  kit.setTrackMute('tb', true); ok(g('tb') === 0 && g('tc') === 1, 'mute l’emporte sur solo pour la piste concernée');
  kit.setTrackSolo('tb', false); kit.setTrackSolo('tc', false); kit.setTrackMute('tb', false); ok(g('ta') === 0.7 && g('tb') === 1 && g('tc') === 1, 'fin de solo : tous les gains mémorisés reviennent');
  kit.dispose();
}
{ /* une piste muette ou supprimée par solo ne déclenche pas sa voix ; les autres si */
  const ac = createFakeAudio(), registry = GTS3.createInstrumentRegistry(), trig = [];
  const def = Object.freeze(Object.assign({}, GTS3.drumKitDefinitions['drum-808'], { createVoice: (c, id, o) => { const v = GTS3.drumVoices808.createVoice(c, id, o); const t = v.trigger; v.trigger = (e, w) => { trig.push(e.trackId); return t(e, w); }; return v; } }));
  const kit = GTS3.createDrumKitFactory({ ac, registry, definition: def });
  ['a', 'b'].forEach(x => kit.bindTrack({ trackId: 't' + x, instrumentId: 'i' + x, roleId: 'perc' }));
  const fire = x => registry.dispatchAudio(ev({ roleId: 'perc', trackId: 't' + x, instrumentId: 'i' + x }), 1, .125);
  kit.setTrackMute('tb', true); fire('a'); fire('b');
  ok(trig.join() === 'ta' && fire('b').routed, 'piste muette : routée sans erreur mais voix non déclenchée ; l’autre piste sonne');
  kit.setTrackMute('tb', false); kit.setTrackSolo('ta', true); trig.length = 0; fire('a'); fire('b');
  ok(trig.join() === 'ta', 'piste supprimée par le solo d’une autre : voix non déclenchée');
  kit.setTrackSolo('ta', false); trig.length = 0; fire('a'); fire('b');
  ok(trig.join() === 'ta,tb', 'fin de solo : les deux pistes sonnent de nouveau');
  kit.dispose();
}
{ /* solo : indépendance entre deux kits */
  const ac = createFakeAudio(), registry = GTS3.createInstrumentRegistry();
  const k1 = GTS3.createDrumKitFactory({ ac, registry, kitId: 'k1' }), k2 = GTS3.createDrumKitFactory({ ac, registry, kitId: 'k2' });
  k1.bindTrack({ trackId: 'x1', instrumentId: 'ix1', roleId: 'kick' }); k1.bindTrack({ trackId: 'y1', instrumentId: 'iy1', roleId: 'hat' });
  k2.bindTrack({ trackId: 'x2', instrumentId: 'ix2', roleId: 'kick' });
  k1.setTrackSolo('x1', true);
  ok(k1.getTrackState('y1').silent && !k2.getTrackState('x2').silent, 'le solo d’un kit ne coupe jamais les pistes d’un autre kit');
  k1.dispose(); k2.dispose();
}

{ /* une piste qui devient silencieuse arrête SES voix après le fondu, jamais celles des autres */
  const ac = createFakeAudio(), registry = GTS3.createInstrumentRegistry(), panics = []; let n = 0;
  const def = Object.freeze(Object.assign({}, GTS3.drumKitDefinitions['drum-808'], { createVoice: (c, id, o) => { const v = GTS3.drumVoices808.createVoice(c, id, o); const me = ++n, a = v.allNotesOff; v.allNotesOff = w => { panics.push([me, w]); return a(w); }; return v; } }));
  const kit = GTS3.createDrumKitFactory({ ac, registry, definition: def });
  ['a', 'b', 'c'].forEach(x => kit.bindTrack({ trackId: 't' + x, instrumentId: 'i' + x, roleId: 'hat' }));
  ac.currentTime = 2;
  kit.setTrackMute('tb', true, 2);
  ok(panics.length === 1 && panics[0][0] === 2 && Math.abs(panics[0][1] - 2.1) < 1e-9, 'mute : arrêt différé (+100 ms) des voix de la seule piste muette');
  kit.setTrackMute('tb', true, 2); ok(panics.length === 1, 'mute répété : pas de nouvel arrêt');
  kit.setTrackMute('tb', false, 3); kit.setTrackSolo('ta', true, 3);
  ok(panics.map(x => x[0]).sort().join() === '2,2,3', 'solo de A : arrêt différé des voix de B et C uniquement');
  kit.setTrackSolo('ta', false, 4); kit.setTrackSolo('ta', true, 5);
  ok(!panics.some(x => x[0] === 1), 'la piste en solo n’est jamais arrêtée') ;
  kit.dispose();
}

/* ---- 4. Deux kits isolés ---- */
{
  const ac = createFakeAudio(), registry = GTS3.createInstrumentRegistry();
  const k1 = GTS3.createDrumKitFactory({ ac, registry, kitId: 'k1', output: ac.destination }), k2 = GTS3.createDrumKitFactory({ ac, registry, kitId: 'k2', output: ac.destination });
  const a = k1.bindTrack({ trackId: 'a1', instrumentId: 'ia1', roleId: 'kick' }), b = k2.bindTrack({ trackId: 'a2', instrumentId: 'ia2', roleId: 'kick' });
  ok(k1.out !== k2.out && k1.getTrackTaps('a1').voiceBus !== k2.getTrackTaps('a2').voiceBus, 'deux kits de même définition possèdent des sorties et états distincts');
  throws(() => k2.bindTrack({ trackId: 'a1', instrumentId: 'ia1', roleId: 'kick' }), 'un instrumentId déjà enregistré dans le registre commun est refusé (pas de cross-routage entre kits)');
  ok(registry.size === 2, 'le binding refusé n’a laissé aucune entrée de registre');
  k1.panic(1); k1.dispose(2);
  ok(k1.disposed && !k2.disposed && k2.trackCount === 1 && registry.dispatchAudio(ev(b), 3, .125).routed && !registry.dispatchAudio(ev(a), 3, .125).routed, 'panic/dispose du kit 1 n’affecte pas le kit 2');
  k2.dispose();
}

/* ---- 5. Cycle de vie : retrait, dernier retrait, panic, dispose ---- */
{
  const ac = createFakeAudio(), registry = GTS3.createInstrumentRegistry();
  const log = { voiceDispose: 0, created: 0 };
  const def = Object.freeze(Object.assign({}, GTS3.drumKitDefinitions['drum-808'], { createVoice: (c, id, o) => { const v = GTS3.drumVoices808.createVoice(c, id, o); log.created++; const d = v.dispose; v.dispose = w => { if (!v.disposed) log.voiceDispose++; d(w); }; return v; } }));
  const kit = GTS3.createDrumKitFactory({ ac, registry, kitId: 'life', definition: def, output: ac.destination });
  const ids = ['kick', 'clap', 'hat'].map(r => kit.bindTrack({ trackId: 'T' + r, instrumentId: 'I' + r, roleId: r }));
  const survivors = kit.getTrackTaps('Tclap');
  registry.dispatchAudio(ev(ids[0]), 1, .125);
  const nodeDisc = kit.getTrackTaps('Tkick').gainNode;
  ok(kit.unbindTrack('Tkick', 2) && kit.trackCount === 2 && !kit.disposed && log.voiceDispose === 1, 'retirer une piste détruit sa voix seule ; le kit et les autres voix restent actifs');
  ok(nodeDisc.disconnected > 0 && !survivors.gainNode.disconnected && !survivors.voiceOutput.disconnected && kit.out.disconnected === 0, 'les nœuds de la piste retirée sont déconnectés, ceux des autres pistes intacts');
  ok(!registry.dispatchAudio(ev(ids[0]), 3, .125).routed && registry.dispatchAudio(ev(ids[1]), 3, .125).routed, 'la piste retirée est bloquée, les autres continuent de sonner');
  ok(!kit.unbindTrack('Tkick', 3), 'retirer deux fois la même piste est sans effet');
  ok(kit.panic(4) && kit.panic(4), 'panic idempotent');
  ok(registry.unregister('Ihat', 5) && kit.trackCount === 1 && !kit.disposed, 'un unregister externe du registre libère aussi la piste côté kit (pas de fuite)');
  ok(kit.unbindTrack('Tclap', 6) && kit.disposed && log.voiceDispose === 3 && kit.out.disconnected === 1 && registry.size === 0, 'le dernier retrait détruit le kit une seule fois, sans entrée de registre résiduelle');
  kit.dispose(7); kit.dispose(7); kit.panic(7);
  ok(log.voiceDispose === 3 && kit.out.disconnected === 1, 'dispose/panic après destruction : idempotents, aucune double libération');
  throws(() => kit.bindTrack({ trackId: 'x', instrumentId: 'x', roleId: 'kick' }), 'aucun nouveau binding après destruction');
}
{ /* dispose du registre avant celui du kit */
  const ac = createFakeAudio(), registry = GTS3.createInstrumentRegistry();
  const kit = GTS3.createDrumKitFactory({ ac, registry }); kit.bindTrack({ trackId: 'a', instrumentId: 'ia', roleId: 'kick' }); kit.bindTrack({ trackId: 'b', instrumentId: 'ib', roleId: 'hat' });
  registry.dispose(1);
  ok(kit.disposed && kit.trackCount === 0, 'registry.dispose() libère le kit entier exactement une fois');
  kit.dispose(2);
  ok(true, 'kit.dispose() ultérieur sans erreur');
}
{ /* dispose du kit avec pistes actives */
  const ac = createFakeAudio(), registry = GTS3.createInstrumentRegistry();
  const kit = GTS3.createDrumKitFactory({ ac, registry }); kit.bindTrack({ trackId: 'a', instrumentId: 'ia', roleId: 'kick' }); kit.bindTrack({ trackId: 'b', instrumentId: 'ib', roleId: 'perc' });
  kit.dispose(1); kit.dispose(1);
  ok(kit.disposed && kit.out.disconnected === 1, 'dispose du kit : somme déconnectée une seule fois (deux appels)');
  ok(registry.size === 0 && kit.trackCount === 0, 'registre vide et aucune piste après dispose');
}

/* ---- 6. Événements, identité, mapping ---- */
{
  const ac = createFakeAudio(), registry = GTS3.createInstrumentRegistry(), seen = [];
  const def = Object.freeze(Object.assign({}, GTS3.drumKitDefinitions['drum-808'], { createVoice: (c, id, o) => { const v = GTS3.drumVoices808.createVoice(c, id, o); const t = v.trigger; v.trigger = (e, w) => { seen.push({ voice: id, e, w }); return t(e, w); }; return v; } }));
  const kit = GTS3.createDrumKitFactory({ ac, registry, definition: def });
  const bs = [['kick', 'kick'], ['clap', 'snare'], ['hat', 'hat'], ['perc', 'tom']].map(([r]) => kit.bindTrack({ trackId: 'T' + r, instrumentId: 'I' + r, roleId: r }));
  const events = bs.map((b, i) => deepFreeze(ev(b, { vel: 90 + i, acc: i % 2 === 1, offset: 0.25 * i, ratchetIndex: i, ratchetCount: 4, note: 36 + i, eventId: 'e' + i })));
  const dumped = JSON.stringify(events);
  events.forEach((e, i) => registry.dispatchAudio(e, 1 + i * .1, .125));
  ok(seen.map(s => s.voice).join(',') === 'kick,snare,hat,tom', 'chaque événement atteint la voix de SA piste uniquement');
  ok(seen.every((s, i) => s.e === events[i]) && JSON.stringify(events) === dumped, 'l’adaptateur transmet l’événement source tel quel : même objet, aucune mutation (objets gelés)');
  ok(seen.every((s, i) => Math.abs(s.w - (1 + i * .1)) < 1e-12), 'le temps `when` du scheduler est transmis sans modification (microtiming, ratchets)');
  ok(seen[1].e.roleId === 'clap' && seen[1].e.trackId === 'Tclap' && seen[1].e.instrumentId === 'Iclap', 'identité trackId/instrumentId/roleId conservée (clap reste « clap » côté événement)');
  const wrong = registry.dispatchAudio(Object.assign({}, events[0], { trackId: 'Thijack' }), 5, .125);
  ok(!wrong.routed && wrong.reason === 'track-mismatch', 'un événement avec une mauvaise piste n’est jamais redirigé vers une autre');
  throws(() => kit.bindTrack({ trackId: 'x', instrumentId: 'x', roleId: 'lead' }), 'un rôle non batterie est refusé');
  throws(() => kit.bindTrack({ trackId: 'Tkick', instrumentId: 'other', roleId: 'kick' }), 'une piste ne peut pas être liée deux fois');
  kit.dispose();
}

/* ---- 7. Atomicité, fail-closed ---- */
{
  const ac = createFakeAudio(), registry = GTS3.createInstrumentRegistry();
  const kit = GTS3.createDrumKitFactory({ ac, registry });
  kit.bindTrack({ trackId: 'ok', instrumentId: 'iok', roleId: 'kick' });
  const nodes = ac.nodes.length, size = registry.size;
  ['gain', 'pan'].forEach(k => throws(() => kit.bindTrack({ trackId: 'bad' + k, instrumentId: 'ib' + k, roleId: 'kick', mixer: { [k]: 'x' } }), 'mixer.' + k + ' invalide refusé'));
  throws(() => kit.bindTrack({ trackId: 'badp', instrumentId: 'ibp', roleId: 'kick', params: { 'kick.tune': 'abc' } }), 'paramètre de voix invalide refusé à la création');
  throws(() => kit.bindTrack({ trackId: 'badw', instrumentId: 'ibw', roleId: 'kick', params: { 'snare.tune': 200 } }), 'paramètre d’une autre voix refusé à la création');
  ok(registry.size === size && kit.trackCount === 1, 'un binding refusé ne laisse ni entrée de registre ni piste');
  ok(ac.nodes.slice(nodes).every(n => n.out.size === 0), 'un binding refusé ne laisse aucun nœud connecté (rollback)');
  const noPan = createFakeAudio({ noPanner: true }), reg2 = GTS3.createInstrumentRegistry();
  const k2 = GTS3.createDrumKitFactory({ ac: noPan, registry: reg2 });
  throws(() => k2.bindTrack({ trackId: 'a', instrumentId: 'ia', roleId: 'kick' }), 'sans StereoPannerNode : échec explicite (pas de repli vers un contrôle commun)');
  ok(reg2.size === 0 && k2.trackCount === 0, 'et rien n’est enregistré');
  throws(() => GTS3.createDrumKitFactory({ ac, registry, definition: 'drum-909' }), 'définition de kit inconnue refusée (aucun 909 dans cette étape)');
  kit.dispose();
}

/* ---- 8. Persistance / hydratation minimale ---- */
{
  const ac = createFakeAudio(), registry = GTS3.createInstrumentRegistry();
  const kit = GTS3.createDrumKitFactory({ ac, registry, kitId: 'persist' });
  kit.bindTrack({ trackId: 'k', instrumentId: 'ik', roleId: 'kick', mixer: { gain: 0.8, pan: -0.25, mute: false, solo: false }, params: { 'kick.tune': 55 } });
  kit.bindTrack({ trackId: 'h', instrumentId: 'ih', roleId: 'hat', mixer: { gain: 0.5, pan: 0.5, mute: true } });
  const d = kit.describe(), json = JSON.stringify(d);
  ok(!/"connections"|"out":|AudioNode/.test(json) && d.definitionId === 'drum-808' && d.tracks.length === 2, 'descripteur JSON pur : définition + pistes, aucun nœud audio');
  kit.dispose();
  const reg2 = GTS3.createInstrumentRegistry(), ac2 = createFakeAudio();
  const k2 = GTS3.createDrumKitFromDescriptor(JSON.parse(json), { ac: ac2, registry: reg2 });
  eq(k2.describe(), d, 'hydratation → même descripteur (aller-retour exact : mixer, mute, paramètres)');
  ok(k2.getTrackTaps('k').gainNode.gain.value === 0.8 && k2.getTrackTaps('h').gainNode.gain.value === 0, 'le mute hydraté est effectif sur le canal (gain 0 dès la création)');
  k2.dispose();
  const reg3 = GTS3.createInstrumentRegistry();
  const bad = JSON.parse(json); bad.tracks[1].roleId = 'lead';
  throws(() => GTS3.createDrumKitFromDescriptor(bad, { ac: createFakeAudio(), registry: reg3 }), 'descripteur invalide refusé');
  ok(reg3.size === 0, 'échec d’hydratation : rollback complet du registre');
  throws(() => GTS3.createDrumKitFromDescriptor({ kitId: 'x', definitionId: 'drum-909', tracks: [] }, { ac: createFakeAudio(), registry: reg3 }), 'définition inconnue refusée à l’hydratation');
}

/* ---- 9. Intégration runtime : TrackModel réel → pipeline → registre → kit ---- */
{
  const ac = createFakeAudio(), registry = GTS3.createInstrumentRegistry(), hits = [];
  const def = Object.freeze(Object.assign({}, GTS3.drumKitDefinitions['drum-808'], { createVoice: (c, id, o) => { const v = GTS3.drumVoices808.createVoice(c, id, o); const t = v.trigger; v.trigger = (e, w) => { hits.push({ track: e.trackId, role: e.roleId, w, e }); return t(e, w); }; return v; } }));
  const kit = GTS3.createDrumKitFactory({ ac, registry, definition: def });
  const mk = (trackId, roleId, steps) => ({ trackId, instrumentId: 'i-' + trackId, roleId, pattern: { length: 4, steps } });
  const on = (o) => Object.assign({ on: true, velocity: 110, accent: false, probability: 100 }, o);
  const tracks = [mk('K1', 'kick', [on({ accent: true }), {}, {}, {}]), mk('K2', 'kick', [on({ ratchet: 3, offset: 0.1 }), {}, {}, {}]), mk('H1', 'hat', [on(), on(), on(), on()])];
  tracks.forEach(t => kit.bindTrack({ trackId: t.trackId, instrumentId: t.instrumentId, roleId: t.roleId }));
  const runtime = GTS3.createInstrumentRuntime({ registry });
  const seq = GTS3.TrackModel.compile(tracks);
  const r = runtime.processTrackTick({}, seq, 0, 10, .125, 1);
  const by = k => hits.filter(h => h.track === k);
  ok(by('K1').length === 1 && by('K2').length === 3 && by('H1').length === 1 && r.dispatches.every(d => d.result.audio.routed), 'scheduler unique : une voix par piste, 3 ratchets sur K2, aucun événement perdu ni dupliqué');
  ok(by('K1')[0].e.acc === true && by('K2')[0].e.acc === false, 'l’accent source (acc) arrive intact jusqu’à la voix de sa piste, sans contaminer la piste voisine');
  ok(Math.abs(by('K2')[1].w - by('K2')[0].w - 0.125 / 3) < 1e-9 && Math.abs(by('K2')[0].w - (10 + 0.1 * .125)) < 1e-9, 'microtiming (offset) et espacement des ratchets conservés');
  seq.dispose(); runtime.dispose(); kit.dispose();
}

fin();
