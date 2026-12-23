#!/usr/bin/env node
'use strict';
/* GTS 3.0.0-dev.3 — tests navigateur (Chromium headless + FAUX Web MIDI) : reprise SPP/Continue, réalignement après perte, horloge à l'arrêt, tempo mesuré,
   mode instrument, prise en charge du séquenceur, skins, potards. SIMULATION : rien ici ne valide Chrome Web MIDI réel, un DAW réel ni tes machines. */
const { chromium } = require('playwright'); const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../..', process.argv[2] || 'index.html');
let fail = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log('ÉCHEC  ' + m); } else console.log('ok     ' + m); };
const FAKE = () => {
  window.__outs = {}; window.__ins = {};
  const mkOut = name => ({ id: 'o-' + name, name, sent: [], send(d, ts) { this.sent.push({ d: Array.from(d), ts, at: performance.now() }); }, clear() {} });
  const mkIn = name => ({ id: 'i-' + name, name, onmidimessage: null, emit(b, t) { if (this.onmidimessage) this.onmidimessage({ data: new Uint8Array(b), timeStamp: t === undefined ? performance.now() : t }); } });
  ['SynthA'].forEach(k => { window.__outs[k] = mkOut(k); }); ['Clock In', 'DAW'].forEach(k => { window.__ins[k] = mkIn(k); });
  navigator.requestMIDIAccess = async () => ({ outputs: new Map(Object.values(window.__outs).map(o => [o.id, o])), inputs: new Map(Object.values(window.__ins).map(o => [o.id, o])), onstatechange: null });
  /* émet n impulsions d'horloge à bpm, horodatées à l'instant PRÉVU ; renvoie une promesse résolue à la fin */
  window.__pulses = (n, bpm) => new Promise(res => { const inp = window.__ins['Clock In'], dt = 60000 / bpm / 24; let k = 0, next = performance.now() + 5; const iv = setInterval(() => { while (k < n && next <= performance.now() + 2) { inp.emit([0xF8], next); next += dt; k++; } if (k >= n) { clearInterval(iv); window.__clkNext = next; res(); } }, 4); });
};
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), p = await (await b.newContext({ viewport: { width: 1100, height: 900 } })).newPage(), errs = [];
  await p.addInitScript(FAKE);
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/fonts\.|ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto(URL); await p.waitForTimeout(400);
  const ev = (f, a) => p.evaluate(f, a), clk = () => ev(() => window.__ins['Clock In']), sent = k => ev(k => window.__outs[k].sent, k);
  await ev(() => { S.seed = 303; applyStyle(S, 'hardtek'); generateAll(S); S.bpm = 160; refreshControls(); syncAll(); });
  await p.locator('#v4on').click(); await p.waitForTimeout(200);

  console.log('== E1 esclave : SPP + Continue (reprise à la position)');
  await ev(() => v4Set(x => { x.sync.input = 'Clock In'; x.sync.lossPolicy = 'freerun'; x.sync.lossMs = 200; }));
  await p.getByLabel('Mode de synchronisation').selectOption('slave'); await p.waitForTimeout(100);
  await ev(() => { window.__ins['Clock In'].emit([0xFA]); }); await p.waitForTimeout(30);
  await ev(() => startPlay()); await p.waitForTimeout(50);
  await ev(() => { window.__ins['Clock In'].emit([0xFA]); }); await ev(() => window.__pulses(60, 130)); await p.waitForTimeout(150);
  const t0 = await ev(() => ({ playing, tick, tempo: V4.tempo }));
  ok(t0.playing && t0.tick >= 9 && t0.tick <= 11, 'Start + 60 impulsions : la lecture avance de 10 pas (tick = ' + t0.tick + ')');
  await ev(() => window.__ins['Clock In'].emit([0xFC])); await p.waitForTimeout(80);
  ok(!(await ev(() => playing)), 'Stop reçu : lecture arrêtée');
  await ev(() => { const i = window.__ins['Clock In']; i.emit([0xF2, 40, 0]); i.emit([0xFB]); }); await p.waitForTimeout(80);
  ok(await ev(() => playing && tick === 40 && /Continue reçu : reprise au pas 40/.test(V4.state)), 'SPP 40 puis Continue : reprise au pas 40 (mesure 3, pas 9), message « reprise au pas 40 »');
  await ev(() => window.__pulses(13, 130)); await p.waitForTimeout(120);
  const t1 = await ev(() => tick); ok(t1 === 43, 'après 13 impulsions : pas 40, 41, 42 joués, prochain = 43 (tick = ' + t1 + ')');
  await ev(() => window.__ins['Clock In'].emit([0xFC])); await p.waitForTimeout(60);
  await ev(() => window.__ins['Clock In'].emit([0xFB])); await p.waitForTimeout(60);
  ok(await ev(() => playing && tick === 43), 'Stop puis Continue SANS SPP : reprise à la dernière position (43), pas à 0');
  await ev(() => window.__ins['Clock In'].emit([0xF2, 5, 0, 0])); await p.waitForTimeout(30);   // trop long : malformé
  await ev(() => window.__pulses(7, 130)); await p.waitForTimeout(100);
  const t2 = await ev(() => tick); ok(t2 >= 44 && t2 <= 45, 'SPP malformé ignoré sans exception (tick = ' + t2 + ')');
  await ev(() => { const i = window.__ins['Clock In']; i.emit([0xF2, 96, 1]); }); await ev(() => window.__pulses(7, 130)); await p.waitForTimeout(100);
  ok(await ev(() => tick) >= 225 && await ev(() => tick) <= 226, 'SPP reçu PENDANT la lecture : saut à la position 224 (96 + 128), tick = ' + await ev(() => tick));

  console.log('== E2 perte puis retour de l\'horloge (freerun) : grille réalignée');
  await ev(() => window.__ins['Clock In'].emit([0xFC])); await p.waitForTimeout(50);
  await ev(() => window.__ins['Clock In'].emit([0xFA])); await ev(() => { window.__ins['Clock In'].emit([0xFA]); });
  await ev(() => window.__pulses(48, 130)); await p.waitForTimeout(40);
  const tBefore = await ev(() => tick); await p.waitForTimeout(900);            // coupure franche de 0,9 s (≈ 40 impulsions manquantes à 130 BPM)
  ok(await ev(() => V4.freerun === true && /perdue/.test(V4.state)), 'coupure : horloge perdue, séquenceur interne en freerun');
  await ev(() => { const nx = window.__clkNext; window.__clkNext = nx; });
  await ev(() => { const inp = window.__ins['Clock In'], dt = 60000 / 130 / 24, now = performance.now(), miss = Math.round((now + 5 - window.__clkNext) / dt); window.__missed = miss; window.__t0 = window.__clkNext; inp.emit([0xF8], window.__clkNext + miss * dt); });
  await p.waitForTimeout(60);
  const rec = await ev(() => ({ st: V4.state, fr: V4.freerun, miss: window.__missed }));
  ok(!rec.fr && /impulsion\(s\) manquante\(s\) estimée\(s\), grille réalignée/.test(rec.st), 'retour : « ' + rec.st + ' »');
  const idx = await ev(() => tick);
  const nm = +(/(\d+) impulsion\(s\) manquante/.exec(rec.st) || [0, NaN])[1];
  const exp = Math.ceil((48 + nm + 1) / 6);
  const sIdx = await ev(() => V4.ctrl.slave.stepIndex);
  ok(Math.abs(sIdx - exp) <= 1, 'la position de pas de l\'esclave est réalignée sur le temps du maître : stepIndex ' + sIdx + ' ≈ attendu ' + exp + ' (' + nm + ' impulsions manquantes annoncées)');
  ok(Math.abs(idx - exp) <= 3, 'le pas planifié du séquenceur suit (tick ' + idx + ', avance de planification de 0,12 s = 1 à 2 pas de plus que la position)');
  ok(Math.abs(nm - rec.miss) <= Math.max(14, 0.3 * rec.miss), 'le décompte annoncé (' + nm + ') est cohérent avec la coupure réelle (≈ ' + rec.miss + ', tolérance : gigue de timer du navigateur)');
  await ev(() => stopPlay());

  console.log('== E3 tempo mesuré en esclave : S.bpm non écrit si « Suivre le tempo » décoché');
  await ev(() => v4Set(x => { x.sync.followTempo = false; x.sync.lossPolicy = 'stop'; })); await ev(() => { S.bpm = 160; });
  await ev(() => { window.__ins['Clock In'].emit([0xFA]); }); await ev(() => startPlay()); await ev(() => window.__ins['Clock In'].emit([0xFA])); await ev(() => window.__pulses(60, 90)); await p.waitForTimeout(100);
  const e3 = await ev(() => ({ bpm: S.bpm, tempo: V4.tempo, vb: v4Bpm() }));
  ok(e3.bpm === 160 && Math.abs(e3.tempo - 90) < 1 && Math.abs(e3.vb - 90) < 1, 'S.bpm reste 160 ; tempo mesuré ' + e3.tempo + ' ; base de temps des durées ' + e3.vb.toFixed(2) + ' (dev.2 : 160 ; 90 BPM borné à 100 : gate 10 % trop courte)');
  const dur = await ev(() => { const sv = S.bpm; let seen = null; const orig = stepSec; /* v4WithBpm échange S.bpm le temps de scheduleTick */ const w = v4WithBpm(() => S.bpm); return [w, S.bpm === sv]; });
  ok(Math.abs(dur[0] - 90) < 1 && dur[1], 'pendant scheduleTick S.bpm vaut le tempo mesuré, et est restauré aussitôt');
  await ev(() => window.__ins['Clock In'].emit([0xFC])); await p.waitForTimeout(40);
  await ev(() => v4Set(x => { x.sync.followTempo = true; })); await ev(() => { window.__ins['Clock In'].emit([0xFA]); startPlay(); window.__ins['Clock In'].emit([0xFA]); }); await ev(() => window.__pulses(60, 150)); await p.waitForTimeout(80);
  ok(await ev(() => S.bpm === 150 && Math.abs(V4.tempo - 150) < 1), 'avec « Suivre le tempo » : le tempo du projet suit (150)');
  await ev(() => { window.__ins['Clock In'].emit([0xFC]); }); await p.waitForTimeout(40); await ev(() => stopPlay());
  await p.getByLabel('Mode de synchronisation').selectOption('internal');

  console.log('== E4 maître : horloge continue à l\'arrêt');
  await ev(() => v4Set(x => { x.sync.mode = 'master'; x.sync.outputs = ['SynthA']; x.sync.clockWhenStopped = false; x.sync.input = 'Clock In'; })); await ev(() => { S.bpm = 120; });
  await ev(() => { window.__outs.SynthA.sent.length = 0; }); await p.waitForTimeout(500);
  ok((await sent('SynthA')).length === 0, 'option décochée : aucun message à l\'arrêt');
  await ev(() => v4Set(x => { x.sync.clockWhenStopped = true; })); await p.waitForTimeout(1200);
  let A = await sent('SynthA'), F8 = A.filter(x => x.d[0] === 0xF8);
  ok(F8.length >= 40 && F8.length <= 70 && !A.some(x => x.d[0] === 0xFA), 'option cochée : ' + F8.length + ' impulsions en 1,2 s à 120 BPM (≈ 48 attendues), aucun Start');
  const gaps = F8.slice(1).map((c, i) => c.ts - F8[i].ts), dv = Math.max(...gaps.map(g => Math.abs(g - 60000 / 120 / 24)));
  ok(dv < 1, 'intervalle régulier : écart maximal ' + (dv * 1000).toFixed(0) + ' µs à 20,833 ms');
  await ev(() => { window.__outs.SynthA.sent.length = 0; startPlay(); }); await p.waitForTimeout(1300);
  A = await sent('SynthA'); const fa = A.findIndex(x => x.d[0] === 0xFA), fa2 = A.filter(x => x.d[0] === 0xFA).length;
  ok(fa2 === 1, 'au Play : un seul Start ; la lecture prend le relais (' + A.filter(x => x.d[0] === 0xF8).length + ' impulsions en tout)');
  const post = A.slice(fa).filter(x => x.d[0] === 0xF8), pg = post.slice(1).map((c, i) => c.ts - post[i].ts); ok(pg.length > 20 && Math.max(...pg) < 25, 'après le Start l\'horloge reste continue (intervalle max ' + Math.max(...pg).toFixed(1) + ' ms)');
  await ev(() => stopPlay()); await p.waitForTimeout(100); await ev(() => { window.__outs.SynthA.sent.length = 0; }); await p.waitForTimeout(500);
  ok((await sent('SynthA')).filter(x => x.d[0] === 0xF8).length >= 8, 'après Stop l\'horloge d\'attente reprend');
  await p.getByLabel('Mode de synchronisation').selectOption('internal'); await ev(() => { window.__outs.SynthA.sent.length = 0; }); await p.waitForTimeout(400);
  ok((await sent('SynthA')).length === 0, 'en quittant le mode maître : plus rien n\'est émis');

  console.log('== I1 mode instrument');
  ok(await ev(() => !/null|undefined|NaN/.test(document.getElementById('i5panel').textContent)), 'panneau synthé : aucun « null / undefined / NaN » affiché');
  await p.locator('#i5midi').click(); await p.waitForTimeout(150);
  await p.locator('#i5in').selectOption('DAW'); await p.locator('#i5on').check(); await p.waitForTimeout(100);
  await ev(() => { initAudio(); const e = i5Engine(); window.__calls = []; ['noteOn', 'noteOff', 'cc', 'pitchBend', 'allNotesOff', 'trigger'].forEach(k => { const o = e[k]; e[k] = function () { window.__calls.push([k, ...Array.from(arguments).map(x => (x && typeof x === 'object') ? JSON.stringify(x) : x)]); return o.apply(this, arguments); }; }); });
  const D = (...b) => ev(b => window.__ins['DAW'].emit(b), b), calls = () => ev(() => window.__calls.splice(0));
  await D(0x90, 45, 110); await D(0x91, 60, 80); await D(0x99, 36, 100); await D(0x92, 50, 90); await D(0x80, 45, 0); await D(0x91, 60, 0);
  let c = await calls();
  ok(c.some(x => x[0] === 'noteOn' && x[1] === 'acid' && x[2] === 45 && x[3] === 110 && /"accentVel":100/.test(x[5])) && c.some(x => x[0] === 'noteOn' && x[1] === 'lead' && x[2] === 60) && c.some(x => x[0] === 'noteOn' && x[1] === 'drums' && x[2] === 36), 'canal 1 → ACID (vélocité 110, seuil d\'accent 100), canal 2 → LEAD, canal 10 → batterie');
  ok(!c.some(x => x[2] === 50), 'canal 3 non assigné : ignoré');
  ok(c.some(x => x[0] === 'noteOff' && x[1] === 'acid' && x[2] === 45) && c.some(x => x[0] === 'noteOff' && x[1] === 'lead' && x[2] === 60), 'Note-Off et Note-On vélocité 0 relâchent');
  await D(0xB0, 74, 127); await D(0xB0, 1, 64); await D(0xE0, 0, 127); await D(0xB0, 123, 0);
  c = await calls(); ok(c.some(x => x[0] === 'cc' && x[1] === 'acid' && x[2] === 74 && x[3] === 127) && c.some(x => x[0] === 'pitchBend' && x[1] === 'acid' && Math.abs(x[2] - 2 * (16256 - 8192) / 8192) < 1e-9) && c.some(x => x[0] === 'allNotesOff'), 'CC74 → paramètre, CC1 molette, pitch bend (± 2 demi-tons), CC123 = tout couper');
  ok(await ev(() => I5.eng.P['acid.cut'] === 1), 'CC74 = 127 règle le cutoff de l\'ACID à 1');
  await p.locator('#i5acc').fill('120'); await p.locator('#i5acc').dispatchEvent('change'); await D(0x90, 47, 110); c = await calls(); ok(c.some(x => x[0] === 'noteOn' && /"accentVel":120/.test(x[5])), 'seuil d\'accent réglable (120)');
  await ev(() => { window.__ins['DAW'].emit([0xFA]); window.__ins['DAW'].emit([0xF8]); window.__ins['DAW'].emit([0x90]); window.__ins['DAW'].emit([0x90, 40]); }); ok(true, 'messages temps réel et tronqués : aucune exception');
  await p.locator('#i5on').uncheck(); await D(0x90, 45, 100); ok((await calls()).filter(x => x[0] === 'noteOn').length === 0, 'mode désactivé : plus aucune note jouée');
  await p.locator('#i5on').check();

  console.log('== I2 séquenceur et prise en charge des pistes');
  const tk = async (id, note) => { await ev(([id, note]) => { window.__calls.length = 0; voice({ id, vel: 100, note, dur: 2, n: 0 }, ac.currentTime + .05, .125); }, [id, note]); return (await calls()).filter(x => x[0] === 'trigger').length; };
  ok(await tk('acid', 45) === 0 && await tk('lead', 57) === 0 && await tk('kick', 0) === 0 && await tk('hat', 0) === 0, 'pistes pilotées (ACID, LEAD, batterie) : la voix du séquenceur se tait');
  await p.locator('#i5take').uncheck(); ok(await tk('acid', 45) === 1 && await tk('kick', 0) === 1, 'sans « le séquenceur se tait » : les deux jouent');
  await ev(() => { I5.inst.enabled = false; }); ok(await tk('acid', 45) === 1, 'mode instrument inactif : le séquenceur joue sur le synthé GTS');
  await p.locator('#i5snd').selectOption('v2'); ok(await tk('acid', 45) === 0 && await ev(() => I5.snd === 'v2'), 'moteur « Simple (V2) » : les voix V2 historiques sont utilisées (le synthé GTS n\'est plus appelé)');
  await p.locator('#i5snd').selectOption('gts');

  console.log('== K1 potards et presets');
  await p.locator('.i5tabs [data-tab="acid"]').click();
  const kn = p.locator('.i5k[data-id="acid.cut"]'); await kn.dblclick(); const v0 = await kn.getAttribute('aria-valuenow'); await kn.focus(); await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowUp');
  const v1 = await kn.getAttribute('aria-valuenow'); ok(+v1 > +v0 && Math.abs(+v1 - (+v0 + .04)) < .005, 'potard « Cutoff » : flèche haut ×2 = +0,04 (' + (+v0).toFixed(2) + ' → ' + (+v1).toFixed(2) + ')');
  ok(await ev(() => I5.eng.P['acid.cut'] === +document.querySelector('.i5k[data-id="acid.cut"]').getAttribute('aria-valuenow')), 'le potard règle bien le moteur');
  await kn.dblclick(); ok(+await kn.getAttribute('aria-valuenow') === .38, 'double-clic : valeur par défaut (0,38)');
  const box = await kn.boundingBox(); await p.mouse.move(box.x + 30, box.y + 20); await p.mouse.down(); await p.mouse.move(box.x + 30, box.y - 40); await p.mouse.up();
  ok(+await kn.getAttribute('aria-valuenow') > .7, 'glisser vers le haut augmente (valeur ' + (+await kn.getAttribute('aria-valuenow')).toFixed(2) + ')');
  const imp = await ev(() => i5Import(JSON.stringify({ gtsSynth: 1, params: { 'acid.cut': 9, 'kick.tune': 60, 'nope': 3, 'acid.res': 'abc', '__proto__': { x: 1 } }, ccMap: { cut: 20, evil: 5, res: 999 } })));
  ok(imp === 2 && await ev(() => I5.params['acid.cut'] === 1 && I5.params['kick.tune'] === 60 && I5.inst.ccMap.cut === 20 && I5.inst.ccMap.res === 71 && !('evil' in I5.inst.ccMap) && ({}).x === undefined), 'import de preset : 2 paramètres valides (valeur bornée), paramètres/CC inconnus ou hors plage refusés, aucun effet de bord sur Object');
  ok(await ev(() => i5Import('pas du json') === -1 && i5Import('[1]') === -1), 'preset invalide refusé');

  console.log('== K2 du potard au NŒUD AUDIO : un potard qui bouge ne prouve pas que le paramètre atteint le son');
  { const tab = async n => { await p.locator('#i5panel .i5tabs [data-tab="' + n + '"]').click(); };
    const node = path => ev(pa => { const n = I5.eng._nodes; return pa.split('.').reduce((o, k) => o[k], n).value; }, path);
    await ev(() => { initAudio(); i5Engine(); }); await p.waitForTimeout(100);
    await tab('master'); await p.locator('.i5k[data-id="master.vol"]').focus(); await p.keyboard.press('End'); await p.waitForTimeout(300);
    ok(Math.abs(await node('outG.gain') - 1.2) < .01, 'Master Volume (End) : gain réel de la sortie finale = ' + (await node('outG.gain')).toFixed(3) + ' (1,2 attendu)');
    await p.keyboard.press('Home'); await p.waitForTimeout(300); ok(Math.abs(await node('outG.gain')) < .01, 'Master Volume (Home) : gain réel = ' + (await node('outG.gain')).toFixed(3) + ' (0 attendu)');
    await tab('lead'); await p.locator('.i5k[data-id="lead.dly"]').focus(); await p.keyboard.press('End'); await p.waitForTimeout(300);
    ok(Math.abs(await node('strips.lead.sd.gain') - 1) < .01, 'Lead Envoi delay (End) : gain réel de l\'envoi du strip lead = ' + (await node('strips.lead.sd.gain')).toFixed(3) + ' (1 attendu)');
    await tab('fx'); await p.locator('.i5k[data-id="fx.dret"]').focus(); await p.keyboard.press('End'); await p.waitForTimeout(300);
    ok(Math.abs(await node('dRet.gain') - 1) < .01, 'FX Retour delay (End) : gain réel du retour = ' + (await node('dRet.gain')).toFixed(3));
    await tab('acid'); await p.locator('.i5k[data-id="acid.cut"]').focus(); await p.keyboard.press('End');
    ok(await ev(() => I5.eng.P['acid.cut'] === 1 && I5.params['acid.cut'] === 1 && JSON.parse(localStorage.getItem('gts3-sound')).params['acid.cut'] === 1), 'Acid Cutoff (End) : moteur, état de l\'interface et sauvegarde locale sont cohérents (1)');
    await tab('master'); await p.locator('.i5k[data-id="master.vol"]').focus(); await p.keyboard.press('Enter'); await ev(() => I5.eng.setParam('master.vol', .8)); }
  console.log('== D1 diagnostic audio visible');
  { await ev(() => { startPlay(); }); await p.waitForTimeout(1500); const dg = await p.locator('#i5diag').textContent(); ok(/tampon/.test(dg) && /notes envoyées en retard : \d+ \/ \d+/.test(dg), 'diagnostic : « ' + dg + ' »'); await ev(() => stopPlay()); }
  console.log('== S1 skins');
  const acc = async () => ev(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() + '|' + getComputedStyle(document.body).backgroundColor);
  const seen = {};
  for (const sk of ['freeparty', 'darkpsy', 'industriel', 'labo', 'lcd', 'atelier']) { await p.locator('#i5skin-sel').selectOption(sk); seen[sk] = await acc(); }
  ok(new Set(Object.values(seen)).size === 6, 'les 6 skins donnent 6 combinaisons accent/fond distinctes : ' + Object.entries(seen).map(([k, v]) => k + '=' + v.split('|')[0]).join(' '));
  ok(await ev(() => !document.documentElement.hasAttribute('data-skin')), 'skin « Atelier » : retour à l\'apparence d\'origine (attribut retiré)');
  await p.locator('#i5skin-sel').selectOption('lcd'); await p.reload(); await p.waitForTimeout(400);
  ok(await ev(() => document.documentElement.getAttribute('data-skin') === 'lcd' && document.getElementById('i5skin-sel').value === 'lcd'), 'le skin choisi est retenu après rechargement');
  ok(await ev(() => { const r = document.querySelector('.i5k').getBoundingClientRect(); return r.width > 40 && r.height > 40; }), 'potards visibles et dimensionnés sous le skin LCD');
  ok(errs.length === 0, 'aucune erreur JS' + (errs.length ? ' : ' + errs.slice(0, 2).join(' | ') : ''));
  await b.close(); console.log(fail ? fail + ' échec(s) sur ' + n : 'tout est vert (' + n + ')'); process.exit(fail ? 1 : 0);
})();
