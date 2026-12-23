#!/usr/bin/env node
'use strict';
/* TESTS DE CARACTÉRISATION des limites MIDI restantes (docs/22-LIMITES-MIDI-RESTANTES.md).
   Ces tests ne valident PAS un bon comportement : ils FIGENT le comportement ACTUEL, y compris les défauts, pour que
   (1) la documentation ne puisse pas mentir sur le code, (2) une future correction fasse échouer le test volontairement
   (il faudra alors l'inverser et le dire). Chaque assertion est préfixée « LIMITE » quand elle décrit un défaut.
   Niveau : unitaire / simulation (aucun navigateur, aucun matériel). */
const fs = require('fs'), path = require('path');
const { load } = require('./load.js'); const { ok, eq, fin } = require('./h.js');
const { GTS3 } = load();
const T = GTS3.transport;
const IV = 60000 / 120 / 24;                                    // 20,833 ms entre impulsions à 120 BPM

const mkSlave = (o = {}) => { const ev = []; const s = new T.Slave(Object.assign({ onEvent: e => ev.push(e), lossMs: 100, policy: 'freerun' }, o)); return { s, ev }; };
const feeder = (s, t0 = 0) => { let t = t0; return { clk(n = 1) { for (let i = 0; i < n; i++) { s.feed([0xF8], t); t += IV; } }, skip(n) { t += n * IV; }, get t() { return t; } }; };

console.log('== L1 Song Position Pointer (F2) : ignoré');
{
  const ev = []; const sl = () => new T.Slave({ onEvent: e => ev.push(e) });
  const c = new T.Controller({ master: new T.Master({ queue: new GTS3.midi.SendQueue({ now: () => 0 }) }), makeSlave: sl });
  c.setMode('slave', {});
  c.onInput([0xF2, 0x10, 0x00], 0);                          // SPP = 16 « MIDI beats » = pas 16
  eq(ev.length, 0, 'LIMITE : F2 ne produit aucun événement (aucune position retenue)');
  eq(c.ignoredRealtime, 0, 'LIMITE : F2 n\'est pas non plus compté (filtré avant le contrôleur : isRealtime = octet ≥ F8)');
  c.onInput([0xFB], 1);
  ok(ev.length === 1 && ev[0].type === 'continue' && !('pos' in ev[0]) && !('position' in ev[0]), 'LIMITE : Continue ne porte aucune position');
}

console.log('== L2 Continue (FB)');
{
  const { s, ev } = mkSlave(); const f = feeder(s);
  s.feed([0xFA], 0); f.clk(9);                                // 9 impulsions : 2 pas émis (0 et 1), pulse = 9
  s.feed([0xFC], f.t); const idxAtStop = ev.filter(e => e.type === 'step').length;
  f.skip(30); s.feed([0xFB], f.t); const steps0 = ev.filter(e => e.type === 'step').length; f.clk(6);
  const after = ev.filter(e => e.type === 'step').slice(steps0);
  eq(idxAtStop, 2, 'avant le Stop : 2 pas émis');
  ok(s.stepIndex >= 2 && after[0].index === 2, 'esclave : l\'index de pas CONTINUE (2) au lieu de repartir de 0 : la position de la machine est conservée côté horloge');
  eq(after.length, 1, 'Stop à mi-pas (compteur = 9, 3 impulsions après le dernier pas) : Continue reprend le compteur ; sur 6 impulsions, un seul pas, émis à la 4ᵉ impulsion (la grille du maître est conservée)');
  const src = fs.readFileSync(path.join(__dirname, '../../src/ui4.js'), 'utf8');
  ok(/Continue reçu : redémarrage au début/.test(src) && /e\.type === 'start' \|\| e\.type === 'continue'[\s\S]{0,300}v4_startPlay\(\)/.test(src),
    'LIMITE : l\'interface traite Continue comme Start (v4_startPlay → tick 0) : la musique repart du début alors que la machine reprend à sa position');
}

console.log('== L3 ordre des messages de même horodatage (arrêt)');
{
  let T0 = 1000; const calls = [];
  const q = new GTS3.midi.SendQueue({ now: () => T0, horizonMs: 60 });
  q.setPort('A', { id: 'a', name: 'A', caps: { clock: true, transport: true, cc: true, note: true }, send(b, ts) { calls.push({ b: b.slice(), ts }); } });
  q.push('A', [0x90, 60, 100], T0 + 40); q.pump(); q.stopAll();
  const on = calls[0], off = calls[1], cc = calls[2];
  ok(on.ts === 1040 && off.ts === 1040 && (off.b[0] & 0xF0) === 0x80 && cc.b[1] === 123 && cc.ts === 1040,
    'Note-On, Note-Off et CC123 portent LE MÊME horodatage, appelés dans cet ordre : c\'est la seule garantie de la spécification Web MIDI (« same timestamp → order of send() calls »)');
  ok(calls.slice(3).every(x => x.b[1] === 123), 'les autres CC123 suivent');
  ok(true, 'LIMITE : entre messages SANS horodatage (immédiats) et messages futurs, la spécification ne garantit aucun ordre ; la V3 n\'utilise pas MIDIOutput.clear()');
}

console.log('== L4 clockWhenStopped');
{
  const out = []; const q = new GTS3.midi.SendQueue({ now: () => 0 });
  q.setPort('A', { id: 'a', name: 'A', caps: { clock: true, transport: true, cc: true, note: true }, send(b) { out.push(b[0]); } });
  const m = new T.Master({ queue: q, ports: ['A'], clockWhenStopped: true });
  eq(m.step(0, 100), 6, 'la classe Master émet bien des impulsions à l\'arrêt quand l\'option est vraie (test de classe seule)');
  const src = fs.readFileSync(path.join(__dirname, '../../src/ui4.js'), 'utf8');
  ok(/new GTS3\.transport\.Master\(\{ queue: V4\.q \}\)/.test(src), 'LIMITE : l\'interface construit le Master SANS l\'option (clockWhenStopped jamais transmis)');
  ok(!/\.step\(/.test(src.replace(/\/\*[\s\S]*?\*\//g, '').split('function v4Tick')[0]) && /V4\.master\.step\(/.test(src), 'LIMITE : Master.step n\'est appelé que depuis v4Tick (donc seulement pendant la lecture)');
}

console.log('== L5 esclave avec « Suivre le tempo » désactivé');
{
  const { s, ev } = mkSlave({ followTempo: false }); const f = feeder(s);
  s.feed([0xFA], 0); f.clk(30);
  eq(ev.filter(e => e.type === 'tempo').length, 0, 'aucun événement de tempo émis');
  eq(ev.filter(e => e.type === 'step').length, 5, 'les pas sont quand même cadencés par l\'horloge (30 impulsions = 5 pas)');
  const src = fs.readFileSync(path.join(__dirname, '../../src/ui4.js'), 'utf8');
  ok(/V4\.conf\.sync\.followTempo\) \{ const b = clamp\(Math\.round\(e\.bpm\), 100, 220\)/.test(src), 'S.bpm n\'est modifié que si followTempo ; sinon durées de gate et swing (calculées par V2 sur S.bpm) restent sur le tempo interne');
  ok(/nextT = Math\.max\(ac\.currentTime \+ \.02, V4\.lastStepAc \+ stepSec\(S\.bpm\)\)/.test(src), 'LIMITE : le mode « freerun » continue à S.bpm (tempo interne), pas au dernier tempo mesuré, quand followTempo est décoché (le message affiché dit « dernier tempo »)');
}

console.log('== L6 bascule esclave → freerun → esclave : grille des pas');
{
  const phase = (lost) => {
    const { s, ev } = mkSlave(); const f = feeder(s);
    s.feed([0xFA], 0); f.clk(48); const last = f.t - IV; f.skip(lost); s.check(last + 500); f.clk(48);
    const after = ev.filter(e => e.type === 'step' && e.t > last + IV * lost - 1);
    return +((((after[0].t / IV) % 6) + 6) % 6).toFixed(2);
  };
  eq([0, 6, 12].map(phase), [0, 0, 0], 'perte d\'un multiple de 6 impulsions : la grille reste alignée sur celle du maître');
  eq([1, 3, 7, 9, 45].map(phase), [1, 3, 1, 3, 3], 'LIMITE (DÉFAUT) : après une perte de L impulsions, les pas reprennent décalés de (L mod 6) impulsions par rapport au maître (compteur d\'impulsions non resynchronisé)');
}

console.log('== L7 perte puis retour de l\'horloge');
{
  const a = mkSlave({ policy: 'stop' }); const fa = feeder(a.s);
  a.s.feed([0xFA], 0); fa.clk(48); a.s.check(fa.t + 500); fa.skip(10); fa.clk(6);
  const t1 = a.ev.map(e => e.type).filter((x, i, r) => r[i - 1] !== x);
  ok(t1.includes('lost') && t1.includes('stop') && t1[t1.length - 1] === 'recovered' && a.s.running === false, 'politique « stop » : arrêt à la perte ; au retour de l\'horloge le transport reste ARRÊTÉ (il faut un Start)');
  const b = mkSlave({ policy: 'stop', autoStartOnClock: true }); const fb = feeder(b.s);
  b.s.feed([0xFA], 0); fb.clk(48); b.s.check(fb.t + 500); fb.skip(10); fb.clk(2);
  ok(b.ev.some(e => e.type === 'start' && e.auto), 'avec « démarrer sur horloge » : Start automatique au retour (redémarre la musique au début)');
  const c = mkSlave(); const fc = feeder(c.s); c.s.feed([0xFA], 0); fc.clk(48);
  const nT = c.ev.filter(e => e.type === 'tempo').length; c.s.check(fc.t + 500); fc.skip(10); fc.clk(20);
  eq(c.ev.filter(e => e.type === 'tempo').length, nT, 'après retour : l\'estimateur est vidé et le tempo n\'est ré-annoncé que s\'il diffère de ≥ 0,5 BPM (même tempo : silence)');
  ok(c.ev.filter(e => e.type === 'lost').length === 1, 'un seul événement « lost » par perte');
  const d = mkSlave(); d.s.feed([0xFA], 0); d.s.check(10000);
  ok(!d.ev.some(e => e.type === 'lost'), 'avant la toute première impulsion : aucune perte déclarée');
  const e2 = mkSlave(); const fe = feeder(e2.s); fe.clk(48); e2.s.check(fe.t + 5000);
  ok(!e2.ev.some(e => e.type === 'lost'), 'transport arrêté (pas de Start) : pas de détection de perte (volontaire : on ne surveille que quand le transport tourne)');
}
fin();
