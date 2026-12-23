#!/usr/bin/env node
'use strict';
/* Génère examples/ à partir du moteur : `node tools/make-examples.js`
   Pour chaque exemple : projet.json (rechargeable via « Charger un projet »), export.zip (tel que le bouton
   d'export le produit), les .mid extraits, patterns.txt (grille lisible) et events.txt (liste d'événements MIDI).
   Reproduit exactement les gestes de l'interface : applyStyle puis generateAll(rng(seed)).
   Ne modifie pas le moteur ; il n'exporte pas pitch()/noteName(), donc les noms de notes sont recalculés ici. */
const fs = require('fs'), path = require('path');
const E = require('../src/engine.js');
const OUT = path.join(__dirname, '..', 'examples');
const NN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const name = m => NN[m % 12] + (Math.floor(m / 12) - 1);

const examples = [
  { dir: '01-acid-tekno-seed303',     style: 'acid',    seed: 303,  bars: 'cycle', note: 'État initial de l’application (moteur v1 conservé pour ce style). Durée = cycle exact des pistes.' },
  { dir: '02-hardtek-seed1313',       style: 'hardtek', seed: 1313, bars: 'cycle', note: 'Kick « rolling », motif acid de 4 pas répété (moteur v1 conservé pour ce style).' },
  { dir: '03-mental-tribe-seed2606',  style: 'tribe',   seed: 2606, bars: 'cycle', note: 'NOUVEAU MOTEUR TRIBE : PERC 24 pas en groupes additifs, lead 20 pas, basse sur 3+3+2. Cycle exact = 15 mesures : toutes les pistes rebouclent en phase.' },
  { dir: '04-acidcore-seed666',       style: 'core',    seed: 666,  bars: 'cycle', note: 'NOUVEAU MOTEUR ACIDCORE : 190 BPM, 4/4 martelé, 303 quasi continue sur 2 mesures, cellule répétée, tension b2/b5, résolution sur la tonique.' },
  { dir: '05-evolution-acidcore-seed77', style: 'core',  seed: 77,   bars: 16, evo: { on: 1, bars: 2, amt: .25, ret: 8 }, note: 'Évolution incluse dans l’export : 25 % toutes les 2 mesures, retour au pattern initial toutes les 8 mesures. Identique à ce qu’on entend en lecture.' },
  { dir: '06-morph-hardtek-seed1313', style: 'hardtek', seed: 1313, bars: 'cycle', morph: { derive: .5, at: .6 }, note: 'A = pistes générées ; B = A muté à 50 % ; export à la position de morph 60 %.' },
  { dir: '07-tribe-couches-seed2606', style: 'tribe',   seed: 2606, bars: 32, evo: { on: 1, bars: 4, amt: .35, ret: 16, layers: 1 }, note: 'Tribe avec évolution par couches : des pistes (hors kick) entrent et sortent toutes les 4 mesures, retour au pattern initial à la mesure 16.' },
];

function build(ex) {
  const S = E.newState(); S.seed = ex.seed; E.applyStyle(S, ex.style); E.generateAll(S);
  if (ex.evo) Object.assign(S.evo, ex.evo);
  if (ex.morph) {                       // même séquence que le bouton « Créer B » puis le curseur
    S.A = E.snap(S);
    const D = JSON.parse(JSON.stringify(S)), r = E.rng(ex.seed + 5);   // un seul flux aléatoire partagé, comme dans l'interface
    D.tracks.forEach(t => E.mutateTrack(D, t, ex.morph.derive, r));
    S.B = E.snap(D); S.morph = Math.round(ex.morph.at * 100); E.morphTo(S, S.A, S.B, ex.morph.at);
  }
  return S;
}
function grid(S) {
  const L = [];
  S.tracks.forEach(t => {
    let s = t.name.padEnd(5) + String(t.len).padStart(2) + ' pas  ';
    t.steps.forEach((x, i) => { s += (i && i % 4 === 0 ? ' ' : '') + (x.on ? (t.type === 'drum' ? 'x' : (x.a ? 'A' : x.s ? 's' : 'o')) : '.'); });
    L.push(s);
  });
  L.push('', 'Légende : x frappe · o note · A note accentuée (vélocité 127) · s note avec slide · . silence');
  return L.join('\n');
}
function events(S, bars, evo) {
  const ev = E.renderEvents(S, bars, evo).sort((a, b) => a.t - b.t);
  const L = ['pas(16e)  tick   piste  canal  note  nom   vel  durée(ticks)  remarque'];
  ev.slice(0, 80).forEach(e => L.push([e.t.toFixed(2).padStart(8), String(Math.round(e.t * E.ST)).padStart(6), e.id.padEnd(6), String(e.ch).padStart(5), String(e.note).padStart(5), name(e.note).padEnd(5), String(e.vel).padStart(4), String(Math.round(e.dur * E.ST)).padStart(12), '  ' + (e.acc ? 'ACCENT ' : '') + (e.slideIn ? 'slide-depuis-' + name(e.prev) : '')].join(' ')));
  L.push('... (' + ev.length + ' événements au total sur ' + bars + ' mesures ; 80 premiers affichés)');
  return L.join('\n');
}
fs.rmSync(OUT, { recursive: true, force: true });
const index = ['# Exemples générés', '', 'Générés par `node tools/make-examples.js` (déterministe : mêmes seeds => mêmes fichiers).', '',
  'Chaque dossier : `projet.json` (à recharger avec « Charger un projet »), `export.zip` (identique au bouton « Exporter les MIDI »), `midi/` (zip extrait), `patterns.txt` (grille), `events.txt` (premiers événements MIDI).', ''];
examples.forEach(ex => {
  const S = build(ex), d = path.join(OUT, ex.dir), bars = ex.bars === 'cycle' ? E.cycleBars(S) : ex.bars; fs.mkdirSync(path.join(d, 'midi'), { recursive: true });
  const files = E.exportFiles(S, bars, !!(ex.evo && S.evo.on));
  fs.writeFileSync(path.join(d, 'projet.json'), JSON.stringify(S));
  fs.writeFileSync(path.join(d, 'export.zip'), Buffer.concat(E.makeZip(files).map(p => Buffer.from(p))));
  files.forEach(f => fs.writeFileSync(path.join(d, 'midi', f.name), Buffer.from(f.data)));
  fs.writeFileSync(path.join(d, 'patterns.txt'), `${E.STYLES[S.style].label} · ${S.bpm} BPM · swing ${S.swing} % · ${NN[S.root]} ${S.scale} · seed ${S.seed}\n\n` + grid(S) + '\n');
  fs.writeFileSync(path.join(d, 'events.txt'), events(S, bars, !!(ex.evo && S.evo.on)) + '\n');
  index.push(`- **${ex.dir}** — ${E.STYLES[S.style].label}, ${S.bpm} BPM, ${bars} mesures. ${ex.note}`);
  console.log(ex.dir, files.length + ' fichiers');
});
fs.writeFileSync(path.join(OUT, 'README.md'), index.join('\n') + '\n');
