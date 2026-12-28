#!/usr/bin/env node
'use strict';
/* F1 P1 : les entrées réservées au moteur GTS ne doivent pas l'instancier ni le piloter en V2. */
const { chromium } = require('playwright');
const path = require('path');
let pass = 0, fail = 0;
const ok = (v, label) => { if (v) { pass++; console.log('ok     ' + label); } else { fail++; console.error('ÉCHEC  ' + label); } };
const URL = 'file://' + path.resolve(__dirname, '../..', 'index.html');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(URL);
  await page.waitForSelector('#i5snd');
  const v2 = await page.evaluate(() => {
    const mode = document.querySelector('#i5snd');
    mode.value = 'v2'; mode.dispatchEvent(new Event('change', { bubbles: true }));
    I5.eng = null;
    I5.inst.enabled = true; I5.inst.input = 'F1-test'; I5.inst.map = { 1: 'acid' };
    const before = JSON.stringify(I5.params);
    const fxBefore = { ...fx };
    const previewBefore = { ...I5.previewFx };
    const kick = [...document.querySelectorAll('#i5panel button')].find(b => b.textContent.trim() === 'Kick');
    if (!kick) throw new Error('Pad Kick introuvable');
    kick.click();
    const afterPad = !!I5.eng;
    i5OnMidi('F1-test', [0x90, 60, 100]);
    const afterOn = !!I5.eng;
    i5OnMidi('F1-test', [0x80, 60, 0]);
    const afterOff = !!I5.eng;
    i5OnMidi('F1-test', [0xB0, I5.inst.ccMap.cut, 100]);
    const afterCc = !!I5.eng;
    return {
      afterPad, afterOn, afterOff, afterCc,
      paramsUnchanged: before === JSON.stringify(I5.params),
      fxUnchanged: JSON.stringify(fxBefore) === JSON.stringify(fx),
      previewUnchanged: JSON.stringify(previewBefore) === JSON.stringify(I5.previewFx),
      logHasEvents: I5.log.length >= 3
    };
  });
  ok(!v2.afterPad, 'A : clic réel sur le pad GTS en V2 ne crée aucun moteur GTS');
  ok(!v2.afterOn, 'B : Note-On instrument GTS en V2 ne crée aucune voix et aucun moteur');
  ok(!v2.afterOff, 'C : Note-Off en V2 est ignoré sans erreur ni état moteur');
  ok(!v2.afterCc, 'D : CC GTS en V2 ne crée pas de moteur et ne modifie pas les paramètres');
  ok(v2.paramsUnchanged && v2.fxUnchanged && v2.previewUnchanged, 'F : les paramètres GTS, fx V2 et previews restent inchangés');
  ok(v2.logHasEvents, 'les messages MIDI bloqués restent visibles dans le moniteur');

  const gts = await page.evaluate(() => {
    const mode = document.querySelector('#i5snd');
    mode.value = 'gts'; mode.dispatchEvent(new Event('change', { bubbles: true }));
    I5.inst.enabled = true; I5.inst.input = 'F1-test'; I5.inst.map = { 1: 'acid' };
    const engine = i5Engine();
    const calls = { trigger: 0, on: 0, off: 0, cc: 0 };
    const trigger = engine.trigger.bind(engine), noteOn = engine.noteOn.bind(engine), noteOff = engine.noteOff.bind(engine), cc = engine.cc.bind(engine);
    engine.trigger = (...a) => { calls.trigger++; return trigger(...a); };
    engine.noteOn = (...a) => { calls.on++; return noteOn(...a); };
    engine.noteOff = (...a) => { calls.off++; return noteOff(...a); };
    engine.cc = (...a) => { calls.cc++; return cc(...a); };
    const kick = [...document.querySelectorAll('#i5panel button')].find(b => b.textContent.trim() === 'Kick');
    kick.click();
    i5OnMidi('F1-test', [0x90, 60, 100]);
    i5OnMidi('F1-test', [0x80, 60, 0]);
    i5OnMidi('F1-test', [0xB0, I5.inst.ccMap.cut, 100]);
    return { calls, mode: I5.snd };
  });
  ok(gts.mode === 'gts' && gts.calls.trigger > 0, 'E : les pads GTS déclenchent toujours le moteur en mode GTS');
  ok(gts.calls.on > 0 && gts.calls.off > 0 && gts.calls.cc > 0, 'E : Note-On, Note-Off et CC continuent de piloter le moteur en GTS');

  // F1 complément : le moteur GTS existe déjà au moment du passage en V2.
  // Les méthodes sont espionnées après sa création, puis le vrai sélecteur change de mode.
  const existing = await page.evaluate(() => {
    const engine = I5.eng;
    if (!engine) throw new Error('Le moteur GTS attendu n’existe pas');
    const calls = { trigger: 0, on: 0, off: 0, cc: 0, bend: 0, allOff: 0 };
    for (const [method, key] of [['trigger','trigger'], ['noteOn','on'], ['noteOff','off'], ['cc','cc'], ['pitchBend','bend'], ['allNotesOff','allOff']]) {
      const original = engine[method].bind(engine);
      engine[method] = (...args) => { calls[key]++; return original(...args); };
    }
    const before = Object.assign({}, calls);
    const mode = document.querySelector('#i5snd');
    mode.value = 'v2'; mode.dispatchEvent(new Event('change', { bubbles: true }));
    const kick = [...document.querySelectorAll('#i5panel button')].find(b => b.textContent.trim() === 'Kick');
    if (!kick) throw new Error('Pad Kick introuvable dans le scénario moteur préexistant');
    kick.click();
    i5OnMidi('F1-test', [0x90, 62, 100]);
    i5OnMidi('F1-test', [0x80, 62, 0]);
    i5OnMidi('F1-test', [0xB0, I5.inst.ccMap.cut, 90]);
    i5OnMidi('F1-test', [0xE0, 0, 96]);
    i5OnMidi('F1-test', [0xB0, 123, 0]);
    const afterBlocked = Object.assign({}, calls);
    // Learn reste autorisé en V2 : il modifie uniquement le mapping CC, pas le moteur.
    const ccBeforeLearn = I5.inst.ccMap.cut;
    const learnedValue = (ccBeforeLearn + 1) % 128;
    I5.learn = 'cut';
    i5OnMidi('F1-test', [0xB0, learnedValue, 88]);
    const learned = I5.inst.ccMap.cut;
    const afterLearn = Object.assign({}, calls);
    // Vérification ciblée que les contrôles FX V2 restent actifs avec le moteur GTS présent.
    const cut = $('cut'); cut.value = '66'; cut.dispatchEvent(new Event('input', { bubbles: true }));
    return {
      sameEngine: I5.eng === engine,
      mode: I5.snd,
      before, afterBlocked, afterLearn, learned, learnedValue, learnCleared: I5.learn === null,
      v2Cut: fx.cut, previewCut: I5.previewFx.cut,
      logHasEvents: I5.log.length >= 8
    };
  });
  const unchangedCalls = x => ['trigger','on','off','cc','bend','allOff'].every(k => x.before[k] === x.afterBlocked[k]);
  ok(existing.sameEngine && existing.mode === 'v2', 'F1-1 : le moteur GTS préexistant reste le même après bascule en V2');
  ok(unchangedCalls(existing), 'F1-2 : pad, Note-On/Off, CC, Pitch Bend et All Notes Off ne pilotent pas un moteur GTS déjà créé en V2');
  ok(existing.learned === existing.learnedValue && existing.learnCleared &&
      ['trigger','on','off','cc','bend','allOff'].every(k => existing.afterBlocked[k] === existing.afterLearn[k]),
    'F1-3 : Learn apprend le CC en V2 sans appeler les méthodes audio du moteur GTS');
  ok(existing.v2Cut === 0.66 && existing.previewCut === 0.5,
    'F1-4 : le slider Cut continue de piloter le FX V2 sans contaminer I5.previewFx');
  ok(existing.logHasEvents, 'F1-5 : les messages MIDI reçus restent journalisés avec un moteur GTS préexistant');
  ok(errors.length === 0, 'aucune erreur JavaScript' + (errors.length ? ' : ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(fail ? fail + ' échec(s) sur ' + (pass + fail) : 'tout est vert (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERREUR isolation pads/MIDI GTS-V2 : ' + (e.stack || e)); process.exit(2); });
