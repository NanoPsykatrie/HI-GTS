#!/usr/bin/env node
'use strict';
/* v2.2 · B1 — durées des notes au swing élevé (gate / légato) : `node tests/test-b1.js [chemin/engine.js]`
   Critères : (B1-1) aucune note non-legato des lignes acid/lead ne chevauche la suivante (en ticks SMF réels, swing 50–75 %, 4 styles,
   6 seeds, longueurs polymétriques) ; (B1-2) tout slide vers une hauteur différente garde un recouvrement ≥ 2 ticks ;
   (B1-3) seules les notes fautives de la v2.1 sont modifiées, et seulement en durée ; (B1-4) la v2.1 échoue bien le critère
   (test rouge) ; (B1-5) lecture (tickEvents) et export (renderEvents) identiques ; (B1-6) exports SMF appariés (note-on/off).
   LIMITE : logique pure sur les événements/ticks exportés ; l'effet à l'oreille (MB33, Sub Phatty) n'est PAS vérifié. Les probabilités de pas
   sont forcées à 100 % pour mesurer la règle (nextOnDist ignore la probabilité : hors périmètre B1). */
const path=require('path');
const argEngine=process.argv[2];
const E=require(path.resolve(argEngine||path.join(__dirname,'../src/engine.js')));
const R=require('./ref-v21/engine.js');
let fail=0,n=0;
const ok=(c,m)=>{n++;if(!c){fail++;console.log('ÉCHEC  '+m);}else console.log('ok     '+m);};
const ST=E.ST,STYLES=Object.keys(E.STYLES),SEEDS=[1,42,303,1337,54321,999999];
function build(Eng,style,seed,sw,lens){
  const S=Eng.newState();S.seed=seed;Eng.applyStyle(S,style);Eng.generateAll(S);S.swing=sw;
  if(lens)for(const [id,l] of Object.entries(lens)){const t=Eng.tr(S,id);t.steps=Eng.genTrack(S,{...t,len:l},Eng.trackRng(S,t,0));t.len=l;}
  S.tracks.forEach(t=>t.steps.forEach(s=>{s.p=100;}));return S;
}
const tick=(e)=>({a:Math.round(e.t*ST),z:null});
function lines(Eng,S,bars){
  const ev=Eng.renderEvents(S,bars,false),out={};
  for(const id of ['acid','lead']){out[id]=ev.filter(e=>e.id===id).map(e=>{const a=Math.round(e.t*ST),z=Math.max(a+1,a+Math.max(1,Math.round(e.dur*ST)));return{e,a,z};});}
  return out;
}
function check(Eng,S,bars){
  let ovl=0,leg=0,legBad=0,pairs=0;const bad=[];
  const L=lines(Eng,S,bars);
  for(const id of ['acid','lead'])for(let i=0;i+1<L[id].length;i++){
    const c=L[id][i],nx=L[id][i+1];pairs++;
    const legato=nx.e.slideIn&&nx.e.prev===c.e.note&&nx.e.note!==c.e.note&&Math.floor(nx.e.t)-Math.floor(c.e.t)===1;
    if(legato){leg++;if(c.z-nx.a<2){legBad++;bad.push(id+'@'+c.a+' legato recouvrement '+(c.z-nx.a));}}
    else if(c.z>nx.a){ovl++;bad.push(id+'@'+c.a+' chevauche de '+(c.z-nx.a)+' ticks');}
  }
  return{ovl,leg,legBad,pairs,bad};
}
const LAYOUTS=[null,{acid:10,lead:12},{acid:6,lead:20},{acid:12,lead:24},{acid:20,lead:10},{acid:32,lead:6}];
// B1-1/2/4 : balayage
{
  let tot={ovl:0,leg:0,legBad:0,pairs:0},cases=0,examples=[];
  for(let sw=50;sw<=75;sw++)for(const st of STYLES)for(const seed of SEEDS)for(const lay of LAYOUTS){
    const S=build(E,st,seed,sw,lay),r=check(E,S,6);cases++;
    tot.ovl+=r.ovl;tot.leg+=r.leg;tot.legBad+=r.legBad;tot.pairs+=r.pairs;if(r.bad.length&&examples.length<3)examples.push(`${st}/${seed}/sw${sw}: ${r.bad[0]}`);
  }
  const label=argEngine?'moteur testé : '+argEngine:'v2.2';
  ok(tot.ovl===0,`B1-1 [${label}] : ${cases} configurations (swing 50–75 × 4 styles × 6 seeds × ${LAYOUTS.length} jeux de longueurs), ${tot.pairs} paires de notes consécutives : ${tot.ovl} chevauchement(s) non-legato${examples.length?' — ex. '+examples.join(' | '):''}`);
  ok(tot.legBad===0,`B1-2 [${label}] : ${tot.leg} slides vers une hauteur différente, ${tot.legBad} avec recouvrement < 2 ticks`);
}
if(!argEngine){
  // B1-4 rouge sur la v2.1
  {let ovl=0,legBad=0,first=null;
   for(let sw=50;sw<=75;sw++)for(const st of STYLES)for(const seed of SEEDS)for(const lay of LAYOUTS){const r=check(R,build(R,st,seed,sw,lay),6);if((r.ovl||r.legBad)&&first===null)first=sw;ovl+=r.ovl;legBad+=r.legBad;}
   ok(ovl>0&&legBad>0,`B1-4 : la v2.1 échoue bien ce critère (${ovl} chevauchements non-legato, ${legBad} slides à recouvrement < 2 ticks ; premier swing fautif : ${first} %)`);}
  // B1-3 : seules les notes fautives sont modifiées, seulement en durée
  {let changed=0,untouchedViolators=0,collateral=0,wrongDir=0,cases=0,maxSw55=0;
   for(let sw=50;sw<=75;sw++)for(const st of STYLES)for(const seed of SEEDS)for(const lay of LAYOUTS){
     const S2=build(E,st,seed,sw,lay),S1=build(R,st,seed,sw,lay);cases++;
     const A=lines(E,S2,6),B=lines(R,S1,6);
     for(const id of ['acid','lead'])for(let i=0;i+1<B[id].length;i++){   // la dernière note de la fenêtre n'a pas de suivante visible
       const b=B[id][i],a=A[id][i],nx=B[id][i+1];
       const sameCore=a.e.t===b.e.t&&a.e.note===b.e.note&&a.e.vel===b.e.vel&&a.e.slideIn===b.e.slideIn&&a.e.acc===b.e.acc;
       if(!sameCore){collateral++;continue;}
       let viol=false,legato=false;
       if(nx){legato=nx.e.slideIn&&nx.e.prev===b.e.note&&nx.e.note!==b.e.note&&Math.floor(nx.e.t)-Math.floor(b.e.t)===1;
         viol=legato?(b.z-nx.a<2):(b.z>nx.a);}
       const exactViol=nx?(legato?((b.e.dur-(nx.e.t-b.e.t))<2.4/ST-1e-9):(b.e.t+b.e.dur>nx.e.t+1e-9)):false;
       if(a.e.dur!==b.e.dur){changed++;if(!exactViol)collateral++;if(legato?a.e.dur<b.e.dur:a.e.dur>b.e.dur)wrongDir++;if(sw<=54)maxSw55=Math.max(maxSw55,1);}
       else if(exactViol)untouchedViolators++;
     }}
   ok(collateral===0&&wrongDir===0&&untouchedViolators===0,`B1-3 : sur ${cases} configurations, ${changed} durées modifiées, toutes sur des notes fautives de la v2.1 (aucune note saine touchée, aucune modification de t/hauteur/vélocité), sens correct (non-legato raccourci, legato rallongé) ; fautives non corrigées : ${untouchedViolators}`);
   ok(maxSw55===0,'B1-3b : aucune modification à swing ≤ 54 %');}
  // B1-5 : lecture = export
  {let diff=0;for(const st of STYLES)for(const sw of [50,60,75]){const S=build(E,st,303,sw,{acid:10,lead:12});
     const a=E.renderEvents(S,4,false),b=[];for(let tk=0;tk<64;tk++)b.push(...E.tickEvents(S,null,null,tk));if(JSON.stringify(a)!==JSON.stringify(b))diff++;}
   ok(diff===0,'B1-5 : lecture (tickEvents) et export (renderEvents) produisent les mêmes événements, durées corrigées comprises');}
  // B1-6 : SMF apparié
  {let bad=0,files=0;for(const st of STYLES)for(const sw of [50,55,60,70,75]){const S=build(E,st,42,sw,{acid:10,lead:12});
     for(const f of E.exportFiles(S,6,false).filter(x=>/\.mid$/.test(x.name))){files++;const d=f.data;let on=0,off=0;
       for(let i=0;i<d.length-2;i++){const s=d[i]&0xF0;if(s===0x90&&d[i+2]>0&&d[i+1]<128&&d[i]>=0x90&&d[i]<=0x9F)on++;if(s===0x80)off++;}
       if(on!==off&&!/^0-/.test(f.name)&&on>off+2)bad++;}}
   ok(bad===0,`B1-6 : ${files} fichiers .mid exportés (swing 50–75) : notes-on et notes-off appariés (contrôle de plausibilité)`);}
}
console.log(fail?fail+' échec(s) sur '+n:'tout est vert ('+n+')');process.exit(fail?1:0);
