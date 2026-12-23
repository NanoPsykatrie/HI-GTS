#!/usr/bin/env node
'use strict';
/* Génère les fichiers de référence (golden) à partir d'un moteur DONNÉ (par défaut : la référence v2.1 en lecture seule).
   Usage : node tools/make-golden.js <chemin/vers/src/engine.js> <sortie.json>
   Ne JAMAIS régénérer à partir du moteur v2.2 : le but est de comparer v2.2 à v2.1. */
const path=require('path'),fs=require('fs'),crypto=require('crypto');
const enginePath=path.resolve(process.argv[2]||'/home/claude/phase1/ref/dossier-audit-chatgpt/projet/src/engine.js');
const out=process.argv[3]||path.join(__dirname,'../tests/golden/golden-v21.json');
const E=require(enginePath);
const sha=u=>crypto.createHash('sha256').update(Buffer.from(u)).digest('hex');
const G={source:enginePath,created:'v2.1 reference',combos:{},states:{}};
const SEEDS=[1,42,303,1337,54321,999999];
for(const style of Object.keys(E.STYLES))for(const seed of SEEDS)for(const sw of [50,54,55])for(const evo of [0,1]){
  const S=E.newState();S.seed=seed;E.applyStyle(S,style);E.generateAll(S);S.swing=sw;S.evo.on=evo;
  const files=E.exportFiles(S,8,!!evo);
  const ev=E.renderEvents(S,8,!!evo);
  G.combos[`${style}|${seed}|${sw}|${evo}`]={files:Object.fromEntries(files.map(f=>[f.name,sha(f.data)])),events:sha(Buffer.from(JSON.stringify(ev)))};
}
for(const style of Object.keys(E.STYLES))for(const seed of SEEDS){
  const S=E.newState();S.seed=seed;E.applyStyle(S,style);E.generateAll(S);
  const a=sha(Buffer.from(JSON.stringify(S.tracks)));
  E.tr(S,'acid').lock=0;S.tracks.forEach(t=>E.mutateTrack(S,t,.4,E.rng(seed+7)));
  G.states[`${style}|${seed}`]={gen:a,mut:sha(Buffer.from(JSON.stringify(S.tracks)))};
}
fs.writeFileSync(out,JSON.stringify(G,null,1));
console.log('golden :',Object.keys(G.combos).length,'combos,',Object.keys(G.states).length,'états ->',out);
