// GTS V3 - Mesure des styles V2 (version corrigée) — usage : node "<ce fichier>" [chemin/vers/engine.js]
// Corrige la 1re version : les hauteurs V2 sont des DEGRÉS DE GAMME (s.n, avec s.o octaves) ; elles se convertissent en demi-tons
// via la gamme du projet (pitch / degToSemi). On mesure donc de vrais demi-tons et de vraies classes de hauteur.
const path=require('path');
const E=require(path.resolve(process.argv[2]||'/home/claude/gts-v2.2/src/engine.js'));
const STY=['acid','hardtek','core','tribe'], N=200, ROLES=['kick','clap','hat','perc','acid','lead'];
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0, sd=a=>{const m=mean(a);return Math.sqrt(mean(a.map(x=>(x-m)**2)))};
const f2=x=>x.toFixed(2), f3=x=>x.toFixed(3);
const build=(st,seed)=>{const S=E.newState();S.seed=seed*7919;E.applyStyle(S,st);E.generateAll(S);return S;};
const on=s=>!!s.on;
const bits=t=>t.steps.map(s=>on(s)?1:0);
const R={};
for(const st of STY){
  const o={S:[],m:{}};
  for(let k=1;k<=N;k++)o.S.push(build(st,k));
  R[st]=o;
}
// ---------- 1. métriques de base (par graine) ----------
function metrics(S){
  const T=id=>E.tr(S,id), m={};
  for(const id of ROLES){const t=T(id);m[id+'_dens']=t.steps.filter(on).length/t.len;}
  const k=T('kick');const kon=k.steps.filter(on);m.kick_offbeat=kon.filter((s,i)=>true).length?k.steps.map((s,i)=>on(s)&&i%4!==0?1:0).reduce((a,b)=>a+b,0)/Math.max(1,kon.length):0;
  const h=T('hat');const hon=h.steps.map((s,i)=>on(s)?i:-1).filter(i=>i>=0);
  m.hat_8th_offbeat=hon.filter(i=>i%4===2).length/Math.max(1,hon.length);   // contretemps de croche
  m.hat_16th_odd=hon.filter(i=>i%2===1).length/Math.max(1,hon.length);     // doubles croches impaires
  for(const id of ['acid','lead']){
    const t=T(id), ev=t.steps.filter(on); if(!ev.length){continue;}
    const p=ev.map(s=>E.pitch(S,t,s));
    m[id+'_pc']=new Set(p.map(x=>x%12)).size;           // VRAIES classes de hauteur
    m[id+'_deg']=new Set(ev.map(s=>s.n)).size;          // degrés distincts
    m[id+'_range']=Math.max(...p)-Math.min(...p);       // ambitus en demi-tons
    const iv=[];for(let i=1;i<p.length;i++)iv.push(Math.abs(p[i]-p[i-1]));
    m[id+'_rep']=iv.length?iv.filter(x=>x===0).length/iv.length:0;   // notes répétées
    m[id+'_leap']=iv.length?iv.filter(x=>x>=5).length/iv.length:0;   // sauts ≥ 4te
    m[id+'_acc']=ev.filter(s=>s.a).length/ev.length; m[id+'_slide']=ev.filter(s=>s.s).length/ev.length;
    // répétition : part des pas identiques (on + hauteur) au pas situé `lag` plus tôt (cyclique)
    for(const lag of [4,8]){ if(t.len%lag===0&&t.len>lag){let eq=0;for(let i=0;i<t.len;i++){const a=t.steps[i],b=t.steps[(i+t.len-lag)%t.len];if(on(a)===on(b)&&(!on(a)||a.n===b.n))eq++;}m[id+'_rep'+lag]=eq/t.len;} }
  }
  return m;
}
const M={};for(const st of STY){M[st]={};R[st].S.forEach(S=>{const m=metrics(S);for(const k in m)(M[st][k]=M[st][k]||[]).push(m[k]);});}
const keys=Object.keys(M.acid).filter(k=>STY.every(s=>M[s][k]&&M[s][k].length>N*0.9));
console.log('=== 1. Métriques par style (moyenne ± écart-type, '+N+' graines) ===');
console.log('métrique'.padEnd(18)+STY.map(s=>s.padEnd(15)).join(''));
for(const k of keys)console.log(k.padEnd(18)+STY.map(s=>(f2(mean(M[s][k]))+'±'+f2(sd(M[s][k]))).padEnd(15)).join(''));
// ---------- 2. vocabulaire et invariants ----------
console.log('\n=== 2. Vocabulaire : motifs distincts sur '+N+' graines (rythme seul) et cellules de 4 pas ===');
console.log('rôle/style'.padEnd(14)+'motifs distincts / cellules 4 pas distinctes (sur 16)');
for(const id of ['kick','clap','hat','perc','acid']){
  for(const st of STY){
    const pats=new Set(),cells=new Set();
    R[st].S.forEach(S=>{const t=E.tr(S,id),b=bits(t);pats.add(b.join(''));for(let j=0;j+4<=b.length;j+=4)cells.add(b.slice(j,j+4).join(''));});
    console.log((id+'/'+st).padEnd(14)+pats.size+' / '+cells.size);
  }
}
console.log('\n=== 3. Invariants : fréquence de « pas actif » par position (16 premiers pas ; # = 100 %, . = 0 %, 1–9 = dixièmes) ===');
for(const id of ['kick','clap','hat']){
  for(const st of STY){
    const c=Array(16).fill(0);R[st].S.forEach(S=>{const t=E.tr(S,id);for(let i=0;i<16;i++)if(on(t.steps[i%t.len]))c[i]++;});
    console.log((id+'/'+st).padEnd(14)+c.map(x=>x===N?'#':x===0?'.':String(Math.min(9,Math.floor(10*x/N)))).join(' '));
  }
}
// ---------- 3. test de coordination : même graine vs graines mélangées ----------
// Si deux pistes sont générées indépendamment, P(B actif | A actif) est identique quand A et B viennent de la même graine ou de graines différentes.
console.log('\n=== 4. Coordination : P(B | A) même graine vs graines appariées au hasard (200 permutations) ===');
function cond(A,B,S1,S2,win=64){let a1=0,ab=0;for(let i=0;i<win;i++){const ta=E.tr(S1,A),tb=E.tr(S2,B);if(on(ta.steps[i%ta.len])){a1++;if(on(tb.steps[i%tb.len]))ab++;}}return a1?ab/a1:null;}
function lcg(seed){let a=seed;return()=>{a=(a*1664525+1013904223)>>>0;return a/4294967296;};}
for(const [A,B] of [['kick','hat'],['kick','clap'],['clap','perc'],['acid','lead'],['kick','acid']]){
  for(const st of STY){
    const SS=R[st].S;const same=[],diff=[];const r=lcg(12345);
    SS.forEach((S,i)=>{const x=cond(A,B,S,S);if(x!==null)same.push(x);for(let q=0;q<3;q++){let j=Math.floor(r()*N);if(j===i)j=(j+1)%N;const y=cond(A,B,S,SS[j]);if(y!==null)diff.push(y);}});
    const d=mean(same)-mean(diff), se=Math.sqrt(sd(same)**2/same.length+sd(diff)**2/diff.length);
    console.log((A+'→'+B+' '+st).padEnd(20)+'même graine '+f3(mean(same))+'  mélangées '+f3(mean(diff))+'  écart '+(d>=0?'+':'')+f3(d)+'  (erreur-type '+f3(se)+', |z|='+f2(Math.abs(d)/se)+')');
  }
}
// ---------- 4. séparabilité : peut-on retrouver le style à partir des métriques ? ----------
console.log('\n=== 5. Séparabilité statistique (plus proche centroïde standardisé, validation croisée 1 contre tous) ===');
function feats(S){const m=metrics(S);return keys.map(k=>m[k]===undefined?0:m[k]);}
const FV={};STY.forEach(s=>FV[s]=R[s].S.map(feats));
const allv=[].concat(...STY.map(s=>FV[s])),mu=keys.map((_,j)=>mean(allv.map(v=>v[j]))),sg=keys.map((_,j)=>sd(allv.map(v=>v[j]))||1);
const z=v=>v.map((x,j)=>(x-mu[j])/sg[j]);
function loo(subset){let ok=0,tot=0;const conf={};
  for(const st of STY){FV[st].forEach((v,i)=>{let best=null,bd=1e9;for(const c of STY){const rows=FV[c].filter((_,q)=>!(c===st&&q===i));const cen=keys.map((_,j)=>mean(rows.map(r=>(r[j]-mu[j])/sg[j])));const zz=z(v);const d=Math.sqrt(subset.reduce((a,j)=>a+(zz[j]-cen[j])**2,0));if(d<bd){bd=d;best=c;}}tot++;if(best===st)ok++;});}
  return ok/tot;}
const idx=pred=>keys.map((k,j)=>pred(k)?j:-1).filter(j=>j>=0);
console.log('toutes métriques           : '+f3(loo(idx(()=>true))));
console.log('densités seules            : '+f3(loo(idx(k=>/_dens$/.test(k)))));
console.log('rythme (hors hauteurs)     : '+f3(loo(idx(k=>!/^(acid|lead)_(pc|deg|range|rep|leap|acc|slide)/.test(k)))));
console.log('hauteurs acid/lead seules  : '+f3(loo(idx(k=>/^(acid|lead)_(pc|deg|range|rep|leap|acc|slide)/.test(k)))));
console.log('acid vs hardtek seulement (toutes métriques), 2 classes :');
{let ok=0,tot=0;for(const st of ['acid','hardtek']){FV[st].forEach((v,i)=>{let best=null,bd=1e9;for(const c of ['acid','hardtek']){const rows=FV[c].filter((_,q)=>!(c===st&&q===i));const cen=keys.map((_,j)=>mean(rows.map(r=>(r[j]-mu[j])/sg[j])));const zz=z(v);const d=Math.sqrt(keys.reduce((a,_,j)=>a+(zz[j]-cen[j])**2,0));if(d<bd){bd=d;best=c;}}tot++;if(best===st)ok++;});}console.log('                             '+f3(ok/tot));}
