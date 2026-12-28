#!/usr/bin/env node
'use strict';
/* H2 / S12 — isolation stricte V2 / GTS. Mode V2 : les curseurs #cut #res #dly #vol écrivent fx, jamais I5.previewFx,
   aucun overlay GTS/Dual. Mode GTS : overlays volatils, A/B indépendants. Transitions : exceptions locales H1 conservées.
   Niveau de preuve : RUNTIME/INTEGRATION (Chromium headless), pas de mesure audio. */
const { chromium } = require('playwright');
const path = require('path');
let pass = 0, fail = 0;
const ok = (v, label, extra) => { if (v) { pass++; console.log('ok     ' + label); } else { fail++; console.error('ÉCHEC  ' + label + (extra !== undefined ? ' ' + JSON.stringify(extra).slice(0, 400) : '')); } };
const URL = 'file://' + path.resolve(__dirname, '../..', 'index.html');
const near = (a, b) => Math.abs(a - b) < 1e-6;
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(URL); await page.evaluate(() => localStorage.clear()); await page.goto(URL);
  await page.waitForSelector('#i5panel');
  const slide = (id, v) => page.evaluate(([id, v]) => { const el = document.getElementById(id); el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); }, [id, v]);
  const state = () => page.evaluate(() => {
    const g = I5.eng || null, dual = (V3DUAL.manager ? V3DUAL.manager.list() : []).map(h => V3DUAL.manager.get(h.instanceId).engine);
    return {
      fx: { cut: fx.cut, res: fx.res, dly: fx.dly, vol: fx.vol },
      pfx: { cut: I5.previewFx.cut, res: I5.previewFx.res, dly: I5.previewFx.dly, vol: I5.previewFx.vol },
      gtsPrev: g ? ['acid.cut', 'acid.res', 'lead.dly'].map(i => g.getPreviewParam(i)) : null,
      dualPrev: dual.map(e => [e.getPreviewParam('acid.cut'), e.getPreviewParam('acid.res')]),
      gtsStored: g ? [g.getParam('acid.cut'), g.getParam('acid.res'), g.getParam('lead.dly')] : null,
      dualStored: dual.map(e => [e.getParam('acid.cut'), e.getParam('acid.res')]),
      desc: S.v3instances.map(i => [i.params['acid.cut'], i.params['acid.res']]),
      i5params: JSON.stringify(I5.params), ls: JSON.stringify((JSON.parse(localStorage.getItem(I5_SND_KEY) || '{}').params) || {}),   // seul `snd` change légitimement avec le sélecteur ; les paramètres persistés doivent rester identiques
      lsMode: (JSON.parse(localStorage.getItem(I5_SND_KEY) || '{}').snd),
      sliders: ['cut', 'res', 'dly', 'vol'].map(k => $(k).value), busGain: bus ? bus.gain.value : null, prevMaster: I5.previewMaster ? I5.previewMaster.gain.value : null,
      last: JSON.stringify(V3DUAL.previewLast), supp: JSON.stringify([...V3DUAL.previewSuppressed].map(([k, v]) => [k, [...v]])), snd: I5.snd
    };
  });

  /* 1-2. GTS : A persistant 0.91, B persistant 0.32 */
  await page.evaluate(() => {
    I5.snd = 'gts'; if (!ac) initAudio(); i5Panel();
    S.v3instances = []; S.v3tracks = []; v3DualCreatePair(); v3DualHydrate(); i5Engine();
    v3DualCommit(S.v3instances[0].instanceId, 'acid.cut', 0.91); v3DualCommit(S.v3instances[1].instanceId, 'acid.cut', 0.32);
    i5Engine().setParam('acid.cut', 0.4); i5Engine().setParam('acid.res', 0.45);
  });
  await page.waitForTimeout(100);
  /* 3. overlay global 0.73 via le curseur en mode GTS */
  await slide('cut', 73);
  let s0 = await state();
  ok(near(s0.pfx.cut, 0.73) && s0.fx.cut === 0.5, 'S12/GTS : le curseur cut écrit I5.previewFx et pas fx');
  ok(s0.gtsPrev.concat(...s0.dualPrev.map(p => p[0]))[0] === 0.73 && s0.dualPrev.every(p => near(p[0], 0.73)), 'S12/GTS : overlay 0.73 sur GTS et sur les deux Acid');
  ok(near(s0.dualStored[0][0], 0.91) && near(s0.dualStored[1][0], 0.32), 'S12/GTS : valeurs persistantes A=0.91, B=0.32 indépendantes sous overlay');
  const lastGts = s0.last, suppGts = s0.supp;

  /* 4. passage effectif en V2 par le sélecteur de l'interface */
  await page.selectOption('#i5snd', 'v2'); await page.waitForTimeout(100);
  let s1 = await state();
  ok(s1.snd === 'v2' && s1.gtsPrev.every(x => x === undefined) && s1.dualPrev.every(p => p[0] === undefined && p[1] === undefined), 'S12/transition GTS→V2 : tous les overlays GTS et Dual sont retirés des moteurs');
  ok(near(s1.pfx.cut, 0.73), 'S12/transition GTS→V2 : I5.previewFx conservé (modèle, pas de remise à zéro)');
  ok(JSON.stringify(s1.gtsStored) === JSON.stringify(s0.gtsStored) && JSON.stringify(s1.dualStored) === JSON.stringify(s0.dualStored) && s1.i5params === s0.i5params && s1.ls === s0.ls, 'S12/transition GTS→V2 : valeurs persistantes et stockage inchangés');
  ok(s1.last === lastGts && s1.supp === suppGts, 'S12/transition GTS→V2 : previewLast et exceptions locales H1 non réinitialisés');
  ok(s1.sliders[0] === '50' && s1.sliders[3] === '80', 'S12/transition GTS→V2 : les curseurs affichent l’état FX V2 (fx)');
  const prevMasterBefore = s1.prevMaster;

  /* 5-9. contrôles V2 */
  await slide('cut', 20); await slide('res', 80); await slide('dly', 60); await slide('vol', 30);
  const s2 = await state();
  ok(near(s2.fx.cut, 0.2) && near(s2.fx.res, 0.8) && near(s2.fx.dly, 0.6) && near(s2.fx.vol, 0.3), 'S12/V2 : cut, res, dly et vol écrivent l’état FX V2 (fx)');
  ok(near(s2.pfx.cut, 0.73) && s2.pfx.res === s1.pfx.res && s2.pfx.dly === s1.pfx.dly && s2.pfx.vol === s1.pfx.vol, 'S12/V2 : I5.previewFx reste strictement inchangé');
  ok(s2.gtsPrev.every(x => x === undefined) && s2.dualPrev.every(p => p[0] === undefined && p[1] === undefined), 'S12/V2 : aucun overlay GTS/Dual appliqué');
  ok(near(s2.busGain, 0.3), 'S12/V2 : le volume V2 pilote bien le bus historique');
  ok(s2.prevMaster === prevMasterBefore, 'S12/V2 : le master de preview GTS n’est pas touché');
  ok(JSON.stringify(s2.gtsStored) === JSON.stringify(s0.gtsStored) && JSON.stringify(s2.dualStored) === JSON.stringify(s0.dualStored) && s2.i5params === s0.i5params && s2.ls === s0.ls && JSON.stringify(s2.desc) === JSON.stringify(s1.desc), 'S12/V2 : aucune valeur persistante GTS/Dual modifiée par les contrôles V2');
  const direct = await page.evaluate(() => ({ r: v3DualApplyPreviewFx(), prev: V3DUAL.manager.list().map(h => V3DUAL.manager.get(h.instanceId).engine.getPreviewParam('acid.cut')) }));
  ok(direct.r === false && direct.prev.every(x => x === undefined), 'S12/V2 : v3DualApplyPreviewFx() n’agit pas');
  await page.evaluate(() => { for (let i = 0; i < 5; i++) syncFx(); v3DualHydrate(); i5ApplyPreviewOverlays(); });
  const s3 = await state();
  ok(s3.gtsPrev.every(x => x === undefined) && s3.dualPrev.every(p => p[0] === undefined), 'S12/V2 : syncFx répété, hydrate Dual et i5ApplyPreviewOverlays direct n’appliquent aucun overlay');
  await page.evaluate(() => { i5Engine().setParam('acid.res', 0.5); });
  const s4 = await state();
  ok(s4.sliders[1] === '80' && near(s4.fx.res, 0.8) && s4.gtsPrev.every(x => x === undefined), 'S12/V2 : une écriture persistante GTS ne perturbe ni le curseur V2 ni les overlays');
  await page.evaluate(() => { i5Engine().setParam('acid.res', 0.45); });

  /* 10-13. retour en GTS */
  await page.selectOption('#i5snd', 'gts'); await page.waitForTimeout(100);
  const s5 = await state();
  ok(s5.snd === 'gts' && near(s5.gtsPrev[0], 0.73) && s5.dualPrev.every(p => near(p[0], 0.73)), 'S12/transition V2→GTS : la macro GTS légitime (0.73) est réappliquée à GTS et aux deux Acid');
  ok(near(s5.fx.cut, 0.2) && near(s5.fx.res, 0.8) && near(s5.fx.vol, 0.3), 'S12/transition V2→GTS : l’état FX V2 est resté intact');
  ok(near(s5.dualStored[0][0], 0.91) && near(s5.dualStored[1][0], 0.32) && JSON.stringify(s5.desc) === JSON.stringify(s0.desc), 'S12/GTS : valeurs persistantes A/B correctes et indépendantes après aller-retour');
  ok(s5.sliders[0] === '73' && s5.sliders[1] === String(Math.round(s0.pfx.res * 100)), 'S12/transition V2→GTS : les curseurs affichent de nouveau les macros GTS');
  ok(s5.dualPrev.every(p => p[1] === undefined), 'S12/GTS : aucun overlay parasite sur la résonance');

  /* H1 préservé : exception locale sur A, aller-retour V2/GTS, A ne doit pas être réactivé */
  await page.evaluate(() => { v3DualCommit(S.v3instances[0].instanceId, 'acid.cut', 0.91); });
  const h0 = await state();
  ok(h0.dualPrev[0][0] === undefined && near(h0.dualPrev[1][0], 0.73) && near(h0.gtsPrev[0], 0.73), 'H1 : écriture persistante sur A efface seulement l’overlay de A');
  await page.selectOption('#i5snd', 'v2'); await page.waitForTimeout(50);
  const mid = await state();
  await slide('cut', 35);
  await page.selectOption('#i5snd', 'gts'); await page.waitForTimeout(100);
  await page.evaluate(() => { syncFx(); syncFx(); });
  const h1 = await state();
  ok(h1.dualPrev[0][0] === undefined && near(h1.dualPrev[1][0], 0.73) && near(h1.gtsPrev[0], 0.73), 'H1 : après V2→GTS l’overlay effacé localement sur A n’est pas réactivé ; B et GTS restent sous aperçu');
  ok(h1.supp === h0.supp && mid.supp === h0.supp && mid.last === h0.last, 'H1 : exceptions locales et previewLast identiques à travers la transition');
  ok(near(h1.fx.cut, 0.35), 'H1/V2 : le geste V2 pendant l’absence de GTS est resté dans fx');
  /* geste global explicite en GTS : réactive A */
  await slide('cut', 41);
  const h2 = await state();
  ok(near(h2.dualPrev[0][0], 0.41) && near(h2.dualPrev[1][0], 0.41) && near(h2.gtsPrev[0], 0.41), 'H1 : un nouveau geste global explicite en GTS réapplique l’aperçu à A, B et GTS');

  ok(errors.length === 0, 'aucune erreur JavaScript' + (errors.length ? ' : ' + errors.join(' | ') : ''));
  try { if (V3DUAL.manager) V3DUAL.manager.dispose(); } catch (e) {}
  await browser.close();
  console.log(fail ? fail + ' échec(s) sur ' + (pass + fail) : 'tout est vert (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERREUR navigateur H2 : ' + (e.stack || e)); process.exit(2); });
