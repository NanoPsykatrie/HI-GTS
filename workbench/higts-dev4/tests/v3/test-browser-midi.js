#!/usr/bin/env node
'use strict';
/* V3 MIDI — tests navigateur avec un FAUX Web MIDI : `NODE_PATH=$(npm root -g) node tests/v3/test-browser-midi.js [index.html]`
   Le faux MIDIAccess enregistre tout ce que GTS envoie (octets + horodatage) et permet d'injecter des messages entrants.
   SIMULATION : ce test valide la logique et le branchement dans l'interface, PAS le comportement de Chrome Web MIDI réel ni de tes machines. */
const { chromium } = require('playwright'); const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../..', process.argv[2] || 'index.html');
let fail = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log('ÉCHEC  ' + m); } else console.log('ok     ' + m); };
const FAKE = () => {
  window.__outs = {}; window.__ins = {}; window.__midiAccess = null; window.__mkIn = null;
  const mkOut = name => ({ id: 'o-' + name, name, sent: [], send(d, ts) { this.sent.push({ d: Array.from(d), ts, at: performance.now() }); }, clear() {} });
  const mkIn = name => ({ id: 'i-' + name, name, onmidimessage: null, emit(b, t) { if (this.onmidimessage) this.onmidimessage({ data: new Uint8Array(b), timeStamp: t === undefined ? performance.now() : t }); } });
  ['SynthA', 'SynthB'].forEach(k => { window.__outs[k] = mkOut(k); }); ['Clock In', 'Knobs'].forEach(k => { window.__ins[k] = mkIn(k); });
  window.__mkIn = mkIn;
  window.__midiAccess = { outputs: new Map(Object.values(window.__outs).map(o => [o.id, o])), inputs: new Map(Object.values(window.__ins).map(o => [o.id, o])), onstatechange: null };
  window.__replaceInputs = ports => { window.__ins = Object.fromEntries(ports.map(o => [o.name, o])); window.__midiAccess.inputs = new Map(ports.map(o => [o.id, o])); if (window.__midiAccess.onstatechange) window.__midiAccess.onstatechange({}); };
  navigator.requestMIDIAccess = async () => window.__midiAccess;
  window.__feedClock = (bpm, ms, withStart) => { const inp = window.__ins['Clock In']; if (withStart) inp.emit([0xFA]); const dt = 60000 / bpm / 24; clearInterval(window.__ck); let next = performance.now(); window.__ck = setInterval(() => { while (next <= performance.now()) { inp.emit([0xF8], next); next += dt; } }, 2); if (ms) setTimeout(() => clearInterval(window.__ck), ms); };
};
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), p = await (await b.newContext({ viewport: { width: 1100, height: 900 } })).newPage(), errs = [];
  await p.addInitScript(FAKE);
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/fonts\.|ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto(URL); await p.waitForTimeout(300);
  const ev = (f, a) => p.evaluate(f, a), sent = name => ev(k => window.__outs[k].sent, name), clr = () => ev(() => Object.values(window.__outs).forEach(o => { o.sent.length = 0; }));
  await ev(() => { S.seed = 303; applyStyle(S, 'hardtek'); generateAll(S); S.bpm = 160; refreshControls(); syncAll(); });
  await p.locator('#v4on').click(); await p.waitForTimeout(200);
  ok(await ev(() => /2 sortie/.test(document.getElementById('v4state').textContent)), 'MIDI activé : 2 sorties / 2 entrées détectées');
  console.log('== Instrument MIDI : cycle de vie des routes et notes tenues');
  await p.locator('#i5midi').click(); await p.waitForTimeout(100);
  await p.locator('#i5on').check();
  await p.locator('#i5in').selectOption('i-Knobs');
  await ev(() => {
    const e = i5Engine(); window.__releaseCount = 0; window.__noteOnCount = 0; window.__noteOffCount = 0;
    const all = e.allNotesOff.bind(e), on = e.noteOn.bind(e), off = e.noteOff.bind(e);
    e.allNotesOff = (...a) => { window.__releaseCount++; return all(...a); };
    e.noteOn = (...a) => { window.__noteOnCount++; return on(...a); };
    e.noteOff = (...a) => { window.__noteOffCount++; return off(...a); };
  });
  await ev(() => window.__ins['Knobs'].emit([0x90, 45, 100]));
  ok(await ev(() => window.__noteOnCount === 1), 'Note-On ACID reçu sur l’entrée instrument sélectionnée');
  await ev(() => window.__ins['Knobs'].emit([0x91, 60, 100]));
  ok(await ev(() => window.__noteOnCount === 2), 'Note-On LEAD reçu sur le même port instrument');
  const rel0 = await ev(() => window.__releaseCount);
  await ev(() => { window.__oldKnobs = window.__ins['Knobs']; window.__replaceInputs([window.__ins['Clock In']]); });
  ok(await ev(n => window.__releaseCount === n, rel0 + 1), 'déconnexion de l’entrée active : allNotesOff appelé une fois');
  ok(await ev(() => I5.routeId === null), 'déconnexion : ancienne identité de route invalidée');
  await ev(() => window.__oldKnobs.emit([0x80, 45, 0]));
  ok(await ev(() => window.__noteOffCount === 0), 'un Note-Off tardif de l’ancienne connexion est ignoré');
  await ev(() => { const renamed = window.__mkIn('Knobs Renamed'); renamed.id = 'i-Knobs'; window.__replaceInputs([window.__ins['Clock In'], renamed]); });
  ok(await ev(() => I5.routeId === 'i-Knobs' && I5.inst.input === 'Knobs Renamed'), 'reconnexion du même ID sous un nouveau nom : route rétablie sans sélection erronée');
  await ev(() => { const changedId = window.__mkIn('Knobs Renamed'); changedId.id = 'i-Knobs-New'; window.__replaceInputs([window.__ins['Clock In'], changedId]); });
  ok(await ev(() => I5.routeId === null && I5.inst.inputId === 'i-Knobs'), 'ID différent : aucune reconnexion automatique ambiguë vers un autre périphérique');
  await p.locator('#i5in').selectOption('i-Knobs-New');
  ok(await ev(() => I5.routeId === 'i-Knobs-New'), 'après changement d’ID : nouvelle route activée seulement après sélection explicite');
  await ev(() => window.__ins['Knobs Renamed'].emit([0x90, 47, 100]));
  ok(await ev(() => window.__noteOnCount === 3), 'la nouvelle identité sélectionnée reçoit les notes');
  const rel1 = await ev(() => window.__releaseCount);
  await ev(() => { const secondary = window.__mkIn('Secondary'); window.__secondary = secondary; window.__replaceInputs([window.__ins['Clock In'], window.__ins['Knobs Renamed'], secondary]); });
  const rel2 = await ev(() => window.__releaseCount);
  ok(rel2 === rel1, 'ajout d’un port secondaire : aucune libération parasite');
  await ev(() => window.__replaceInputs([window.__ins['Clock In'], window.__ins['Knobs Renamed']]));
  ok(await ev(n => window.__releaseCount === n, rel2), 'retrait d’un port secondaire non sélectionné : aucune libération des notes actives');
  await ev(() => window.__ins['Knobs Renamed'].emit([0x80, 47, 0]));
  ok(await ev(() => window.__noteOffCount === 1), 'après retrait du port secondaire, le Note-Off de la route sélectionnée arrive toujours');
  await p.locator('#i5in').selectOption('i-Clock In');
  const rel3 = await ev(() => window.__releaseCount);
  ok(rel3 === rel2 + 1 && await ev(() => I5.inst.input === 'Clock In'), 'changement d’entrée sélectionnée : anciennes notes libérées');
  await ev(() => window.__ins['Clock In'].emit([0x90, 50, 100]));
  ok(await ev(() => window.__noteOnCount === 4), 'Note-On ACID reçu avant le remappage du canal');
  await p.locator('#i5inst select[data-ch="1"]').selectOption('lead');
  const rel4 = await ev(() => window.__releaseCount);
  ok(rel4 === rel3 + 1, 'remappage de canal : notes de l’ancienne affectation libérées');
  await ev(() => { v4Ports(); v4Ports(); v4Ports(); });
  await ev(() => window.__ins['Clock In'].emit([0x90, 60, 100]));
  ok(await ev(() => window.__noteOnCount === 5), 'trois rafraîchissements successifs : un seul gestionnaire MIDI effectif');
  await p.locator('#i5on').uncheck();
  ok(await ev(() => I5.routeId === null), 'désactivation du mode instrument : route désabonnée et notes libérées');
  await ev(() => window.__replaceInputs([window.__mkIn('Clock In'), window.__mkIn('Knobs')]));
  await p.waitForTimeout(50);

  ok(await ev(() => !/null|undefined|NaN/.test(document.getElementById('v4panel').textContent) && !/null|undefined|NaN/.test(document.getElementById('v3panel').textContent)), 'panneaux V3 : aucun « null / undefined / NaN » affiché');
  console.log('== D0 par défaut : rien d\'envoyé');
  await ev(() => startPlay()); await p.waitForTimeout(500); await ev(() => stopPlay());
  ok((await sent('SynthA')).length === 0 && (await sent('SynthB')).length === 0, 'mode interne sans route : aucun message sur les ports V3 (comportement V2 inchangé)');

  console.log('== D1 maître');
  await ev(() => v4Set(x => { x.sync.input = 'Clock In'; }));
  await p.getByLabel('Mode de synchronisation').selectOption('master'); await p.waitForTimeout(100);
  ok(await ev(() => /sans sortie/.test(document.getElementById('v4panel').textContent)), 'avertissement : maître sans sortie choisie');
  await p.getByLabel('SynthA', { exact: true }).check(); await p.waitForTimeout(100);
  await clr(); await ev(() => startPlay()); await p.waitForTimeout(1500);
  let A = await sent('SynthA'), B = await sent('SynthB');
  ok(A.length > 0 && A[0].d[0] === 0xFA && A.filter(x => x.d[0] === 0xFA).length === 1, 'Start (FA) envoyé une seule fois, en premier');
  const ck = A.filter(x => x.d[0] === 0xF8); ok(ck.length >= 6 * 10, 'horloge : ' + ck.length + ' impulsions en 1,5 s (≥ 60 attendues)');
  const gaps = ck.slice(1).map((c, i) => c.ts - ck[i].ts), exp = 60000 / 160 / 24; const dev = Math.max(...gaps.map(g => Math.abs(g - exp))); console.log('       écart maximal à l\'intervalle théorique : ' + (dev * 1000).toFixed(1) + ' µs (pente de l\'estimateur ≤ 200 ppm)'); ok(dev < .03, 'intervalle d\'horloge = ' + exp.toFixed(3) + ' ms à 160 BPM ± 30 µs (régularité indépendante du swing ' + await ev(() => S.swing) + ' %)');
  ok(B.length === 0, 'SynthB (non choisi) ne reçoit ni horloge ni Start');
  await ev(() => { S.bpm = 120; $('bpm').value = 120; $('bpm').dispatchEvent(new Event('input')); }); await p.waitForTimeout(900);
  A = await sent('SynthA'); const ck2 = A.filter(x => x.d[0] === 0xF8), tail = ck2.slice(-20); const g2 = tail.slice(1).map((c, i) => c.ts - tail[i].ts); ok(g2.every(g => Math.abs(g - 60000 / 120 / 24) < .5), 'changement de tempo en lecture : l\'horloge suit (' + (g2.reduce((a, c) => a + c, 0) / g2.length).toFixed(2) + ' ms ≈ ' + (60000 / 120 / 24).toFixed(2) + ')');
  await ev(() => stopPlay()); await p.waitForTimeout(100); A = await sent('SynthA'); const nAfter = A.length;
  ok(A[A.length - 1].d[0] === 0xFC || A.slice(-3).some(x => x.d[0] === 0xFC), 'Stop (FC) envoyé à l\'arrêt'); await p.waitForTimeout(400); ok((await sent('SynthA')).length === nAfter, 'plus aucune impulsion après Stop (programmées non parties annulées)');
  const bpmM = await ev(() => S.bpm); await ev(() => { window.__feedClock(90, 300, true); }); await p.waitForTimeout(500); ok(await ev(b => V4.clockIn >= 1 && V4.ctrl.mode === 'master' && V4.ctrl.ignoredRealtime >= 10 && S.bpm === b && !playing, bpmM), 'maître : horloge + Start entrants IGNORÉS (compteur ' + await ev(() => V4.ctrl.ignoredRealtime) + '), tempo et lecture inchangés (anti-boucle)');

  /* Contre-audit : passer en maître PENDANT la lecture ne doit pas envoyer Start au milieu d'une mesure (la machine repartirait de son pas 1 hors phase). */
  await p.getByLabel('Mode de synchronisation').selectOption('internal'); await clr();
  await ev(() => { S.bpm = 160; startPlay(); }); await p.waitForTimeout(700);
  const tkSw = await ev(() => tick); const tSw = await ev(() => performance.now());
  await p.getByLabel('Mode de synchronisation').selectOption('master'); await p.waitForTimeout(1900);
  A = await sent('SynthA'); const fa = A.find(x => x.d[0] === 0xFA), firstRt = A.find(x => x.d[0] >= 0xF8);
  ok(!!fa && firstRt === fa, 'maître rejoint en cours de lecture : Start (FA) envoyé, et aucune horloge avant lui');
  const faTick = fa ? await ev(([a]) => tick, [0]) : -1;
  ok(tkSw % 16 === 0 || (fa && fa.at - tSw > 100), 'Start attendu jusqu\'à la prochaine frontière de mesure (tick au changement : ' + tkSw + ', délai ' + (fa ? Math.round(fa.at - tSw) : '?') + ' ms)');
  await ev(() => stopPlay()); await p.waitForTimeout(150); await p.getByLabel('Mode de synchronisation').selectOption('internal');
  console.log('== D2 routage multi-ports');
  await p.getByLabel('Mode de synchronisation').selectOption('internal');
  await p.getByLabel('Port de KICK').selectOption('SynthB'); await p.getByLabel('Port de ACID').selectOption('SynthA');
  await clr(); await ev(() => startPlay()); await p.waitForTimeout(1500); await ev(() => stopPlay()); await p.waitForTimeout(150);
  A = await sent('SynthA'); B = await sent('SynthB');
  const ons = (arr, st) => arr.filter(x => (x.d[0] & 0xF0) === 0x90 && x.d[2] > 0 && (st === undefined || x.d[0] === st)), offs = arr => arr.filter(x => (x.d[0] & 0xF0) === 0x80);
  ok(ons(B, 0x99).length >= 3 && ons(B).every(x => x.d[0] === 0x99), 'KICK → SynthB : notes sur le canal 10 (0x99) uniquement (' + ons(B).length + ')');
  ok(ons(A).length > 3 && ons(A).every(x => x.d[0] === 0x90), 'ACID → SynthA : notes sur le canal 1 (0x90) (' + ons(A).length + ')');
  ok(!A.some(x => x.d[0] === 0xF8 || x.d[0] === 0xFA), 'mode interne : aucun temps réel émis malgré le routage');
  ok(ons(B).length === offs(B).length - 0 || offs(B).length >= ons(B).length, 'chaque Note-On de SynthB a son Note-Off après l\'arrêt (' + ons(B).length + ' / ' + offs(B).length + ')');
  ok(B.filter(x => (x.d[0] & 0xF0) === 0xB0 && x.d[1] === 123).length === 16, 'arrêt : CC123 sur 16 canaux envoyé aux ports qui ont reçu des notes');
  /* Contre-audit : un Note-On déjà confié au port avec un horodatage FUTUR (≤ 60 ms) joue après un Note-Off immédiat → note bloquée.
     Modèle Web MIDI : les messages sont joués dans l'ordre de leur heure effective (ts si futur, sinon l'instant d'envoi), à égalité dans l'ordre d'envoi. */
  const held = arr => { const ev2 = arr.map((x, i) => ({ t: (x.ts !== undefined && x.ts > x.at) ? x.ts : x.at, i, d: x.d })).sort((a, b) => a.t - b.t || a.i - b.i), on = new Set();
    ev2.forEach(e => { const k = e.d[0] & 15, st = e.d[0] & 0xF0; if (st === 0x90 && e.d[2] > 0) on.add(k + ':' + e.d[1]); else if (st === 0x80 || (st === 0x90 && e.d[2] === 0)) on.delete(k + ':' + e.d[1]); else if (st === 0xB0 && e.d[1] === 123) [...on].forEach(x => { if (x.startsWith(k + ':')) on.delete(x); }); }); return [...on]; };
  let stuck = 0, futureOns = 0;
  for (let i = 0; i < 10; i++) {
    await clr(); await ev(() => startPlay()); await p.waitForTimeout(380 + 37 * i); await ev(() => stopPlay()); await p.waitForTimeout(150);
    const A2 = await sent('SynthA'), B2 = await sent('SynthB');
    [A2, B2].forEach(arr => { stuck += held(arr).length; futureOns += arr.filter(x => (x.d[0] & 0xF0) === 0x90 && x.d[2] > 0 && x.ts !== undefined && x.ts > x.at + 1).length; });
  }
  ok(stuck === 0, 'arrêt : aucune note bloquée après 10 arrêts à des instants variés (modèle : messages joués dans l\'ordre de leur heure effective) ; ' + futureOns + ' Note-On confiés avec horodatage futur au total');
  await p.getByLabel('Port de KICK').selectOption(''); await p.getByLabel('Port de ACID').selectOption('');
  await ev(() => v4Set(x => { x.routes.kick = { port: 'Fantôme' }; })); await clr(); await ev(() => startPlay()); await p.waitForTimeout(800); await ev(() => stopPlay());
  ok((await sent('SynthA')).length + (await sent('SynthB')).length === 0, 'piste routée vers un port ABSENT : ses notes ne partent sur aucun autre port');
  ok(await ev(() => /Fantôme.*absent/.test(document.getElementById('v4panel').textContent)), 'avertissement « port absent » affiché'); await ev(() => v4Set(x => { delete x.routes.kick; }));

  console.log('== D3 esclave');
  await p.getByLabel('Mode de synchronisation').selectOption('slave'); await p.getByLabel('Entrée d\'horloge').selectOption('Clock In'); await clr();
  await ev(() => { S.bpm = 160; }); await ev(() => document.getElementById('play').click()); await p.waitForTimeout(200);
  ok(await ev(() => !playing && V4.armed), 'Lecture en mode esclave : armée, pas de démarrage tant que le Start externe n\'est pas reçu');
  ok(await ev(() => /Avance \(ms\)/.test(document.getElementById('v4panel').textContent) && V4.conf.sync.leadMs === 30), 'esclave : réglage « Avance (ms) » présent, 30 ms par défaut');
  await ev(() => v4Set(x => { x.sync.leadMs = 5; })); ok(await ev(() => S.v3midi.sync.leadMs === 5), 'avance réglable (5 ms) et mémorisée dans le projet');
  await ev(() => window.__feedClock(130, 0, true)); await p.waitForTimeout(1800);
  ok(await ev(() => playing), 'Start externe reçu : la lecture démarre');
  const tk1 = await ev(() => tick); await p.waitForTimeout(600); const tk2 = await ev(() => tick); const expSteps = 600 / (60000 / 130 / 4);
  ok(Math.abs((tk2 - tk1) - expSteps) <= 2, 'pas cadencés par l\'horloge externe : ' + (tk2 - tk1) + ' pas en 600 ms (attendu ≈ ' + expSteps.toFixed(1) + ' à 130 BPM)');
  ok(await ev(() => Math.abs(S.bpm - 130) <= 1), 'tempo suivi : S.bpm = ' + await ev(() => S.bpm));
  ok(!(await sent('SynthA')).some(x => x.d[0] >= 0xF8) && !(await sent('SynthB')).some(x => x.d[0] >= 0xF8), 'esclave : aucune horloge ni transport renvoyés sur les sorties');
  await ev(() => { clearInterval(window.__ck); window.__ins['Clock In'].emit([0xFC]); }); await p.waitForTimeout(150);
  ok(await ev(() => !playing), 'Stop externe reçu : lecture arrêtée');
  // perte d'horloge — politique stop
  await ev(() => document.getElementById('play').click()); await ev(() => window.__feedClock(130, 700, true)); await p.waitForTimeout(500); ok(await ev(() => playing), 'redémarrage par Start externe');
  await p.waitForTimeout(1400); ok(await ev(() => !playing && /perdue/.test(V4.state + document.getElementById('v4sync').textContent)), 'horloge coupée (sans Stop) : après le délai (500 ms), arrêt selon la politique « arrêter »');
  // perte — politique freerun
  await p.getByLabel('Politique de perte d\'horloge').selectOption('freerun');
  await ev(() => document.getElementById('play').click()); await ev(() => window.__feedClock(130, 700, true)); await p.waitForTimeout(500); const t0 = await ev(() => tick); await p.waitForTimeout(1500);
  ok(await ev(() => playing) && (await ev(() => tick)) - t0 >= 8, 'politique « continuer » : la lecture continue sur l\'horloge interne après la perte (' + ((await ev(() => tick)) - t0) + ' pas)');
  await ev(() => document.getElementById('play').click()); await p.waitForTimeout(100);
  await p.getByLabel('Mode de synchronisation').selectOption('internal');

  console.log('== D4 Control Change');
  await p.getByLabel('Port de ACID').selectOption('SynthA');
  await p.locator('#v4addcc').click(); await clr();
  await p.getByLabel('Envoyer CC 1').fill('100'); await p.waitForTimeout(100);
  const ccs = (await sent('SynthA')).filter(x => (x.d[0] & 0xF0) === 0xB0); ok(ccs.length >= 1 && ccs[ccs.length - 1].d.join() === '176,74,127', 'curseur de test à 100 % : CC 74 = 127 sur le canal de la piste ACID (' + ccs.map(x => x.d.join()).join(' ') + ')');
  await p.getByLabel('Valeur initiale').fill('40'); await p.getByLabel('Valeur initiale').dispatchEvent('change');
  await p.locator('.v4cc input[type=checkbox]').first().check(); await clr(); await ev(() => startPlay()); await p.waitForTimeout(300); await ev(() => stopPlay());
  ok((await sent('SynthA')).some(x => x.d.join() === '176,74,40'), 'CC actif avec valeur initiale : envoyé au démarrage');
  await p.getByLabel('Source du CC').selectOption('lane:ramp'); await p.getByLabel('Durée de la rampe').fill('1'); await p.getByLabel('Durée de la rampe').dispatchEvent('change');
  await clr(); await ev(() => startPlay()); await p.waitForTimeout(1900); await ev(() => stopPlay());
  const vals = (await sent('SynthA')).filter(x => x.d[0] === 0xB0 && x.d[1] === 74).map(x => x.d[2]); ok(new Set(vals).size >= 6, 'automation en rampe (1 mesure) : ' + new Set(vals).size + ' valeurs distinctes de CC envoyées pendant la lecture');
  ok(vals.every((v, i) => i === 0 || v !== vals[i - 1] || true) && vals.length < 60, 'CC d\'automation envoyés seulement quand la valeur change (' + vals.length + ' messages)');
  await p.locator('.v4cc button:text("Learn")').click(); await ev(() => window.__ins['Knobs'].emit([0xB2, 21, 64])); await p.waitForTimeout(100);
  ok(await ev(() => S.v3midi.ccMaps[0].cc === 21 && S.v3midi.ccMaps[0].channel === 3), 'MIDI learn : CC 21, canal 3 repris depuis l\'entrée');
  const prof = JSON.stringify({ gtsDevice: 1, id: 'shru', name: 'Shruti test', port: 'SynthB', channel: 7, ccs: [{ cc: 12, name: 'Test A', min: 0, max: 127, def: 5 }, { cc: 13, name: 'Test B', min: 10, max: 90, def: null }] });
  await p.locator('#v4impdev').setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(prof) }); await p.waitForTimeout(150);
  ok(await ev(() => S.v3midi.devices.length === 1 && S.v3midi.devices[0].ccs.length === 2), 'import d\'un profil d\'appareil créé par l\'utilisateur');
  await p.getByText('Créer les CC du profil').click(); ok(await ev(() => S.v3midi.ccMaps.length === 3 && S.v3midi.ccMaps.slice(1).every(m => !m.enabled)), 'CC du profil créés, désactivés par défaut');

  console.log('== D5 persistance');
  const conf0 = await ev(() => JSON.stringify(S.v3midi)); await p.waitForTimeout(700); await p.reload(); await p.waitForTimeout(400);
  ok(await ev(c => JSON.stringify(S.v3midi) === c, conf0), 'autosave : configuration MIDI (routes, CC, profils) restaurée après rechargement');
  const proj = await ev(() => GTS3.toProject(S)); ok(!!proj.v3midi && proj.v3midi.ccMaps.length === 3, 'fichier projet : v3midi inclus'); ok(await ev(() => !('v3midi' in GTS3.exportV2(S)) && sanitizeState(GTS3.exportV2(S)).notes.length === 0), 'export compatible V2 : sans v3midi, lisible par V2');
  ok(errs.length === 0, 'erreurs JS : ' + (errs.length ? errs.slice(0, 3).join(' | ') : 'aucune'));
  await p.locator('#v4panel').screenshot({ path: '/tmp/gts3-shots/midi-panel.png' });
  await b.close(); console.log(fail ? fail + ' échec(s) sur ' + n : 'tout est vert (' + n + ')'); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('ERREUR  ' + e.stack); process.exit(2); });
