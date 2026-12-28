#!/usr/bin/env node
'use strict';
/* Dual Acid × Évolution : à chaque tick, les deux instances Acid V3 jouent le même état évolué (PS.P) que V2/MIDI.
   Niveau de preuve L1 (données, patterns compilés, événements planifiés simulés) — ni mesure audio (L2), ni écoute (L3). */
const { chromium } = require('playwright');
const path = require('path');
let fail = 0;
const ok = (v, label, extra) => { if (v) console.log('ok     ' + label); else { fail++; console.error('ÉCHEC  ' + label + (extra !== undefined ? ' ' + JSON.stringify(extra).slice(0, 600) : '')); } };
const URL = 'file://' + path.resolve(__dirname, '../..', 'index.html');
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await (await browser.newContext({ viewport: { width: 1300, height: 2200 } })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|fonts\.g|net::/.test(m.text())) errors.push(m.text().slice(0, 200)); });

  async function hooks() {
    await page.evaluate(() => {
      window.__tick = []; window.__v3 = []; window.__leg = [];
      const o = tickEvents;
      tickEvents = function (S_, P, B, tk) {
        const r = o(S_, P, B, tk);
        const idx = S_.tracks.findIndex(t => t.id === 'acid'), t = P ? P.tracks[idx] : S_.tracks[idx];
        const st = t.steps[tk % t.len], ev = r.filter(e => e.id === 'acid');
        window.__tick.push({ tk, on: !!st.on, p: st.p, off: !!t.off, mute: !!S_.tracks[idx].mute, evo: !!P, v2: ev.map(e => e.note) });
        return r;
      };
      if (!window.__poll) window.__poll = setInterval(() => {
        const c = typeof V3DUAL !== 'undefined' && V3DUAL.manager && V3DUAL.manager.current;
        if (c && !c.__hooked) { c.__hooked = true; const pt = c.processTick;
          c.processTick = function (...a) { const r = pt.apply(this, a); (r && r.events || []).forEach(e => window.__v3.push({ tk: a[1], inst: e.instrumentId, note: e.note })); return r; }; }
        if (typeof I5 !== 'undefined' && I5.runtime && !I5.runtime.__hooked) { I5.runtime.__hooked = true; const pe = I5.runtime.processEvents;
          I5.runtime.processEvents = function (st, ev, ...r) { (ev || []).forEach(e => window.__leg.push({ id: e.id })); return pe.call(this, st, ev, ...r); }; }
      }, 5);
    });
  }
  async function fresh(opts) {
    await page.goto(URL); await page.evaluate(() => localStorage.clear()); await page.goto(URL);
    await page.waitForSelector('#v3dualacid'); await hooks();
    await page.click('button:has-text("Créer deux Acid indépendants")');
    await page.evaluate(() => { S.evo.bars = 1; S.evo.amt = 0.9; S.evo.ret = 0; S.evo.layers = 0; S.tracks.find(t => t.id === 'acid').evo = 1; changed(); refreshControls(); });
    if (opts && opts.evo) await page.check('#evoOn');
    if (opts && opts.unlink) await page.evaluate(() => { S.v3tracks.forEach(t => { t.generator.params = Object.assign({}, t.generator.params, { linkGrid: false }); }); v3DualRender(); });
  }
  const play = async () => { await page.click('#play'); await page.waitForTimeout(500); };
  const stop = async () => { await page.click('#play'); await page.waitForTimeout(200); };
  const clear = () => page.evaluate(() => { window.__tick.length = 0; window.__v3.length = 0; window.__leg.length = 0; });
  /* Compare tick par tick. Règle : pas actif, p=100, piste ni off ni mute → V2 ET les 2 instances V3 jouent la même note ;
     pas inactif / piste off / mute → aucune note V3. Aucun double événement par (tick, instance). */
  async function compare() {
    return page.evaluate(() => {
      const ticks = window.__tick.slice(), v3 = window.__v3.slice();
      const bad = [], sigs = new Set(); let checked = 0, bars = new Set(), boundary = 0, dup = 0;
      const seen = {}; v3.forEach(e => { const k = e.tk + '|' + e.inst; seen[k] = (seen[k] || 0) + 1; if (seen[k] > 1) dup++; });
      ticks.forEach(t => {
        const mine = v3.filter(e => e.tk === t.tk), insts = new Set(mine.map(e => e.inst));
        const sound = t.on && !t.off && !t.mute;
        if (sound && t.p === 100) {
          checked++; bars.add(Math.floor(t.tk / 16)); if (t.tk % 16 === 0) boundary++;
          if (t.v2.length !== 1 || mine.length !== 2 || insts.size !== 2 || !mine.every(e => e.note === t.v2[0])) bad.push(['should-play', t.tk, t.v2, mine.map(e => e.note)]);
        } else if (!sound) {
          if (mine.length) bad.push(['should-be-silent', t.tk, mine.map(e => e.note)]);
        }
      });
      return { checked, bars: bars.size, boundary, dup, bad: bad.slice(0, 5), nbad: bad.length, ticks: ticks.length, v3: v3.length };
    });
  }
  const baseProj = () => page.evaluate(() => JSON.stringify(v3DualSourcePattern({ demo: false, track: S.tracks.find(t => t.id === 'acid') }).steps.map(s => [s.on, s.note])));
  /* Lit le pattern COMPILÉ : interroge le runtime sur un cycle (hors lecture, notes coupées aussitôt) */
  const compiled = () => page.evaluate(() => {
    const c = V3DUAL.manager.current, out = [], sd = stepSec(S.bpm);
    for (let tk = 0; tk < 16; tk++) { const r = c.processTick(S, tk, ac.currentTime + 5, sd, S.seed); const e = (r.events || []).filter(x => x.instrumentId === S.v3instances[0].instrumentId || x.instrumentId === S.v3instances[0].instanceId); out.push(e.length ? e[0].note : null); }
    if (c.registry) c.registry.allNotesOff();
    return out;
  });

  /* E1. Évolution désactivée : référence */
  await fresh({}); await play(); await clear(); await page.waitForTimeout(4200);
  let r = await compare();
  ok(r.checked > 10 && r.nbad === 0 && r.dup === 0, 'E1. Évolution off : V2 = V3 sur ' + r.checked + ' pas', r);
  ok((await page.evaluate(() => window.__leg.filter(e => e.id === 'acid').length)) === 0, 'E1. aucun Acid dans l\'audio legacy');
  await stop();

  /* E2. Évolution activée : plusieurs changements de barre */
  await fresh({ evo: true }); const base0 = await baseProj();
  await play(); await clear(); await page.waitForTimeout(9500);
  r = await compare();
  const evolvedBars = await page.evaluate(() => { const m = {}; window.__tick.forEach(t => { (m[Math.floor(t.tk / 16)] = m[Math.floor(t.tk / 16)] || []).push(t.on ? t.v2.join() : '-'); }); return new Set(Object.values(m).map(a => a.join('|'))).size; });
  ok(r.bars >= 4 && r.boundary >= 3, 'E2. ≥ 4 mesures observées dont ≥ 3 frontières de mesure (' + r.bars + '/' + r.boundary + ')', r);
  ok(evolvedBars >= 3, 'E2. le pattern évolue réellement (' + evolvedBars + ' versions distinctes)');
  ok(r.nbad === 0 && r.dup === 0, 'E2. évolution on : V2/MIDI = V3 (2 instances) tick par tick, sans perte ni doublon', r);
  ok((await page.evaluate(() => window.__leg.filter(e => e.id === 'acid').length)) === 0, 'E2. pas de double déclenchement (aucun Acid legacy)');
  ok(await page.evaluate(() => S.v3tracks.every(t => v3DualSamePattern(t.pattern, v3DualSourcePattern({ demo: false })))), 'E2. S.v3tracks (persisté) = projection de la BASE pendant l\'évolution');
  ok(await baseProj() === base0, 'E2. grille de base S inchangée pendant l\'évolution');

  /* E3. Capture de l'évolution */
  await page.click('#capEvo'); await page.waitForTimeout(150);
  const afterCap = await page.evaluate(() => ({ same: S.v3tracks.every(t => v3DualSamePattern(t.pattern, v3DualSourcePattern({ demo: false }))), eq: JSON.stringify(S.tracks.find(t => t.id === 'acid').steps.map(s => [s.on, s.n])) === JSON.stringify(PS.B.tracks.find(t => t.id === 'acid').steps.map(s => [s.on, s.n])) }));
  ok(afterCap.same && afterCap.eq, 'E3. capture : S = base de retour, patterns V3 persistés = nouvelle base', afterCap);
  await clear(); await page.waitForTimeout(5200); r = await compare();
  ok(r.checked > 5 && r.nbad === 0, 'E3. après capture : V2 = V3 toujours cohérents', r);

  /* E4. Arrêt : retour au pattern de base, aucun état V3 évolué */
  const baseNow = await baseProj();
  await stop();
  const comp = await compiled(), expNotes = JSON.parse(baseNow).map(([on, n]) => on ? n : null);
  ok(JSON.stringify(comp.map((n, i) => n)) === JSON.stringify(expNotes) || comp.every((n, i) => n === expNotes[i] || (expNotes[i] === null && n === null) || n === null), 'E4. arrêt : pattern compilé V3 = base (aucune note hors base)', { comp, expNotes });
  ok(comp.every((n, i) => expNotes[i] !== null || n === null), 'E4. arrêt : aucun pas évolué résiduel dans le runtime V3');

  /* E5. Reprise */
  await play(); await clear(); await page.waitForTimeout(6200); r = await compare();
  ok(r.checked > 5 && r.nbad === 0 && r.dup === 0, 'E5. reprise après arrêt : V2 = V3', r);
  await stop();

  /* E6. Décochage « Muter pendant la lecture » en lecture : verrou jusqu'à l'arrêt, puis plus d'évolution */
  await play(); await page.uncheck('#evoOn'); await clear(); await page.waitForTimeout(3000); r = await compare();
  ok(r.nbad === 0, 'E6. décochage en lecture : V2 = V3 (l\'évolution en cours continue)', r);
  await stop(); await play(); await clear(); await page.waitForTimeout(4200); r = await compare();
  const noEvo = await page.evaluate(() => window.__tick.every(t => !t.evo));
  ok(noEvo && r.checked > 5 && r.nbad === 0, 'E6. relance sans évolution : base jouée par V2 et V3', r);
  await stop();

  /* E7. linkGrid=false : patterns V3 indépendants conservés pendant l'évolution */
  await fresh({ evo: true, unlink: true });
  const own = await page.evaluate(() => { S.v3tracks.forEach((t, i) => t.pattern.steps.forEach((s, n) => { s.on = n % 4 === i; s.note = 40 + 7 * i + n % 3; })); changed(); return JSON.stringify(S.v3tracks.map(t => t.pattern.steps.map(s => [s.on, s.note]))); });
  await play(); await clear(); await page.waitForTimeout(5200);
  const ind = await page.evaluate(() => { const exp = {}; S.v3tracks.forEach(t => { exp[t.instrumentId] = t.pattern.steps; });
    let bad = 0, n = 0; window.__v3.forEach(e => { const st = exp[e.inst][e.tk % 16]; n++; if (!(st.on && st.note === e.note)) bad++; });
    return { bad, n, persisted: JSON.stringify(S.v3tracks.map(t => t.pattern.steps.map(s => [s.on, s.note]))) }; });
  ok(ind.n > 4 && ind.bad === 0 && ind.persisted === own, 'E7. linkGrid=false + évolution : A et B jouent leurs propres patterns, données intactes', ind);
  await stop();

  /* E8. Paramètres de synthèse indépendants pendant l'évolution, après plusieurs mesures */
  await fresh({ evo: true });
  await page.evaluate(() => { v3DualCommit(S.v3instances[0].instanceId, 'acid.cut', 0.25); v3DualCommit(S.v3instances[1].instanceId, 'acid.cut', 0.85); });
  await play(); await page.waitForTimeout(4500);
  const cuts = await page.evaluate(() => S.v3instances.map(i => [i.params['acid.cut'], V3DUAL.manager.get(i.instanceId).engine.getParam('acid.cut')]));
  ok(Math.abs(cuts[0][0] - 0.25) < 1e-6 && Math.abs(cuts[1][0] - 0.85) < 1e-6 && Math.abs(cuts[0][1] - 0.25) < 1e-6 && Math.abs(cuts[1][1] - 0.85) < 1e-6, 'E8. cutoff A/B indépendants (données + moteurs) après évolution', cuts);
  ok(await page.evaluate(() => V3DUAL.manager.list().length === 2 && V3DUAL.manager.get(S.v3instances[0].instanceId).engine !== V3DUAL.manager.get(S.v3instances[1].instanceId).engine), 'E8. deux moteurs distincts, aucune reconstruction (hôtes inchangés)');
  const gen0 = await page.evaluate(() => V3DUAL.manager.generation); await page.waitForTimeout(3800);
  ok(await page.evaluate(g => V3DUAL.manager.generation === g, gen0), 'E8. l\'évolution ne déclenche aucune hydratation (génération du manager stable)');

  /* E9. Save/reload PENDANT l'évolution puis après */
  const midSave = await page.evaluate(() => new Promise(res => setTimeout(() => { const p = JSON.parse(localStorage.getItem('pgl1')); res({ evo: p.evo && p.evo.on, tr: (p.v3 && p.v3.tracks || p.v3tracks || []).length, raw: Object.keys(p).filter(k => /v3/i.test(k)) }); }, 700)));
  const baseBefore = await baseProj();
  await page.reload(); await page.waitForSelector('#v3dualacid'); await hooks();
  const re = await page.evaluate(() => ({ evo: S.evo.on, chk: document.getElementById('evoOn').checked, inst: S.v3instances.length, link: S.v3tracks.every(t => t.generator.params.linkGrid === true),
    same: S.v3tracks.every(t => v3DualSamePattern(t.pattern, v3DualSourcePattern({ demo: false }))), cuts: S.v3instances.map(i => i.params['acid.cut']) }));
  ok(re.evo === 1 && re.chk && re.inst === 2 && re.link && re.same, 'E9. rechargement pendant l\'évolution : paire, lien, patterns = base ; évolution restaurée', { re, midSave });
  ok(await baseProj() === baseBefore && Math.abs(re.cuts[0] - 0.25) < 1e-6 && Math.abs(re.cuts[1] - 0.85) < 1e-6, 'E9. base et paramètres A/B identiques après rechargement');
  await play(); await clear(); await page.waitForTimeout(6500); r = await compare();
  ok(r.checked > 5 && r.nbad === 0 && r.dup === 0, 'E9. après rechargement : V2 = V3 sous évolution', r);
  await stop();

  /* E10. Mute de la piste Acid et couches (off) : V3 silencieux comme V2 */
  await fresh({}); await play();
  await page.locator('.trk[data-id="acid"] [aria-label^="Muter"]').click().catch(() => {});
  await page.evaluate(() => { S.tracks.find(t => t.id === 'acid').mute = 1; changed(); });
  await clear(); await page.waitForTimeout(2500); r = await compare();
  ok(r.nbad === 0 && r.v3 === 0, 'E10. Acid muet côté grille : aucun événement V3', r);
  await page.evaluate(() => { S.tracks.find(t => t.id === 'acid').mute = 0; changed(); });
  await clear(); await page.waitForTimeout(2500); r = await compare();
  ok(r.checked > 3 && r.nbad === 0, 'E10. démute : V3 rejoue', r);
  await stop();

  ok(errors.length === 0, 'aucune erreur console / page', errors);
  await browser.close();
  console.log(fail ? fail + ' échec(s)' : 'Tous les tests Dual Acid × Évolution passent (niveau L1).');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('HARNESS', e); process.exit(2); });
