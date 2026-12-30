#!/usr/bin/env node
'use strict';
/* P0-D1 — isolation V2 / MIDI13 côté runtime Dual Acid (ui7).
   Les instances Acid canoniques (acid_1 / acid_2) ne jouent que si S.midi13.mode === 'midi13'.
   Chromium headless, ports MIDI factices : niveau L1. Ne prouve ni son audible (L3) ni matériel (L4). */
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../..', 'index.html');
let pass = 0, fail = 0;
const ok = (v, label) => { if (v) { pass++; console.log('ok     ' + label); } else { fail++; console.error('ÉCHEC  ' + label); } };
const wait = ms => new Promise(r => setTimeout(r, ms));

async function open(browser, ctx) {
  const page = await (ctx || await browser.newContext()).newPage();
  page.errs = []; page.on('pageerror', e => page.errs.push(String(e)));
  await page.goto(URL);
  await page.waitForSelector('#i5midi13-init');
  // Espion : tous les moteurs GTS Synth (legacy I5.eng et instances) journalisent leurs trigger / allNotesOff.
  await page.evaluate(() => {
    window.__T = []; window.__off = new Map(); window.__engines = [];
    const create = GTS3.synth.create;
    GTS3.synth.create = function () {
      const e = create.apply(this, arguments); window.__engines.push(e);
      const t = e.trigger.bind(e); e.trigger = (ev, w, sd) => { window.__T.push({ eng: e === I5.eng ? 'legacy' : 'inst', id: ev.id, roleId: ev.roleId || null, when: w }); return t(ev, w, sd); };
      const o = e.allNotesOff && e.allNotesOff.bind(e);
      if (o) e.allNotesOff = (...a) => { window.__off.set(e, (window.__off.get(e) || 0) + 1); return o(...a); };
      return e;
    };
    window.__port = { A: [], B: [] };
    window.__connectPorts = () => ['A', 'B'].forEach(n => V4.q.setPort('P' + n, { id: 'P' + n, name: 'P' + n, caps: { clock: true, transport: true, cc: true, note: true }, send: b => window.__port[n].push(Array.from(b)) }));
  });
  return page;
}
// V2 : piste Acid historique active, autres pistes V2 par défaut.
const v2Acid = page => page.evaluate(() => { const a = S.tracks.find(t => t.id === 'acid'); a.steps.forEach((s, i) => { s.on = i % 2 === 0; s.v = 105; s.l = 1; s.p = 100; }); changed(); });
// MIDI13 : 13 pistes, deux Acid liés à deux instances, seuls acid_1/acid_2 actifs.
async function linkPair(page, { hold = false } = {}) {
  await page.click('#i5m13-mode-midi13'); await page.click('#i5midi13-init'); await page.waitForSelector('#v3dualacid');
  await page.locator('#v3dualacid button').filter({ hasText: 'Créer / lier les deux Acid indépendants' }).click();
  await page.evaluate(hold => {
    initAudio(); I5.snd = 'gts'; S.bpm = 140; window.__connectPorts();
    S.v3tracks.forEach(t => {
      const on = ['acid_1', 'acid_2'].includes(t.roleId); t.enabled = on; t.mixer.mute = false; t.mixer.solo = false;
      t.pattern.steps.forEach(s => { s.on = on; if (on) { s.note = t.roleId === 'acid_2' ? 52 : 45; s.velocity = 105; s.probability = 100; s.ratchet = 1; s.offset = 0; s.duration = hold ? 12 : 1; } });
      if (on) { t.midi.enabled = true; t.midi.port = t.roleId === 'acid_1' ? 'PA' : 'PB'; t.midi.channel = t.roleId === 'acid_1' ? 1 : 2; }
    });
    V3DUAL.dirty = true; changed();
  }, hold);
}
const stats = (page, since = 0) => page.evaluate(since => {
  const T = window.__T.slice(since);
  const c = f => T.filter(f).length;
  const dup = new Set(); let dupes = 0;
  T.filter(e => e.roleId === 'acid_1' || e.roleId === 'acid_2').forEach(e => { const k = e.roleId + '@' + e.when.toFixed(4); if (dup.has(k)) dupes++; dup.add(k); });
  return { n: window.__T.length, a1: c(e => e.eng === 'inst' && e.roleId === 'acid_1'), a2: c(e => e.eng === 'inst' && e.roleId === 'acid_2'),
    canonLegacy: c(e => e.eng === 'legacy' && (e.roleId === 'acid_1' || e.roleId === 'acid_2')),
    v2acid: c(e => e.eng === 'legacy' && e.id === 'acid' && e.roleId === 'acid'), instAcid: c(e => e.eng === 'inst' && e.roleId === 'acid'),
    dupes, hosts: V3DUAL.manager && V3DUAL.manager.current ? V3DUAL.manager.list().length : 0 };
}, since);
const midiCount = page => page.evaluate(() => { const f = (p, hi) => window.__port[p].filter(b => (b[0] & 0xf0) === hi).length; return { aOn: f('A', 0x90), aOff: f('A', 0x80), bOn: f('B', 0x90), bOff: f('B', 0x80) }; });

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

  // 1. V2, zéro instance : comportement historique intact
  { const page = await open(browser); await v2Acid(page);
    await page.evaluate(() => { initAudio(); I5.snd = 'gts'; startPlay(); }); await wait(1600);
    const s = await stats(page);
    ok(s.v2acid > 0 && s.a1 === 0 && s.a2 === 0 && s.canonLegacy === 0 && s.hosts === 0, '1. V2 sans instance : Acid V2 joue (' + s.v2acid + '), aucun Acid canonique');
    await page.evaluate(() => stopPlay()); await page.close(); }

  // 2/3. V2 avec deux instances dormantes : zéro trigger canonique, Acid V2 joue, aucun MIDI13
  { const page = await open(browser); await linkPair(page);
    await v2Acid(page); await page.click('#i5m13-mode-v2');
    const st = await page.evaluate(() => ({ mode: S.midi13.mode, tracks: S.v3tracks.length, inst: S.v3instances.length }));
    await page.evaluate(() => { startPlay(); }); await wait(1800);
    const s = await stats(page), m = await midiCount(page);
    ok(st.mode === 'v2' && st.tracks === 13 && st.inst === 2, '2. mode V2 : 13 pistes et 2 descripteurs conservés (' + JSON.stringify(st) + ')');
    ok(s.a1 === 0 && s.a2 === 0 && s.hosts === 0, '2. V2 + 2 instances dormantes : zéro trigger canonique, zéro hôte actif (a1=' + s.a1 + ' a2=' + s.a2 + ' hôtes=' + s.hosts + ')');
    ok(s.v2acid > 0, '3. V2 + Acid V2 actif : l\'Acid V2 historique joue (' + s.v2acid + ' triggers)');
    ok(m.aOn + m.aOff + m.bOn + m.bOff === 0, '2. V2 : aucun message MIDI13 sur les ports canoniques');
    await page.evaluate(() => stopPlay());

    // 6. V2 -> MIDI13 : reprise sans doublon
    await page.click('#i5m13-mode-midi13');
    const before = (await stats(page)).n;
    await page.click('#i5midi13-start');
    await page.waitForFunction(() => V3DUAL.ready && V3DUAL.manager.list().length === 2, null, { timeout: 8000 }).catch(() => {});
    await wait(1500);
    const r = await stats(page, before);
    ok(r.hosts === 2 && r.a1 > 0 && r.a2 > 0, '6. V2 → MIDI13 : les deux instances reprennent (a1=' + r.a1 + ' a2=' + r.a2 + ')');
    ok(r.canonLegacy === 0 && r.dupes === 0 && r.v2acid === 0, '6. V2 → MIDI13 : sans doublon (legacy canonique=' + r.canonLegacy + ', doublons=' + r.dupes + ', Acid V2=' + r.v2acid + ')');
    await page.click('#i5midi13-stop'); await page.close(); }

  // 4. MIDI13 avec deux instances : jeu indépendant ; 5. MIDI13 -> V2 pendant une note tenue
  { const page = await open(browser); await linkPair(page, { hold: true });
    await page.click('#i5midi13-start');
    await page.waitForFunction(() => V3DUAL.ready && V3DUAL.manager.list().length === 2, null, { timeout: 8000 });
    await wait(1200);
    const s = await stats(page), m = await midiCount(page);
    ok(s.a1 > 0 && s.a2 > 0 && s.canonLegacy === 0 && s.dupes === 0, '4. MIDI13 : les deux Acid jouent chacun sur leur instance (a1=' + s.a1 + ' a2=' + s.a2 + ', doublons=' + s.dupes + ')');
    ok(m.aOn > 0 && m.bOn > 0, '4. MIDI13 : sorties MIDI individuelles actives (PA=' + m.aOn + ' PB=' + m.bOn + ')');
    // analyseurs sur les sorties d'instance, note tenue en cours
    await page.evaluate(() => {
      window.__an = V3DUAL.manager.list().map(h => { const a = ac.createAnalyser(); a.fftSize = 2048; V3DUAL.manager.get(h.instanceId).gainNode.connect(a); return a; });
      window.__held = V3DUAL.manager.list().map(h => V3DUAL.manager.get(h.instanceId).engine);
      window.__rms = () => window.__an.map(a => { const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((x, v) => x + v * v, 0) / d.length); });
    });
    await wait(250);
    const live = await page.evaluate(async () => { const peak = window.__an.map(() => 0); for (let i = 0; i < 25; i++) { window.__rms().forEach((v, k) => { peak[k] = Math.max(peak[k], v); }); await new Promise(r => setTimeout(r, 20)); } return peak; });
    await page.click('#i5m13-mode-v2');                     // setMode : stopPlay puis mode V2
    await wait(900);
    const after = await page.evaluate(() => ({ rms: window.__rms(), playing, hosts: V3DUAL.manager && V3DUAL.manager.current ? V3DUAL.manager.list().length : 0,
      panic: window.__held.map(e => window.__off.get(e) || 0), disposed: window.__held.map(e => !!e.disposed), tracks: S.v3tracks.length, inst: S.v3instances.map(i => i.instanceId) }));
    const m2 = await midiCount(page);
    ok(live.every(v => v > 1e-4), '5. MIDI13 : signal logiciel présent sur les deux sorties avant bascule (' + live.map(v => v.toExponential(1)).join(' / ') + ')');
    ok(after.rms.every(v => v < 1e-4), '5. MIDI13 → V2 : sorties des instances silencieuses après bascule (' + after.rms.map(v => v.toExponential(1)).join(' / ') + ')');
    ok(after.panic.every(n => n > 0) || after.disposed.every(Boolean), '5. MIDI13 → V2 : AllNotesOff ou libération de chaque moteur (panic=' + after.panic + ' disposed=' + after.disposed + ')');
    ok(after.hosts === 0, '5. MIDI13 → V2 : runtime canonique neutralisé (hôtes actifs=' + after.hosts + ')');
    ok(m2.aOn === m2.aOff && m2.bOn === m2.bOff, '5. MIDI13 → V2 : aucune note MIDI bloquée (PA on/off=' + m2.aOn + '/' + m2.aOff + ', PB=' + m2.bOn + '/' + m2.bOff + ')');
    ok(after.tracks === 13 && after.inst.length === 2, '5. MIDI13 → V2 : descripteurs et pistes conservés (pistes=' + after.tracks + ', instances=' + after.inst.length + ')');
    // 7. save/reload en V2 : conservés mais dormants
    await wait(300);
    const ctx = page.context(); await page.close();
    const p2 = await open(browser, ctx);
    const rel = await p2.evaluate(() => ({ mode: S.midi13 && S.midi13.mode, tracks: (S.v3tracks || []).length, inst: (S.v3instances || []).map(i => i.instanceId) }));
    await v2Acid(p2); await p2.evaluate(() => { initAudio(); I5.snd = 'gts'; startPlay(); }); await wait(1600);
    const s7 = await stats(p2);
    ok(rel.mode === 'v2' && rel.tracks === 13 && rel.inst.length === 2, '7. reload en V2 : mode v2, 13 pistes et 2 descripteurs conservés (' + JSON.stringify(rel) + ')');
    ok(s7.a1 === 0 && s7.a2 === 0 && s7.hosts === 0 && s7.v2acid > 0, '7. reload en V2 : instances dormantes (a1=' + s7.a1 + ' a2=' + s7.a2 + '), Acid V2 joue (' + s7.v2acid + ')');
    await p2.evaluate(() => stopPlay()); await p2.close(); }

  // 8. Dual Acid historique (rôle 'acid', mode V2 par défaut) : doit continuer à jouer
  { const page = await open(browser);
    await page.locator('#v3dualacid button').filter({ hasText: 'Créer / lier les deux Acid indépendants' }).click();
    await page.evaluate(() => { initAudio(); I5.snd = 'gts'; S.v3tracks.forEach(t => t.pattern.steps.forEach(s => { s.on = true; s.probability = 100; s.ratchet = 1; s.offset = 0; })); V3DUAL.dirty = true; changed(); });
    const mode = await page.evaluate(() => (S.midi13 && S.midi13.mode) || 'v2');
    await page.evaluate(() => { startPlay(); }); await wait(1800);
    const s = await stats(page);
    ok(mode === 'v2' && s.instAcid > 0 && s.hosts === 2, '8. Dual Acid historique en mode V2 : 2 instances jouent (triggers=' + s.instAcid + ', hôtes=' + s.hosts + ')');
    await page.evaluate(() => stopPlay()); await page.close(); }

  await browser.close();
  console.log('Résumé P0-D1 isolation V2/MIDI13 (ui7) : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
  if (fail) process.exit(1);
})().catch(e => { console.error(e.stack || e); process.exit(2); });
