#!/usr/bin/env node
'use strict';
/* Tests MUSICAUX V3 (statistiques sur 200 graines) : `node tests/v3/test-v3-musical.js`.
   Ils mesurent des PROPRIÉTÉS STRUCTURELLES (coordination, ancres, diversité). Ils ne disent PAS que la musique est « bonne » :
   l'écoute à l'aveugle (docs/20, protocole L1) reste à faire par l'utilisateur. Seuils fixés AVANT la mesure (plan, doc 2 §6), sauf mention. */
const { load } = require('./load.js'), { ok, fin, mean, tPaired } = require('./h.js');
const { E, GTS3 } = load(), U = GTS3.util;
const N = 200, SEEDS = Array.from({ length: N }, (_, i) => 1000 + i * 7);
const lcm = U.lcm;
const T = (S, id) => S.tracks.find(t => t.id === id);
const att = t => t.steps.map((s, i) => s.on ? i : -1).filter(i => i >= 0);
const onAt = (t, p) => !!t.steps[U.mod(p, t.len)].on;
/* part des attaques de A qui tombent sur une attaque de B (cycle ppcm) */
function overlap(A, B, pred) {
  const L = lcm(A.len, B.len); let na = 0, hit = 0;
  for (let p = 0; p < L; p++) if (onAt(A, p) && (!pred || pred(p))) { na++; if (onAt(B, p)) hit++; }
  return na ? hit / na : 0;
}
function v3(seed, mutateDna) { const S = E.newState(); S.seed = seed; E.applyStyle(S, 'hardtek'); S.genVersion = 3; S.dna = GTS3.dna.sanitize(undefined, []); if (mutateDna) mutateDna(S.dna); GTS3.run(S, { mode: 'all' }); return S; }
function v2(seed) { const S = E.newState(); S.seed = seed; E.applyStyle(S, 'hardtek'); E.generateAll(S); return S; }
const V3 = SEEDS.map(s => v3(s)), V2 = SEEDS.map(v2), V3off = SEEDS.map(s => v3(s, d => d.relations.forEach(r => { r.strength = 0; })));
const shufIdx = i => (i + 37) % N;

function stats(P, label) {
  const hk = P.map(S => overlap(T(S, 'hat'), T(S, 'kick')));
  const hkShuf = P.map((S, i) => overlap(T(S, 'hat'), T(P[shufIdx(i)], 'kick')));
  const ckOff = P.map(S => overlap(T(S, 'clap'), T(S, 'kick'), p => p % 4 !== 0));
  const apb = P.map(S => (att(T(S, 'kick')).length / (T(S, 'kick').len / 16)) + (att(T(S, 'clap')).length / (T(S, 'clap').len / 16)) + (att(T(S, 'hat')).length / (T(S, 'hat').len / 16)));
  const uniq = id => new Set(P.map(S => JSON.stringify(att(T(S, id))))).size;
  return { label, hk, hkShuf, ckOff, apb, tCoord: tPaired(hk, hkShuf), hatOnKick: mean(hk), hatOnKickShuf: mean(hkShuf), clapOffKick: mean(ckOff), attacksPerBar: mean(apb), kickPat: uniq('kick'), clapPat: uniq('clap'), hatPat: uniq('hat') };
}
const a = stats(V3, 'V3 (relations .4–.9)'), b = stats(V2, 'V2 hardtek (référence)'), c = stats(V3off, 'V3 relations à force 0 (ablation)');
const f = x => (+x).toFixed(3);
console.log('       ' + 'métrique'.padEnd(34) + [a, b, c].map(x => x.label.padEnd(26)).join(''));
[['hat sur kick (même projet)', 'hatOnKick'], ['hat sur kick (kick d\'un autre projet)', 'hatOnKickShuf'], ['t apparié même/mélangé', 'tCoord'], ['clap sur kick hors temps', 'clapOffKick'], ['attaques/mesure (kick+clap+hat)', 'attacksPerBar'], ['motifs kick distincts /200', 'kickPat'], ['motifs clap distincts', 'clapPat'], ['motifs hat distincts', 'hatPat']]
  .forEach(([n, k]) => console.log('       ' + n.padEnd(34) + [a, b, c].map(x => String(typeof x[k] === 'number' && !Number.isInteger(x[k]) ? f(x[k]) : x[k]).padEnd(26)).join('')));

ok(a.tCoord <= -5, 'E1 coordination : t apparié (même projet vs kick mélangé) = ' + f(a.tCoord) + ' ≤ −5 (le hat évite SON kick)');
ok(Math.abs(b.tCoord) < 3, 'E1b contrôle : V2 ne coordonne pas (|t| = ' + f(Math.abs(b.tCoord)) + ' < 3) — le test distingue V2 et V3');
ok(Math.abs(c.tCoord) < 3, 'E2 ablation : relations à force 0 → |t| = ' + f(Math.abs(c.tCoord)) + ' < 3 (la coordination vient bien des relations)');
ok(a.hatOnKick <= .12, 'E3 hat sur kick ' + f(a.hatOnKick) + ' ≤ 0,12 (V2 : ' + f(b.hatOnKick) + ')');
ok(a.hatOnKick < b.hatOnKick * .6, 'E3b hat sur kick V3 < 60 % de la valeur V2');
ok(a.clapOffKick <= .10, 'E4 clap sur roulement de kick hors temps ' + f(a.clapOffKick) + ' ≤ 0,10 (V2 : ' + f(b.clapOffKick) + ')');
ok(a.kickPat >= 30 && a.hatPat >= 30, 'E5 diversité : kick ' + a.kickPat + ' et hat ' + a.hatPat + ' motifs distincts ≥ 30 (V2 : ' + b.kickPat + ' / ' + b.hatPat + ')');
ok(a.clapPat >= 10, 'E5b clap : ' + a.clapPat + ' motifs distincts ≥ 10 (V2 : ' + b.clapPat + ')');
const anchors = V3.every(S => [0, 4, 8, 12, 16, 20, 24, 28].every(i => T(S, 'kick').steps[i].on) && [4, 12, 20, 28].every(i => T(S, 'clap').steps[i].on));
ok(anchors, 'E6 ancres : kick sur les 4 temps et clap sur les contretemps dans 200/200 projets');
ok(a.attacksPerBar <= b.attacksPerBar * 1.10, 'E7 densité : ' + f(a.attacksPerBar) + ' attaques/mesure ≤ 110 % de V2 (' + f(b.attacksPerBar) + ') — pas de surcharge');
ok(a.attacksPerBar >= b.attacksPerBar * .7, 'E7b densité : ≥ 70 % de V2 (pas de section rythmique vide)');
const valid = V3.every(S => ['kick', 'clap', 'hat'].every(id => T(S, id).steps.every(s => Object.keys(s).sort().join() === 'a,l,n,o,on,p,s,v' && s.v >= 30 && s.v <= 127 && (s.on === 0 || s.on === 1))));
ok(valid, 'E8 format de pas V2 {on,v,n,o,a,s,l,p} respecté, vélocités 30–127 (600 pistes)');
const reports = V3.map(S => GTS3.analyze(S).relations), worst = Math.max(...reports.map(r => Math.max(...r.map(x => x.remaining))));
console.log('       pire dépassement de tolérance sur 200 projets : ' + worst + ' événement(s)');
ok(worst <= 2, 'E9 relations : au plus 2 événements au-delà de la tolérance (pire cas mesuré ' + worst + ') — le reste est RAPPORTÉ');
const s1 = reports.map(r => r.find(x => x.key === 'kick>clap:follow@backbeat').score); ok(Math.min(...s1) === 1, 'E10 clap présent sur 100 % des contretemps où le kick joue');
fin();
