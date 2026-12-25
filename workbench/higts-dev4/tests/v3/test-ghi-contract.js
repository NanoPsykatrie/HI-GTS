#!/usr/bin/env node
'use strict';
/* Contrat du filtre GHI indépendant : `node tests/v3/test-ghi-contract.js`.
   Niveau U/S (VM Node sans DOM). Vérifie l'isolation, le cache, les pannes, la non-mutation, la whitelist stricte,
   l'identité GHI OFF, l'intégration Event Pipeline et l'absence de double filtrage sur le chemin historique. */
const vm = require('vm');
const { load, FILES } = require('./load.js'), { ok, eq, fin } = require('./h.js');
const J = JSON.stringify;
const NO_ADAPTER = FILES.filter(f => !/ghi-adapter\.js$/.test(f));
const { E, GTS3, ctx } = load({ files: NO_ADAPTER });
const mk = (st, sd) => { const S = E.newState(); S.seed = sd; E.applyStyle(S, st); E.generateAll(S); return S; };
const rawTick = (S, tk) => E.tickEvents(S, null, null, tk);
const seq = (inst, S, bars) => { const out = []; for (let tk = 0; tk < bars * 16; tk++) out.push(inst.filter(S, rawTick(S, tk), tk)); return out; };
const MEL = new Set(['acid', 'lead']);
const PITCH = new Set(['note', 'prev']);
function diffEvents(before, after) {
  let violations = 0, changedNotes = 0, changedPrev = 0, changedOther = 0;
  if (before.length !== after.length) return { violations: 1, changedNotes, changedPrev, changedOther };
  for (let i = 0; i < before.length; i++) {
    const a = before[i], b = after[i], melodic = MEL.has(a.id);
    if (!b || a.id !== b.id) { violations++; continue; }
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const same = J(a[k]) === J(b[k]);
      if (melodic && PITCH.has(k)) {
        if (!same) {
          if (k === 'prev' && a[k] == null) violations++;          // prev ne peut pas être inventé
          if (k === 'note') changedNotes++;
          if (k === 'prev') changedPrev++;
        }
      } else if (!same) {
        violations++;
        if (changedOther === 0 && (k === 'vel' || k === 'dur' || k === 'acc' || k === 'slideIn' || k === 't' || k === 'id' || k === 'ch')) changedOther++;
      }
    }
    if (b.note != null && (!Number.isInteger(b.note) || b.note < 0 || b.note > 127)) violations++;
    if (b.prev != null && (!Number.isInteger(b.prev) || b.prev < 0 || b.prev > 127)) violations++;
  }
  return { violations, changedNotes, changedPrev, changedOther };
}

console.log('== 1. Import et création sans effet de bord');
ctx.__origTick = E.tickEvents;
const tickUnchanged = () => vm.runInContext('tickEvents === __origTick', ctx);
ok(typeof GTS3.createGhiFilter === 'function' && GTS3.ghiFilter && GTS3.ghiFilter.create === GTS3.createGhiFilter, 'fabrique GTS3.createGhiFilter (et alias GTS3.ghiFilter.create) exportée');
ok(tickUnchanged() && GTS3.ghi === undefined && GTS3._rawTick === undefined && GTS3._fault === undefined, 'import de ghi-filter.js : tickEvents inchangé, aucun adaptateur/fault/patch global');
const A = GTS3.createGhiFilter({ on: true, beh: 'STABLE', amount: 100, root: 0 });
const B = GTS3.createGhiFilter({ on: true, beh: 'EXPLORE', amount: 100, root: 7, bpc: 2 });
ok(tickUnchanged() && GTS3.ghi === undefined && GTS3._rawTick === undefined && GTS3._fault === undefined, 'création de deux instances : toujours aucun patch de tickEvents ni état global GTS3');

console.log('== 2. Instances et configurations indépendantes');
ok(A.get().root === 0 && A.get().beh === 'STABLE' && B.get().root === 7 && B.get().beh === 'EXPLORE' && B.get().bpc === 2, 'deux configurations distinctes conservées séparément');
const aCopy = A.get(); aCopy.root = 5; aCopy.beh = 'TENSION';
ok(A.get().root === 0 && A.get().beh === 'STABLE', 'get() renvoie une copie : modifier le résultat ne change pas l’instance');
const S = mk('acid', 303);
const seqA = J(seq(A, S, 1)), seqB = J(seq(B, S, 1));
ok(seqA !== seqB, 'deux instances, mêmes événements bruts : sorties différentes selon leur configuration');
const bBefore = J(seq(B, S, 1));
A.set({ amount: 35, root: 3 });
ok(J(seq(B, S, 1)) === bBefore, 'modifier la configuration de A ne change pas la sortie de B');
A.replace({ on: true, beh: 'STABLE', amount: 100, root: 0 });

console.log('== 3. Caches indépendants et bornés par instance');
const C = GTS3.createGhiFilter({ on: true, beh: 'TENSION', amount: 100, root: 2 });
const D = GTS3.createGhiFilter({ on: true, beh: 'TENSION', amount: 100, root: 2 });
eq([C.cacheSize(), D.cacheSize()], [0, 0], 'deux nouveaux caches sont vides');
C.ctxAt(S, 16);
ok(C.cacheSize() > 0 && D.cacheSize() === 0, 'calcul de contexte sur C alimente le cache de C seulement');
D.ctxAt(S, 16);
const dSize = D.cacheSize();
ok(dSize > 0, 'D alimente ensuite son propre cache');
C.clearCache();
ok(C.cacheSize() === 0 && D.cacheSize() === dSize, 'vider le cache de C ne touche pas celui de D');
const E1 = GTS3.createGhiFilter({ on: false }), F1 = GTS3.createGhiFilter({ on: false });
for (let i = 0; i < 30; i++) { E1.replace({ anchor: { bar: i, root: i % 12, scale: 'majeure', chord: [0, 'M'], home: [0, 'M'] } }); E1.ctxAt(S, i * 16); }
ok(E1.cacheSize() <= 24 && F1.cacheSize() === 0, 'éviction du cache (seuil 24) locale à E1 ; cache de F1 vide');
C.dispose(); D.dispose(); E1.dispose(); F1.dispose();

console.log('== 4. Déterminisme et appels répétés');
const full1 = J(seq(A, S, 2)), full2 = J(seq(A, S, 2));
ok(full1 === full2, 'même instance, mêmes entrées : sortie identique');
const ticks = Array.from({ length: 32 }, (_, i) => i);
const ordered = new Map(ticks.map(tk => [tk, J(A.filter(S, rawTick(S, tk), tk))]));
const shuffled = ticks.slice().reverse();
ok(shuffled.every(tk => J(A.filter(S, rawTick(S, tk), tk)) === ordered.get(tk)), 'mêmes résultats quel que soit l’ordre des appels (saut de position)');
const raw0 = rawTick(S, 0), snap0 = J(raw0);
const rep1 = J(A.filter(S, raw0, 0)), rep2 = J(A.filter(S, raw0, 0));
ok(rep1 === rep2 && J(raw0) === snap0, 'appels répétés sur le même tableau : même sortie, entrée intacte');

console.log('== 5. GHI OFF / intensité 0 : identité stricte');
const off = GTS3.createGhiFilter({ on: false });
ok(off.filter(S, raw0, 0) === raw0 && J(raw0) === snap0, 'OFF retourne exactement le même objet tableau');
const zero = GTS3.createGhiFilter({ on: true, amount: 0 });
ok(zero.filter(S, raw0, 0) === raw0, 'ON avec intensité 0 retourne exactement le même objet tableau');
let offSame = true, offTicks = 0;
for (const st of Object.keys(E.STYLES)) for (const sd of [1, 303]) {
  const Sx = mk(st, sd);
  for (let tk = 0; tk < 16; tk++) { const raw = rawTick(Sx, tk); offTicks++; if (off.filter(Sx, raw, tk) !== raw) offSame = false; }
}
ok(offSame, `OFF : ${offTicks} ticks (4 styles × 2 graines) rendent le tableau brut par identité`);
off.dispose(); zero.dispose();

console.log('== 6. Non-mutation et whitelist stricte GHI ON');
const frozenEvents = raw0.map(e => Object.freeze(Object.assign({}, e, { extra: 'à-conserver' })));
const frozenArray = Object.freeze(frozenEvents);
const frozenSnap = J(frozenArray);
const frozenOut = A.filter(S, frozenArray, 0);
eq(J(frozenArray), frozenSnap, 'les événements et le tableau d’origine (gelés) sont strictement inchangés');
ok(frozenOut !== frozenArray && frozenOut.length === frozenEvents.length, 'GHI ON produit un nouveau tableau de même cardinalité');
const df = diffEvents(frozenEvents, frozenOut);
ok(df.violations === 0 && frozenOut.every(e => e.extra === 'à-conserver'), 'seuls note/prev des événements Acid/Lead changent ; champs inconnus conservés');
let matrixViol = 0, matrixNotes = 0, matrixPrev = 0, matrixEvents = 0;
for (const st of Object.keys(E.STYLES)) for (const sd of [1, 303]) for (const beh of ['STABLE', 'TENSION', 'TRANSFORM', 'EXPLORE']) {
  const Sx = mk(st, sd), inst = GTS3.createGhiFilter({ on: true, beh, amount: 100, bpc: 1 });
  for (let tk = 0; tk < 24; tk++) {
    const raw = rawTick(Sx, tk), before = J(raw);
    const got = inst.filter(Sx, raw, tk);
    const d = diffEvents(raw, got);
    matrixViol += d.violations; matrixNotes += d.changedNotes; matrixPrev += d.changedPrev; matrixEvents += raw.length;
    if (J(raw) !== before) matrixViol++;
  }
  inst.dispose();
}
ok(matrixViol === 0, `whitelist : ${matrixEvents} événements sur 4 styles × 2 graines × 4 comportements, 0 violation`);
ok(matrixNotes > 0, `GHI ON change réellement des hauteurs (${matrixNotes} notes, ${matrixPrev} champs prev)`);
const SL = mk('acid', 303); SL.tracks.find(t => t.id === 'acid').lock = true;
const locked = GTS3.createGhiFilter({ on: true, beh: 'EXPLORE', amount: 100, root: 7 });
let lockedChanged = 0;
for (let tk = 0; tk < 32; tk++) for (const e of rawTick(SL, tk)) if (e.id === 'acid') {
  const got = locked.filter(SL, [e], tk)[0];
  if (got.note !== e.note || got.prev !== e.prev) lockedChanged++;
}
ok(lockedChanged === 0, 'piste Acid verrouillée (lockToo=false) : aucune hauteur modifiée');
locked.dispose();

console.log('== 7. Gestion des erreurs et isolation des pannes');
const faultsA = [];
const EA = GTS3.createGhiFilter({ on: true, beh: 'STABLE', amount: 100, root: 0 }, { onFault: msg => faultsA.push(msg) });
const EB = GTS3.createGhiFilter({ on: true, beh: 'EXPLORE', amount: 100, root: 7, bpc: 2 });
const eRaw = rawTick(S, 0), eSnap = J(eRaw), bRef = J(EB.filter(S, eRaw, 0));
const ctxOrig = GTS3.GHI.context;
GTS3.GHI.context = () => { throw new Error('panne contrat GHI'); };
let thrown = false, fallback;
try { fallback = EA.filter(S, eRaw, 0); } catch (_) { thrown = true; }
GTS3.GHI.context = ctxOrig;
ok(!thrown && fallback === eRaw && J(eRaw) === eSnap, 'exception du noyau : aucune exception propagée, tableau brut intact rendu');
ok(EA.get().on === false && /panne contrat GHI/.test(EA.getFault() || '') && faultsA.length === 1, 'panne locale : EA désactivée, faute exposée, callback appelé une fois');
const eAfter = EB.filter(S, eRaw, 0);
ok(EB.get().on === true && EB.getFault() === null && J(eAfter) === bRef, 'EB (autre instance) reste active, sans faute et avec la même sortie');
const cbThrow = GTS3.createGhiFilter({ on: true, amount: 100 }, { onFault: () => { throw new Error('callback en panne'); } });
GTS3.GHI.context = () => { throw new Error('panne callback'); };
let thrown2 = false, fallback2;
try { fallback2 = cbThrow.filter(S, eRaw, 0); } catch (_) { thrown2 = true; }
GTS3.GHI.context = ctxOrig;
ok(!thrown2 && fallback2 === eRaw && /panne callback/.test(cbThrow.getFault() || ''), 'un callback de panne défaillant ne corrompt pas les événements');
const EH = GTS3.createGhiFilter({ on: true, beh: 'EXPLORE', amount: 100, root: 7 });
const hRaw = rawTick(S, 0), hSnap = J(hRaw), origResolve = GTS3.GHI.resolve;
let resolveCalls = 0;
GTS3.GHI.resolve = function () { resolveCalls++; if (resolveCalls >= 2) throw new Error('panne mi-parcours'); return origResolve.apply(this, arguments); };
let hThrown = false, hOut;
try { hOut = EH.filter(S, hRaw, 0); } catch (_) { hThrown = true; }
GTS3.GHI.resolve = origResolve;
ok(!hThrown && hOut === hRaw && J(hRaw) === hSnap && EH.getFault() === 'panne mi-parcours' && EH.get().on === false, 'panne en cours de filtrage : événements d’origine intacts, tableau brut rendu, instance désactivée');
EH.dispose();
EA.dispose(); EB.dispose(); cbThrow.dispose();

console.log('== 8. Destruction propre d’une instance');
const DA = GTS3.createGhiFilter({ on: true, beh: 'TENSION', amount: 100, root: 2 });
const DB = GTS3.createGhiFilter({ on: true, beh: 'TENSION', amount: 100, root: 2 });
const dbSeq = J(seq(DB, S, 1));
const daOut = DA.filter(S, raw0, 0);
DA.filter(S, rawTick(S, 1), 1);
ok(DA.cacheSize() > 0 || daOut === raw0, 'DA fonctionne avant destruction');
DA.dispose();
ok(DA.disposed === true && DA.cacheSize() === 0 && DA.filter(S, raw0, 0) === raw0, 'dispose : instance inerte, cache vidé, événements rendus tels quels');
ok(J(seq(DB, S, 1)) === dbSeq, 'détruire DA ne change pas la sortie de DB');
DA.dispose();
ok(DA.disposed === true, 'dispose est idempotent');
DB.dispose();

console.log('== 9. Intégration Event Pipeline (sans toucher tickEvents)');
const src = (St, P, B, tk) => rawTick(St, tk);
const pA = GTS3.events.create({ source: src }), pB = GTS3.events.create({ source: src });
const PA = GTS3.createGhiFilter({ on: true, beh: 'STABLE', amount: 100, root: 0 });
const PB = GTS3.createGhiFilter({ on: true, beh: 'EXPLORE', amount: 100, root: 7, bpc: 2 });
pA.use('ghi-a', PA.filter, 10); pB.use('ghi-b', PB.filter, 10);
const pipeA = pA.process(S, null, null, 0, { schema: 'test-context', version: 1 });
const pipeB = pB.process(S, null, null, 0, { schema: 'test-context', version: 1 });
ok(J(pipeA) === J(PA.filter(S, rawTick(S, 0), 0)) && J(pipeB) === J(PB.filter(S, rawTick(S, 0), 0)), 'pipeline : la sortie est exactement celle d’un filtrage unique par instance');
ok(J(pipeA) !== J(pipeB), 'deux pipelines avec deux instances GHI distinctes produisent des sorties distinctes');
ok(J(pA.process(S, null, null, 0, { version: 1 })) === J(pipeA), 'appels répétés au pipeline : résultat déterministe');
ok(tickUnchanged() && GTS3.ghi === undefined && GTS3._rawTick === undefined, 'intégration pipeline : tickEvents et état global GTS3 inchangés');
const frozenPipeEvents = rawTick(S, 0).map(e => Object.freeze(Object.assign({}, e, { ext: 42 })));
const pFrozen = GTS3.events.create({ source: () => Object.freeze(frozenPipeEvents) });
const PF = GTS3.createGhiFilter({ on: true, beh: 'TENSION', amount: 100, root: 3, bpc: 1 });
pFrozen.use('ghi-frozen', PF.filter, 5);
const pFrozenSnap = J(frozenPipeEvents);
const pFrozenOut = pFrozen.process(S, null, null, 0, {});
ok(J(frozenPipeEvents) === pFrozenSnap && pFrozenOut.length === frozenPipeEvents.length && pFrozenOut.every(e => e.ext === 42), 'pipeline sur événements gelés : entrée intacte, champs inconnus préservés');
const pErr = GTS3.events.create({ source: () => raw0 });
const PE = GTS3.createGhiFilter({ on: true, amount: 100 });
pErr.use('ghi-err', PE.filter, 1);
GTS3.GHI.context = () => { throw new Error('panne pipeline'); };
let pThrown = false, pFallback;
try { pFallback = pErr.process(S, null, null, 0, {}); } catch (_) { pThrown = true; }
GTS3.GHI.context = ctxOrig;
ok(!pThrown && J(pFallback) === J(raw0) && PE.get().on === false, 'panne dans le pipeline : événements bruts intacts, une autre instance n’interrompt pas le traitement');
PA.dispose(); PB.dispose(); PF.dispose(); PE.dispose(); pA.dispose(); pB.dispose(); pFrozen.dispose(); pErr.dispose();

console.log('== 10. Compatibilité historique tickEvents et absence de double filtrage');
const main = load(), ME = main.E, MG = main.GTS3;
const mkM = (st, sd) => { const Sx = ME.newState(); Sx.seed = sd; ME.applyStyle(Sx, st); ME.generateAll(Sx); return Sx; };
MG.ghi.replace({ on: false });
let offLegacySame = true, offLegacyTicks = 0;
for (const st of Object.keys(ME.STYLES)) for (const sd of [1, 303]) {
  const Sx = mkM(st, sd);
  for (let tk = 0; tk < 24; tk++) {
    const a = MG._rawTick(Sx, null, null, tk), b = ME.tickEvents(Sx, null, null, tk);
    offLegacyTicks++; if (J(a) !== J(b)) offLegacySame = false;
  }
}
ok(offLegacySame, `legacy OFF : ${offLegacyTicks} ticks strictement identiques à tickEvents brut`);
const ident = MG.ghi.filter(S, raw0, 0);
ok(MG.ghi.filter(S, ident, 0) === ident, 'legacy OFF : le filtre de compatibilité rend le même objet tableau');
const MS = mkM('acid', 303);
MG.ghi.replace({ on: true, beh: 'EXPLORE', amount: 100, bpc: 1 });
let repeated = true;
for (let tk = 0; tk < 16; tk++) {
  const r1 = J(ME.tickEvents(MS, null, null, tk)), r2 = J(ME.tickEvents(MS, null, null, tk));
  const single = J(MG.ghi.filter(MS, MG._rawTick(MS, null, null, tk), tk));
  if (r1 !== r2 || r1 !== single) repeated = false;
}
ok(repeated, 'legacy ON : appels répétés à tickEvents = un seul filtrage (pas de double application)');
const beforeReinstall = J(ME.tickEvents(MS, null, null, 0));
MG.v2.installTickFilter(() => [{ id: 'acid', note: 0 }]);
const afterReinstall = J(ME.tickEvents(MS, null, null, 0));
ok(afterReinstall === beforeReinstall, 'réinstallation refusée par le garde-fou existant : tickEvents non remplacé, pas de double installation');
let legacyViol = 0, legacyNotes = 0, legacyEvents = 0;
for (const st of Object.keys(ME.STYLES)) {
  const Sx = mkM(st, 9);
  MG.ghi.replace({ on: true, beh: 'TRANSFORM', amount: 100, root: 2, bpc: 1 });
  for (let tk = 0; tk < 16; tk++) {
    const raw = MG._rawTick(Sx, null, null, tk), got = ME.tickEvents(Sx, null, null, tk);
    const d = diffEvents(raw, got); legacyViol += d.violations; legacyNotes += d.changedNotes; legacyEvents += raw.length;
  }
}
ok(legacyViol === 0, `legacy ON whitelist : ${legacyEvents} événements, seuls note/prev Acid/Lead changent (${legacyNotes} notes)`);
const extra = MG.ghi.createFilter({ on: true, beh: 'TENSION', amount: 100, root: 3 });
const gBefore = J(ME.tickEvents(MS, null, null, 0));
extra.set({ beh: 'STABLE', amount: 100 });
const gAfter = J(ME.tickEvents(MS, null, null, 0));
ok(gBefore === gAfter, 'instance créée via l’adaptateur : ses changements n’affectent pas le GHI global historique');
extra.dispose();
ok(J(ME.tickEvents(MS, null, null, 0)) === gAfter, 'détruire une instance locale ne change pas le GHI global historique');
const gBeforeErr = J(ME.tickEvents(MS, null, null, 0));
const mgCtxOrig = MG.GHI.context;
MG.GHI.context = () => { throw new Error('panne legacy contrat'); };
let legacyThrown = false;
let legacyFallback;
try { legacyFallback = ME.tickEvents(MS, null, null, 0); } catch (_) { legacyThrown = true; }
MG.GHI.context = mgCtxOrig;
ok(!legacyThrown && Array.isArray(legacyFallback) && /panne legacy contrat/.test(MG._fault || '') && MG.ghi.get().on === false, 'panne legacy : tickEvents rend les événements bruts, GTS3._fault signalé et GHI désactivé (comportement historique)');
MG._fault = null; MG.ghi.replace(MG.ghi.DEF);
ok(J(ME.tickEvents(MS, null, null, 0)) === J(MG._rawTick(MS, null, null, 0)), 'retour à GHI OFF après panne : tickEvents rend à nouveau le tableau brut');
MG.ghi.replace({ on: true, beh: 'TRANSFORM', amount: 100, root: 2, bpc: 1 });
ok(J(ME.tickEvents(MS, null, null, 0)) === gBeforeErr && MG.ghi.get().on === true && MG._fault === null, 'réactivation GHI ON après panne : sortie identique à avant la panne');
main.GTS3.ghi.dispose();
fin();
