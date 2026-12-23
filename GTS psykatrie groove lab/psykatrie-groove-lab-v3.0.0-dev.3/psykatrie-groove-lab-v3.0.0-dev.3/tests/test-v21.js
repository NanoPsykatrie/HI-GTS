#!/usr/bin/env node
'use strict';
/* Tests v2.1 : routage MIDI (canal, Program Change, CC). `node tests/test-v21.js` */
const E = require('../src/engine.js');
let fail = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('ÉCHEC  ' + m); } else console.log('ok     ' + m); };
const J = o => JSON.stringify(o);

// parseCC
ok(J(E.parseCC('74=100, 71=40')) === J([{ n: 74, v: 100 }, { n: 71, v: 40 }]), 'parseCC : liste valide');
ok(E.parseCC('') .length === 0, 'parseCC : vide = aucun CC');
ok(E.parseCC('128=1') === null && E.parseCC('1=200') === null && E.parseCC('abc') === null && E.parseCC('1=2=3') === null, 'parseCC : valeurs hors 0-127 ou mal formées refusées');
ok(E.parseCC('1=1,2=2,3=3,4=4,5=5,6=6,7=7,8=8,9=9') === null, 'parseCC : 9 contrôleurs refusés (max 8)');

// états par défaut et migration
const S = E.newState();
ok(S.tracks.every(t => t.pc === -1 && Array.isArray(t.cc) && t.cc.length === 0), 'newState : pc=-1, cc=[] sur toutes les pistes');
const old = JSON.parse(J(S)); old.v = 1; old.tracks.forEach(t => { delete t.pc; delete t.cc; });
const m = E.migrate(old);
ok(m.tracks.every(t => t.pc === -1 && t.cc.length === 0), 'migrate : projet sans routage reçoit les valeurs par défaut');
ok(J(E.tr(m, 'acid').ch) === '1' && E.tr(m, 'kick').ch === 10, 'migrate : canaux existants conservés');

// canal par piste dans les événements et dans le SMF
const T = E.newState(); E.applyStyle(T, 'core'); E.generateAll(T);
E.tr(T, 'acid').ch = 5; E.tr(T, 'kick').ch = 11;
const ev = E.renderEvents(T, 2, false);
ok(ev.filter(e => e.id === 'acid').every(e => e.ch === 5) && ev.filter(e => e.id === 'kick').every(e => e.ch === 11), 'événements : canal de la piste utilisé');
// lecture avec évolution : P.tracks copie t.ch
{ T.evo.on = 1; const P = E.playState(T); T.evo.on = 0; ok(E.tr(P.P, 'acid').ch === 5, 'évolution : la copie de lecture conserve le canal'); }

// lecteur SMF minimal indépendant du writer
function parse(bytes) {
  let p = 14; const tracks = [];   // MThd 14 octets
  while (p < bytes.length) {
    const len = (bytes[p + 4] << 24 | bytes[p + 5] << 16 | bytes[p + 6] << 8 | bytes[p + 7]) >>> 0; p += 8; const end = p + len, evs = []; let t = 0, run = 0;
    while (p < end) {
      let d = 0, b; do { b = bytes[p++]; d = d << 7 | b & 127; } while (b & 128); t += d;
      let st = bytes[p]; if (st === 0xFF) { const ty = bytes[p + 1]; let l = 0, q = p + 2, c; do { c = bytes[q++]; l = l << 7 | c & 127; } while (c & 128); p = q + l; continue; }
      if (st & 128) { run = st; p++; } else st = run;
      const k = st >> 4; const n2 = (k === 0xC || k === 0xD) ? 1 : 2; const dat = Array.from(bytes.slice(p, p + n2)); p += n2; evs.push({ t, st, dat });
    }
    tracks.push(evs);
  }
  return tracks;
}
const U = new Uint8Array(E.smf(1, [E.midiTrack('Tempo', [], 1920, 120, true), E.midiTrack('ACID', ev.filter(e => e.id === 'acid'), 1920 * 2, 120, false, E.initMsgs({ ch: 5, pc: 33, cc: [{ n: 74, v: 100 }, { n: 71, v: 40 }] }))]));
const tr = parse(U)[1];
ok(tr[0].st === 0xC4 && tr[0].dat[0] === 33 && tr[0].t === 0, 'SMF : Program Change 33 sur canal 5 au tick 0');
ok(tr[1].st === 0xB4 && tr[1].dat[0] === 74 && tr[1].dat[1] === 100 && tr[2].st === 0xB4 && tr[2].dat[0] === 71, 'SMF : CC 74=100 et 71=40 sur canal 5 juste après');
const notes = tr.filter(e => (e.st >> 4) === 9 || (e.st >> 4) === 8);
ok(notes.length > 0 && notes.every(e => (e.st & 15) === 4), 'SMF : toutes les notes sur le canal 5 (0x_4)');

// export complet : init dans chaque fichier, rien quand pc/cc absents
E.tr(T, 'acid').pc = 7; E.tr(T, 'acid').cc = [{ n: 74, v: 90 }]; E.tr(T, 'kick').pc = -1;
const files = E.exportFiles(T, 2, false);
const acid = parse(files.find(f => f.name.endsWith('-acid.mid')).data)[0];
const kick = parse(files.find(f => f.name.endsWith('-kick.mid')).data)[0];
ok(acid[0].st === 0xC4 && acid[0].dat[0] === 7 && acid[1].st === 0xB4 && acid[1].dat[1] === 90, 'export .mid par piste : PC 7 + CC 74=90 présents pour l\'acid');
ok(kick.every(e => (e.st >> 4) !== 0xC && (e.st >> 4) !== 0xB), 'export .mid kick : aucun PC/CC si non configuré');
const all = parse(files.find(f => f.name.startsWith('0-')).data);
ok(all.some(t => t.length && t[0].st === 0xC4 && t[0].dat[0] === 7), 'export multipiste : PC de l\'acid présent dans sa piste');
const dur = tracks => tracks.map(t => t[t.length - 1] && t[t.length - 1].t);
const txt = new TextDecoder().decode(files.find(f => f.name === 'LISEZMOI.txt').data);
ok(/ACID 5 \(PC 7\) \(CC 74=90\)/.test(txt) && /KICK 11/.test(txt), 'LISEZMOI : canaux, PC et CC réels listés');

// résultat inchangé quand le routage est celui par défaut (non-régression)
const D = E.newState(); const f2 = E.exportFiles(D, 2, false);
ok(f2.filter(f => f.name.endsWith('.mid')).every(f => !parse(f.data).flat().some(e => (e.st >> 4) === 0xC || (e.st >> 4) === 0xB)), 'défaut : aucun PC/CC écrit (export identique en comportement à la v2)');

console.log('\n' + (n - fail) + '/' + n + ' tests v2.1 réussis'); process.exit(fail ? 1 : 0);
