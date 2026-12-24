// SONDE EN LECTURE SEULE (aucune correction) : mesures citées dans docs/GHI-MULTI-INSTANCE-PLUGIN-ROADMAP.md. Lancer : node --expose-gc docs/ghi-roadmap-probes/NOM.js (depuis workbench/higts-dev4).
const path=require('path').resolve(__dirname,'../..')+'/';
const { load } = require(path+'tests/v3/load.js'); const { E, GTS3 } = load(); const G = GTS3.ghi;
const mk=(st,sd,evo)=>{const S=E.newState();S.seed=sd;E.applyStyle(S,st);E.generateAll(S);if(evo)S.evo=Object.assign({},S.evo,{on:true,amt:70,bars:1});return S;};
const J=JSON.stringify;
// P1 idempotence of filter
G.set({on:true,beh:'TRANSFORM',amount:100}); let n=0,d=0;
for(const st of Object.keys(E.STYLES)){const S=mk(st,303);for(let tk=0;tk<256;tk++){const raw=GTS3._rawTick(S,null,null,tk);const a=G.filter(S,raw,tk),b=G.filter(S,a,tk);n++;if(J(a)!==J(b))d++;}}
console.log('P1 double filter(): ticks',n,'sorties différentes de filter simple:',d);
// P2 renderEvents under GHI ON
{const S=mk('acid',303);const r=E.renderEvents(S,4,false);let raw=[];for(let tk=0;tk<64;tk++)raw.push(...GTS3._rawTick(S,null,null,tk));let fil=[];for(let tk=0;tk<64;tk++)fil.push(...E.tickEvents(S,null,null,tk));
console.log('P2 GHI ON: renderEvents==brut',J(r)===J(raw),'| renderEvents==filtré',J(r)===J(fil),'| brut==filtré',J(raw)===J(fil));}
// P3 aliasing cache
{const S=mk('acid',303);const c1=GTS3.GHI.context({beh:'STABLE',en:.6,root:0,scale:'mineure',bpc:1},303,3);const before=J(c1.chord);c1.chord[0]=(c1.chord[0]+5)%12;const c2=GTS3.GHI.context({beh:'STABLE',en:.6,root:0,scale:'mineure',bpc:1},303,3);
console.log('P3 context() renvoie des références au cache : mutation visible au 2e appel =',J(c2.chord)!==before, before,'->',J(c2.chord));}
// P4 coût cache
{const S=mk('acid',303);G.set({on:true,beh:'EXPLORE',amount:100});const run=(clear)=>{const t=process.hrtime.bigint();let k=0;for(let r=0;r<20;r++)for(let tk=0;tk<256;tk++){const raw=GTS3._rawTick(S,null,null,tk);G.filter(S,raw,tk);k++;}return Number(process.hrtime.bigint()-t)/1e6/k;};
run();console.log('P4 filtre ms/tick (cache chaud):',run().toFixed(4));}
// P5 thrash: N instances de réglages distincts partageant MEMO global (>24 clés)
{const S=mk('acid',303);const ms=[];const mk2=i=>GTS3.createGhiFilter({on:true,beh:['STABLE','TENSION','TRANSFORM','EXPLORE'][i%4],amount:100,root:i%12,bpc:[1,2,4][i%3]});
for(const N of [1,4,16,32]){const fs=[...Array(N)].map((_,i)=>mk2(i));const t=process.hrtime.bigint();let k=0;for(let r=0;r<6;r++)for(let tk=0;tk<256;tk++){const raw=GTS3._rawTick(S,null,null,tk);for(const f of fs){f.filter(S,raw,tk);k++;}}ms.push([N,(Number(process.hrtime.bigint()-t)/1e6/k).toFixed(4)]);}
console.log('P5 ms/appel selon nb d\'instances aux réglages distincts (MEMO global, vidé à >24 clés):',J(ms));}
// P6 taille d'une entrée
{const S=mk('acid',303);const f=GTS3.createGhiFilter({on:true,beh:'EXPLORE',amount:100});for(let tk=0;tk<64*16;tk++){f.filter(S,GTS3._rawTick(S,null,null,tk),tk);}
const P=f.params(S,f.get());const key=J([P,303]);const a=GTS3.GHI.context.length;const arrLen=(()=>{let L=0;for(let b=0;b<64;b++){}return 0})();
const ctx=GTS3.GHI.context(P,303,200);console.log('P6 clé MEMO (octets):',key.length,'| contexte exemple clés:',Object.keys(ctx).join(','));
const h0=process.memoryUsage().heapUsed;const keep=[];for(let bar=0;bar<4000;bar++){}console.log('P6 note: progression = 1 objet/mesure (root,scale,chord,home,ev)');
// mesure empreinte pour 1000 mesures
const P2=Object.assign({},P,{root:1});const m0=process.memoryUsage().heapUsed;global.gc&&global.gc();GTS3.GHI.context(P2,999,2000);const m1=process.memoryUsage().heapUsed;console.log('P6 ~octets pour 2000 mesures de progression (grossier, sans gc):',m1-m0);}
