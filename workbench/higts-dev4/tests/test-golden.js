#!/usr/bin/env node
'use strict';
/* Non-régression stricte v2.2 vs v2.1 : `node tests/test-golden.js [chemin/engine.js]`.
   Swing ≤ 55 % : exports SMF et événements doivent être identiques octet pour octet (sha256) à la référence v2.1.
   LIMITE : ne couvre que 4 styles × 6 seeds × swing {50,54,55} × 8 mesures × évolution {0,1}. */
const path=require('path'),fs=require('fs'),crypto=require('crypto');
const E=require(path.resolve(process.argv[2]||path.join(__dirname,'../src/engine.js')));
const G=JSON.parse(fs.readFileSync(path.join(__dirname,'golden/golden-v21.json'),'utf8'));
const sha=u=>crypto.createHash('sha256').update(Buffer.from(u)).digest('hex');
/* v2.2 (B1) — écart PLANIFIÉ et documenté (docs/14) : à swing 55 %, la v2.1 produit déjà un chevauchement de 2,4 ticks sur certaines notes
   de lead d'1 pas à gate clippé (dur 0,92 pas contre 0,90 pas de distance swinguée). B1 les corrige : seules des DURÉES changent
   (vérifié par tests/test-b1.js, B1-3). Ces 7 combinaisons sont les seules différences admises ; aucune à swing 50 ou 54 %. */
const B1_PLANNED_55=new Set(['acid|42|55|1','hardtek|42|55|1','hardtek|54321|55|0','hardtek|54321|55|1','core|42|55|1','core|54321|55|0','core|54321|55|1']);
let fail=0,n=0;const bad=[],planned=[];
for(const k of Object.keys(G.combos)){
  const [style,seed,sw,evo]=k.split('|');
  const S=E.newState();S.seed=+seed;E.applyStyle(S,style);E.generateAll(S);S.swing=+sw;S.evo.on=+evo;
  const files=E.exportFiles(S,8,!!+evo),g=G.combos[k];
  const cur=Object.fromEntries(files.map(f=>[f.name,sha(f.data)]));
  const ev=sha(Buffer.from(JSON.stringify(E.renderEvents(S,8,!!+evo))));
  if(JSON.stringify(cur)!==JSON.stringify(g.files)||ev!==g.events){if(B1_PLANNED_55.has(k))planned.push(k);else bad.push(k);}
}
n++;if(bad.length){fail++;console.log('ÉCHEC  G1 : '+bad.length+'/'+Object.keys(G.combos).length+' combinaisons diffèrent de la v2.1 (ex. '+bad.slice(0,5).join(', ')+')');}
else{const same=Object.keys(G.combos).length-planned.length;
  const strict=Object.keys(G.combos).filter(k=>+k.split('|')[2]<=54).length;
  console.log('ok     G1 : '+same+'/'+Object.keys(G.combos).length+' combinaisons identiques à la v2.1 (dont les '+strict+' à swing 50 et 54 % : 100 %) ; '+planned.length+' écart(s) PLANIFIÉ(S) B1 à swing 55 % (durées seulement, voir docs/14)');
  n++;if(planned.length!==B1_PLANNED_55.size||planned.some(k=>!B1_PLANNED_55.has(k))){fail++;console.log('ÉCHEC  G1b : les écarts planifiés attendus ne correspondent pas ('+planned.length+'/'+B1_PLANNED_55.size+')');}else console.log('ok     G1b : exactement les '+B1_PLANNED_55.size+' écarts planifiés sont observés (ni plus, ni moins)');}
let sb=[];
for(const k of Object.keys(G.states)){
  const [style,seed]=k.split('|');
  const S=E.newState();S.seed=+seed;E.applyStyle(S,style);E.generateAll(S);
  const a=sha(Buffer.from(JSON.stringify(S.tracks)));
  S.tracks.forEach(t=>E.mutateTrack(S,t,.4,E.rng(+seed+7)));
  if(a!==G.states[k].gen||sha(Buffer.from(JSON.stringify(S.tracks)))!==G.states[k].mut)sb.push(k);
}
n++;if(sb.length){fail++;console.log('ÉCHEC  G2 : génération/mutation différentes de la v2.1 : '+sb.slice(0,5).join(', '));}
else console.log('ok     G2 : '+Object.keys(G.states).length+' états générés/mutés identiques à la v2.1');
console.log(fail?fail+' échec(s) sur '+n:'tout est vert ('+n+')');process.exit(fail?1:0);
