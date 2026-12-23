#!/usr/bin/env node
'use strict';
/* Contre-audit : tests de NON-RÉGRESSION des défauts trouvés en relisant la V3 comme un auditeur extérieur.
   Chaque section correspond à un défaut constaté par une sonde AVANT correction (voir docs/21-CONTRE-AUDIT-V3.md).
   Node seul, sans navigateur : `node tests/v3/test-v3-audit.js`. */
const { load } = require('./load.js'); const { ok, eq, fin } = require('./h.js');
const { E, GTS3 } = load();

/* Générateur pseudo-aléatoire local et déterministe (les tests ne dépendent d'aucun Math.random) */
const mk = seed => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };

console.log('== A1 arrêt : aucune note bloquée (Note-On confié avec horodatage futur)');
{
  /* Modèle Web MIDI : les messages sont joués dans l'ordre de leur heure effective (ts si futur, sinon l'instant d'envoi) ; égalité : ordre d'envoi. */
  const run = (setup) => {
    let T = 1000; const sent = []; let seq = 0;
    const q = new GTS3.midi.SendQueue({ now: () => T, horizonMs: 60 });
    ['A', 'B'].forEach(n => q.setPort(n, { id: n, name: n, caps: { clock: true, transport: true, cc: true, note: true }, send(b, ts) { sent.push({ t: (ts !== undefined && ts > T) ? ts : T, seq: seq++, b: b.slice(), port: n }); } }));
    setup(q, () => T, t => { T = t; });
    const ev = sent.slice().sort((a, b) => a.t - b.t || a.seq - b.seq), on = new Set();
    ev.forEach(e => { const st = e.b[0] & 0xF0, k = e.port + ':' + (e.b[0] & 15); if (st === 0x90 && e.b[2] > 0) on.add(k + ':' + e.b[1]); else if (st === 0x80 || st === 0x90) on.delete(k + ':' + e.b[1]); else if (st === 0xB0 && e.b[1] === 123) [...on].forEach(x => { if (x.startsWith(k + ':')) on.delete(x); }); });
    return { held: [...on], sent };
  };
  const r1 = run((q, now) => { q.push('A', [0x90, 60, 100], now() + 40); q.push('A', [0x80, 60, 0], now() + 200); q.pump(); q.pump(); q.stopAll(); });
  eq(r1.held, [], 'Note-On confié à +40 ms puis arrêt immédiat : aucune note ne reste tenue');
  const off = r1.sent.find(x => (x.b[0] & 0xF0) === 0x80);
  ok(off && off.t >= 1040, 'le Note-Off de fermeture est horodaté au plus tôt sur le Note-On (t = ' + (off && off.t - 1000) + ' ms)');
  const r2 = run((q, now) => { for (let i = 0; i < 6; i++) { q.push(i % 2 ? 'A' : 'B', [0x90 | i, 40 + i, 90], now() + 5 + i * 9); } q.pump(); q.stopAll(); });
  eq(r2.held, [], 'six notes sur deux ports et six canaux, horodatages étagés : rien de bloqué');
  const r3 = run((q, now, set) => { q.push('A', [0x90, 60, 100], now() + 10); q.pump(); set(1100); q.stopAll(); });
  eq(r3.held, [], 'note dont le Note-On est déjà passé (note tenue) : fermée par un Note-Off immédiat');
  const r4 = run((q, now) => { q.push('A', [0x90, 60, 100], now() + 30); q.push('A', [0x80, 60, 0], now() + 50); q.pump(); q.stopAll(); });
  eq(r4.held, [], 'Note-On et Note-Off déjà confiés : rien d\'ajouté qui bloque');
  /* pump(pred) : ne pousse que les messages choisis ; les autres restent en file */
  let T = 5000; const out = []; const q = new GTS3.midi.SendQueue({ now: () => T });
  q.setPort('A', { id: 'a', name: 'A', caps: { clock: true, transport: true, cc: true, note: true }, send(b) { out.push(b.join(',')); } });
  q.push('A', [0x90, 60, 100], T + 10); q.push('A', [0xFC], T, { k: 'transport' });
  q.pump(m => m.meta && m.meta.k === 'transport');
  eq(out, ['252'], 'pump(filtre) : seul le transport part');
  eq(q.pending(), 1, 'pump(filtre) : la note reste en file (elle sera abandonnée par stopAll)');
}

console.log('== A2 clés héritées (« __proto__ », « constructor ») dans les projets');
{
  const evil = ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf'];
  evil.forEach(k => {
    let r; try { r = GTS3.dna.sanitize({ grammar: k, relations: [{ from: 'kick', to: 'clap', type: 'avoid', scope: k, strength: .5 }] }, []); } catch (e) { r = null; }
    ok(r && r.grammar === 'hardtek' && r.relations.every(x => x.scope === 'all'), 'DNA avec grammar/scope « ' + k + ' » : repli propre (grammaire hardtek, portée all)');
  });
  /* défense en profondeur : même si une portée hostile atteignait le calcul (DNA construit à la main, sans passer par sanitize) */
  const R = GTS3.relations, g = GTS3.grammars.hardtek, mkT = on => ({ len: 16, steps: Array.from({ length: 16 }, (_, i) => ({ on: on.includes(i) ? 1 : 0, v: 100 })) });
  evil.forEach(k => { let ev = null, err = null; try { ev = R.evaluate({ type: 'avoid', scope: k, strength: 1 }, mkT([0, 4, 8, 12]), mkT([0, 4, 8, 12]), g); } catch (e) { err = e; }
    ok(!err && ev && ev.n === 4 && ev.viol.length === 4, 'relations.evaluate avec portée « ' + k + ' » : traitée comme « all » sans exception' + (err ? ' : ' + err.message : '')); });
  const notes = []; GTS3.dna.sanitize({ relations: [{ from: 'kick', to: 'clap', type: 'avoid', scope: 'inconnue', strength: .5 }] }, notes);
  ok(notes.some(n => /portée/.test(n)), 'portée inconnue : une note le dit (plus de remplacement silencieux)');
  const S = E.newState(); S.seed = 3; E.generateAll(S); S.dna = { grammar: '__proto__', relations: [{ from: 'kick', to: 'hat', type: 'avoid', scope: 'constructor', strength: 1 }] };
  let res = null, err = null; try { res = GTS3.compose(S, { mode: 'all' }); } catch (e) { err = e; }
  ok(!err && res, 'compose sur un DNA hostile ne lève pas d\'exception' + (err ? ' : ' + err.message : ''));
  const p = JSON.parse('{"v":3,"genVersion":3,"tracks":[],"dna":{"__proto__":{"polluted":1},"grammar":"__proto__"}}');
  let r2; try { r2 = GTS3.sanitizeProject(p); } catch (e) { r2 = { thrown: e.message }; }
  ok(!r2.thrown, 'sanitizeProject : projet avec « __proto__ » sans exception'); ok(({}).polluted === undefined && Object.prototype.polluted === undefined, 'aucune pollution de Object.prototype');
}

console.log('== A3 fuzz de mutation des projets (déterministe) : jamais d\'exception, idempotent, utilisable ensuite');
{
  const rnd = mk(987), pick = a => a[Math.floor(rnd() * a.length)];
  const junk = () => pick([null, undefined, NaN, Infinity, -1, 0, 1e9, 'x', '', '__proto__', 'constructor', [], {}, [1, 2, 3], { a: 1 }, true, false, '0', 1.5, 'a'.repeat(300), [[]]]);
  const mutate = (o, d = 0) => {
    if (o === null || typeof o !== 'object') return rnd() < .15 ? junk() : o;
    const out = Array.isArray(o) ? o.slice() : Object.assign({}, o), keys = Object.keys(out), nm = 1 + Math.floor(rnd() * 3);
    for (let i = 0; i < nm && keys.length; i++) { const k = pick(keys), r = rnd(); if (r < .3) delete out[k]; else if (r < .6) out[k] = junk(); else out[k] = mutate(out[k], d + 1); }
    if (rnd() < .1) out[pick(['__proto__', 'constructor', 'extra', 'v3midi', 'dna', 'genVersion'])] = junk();
    return out;
  };
  const S = E.newState(); S.seed = 4242; E.generateAll(S); S.dna = GTS3.dna.sanitize(null, []); S.genVersion = 3;
  S.v3midi = GTS3.midi.sanitizeConf({ sync: { mode: 'master', outputs: ['A'] }, routes: { kick: { port: 'A' } }, ccMaps: [{ id: 'a', cc: 74, source: { kind: 'lane', lane: { type: 'ramp' } } }], devices: [{ id: 'd', name: 'x', ccs: [{ cc: 1 }] }] }, []);
  const base = JSON.parse(JSON.stringify(GTS3.toProject(S)));
  let accepted = 0, rejected = 0, thrown = 0, nonIdem = 0, unusable = 0, first = '';
  for (let i = 0; i < 3000; i++) {
    const m = mutate(JSON.parse(JSON.stringify(base))); let r;
    try { r = GTS3.sanitizeProject(JSON.parse(JSON.stringify(m))); } catch (e) { thrown++; first = first || e.message; continue; }
    if (!r.ok) { rejected++; continue; } accepted++;
    try {
      const p = GTS3.toProject(r.state), r2 = GTS3.sanitizeProject(JSON.parse(JSON.stringify(p)));
      if (!r2.ok || JSON.stringify(GTS3.toProject(r2.state)) !== JSON.stringify(p)) nonIdem++;
      if (i % 5 === 0) { const res = GTS3.compose(r.state, { mode: 'all' }); GTS3.applyCompose(r.state, res); }
      const ps = E.playState(r.state); E.tickEvents(r.state, ps.P, ps.B, 3); E.exportFiles(r.state); GTS3.exportV2(r.state);
    } catch (e) { unusable++; first = first || e.message; }
  }
  ok(thrown === 0, 'sanitizeProject : 0 exception sur 3000 projets mutés (' + accepted + ' acceptés, ' + rejected + ' rejetés)' + (first ? ' — ' + first : ''));
  ok(nonIdem === 0, 'relire un projet assaini donne exactement le même projet (idempotence) : ' + nonIdem + ' écart(s)');
  ok(unusable === 0, 'tout projet accepté se compose, se joue et s\'exporte sans exception : ' + unusable + ' échec(s)');
}

console.log('== A4 propriétés de compose sur des états variés (verrous, muets, longueurs polymétriques)');
{
  const rnd = mk(12345), pick = a => a[Math.floor(rnd() * a.length)]; let bad = [];
  for (let it = 0; it < 250; it++) {
    const S = E.newState(); S.seed = Math.floor(rnd() * 1e9); E.generateAll(S); S.dna = GTS3.dna.sanitize(null, []);
    if (rnd() < .5) S.dna.relations.forEach(r => { r.strength = rnd(); });
    S.tracks.forEach(t => { if (rnd() < .25) t.lock = 1; if (rnd() < .2) t.mute = 1; if (rnd() < .15) E.resizeTrack(t, pick([8, 12, 16, 24, 48, 64])); });
    const before = JSON.stringify(S), mode = pick(['all', 'one', 'recoordinate']), role = pick(['kick', 'clap', 'hat', 'perc', 'acid', 'lead']);
    let res; try { res = GTS3.compose(S, { mode, role }); } catch (e) { bad.push('exception ' + mode + ' ' + e.message); continue; }
    if (JSON.stringify(S) !== before) bad.push('compose a modifié S');
    const S2 = JSON.parse(before); GTS3.applyCompose(S2, res);
    S2.tracks.forEach(t => {
      const o = S.tracks.find(x => x.id === t.id);
      if (mode !== 'one' && o.lock && JSON.stringify(o.steps) !== JSON.stringify(t.steps)) bad.push('piste verrouillée modifiée ' + mode + ' ' + t.id);
      if (t.steps.length !== t.len) bad.push('len ≠ steps ' + t.id);
      if (t.steps.some(s => s.on && !(s.v >= 1 && s.v <= 127))) bad.push('vélocité hors borne ' + t.id);
    });
    try { E.sanitizeState(JSON.parse(JSON.stringify(GTS3.exportV2(S2)))); E.exportFiles(S2); } catch (e) { bad.push('export/sanitize V2 : ' + e.message); }
  }
  ok(bad.length === 0, '250 états aléatoires : pureté, verrous, longueurs, bornes, export V2 — ' + (bad.length ? bad.slice(0, 3).join(' ; ') : 'aucun écart'));
}

console.log('== A5 longueur de piste écrasée par la grammaire : signalée');
{
  const S = E.newState(); S.seed = 77; E.generateAll(S); E.resizeTrack(S.tracks.find(t => t.id === 'kick'), 24); S.dna = GTS3.dna.sanitize(null, []);
  const res = GTS3.compose(S, { mode: 'all' });
  ok(res.report.notes.some(n => /KICK.*24.*32/.test(n)), 'Recomposer : « KICK : longueur 24 → 32 » est signalé dans le rapport (' + JSON.stringify(res.report.notes) + ')');
  const S2 = E.newState(); S2.seed = 77; E.generateAll(S2); S2.dna = GTS3.dna.sanitize(null, []);
  ok(GTS3.compose(S2, { mode: 'all' }).report.notes.length === 0, 'aucune note quand les longueurs sont déjà celles de la grammaire');
  const S3 = E.newState(); S3.seed = 77; E.generateAll(S3); E.resizeTrack(S3.tracks.find(t => t.id === 'kick'), 24); S3.tracks.find(t => t.id === 'kick').lock = 1; S3.dna = GTS3.dna.sanitize(null, []);
  const r3 = GTS3.compose(S3, { mode: 'all' }); GTS3.applyCompose(S3, r3);
  ok(S3.tracks.find(t => t.id === 'kick').len === 24 && r3.report.notes.length === 0, 'piste verrouillée : longueur 24 conservée, rien à signaler');
}

console.log('== A6 avance de l\'esclave (leadMs)');
{
  const c = v => GTS3.midi.sanitizeConf({ sync: { mode: 'slave', leadMs: v } }, []).sync.leadMs;
  eq([c(undefined), c(null), c(''), c('x'), c(NaN)], [30, 30, 30, 30, 30], 'absent / invalide : 30 ms (valeur historique)');
  eq([c(0), c(12.4), c(100), c(250), c(-5)], [0, 12, 100, 100, 0], '0 conservé, arrondi, borné à 0–100 ms');
}
fin();
