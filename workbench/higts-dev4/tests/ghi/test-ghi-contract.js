#!/usr/bin/env node
'use strict';
/* `node tests/ghi/test-ghi-contract.js` — contrat CORE / GHI, sans navigateur, niveau U/S, AUCUNE écoute.
   1. GHI OFF = comportement historique : égalité PROFONDE (structure, clés, valeurs) entre le V2 d'origine chargé SEUL (contexte vm distinct, aucun module V3/GHI)
      et le bundle complet avec le filtre installé. Comparaison indépendante du royaume d'exécution (pas de JSON.stringify, pas d'identité de référence).
   2. GHI ON : liste blanche stricte — seuls `note` et `prev` des événements acid/lead peuvent changer ; tout le reste (clés, valeurs, ordre, longueur, autres pistes) est identique.
   3. Champs inconnus (foo, vel, dur…) conservés ; événements reçus jamais modifiés ; instances de GTS3.createGhiFilter indépendantes et sans effet de bord à l'import.
   4. tickEvents : évolution, appels répétés, saut de position (seek) et rendu hors-ligne. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const { load, FILES, ROOT } = require('../v3/load.js'), { ok, fin } = require('../v3/h.js');

const deepEq = (a, b) => {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b); if (ka.length !== kb.length) return false;
  for (const k of ka) { if (!Object.prototype.hasOwnProperty.call(b, k) || !deepEq(a[k], b[k])) return false; }
  return true;
};
const clone = x => structuredClone(x);
const deepFreeze = x => { if (x && typeof x === 'object' && !Object.isFrozen(x)) { Object.freeze(x); Object.values(x).forEach(deepFreeze); } return x; };
/* V2 d'origine, SEUL : engine.js + styles.js, aucun module V3, aucun GHI, aucun filtre */
function loadV2Only() {
  const src = ['src/engine.js', 'src/styles.js'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('') + '\n;({E:{newState,applyStyle,generateAll,tickEvents,playState,renderEvents,evoBar,STYLES}});';
  return vm.runInContext(src, vm.createContext({ TextEncoder })).E;
}
const mk = (E, style, seed, evo) => { const S = E.newState(); S.seed = seed; E.applyStyle(S, style); E.generateAll(S); if (evo) S.evo = Object.assign({}, S.evo, { on: true, amt: 70, bars: 1 }); return S; };

const H = loadV2Only(), { E, GTS3 } = load(), G = GTS3.ghi;
const STYLES = Object.keys(E.STYLES), SEEDS = [1, 7, 303, 666], BEH = ['STABLE', 'TENSION', 'TRANSFORM', 'EXPLORE'];
ok(deepEq(Object.keys(H.STYLES), STYLES), 'oracle valide : mêmes styles dans le V2 seul et dans le bundle complet');

console.log('== 1. GHI OFF : égalité profonde avec le V2 historique (V2 chargé seul)');
G.set({ on: false }); let n = 0, bad = 0, badState = 0;
for (const evo of [false, true]) for (const st of STYLES) for (const sd of SEEDS) {
  const Sh = mk(H, st, sd, evo), Sf = mk(E, st, sd, evo); if (!deepEq(Sh, Sf)) badState++;
  const ph = H.playState(Sh), pf = E.playState(Sf);
  for (let tk = 0; tk < 64 * 16; tk++) { const a = H.tickEvents(Sh, ph.P, ph.B, tk), b = E.tickEvents(Sf, pf.P, pf.B, tk); n++; if (!deepEq(a, b)) bad++; }
}
ok(badState === 0, 'états générés identiques entre le V2 seul et le bundle complet (même graine, même style)');
ok(bad === 0, `GHI OFF : ${n} ticks (${STYLES.length} styles × ${SEEDS.length} graines × 64 mesures × évolution off/on) strictement égaux au V2 historique (${bad} écarts)`);
G.set({ on: true, amount: 0 }); bad = 0; for (const st of STYLES) { const S = mk(E, st, 5), Sh = mk(H, st, 5); for (let tk = 0; tk < 256; tk++) if (!deepEq(H.tickEvents(Sh, null, null, tk), E.tickEvents(S, null, null, tk))) bad++; }
ok(bad === 0, 'GHI ON avec intensité 0 : strictement égal au V2 historique'); G.set(G.DEF);

console.log('== 2. GHI ON : liste blanche stricte (note, prev sur acid/lead)');
let evs = 0, chg = 0, viol = 0, shape = 0; const why = {};
for (const beh of BEH) for (const evo of [false, true]) for (const st of STYLES) for (const sd of [1, 303]) {
  G.set({ on: true, beh, amount: 100, bpc: 1 }); const S = mk(E, st, sd, evo), p1 = E.playState(S), p2 = E.playState(S);
  for (let tk = 0; tk < 32 * 16; tk++) {
    const a = GTS3._rawTick(S, p1.P, p1.B, tk), b = E.tickEvents(S, p2.P, p2.B, tk);
    if (a.length !== b.length) { shape++; continue; }
    a.forEach((e, i) => { const f = b[i]; evs++; const mel = e.id === 'acid' || e.id === 'lead';
      if (!mel) { if (!deepEq(e, f)) { viol++; why.autrePiste = (why.autrePiste || 0) + 1; } return; }
      if (!deepEq(Object.keys(e).sort(), Object.keys(f).sort())) { viol++; why.cles = (why.cles || 0) + 1; return; }
      for (const k of Object.keys(e)) { if (k === 'note' || k === 'prev') continue; if (!deepEq(e[k], f[k])) { viol++; why[k] = (why[k] || 0) + 1; } }
      if (f.note !== e.note) { chg++; if (!(Number.isInteger(f.note) && f.note >= 0 && f.note <= 127)) { viol++; why.noteInvalide = 1; } } });
  }
}
G.set(G.DEF);
ok(shape === 0, 'GHI ON : nombre et ordre des événements inchangés');
ok(viol === 0 && chg > 0, `GHI ON : ${evs} événements, ${chg} notes modifiées, ${viol} violations de la liste blanche ${JSON.stringify(why)}`);

console.log('== 3. Champs inconnus, non-mutation, fabrique sans effet de bord');
{ const f = GTS3.createGhiFilter({ on: true, beh: 'TRANSFORM', amount: 100 }), S = mk(E, 'acid', 303);
  let n3 = 0, badU = 0, badIn = 0, chg3 = 0;
  for (let tk = 0; tk < 128; tk++) {
    const base = GTS3._rawTick(S, null, null, tk);
    const input = base.map((e, i) => Object.assign({}, e, { foo: { deep: [i, tk], s: 'x' }, vel: 90 + (i % 7), dur: 1 + (i % 3), bar: 'baz', undef: undefined, nul: null, zero: 0 }));
    input.push({ id: 'inconnu', note: 61, foo: 1, vel: 70 }); input.push({ id: 'lead', note: 64, prev: 62, foo: [1, { z: 2 }], vel: 66, dur: 4, acc: true, slideIn: false, ch: 3, custom: 'ok', t: tk });
    const snap = clone(input); deepFreeze(input);
    let out; try { out = f.filter(S, input, tk); } catch (e) { out = null; }
    if (!out || !Array.isArray(out)) { badU++; continue; }
    if (!deepEq(input, snap)) badIn++;
    if (out.length !== snap.length) { badU++; continue; }
    snap.forEach((e, i) => { n3++; const g = out[i]; const mel = e.id === 'acid' || e.id === 'lead';
      if (!mel) { if (!deepEq(e, g)) badU++; return; }
      if (!deepEq(Object.keys(e).sort(), Object.keys(g).sort())) { badU++; return; }
      for (const k of Object.keys(e)) if (k !== 'note' && k !== 'prev' && !deepEq(e[k], g[k])) badU++;
      if (g.note !== e.note) chg3++; });
  }
  ok(badU === 0 && n3 > 0, `champs inconnus (foo, bar, undef, null, objets imbriqués, vel, dur, ch, custom…) conservés sur ${n3} événements, ${badU} écarts`);
  ok(chg3 > 0, `le filtre agit bien sur ces événements enrichis (${chg3} notes modifiées) : le test n'est pas vide`);
  ok(badIn === 0, 'les événements reçus (gelés en profondeur) ne sont jamais modifiés');
}
{ const lite = load({ files: FILES.filter(f => !f.endsWith('ghi-adapter.js')) }), L = lite.GTS3;
  ok(typeof L.createGhiFilter === 'function' && L.ghi === undefined && L._rawTick === undefined && L.onFault === undefined, 'sans ghi-adapter.js : la fabrique existe, mais aucun GTS3.ghi, aucun filtre global installé, aucun GTS3.onFault (aucun effet de bord à l\'import)');
  ok(!!L.GHIConfig && Object.isFrozen(L.GHIConfig.DEF), 'le schéma GHI pur est disponible sans adaptateur ni singleton');
  const projectNoAdapter = mk(lite.E, 'acid', 303);
  projectNoAdapter.v3ghi = { on: true, beh: 'INVALID', amount: 72, anchor: { bar: 0, root: 0, scale: 'mineure', chord: [0, 'm'], home: [0, 'm'] } };
  const savedNoAdapter = L.toProject(projectNoAdapter), loadedNoAdapter = L.sanitizeProject(savedNoAdapter);
  ok(loadedNoAdapter.ok && loadedNoAdapter.state.v3ghi.on && loadedNoAdapter.state.v3ghi.beh === 'STABLE' && loadedNoAdapter.state.v3ghi.amount === 72 && L.ghi === undefined,
    'sérialisation et validation du projet GHI fonctionnent sans GTS3.ghi (schéma pur uniquement)');
  const S = mk(lite.E, 'acid', 303), Sh = mk(H, 'acid', 303), a = L.createGhiFilter({ on: true, beh: 'TRANSFORM', amount: 100 }), b = L.createGhiFilter({ on: true, beh: 'STABLE', amount: 30, root: 5 });
  let same = true, diffAB = 0, ctxIso = true; for (let tk = 0; tk < 256; tk++) { if (!deepEq(lite.E.tickEvents(S, null, null, tk), H.tickEvents(Sh, null, null, tk))) same = false; const ev = lite.E.tickEvents(S, null, null, tk); if (!deepEq(a.filter(S, ev, tk), b.filter(S, ev, tk))) diffAB++; }
  ok(same, 'créer des instances ne modifie pas tickEvents : sortie identique au V2 historique');
  ok(diffAB > 0, `deux instances avec des réglages différents produisent des sorties différentes (${diffAB} ticks)`);
  const before = JSON.stringify(b.get()); a.set({ beh: 'EXPLORE', amount: 77, root: 2 }); a.rebase(S, 5 * 16); a.disable();
  ok(JSON.stringify(b.get()) === before && b.get().on === true && a.get().on === false, 'modifier, rebaser ou désactiver une instance n\'affecte pas l\'autre (pas de singleton partagé)');
  const evs0 = lite.E.tickEvents(S, null, null, 40), bBefore = b.filter(S, evs0, 40); let aThrew = false; a.set({ on: true, beh: 'TRANSFORM', amount: 100 }); try { a.filter(null, evs0, 40); } catch (e) { aThrew = true; }
  ok(deepEq(b.filter(S, evs0, 40), bBefore), 'une erreur dans l\'instance A (état S invalide, ' + (aThrew ? 'exception levée' : 'aucune exception') + ') ne perturbe pas la sortie de l\'instance B');
  a.set({ on: false }); ok(a.filter(S, evs0, 40) === evs0, 'instance OFF : le tableau d\'origine est rendu tel quel (même objet)');
  const leg = GTS3.createGhiFilter({ on: true, beh: 'TENSION', amount: 80 }); G.set({ on: true, beh: 'TENSION', amount: 80 }); let par = true; const S2 = mk(E, 'hardtek', 7);
  for (let tk = 0; tk < 256; tk++) { const raw = GTS3._rawTick(S2, null, null, tk); if (!deepEq(leg.filter(S2, raw, tk), G.filter(S2, raw, tk))) par = false; } G.set(G.DEF);
  ok(par, 'la fabrique et l\'instance historique GTS3.ghi donnent la même sortie pour les mêmes réglages');
}

console.log('== 4. tickEvents : évolution, appels répétés, seek, rendu hors-ligne');
G.set({ on: false });
{ let badOrder = 0, tot = 0; for (const st of STYLES) for (const sd of SEEDS) { const S = mk(E, st, sd, false), seq = []; for (let tk = 0; tk < 96; tk++) seq.push(E.tickEvents(S, null, null, tk));
    const order = [...Array(96).keys()].sort((a, b) => ((a * 37 + sd) % 97) - ((b * 37 + sd) % 97)); for (const tk of order.concat(order)) { tot++; if (!deepEq(E.tickEvents(S, null, null, tk), seq[tk])) badOrder++; } }
  ok(badOrder === 0, `évolution OFF (P nul) : tickEvents ne dépend que de (S, tick) — ordre quelconque, répétitions et sauts donnent le même résultat (${tot} appels, ${badOrder} écarts)`); }
{ let rep = 0, repTot = 0, bnd = 0, bndTot = 0, seekBad = 0, seekTot = 0, stale = 0, staleTot = 0;
  for (const st of STYLES) for (const sd of SEEDS) {
    const S = mk(E, st, sd, true), ps = E.playState(S), seq = [], Ps = [];
    for (let tk = 0; tk < 48 * 16; tk++) { seq.push(E.tickEvents(S, ps.P, ps.B, tk)); }
    const q = E.playState(S); for (let tk = 0; tk < 20 * 16; tk++) { E.tickEvents(S, q.P, q.B, tk);
      if (tk % 16 !== 0) { const P0 = clone(q.P); repTot++; if (!deepEq(E.tickEvents(S, q.P, q.B, tk), seq[tk]) || !deepEq(q.P, P0)) rep++; } }
    const r = E.playState(S); for (let tk = 0; tk < 16; tk++) E.tickEvents(S, r.P, r.B, tk); const r2 = clone(r); E.tickEvents(S, r.P, r.B, 16); const afterOnce = clone(r.P); E.tickEvents(S, r.P, r.B, 16); bndTot++; if (!deepEq(r.P, afterOnce) || !deepEq(r.P, r2.P)) bnd++;
    const seek = pos => { const x = E.playState(S); for (let b = 1; b <= Math.floor((pos - 1) / 16); b++) E.evoBar(S, x.P, x.B, b); return x; };
    for (const pos of [1, 15, 16, 17, 31, 32, 33, 200, 47 * 16, 47 * 16 + 5, 100, 3, 16 * 20]) { const x = seek(pos); seekTot++; if (!deepEq(E.tickEvents(S, x.P, x.B, pos), seq[pos])) seekBad++; }
    const y = E.playState(S); for (let tk = 0; tk < 30 * 16; tk++) E.tickEvents(S, y.P, y.B, tk); staleTot++; if (!deepEq(E.tickEvents(S, y.P, y.B, 3), seq[3])) stale++;
  }
  ok(rep === 0, `évolution ON : un appel répété sur un tick qui n'est pas une frontière de mesure est idempotent (P inchangé, mêmes événements) — ${repTot} appels, ${rep} écarts`);
  ok(bnd === bndTot, `évolution ON : un tick de frontière (pas 16, 32…) AVANCE l'état de lecture P : un second appel au même tick modifie P (${bnd}/${bndTot} scénarios)`);
  ok(seekBad === 0, `seek : rejouer evoBar des mesures 1 à ⌊(pos−1)/16⌋ puis appeler tickEvents(pos) redonne exactement la lecture séquentielle (${seekTot} sauts, ${seekBad} écarts)`);
  ok(stale > 0, `un état P conservé après un retour en arrière n'est PAS équivalent à un P reconstruit (${stale}/${staleTot} scénarios) : un saut doit reconstruire P (ce que fait v4Seek), pas réutiliser l'ancien`);
}
{ let badR = 0, totR = 0; for (const evo of [false, true]) for (const st of STYLES) for (const sd of SEEDS) { const S = mk(E, st, sd, evo), r = E.renderEvents(S, 24, evo), ps = evo ? E.playState(S) : { P: null, B: null }, seq = []; for (let tk = 0; tk < 24 * 16; tk++) seq.push(...E.tickEvents(S, ps.P, ps.B, tk)); totR++; if (!deepEq(r, seq)) badR++; }
  ok(badR === 0, `rendu hors-ligne : renderEvents = concaténation séquentielle de tickEvents depuis un playState neuf (${totR} scénarios, ${badR} écarts)`); }
{ let badG = 0, totG = 0; for (const beh of BEH) for (const st of STYLES) { G.set({ on: true, beh, amount: 100 }); const S = mk(E, st, 303, true), ps = E.playState(S), seq = []; for (let tk = 0; tk < 40 * 16; tk++) seq.push(E.tickEvents(S, ps.P, ps.B, tk));
    for (const pos of [5, 16, 33, 160, 303, 500, 639]) { const x = E.playState(S); for (let b = 1; b <= Math.floor((pos - 1) / 16); b++) E.evoBar(S, x.P, x.B, b); totG++; if (!deepEq(E.tickEvents(S, x.P, x.B, pos), seq[pos])) badG++; } }
  G.set(G.DEF); ok(badG === 0, `GHI ON + évolution : seek identique à la lecture séquentielle (${totG} sauts, ${badG} écarts) — le filtre est une fonction pure de (S, tick, événements)`); }

console.log('== 5. Isolation adversarial : aucune référence mutable ne sort du filtre ou du cache');
{
  const S = mk(E, 'acid', 303);
  const anchor = { bar: 0, root: 0, scale: 'mineure', chord: [0, 'm'], home: [0, 'm'] };
  const config = { on: true, beh: 'STABLE', amount: 85, root: 0, structure: 'mineure', bpc: 1, anchor };
  const a = GTS3.createGhiFilter(config), b = GTS3.createGhiFilter(config);
  const beforeCtx = clone(b.ctxAt(S, 16));
  const raw = GTS3._rawTick(S, null, null, 16);
  const beforeB = b.filter(S, raw, 16);
  const exposed = a.ctxAt(S, 16);
  ['chord', 'home', 'nextChord', 'scaleSet', 'chordSet', 'next'].forEach(k => { if (Array.isArray(exposed[k]) && exposed[k].length) exposed[k][0] = 11; });
  ok(deepEq(b.ctxAt(S, 16), beforeCtx) && deepEq(b.filter(S, raw, 16), beforeB),
    'ctxAt : muter chord/home/nextChord/scaleSet/chordSet/next dans A ne contamine ni le contexte ni le filtre B (même clé de cache)');

  const cfg0 = a.get();
  cfg0.anchor.chord[0] = 8; cfg0.anchor.home[0] = 9;
  ok(a.get().anchor.chord[0] === 0 && a.get().anchor.home[0] === 0,
    'get() : les tableaux imbriqués de l’ancre sont des copies');

  const setResult = a.set({ on: true, amount: 55, anchor });
  setResult.amount = 1; setResult.anchor.chord[0] = 7; setResult.anchor.home[0] = 6;
  ok(a.get().amount === 55 && a.get().anchor.chord[0] === 0 && a.get().anchor.home[0] === 0,
    'set() : muter l’objet retourné ne modifie pas la configuration interne');

  const replaceResult = a.replace({ on: true, amount: 44, anchor });
  replaceResult.amount = 2; replaceResult.anchor.chord[0] = 5; replaceResult.anchor.home[0] = 4;
  ok(a.get().amount === 44 && a.get().anchor.chord[0] === 0 && a.get().anchor.home[0] === 0,
    'replace() : muter l’objet retourné ne modifie pas la configuration interne');

  const p = a.params(S, a.get());
  p.anchor.chord[0] = 10; p.anchor.home[0] = 11;
  ok(a.get().anchor.chord[0] === 0 && a.get().anchor.home[0] === 0,
    'params() : anchor est une copie et ne permet pas de modifier la configuration');

  const coreCtx = GTS3.GHI.context(a.params(S, a.get()), S.seed >>> 0, 1);
  coreCtx.chord[0] = 10; coreCtx.home[0] = 9; coreCtx.nextChord[0] = 8;
  const coreCtxAgain = GTS3.GHI.context(a.params(S, a.get()), S.seed >>> 0, 1);
  ok(coreCtxAgain.chord[0] !== 10 && coreCtxAgain.home[0] !== 9 && coreCtxAgain.nextChord[0] !== 8,
    'GHI.context() : les tableaux retournés ne sont plus des références vers MEMO');

  let defFrozen = Object.isFrozen(a.DEF), defMutationBlocked = false;
  try { a.DEF.amount = 99; } catch (e) { defMutationBlocked = true; }
  a.replace({});
  ok(defFrozen && (defMutationBlocked || a.get().amount === 60),
    'DEF : les valeurs par défaut exposées sont gelées et ne peuvent pas contaminer replace({})');

  const aCacheBeforeDispose = a.cacheSize, bCacheBeforeDispose = b.cacheSize;
  const bContextBeforeDispose = clone(b.ctxAt(S, 16));
  a.dispose(); a.dispose();
  let disposedAccessBlocked = false;
  try { a.ctxAt(S, 16); } catch (e) { disposedAccessBlocked = /disposed/i.test(String(e && e.message)); }
  ok(a.disposed && a.cacheSize === 0 && disposedAccessBlocked,
    'dispose() : idempotent, vide le cache privé et bloque les accès runtime après destruction');
  ok(aCacheBeforeDispose > 0 && bCacheBeforeDispose > 0 && !b.disposed && b.cacheSize > 0 &&
    deepEq(b.ctxAt(S, 16), bContextBeforeDispose),
    'dispose() de A ne vide pas le cache privé de B et ne perturbe pas son contexte');
  let disposedFilterBlocked = false;
  try { a.filter(S, raw, 16); } catch (e) { disposedFilterBlocked = /disposed/i.test(String(e && e.message)); }
  ok(disposedFilterBlocked, 'un filtre détruit refuse aussi les traitements ultérieurs');
  b.dispose();
  ok(b.disposed && b.cacheSize === 0, 'dispose() libère aussi le cache de la seconde instance');
  const coreRuntime = GTS3.GHI.createContext(), coreParams = { beh: 'STABLE', en: .85, root: 0, scale: 'mineure', bpc: 1 };
  coreRuntime.context(coreParams, 303, 1); const coreSize = coreRuntime.size;
  coreRuntime.clear(); const clearedSize = coreRuntime.size;
  coreRuntime.context(coreParams, 303, 1); const refilledSize = coreRuntime.size;
  coreRuntime.dispose();
  ok(coreSize === 1 && clearedSize === 0 && refilledSize === 1 && coreRuntime.disposed && coreRuntime.size === 0,
    'FilterContext.clear() vide son cache sans destruction ; le contexte reste réutilisable puis dispose() le ferme');
}

fin();
