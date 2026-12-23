#!/usr/bin/env node
'use strict';
/* Tests du moteur (src/engine.js) sans navigateur : `node tests/test-engine.js`
   Aucune dépendance. Code de sortie 1 si un test échoue. */
const E = require('../src/engine.js');
let fail = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('ÉCHEC  ' + m); } else console.log('ok     ' + m); };
const J = o => JSON.stringify(o);

// 1. Déterminisme : même seed + mêmes réglages => mêmes pistes
{
  const a = E.newState(), b = E.newState();
  ok(J(a.tracks.map(t => t.steps)) === J(b.tracks.map(t => t.steps)), 'newState() est déterministe (seed 303)');
  b.seed = 777; E.applyStyle(b, 'hardtek'); E.generateAll(b, E.rng(b.seed));
  const c = E.newState(); c.seed = 777; E.applyStyle(c, 'hardtek'); E.generateAll(c, E.rng(c.seed));
  ok(J(b.tracks.map(t => t.steps)) === J(c.tracks.map(t => t.steps)), 'même seed + même style => mêmes pistes');
}
// 2. Structure par style : longueurs, tempo, gamme, squelette de kick / clap
for (const k of Object.keys(E.STYLES)) {
  const S = E.newState(); S.seed = 4242; E.applyStyle(S, k); E.generateAll(S, E.rng(S.seed));
  const st = E.STYLES[k], kick = E.tr(S, 'kick'), clap = E.tr(S, 'clap'), perc = E.tr(S, 'perc');
  ok(S.bpm === st.bpm && S.scale === st.scale, k + ' : tempo et gamme appliqués');
  const pl = (E.ENGINES[k] && E.ENGINES[k].layout && E.ENGINES[k].layout.perc) || st.percLen;   // v2 : un moteur peut imposer sa longueur
  ok(perc.len === pl && perc.steps.length === pl, k + ' : longueur PERC = ' + pl);
  const kd = kick.steps.filter((s, i) => (k === 'tribe' ? (i === 0 || i === 8) : i % 4 === 0));
  ok(kd.every(s => s.on && s.v === 118), k + ' : squelette de kick toujours présent, vélocité 118');
  ok(clap.steps[12].on && (k === 'tribe' || clap.steps[4].on), k + ' : clap sur le pas 13 (indice 12)' + (k === 'tribe' ? ' (le pas 5 est probabiliste en Tribe)' : ' et le pas 5'));
  const acid = E.tr(S, 'acid');
  ok(acid.steps[0].on && acid.steps[0].a === 1 && acid.steps[0].n === 0, k + ' : 1er pas acid = tonique accentuée');
}
// 3. Perc euclidien : nombre de frappes = k
{
  const S = E.newState(); S.seed = 9; E.generateAll(S);
  const p = E.tr(S, 'perc'), k = Math.max(1, Math.min(p.len, Math.round(2 + p.dens / 100 * p.len * .5)));
  ok(p.steps.filter(s => s.on).length === k, 'PERC : ' + k + ' frappes sur ' + p.len + ' pas');
}
// 4. Mutation : respect du LOCK côté UI n'est pas dans le moteur ; ici on teste la protection rythmique
{
  const S = E.newState(), kick = E.tr(S, 'kick'), clap = E.tr(S, 'clap');
  for (let i = 0; i < 200; i++) { E.mutateTrack(S, kick, .6, E.rng(i)); E.mutateTrack(S, clap, .6, E.rng(i + 999)); }
  ok(kick.steps.filter((s, i) => i % 4 === 0).every(s => s.on), 'mutation <65 % : les temps forts du kick ne disparaissent jamais');
  ok(clap.steps[4].on && clap.steps[12].on, 'mutation <65 % : le backbeat du clap ne disparaît jamais');
  // Le « turnaround » du dernier pas acid n'a lieu qu'une fois sur deux (r() < .5) : on le mesure.
  let hit = 0; const N = 400;
  for (let sd = 1; sd <= N; sd++) { const T = E.newState(); T.seed = sd; E.generateAll(T, E.rng(sd)); const a = E.tr(T, 'acid'); if (a.steps[15].on) hit++; }
  ok(hit / N > .5 && hit / N < .98, 'dernier pas acid joué dans ' + Math.round(100 * hit / N) + ' % des seeds (50 % forcés + jeu normal)');
}
// 5. Morph : 0 % = A, 100 % = B, monotone, indépendant de l'ordre des appels
{
  const S = E.newState(), A = E.snap(S);
  E.tr(S, 'acid').steps.forEach((s, i) => { s.on = i % 2; s.n = i % 5; });
  E.tr(S, 'perc').len = 20; E.tr(S, 'perc').steps = Array.from({ length: 20 }, (_, i) => ({ on: i % 3 === 0 ? 1 : 0, v: 90, n: 1, o: 0, a: 0, s: 0, l: 1, p: 100 }));
  const B = E.snap(S);
  E.morphTo(S, A, B, 0);   ok(J(E.snap(S)) === J(A), 'morph 0 % == A (longueurs comprises)');
  E.morphTo(S, A, B, 1);   ok(J(E.snap(S)) === J(B), 'morph 100 % == B (longueurs comprises)');
  let prev = null, mono = true;
  const acidA = A.tracks.find(t => t.id === 'acid').steps, acidB = B.tracks.find(t => t.id === 'acid').steps;
  const takenFromB = amt => { E.morphTo(S, A, B, amt); return E.tr(S, 'acid').steps.map((s, i) => J(s) === J(acidB[i]) && J(s) !== J(acidA[i])); };
  for (let a = 0; a <= 100; a += 5) {
    const cur = takenFromB(a / 100);
    if (prev) cur.forEach((v, i) => { if (prev[i] && !v) mono = false; });
    prev = cur;
  }
  ok(mono, 'morph : un pas passé de A à B ne revient jamais à A quand le curseur monte');
  E.morphTo(S, A, B, .3); const x = J(E.snap(S)); E.morphTo(S, A, B, .7); E.morphTo(S, A, B, .3);
  ok(x === J(E.snap(S)), 'morph : même position => même résultat (sans mémoire)');
}
// 6. Export : durée exacte, notes appariées, zip valide
{
  const S = E.newState(); S.evo.on = 1;
  for (const bars of [4, 8, 16]) {
    const files = E.exportFiles(S, bars, true), total = bars * 16 * E.ST, mids = files.filter(f => f.name.endsWith('.mid'));
    ok(mids.length >= 2, bars + ' mesures : ' + mids.length + ' fichiers .mid');
    ok(mids.every(f => trackLen(f.data) === total), bars + ' mesures : chaque piste dure exactement ' + total + ' ticks');
    ok(mids.every(f => balanced(f.data)), bars + ' mesures : note-on / note-off appariés');
  }
  const a = E.exportFiles(S, 8, true), b = E.exportFiles(S, 8, true);
  ok(J(a.map(f => Array.from(f.data))) === J(b.map(f => Array.from(f.data))), 'export déterministe (évolution et probabilités seedées)');
  ok(E.crc32(new TextEncoder().encode('123456789')) === 0xCBF43926, 'CRC32 conforme (valeur de référence 0xCBF43926)');
}
console.log('\n' + (n - fail) + '/' + n + ' tests réussis'); process.exit(fail ? 1 : 0);

/* --- mini-lecteur SMF pour les tests --- */
function vl(d, i) { let v = 0; for (;;) { const b = d[i++]; v = (v << 7) | (b & 127); if (!(b & 128)) return [v, i]; } }
function walk(d, cb) {
  let i = 14, tracks = [];
  while (i < d.length) {
    const L = (d[i + 4] << 24 | d[i + 5] << 16 | d[i + 6] << 8 | d[i + 7]) >>> 0; let j = i + 8, t = 0; const end = j + L;
    while (j < end) { let dt; [dt, j] = vl(d, j); t += dt; const s = d[j];
      if (s === 0xFF) { const ty = d[j + 1]; let l; [l, j] = vl(d, j + 2); j += l; if (ty === 0x2F) break; } else { cb(s, d[j + 1], d[j + 2], t); j += 3; } }
    tracks.push(t); i = end;
  }
  return tracks;
}
function trackLen(d) { return Math.max(...walk(d, () => {})); }
function balanced(d) { const c = {}; walk(d, (s, n) => { const k = (s & 15) + ':' + n; c[k] = (c[k] || 0) + ((s & 0xF0) === 0x90 ? 1 : -1); }); return Object.values(c).every(v => v === 0); }
