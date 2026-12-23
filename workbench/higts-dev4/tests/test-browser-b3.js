#!/usr/bin/env node
'use strict';
/* v2.2 · B3 + D4 — verrou des commandes structurelles pendant la lecture avec évolution : `NODE_PATH=$(npm root -g) node tests/test-browser-b3.js [index.html]`
   LIMITE : on appelle aussi les gestionnaires directement (clavier, API) en plus de vérifier l'état « disabled » ; le son n'est pas vérifié. */
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '..', process.argv[2] || 'index.html');
let fail = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('ÉCHEC  ' + m); } else console.log('ok     ' + m); };
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const mk = async () => { const ctx = await b.newContext(), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(() => { navigator.requestMIDIAccess = async () => ({ outputs: new Map() }); });
    await p.goto(URL); await p.waitForTimeout(300); p.errs = errs; return p; };
  const snapS = p => p.evaluate(() => JSON.stringify(S));
  const COMMANDS = {
    style: () => $('style').onchange({ target: { value: 'tribe' } }),
    seed: () => $('seed').onchange({ target: { value: '777' } }),
    genall: () => $('genall').onclick(),
    mutall: () => $('mutall').onclick(),
    gen_acid: () => { T.acid.gen.disabled = false; T.acid.gen.click(); },
    mut_hat: () => { T.hat.mut.disabled = false; T.hat.mut.click(); },
    len_lead: () => { T.lead.lenSel.disabled = false; T.lead.lenSel.value = '12'; T.lead.lenSel.dispatchEvent(new Event('change')); },
    macro_stab: () => $('cStab').onchange({ target: { value: '95' } }),
    macro_chaos: () => $('cChaos').onchange({ target: { value: '80' } }),
    morph: () => $('morph').oninput({ target: { value: '60' } }),
    derive: () => $('derive').onclick(),
  };
  // --- B3-1/2/3 : lecture AVEC évolution
  {
    const p = await mk();
    await p.evaluate(() => { S.evo.on = 1; S.evo.bars = 1; S.evo.amt = .6; S.A = snap(S); S.B = snap(S); syncMorphUi(); });
    const idle = await p.evaluate(() => ['style', 'seed', 'genall', 'mutall', 'derive', 'cStab', 'morph'].map(i => document.getElementById(i).disabled));
    await p.evaluate(() => togglePlay()); await p.waitForTimeout(400);
    ok(await p.evaluate(() => playing && !!PS.P), 'B3-0 : lecture avec évolution démarrée');
    const dis = await p.evaluate(() => ({ ids: ['style', 'seed', 'genall', 'mutall', 'derive', 'cStab', 'cVari', 'cCplx', 'cChaos', 'morph'].map(i => document.getElementById(i).disabled), mq: [...$('mq').children].map(x => x.disabled), trk: S.tracks.map(t => T[t.id].gen.disabled && T[t.id].mut.disabled && T[t.id].lenSel.disabled) }));
    ok(dis.ids.every(Boolean) && dis.mq.every(Boolean) && dis.trk.every(Boolean), 'B3-1 : pendant la lecture avec évolution, style/seed/générer/muter/dériver/macros/morph/Gen/Mut/Longueur sont désactivés');
    ok(idle.slice(0, 6).every(x => x === false), 'B3-1b : avant la lecture ils étaient actifs (morph actif aussi : ' + (idle[6] === false) + ')');
    for (const [name, f] of Object.entries(COMMANDS)) {
      const before = await snapS(p), u0 = await p.evaluate(() => undoStack.length);
      await p.evaluate(`(${f.toString()})()`); await p.waitForTimeout(60);
      const r = await p.evaluate(() => ({ s: JSON.stringify(S), u: undoStack.length, m: document.getElementById('msg').textContent, st: S.style }));
      ok(r.s === before && r.u === u0 && /verrouillé/.test(r.m), `B3-2 [${name}] : aucun changement de S, aucune entrée d'annulation, message « verrouillé »`);
    }
    // contrôles de performance actifs et effectifs
    const live = await p.evaluate(() => ({ lock: !T.acid.lock.disabled, mute: !T.acid.mute.disabled, evoSel: !T.acid.evoSel.disabled, amt: !$('evoAmt').disabled, bars: !$('evoBars').disabled, ret: !$('evoRet').disabled, layers: !$('evoLayers').disabled, bpm: !$('bpm').disabled, swing: !$('swing').disabled, cap: !$('capEvo').disabled }));
    ok(Object.values(live).every(Boolean), 'B3-3 : Lock, Mute, évolution par piste, réglages d\'évolution, tempo, swing et « Capturer l\'évolué » restent actifs');
    await p.evaluate(() => { T.acid.lock.click(); });
    const lockedAt = await p.evaluate(() => JSON.stringify(PS.P.tracks[4].steps));
    ok(await p.evaluate(() => S.tracks[4].lock === 1), 'B3-3b : Lock appliqué en direct');
    await p.waitForTimeout(2600);
    ok(await p.evaluate(() => JSON.stringify(PS.P.tracks[4].steps)) === lockedAt, 'B3-3c : une piste verrouillée en direct cesse d\'évoluer (≥ 2 mesures observées)');
    await p.evaluate(() => { T.acid.lock.click(); });
    await p.evaluate(() => { T.hat.mute.click(); });
    ok(await p.evaluate(() => S.tracks[2].mute === 1), 'B3-3d : Mute appliqué en direct');
    await p.evaluate(() => { T.hat.mute.click(); });
    // arrêt : tout redevient actif
    await p.evaluate(() => togglePlay()); await p.waitForTimeout(150);
    const after = await p.evaluate(() => ({ ids: ['style', 'seed', 'genall', 'mutall', 'derive', 'cStab', 'morph'].map(i => document.getElementById(i).disabled), trk: S.tracks.map(t => T[t.id].gen.disabled || T[t.id].mut.disabled || T[t.id].lenSel.disabled) }));
    ok(after.ids.every(x => x === false) && after.trk.every(x => x === false), 'B3-4 : après l\'arrêt, tout est de nouveau actif');
    ok(!p.errs.length, 'B3-4b : aucune erreur page');
    await p.context().close();
  }
  // --- B3-5 : lecture SANS évolution = comportement inchangé
  {
    const p = await mk();
    await p.evaluate(() => { S.evo.on = 0; togglePlay(); }); await p.waitForTimeout(300);
    const before = await snapS(p);
    await p.evaluate(() => { $('genall').onclick(); }); await p.waitForTimeout(80);
    ok(await snapS(p) !== before && await p.evaluate(() => !$('genall').disabled && !$('style').disabled), 'B3-5 : sans évolution, « Tout générer » agit et les contrôles restent actifs (comportement v2.1 conservé)');
    await p.evaluate(() => togglePlay()); await p.context().close();
  }
  // --- B3-6 : bascule d'évolution pendant la lecture (comportement mesuré)
  {
    const p = await mk();
    await p.evaluate(() => { S.evo.on = 1; togglePlay(); }); await p.waitForTimeout(300);
    await p.evaluate(() => { $('evoOn').checked = false; $('evoOn').onchange({ target: $('evoOn') }); });
    const a = await p.evaluate(() => ({ locked: structLocked(), P: !!PS.P }));
    ok(a.locked && a.P, 'B3-6a : décocher « évolution » pendant une lecture évolutive n\'arrête pas l\'évolution en cours ; le verrou reste (effet à la prochaine lecture — comportement v2.1 inchangé, documenté)');
    await p.evaluate(() => togglePlay()); await p.evaluate(() => { S.evo.on = 0; togglePlay(); }); await p.waitForTimeout(250);
    await p.evaluate(() => { $('evoOn').checked = true; $('evoOn').onchange({ target: $('evoOn') }); });
    const c = await p.evaluate(() => ({ locked: structLocked(), P: !!PS.P }));
    ok(!c.locked && !c.P, 'B3-6b : cocher « évolution » pendant une lecture non évolutive ne crée pas d\'évolution ni de verrou avant la prochaine lecture');
    await p.evaluate(() => togglePlay()); await p.context().close();
  }
  // --- B3-7/8 (D4) : Capturer l'évolué met aussi à jour la base de retour ; Annuler cohérent
  {
    const p = await mk();
    await p.evaluate(() => { S.evo.on = 1; S.evo.bars = 1; S.evo.amt = .6; S.evo.ret = 0; S.tracks[3].lock = 1; });
    const base = await snapS(p);
    await p.evaluate(() => togglePlay()); await p.waitForTimeout(2600);
    const u0 = await p.evaluate(() => undoStack.length);
    await p.evaluate(() => $('capEvo').onclick());
    const r = await p.evaluate(base => ({
      diffFromBase: S.tracks.some((t, i) => !t.lock && JSON.stringify(t.steps) !== JSON.stringify(JSON.parse(base).tracks[i].steps)),
      sEqP: S.tracks.every((t, i) => t.lock || JSON.stringify(t.steps) === JSON.stringify(PS.P.tracks[i].steps)),
      bEqS: S.tracks.every((t, i) => t.lock || JSON.stringify(PS.B.tracks[i].steps) === JSON.stringify(t.steps)),
      lockedKept: JSON.stringify(S.tracks[3].steps) === JSON.stringify(JSON.parse(base).tracks[3].steps), u: undoStack.length, cap: JSON.stringify(S.tracks.map(t => t.steps)) }), base);
    ok(r.diffFromBase && r.sEqP && r.bEqS && r.lockedKept && r.u === u0 + 1, 'B3-7 : « Capturer l\'évolué » copie le pattern évolué dans la base ET dans la base de retour (pistes non verrouillées), la piste verrouillée est intacte, 1 niveau d\'annulation');
    // retour d'évolution : revient au pattern capturé, pas à l'ancien
    await p.evaluate(() => { S.evo.ret = 1; }); await p.waitForTimeout(1500);
    const back = await p.evaluate(cap => JSON.stringify(PS.P.tracks.map(t => t.steps)) === cap, r.cap);
    ok(back, 'B3-7b : avec « retour » actif, l\'évolution revient au pattern capturé (pas à l\'ancienne base)');
    await p.evaluate(() => undo()); await p.waitForTimeout(100);
    const un = await p.evaluate(() => ({ s: JSON.stringify(S), playing }));
    ok(un.s === base && !un.playing, 'B3-8 : Annuler après capture restitue exactement la base d\'avant et arrête la lecture (état cohérent)');
    ok(!p.errs.length, 'B3-8b : aucune erreur page');
    await p.context().close();
  }
  await b.close();
  console.log(fail ? fail + ' échec(s) sur ' + n : 'tout est vert (' + n + ')'); process.exit(fail ? 1 : 0);
})();
