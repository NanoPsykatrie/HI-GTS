#!/usr/bin/env node
'use strict';
/* GTS 3.0.0-dev.3 — correction des limites MIDI de docs/22 (décisions 1 à 5, « appliquer les recommandations »).
   Ce fichier ÉTAIT le test de caractérisation de la dev.2 (il figeait les défauts) ; conformément à la règle écrite dedans, chaque assertion de
   défaut est ici INVERSÉE et dite telle (« dev.2 : … → dev.3 : … »). Les points non modifiés (L3 ordre à l'arrêt) restent caractérisés.
   Niveau : unitaire / simulation (aucun navigateur, aucun matériel). Rien ici ne valide un comportement sur machine réelle. */
const fs = require('fs'), path = require('path');
const { load } = require('./load.js'); const { ok, eq, fin } = require('./h.js');
const { GTS3 } = load();
const T = GTS3.transport;
const IV = 60000 / 120 / 24;                                    // 20,833 ms entre impulsions à 120 BPM
const SRC = f => fs.readFileSync(path.join(__dirname, '../../src', f), 'utf8');

const mkSlave = (o = {}) => { const ev = []; const s = new T.Slave(Object.assign({ onEvent: e => ev.push(e), lossMs: 100, policy: 'freerun' }, o)); return { s, ev }; };
const feeder = (s, t0 = 0) => { let t = t0; return { clk(n = 1) { for (let i = 0; i < n; i++) { s.feed([0xF8], t); t += IV; } }, skip(n) { t += n * IV; }, get t() { return t; } }; };
const spp = n => [0xF2, n & 127, (n >> 7) & 127];

console.log('== L1 Song Position Pointer (F2) — dev.2 : ignoré → dev.3 : pris en compte');
{
  const ev = []; const sl = () => new T.Slave({ onEvent: e => ev.push(e) });
  const c = new T.Controller({ master: new T.Master({ queue: new GTS3.midi.SendQueue({ now: () => 0 }) }), makeSlave: sl });
  c.setMode('slave', {});
  c.onInput(spp(16), 0);
  eq(ev.map(e => [e.type, e.pos]), [['spp', 16]], 'F2 (16 MIDI beats) produit un événement spp de position 16 pas');
  c.onInput([0xFB], 1);
  ok(ev[1].type === 'continue' && ev[1].pos === 16, 'Continue après SPP : reprise à la position 16');
  [0, 1, 127, 128, 16383].forEach(n => { const r = mkSlave(); r.s.feed(spp(n), 0); eq(r.ev[0].pos, n, 'SPP 14 bits : valeur ' + n + ' relue exactement (LSB, MSB)'); });
  const m = mkSlave(); m.s.feed([0xF2, 5], 0); m.s.feed([0xF2, 5, 200], 1); m.s.feed([0xF2], 2);
  ok(m.ev.length === 0 && m.s.malformed === 3, 'SPP malformé (tronqué, octet > 127) : ignoré et compté, aucune exception');
  const nf = mkSlave({ followTransport: false }); nf.s.feed(spp(8), 0); ok(nf.ev.length === 0 && nf.s.ignored === 1, 'followTransport=false : SPP ignoré (compté)');
  const mm = new T.Controller({ master: new T.Master({ queue: new GTS3.midi.SendQueue({ now: () => 0 }) }), makeSlave: sl }); mm.setMode('master', { outputs: [] }); mm.onInput(spp(3), 0);
  eq(mm.ignoredRealtime, 1, 'en mode maître le SPP entrant est compté et ignoré (anti-boucle, comme l\'horloge)');
}

console.log('== L2 Continue (FB) et reprise — dev.2 : l\'interface redémarrait à 0 → dev.3 : reprise à la position');
{
  const { s, ev } = mkSlave(); const f = feeder(s);
  s.feed([0xFA], 0); f.clk(9);
  s.feed([0xFC], f.t); f.skip(30); s.feed([0xFB], f.t);
  const cont = ev.find(e => e.type === 'continue'); eq(cont.pos, 2, 'Continue sans SPP (décision 5) : reprend à la DERNIÈRE position jouée (prochain pas = 2), pas à 0');
  const n0 = ev.filter(e => e.type === 'step').length; f.clk(6);
  const after = ev.filter(e => e.type === 'step').slice(n0); eq([after.length, after[0].index], [1, 2], 'le pas 2 est émis à la prochaine frontière de la grille du maître (pas de pas dupliqué ni manquant)');
  const r = mkSlave(); const g = feeder(r.s); r.s.feed([0xFA], 0); g.clk(30); r.s.feed([0xFC], g.t); r.s.feed(spp(40), g.t); r.s.feed([0xFB], g.t); const n1 = r.ev.filter(e => e.type === 'step').length; g.clk(13);
  const st = r.ev.filter(e => e.type === 'step').slice(n1); eq(st.map(e => e.index), [40, 41, 42], 'SPP 40 puis Continue : les pas reprennent à 40, 41, 42 (une impulsion sur 6)');
  const r2 = mkSlave(); const h2 = feeder(r2.s); r2.s.feed([0xFA], 0); h2.clk(12); r2.s.feed(spp(100), h2.t); h2.clk(1);
  eq(r2.ev.filter(e => e.type === 'step').pop().index, 100, 'SPP pendant la lecture : saut à la position reçue au pas suivant');
  const ui = SRC('ui4.js');
  ok(/e\.type === 'continue' && e\.pos > 0\) v4Seek\(e\.pos\)/.test(ui) && !/Continue reçu : redémarrage au début/.test(ui), 'interface : Continue appelle v4Seek(position) au lieu de repartir à 0 (le message « redémarrage au début » a disparu)');
  ok(/if \(e\.index !== tick\) v4Seek\(e\.index\)/.test(ui), 'interface : la position de la machine fait foi à chaque pas (SPP en lecture, perte d\'horloge)');
}

console.log('== L2b état d\'évolution à la reprise (moteur V2 inchangé) : evoBar rejoué mesure par mesure = lecture continue');
{
  const { E } = load();
  const S = E.newState(); S.evo.on = true; S.evo.amt = .6; S.evo.bars = 2; S.seed = 4242; E.generateAll(S);
  const cont = E.playState(S), pos = 16 * 9 + 5;
  for (let tk = 0; tk < pos; tk++) E.tickEvents(S, cont.P, cont.B, tk);
  const seek = E.playState(S); for (let b = 1; b <= Math.floor((pos - 1) / 16); b++) E.evoBar(S, seek.P, seek.B, b);
  eq(JSON.stringify(seek.P.tracks), JSON.stringify(cont.P.tracks), 'v4Seek : l\'état P reconstruit à la position ' + pos + ' est identique à celui d\'une lecture continue');
  const pos2 = 16 * 4;
  const c2 = E.playState(S); for (let tk = 0; tk < pos2; tk++) E.tickEvents(S, c2.P, c2.B, tk);
  const s2 = E.playState(S); for (let b = 1; b <= Math.floor((pos2 - 1) / 16); b++) E.evoBar(S, s2.P, s2.B, b);
  eq(JSON.stringify(s2.P.tracks), JSON.stringify(c2.P.tracks), 'idem exactement sur une frontière de mesure (' + pos2 + ' : la mesure 4 est appliquée par tickEvents au premier pas, pas deux fois)');
}

console.log('== L3 ordre des messages de même horodatage (arrêt) — inchangé, toujours non mesuré hors simulation');
{
  let T0 = 1000; const calls = [];
  const q = new GTS3.midi.SendQueue({ now: () => T0, horizonMs: 60 });
  q.setPort('A', { id: 'a', name: 'A', caps: { clock: true, transport: true, cc: true, note: true }, send(b, ts) { calls.push({ b: b.slice(), ts }); } });
  q.push('A', [0x90, 60, 100], T0 + 40); q.pump(); q.stopAll();
  const on = calls[0], off = calls[1];
  ok(calls.length === 2 && on.ts === 1040 && off.ts === 1040 && (off.b[0] & 0xF0) === 0x80, 'Stop : Note-On futur puis Note-Off ciblé au même horodatage, sans CC123 global');
  ok(!calls.some(x => (x.b[0] & 0xF0) === 0xB0 && x.b[1] === 123), 'Stop : aucun CC123 sur une sortie MIDI potentiellement partagée');
}
console.log('== L3b non-interférence V2/V3 et réconciliation hors transport');
{
  const audio = SRC('audio.js'), ui4 = SRC('ui4.js'), ui5 = SRC('ui5.js');
  const stop = ui4.slice(ui4.indexOf('function v4StopLegacyWithoutGlobalPanic()'), ui4.indexOf('stopPlay = function ()'));
  ok(stop.length > 0 && /bytes\[1\] === 123/.test(stop) && /midiOut = \{/.test(stop), 'Stop V3 : le wrapper masque les CC123 globaux sans modifier audio.js');
  ok(/const v3OwnsOutput = midi13RouteActive/.test(stop) && /if \(!v3OwnsOutput\) \{ v4_stopPlay\(\); return; \}/.test(stop), 'Stop V2 seul : chemin historique conservé ; filtrage global réservé à une sortie possédée par V3');
  ok(/function midiStopAll\(\)/.test(audio), 'V2 : fonction historique préservée dans audio.js (contrôle SHA par test-v2-intact)');
  ok(/setInterval\(i5Midi13ReconcileOwners, 25\)/.test(ui5), 'MIDI13 : réconciliation indépendante du scheduler, y compris transport arrêté');
  ok(/previous\.track !== track/.test(ui5), 'MIDI13 : remplacement d’objet de piste avec trackId réutilisé détecté');
  ok(/noteId: 'midi13-'/.test(ui5), 'MIDI13 : chaque paire Note-On/Off possède une identité d’événement');
}

console.log('== L4 clockWhenStopped — dev.2 : sans effet dans l\'application → dev.3 : horloge à l\'arrêt');
{
  const out = []; const q = new GTS3.midi.SendQueue({ now: () => 0 });
  q.setPort('A', { id: 'a', name: 'A', caps: { clock: true, transport: true, cc: true, note: true }, send(b, ts) { out.push([b[0], ts]); } });
  const m = new T.Master({ queue: q, ports: ['A'] });
  eq(m.idle(0), 0, 'option désactivée : aucune impulsion à l\'arrêt');
  m.setClockWhenStopped(true); eq([m.idle(0), m.idle(20.8333)], [1, 1], 'option active : une impulsion par appel à l\'arrêt');
  q.pump(); ok(out.length === 2 && out.every(x => x[0] === 0xF8), 'les impulsions partent sur le port, sans Start');
  m.start(100); eq(m.idle(200), 0, 'pendant la lecture (running) idle() n\'émet rien : la cadence passe par step()');
  m.stop(300); eq(m.idle(400), 1, 'après Stop l\'horloge continue');
  const ui = SRC('ui4.js');
  ok(/function v4Idle\(\)/.test(ui) && /setInterval\(v4Idle, 25\)/.test(ui) && /Horloge continue à l\\'arrêt/.test(ui), 'interface : minuteur v4Idle indépendant de la lecture + case « Horloge continue à l\'arrêt »');
  ok(/V4\.q\.cancel\(m => m\.meta && m\.meta\.idle\)/.test(ui), 'au Play et en quittant le mode maître, les impulsions d\'attente non parties sont annulées');
}

console.log('== L5 esclave : base de temps — dev.2 : S.bpm → dev.3 : tempo mesuré');
{
  const { s, ev } = mkSlave({ followTempo: false }); const f = feeder(s);
  s.feed([0xFA], 0); f.clk(30);
  ok(ev.filter(e => e.type === 'tempo').length === 1 && Math.abs(ev.find(e => e.type === 'tempo').bpm - 120) < .05, 'même avec followTempo=false le tempo est mesuré et annoncé (120 BPM)');
  eq(ev.filter(e => e.type === 'step').length, 5, 'les pas restent cadencés par l\'horloge (30 impulsions = 5 pas)');
  const ui = SRC('ui4.js');
  ok(/const v4Bpm = \(\) => \(V4\.ctrl && V4\.ctrl\.mode === 'slave' && V4\.tempo \? clamp\(V4\.tempo, 30, 400\) : S\.bpm\)/.test(ui), 'v4Bpm : en esclave, base de temps = tempo mesuré (30–400), sinon S.bpm');
  ok(/v4WithBpm\(\(\) => v4_scheduleTick\(tk, t0\)\)/.test(ui) && /v4WithBpm\(v4_sched\)/.test(ui), 'durées/swing (scheduleTick) et freerun (sched) calculés sous v4Bpm ; S.bpm est restauré aussitôt (jamais écrit par cette voie)');
  ok(/stepSec\(v4Bpm\(\)\)/.test(ui), 'freerun : reprise « au dernier tempo mesuré » (le message affiché est maintenant vrai)');
  const gate = (real, internal) => ({ real: 60 / real / 4, dur: .5 * 60 / real / 4, internal: .5 * 60 / internal / 4 });
  const g = gate(90, 100); ok(Math.abs(g.dur / g.internal - 100 / 90) < 1e-12 && Math.abs((g.internal / g.dur - 1) + .1) < .001, 'rappel du défaut corrigé : à 90 BPM mesurés avec S.bpm borné à 100, la gate était 10 % trop courte (maintenant calculée sur 90)');
}

console.log('== L6 bascule esclave → freerun → esclave : grille des pas — dev.2 : décalage (L mod 6) → dev.3 : aligné');
{
  const phase = (lost) => {
    const { s, ev } = mkSlave(); const f = feeder(s);
    s.feed([0xFA], 0); f.clk(48); const last = f.t - IV; f.skip(lost); s.check(last + 500); f.clk(48);
    const after = ev.filter(e => e.type === 'step' && e.t > last + IV * lost - 1);
    return { ph: +((((after[0].t / IV) % 6) + 6) % 6).toFixed(2), idx: after[0].index, tIdx: Math.round(after[0].t / IV / 6) };
  };
  eq([0, 6, 12, 1, 3, 7, 9, 45].map(l => phase(l).ph), [0, 0, 0, 0, 0, 0, 0, 0], 'phase de grille après une perte de L impulsions (L = 0,6,12 puis 1,3,7,9,45) : toujours 0 (dev.2 : 1, 3, 1, 3, 3)');
  eq([1, 3, 7, 9, 45].map(l => { const p = phase(l); return p.idx - p.tIdx; }), [0, 0, 0, 0, 0], 'l\'INDEX de pas (donc la position de mesure) est aussi aligné sur le temps du maître');
  const r = mkSlave(); const f = feeder(r.s); r.s.feed([0xFA], 0); f.clk(48); const last = f.t - IV; f.skip(45); r.s.check(last + 500); f.clk(2);
  eq(r.ev.find(e => e.type === 'recovered').missed, 45, 'le nombre d\'impulsions manquantes estimé (45) est annoncé');
  const k = mkSlave(); const fk = feeder(k.s); k.s.feed([0xFA], 0); fk.clk(48); const l2 = fk.t - IV; fk.skip(400); k.s.check(l2 + 500); fk.clk(2); ok(k.ev.find(e => e.type === 'recovered').missed === 400, 'coupure longue (400 impulsions) : réalignée sans accumulation d\'erreur');
}

console.log('== L7 perte puis retour de l\'horloge — politique « stop » inchangée');
{
  const a = mkSlave({ policy: 'stop' }); const fa = feeder(a.s);
  a.s.feed([0xFA], 0); fa.clk(48); a.s.check(fa.t + 500); fa.skip(10); fa.clk(6);
  const t1 = a.ev.map(e => e.type).filter((x, i, r) => r[i - 1] !== x);
  ok(t1.includes('lost') && t1.includes('stop') && t1[t1.length - 1] === 'recovered' && a.s.running === false, 'politique « stop » : arrêt à la perte ; au retour le transport reste ARRÊTÉ (il faut un Start ou un Continue)');
  const cont = (() => { a.s.feed([0xFB], fa.t); return a.ev[a.ev.length - 1]; })(); ok(cont.type === 'continue' && cont.pos > 0, 'un Continue après cette perte reprend à la position conservée (pas à 0)');
  const b = mkSlave({ policy: 'stop', autoStartOnClock: true }); const fb = feeder(b.s);
  b.s.feed([0xFA], 0); fb.clk(48); b.s.check(fb.t + 500); fb.skip(10); fb.clk(2);
  ok(b.ev.some(e => e.type === 'start' && e.auto), 'avec « démarrer sur horloge » : Start automatique au retour (redémarre la musique au début)');
  const d = mkSlave(); d.s.feed([0xFA], 0); d.s.check(10000);
  ok(!d.ev.some(e => e.type === 'lost'), 'avant la toute première impulsion : aucune perte déclarée');
  const e2 = mkSlave(); const fe = feeder(e2.s); fe.clk(48); e2.s.check(fe.t + 5000);
  ok(!e2.ev.some(e => e.type === 'lost'), 'transport arrêté (pas de Start) : pas de détection de perte (volontaire)');
}

console.log('== Maître : Start/Stop uniquement (aucun SPP ni Continue émis par l\'interface)');
{
  const ui = SRC('ui4.js');
  ok(!/master\.continue\(/.test(ui) && !/0xF2/.test(ui.replace(/\/\*[\s\S]*?\*\//g, '')), 'GTS maître n\'envoie ni FB ni F2 : une machine esclave qui ignore le SPP (cas connu de la RS7000 en horloge externe) repart toujours de son début, comme GTS');
}
console.log('== L9 Continue après un arrêt : pas de fausse « perte » due à l\'ancienne impulsion');
{
  const r = mkSlave(); const f = feeder(r.s); f.clk(30); r.s.feed([0xFC], f.t);
  r.s.feed(spp(40), f.t + 5000); r.s.feed([0xFB], f.t + 5001);
  r.s.check(f.t + 5001 + 150);                                   // 150 ms après Continue, lossMs = 100 : aucune horloge reçue depuis
  ok(!r.ev.some(e => e.type === 'lost'), 'après Stop + SPP + Continue, l\'ancienne dernière impulsion ne déclenche pas « perdue » (dev.3)');
}

fin();
