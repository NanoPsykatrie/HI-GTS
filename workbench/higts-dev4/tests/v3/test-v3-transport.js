#!/usr/bin/env node
'use strict';
/* MIDI V3 : file d'envoi, maître, esclave, contrôleur anti-boucle — `node tests/v3/test-v3-transport.js`.
   TOUS ces tests sont des SIMULATIONS (ports factices, horloge simulée). Ils ne valident AUCUN comportement matériel. */
const { load } = require('./load.js'), { ok, eq, throws, fin } = require('./h.js');
const { GTS3 } = load(); const { Master, Slave, Controller } = GTS3.transport, M = GTS3.midi;
let T = 0; const now = () => T;
const mk = (names, caps) => { const q = new M.SendQueue({ now, horizonMs: 60 }); const ports = {}; names.forEach(n => { ports[n] = GTS3.ports.mockOut(n, caps && caps[n]); q.setPort(n, ports[n]); }); return { q, ports }; };
const bytesOf = p => p.sent.map(x => x.bytes.join(','));

console.log('== M1 file d\'envoi');
{ T = 0; const { q, ports } = mk(['A']);
  q.push('A', [0x90, 36, 100], 50); q.push('A', [0x80, 36, 0], 150); q.push('A', [0xB0, 74, 64], 200);
  q.pump(); eq(bytesOf(ports.A), ['144,36,100'], 'M1 horizon 60 ms : seul le message à 50 ms part (les autres restent en file)'); ok(q.pending() === 2 && ports.A.sent[0].atMs === 50, 'M1 horodatage exact conservé, 2 messages restent en file');
  T = 100; q.pump(); eq(bytesOf(ports.A), ['144,36,100', '128,36,0'], 'M1 Note-Off envoyé quand il entre dans l\'horizon'); 
  q.push('A', [0x90, 40, 90], 110); T = 105; q.pump(); q.stopAll(); const last = bytesOf(ports.A);
  ok(last.includes('128,40,0'), 'M1 stopAll : Note-Off ciblé pour la note encore ouverte'); ok(ports.A.sent.filter(x => (x.bytes[0] & 0xF0) === 0xB0 && x.bytes[1] === 123).length === 0, 'M1 stopAll : aucun CC123 global sur la sortie partagée'); ok(q.pending() === 0, 'M1 stopAll : file vidée');
  ok(!q.push('A', [0x90, 200, 1], 0) && !q.push('A', [0xF8, 1], 0) && !q.push('A', [], 0) && q.stats.invalid === 3, 'M1 octets invalides refusés et comptés (data > 127, temps réel à 2 octets, vide)'); }
{ T = 0; const { q, ports } = mk(['A']); q.push('A', [0x90, 36, 100], 5); q.push('A', [0x90, 36, 100], 5); q.pump(); ok(ports.A.sent.length === 1 && q.stats.deduped === 1, 'M1 doublon exact (même port, mêmes octets, même instant) évité');
  q.push('A', [0x80, 36, 0], 7); q.push('A', [0xFC], 7); q.push('A', [0x90, 38, 90], 7); q.push('A', [0xFA], 7); q.push('A', [0xF8], 7); q.pump();
  eq(ports.A.sent.slice(1).map(x => x.bytes[0]), [0xFC, 0x80, 0xFA, 0xF8, 0x90], 'M1 à instant égal : Stop, Note-Off, Start, Clock, puis Note-On'); }
{ T = 0; const { q, ports } = mk(['A', 'B'], { B: { clock: false, transport: true } });
  q.push('A', [0xF8], 1); q.push('B', [0xF8], 1); q.push('B', [0xFA], 1); q.push('C', [0x90, 1, 1], 1); q.pump();
  ok(ports.A.sent.length === 1 && ports.B.sent.length === 1 && ports.B.sent[0].bytes[0] === 0xFA, 'M1 capacités : horloge non envoyée à un port qui ne la déclare pas, transport oui'); ok(q.stats.blocked === 1 && q.stats.missing === 1, 'M1 port absent : message abandonné (jamais envoyé ailleurs)'); }
throws(() => new M.SendQueue({ now }).setPort('x', { id: 1 }), 'M1 adaptateur de port invalide refusé');

console.log('== M2 maître');
{ T = 0; const { q, ports } = mk(['A', 'B']); const m = new Master({ queue: q, ports: ['A', 'B'] });
  const bpm = 160, stepMs = 60000 / bpm / 4;
  m.step(0, stepMs); T = 10; q.pump(); ok(ports.A.sent.length === 0, 'M2 pas d\'horloge avant Start (clockWhenStopped = false)');
  m.start(100); for (let s = 0; s < 4; s++) m.step(100 + s * stepMs, stepMs); T = 100; q.pump(); T = 300; q.pump(); T = 500; q.pump();
  const A = ports.A.sent.slice(); ok(A[0].bytes[0] === 0xFA && A[0].atMs === 100, 'M2 Start (FA) envoyé en premier à l\'instant demandé');
  const clocks = A.filter(x => x.bytes[0] === 0xF8); ok(clocks.length === 24, 'M2 4 pas = 24 impulsions (6 par pas)');
  const gaps = clocks.slice(1).map((c, i) => c.atMs - clocks[i].atMs), exp = 60000 / bpm / 24;
  ok(gaps.every(g => Math.abs(g - exp) < 1e-9), 'M2 intervalle d\'horloge = ' + exp.toFixed(4) + ' ms à ' + bpm + ' BPM (24 ppqn)'); ok(J(bytesOf(ports.A)) === J(bytesOf(ports.B)), 'M2 même flux sur les deux sorties choisies');
  eq(m.pulses, 24, 'M2 compteur d\'impulsions');
  m.step(600 + 4 * stepMs, stepMs); m.stop(650); T = 640; q.pump(); const after = ports.A.sent.slice(A.length); ok(after.length === 1 && after[0].bytes[0] === 0xFC, 'M2 Stop : FC envoyé, impulsions programmées mais non parties annulées (' + after.length + ' message)'); }
{ T = 0; const { q, ports } = mk(['A']); const m = new Master({ queue: q, ports: ['A'], clockWhenStopped: true }); m.step(0, 100); T = 0; q.pump(); ok(ports.A.sent.length >= 1, 'M2 option « horloge à l\'arrêt » : impulsions émises sans Start'); m.continue(10); T = 20; q.pump(); ok(bytesOf(ports.A).includes('251'), 'M2 Continue (FB) émis'); }
{ T = 0; const { q, ports } = mk(['A']); const m = new Master({ queue: q, ports: ['A'] }); m.start(0); m.step(0, 100); const s1 = m.start; T = 0; q.pump(); ok(ports.A.sent.filter(x => x.bytes[0] === 0xFA).length === 1, 'M2 un seul Start'); }

console.log('== S1 esclave');
const run = (opts, script) => { const ev = []; const s = new Slave(Object.assign({ onEvent: e => ev.push(e) }, opts)); script(s); return { s, ev }; };
const clocks = (s, n, t0, dt, jit) => { let t = t0; for (let i = 0; i < n; i++) { s.feed([0xF8], t); t += dt + (jit ? jit(i) : 0); } return t; };
{ const dt = 60000 / 125 / 24; const { ev } = run({}, s => { clocks(s, 96, 0, dt); });
  const tp = ev.filter(e => e.type === 'tempo'); ok(tp.length >= 1 && Math.abs(tp[tp.length - 1].bpm - 125) < .05, 'S1 tempo estimé ' + (tp.length ? tp[tp.length - 1].bpm : '—') + ' BPM pour 125 réels (horloge parfaite)');
  ok(ev.filter(e => e.type === 'step').length === 0, 'S1 horloge SANS Start : aucun pas déclenché (transport séparé de l\'horloge)'); }
{ let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296; const dt = 60000 / 140 / 24; const { ev } = run({}, s => { clocks(s, 240, 0, dt, () => (rnd() - .5) * .3 * dt * 2 * .5); });
  const tp = ev.filter(e => e.type === 'tempo').pop(); ok(tp && Math.abs(tp.bpm - 140) < 140 * .03, 'S1 gigue ±15 % sur chaque intervalle : tempo estimé ' + (tp ? tp.bpm : '—') + ' BPM (réel 140, tolérance 3 %)');
  const jump = run({}, s => { let t = clocks(s, 60, 0, 20); clocks(s, 1, t + 400, 20); }).ev.filter(e => e.type === 'tempo'); ok(jump.length === 0 || Math.abs(jump[jump.length - 1].bpm - 125) < 5, 'S1 un intervalle aberrant isolé ne fausse pas le tempo'); }
{ const dt = 20; const { ev } = run({}, s => { s.feed([0xFA], 0); clocks(s, 24, 0, dt); });
  const st = ev.filter(e => e.type === 'step'); ok(ev[0].type === 'start' && st.length === 4 && st.map(e => e.index).join() === '0,1,2,3', 'S1 Start puis 24 impulsions : 4 pas d\'indices 0..3 (un pas toutes les 6 impulsions)'); ok(st[0].t === 0 && st[1].t === 6 * dt, 'S1 le 1er pas tombe sur la 1re impulsion après Start ; pas suivant 6 impulsions plus tard'); }
{ const dt = 20; const { s, ev } = run({}, s => { s.feed([0xFA], 0); let t = clocks(s, 12, 0, dt); s.feed([0xFC], t); t = clocks(s, 12, t, dt); s.feed([0xFB], t); clocks(s, 12, t, dt); });
  const types = ev.filter(e => e.type !== 'tempo').map(e => e.type + (e.type === 'step' ? e.index : '')); eq(types, ['start', 'step0', 'step1', 'stop', 'continue', 'step2', 'step3'], 'S1 Start/Stop/Continue : pas arrêtés pendant Stop, reprise à l\'indice suivant après Continue'); }
{ const dt = 20; let r = run({ followTransport: false }, s => { s.feed([0xFA], 0); clocks(s, 60, 0, dt); }); ok(r.ev.filter(e => e.type === 'step' || e.type === 'start').length === 0 && r.s.ignored === 1, 'S1 followTransport=false : Start ignoré (compté), aucun pas, mais le tempo reste suivi'); ok(r.ev.some(e => e.type === 'tempo'), 'S1 … tempo suivi malgré tout');
  r = run({ followTempo: false }, s => { s.feed([0xFA], 0); clocks(s, 60, 0, dt); }); ok(r.ev.some(e => e.type === 'tempo') && r.ev.filter(e => e.type === 'step').length === 10, 'S1 followTempo=false (dev.3, décision 4) : le tempo est QUAND MÊME mesuré et annoncé (l\'interface décide d\'écrire ou non S.bpm), 10 pas cadencés par l\'horloge');
  r = run({ autoStartOnClock: true }, s => { clocks(s, 12, 0, dt); }); ok(r.ev[0].type === 'start' && r.ev[0].auto && r.ev.filter(e => e.type === 'step').length === 2, 'S1 autoStartOnClock : démarrage sur la 1re impulsion (marqué auto)'); }
console.log('== S2 perte d\'horloge');
{ const dt = 20; let r = run({ lossMs: 300, policy: 'stop' }, s => { s.feed([0xFA], 0); const t = clocks(s, 24, 0, dt); s.check(t + 100); s.check(t + 350); s.check(t + 700); });
  eq(r.ev.filter(e => e.type === 'lost' || e.type === 'stop').map(e => e.type), ['lost', 'stop'], 'S2 perte > 300 ms : « lost » puis arrêt (politique stop), une seule fois'); ok(!r.s.running, 'S2 esclave arrêté');
  r = run({ lossMs: 300, policy: 'freerun' }, s => { s.feed([0xFA], 0); const t = clocks(s, 24, 0, dt); s.check(t + 400); }); ok(r.s.running && r.ev.some(e => e.type === 'lost') && !r.ev.some(e => e.type === 'stop'), 'S2 politique freerun : perte signalée, transport conservé (le séquenceur interne continue)');
  r = run({ lossMs: 300, policy: 'freerun' }, s => { s.feed([0xFA], 0); let t = clocks(s, 24, 0, dt); s.check(t + 400); clocks(s, 6, t + 500, dt); }); ok(r.ev.some(e => e.type === 'recovered') && !r.s.lost, 'S2 retour de l\'horloge : « recovered », compteur d\'intervalles réinitialisé');
  r = run({ lossMs: 300 }, s => { s.check(1e6); }); ok(r.ev.length === 0, 'S2 aucune perte déclarée avant la première impulsion'); r = run({ lossMs: 300 }, s => { clocks(s, 24, 0, dt); s.check(1e6); }); ok(!r.ev.some(e => e.type === 'lost'), 'S2 aucune perte déclarée si le transport est arrêté'); }

console.log('== C1 contrôleur : un seul mode, pas de boucle');
{ T = 0; const { q, ports } = mk(['A', 'B']); const master = new Master({ queue: q, ports: [] }); const evs = [];
  const c = new Controller({ master, makeSlave: conf => new Slave({ onEvent: e => evs.push(e), lossMs: conf.lossMs }) });
  c.setMode('master', { outputs: ['A'] }); ok(master.ports.join() === 'A', 'C1 maître : sorties choisies');
  c.onInput([0xF8], 0); c.onInput([0xFA], 0); ok(c.ignoredRealtime === 2 && evs.length === 0, 'C1 maître : horloge/Start entrants IGNORÉS et comptés (anti-boucle)');
  master.start(0); master.step(0, 100); c.setMode('slave', { lossMs: 500 }); T = 10; q.pump();
  ok(bytesOf(ports.A).includes('252'), 'C1 quitter le mode maître en marche : Stop envoyé'); ok(master.ports.length === 0, 'C1 esclave : le maître n\'a plus aucune sortie');
  const n0 = ports.A.sent.length; master.start(20); master.step(20, 100); T = 100; q.pump(); ok(ports.A.sent.length === n0, 'C1 esclave : aucun message temps réel émis (pas de renvoi d\'horloge)');
  c.onInput([0xFA], 0); for (let i = 0; i < 12; i++) c.onInput([0xF8], i * 20); ok(evs.some(e => e.type === 'start') && evs.filter(e => e.type === 'step').length === 2, 'C1 esclave : traite Start et impulsions');
  c.setMode('internal', {}); c.onInput([0xFA], 5); ok(evs.filter(e => e.type === 'start').length === 1, 'C1 interne : entrées temps réel ignorées'); throws(() => c.setMode('zzz', {}), 'C1 mode inconnu refusé'); }
console.log('== C2 boucle simulée A (maître) -> B (esclave) et retour');
{ T = 0; const A = mk(['out']); const mA = new Master({ queue: A.q, ports: ['out'] }); const evB = [];
  const B = new Controller({ master: new Master({ queue: mk([]).q, ports: [] }), makeSlave: () => new Slave({ onEvent: e => evB.push(e) }) }); B.setMode('slave', { lossMs: 500 });
  const bpm = 150, stepMs = 60000 / bpm / 4; mA.start(0); for (let s = 0; s < 32; s++) mA.step(s * stepMs, stepMs); T = 1e6; A.q.pump();
  A.ports.out.sent.forEach(x => B.onInput(x.bytes, x.atMs));          // « câble » A -> B
  const steps = evB.filter(e => e.type === 'step'); ok(steps.length === 32, 'C2 B reçoit 32 pas de A'); ok(steps.every((e, i) => Math.abs(e.t - i * stepMs) < 1e-6), 'C2 les pas de B tombent aux instants des pas de A (simulation sans latence)');
  const tp = evB.filter(e => e.type === 'tempo').pop(); ok(tp && Math.abs(tp.bpm - bpm) < .05, 'C2 B suit le tempo de A : ' + (tp && tp.bpm) + ' BPM');
  // retour : B ne renvoie rien ; si l'on rebranche la sortie de A sur A (maître), rien ne boucle
  const A2 = mk(['out']); const mm = new Master({ queue: A2.q, ports: ['out'] }); const cc = new Controller({ master: mm, makeSlave: () => null }); cc.setMode('master', { outputs: ['out'] }); mm.start(0); mm.step(0, 100); T = 1e6; A2.q.pump(); const n = A2.ports.out.sent.length;
  A2.ports.out.sent.slice().forEach(x => cc.onInput(x.bytes, x.atMs)); T = 2e6; A2.q.pump(); ok(A2.ports.out.sent.length === n && cc.ignoredRealtime === n, 'C2 renvoi de la sortie du maître vers sa propre entrée : ' + n + ' messages ignorés, aucun nouvel envoi (pas de boucle)'); }

console.log('== W avertissements de configuration');
{ const S = { tracks: [{ id: 'acid', name: 'ACID', type: 'acid', ch: 1 }, { id: 'lead', name: 'LEAD', type: 'lead', ch: 1 }, { id: 'kick', name: 'KICK', type: 'drum', ch: 10 }, { id: 'clap', name: 'CLAP', type: 'drum', ch: 10 }] };
  const c = M.sanitizeConf({ sync: { mode: 'slave', input: 'X', outputs: ['X'] }, routes: { kick: { port: 'Absent' } } }, []);
  const w = M.warnings(c, { outputs: ['X'], inputs: ['X'] }, S); ok(w.some(x => /même nom/.test(x)) && w.some(x => /renvoyée/.test(x)) && w.some(x => /absent/.test(x)) && w.some(x => /Conflit : ACID \+ LEAD/.test(x)), 'W boucle possible, pas de Thru, port absent, conflit mélodique détectés');
  ok(!w.some(x => /KICK \+ CLAP/.test(x)), 'W batterie partagée sur un canal : pas un conflit'); ok(M.warnings(M.sanitizeConf({ sync: { mode: 'master' } }, []), {}, S).some(x => /sans sortie/.test(x)), 'W maître sans sortie signalé');
  const bad = M.sanitizeConf({ sync: { mode: 'zzz', lossMs: 1, outputs: [1, 'a', 'a'] }, routes: { banjo: { port: 'x' } } }, []); ok(bad.sync.mode === 'internal' && bad.sync.lossMs === 100 && bad.sync.outputs.join() === 'a' && !bad.routes.banjo, 'W configuration hostile assainie'); }
console.log('== M3 propriété des notes et identité des adaptateurs');
{ T = 0; const q = new M.SendQueue({ now, horizonMs: 60 });
  const A = GTS3.ports.mockOut('Route'), B = GTS3.ports.mockOut('Route');
  q.setPort('Route', A); q.push('Route', [0x90, 60, 100], 0, { owner: 'acid_1' }); q.pump();
  q.setPort('Route', B); q.stopAll();
  ok(bytesOf(A).includes('128,60,0'), 'M3 remplacement : Note-Off renvoyé à l’adaptateur A qui a reçu le Note-On');
  ok(!bytesOf(B).includes('128,60,0'), 'M3 remplacement : aucun Note-Off envoyé au nouvel adaptateur B');
  ok(q.ledger.length === 0, 'M3 remplacement : ledger vidé seulement après fermeture réussie'); }
{ T = 0; const q = new M.SendQueue({ now, horizonMs: 60 });
  const A = GTS3.ports.mockOut('Route'), B = GTS3.ports.mockOut('Route'); q.setPort('Route', A);
  q.push('Route', [0x90, 65, 100], 0, { owner: 'acid_1' }); q.push('Route', [0x80, 65, 0], 100, { owner: 'acid_1' }); q.pump();
  q.setPort('Route', B); T = 100; q.pump();
  ok(bytesOf(A).includes('128,65,0'), 'M3 Note-Off déjà programmé après remplacement : reste lié à l’adaptateur d’origine');
  ok(!bytesOf(B).includes('128,65,0'), 'M3 Note-Off programmé : jamais redirigé vers le nouvel adaptateur'); }
{ T = 0; const q = new M.SendQueue({ now, horizonMs: 60 });
  const A = GTS3.ports.mockOut('Route'); q.setPort('Route', A);
  q.push('Route', [0x90, 61, 100], 0, { owner: 'acid_1' }); q.pump(); q.removePort('Route'); q.stopAll();
  ok(bytesOf(A).includes('128,61,0'), 'M3 déconnexion logique : fermeture via la référence d’adaptateur d’origine');
  ok(q.ledger.length === 0, 'M3 déconnexion logique : état fermé retiré du ledger'); }
{ T = 0; const q = new M.SendQueue({ now, horizonMs: 60 });
  const A = GTS3.ports.mockOut('Route'); q.setPort('Route', A);
  q.push('Route', [0x90, 62, 100], 0, { owner: 'acid_1' }); q.push('Route', [0x90, 63, 100], 0, { owner: 'lead_1' }); q.pump();
  eq(q.stopOwner('acid_1'), 1, 'M3 stopOwner ferme une note appartenant à la piste demandée');
  ok(bytesOf(A).includes('128,62,0') && !bytesOf(A).includes('128,63,0'), 'M3 stopOwner ne ferme pas la note de l’autre piste');
  q.stopAll(); ok(bytesOf(A).includes('128,63,0'), 'M3 stopAll ferme ensuite la note restante'); }
{ T = 0; const q = new M.SendQueue({ now, horizonMs: 60 });
  const A = GTS3.ports.mockOut('Route'); A.send = () => { throw new Error('disconnected'); }; q.setPort('Route', A);
  q.push('Route', [0x90, 64, 100], 0, { owner: 'acid_1' }); q.pump();
  ok(q.stats.sendErrors === 1 && q.ledger.length === 0, 'M3 échec Note-On : erreur comptée, aucune note fantôme dans le ledger'); }
// Régressions P0 MIDI13 : ownership strict, déduplication isolée et retrait de port.
console.log('== M4 isolation stricte des propriétaires MIDI');
{ T = 0; const q = new M.SendQueue({ now, horizonMs: 60 }); const A = GTS3.ports.mockOut('Route'); q.setPort('Route', A);
  q.push('Route', [0xB0, 74, 64], 0, { owner: 'acid_1' }); q.push('Route', [0xB0, 74, 64], 0, { owner: 'lead_1' }); q.pump();
  eq(A.sent.filter(x => x.bytes[0] === 0xB0).length, 2, 'M4 déduplication : deux propriétaires distincts conservent leurs messages identiques');
  q.push('Route', [0x90, 67, 100], 0, { owner: 'acid_1' }); q.push('Route', [0x90, 68, 100], 0, { owner: 'lead_1' }); q.pump();
  eq(A.sent.filter(x => x.bytes[0] === 0x90).length, 2, 'M4 deux propriétaires sur deux notes : les Note-On sont conservés');
  q.push('Route', [0x80, 67, 0], 1); q.pump();
  ok(q.ledger.filter(x => !x.off && (x.note === 67 || x.note === 68)).length === 2, 'M4 Note-Off sans propriétaire ne ferme aucune note possédée');
  q.push('Route', [0x80, 67, 0], 2, { owner: 'acid_1' }); q.pump();
  eq(q.ledger.filter(x => !x.off).map(x => [x.owner, x.note]), [['lead_1', 68]], 'M4 Note-Off propriétaire ferme uniquement la note du propriétaire');
}
{ T = 0; const q = new M.SendQueue({ now, horizonMs: 60 }); const A = GTS3.ports.mockOut('Route'); q.setPort('Route', A);
  q.push('Route', [0x90, 69, 100], 0, { owner: 'acid_1' }); q.pump();
  q.push('Route', [0x90, 70, 100], 100, { owner: 'acid_1' }); q.push('Route', [0x80, 69, 0], 200, { owner: 'acid_1' });
  eq(q.removePort('Route'), 1, 'M4 retrait du port ferme immédiatement les notes déjà ouvertes');
  eq(q.pending(), 0, 'M4 retrait du port annule tous les messages encore en attente');
  ok(A.sent.some(x => x.bytes.join(',') === '128,69,0'), 'M4 fermeture envoyée à l’adaptateur d’origine');
  eq(q.ledger.length, 0, 'M4 ledger vidé après fermeture réussie');
}
{ T = 0; const q = new M.SendQueue({ now, horizonMs: 60 }); const A = GTS3.ports.mockOut('Route'); q.setPort('Route', A);
  q.push('Route', [0x90, 71, 100], 0, { owner: 'acid_1' }); q.pump();
  A.send = () => { throw new Error('disconnected'); };
  eq(q.removePort('Route'), 0, 'M4 déconnexion physique : fermeture non revendiquée si send échoue');
  eq(q.ledger.length, 1, 'M4 note non fermée conservée comme unresolved dans le ledger');
}
console.log('== M5 collision de note sur même port/canal');
{ T = 0; const q = new M.SendQueue({ now, horizonMs: 60 }); const A = GTS3.ports.mockOut('Route'); q.setPort('Route', A);
  q.push('Route', [0x90, 67, 100], 0, { owner: 'acid_1', noteId: 'acid-note-1' });
  q.push('Route', [0x90, 67, 90], 0, { owner: 'lead_1', noteId: 'lead-note-1' });
  q.push('Route', [0x80, 67, 0], 10, { owner: 'lead_1', noteId: 'lead-note-1' });
  q.pump();
  eq(A.sent.filter(x => (x.bytes[0] & 0xF0) === 0x90).length, 1, 'M5 une seule Note-On acceptée pour une même note/canal simultanée');
  eq(q.stats.noteConflicts, 1, 'M5 collision détectée et comptée');
  T = 10; q.pump();
  eq(A.sent.filter(x => (x.bytes[0] & 0xF0) === 0x80).length, 0, 'M5 Note-Off de la note rejetée supprimé, la note acceptée reste intacte');
  eq(q.ledger.filter(x => !x.off).map(x => x.owner), ['acid_1'], 'M5 le propriétaire accepté reste seul au ledger');
  q.stopOwner('acid_1');
  eq(A.sent.filter(x => (x.bytes[0] & 0xF0) === 0x80).length, 1, 'M5 fermeture ciblée de la note réellement ouverte');
}
console.log('== M6 fermeture impossible : état unresolved conservé');
{ T = 0; const q = new M.SendQueue({ now, horizonMs: 60 }); const A = GTS3.ports.mockOut('Route'); q.setPort('Route', A);
  q.push('Route', [0x90, 72, 100], 0, { owner: 'acid_1', noteId: 'acid-unresolved-1' }); q.pump();
  A.send = () => { throw new Error('disconnected'); };
  eq(q.stopOwner('acid_1'), 0, 'M6 fermeture impossible : aucun succès revendiqué');
  ok(q.ledger.length === 1 && q.ledger[0].unresolved === true, 'M6 ledger conserve la note non confirmée fermée');
  eq(q.stats.sendErrors, 1, 'M6 erreur de fermeture comptée');
  const B = GTS3.ports.mockOut('Route'); q.setPort('Route', B);
  ok(q.ledger.length === 1 && q.ledger[0].adapter === A, 'M6 remplacement : l’ancienne note reste attachée à l’ancien adaptateur');
  q.push('Route', [0x90, 72, 90], 0, { owner: 'lead_1', noteId: 'lead-after-reconnect' });
  q.push('Route', [0x80, 72, 0], 10, { owner: 'lead_1', noteId: 'lead-after-reconnect' });
  q.pump();
  eq(B.sent.length, 0, 'M6 tant que l’ancienne note est unresolved sur le même port logique, le même pitch reste bloqué');
  eq(q.stats.noteConflicts, 1, 'M6 conflit de reconnexion détecté');
  q.stopAll();
  ok(!B.sent.some(x => (x.bytes[0] & 0xF0) === 0x80), 'M6 aucun Note-Off ancien redirigé vers le nouvel adaptateur');
}
fin();
function J(o) { return JSON.stringify(o); }
