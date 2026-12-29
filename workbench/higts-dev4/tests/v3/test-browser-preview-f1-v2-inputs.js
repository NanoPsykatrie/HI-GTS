#!/usr/bin/env node
'use strict';
/* F1/H2 — en mode V2 (sélecteur réel #i5snd), les pads GTS et les événements MIDI Note-On/Note-Off
   ne doivent créer ni déclencher de voix GTS. Les CC de réglage GTS restent autorisés (H2) mais ne
   produisent aucune voix et ne touchent pas l'état FX V2. En GTS, les mêmes entrées fonctionnent. */
const { chromium } = require('playwright');
const path = require('path');
let pass = 0, fail = 0;
const ok = (v, label) => { if (v) { pass++; console.log('ok     ' + label); } else { fail++; console.error('ÉCHEC  ' + label); } };
const URL = 'file://' + path.resolve(__dirname, '../..', 'index.html');
const near = (a, b) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-6;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const neutralPfx = p => near(p.cut, 0.5) && near(p.res, 0.55) && near(p.dly, 0.25) && near(p.vol, 0.8);
const fxIs = (s, cut, res, dly, vol) => near(s.fx.cut, cut) && near(s.fx.res, res) && near(s.fx.dly, dly) && near(s.fx.vol, vol) &&
  near(s.fx.bus, vol) && near(s.fx.dlySend, dly);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(URL);
  await page.waitForSelector('#i5panel');
  await page.waitForSelector('#v3dualacid');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('#i5panel');
  await page.waitForSelector('#v3dualacid');

  const flow = await page.evaluate(() => {
    const setMode = mode => { const sel = $('i5snd'); sel.value = mode; sel.dispatchEvent(new Event('change', { bubbles: true })); };
    const setSlider = (id, v) => { const el = $(id); el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); };
    const lsObj = () => JSON.parse(localStorage.getItem(I5_SND_KEY) || '{}');
    const snap = () => ({
      snd: I5.snd, storedSnd: lsObj().snd || null,
      storedParams: Object.assign({}, lsObj().params || {}),
      fx: { cut: fx.cut, res: fx.res, dly: fx.dly, vol: fx.vol, bus: bus.gain.value, dlySend: dlySend.gain.value },
      pfx: { cut: I5.previewFx.cut, res: I5.previewFx.res, dly: I5.previewFx.dly, vol: I5.previewFx.vol },
      sliders: [$('cut').value, $('res').value, $('dly').value, $('vol').value],
      i5params: Object.assign({}, I5.params),
      descriptors: JSON.stringify(S.v3instances || []),
      hasEngine: !!I5.eng,
      winners: Array.from(V3DUAL.previewWinners)
    });

    // Espion sur la vraie fabrique de moteur GTS : créations et appels observables.
    const realCreate = GTS3.synth.create;
    const spy = { creates: 0, calls: [] };
    GTS3.synth.create = function (...args) {
      const eng = realCreate.apply(this, args);
      spy.creates++;
      ['trigger', 'noteOn', 'noteOff', 'cc', 'pitchBend', 'allNotesOff'].forEach(name => {
        const orig = eng[name].bind(eng);
        eng[name] = function (...a) { spy.calls.push({ name, args: a.slice(0, 4) }); return orig(...a); };
      });
      return eng;
    };
    const resetCalls = () => { spy.calls.length = 0; };
    const callNames = () => spy.calls.map(c => c.name);

    if (!ac) initAudio();
    internal = true;
    I5.inst.enabled = true; I5.inst.input = 'dsd-f1'; I5.inst.map[1] = 'acid'; I5.inst.map[2] = 'lead';
    I5.inst.accentVel = 100; I5.inst.takeover = true;

    // 1) Mode V2 par le véritable sélecteur, avec un état FX V2 distinct.
    setMode('v2');
    setSlider('cut', 66); setSlider('res', 40); setSlider('dly', 62); setSlider('vol', 35);
    const v2Base = snap();

    const padButton = label => [...document.querySelectorAll('#i5panel button')].find(b => b.textContent.trim() === label);
    const padAcid = padButton('Acid La2');
    if (!padAcid) throw new Error('pad GTS Acid La2 introuvable');

    // 2) Clic sur un pad GTS en V2.
    spy.creates = 0; resetCalls();
    padAcid.click();
    const afterPadV2 = { snap: snap(), creates: spy.creates, calls: callNames() };

    // 3) Note-On MIDI GTS en V2.
    spy.creates = 0; resetCalls();
    i5OnMidi('dsd-f1', [0x90, 60, 100]);
    const afterNoteOnV2 = { snap: snap(), creates: spy.creates, calls: callNames() };

    // 4) Note-Off MIDI en V2 (0x80 et Note-On vélocité 0).
    spy.creates = 0; resetCalls();
    i5OnMidi('dsd-f1', [0x80, 60, 0]);
    i5OnMidi('dsd-f1', [0x90, 60, 0]);
    const afterNoteOffV2 = { snap: snap(), creates: spy.creates, calls: callNames() };

    // 5) CC MIDI en V2 : réglage GTS persistant autorisé par H2, sans voix ni contamination V2.
    spy.creates = 0; resetCalls();
    const beforeCC = snap();
    i5OnMidi('dsd-f1', [0xB0, 74, 100]);
    const afterCCV2 = {
      snap: snap(), before: beforeCC, creates: spy.creates, calls: callNames(),
      engCut: I5.eng ? I5.eng.getParam('acid.cut') : null,
      engPreview: I5.eng ? [I5.eng.getPreviewParam('acid.cut'), I5.eng.getPreviewParam('acid.res'), I5.eng.getPreviewParam('lead.dly')] : null
    };

    // 6) Retour en GTS par le sélecteur réel : les mêmes événements fonctionnent normalement.
    setMode('gts');
    const gtsBase = snap();

    resetCalls();
    padAcid.click();
    const gtsPad = {
      calls: callNames(),
      triggeredIds: spy.calls.filter(c => c.name === 'trigger').map(c => c.args[0] && c.args[0].id),
      acidNodes: !!(I5.eng && I5.eng._acidNodes())
    };

    resetCalls();
    i5OnMidi('dsd-f1', [0x90, 60, 100]);
    i5OnMidi('dsd-f1', [0x80, 60, 0]);
    const gtsMidi = {
      calls: callNames(),
      noteOns: spy.calls.filter(c => c.name === 'noteOn').map(c => [c.args[0], c.args[1], c.args[2]]),
      noteOffs: spy.calls.filter(c => c.name === 'noteOff').map(c => [c.args[0], c.args[1]]),
      acidNodes: !!(I5.eng && I5.eng._acidNodes())
    };

    resetCalls();
    const resBeforeCC = I5.eng.getParam('acid.res');
    i5OnMidi('dsd-f1', [0xB0, 71, 64]);
    const gtsCC = {
      calls: callNames(), resBefore: resBeforeCC, resAfter: I5.eng.getParam('acid.res'), i5res: I5.params['acid.res'],
      engPreview: [I5.eng.getPreviewParam('acid.cut'), I5.eng.getPreviewParam('acid.res'), I5.eng.getPreviewParam('lead.dly')]
    };

    // 7) Retour en V2 : pads et MIDI Note-On/Note-Off GTS restent sans voix ; le moteur V2 répond encore.
    setMode('v2');
    spy.creates = 0; resetCalls();
    padAcid.click();
    i5OnMidi('dsd-f1', [0x90, 62, 90]);
    i5OnMidi('dsd-f1', [0x80, 62, 0]);
    const afterReturnV2 = { snap: snap(), creates: spy.creates, calls: callNames() };

    let oscCreated = 0;
    const origOsc = ac.createOscillator.bind(ac);
    ac.createOscillator = function () { oscCreated++; return origOsc(); };
    resetCalls();
    voice({ id: 'kick', vel: 100, dur: 1, n: 0 }, ac.currentTime + 0.02, stepSec(S.bpm));
    ac.createOscillator = origOsc;
    const v2Voice = { oscCreated, calls: callNames(), snd: I5.snd };

    return { v2Base, afterPadV2, afterNoteOnV2, afterNoteOffV2, afterCCV2, gtsBase, gtsPad, gtsMidi, gtsCC, afterReturnV2, v2Voice };
  });

  const v2Base = flow.v2Base;
  ok(v2Base.snd === 'v2' && v2Base.storedSnd === 'v2' && fxIs(v2Base, 0.66, 0.40, 0.62, 0.35) &&
      v2Base.sliders.join(',') === '66,40,62,35' && neutralPfx(v2Base.pfx),
    'F1 préconditions : mode V2 actif par le sélecteur réel, état FX V2 (0,66/0,40/0,62/0,35) et previewFx neutre');

  ok(flow.afterPadV2.creates === 0 && flow.afterPadV2.calls.length === 0 && flow.afterPadV2.snap.hasEngine === false &&
      same(flow.afterPadV2.snap, v2Base),
    'F1-1 : clic sur un pad GTS en V2 — aucune création de moteur GTS, aucun trigger, aucun état modifié');

  ok(flow.afterNoteOnV2.creates === 0 && flow.afterNoteOnV2.calls.length === 0 && flow.afterNoteOnV2.snap.hasEngine === false &&
      same(flow.afterNoteOnV2.snap, v2Base),
    'F1-2 : Note-On MIDI GTS en V2 — aucune création de moteur GTS, aucune voix, aucun état modifié');

  ok(flow.afterNoteOffV2.creates === 0 && flow.afterNoteOffV2.calls.length === 0 && flow.afterNoteOffV2.snap.hasEngine === false &&
      same(flow.afterNoteOffV2.snap, v2Base),
    'F1-3 : Note-Off MIDI GTS en V2 (0x80 et 0x90 v=0) — aucun appel, aucune erreur, aucun état incohérent');

  const cc = flow.afterCCV2;
  ok(cc.calls.length === 1 && cc.calls[0] === 'cc' && cc.creates === 1 &&
      near(cc.snap.i5params['acid.cut'], cc.engCut) && cc.snap.i5params['acid.cut'] !== v2Base.i5params['acid.cut'] &&
      near(cc.snap.storedParams['acid.cut'], cc.engCut) && cc.snap.storedSnd === 'v2' && cc.snap.snd === 'v2',
    'F1-4 : CC GTS (cut, CC 74) en V2 — réglage persistant GTS autorisé par H2 (P, I5.params, stockage), aucune voix');
  ok(fxIs(cc.snap, 0.66, 0.40, 0.62, 0.35) && same(cc.snap.fx, cc.before.fx) && same(cc.snap.pfx, cc.before.pfx) &&
      same(cc.snap.sliders, cc.before.sliders) && same(cc.snap.descriptors, cc.before.descriptors) &&
      cc.snap.winners.length === 0 && cc.snap.i5params['acid.res'] === cc.before.i5params['acid.res'] &&
      cc.snap.storedParams['acid.res'] === cc.before.storedParams['acid.res'] &&
      cc.engPreview.every(v => v === undefined),
    'F1-5 : le CC en V2 ne modifie ni fx/bus V2, ni previewFx, ni sliders, ni Dual, et ne crée aucun overlay');

  const g = flow.gtsBase;
  ok(g.snd === 'gts' && g.storedSnd === 'gts' && fxIs(g, 0.66, 0.40, 0.62, 0.35) && neutralPfx(g.pfx) &&
      g.sliders.join(',') === '50,55,25,80' && g.hasEngine === true,
    'F1 préconditions GTS : retour par le sélecteur réel, fx V2 conservé, sliders GTS au neutre');

  ok(flow.gtsPad.calls.length === 1 && flow.gtsPad.calls[0] === 'trigger' &&
      flow.gtsPad.triggeredIds.length === 1 && flow.gtsPad.triggeredIds[0] === 'acid' && flow.gtsPad.acidNodes,
    'F1-6 : en GTS, le clic sur le pad Acid déclenche toujours le moteur GTS (trigger + voix Acid réelle)');

  ok(flow.gtsMidi.calls.length === 2 && flow.gtsMidi.calls[0] === 'noteOn' && flow.gtsMidi.calls[1] === 'noteOff' &&
      flow.gtsMidi.noteOns.length === 1 && flow.gtsMidi.noteOns[0][0] === 'acid' && flow.gtsMidi.noteOns[0][1] === 60 &&
      flow.gtsMidi.noteOffs.length === 1 && flow.gtsMidi.noteOffs[0][0] === 'acid' && flow.gtsMidi.noteOffs[0][1] === 60 &&
      flow.gtsMidi.acidNodes,
    'F1-7 : en GTS, Note-On puis Note-Off MIDI pilotent toujours le moteur GTS (noteOn acid 60, noteOff acid 60)');

  ok(flow.gtsCC.calls.length === 1 && flow.gtsCC.calls[0] === 'cc' && flow.gtsCC.resAfter !== flow.gtsCC.resBefore &&
      near(flow.gtsCC.resAfter, flow.gtsCC.i5res) && flow.gtsCC.engPreview.every(v => v === undefined) &&
      fxIs(g, 0.66, 0.40, 0.62, 0.35) && neutralPfx(g.pfx),
    'F1-8 : en GTS, un CC (res, CC 71) modifie toujours P et I5.params sans toucher fx V2 ni créer d’overlay');

  const r = flow.afterReturnV2;
  ok(r.snap.snd === 'v2' && r.snap.storedSnd === 'v2' && r.creates === 0 && r.calls.length === 0 &&
      r.snap.hasEngine === true && fxIs(r.snap, 0.66, 0.40, 0.62, 0.35) && neutralPfx(r.snap.pfx) &&
      r.snap.sliders.join(',') === '66,40,62,35' && same(r.snap.descriptors, v2Base.descriptors) &&
      r.snap.winners.length === 0,
    'F1-9 : de retour en V2, pad et MIDI Note-On/Note-Off GTS ne déclenchent toujours aucune voix ni ne modifient l’état');

  ok(flow.v2Voice.oscCreated >= 1 && flow.v2Voice.calls.length === 0 && flow.v2Voice.snd === 'v2',
    'F1-10 : le moteur V2 reste opérationnel (une voix V2 crée réellement un oscillateur, sans appel GTS)');

  ok(errors.length === 0, 'aucune erreur JavaScript' + (errors.length ? ' : ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(fail ? fail + ' échec(s) sur ' + (pass + fail) : 'tout est vert (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERREUR navigateur F1 isolation entrées V2 : ' + (e.stack || e)); process.exit(2); });
