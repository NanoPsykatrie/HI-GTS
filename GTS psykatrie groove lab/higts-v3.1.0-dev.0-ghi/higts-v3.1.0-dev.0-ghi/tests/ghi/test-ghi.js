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
G.set({ on: false }); fin();
