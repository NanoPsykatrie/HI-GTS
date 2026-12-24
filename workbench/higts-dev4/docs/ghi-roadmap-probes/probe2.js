// SONDE EN LECTURE SEULE (aucune correction) : mesures citées dans docs/GHI-MULTI-INSTANCE-PLUGIN-ROADMAP.md. Lancer : node --expose-gc docs/ghi-roadmap-probes/NOM.js (depuis workbench/higts-dev4).
const path=require('path').resolve(__dirname,'../..')+'/';
const { load } = require(path+'tests/v3/load.js'); const { E, GTS3 } = load();
const mk=(st,sd)=>{const S=E.newState();S.seed=sd;E.applyStyle(S,st);E.generateAll(S);return S;};const J=JSON.stringify;
// P1b idempotence tous comportements/amounts
let n=0,d=0;for(const beh of ['STABLE','TENSION','TRANSFORM','EXPLORE'])for(const amount of [30,100])for(const st of Object.keys(E.STYLES)){const f=GTS3.createGhiFilter({on:true,beh,amount});const S=mk(st,7);for(let tk=0;tk<256;tk++){const raw=GTS3._rawTick(S,null,null,tk);const a=f.filter(S,raw,tk),b=f.filter(S,a,tk);n++;if(J(a)!==J(b))d++;}}
console.log('P1b filter∘filter vs filter, 4 comportements × 2 intensités × styles:',n,'ticks,',d,'différents');
// P5b thrash loin dans le morceau
const S=mk('acid',303);const mkf=i=>GTS3.createGhiFilter({on:true,beh:['STABLE','TENSION','TRANSFORM','EXPLORE'][i%4],amount:100,root:i%12,bpc:[1,2,4][i%3]});
for(const bar0 of [0,500,2000]){const out=[];for(const N of [1,16,32]){const fs=[...Array(N)].map((_,i)=>mkf(i));const t=process.hrtime.bigint();let k=0;for(let r=0;r<3;r++)for(let tk=bar0*16;tk<bar0*16+64;tk++){const raw=GTS3._rawTick(S,null,null,tk);for(const f of fs){f.filter(S,raw,tk);k++;}}out.push([N,(Number(process.hrtime.bigint()-t)/1e6/k).toFixed(3)]);}console.log('P5b ms/appel, démarrage mesure',bar0,':',J(out));}
// P6b mémoire d'une progression de B mesures
const f=GTS3.createGhiFilter({on:true,beh:'EXPLORE',amount:100});const P=f.params(S,f.get());
for(const B of [64,1000,10000]){const P2=Object.assign({},P,{root:(B%11)+1});global.gc();const m0=process.memoryUsage().heapUsed;GTS3.GHI.context(P2,B,B);global.gc();const m1=process.memoryUsage().heapUsed;console.log('P6b',B,'mesures en cache ≈',Math.round((m1-m0)/1024),'Ko (',Math.round((m1-m0)/B),'o/mesure)');}
