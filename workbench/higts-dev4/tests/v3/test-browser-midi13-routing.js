#!/usr/bin/env node
'use strict';
/* B + D — routage MIDI par piste canonique MIDI13 et non-régression du chemin V2.
   Chromium headless, ports MIDI FACTICES : prouve la logique logicielle, pas le matériel ni l'écoute. */
const { chromium } = require('playwright');
const path = require('path');
const BASE = 'file://' + path.resolve(__dirname, '../..', 'index.html');
let pass = 0, fail = 0;
const ok = (v, label) => { if (v) { pass++; console.log('ok     ' + label); } else { fail++; console.error('ÉCHEC  ' + label); } };

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(BASE + '?midi13Preview=1');
  await page.waitForSelector('#i5midi13-init');

  const R = await page.evaluate(() => {
    const out = {};
    I5.snd = 'gts'; S.seed = 303; S.bpm = 140;
    initAudio(); i5Engine();
    const defaultLog = [], portLog = { PortA: [], PortB: [] };
    midiOut = { send: (d, ts) => defaultLog.push(Array.from(d)), clear() {} };
    ['PortA', 'PortB'].forEach(n => V4.q.setPort(n, { id: n, name: n, caps: { clock: true, transport: true, cc: true, note: true }, send: (b) => portLog[n].push(Array.from(b)) }));
    GTS3.Midi13Project.apply(S, { styleId: 'acid', bpm: 140, seed: 303, length: 32 });
    const tr = role => S.v3tracks.find(t => t.roleId === role);
    S.v3tracks.forEach(t => { t.pattern.steps.forEach(s => { s.on = false; }); const s0 = t.pattern.steps[0]; s0.on = true; s0.probability = 100; s0.ratchet = 1; s0.offset = 0; });
    const run = () => {
      V4.q.q = []; midiQ.length = 0; defaultLog.length = 0; portLog.PortA.length = 0; portLog.PortB.length = 0;
      PS = playState(S);
      scheduleTick(0, ac.currentTime + 0.001);
      const queued = V4.q.q.map(m => ({ port: m.port, bytes: Array.from(m.bytes) }));
      const v2q = midiQ.map(m => Array.from(m.data));
      V4.q.pump();
      return { queued, v2q, defaultLog: defaultLog.slice(), A: portLog.PortA.slice(), B: portLog.PortB.slice() };
    };
    const kinds = r => ({ on: r.queued.filter(m => (m.bytes[0] & 0xF0) === 0x90), off: r.queued.filter(m => (m.bytes[0] & 0xF0) === 0x80) });
    const total = r => r.queued.length + r.v2q.length + r.defaultLog.length;

    // 1. Toutes désactivées (défaut) : zéro message.
    out.disabled = { defaultEnabled: S.v3tracks.every(t => t.midi.enabled === false), r: run() };
    out.disabled.total = total(out.disabled.r);

    // 2. Deux pistes activées, ports et canaux distincts.
    tr('kick').midi = { enabled: true, port: 'PortA', channel: 10 };
    tr('acid_1').midi = { enabled: true, port: 'PortB', channel: 3 };
    const a = run(); const ak = kinds(a);
    out.two = {
      kickNote: tr('kick').pattern.steps[0].note, acidNote: tr('acid_1').pattern.steps[0].note,
      on: ak.on, off: ak.off, v2q: a.v2q, defaultLog: a.defaultLog, A: a.A, B: a.B
    };
    // 3. Canal 1 et 16 : conversion Web MIDI (0x90|0 ... 0x90|15).
    tr('kick').midi = { enabled: true, port: 'PortA', channel: 1 };
    tr('acid_1').midi = { enabled: true, port: 'PortA', channel: 16 };
    const c = run(); out.chan = { on: kinds(c).on.map(m => m.bytes[0]).sort(), off: kinds(c).off.map(m => m.bytes[0]).sort() };

    // 4. Absence / invalidité de port : aucun fallback.
    S.v3tracks.forEach(t => { t.midi = { enabled: false, port: '', channel: 1 }; });
    tr('snare').midi = { enabled: true, port: '', channel: 4 };
    out.noPort = total(run());
    tr('snare').midi = { enabled: true, port: 'PortInconnu', channel: 4 };
    const bad = run(); out.badPort = { queuedKnown: bad.queued.filter(m => m.port === 'PortA' || m.port === 'PortB' || m.port === '__default__').length, v2q: bad.v2q.length, def: bad.defaultLog.length, A: bad.A.length, B: bad.B.length };
    tr('snare').midi = { enabled: true, port: '__default__', channel: 4 };
    const dflt = run(); out.defaultPortRef = total(dflt);

    // 5. Collision d'id avec une route V2 : la piste canonique 'kick' n'emprunte JAMAIS la route V2 'kick'.
    V4.conf.routes.kick = { port: 'PortA' };
    S.v3tracks.forEach(t => { t.midi = { enabled: false, port: '', channel: 1 }; });
    tr('kick').midi = { enabled: true, port: 'PortB', channel: 2 };
    const col = run(); out.collision = { A: col.queued.filter(m => m.port === 'PortA').length, B: col.queued.filter(m => m.port === 'PortB').length, v2q: col.v2q.length, def: col.defaultLog.length };
    tr('kick').midi = { enabled: false, port: '', channel: 1 };
    out.collisionDisabled = total(run());

    // 6. Événements V2 : chemin historique inchangé (route V4 et port par défaut).
    const savedV3 = S.v3tracks; S.v3tracks = [];
    const v2route = run();
    out.v2route = { A: v2route.queued.filter(m => m.port === 'PortA').length, v2q: v2route.v2q.length, def: v2route.defaultLog.length, total: total(v2route) };
    delete V4.conf.routes.kick;
    const v2def = run();
    out.v2default = { v2q: v2def.v2q.length, queuedA: v2def.queued.filter(m => m.port === 'PortA' || m.port === 'PortB').length, total: total(v2def) };
    S.v3tracks = savedV3;

    // 7. Le MIDI13 reste actif quand l'audio interne est coupé / en mode V2.
    const savedInternal = internal, savedSnd = I5.snd;
    S.v3tracks.forEach(t => { t.midi = { enabled: false, port: '', channel: t.midi.channel }; });
    tr('kick').midi = { enabled: true, port: 'PortA', channel: 4 };
    let audioCalls = 0;
    const runtime = I5.runtime, originalProcess = runtime.processEvents.bind(runtime);
    runtime.processEvents = function (...args) { audioCalls++; return originalProcess(...args); };
    internal = false; I5.snd = 'v2';
    const midiOnly = run();
    out.audioDisabled = {
      noteOn: midiOnly.queued.filter(m => (m.bytes[0] & 0xF0) === 0x90 && m.port === 'PortA').length,
      noteOff: midiOnly.queued.filter(m => (m.bytes[0] & 0xF0) === 0x80 && m.port === 'PortA').length,
      audioCalls
    };
    runtime.processEvents = originalProcess;
    internal = savedInternal; I5.snd = savedSnd;
    return out;
  });

  ok(R.disabled.defaultEnabled && R.disabled.total === 0, 'B1 : pistes canoniques midi.enabled=false => aucun message MIDI (file V4, file V2, port défaut)');
  const kn = R.two.kickNote, an = R.two.acidNote;
  const kOn = R.two.on.filter(m => m.bytes[0] === 0x99 && m.bytes[1] === kn), aOn = R.two.on.filter(m => m.bytes[0] === 0x92 && m.bytes[1] === an);
  const kOff = R.two.off.filter(m => m.bytes[0] === 0x89 && m.bytes[1] === kn), aOff = R.two.off.filter(m => m.bytes[0] === 0x82 && m.bytes[1] === an);
  ok(kOn.length === 1 && kOn[0].port === 'PortA', 'B2 : kick activée => Note-On sur PortA, canal 10');
  ok(aOn.length === 1 && aOn[0].port === 'PortB', 'B3 : acid_1 activée => Note-On sur PortB, canal 3 (routage indépendant)');
  ok(R.two.on.length === 2 && R.two.off.length === 2, 'B4 : exactement 2 Note-On et 2 Note-Off : les 11 autres pistes (désactivées) restent muettes');
  ok(kOff.length === 1 && kOff[0].port === 'PortA' && aOff.length === 1 && aOff[0].port === 'PortB', 'B5 : chaque Note-Off suit le même port et le même canal que son Note-On');
  ok(R.two.v2q.length === 0 && R.two.defaultLog.length === 0, 'B6 : aucun événement MIDI13 dans la file V2 ni sur le port par défaut');
  ok(R.two.A.length >= 1 && R.two.A.every(b => (b[0] & 15) === 9) && R.two.B.length >= 1 && R.two.B.every(b => (b[0] & 15) === 2), 'B7 : après pump, PortA ne reçoit que le canal 10 et PortB que le canal 3');
  ok(R.chan.on.join() === [0x90, 0x9F].join() && R.chan.off.join() === [0x80, 0x8F].join(), 'B8 : canaux 1 et 16 => statuts 0x90/0x9F et 0x80/0x8F (index 0..15)');
  ok(R.noPort === 0, 'B9 : piste activée sans port => aucun message, aucun fallback V2');
  ok(R.badPort.queuedKnown === 0 && R.badPort.v2q === 0 && R.badPort.def === 0 && R.badPort.A === 0 && R.badPort.B === 0, 'B10 : port inconnu => rien ne part ailleurs (ni PortA/B, ni défaut, ni file V2)');
  ok(R.defaultPortRef === 0, 'B11 : référencer le port V2 par défaut n’est pas un routage MIDI13 valide');
  ok(R.collision.A === 0 && R.collision.B >= 2 && R.collision.v2q === 0 && R.collision.def === 0, 'B12 : id « kick » identique à une route V2 : MIDI13 ne l’emprunte pas (PortB seulement)');
  ok(R.collisionDisabled === 0, 'B13 : kick canonique désactivée malgré une route V2 « kick » => zéro message');
  ok(R.v2route.A === 2 && R.v2route.v2q > 0, 'D1 : V2 avec route V4 « kick » => Note-On/Off sur PortA ; les pistes V2 sans route gardent le port par défaut');
  ok(R.v2default.v2q >= 2 && R.v2default.queuedA === 0, 'D2 : événements V2 sans route : chemin historique V2 (midiOut par défaut)');
  ok(R.audioDisabled.noteOn === 1 && R.audioDisabled.noteOff === 1 && R.audioDisabled.audioCalls === 0,
    'P0 : MIDI13 continue vers son port dédié avec internal=false et I5.snd=v2, sans appel du moteur audio');
  ok(errors.length === 0, 'aucune exception JavaScript' + (errors.length ? ' : ' + errors.join(' | ') : ''));
  await browser.close();
  console.log('Résumé MIDI13 routage : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
  if (fail) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
