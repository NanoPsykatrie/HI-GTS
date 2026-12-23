#!/usr/bin/env node
'use strict';
/* Tests unitaires et d'intégration du moteur V3 : `node tests/v3/test-v3-unit.js`. Sans navigateur, sans DOM. */
const { load } = require('./load.js'), { ok, eq, throws, fin, mean } = require('./h.js');
const { E, GTS3 } = load();
const R = GTS3.relations, U = GTS3.util;
const mk = (len, on) => ({ len, steps: Array.from({ length: len }, (_, i) => ({ on: on.includes(i) ? 1 : 0, v: 100, n: 0, o: 0, a: 0, s: 0, l: 1, p: 100 })) });
const G = GTS3.grammars.hardtek;
const fresh = (style, seed) => { const S = E.newState(); S.seed = seed; E.applyStyle(S, style || 'hardtek'); E.generateAll(S); S.genVersion = 3; S.dna = GTS3.dna.sanitize(undefined, []); return S; };
const J = o => JSON.stringify(o);

console.log('== U1 graines');
{ const S = fresh('hardtek', 303);
  ok(GTS3.seed3(S, 'kick', 0) === GTS3.seed3(S, 'kick', 0), 'seed3 déterministe');
  ok(new Set(['kick', 'clap', 'hat'].map(r => GTS3.seed3(S, r, 0))).size === 3, 'seed3 : un flux par rôle');
  ok(GTS3.seed3(S, 'kick', 0) !== GTS3.seed3(S, 'kick', 1), 'seed3 dépend du sel');
  const S2 = fresh('hardtek', 304); ok(GTS3.seed3(S, 'kick', 0) !== GTS3.seed3(S2, 'kick', 0), 'seed3 dépend de la graine du projet');
  ok(GTS3.seed3(S, 'kick', 0) !== E.h32('kick', 0, S.seed), 'flux V3 distinct du flux V2 du même rôle'); }

console.log('== U2 DNA');
{ const notes = [];
  const d = GTS3.dna.sanitize({ grammar: 'inconnue', energy: 9, sync: -1, relations: [
    { from: 'hat', to: 'kick', type: 'avoid', scope: 'all', strength: .5 },          // contre la priorité : cycle potentiel
    { from: 'kick', to: 'hat', type: 'avoid', scope: 'all', strength: 2 },
    { from: 'kick', to: 'hat', type: 'avoid', scope: 'all', strength: .1 },          // doublon
    { from: 'kick', to: 'perc', type: 'avoid', scope: 'all', strength: .5 },         // hors grammaire
    { from: 'kick', to: 'hat', type: 'magie', scope: 'all', strength: .5 },
    { from: 'kick', to: 'clap', type: 'follow', scope: 'nimporte', strength: .5 } ] }, notes);
  eq(d.grammar, 'hardtek', 'grammaire inconnue → repli sur une grammaire enregistrée');
  ok(d.energy === 1 && d.sync === 0, 'energy/sync ramenés dans [0,1]');
  eq(d.relations.map(r => r.from + '>' + r.to + ':' + r.type + ':' + r.scope + ':' + r.strength), ['kick>hat:avoid:all:1', 'kick>clap:follow:all:.5'.replace('.5', '0.5')], 'relations invalides retirées, force bornée, scope inconnu → all');
  ok(notes.length >= 5, 'chaque correction produit une note (' + notes.length + ')');
  for (const g of [undefined, null, 5, 'x', [], { relations: 'x' }]) { let r; try { r = GTS3.dna.sanitize(g, []); } catch (e) { r = null; } ok(r && r.v === 1, 'sanitize ne lève pas pour ' + J(g)); }
  const a = GTS3.dna.sanitize(undefined, []); eq(GTS3.dna.sanitize(a, []), a, 'sanitize idempotent'); }

console.log('== U3 grammaires invalides refusées');
{ const base = () => ({ id: 'x', bar: 16, roles: ['kick'], len: { kick: 16 }, positions: { beat: [0, 4] }, anchors: {}, relations: [], preset: { energy: .5, sync: .5, fill: .5 }, generate: { kick: () => [] } });
  const bad = (f, m) => throws(() => { const g = base(); f(g); GTS3.registerGrammar(g); }, 'refusée : ' + m);
  bad(g => { g.roles = []; }, 'rôles vides'); bad(g => { g.roles = ['kick', 'kick']; }, 'rôle en double'); bad(g => { g.roles = ['banjo']; g.len = { banjo: 16 }; g.generate = { banjo() {} }; }, 'rôle inconnu');
  bad(g => { g.generate = {}; }, 'générateur manquant'); bad(g => { g.len.kick = 17; }, 'longueur hors liste V2'); bad(g => { g.positions.beat = [0, 16]; }, 'position hors mesure'); bad(g => { g.bar = 8; }, 'bar≠16');
  ok(!GTS3.grammars.x, 'aucune grammaire invalide n\'est enregistrée'); }

console.log('== U4 évaluation des relations');
{ const g = { positions: { bb: [4, 12] } };
  const F = mk(16, [0, 4, 8, 12]), T = mk(16, [4, 12, 2]);
  let ev = R.evaluate({ type: 'avoid', scope: 'all', strength: 1 }, F, T, g); eq([ev.n, ev.viol, ev.allowed], [4, [4, 12], 0], 'avoid : 4 événements, 2 violations (4,12), tolérance 0 à force 1');
  ev = R.evaluate({ type: 'avoid', scope: 'bb', strength: .5 }, F, T, g); eq([ev.n, ev.viol.length, ev.allowed], [2, 2, 1], 'avoid scope nommé : tolérance floor(0,5×2)=1');
  ev = R.evaluate({ type: 'avoid', scope: 'all', strength: 0 }, F, T, g); ok(ev.allowed === ev.n, 'force 0 : tout est toléré (aucune contrainte)');
  ev = R.evaluate({ type: 'follow', scope: 'all', strength: 1 }, F, T, g); eq([ev.n, ev.viol], [4, [0, 8]], 'follow : la cible doit doubler la source (0 et 8 manquent)');
  ev = R.evaluate({ type: 'complete', scope: 'bb', strength: 1 }, mk(16, [4]), mk(16, [12]), g); eq([ev.n, ev.viol], [2, []], 'complete : union couvre le scope');
  ev = R.evaluate({ type: 'complete', scope: 'bb', strength: 1 }, mk(16, []), mk(16, [12]), g); eq(ev.viol, [4], 'complete : trou en 4');
  ev = R.evaluate({ type: 'respond', scope: 'all', strength: 1 }, mk(16, [0]), mk(16, []), g); eq([ev.n, ev.viol], [1, [8]], 'respond : appel fenêtre 0 sans réponse fenêtre 1');
  ev = R.evaluate({ type: 'respond', scope: 'all', strength: 1 }, mk(16, [0]), mk(16, [9]), g); eq(ev.viol, [], 'respond : réponse présente');
  const F2 = mk(16, [0, 4, 8, 12]), T2 = mk(32, [0]); ev = R.evaluate({ type: 'avoid', scope: 'all', strength: 1 }, F2, T2, g); eq(ev.n, 8, 'polymétrie : cycle = ppcm(16,32)=32 → 8 événements source');
  const F3 = mk(12, [0]), T3 = mk(16, [0]); ev = R.evaluate({ type: 'avoid', scope: 'all', strength: 1 }, F3, T3, g); ok(ev.n === 4 && ev.viol.length === 1, 'polymétrie 12 vs 16 : ppcm 48, collisions comptées sur le cycle complet'); }

console.log('== U5 réparation bornée');
{ const g = { positions: { bb: [4, 12] } }, rel = { from: 'a', to: 'b', type: 'avoid', scope: 'all', strength: 1 };
  const A = mk(16, [0, 4, 8, 12]), B = mk(16, [0, 2, 4]);
  let r = R.repair('b', { len: 16, steps: JSON.parse(J(B.steps)) }, [rel], { a: A }, g, { budget: 10, protect: new Set([4]), vel: 80 });
  const after = { len: 16, steps: r.steps }; const ev = R.evaluate(rel, A, after, g);
  ok(r.steps[4].on === 1, 'ancre protégée jamais déplacée (indice 4)'); ok(ev.viol.length === 1 && ev.viol[0] === 4, 'seule la violation protégée subsiste');
  ok(r.log.every(l => l.op === 'shift' || l.op === 'drop'), 'journal : opérations shift/drop tracées'); ok(r.log.length === 1 && r.log[0].at === 0, 'le pas 0 est décalé (1 réparation journalisée)');
  r = R.repair('b', { len: 16, steps: JSON.parse(J(B.steps)) }, [rel], { a: A }, g, { budget: 0, protect: new Set(), vel: 80 }); ok(r.log.length === 0 && J(r.steps) === J(B.steps), 'budget 0 : aucune modification');
  r = R.repair('b', { len: 16, steps: JSON.parse(J(B.steps)) }, [{ ...rel, strength: 0 }], { a: A }, g, { budget: 9, protect: new Set(), vel: 80 }); ok(r.log.length === 0, 'force 0 : aucune réparation');
  const fol = { from: 'a', to: 'b', type: 'follow', scope: 'all', strength: 1 };
  r = R.repair('b', { len: 16, steps: JSON.parse(J(mk(16, [4]).steps)) }, [fol], { a: A }, g, { budget: 9, protect: new Set(), vel: 77 }); ok([0, 4, 8, 12].every(i => r.steps[i].on) && r.steps[0].v === 77, 'follow : attaques ajoutées (vélocité demandée)');
  const av = { from: 'a', to: 'b', type: 'avoid', scope: 'all', strength: 1 };
  r = R.repair('b', { len: 16, steps: JSON.parse(J(mk(16, [1]).steps)) }, [fol, av], { a: mk(16, [1]) }, g, { budget: 9, protect: new Set(), vel: 80 }); ok(r.steps[1].on === 1, 'une attaque requise par un follow n\'est pas supprimée par un avoid'); }

console.log('== U6 ports (contrats)');
{ const m = GTS3.ports.mockOut('t'); eq(GTS3.ports.validate('midiOut', m), [], 'mockOut conforme'); ok(GTS3.ports.validate('midiOut', { id: 1 }).length >= 3, 'adaptateur incomplet détecté');
  ok(GTS3.ports.validate('midiOut', { ...m, caps: { clock: 1 } }).length > 0, 'capacités non booléennes refusées'); ok(GTS3.ports.validate('zzz', {}).length === 1, 'type de port inconnu'); }

console.log('== I composition');
{ const S = fresh('hardtek', 303), before = J(S);
  const r1 = GTS3.compose(S, { mode: 'all' }); ok(J(S) === before, 'I1 compose est pure : S inchangé');
  const r2 = GTS3.compose(JSON.parse(before), { mode: 'all' }); ok(J(r1) === J(r2), 'I2 déterminisme (même résultat après aller-retour JSON de S)');
  const r3 = GTS3.compose(S, { mode: 'all', salt: 5 }); ok(J(r3.tracks) !== J(r1.tracks), 'le sel change le résultat');
  ['kick', 'clap', 'hat'].forEach(k => ok(r1.tracks[k].len === 32, 'I2b ' + k + ' : phrase de 32 pas'));
  ok(!r1.tracks.perc || r1.tracks.perc.len === S.tracks.find(t => t.id === 'perc').len, 'perc garde sa longueur (polymétrie V2)'); }
{ // I3 : tous styles V2, hors grammaire = V2 à graine égale
  for (const st of ['acid', 'hardtek', 'core', 'tribe']) for (const seed of [11, 303, 4242]) {
    const S = fresh(st, seed), S2 = fresh(st, seed); // S2 = V2 pur (generateAll)
    const r = GTS3.compose(S, { mode: 'all' });
    ['perc', 'acid', 'lead'].forEach(id => { ok(J(r.tracks[id].steps) === J(S2.tracks.find(t => t.id === id).steps), 'I3 ' + st + '/' + seed + ' ' + id + ' = V2 (même graine)'); }); } }
console.log('== I4 force 0 = génération indépendante');
{ for (const seed of [1, 303, 777]) {
    const S = fresh('hardtek', seed); S.dna.relations.forEach(r => { r.strength = 0; });
    const r = GTS3.compose(S, { mode: 'all' });
    ['kick', 'clap', 'hat'].forEach(k => { const t = S.tracks.find(x => x.id === k);
      const solo = G.generate[k](S.dna, { len: 32, dens: t.dens / 100 }, E.rng(GTS3.seed3(S, k, 0)), null);
      ok(J(solo) === J(r.tracks[k].steps), 'I4 seed ' + seed + ' ' + k + ' : force 0 ≡ génération sans contexte'); });
    ok(r.report.repairCount === 0, 'I4 aucune réparation à force 0'); } }
console.log('== I5 Lock / I6 Mute / I7 autonomie');
{ const S = fresh('hardtek', 303);
  const hat = S.tracks.find(t => t.id === 'hat'); hat.len = 16; hat.steps = mk(16, [0, 1, 2, 3, 4]).steps; hat.lock = 1; const lockedBefore = J(hat);
  const all = GTS3.compose(S, { mode: 'all' }); ok(!all.tracks.hat, 'I5 all : piste Lock non régénérée'); GTS3.applyCompose(S, all); ok(J(S.tracks.find(t => t.id === 'hat')) === lockedBefore, 'I5 all : piste Lock octet pour octet identique');
  const rc = GTS3.compose(S, { mode: 'recoordinate' }); ok(!rc.tracks.hat, 'I5 recoordonner : piste Lock jamais modifiée'); ok(rc.report.roles.hat.action === 'locked', 'I5 rapport : hat « locked »');
  ok(rc.report.relations.some(r => r.to === 'hat' && r.violations > 0), 'I5 violations restantes sur la piste Lock sont RAPPORTÉES, pas corrigées');
  const kickLen = S.tracks.find(t => t.id === 'kick').len; ok(kickLen === 32, 'I5 les autres rôles ont bien été composés (kick 32)'); }
{ const S = fresh('hardtek', 303); const M = JSON.parse(J(S)); M.tracks.find(t => t.id === 'kick').mute = 1;
  let same = 0, differsWithoutKick = 0; const NK = JSON.parse(J(S)); NK.tracks.find(t => t.id === 'kick').steps.forEach(x => { x.on = 0; });
  for (let salt = 1; salt <= 60; salt++) { const a = GTS3.compose(S, { mode: 'one', role: 'hat', salt }), b = GTS3.compose(M, { mode: 'one', role: 'hat', salt }), c0 = GTS3.compose(NK, { mode: 'one', role: 'hat', salt });
    if (J(a.tracks) === J(b.tracks)) same++; if (J(a.tracks) !== J(c0.tracks)) differsWithoutKick++; }
  ok(same === 60, 'I6 Mute : une piste muette reste dans le contexte musical (hat identique pour 60 sels : ' + same + '/60)');
  ok(differsWithoutKick >= 5, 'I6 contrôle positif : retirer réellement le kick CHANGE le hat (' + differsWithoutKick + '/60) — le test distingue bien « muet » et « absent »');
  const c = GTS3.compose(M, { mode: 'all' }), d = GTS3.compose(S, { mode: 'all' }); ok(J(c.tracks) === J(d.tracks), 'I6 Mute : composition globale identique avec ou sans Mute'); }
{ const S = fresh('hardtek', 909), snapshot = J(S);
  const S2 = JSON.parse(snapshot); const rep = GTS3.run(S2, { mode: 'one', role: 'hat' });
  S2.tracks.forEach(t => { if (t.id !== 'hat') ok(J(t) === J(S.tracks.find(x => x.id === t.id)), 'I7 Gen hat : piste ' + t.id + ' octet pour octet inchangée'); });
  ok(S2.gen === S.gen + 1, 'I7 S.gen incrémenté comme en V2'); ok(J(S2.tracks.find(t => t.id === 'hat').steps) !== J(S.tracks.find(t => t.id === 'hat').steps), 'I7 hat régénéré');
  const S3 = JSON.parse(snapshot); S3.tracks.find(t => t.id === 'kick').lock = 1; const kb = J(S3.tracks.find(t => t.id === 'kick')); GTS3.run(S3, { mode: 'one', role: 'hat' }); ok(J(S3.tracks.find(t => t.id === 'kick')) === kb, 'I7 Gen hat avec kick verrouillé : kick intact');
  // Gen individuel d'une piste hors grammaire = générateur V2 à la graine V2
  const S4 = JSON.parse(snapshot); const t = S4.tracks.find(x => x.id === 'acid'); const expect = E.genTrack(S4, t, E.trackRng(S4, t, S4.gen + 1));
  GTS3.run(S4, { mode: 'one', role: 'acid' }); ok(J(S4.tracks.find(x => x.id === 'acid').steps) === J(expect), 'I7 Gen acid (hors grammaire) ≡ V2 à graine égale'); }
console.log('== I8 recoordonner');
{ let red = 0, noInc = 0, bounded = 0, conv = 0, tot = 0, unfixable = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const S = fresh('hardtek', seed), h = S.tracks.find(t => t.id === 'hat'), k = S.tracks.find(t => t.id === 'kick');
    k.steps.forEach((s, i) => { if (s.on && i % 4) { h.steps[i].on = 1; h.steps[i].v = 90; } });          // sabote : le hat double les roulements du kick
    const viol = St => GTS3.analyze(St).relations.find(r => r.key === 'kick>hat:avoid');
    const before = viol(S); if (before.violations <= before.allowed) continue; tot++;
    const rc = GTS3.compose(S, { mode: 'recoordinate' });
    const S2 = JSON.parse(J(S)); GTS3.applyCompose(S2, rc);
    const a1 = viol(S2);
    if (a1.violations < before.violations) red++; else unfixable++;
    if (a1.violations <= before.violations) noInc++;
    const hatNow = rc.tracks.hat ? rc.tracks.hat.steps : h.steps, nAtt = h.steps.filter(s => s.on).length;
    const diff = hatNow.reduce((n, s, i) => n + (s.on !== h.steps[i].on ? 1 : 0), 0);
    if (diff <= 2 * Math.max(2, Math.ceil(.15 * nAtt))) bounded++;                                         // un « shift » modifie 2 pas
    let prev = a1.violations, fixed = false;
    for (let it = 0; it < 6; it++) { const r = GTS3.compose(S2, { mode: 'recoordinate' }); if (!r.tracks.hat) { fixed = true; break; } GTS3.applyCompose(S2, r); const v = viol(S2).violations; if (v > prev) break; prev = v; }
    if (fixed) conv++;
  }
  console.log('       cas sabotés : ' + tot + ' ; violations réduites : ' + red + ' ; non réductibles (pas de repli sûr, rapportées) : ' + unfixable);
  ok(tot >= 30, 'I8 assez de cas sabotés (' + tot + ')');
  ok(red / tot >= .9, 'I8 « Recoordonner » réduit les collisions dans ' + red + '/' + tot + ' cas (≥ 90 %)');
  ok(noInc === tot, 'I8 jamais d\'aggravation (' + noInc + '/' + tot + ')');
  ok(bounded === tot, 'I8 modifications bornées par appel (≤ 15 % des attaques ; un décalage = 2 pas) : ' + bounded + '/' + tot);
  ok(conv === tot, 'I8 appels répétés : jamais d\'aggravation et point fixe atteint en ≤ 6 appels (' + conv + '/' + tot + ')'); }
console.log('== I9 force continue (monotonie)');
{ const viol = s => { let t = 0; for (let seed = 1; seed <= 80; seed++) { const S = fresh('hardtek', seed); S.dna.relations.forEach(r => { r.strength = s; });
      const rep = GTS3.compose(S, { mode: 'all' }).report; t += rep.relations.find(r => r.key === 'kick>hat:avoid').violations; } return t / 80; };
  const v0 = viol(0), v3 = viol(.3), v7 = viol(.7), v1 = viol(1);
  console.log('       violations kick>hat moyennes : force 0 =', v0.toFixed(2), '; .3 =', v3.toFixed(2), '; .7 =', v7.toFixed(2), '; 1 =', v1.toFixed(2));
  ok(v0 > v3 && v3 > v7 && v7 >= v1, 'I9 plus la force monte, moins il y a de collisions kick/hat (monotone)'); }
console.log('== I10 budget temps');
{ const S = fresh('hardtek', 5); const t0 = process.hrtime.bigint(); for (let i = 0; i < 200; i++) GTS3.compose(S, { mode: 'all', salt: i }); const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 200;
  console.log('       compose(all) ≈ ' + ms.toFixed(2) + ' ms (Node, machine de test)'); ok(ms < 25, 'I10 compose(all) < 25 ms en moyenne (mesuré ' + ms.toFixed(2) + ' ms)'); }
fin();
