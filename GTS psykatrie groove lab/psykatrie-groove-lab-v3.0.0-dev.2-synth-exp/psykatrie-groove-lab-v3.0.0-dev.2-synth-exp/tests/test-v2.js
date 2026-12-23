#!/usr/bin/env node
'use strict';
/* Tests spécifiques v2 : `node tests/test-v2.js`. Chaque test vise un constat d'audit corrigé (F1, F2, F3, F9-F14)
   ou une propriété revendiquée des moteurs Acidcore / Tribe. Aucune dépendance. */
const E = require('../src/engine.js');
let fail = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('ÉCHEC  ' + m); } else console.log('ok     ' + m); };
const J = o => JSON.stringify(o);
const fresh = (style, seed) => { const S = E.newState(); S.seed = seed; E.applyStyle(S, style); E.generateAll(S); return S; };
const STYLES = Object.keys(E.STYLES);

// F14 : un flux aléatoire par piste
{
  const a = fresh('core', 55), b = E.newState(); b.seed = 55; E.applyStyle(b, 'core'); E.tr(b, 'kick').lock = 1; E.generateAll(b);
  ok(J(E.tr(a, 'clap').steps) === J(E.tr(b, 'clap').steps) && J(E.tr(a, 'acid').steps) === J(E.tr(b, 'acid').steps),
    'F14 : verrouiller le kick ne change pas le clap ni l\'acid générés');
}
// F2 / F12 : lignes monophoniques sans recouvrement parasite
{
  let bad = 0, legato = 0, total = 0;
  for (const st of STYLES) for (let seed = 1; seed <= 60; seed++) {
    const S = fresh(st, seed), cyc = E.cycleBars(S);
    const ev = E.renderEvents(S, Math.min(cyc, 8), false);
    for (const id of ['acid', 'lead']) {
      const l = ev.filter(e => e.id === id).sort((x, y) => x.t - y.t);
      l.forEach((e, i) => { total++; const nx = l[i + 1]; if (!nx) return;
        if (e.t + e.dur > nx.t + 1e-9) { if (e.note === nx.note || id === 'lead') bad++; else legato++; } });
    }
  }
  ok(bad === 0, 'F2/F12 : aucun recouvrement à l\'unisson ni de lead (' + total + ' notes, ' + legato + ' slides légato vers une autre hauteur conservés)');
  const S = E.newState(), a = E.tr(S, 'acid'); a.steps = E.blank(16);
  Object.assign(a.steps[0], { on: 1, n: 0 }); Object.assign(a.steps[1], { on: 1, n: 0, s: 1 }); Object.assign(a.steps[8], { on: 1, n: 2, l: 3 });
  const e0 = E.stepEvent(S, a, a.steps[0], 0);
  ok(Math.abs(e0.dur - .5) < 1e-9, 'slide vers la MÊME hauteur : la note n\'est plus allongée (0,5 pas)');
  a.steps[1].n = 2; const e1 = E.stepEvent(S, a, a.steps[0], 0);
  ok(Math.abs(e1.dur - 1.12) < 1e-9, 'slide vers une hauteur DIFFÉRENTE : légato 1,12 pas conservé');
  const e8 = E.stepEvent(S, a, a.steps[8], 8);
  ok(Math.abs(e8.dur - 2.7) < 1e-9, 'gate par pas pour l\'acid (l=3 -> 2,7 pas) quand la place le permet');
  Object.assign(a.steps[10], { on: 1, n: 1 }); const e8b = E.stepEvent(S, a, a.steps[8], 8);
  ok(Math.abs(e8b.dur - 1.92) < 1e-9, 'gate tronqué avant la note suivante (écart 2 pas -> 1,92)');
}
// F1 : réalignement des cycles
{
  const S = E.newState(); E.tr(S, 'perc').len = 12; E.tr(S, 'lead').mute = 1;
  ok(E.cycleSteps(S) === 48 && E.cycleBars(S) === 3, 'F1 : PPCM(16,12) = 48 pas = 3 mesures (lead muet ignoré)');
  E.tr(S, 'lead').mute = 0;
  ok(E.cycleSteps(S) === 96, 'F1 : avec le lead de 32 pas, PPCM(16,12,32) = 96 pas = 6 mesures');
  const T = fresh('tribe', 7);
  ok(E.cycleSteps(T) === 240 && E.cycleBars(T) === 15, 'F1 : Tribe (16/24/20) : cycle exact 240 pas = 15 mesures');
  let allLoop = true;
  for (const st of STYLES) for (const seed of [3, 14, 159]) {
    const X = fresh(st, seed), c = E.cycleSteps(X), ev = E.renderEvents(X, 2 * c / 16, false);
    const key = e => [e.id, e.note, e.vel, e.dur].join('/');
    const A = ev.filter(e => e.t < c).map(e => key(e) + '@' + e.t.toFixed(3)).sort();
    const B = ev.filter(e => e.t >= c).map(e => key(e) + '@' + (e.t - c).toFixed(3)).sort();
    // les probabilités de pas (p<100) dépendent du tick absolu : on compare donc seulement les pas à 100 %
    const p100 = X.tracks.every(t => t.steps.every(s => !s.on || s.p === 100));
    if (p100 && J(A) !== J(B)) allLoop = false;
  }
  ok(allLoop, 'F1 : exporter 2 cycles exacts donne deux fois la même chose (pistes à 100 %) pour les 4 styles');
  const zipTxt = E.exportFiles(T, 15, false).find(f => f.name === 'LISEZMOI.txt').data;
  ok(/alignée/.test(Buffer.from(zipTxt).toString()), 'LISEZMOI : indique que la boucle est alignée (15 mesures)');
  ok(/NON alignée/.test(Buffer.from(E.exportFiles(T, 16, false).find(f => f.name === 'LISEZMOI.txt').data).toString()), 'LISEZMOI : signale une durée non alignée (16 mesures)');
}
// F3 : lecture = export, S jamais modifié
{
  let same = true, untouched = true, differs = false;
  for (const st of STYLES) {
    const S = fresh(st, 99); S.evo.on = 1; S.evo.bars = 1; S.evo.amt = .4; S.evo.layers = 1;
    const before = J(S), ps = E.playState(S), live = [];
    for (let tk = 0; tk < 16 * 24; tk++) E.tickEvents(S, ps.P, ps.B, tk).forEach(e => live.push(e));
    const exp = E.renderEvents(S, 24, true), flat = a => J(a.map(e => [e.id, e.note, e.vel, e.t, +e.dur.toFixed(4)]));
    if (flat(live) !== flat(exp)) same = false;
    if (J(S) !== before) untouched = false;
    if (flat(exp) !== flat(E.renderEvents(S, 24, false))) differs = true;
  }
  ok(same, 'F3 : événements joués en direct (tickEvents) == événements exportés, 24 mesures, 4 styles, évolution + couches');
  ok(untouched, 'F3 : l\'évolution ne modifie jamais le pattern de base S');
  ok(differs, 'F3 : l\'évolution change bien la musique par rapport à l\'export sans évolution');
  const S = fresh('acid', 5); S.evo.on = 1; S.evo.bars = 1; S.evo.amt = .5; S.evo.ret = 4;
  const ps = E.playState(S); let atRet = true;
  for (let b = 1; b <= 8; b++) { for (let k = 0; k < 16; k++) E.tickEvents(S, ps.P, ps.B, (b - 1) * 16 + k);
    E.tickEvents(S, ps.P, ps.B, b * 16);
    if (b % 4 === 0 && J(ps.P.tracks.map(t => t.steps)) !== J(S.tracks.map(t => t.steps))) atRet = false; }
  ok(atRet, 'Evolution : « retour au pattern initial » toutes les 4 mesures restitue exactement la base');
  const L = fresh('tribe', 8); L.evo.on = 1; L.evo.bars = 1; L.evo.amt = .6; L.evo.layers = 1; L.evo.ret = 0;
  const pl = E.playState(L); let off = 0, kickOff = 0;
  for (let tk = 0; tk < 16 * 64; tk++) { E.tickEvents(L, pl.P, pl.B, tk); if (tk % 16 === 0) { off += pl.P.tracks.filter(t => t.off).length; if (E.tr(pl.P, 'kick').off) kickOff++; } }
  ok(off > 0 && kickOff === 0, 'Couches : des pistes entrent/sortent (' + off + ' mesures-piste coupées) et le kick ne sort jamais');
}
// Moteurs : propriétés revendiquées
{
  let first = 0, last = 0, tension = 0, coreOk = 0, N = 100, protectOk = true;
  for (let seed = 1; seed <= N; seed++) {
    const S = fresh('core', seed), a = E.tr(S, 'acid');
    if (a.steps[0].on && a.steps[0].a && a.steps[0].n === 0) first++;
    const f = a.steps[31]; if (f.on && f.n === 0 && f.a && f.s) last++;
    if (a.steps.some(s => s.on && (s.n === 1 || s.n === 4 || s.n === 6))) tension++;
    if (a.core.length > 0) coreOk++;
    S.char.stab = 1; const before = a.steps.map(s => [s.on, s.n, s.a, s.s]);
    for (let i = 0; i < 100; i++) E.mutateTrack(S, a, .6, E.rng(seed * 100 + i));
    a.core.forEach(i => { if (J([a.steps[i].on, a.steps[i].n, a.steps[i].a, a.steps[i].s]) !== J(before[i])) protectOk = false; });
  }
  ok(first === N, 'Acidcore : 1er pas = tonique accentuée (' + first + '/' + N + ')');
  ok(last === N, 'Acidcore : résolution — dernier pas de la phrase de 2 mesures = tonique accentuée en slide (' + last + '/' + N + ')');
  ok(tension > N * .9, 'Acidcore : notes de tension (b2, b5, b6) présentes dans ' + tension + ' % des phrases');
  ok(coreOk === N && protectOk, 'Acidcore : noyau de la phrase défini et intact après 100 mutations à 60 % avec Stabilité = 100 %');
  const S0 = fresh('core', 4); const k = E.tr(S0, 'kick');
  ok(k.steps.filter((s, i) => i % 4 === 0).every(s => s.on), 'Acidcore : 4/4 martelé sans exception');
  let hats = 0, dens = 0;
  for (let seed = 1; seed <= 50; seed++) { const S = fresh('core', seed), h = E.tr(S, 'hat'); hats += [2, 6, 10, 14].every(i => h.steps[i].on && h.steps[i].n === 1) ? 1 : 0; dens += E.tr(S, 'acid').steps.filter(s => s.on).length / 32; }
  ok(hats === 50, 'Acidcore : hat ouvert sur chacun des 4 contretemps de croche');
  ok(dens / 50 > .75, 'Acidcore : ligne 303 quasi continue (' + Math.round(100 * dens / 50) + ' % des pas joués sur 2 mesures)');
  let percOk = 0, bassOk = 0, kicks = 0;
  for (let seed = 1; seed <= N; seed++) {
    const S = fresh('tribe', seed), p = E.tr(S, 'perc'), a = E.tr(S, 'acid'), kk = E.tr(S, 'kick');
    if (p.len === 24 && p.steps.filter(s => s.on && s.n === 2).length >= 6) percOk++;
    if (a.steps[0].on && a.steps[0].n === 0 && a.steps.every((s, i) => !s.on || [0, 3, 6, 8, 11, 14].includes(i))) bassOk++;
    if (kk.steps[0].on && kk.steps[8].on && !kk.steps[4].on && !kk.steps[12].on) kicks++;
  }
  ok(percOk === N, 'Tribe : PERC sur 24 pas avec au moins 6 appuis de tom grave (groupes additifs)');
  ok(bassOk === N, 'Tribe : basse uniquement sur les débuts de groupes 3+3+2 (pas 0,3,6,8,11,14)');
  ok(kicks === N, 'Tribe : kick brisé (pas 0 et 8, jamais sur 4 ni 12)');
}
// Macros et migration
{
  const A = fresh('core', 21), B = E.newState(); B.seed = 21; E.applyStyle(B, 'core'); B.char.cplx = 1; B.char.vari = 1; E.generateAll(B);
  ok(J(E.tr(A, 'acid').steps) !== J(E.tr(B, 'acid').steps), 'Macros : Complexité/Variation changent la phrase acid d\'Acidcore');
  const old = JSON.parse(J(fresh('acid', 3))); delete old.char; old.v = 1; delete old.evo.ret; delete old.evo.layers; old.tracks.forEach(t => { delete t.evo; delete t.evoEvery; delete t.core; });
  const m = E.migrate(old);
  ok(m.v === 2 && m.char.stab > 0 && m.evo.ret === 0 && m.tracks.every(t => t.evo === 1 && Array.isArray(t.core)), 'Migration : un projet v1 est complété sans perte');
  ok(E.renderEvents(m, 4, true).length > 0, 'Migration : le projet migré s\'exporte');
}
console.log('\n' + (n - fail) + '/' + n + ' tests v2 réussis'); process.exit(fail ? 1 : 0);
