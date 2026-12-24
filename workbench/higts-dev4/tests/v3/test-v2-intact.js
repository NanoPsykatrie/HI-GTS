#!/usr/bin/env node
'use strict';
/* Garde-fou V2 : `node tests/v3/test-v2-intact.js`
   Les fichiers du moteur V2.2 ne doivent PAS changer (SHA-256 du manifeste tests/v3/v22-manifest.json, issu de l'archive V2.2 candidate).
   ui1.js / ui2.js / head.html : seules des lignes portant la balise « V3 » peuvent différer de la V2.2 (copies de référence dans tests/v3/baseline/). */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { ok, fin } = require('./h.js');
const ROOT = path.join(__dirname, '../..'), M = JSON.parse(fs.readFileSync(path.join(__dirname, 'v22-manifest.json'), 'utf8')).files;
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex');
console.log('== Moteur V2 : octet pour octet');
['src/engine.js', 'src/styles.js', 'src/audio.js', 'src/standalone-shim.js', 'tests/golden/golden-v21.json'].forEach(f => ok(sha(f) === M[f], 'V2 intact : ' + f + ' (' + M[f].slice(0, 12) + '…)'));
console.log('== Interface V2 : seules les lignes balisées V3 diffèrent');
const strip = s => s.split('\n');
['src/ui1.js', 'src/ui2.js', 'src/head.html'].forEach(f => {
  const base = strip(fs.readFileSync(path.join(__dirname, 'baseline', path.basename(f)), 'utf8')), cur = strip(fs.readFileSync(path.join(ROOT, f), 'utf8'));
  // LCS simple sur lignes : on retire de `cur` les lignes balisées V3 ; le reste doit redonner `base`, à l'exception des lignes de base REMPLACÉES par une ligne balisée.
  const tagged = cur.filter(l => /V3/.test(l)), untagged = cur.filter(l => !/V3/.test(l));
  const baseSet = new Map(); base.forEach(l => baseSet.set(l, (baseSet.get(l) || 0) + 1));
  let extra = 0; untagged.forEach(l => { const c = baseSet.get(l) || 0; if (c > 0) baseSet.set(l, c - 1); else extra++; });
  const removed = [...baseSet.values()].reduce((a, b) => a + b, 0);
  ok(extra === 0, f + ' : aucune ligne non balisée ajoutée ou modifiée (' + extra + ')');
  ok(removed <= tagged.length, f + ' : lignes V2 retirées (' + removed + ') ≤ lignes balisées V3 (' + tagged.length + ') — chaque retrait est un remplacement tracé');
  console.log('       ' + f + ' : ' + tagged.length + ' ligne(s) balisée(s) V3, ' + removed + ' ligne(s) V2 remplacée(s)');
});
fin();
