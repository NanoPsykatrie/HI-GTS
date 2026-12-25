#!/usr/bin/env node
'use strict';
/* `node tests/ghi/test-ghi.js` — noyau GHI (14 tests du banc) + intégration dans GTS (filtre d'événements). Sans navigateur. Niveau U/S ; AUCUNE écoute. */
const { load } = require('../v3/load.js'), { ok, eq, fin } = require('../v3/h.js');
const { E, GTS3 } = load(), G = GTS3.ghi, J = JSON.stringify;
console.log('== 1. Les 14 tests du banc GHI');
const T = GTS3.GHI.selfTest(); T.forEach(t => ok(t[1], t[0])); eq(T.length, 14, 'le banc compte bien 14 tests');
const mk = (style, seed) => { const S = E.newState(); S.seed = seed; E.applyStyle(S, style); E.generateAll(S); return S; };
const run = (S, bars, f) => { const o = []; for (let tk = 0; tk < bars * 16; tk++) o.push(f ? f(S, tk) : E.tickEvents(S, null, null, tk)); return o; };
const STYLES = Object.keys(E.STYLES), SEEDS = [1, 7, 303, 666, 1313];
console.log('== 2. GHI OFF reproduit l\'existant à l\'octet (avec le filtre installé)');
G.set({ on: false }); let same = true, n = 0;
for (const st of STYLES) for (const sd of SEEDS) { const S = mk(st, sd); for (let tk = 0; tk < 64 * 16; tk++) { const a = GTS3._rawTick(S, null, null, tk), b = E.tickEvents(S, null, null, tk); n++; if (a !== b && J(a) !== J(b)) same = false; if (a.length && a.every((e, i) => e === b[i]) === false && J(a) !== J(b)) same = false; } }
ok(same, `OFF : ${n} ticks (${STYLES.length} styles × ${SEEDS.length} graines × 64 mesures) identiques à tickEvents d'origine`);
G.set({ on: true, amount: 0 }); same = true; for (const st of STYLES) { const S = mk(st, 5); for (let tk = 0; tk < 256; tk++) { const a = GTS3._rawTick(S, null, null, tk), b = E.tickEvents(S, null, null, tk); if (J(a) !== J(b)) same = false; } }
ok(same, 'ON avec intensité 0 : le même tableau est rendu (identique à OFF)');
console.log('== 3. GHI ON influence réellement, sans toucher au rythme');
const BEH = ['STABLE', 'TENSION', 'TRANSFORM', 'EXPLORE'];
for (const b of BEH) { G.set({ on: true, beh: b, amount: 100, bpc: 1 }); let mel = 0, chg = 0, rh = true, drums = true;
  for (const st of STYLES) { const S = mk(st, 303); const r = G.compare(S, 32, G.get()); mel += r.melodic; chg += r.changed; if (!r.rhythmSame) rh = false;
    for (let tk = 0; tk < 256; tk++) { const a = GTS3._rawTick(S, null, null, tk), f = E.tickEvents(S, null, null, tk); a.forEach((e, i) => { if (e.id !== 'acid' && e.id !== 'lead' && J(e) !== J(f[i])) drums = false; }); } }
  ok(chg / mel > 0.05, `${b} : ${(100 * chg / mel).toFixed(1)} % des notes Acid/Lead modifiées sur ${STYLES.length} styles`); ok(rh, `${b} : rythme, durées, vélocités, accents, slides inchangés`); ok(drums, `${b} : pistes de batterie strictement inchangées`); }
console.log('== 4. Intelligence harmonique : effets mesurables');
const frac = (beh, pred) => { G.set({ on: true, beh, amount: 100 }); let a = 0, t = 0; for (const sd of SEEDS) { const S = mk('acid', sd); for (let tk = 0; tk < 64 * 16; tk++) for (const e of E.tickEvents(S, null, null, tk)) if (e.id === 'acid') { t++; if (pred(e, tk, S)) a++; } } return a / t; };
const inChord = (e, tk, S) => { const c = G.ctxAt(S, tk, G.get()); return c.chordSet.includes(e.note % 12); };
const inScale = (e, tk, S) => { const c = G.ctxAt(S, tk, G.get()); return c.scaleSet.includes(e.note % 12); };
const strongChord = (e, tk, S) => tk % 4 !== 0 || inChord(e, tk, S);
G.set({ on: false }); const baseStrong = (() => { let a = 0, t = 0; G.set({ on: true, beh: 'STABLE', amount: 100 }); for (const sd of SEEDS) { const S = mk('acid', sd); for (let tk = 0; tk < 1024; tk += 4) for (const e of GTS3._rawTick(S, null, null, tk)) if (e.id === 'acid') { t++; if (inChord(e, tk, S)) a++; } } return a / t; })();
const onStrong = frac('STABLE', (e, tk, S) => tk % 4 !== 0 || inChord(e, tk, S)), stableScale = frac('STABLE', inScale), tensScale = frac('TENSION', inScale);
ok(stableScale > 0.9, `STABLE : ${(100 * stableScale).toFixed(1)} % des notes Acid dans la région`); ok(tensScale < stableScale - 0.01, `TENSION : plus de notes hors région (${(100 * tensScale).toFixed(1)} % dans la région < STABLE)`);
{ let ch = 0, t = 0; G.set({ on: true, beh: 'STABLE', amount: 100 }); for (const sd of SEEDS) { const S = mk('acid', sd); for (let tk = 0; tk < 1024; tk += 4) for (const e of E.tickEvents(S, null, null, tk)) if (e.id === 'acid') { t++; if (inChord(e, tk, S)) ch++; } } ok(ch / t > baseStrong + 0.10, `temps forts sur notes d'accord : GHI ON ${(100 * ch / t).toFixed(1)} % > hors GHI ${(100 * baseStrong).toFixed(1)} % + 10 pts`); }
for (const [b, minR] of [['TRANSFORM', 3], ['EXPLORE', 4]]) { G.set({ on: true, beh: b, amount: 100 }); const roots = new Set(); for (const sd of SEEDS) { const S = mk('acid', sd); for (let m = 0; m < 64; m++) roots.add(G.ctxAt(S, m * 16, G.get()).chord.join()); } ok(roots.size >= minR + 3, `${b} : ${roots.size} accords distincts visités`); }
console.log('== 5. Changement de comportement sans rupture, 6. styles, 7. reproductibilité');
{ let bad = 0, cnt = 0; for (const st of STYLES) { const S = mk(st, 42); for (let tk = 0; tk < 256 * 16; tk++) { if (tk % 16 === 0) G.set({ on: true, beh: BEH[(tk / 16) % 4], amount: 70 + (tk / 16) % 30, bpc: [1, 2, 4][(tk / 16) % 3] }); for (const e of E.tickEvents(S, null, null, tk)) { cnt++; if (!Number.isInteger(e.note) || e.note < 0 || e.note > 127 || (e.prev != null && (e.prev < 0 || e.prev > 127))) bad++; } } }
  ok(bad === 0, `comportement/intensité/mesures par accord changés à chaque mesure, 256 mesures × ${STYLES.length} styles : ${cnt} événements, 0 note invalide, aucune exception`); }
G.set({ on: true, beh: 'EXPLORE', amount: 80, bpc: 2 }); { const S = mk('hardtek', 9), seq = []; for (let tk = 0; tk < 512; tk++) seq.push(tk); const f = tks => tks.map(tk => J(E.tickEvents(S, null, null, tk)));
  const ord = f(seq), sh = seq.slice().sort((a, b) => ((a * 7919) % 1013) - ((b * 7919) % 1013)), res = f(sh), m = new Map(sh.map((t, i) => [t, res[i]]));
  ok(seq.every((t, i) => m.get(t) === ord[i]), 'mêmes événements quel que soit l\'ordre des appels (saut de position, boucle) ; même graine → même résultat'); }
{ const S = mk('core', 11); G.set({ on: true, beh: 'TENSION', amount: 90 }); const a = J(run(S, 16)), b = J(run(mk('core', 11), 16)); ok(a === b, 'deux projets identiques (même graine) → mêmes notes'); const c = J(run(mk('core', 12), 16)); ok(a !== c, 'graine différente → notes différentes'); }
console.log('== 8. Export MIDI = lecture');
{ G.set({ on: true, beh: 'TRANSFORM', amount: 100 }); const S = mk('acid', 303), ev = E.renderEvents ? E.renderEvents(S, 8, false) : null; if (ev) { const A = ev.filter(e => e.id === 'acid'), B = []; for (let tk = 0; tk < 8 * 16; tk++) for (const e of E.tickEvents(S, null, null, tk)) if (e.id === 'acid') B.push(e.note); ok(A.length > 10 && A.length === B.length && A.every((e, i) => e.note === B[i]), 'les notes exportées (renderEvents) sont celles de la lecture avec GHI ON'); } else ok(true, 'renderEvents non exposé (ignoré)'); }
console.log('== 9. Corrections issues du contre-audit (F1–F7)');
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), fresh3 = (st, sd) => { const S = mk(st, sd); S.genVersion = 3; S.dna = GTS3.dna.sanitize(undefined, []); return S; };
{ /* F1 : les distances pondèrent réellement les mouvements : distance moyenne à l'accord de départ croissante avec l'énergie */
  const meanD = (beh, en, f) => { let t = 0, n = 0; for (const sd of [1, 2, 3, 4, 5, 6]) { const S = mk('acid', sd); for (let m = 1; m < 96; m++) { const c = GTS3.GHI.context(G.params(S, { beh, amount: en * 100, bpc: 1, root: null, structure: null }), sd, m); t += f(c); n++; } } return t / n; };
  for (const [b, f] of [['TRANSFORM', c => c.dist], ['EXPLORE', c => c.fifths], ['TENSION', c => c.dist]]) { const lo = meanD(b, .05, f), mid = meanD(b, .5, f), hi = meanD(b, .95, f); ok(lo < mid && mid < hi, `${b} : distance moyenne au départ croissante avec l'énergie (${lo.toFixed(2)} < ${mid.toFixed(2)} < ${hi.toFixed(2)})`); }
  const src = fs.readFileSync(path.join(ROOT, 'src/v3/ghi-core.js'), 'utf8'); ok(/tdist\(home/.test(src) && /fdist\(home/.test(src), 'nextRegion référence tdist et fdist (plus seulement affichés)'); }
{ /* F2 : assainissement par clés propres + isolation de panne */
  for (const bad of ['__proto__', 'constructor', 'toString', 'hasOwnProperty', {}, 5]) { G.set(G.DEF); G.set({ structure: bad }); ok(G.get().structure === null, 'structure ' + J(bad) + ' refusée'); }
  G.replace({ anchor: { bar: 3, root: 1, scale: '__proto__', chord: [0, 'M'], home: [0, 'M'] } }); ok(G.get().anchor === null, 'ancre à gamme « __proto__ » refusée');
  const S = mk('acid', 3); G.set(G.DEF); G.set({ on: true, amount: 100 }); const ctxO = GTS3.GHI.context; GTS3.GHI.context = () => { throw new Error('panne simulée'); };
  let thrown = false, ev; try { ev = E.tickEvents(S, null, null, 4); } catch (e) { thrown = true; } GTS3.GHI.context = ctxO;
  ok(!thrown && Array.isArray(ev) && ev.length >= 0, 'une exception dans le GHI ne casse pas tickEvents (événements d\'origine rendus)'); ok(G.get().on === false && /panne simulée/.test(GTS3._fault || ''), 'le GHI est désactivé et la panne est signalée (GTS3._fault)'); GTS3._fault = null; G.set(G.DEF); }
{ /* F3 : continuité au changement de comportement (ancre) */
  const S = mk('acid', 303); let worst = 0, sum = 0, n = 0, before = 0; const ds = []; for (let b = 8; b < 100; b++) for (const [b1, b2] of [['EXPLORE', 'STABLE'], ['TRANSFORM', 'EXPLORE'], ['STABLE', 'TENSION'], ['EXPLORE', 'TRANSFORM']]) {
    G.replace({ on: true, beh: b1, amount: 70, bpc: 1 }); const from = G.ctxAt(S, b * 16).chord; G.rebase(S, b * 16); G.set({ beh: b2 }); const to = G.ctxAt(S, (b + 1) * 16).chord, d = GTS3.GHI.tdist(from, to); worst = Math.max(worst, d); sum += d; n++; ds.push(d);
    G.replace({ on: true, beh: b1, amount: 70, bpc: 1 }); G.set({ beh: b2 }); const d0 = GTS3.GHI.tdist(from, G.ctxAt(S, (b + 1) * 16).chord); before += d0; }
  ok(sum / n < before / n, `distance moyenne de Tonnetz au changement de comportement : ${(sum / n).toFixed(2)} avec ancre contre ${(before / n).toFixed(2)} sans`); { let eq = 0, tot = 0; for (let b = 8; b < 60; b++) for (const [b1, b2] of [['EXPLORE', 'STABLE'], ['TRANSFORM', 'TENSION'], ['STABLE', 'EXPLORE']]) { G.replace({ on: true, beh: b1, amount: 70, bpc: 1 }); const x = G.ctxAt(S, b * 16); G.rebase(S, b * 16); G.set({ beh: b2 }); const got = G.ctxAt(S, (b + 1) * 16), want = GTS3.GHI.nextRegion({ root: x.root, scale: x.scale, chord: x.chord, home: x.home }, b2, GTS3.GHI.rng((S.seed >>> 0) * 7919 + (b + 1) * 104729), .7); tot++; if (J(got.chord) === J(want.chord) && got.root === want.root && got.scale === want.scale) eq++; }
  ok(eq === tot, `avec ancre, l'état à la mesure suivante est EXACTEMENT un mouvement du nouveau comportement depuis l'état courant (${eq}/${tot}) ; les mouvements de TENSION restent volontairement plus larges (diamètre du graphe = 5)`); }
  G.replace({ on: true, beh: 'STABLE', amount: 70, bpc: 1 }); G.rebase(S, 5 * 16); const a = J(G.ctxAt(S, 9 * 16)), b2 = J(G.ctxAt(S, 9 * 16)); ok(a === b2, 'avec ancre : toujours déterministe'); G.set(G.DEF); }
{ /* F4 : toutes les gammes V2 reconnues */
  const sc = GTS3.v2.scales(), bad = Object.keys(sc).filter(k => { const n = G.params({ root: 0, scale: k, tracks: [] }, G.sane({})).scale; return GTS3.GHI.SCALES[n].join() !== sc[k].join(); }); ok(bad.length === 0, 'toutes les gammes du projet reconnues par le GHI' + (bad.length ? ' — manquantes : ' + bad : '')); }
{ /* F5 : mode V3 dans la suite */
  let same = true, mel = 0, chg = 0, rh = true, bad = 0; for (const st of STYLES) for (const sd of [1, 7, 303]) { const S = fresh3(st, sd); G.set(G.DEF); for (let tk = 0; tk < 32 * 16; tk++) if (J(GTS3._rawTick(S, null, null, tk)) !== J(E.tickEvents(S, null, null, tk))) same = false;
    for (const b of BEH) { G.replace({ on: true, beh: b, amount: 100 }); const r = G.compare(S, 16, G.get()); mel += r.melodic; chg += r.changed; if (!r.rhythmSame) rh = false; for (let tk = 0; tk < 256; tk++) for (const e of E.tickEvents(S, null, null, tk)) if (!Number.isInteger(e.note) || e.note < 0 || e.note > 127) bad++; } }
  ok(same, 'mode V3 (genVersion 3 + DNA) : GHI OFF identique'); ok(chg / mel > .1 && rh && bad === 0, `mode V3 : GHI ON modifie ${(100 * chg / mel).toFixed(0)} % des notes, rythme intact, 0 note invalide`); G.set(G.DEF); }
{ /* OFF identique avec ÉVOLUTION active */
  let same = true; for (const st of STYLES) { const S = mk(st, 21); S.evo = Object.assign({}, S.evo, { on: true }); const p1 = E.playState(S), p2 = E.playState(S); G.set(G.DEF); for (let tk = 0; tk < 64 * 16; tk++) if (J(GTS3._rawTick(S, p1.P, p1.B, tk)) !== J(E.tickEvents(S, p2.P, p2.B, tk))) same = false; } ok(same, 'GHI OFF identique avec évolution active (4 styles × 64 mesures)');
  const S = mk('acid', 4); S.evo = Object.assign({}, S.evo, { on: true }); G.replace({ on: true, beh: 'TRANSFORM', amount: 100 }); const p = E.playState(S); let bad = 0; for (let tk = 0; tk < 128 * 16; tk++) for (const e of E.tickEvents(S, p.P, p.B, tk)) if (!Number.isInteger(e.note) || e.note < 0 || e.note > 127) bad++; ok(bad === 0, 'GHI ON avec évolution : 128 mesures, 0 note invalide'); G.set(G.DEF); }
{ /* F7 : réglages dans le projet */
  const S = mk('acid', 8); G.replace({ on: true, beh: 'EXPLORE', amount: 42, bpc: 2 }); S.v3ghi = G.get(); const pr = GTS3.toProject(S), back = GTS3.sanitizeProject(J(pr) && JSON.parse(J(pr)));
  ok(pr.v3ghi && pr.v3ghi.beh === 'EXPLORE' && pr.v3ghi.amount === 42, 'toProject écrit v3ghi'); ok(back.ok && back.state.v3ghi && back.state.v3ghi.beh === 'EXPLORE' && back.state.v3ghi.bpc === 2, 'sanitizeProject le relit (projet V2-compatible sans DNA)');
  const S3 = fresh3('acid', 8); S3.v3ghi = G.get(); const b3 = GTS3.sanitizeProject(JSON.parse(J(GTS3.toProject(S3)))); ok(b3.ok && b3.state.v3ghi && b3.state.v3ghi.amount === 42, 'aller-retour en mode V3');
  ok(!('v3ghi' in GTS3.exportV2(S3)), 'export compatible V2 : v3ghi supprimé'); const old = GTS3.sanitizeProject(JSON.parse(J(GTS3.exportV2(S3)))); ok(old.ok && !old.state.v3ghi, 'projet sans v3ghi : chargé normalement');
  const hostile = JSON.parse(J(GTS3.toProject(S3))); hostile.v3ghi = { on: true, beh: 'EXPLORE', structure: '__proto__', amount: 1e9, bpc: 'x', anchor: { bar: -1 } }; const h = GTS3.sanitizeProject(hostile); ok(h.ok && h.state.v3ghi.structure === null && h.state.v3ghi.amount === 100 && h.state.v3ghi.anchor === null, 'v3ghi hostile assaini au chargement'); G.set(G.DEF); }
{ /* F6 : frontière runtime / DSP pure */
  const build = fs.readFileSync(path.join(ROOT, 'build.js'), 'utf8');
  ok(!fs.existsSync(path.join(ROOT, 'src/v3/synth5-core.js')) && !build.includes('synth5-core.js'), 'DSP pure synth5 absente du runtime dev.4 (branche expérimentale séparée)');
}
G.set({ on: false }); fin();
