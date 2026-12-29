/* GTS V3 — moteur portable (engine + styles V2 + src/v3 core). Aucun adaptateur UI/GHI singleton. Généré par build.js. */
'use strict';
/* ---------- Moteur : théorie, générateurs, mutation, morph, MIDI ---------- */
const NOTE_NAMES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const SCALES={'Phrygien':[0,1,3,5,7,8,10],'Mineur naturel':[0,2,3,5,7,8,10],'Phrygien dominant':[0,1,4,5,7,8,10],'Mineur harmonique':[0,2,3,5,7,8,11],'Pentatonique mineure':[0,3,5,7,10],'Locrien':[0,1,3,5,6,8,10],'Chromatique':[0,1,2,3,4,5,6,7,8,9,10,11],'Acidcore (phrygien + b5)':[0,1,3,5,6,7,8,10]};
const STYLES={
 acid:{label:'Acid Tekno',bpm:160,scale:'Phrygien',kick:'floor',motif:8,acc:.3,sl:.22,percLen:12,dens:{kick:50,clap:40,hat:55,perc:45,acid:78,lead:16}},
 hardtek:{label:'Hardtek',bpm:178,scale:'Mineur naturel',kick:'rolling',motif:4,acc:.2,sl:.1,percLen:16,dens:{kick:55,clap:35,hat:35,perc:40,acid:60,lead:12}},
 tribe:{label:'Mental / Tribe',bpm:168,scale:'Phrygien dominant',kick:'broken',motif:8,acc:.25,sl:.3,percLen:20,dens:{kick:50,clap:30,hat:45,perc:60,acid:55,lead:24}},
 core:{label:'Acidcore',bpm:190,scale:'Acidcore (phrygien + b5)',kick:'rolling',motif:16,acc:.4,sl:.3,percLen:12,dens:{kick:70,clap:45,hat:70,perc:50,acid:85,lead:10}}
};
const LENS=[4,6,8,10,12,14,16,20,24,32,48,64];
const PPQ=480, ST=PPQ/4;
const TRACK_DEFS=[
 {id:'kick',name:'KICK',type:'drum',ch:10,notes:[36],len:16,vel:112},
 {id:'clap',name:'CLAP',type:'drum',ch:10,notes:[39],len:16,vel:108},
 {id:'hat',name:'HAT',type:'drum',ch:10,notes:[42,46],len:16,vel:80},
 {id:'perc',name:'PERC',type:'drum',ch:10,notes:[37,41,45,50],len:12,vel:90},
 {id:'acid',name:'ACID',type:'acid',ch:1,notes:[],len:16,vel:100,base:36},
 {id:'lead',name:'LEAD',type:'lead',ch:2,notes:[],len:32,vel:96,base:60}
];
const GTS_VERSION='2.2-candidate';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const rint=(r,a,b)=>a+Math.floor(r()*(b-a+1));
const pick=(r,a)=>a[Math.floor(r()*a.length)];
function rng(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function blank(n){return Array.from({length:n},()=>({on:0,v:100,n:0,o:0,a:0,s:0,l:1,p:100}));}
function degToSemi(sc,d){const n=sc.length;return sc[((d%n)+n)%n]+12*Math.floor(d/n);}
function pitch(S,t,s){return clamp(t.base+S.root+degToSemi(SCALES[S.scale],s.n)+12*s.o,0,127);}
function noteName(m){return NOTE_NAMES[m%12]+(Math.floor(m/12)-1);}
const stepSec=bpm=>60/bpm/4;
const swingOff=(S,tk)=>tk%2?2*S.swing/100-1:0;
function tr(S,id){return S.tracks.find(t=>t.id===id);}

/* ---------- État ---------- */
/* v2 : les moteurs de style (src/styles.js) s'enregistrent ici. Un moteur peut définir
   layout (longueurs de pistes), char (macros), evo (réglages d'évolution) et une fonction par piste. */
const ENGINES={};
function registerEngine(key,e){ENGINES[key]=e;}
const DEF_CHAR={stab:.6,vari:.4,cplx:.5,chaos:.2};
function applyStyle(S,key){
  const st=STYLES[key],E=ENGINES[key];S.style=key;S.bpm=st.bpm;S.scale=st.scale;
  S.tracks.forEach(t=>{if(!t.lock)t.dens=st.dens[t.id];});
  const p=tr(S,'perc');if(!p.lock)resizeTrack(p,st.percLen);
  S.char={...DEF_CHAR,...(E&&E.char)};
  if(E&&E.layout)S.tracks.forEach(t=>{if(!t.lock&&E.layout[t.id])resizeTrack(t,E.layout[t.id]);});
  if(E&&E.evo)Object.assign(S.evo,E.evo);
}
function resizeTrack(t,n){const old=t.steps;t.steps=Array.from({length:n},(_,i)=>({...old[i%old.length]}));t.len=n;if(t.core)t.core=t.core.filter(i=>i<n);}
function newState(){
  const S={v:2,style:'acid',bpm:160,swing:54,root:4,scale:'Phrygien',seed:303,gen:0,
    tracks:TRACK_DEFS.map(d=>({...d,steps:blank(d.len),dens:50,lock:0,mute:0,evo:1,evoEvery:0,core:[],pc:-1,cc:[]})),
    evo:{on:0,bars:4,amt:.15,ret:0,layers:0},char:{...DEF_CHAR},morph:0,A:null,B:null};
  applyStyle(S,'acid');generateAll(S);return S;
}
/* Complète un projet plus ancien (v1) avec les champs v2, sans rien retirer. */
function migrate(S){
  S.v=2;S.char=S.char||{...DEF_CHAR};S.evo.ret=S.evo.ret||0;S.evo.layers=S.evo.layers||0;
  S.tracks.forEach(t=>{if(t.evo===undefined)t.evo=1;if(t.evoEvery===undefined)t.evoEvery=0;if(!t.core)t.core=[];if(t.pc===undefined)t.pc=-1;if(!Array.isArray(t.cc))t.cc=[];});
  return S;
}
/* ---------- v2.2 · B4 : validation et assainissement d'un projet importé / restauré ----------
   sanitizeState(o) -> {ok, error, state, notes}
   - ok:false + error (champ nommé) pour une erreur STRUCTURELLE : l'état courant reste intact (c'est à l'appelant de ne rien charger) ;
   - ok:true + notes[] : l'état renvoyé est une COPIE assainie ; les valeurs scalaires sûres hors plage sont ramenées dans la plage
     (une note par correction) ; les valeurs inexploitables reprennent la valeur par défaut. AUCUN changement sur un état valide
     (notes vide, copie profondément égale). Idempotent : sanitizeState(sanitizeState(o).state) ne change plus rien.
   Les bornes reprennent celles de l'interface (bpm 100–220, swing 50–75, seed 0–999999, canal 1–16, inspecteur : v/p/l/n/o). */
const BPM_RANGE=[100,220],SWING_RANGE=[50,75],SEED_RANGE=[0,999999],EVO_BARS_OPTS=[1,2,4,8,16,32,64];
const hasOwn=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function sanitizeState(o){
  const notes=[],fail=m=>({ok:false,error:m,state:null,notes});
  const num=(x,lo,hi,def,name,int)=>{
    if(typeof x!=='number'||!isFinite(x)){notes.push(name+(x===undefined?' absent':' invalide ('+JSON.stringify(x)+')')+' → '+def);return def;}
    let y=int?Math.floor(x):x;y=Math.max(lo,Math.min(hi,y));
    if(y!==x)notes.push(name+' '+x+' → '+y);return y;};
  const flag=(x,name)=>{if(x===0||x===1)return x;if(x===true||x===false)return x?1:0;if(x===undefined||x===null)return 0;notes.push(name+' → '+(x?1:0));return x?1:0;};
  if(!isObj(o))return fail("projet : objet attendu");
  if(o.v!==1&&o.v!==2)return fail("champ « v » : version 1 ou 2 attendue");
  if(typeof o.scale!=='string'||!hasOwn(SCALES,o.scale))return fail("champ « scale » : gamme inconnue");
  if(typeof o.style!=='string'||!hasOwn(STYLES,o.style))return fail("champ « style » : style inconnu");
  if(!isObj(o.evo))return fail("champ « evo » : objet attendu");
  if(!Array.isArray(o.tracks)||o.tracks.length!==TRACK_DEFS.length)return fail("champ « tracks » : "+TRACK_DEFS.length+" pistes attendues");
  const stepOk=(x,i,where)=>isObj(x)?null:fail(where+" : pas "+(i+1)+" invalide (objet attendu)");
  const cleanStep=(s,t,name)=>{
    const d=blank(1)[0],r={};
    const N=(k,lo,hi,int)=>num(s[k],lo,hi,d[k],name+'.'+k,int);
    r.on=flag(s.on,name+'.on');r.v=N('v',1,127,true);
    if(t.type==='drum'){const L=t.notes.length;let n=typeof s.n==='number'&&isFinite(s.n)?Math.floor(s.n):0;n=((n%L)+L)%L;if(n!==s.n&&s.n!==undefined)notes.push(name+'.n '+s.n+' → '+n);r.n=n;}
    else r.n=N('n',-24,24,true);
    r.o=N('o',-2,2,true);r.a=flag(s.a,name+'.a');r.s=flag(s.s,name+'.s');r.l=N('l',1,8,true);r.p=N('p',1,100,true);
    return r;};
  const cleanSteps=(arr,t,len,name)=>{const out=[];for(let i=0;i<arr.length;i++){const e=stepOk(arr[i],i,name);if(e)return e;out.push(cleanStep(arr[i],t,name+'['+(i+1)+']'));}return out;};
  const S={v:2,style:o.style,scale:o.scale};
  S.bpm=num(o.bpm,BPM_RANGE[0],BPM_RANGE[1],STYLES[o.style].bpm,'bpm',false);
  S.swing=num(o.swing,SWING_RANGE[0],SWING_RANGE[1],54,'swing',false);
  S.root=num(o.root,0,11,0,'root',true);
  S.seed=num(o.seed,SEED_RANGE[0],SEED_RANGE[1],303,'seed',true);
  S.gen=typeof o.gen==='number'&&isFinite(o.gen)?o.gen:0;
  const e=o.evo;
  let bars=num(e.bars,1,64,4,'evo.bars',true);if(!EVO_BARS_OPTS.includes(bars)){const nb=EVO_BARS_OPTS.reduce((a,b)=>Math.abs(b-bars)<Math.abs(a-bars)?b:a);notes.push('evo.bars '+bars+' → '+nb);bars=nb;}
  S.evo={on:flag(e.on,'evo.on'),bars,amt:num(e.amt,.05,.6,.15,'evo.amt',false),ret:num(e.ret===undefined?0:e.ret,0,64,0,'evo.ret',true),layers:flag(e.layers,'evo.layers')};
  if(o.char!==undefined&&!isObj(o.char))notes.push('char invalide → valeurs par défaut');
  const c=isObj(o.char)?o.char:{};S.char={};
  for(const k of Object.keys(DEF_CHAR))S.char[k]=num(c[k]===undefined?DEF_CHAR[k]:c[k],0,1,DEF_CHAR[k],'char.'+k,false);
  S.morph=num(o.morph===undefined?0:o.morph,0,100,0,'morph',false);
  S.tracks=[];
  for(let i=0;i<TRACK_DEFS.length;i++){
    const d=TRACK_DEFS[i],t=o.tracks[i],nm='piste '+d.id;
    if(!isObj(t)||t.id!==d.id)return fail("champ « tracks["+i+"] » : piste « "+d.id+" » attendue");
    if(!Array.isArray(t.steps))return fail(nm+" : « steps » doit être un tableau");
    if(typeof t.len!=='number'||!LENS.includes(t.len))return fail(nm+" : « len » doit valoir "+LENS.join(', '));
    if(t.steps.length!==t.len)return fail(nm+" : « steps » compte "+t.steps.length+" pas pour len="+t.len);
    let notesArr=d.notes;
    if(d.type==='drum'){
      if(!Array.isArray(t.notes)||!t.notes.length||t.notes.length>16||!t.notes.every(x=>Number.isInteger(x)&&x>=0&&x<=127))return fail(nm+" : « notes » doit être une liste de 1 à 16 notes MIDI (0–127)");
      notesArr=t.notes.slice();
    }
    const tt={type:d.type,notes:notesArr};
    const steps=cleanSteps(t.steps,tt,t.len,nm);if(!Array.isArray(steps))return steps;
    const T={id:d.id,name:typeof t.name==='string'&&t.name?t.name.slice(0,40):d.name,type:d.type,
      ch:num(t.ch,1,16,d.ch,nm+'.ch',true),notes:notesArr,len:t.len,vel:num(t.vel===undefined?d.vel:t.vel,1,127,d.vel,nm+'.vel',true)};
    if(d.base!==undefined)T.base=num(t.base===undefined?d.base:t.base,0,127,d.base,nm+'.base',true);
    T.steps=steps;T.dens=num(t.dens===undefined?50:t.dens,0,100,50,nm+'.dens',false);
    T.lock=flag(t.lock,nm+'.lock');T.mute=flag(t.mute,nm+'.mute');T.evo=t.evo===undefined?1:flag(t.evo,nm+'.evo');
    T.evoEvery=num(t.evoEvery===undefined?0:t.evoEvery,0,64,0,nm+'.evoEvery',true);
    T.core=Array.isArray(t.core)?t.core.filter(x=>Number.isInteger(x)&&x>=0&&x<t.len):[];
    if(Array.isArray(t.core)&&T.core.length!==t.core.length)notes.push(nm+'.core : indices hors piste retirés');
    T.pc=t.pc===undefined?-1:num(t.pc,-1,127,-1,nm+'.pc',true);
    if(Array.isArray(t.cc)){T.cc=t.cc.filter(x=>isObj(x)&&Number.isInteger(x.n)&&x.n>=0&&x.n<=127&&Number.isInteger(x.v)&&x.v>=0&&x.v<=127).slice(0,8).map(x=>({n:x.n,v:x.v}));
      if(T.cc.length!==t.cc.length)notes.push(nm+'.cc : contrôleurs invalides retirés');}
    else{T.cc=[];if(t.cc!==undefined)notes.push(nm+'.cc invalide → aucun contrôleur');}
    S.tracks.push(T);
  }
  const snapOk=(x,name)=>{
    if(x===null||x===undefined)return null;
    if(!isObj(x)||!Array.isArray(x.tracks))return false;
    const out={tracks:[]};
    for(const t of x.tracks){
      const d=isObj(t)&&TRACK_DEFS.find(z=>z.id===t.id);
      if(!d||!Array.isArray(t.steps)||typeof t.len!=='number'||!LENS.includes(t.len)||t.steps.length!==t.len)return false;
      const st=[];for(const s of t.steps){if(!isObj(s))return false;st.push(cleanStep(s,d,name));}
      out.tracks.push({id:t.id,len:t.len,steps:st});
    }
    return out.tracks.length===TRACK_DEFS.length?out:false;};
  S.A=null;S.B=null;
  for(const k of ['A','B']){const r=snapOk(o[k],'snapshot '+k);if(r===false){notes.push('snapshot '+k+' invalide ignoré (morph réinitialisé)');S.morph=0;}else S[k]=r;}
  if(!(S.A&&S.B)&&S.morph){S.morph=0;}
  return{ok:true,error:null,state:S,notes};
}
const snap=S=>JSON.parse(JSON.stringify({tracks:S.tracks.map(t=>({id:t.id,len:t.len,steps:t.steps}))}));

/* ---------- Générateurs ---------- */
/* v2 : aiguillage vers le moteur du style s'il définit cette piste ; sinon générateur v1 (genLegacy). */
function genTrack(S,t,r){
  const E=ENGINES[S.style];
  return E&&E[t.id]?E[t.id](S,t,r):genLegacy(S,t,r);
}
function genLegacy(S,t,r){
  const st=STYLES[S.style],d=t.dens/100,n=t.len,s=blank(n);
  const on=(i,v,x)=>Object.assign(s[i],{on:1,v:clamp(Math.round(v),30,127)},x||{});
  if(t.id==='kick'){
    for(let i=0;i<n;i++){const b=i%4,bar=i%16;
      if(st.kick==='floor'){if(b===0)on(i,118);else if(b===2&&r()<d*.25)on(i,78);else if(b%2&&r()<d*.1)on(i,70);}
      else if(st.kick==='rolling'){if(b===0)on(i,118);else if(b===3&&r()<.2+d*.45)on(i,92);else if(b===2&&r()<d*.25)on(i,84);}
      else{if(bar===0||bar===8)on(i,118);else if([3,6,7,10,11,14].includes(bar)&&r()<.15+d*.4)on(i,95+rint(r,-8,8));}
    }
  }else if(t.id==='clap'){
    for(let i=0;i<n;i++){const bar=i%16;
      if(bar%8===4)on(i,110);else if(bar>=12&&r()<d*.4)on(i,70+rint(r,0,25));else if(r()<d*.06)on(i,64);}
  }else if(t.id==='hat'){
    for(let i=0;i<n;i++){const b=i%4;
      if(b===2){if(r()<.92)on(i,100,{n:1});}
      else if(b%2){if(r()<d)on(i,66+rint(r,0,24));}
      else if(r()<d*.35)on(i,56);}
  }else if(t.id==='perc'){
    const k=clamp(Math.round(2+d*n*.5),1,n),rot=rint(r,0,n-1);
    for(let i=0;i<n;i++)if(((i+rot)*k)%n<k)on(i,64+rint(r,0,40),{n:r()<.55?0:rint(r,1,3),p:r()<.2?70:100});
  }else{
    const lead=t.id==='lead',ml=lead?Math.max(4,Math.floor(n/2)):Math.min(st.motif,n),m=blank(ml);let deg=0;
    for(let i=0;i<ml;i++){
      const pOn=i===0?1:clamp(d*(i%4===0?1.25:lead?.6:.95),0,1);
      if(r()>=pOn)continue;
      if(lead)deg=pick(r,[0,2,4,0,7,4,2,6]);else deg=i===0?0:clamp(deg+pick(r,[-3,-2,-1,-1,0,0,0,1,1,2,3]),-3,9);
      Object.assign(m[i],lead
        ?{on:1,n:deg,o:r()<.4?1:0,l:pick(r,[1,2,2,3,4]),v:92+rint(r,-8,14),a:r()<.15?1:0}
        :{on:1,n:deg,o:r()<.12?1:r()<.08?-1:0,a:i===0||r()<st.acc?1:0,s:i>0&&r()<st.sl?1:0,v:96+rint(r,-6,10)});
    }
    for(let i=0;i<n;i++){
      s[i]={...m[i%ml]};
      if(i>=ml&&r()<.1+(1-d)*.06){if(r()<.5)s[i].on=s[i].on?0:1;else s[i].n=clamp(s[i].n+pick(r,[-1,1,2]),-3,9);}
    }
    if(!lead&&n>=8&&r()<.5){const e=s[n-1];e.on=1;e.n=pick(r,[0,4,-3]);}
  }
  return s;
}
/* v2 : un flux aléatoire INDÉPENDANT par piste (seed ⊕ id) : verrouiller ou redimensionner une piste
   ne décale plus les tirages des autres. Le 2e argument est ignoré (compatibilité v1). */
function h32(str,i,seed){let h=(2166136261^seed)>>>0;for(let k=0;k<str.length;k++){h^=str.charCodeAt(k);h=Math.imul(h,16777619);}
  h^=Math.imul(i+1,374761393);h=Math.imul(h^(h>>>15),2246822519);h^=h>>>13;h=Math.imul(h,3266489917);h^=h>>>16;return h>>>0;}
function trackRng(S,t,salt){return rng(h32(t.id,salt||0,S.seed));}
function generateAll(S){S.tracks.forEach(t=>{if(!t.lock){t.core=[];t.steps=genTrack(S,t,trackRng(S,t,0));}});}

/* ---------- Mutation, évolution, morph ---------- */
function mutateTrack(S,t,amt,r){
  const keep=t.type==='drum'&&amt<.65,mel=t.type!=='drum',p=clamp(amt*.85+.02,0,.95);
  const stab=S.char?S.char.stab:.6,core=t.core||[];
  t.steps.forEach((s,i)=>{
    if(r()>p)return;
    if(core.length&&core.includes(i)&&r()<stab)return;   // v2 : le noyau d'identité de la phrase résiste (selon « stabilité »)
    if(keep&&((t.id==='kick'&&i%4===0)||(t.id==='clap'&&i%16%8===4))){s.v=clamp(s.v+rint(r,-8,8),60,127);return;}
    const k=r();
    if(k<.34){s.on=s.on?0:1;if(s.on)s.v=mel?100:t.vel;}
    else if(mel&&k<.6)s.n=clamp(s.n+pick(r,[-2,-1,1,2]),-4,9);
    else if(mel&&k<.7)s.o=clamp(s.o+(r()<.5?1:-1),-1,1);
    else if(t.type==='acid'&&k<.8)s.a=s.a?0:1;
    else if(t.type==='acid'&&k<.9)s.s=s.s?0:1;
    else if(t.id==='hat'&&k<.9)s.n=s.n?0:1;
    else if(t.id==='perc'&&k<.9)s.n=rint(r,0,3);
    else s.v=clamp(s.v+rint(r,-18,18),40,127);
  });
}
function evolve(S,r){S.tracks.forEach(t=>{if(!t.lock)mutateTrack(S,t,S.evo.amt,r);});}
function hash01(str,i,seed){let h=(2166136261^seed)>>>0;for(let k=0;k<str.length;k++){h^=str.charCodeAt(k);h=Math.imul(h,16777619);}
  h^=Math.imul(i+1,374761393);h=Math.imul(h^(h>>>15),2246822519);h^=h>>>13;return((h>>>0)%100000)/100000;}
function morphTo(S,A,B,amt){
  S.tracks.forEach(t=>{
    if(t.lock)return;
    const a=A.tracks.find(x=>x.id===t.id),b=B.tracks.find(x=>x.id===t.id);if(!a||!b)return;
    const n=(amt<.5?a:b).len;
    t.len=n;t.steps=Array.from({length:n},(_,i)=>({...(hash01(t.id,i,S.seed)<amt?b.steps[i%b.len]:a.steps[i%a.len])}));
  });
}

/* ---------- Événements (partagés par l'écoute et l'export) ---------- */
/* v2 : lignes monophoniques (acid, lead) : une note ne déborde JAMAIS sur la suivante, sauf slide vers une
   hauteur DIFFÉRENTE sur le pas voisin (légato voulu, 1,12 pas). Plus de note-off qui coupe un unisson. */
const GATE_GAP=.08;                                   // silence minimal (en pas) avant la note suivante
/* v2.2 (B1) : constantes PROVISOIRES (D1), à valider à l'oreille sur MB33 / Sub Phatty. Exprimées en ticks (480 PPQ, 120 ticks/pas).
   Elles ne s'appliquent qu'aux notes qui violent la règle au swing élevé : à swing ≤ 55 % rien ne change par rapport à la v2.1. */
const B1_SILENCE_TICKS=2;                             // silence visé entre une note non-legato corrigée et la suivante
const B1_LEGATO_MIN_OVERLAP_TICKS=2.4;                // recouvrement minimal d'un slide (legato) vers une hauteur différente
const B1_EPS=1e-9;
function nextOnDist(t,tk){                            // pas jusqu'au prochain pas joué (boucle comprise)
  for(let j=1;j<=t.len;j++)if(t.steps[(tk+j)%t.len].on)return j;
  return t.len;
}
function stepEvent(S,t,s,tk){
  if(t.type==='drum')return{id:t.id,ch:t.ch,note:t.notes[(s.n||0)%t.notes.length],vel:s.v,dur:.25,n:s.n||0,t:tk};
  const pv=t.steps[(tk-1+t.len)%t.len],slideIn=!!(s.s&&pv&&pv.on);
  const gap=nextOnDist(t,tk),nx=t.steps[(tk+gap)%t.len],here=pitch(S,t,s);
  const slideNext=gap===1&&!!nx.s&&pitch(S,t,nx)!==here;
  const base=t.type==='acid'?(s.l>1?Math.max(.5,s.l*.9):.5):Math.max(.5,s.l*.9);   // v2 : gate par pas aussi pour l'acid (l>1)
  let dur=slideNext?Math.max(base,1)+.12:Math.max(.1,Math.min(base,gap-GATE_GAP));
  /* v2.2 (B1) : distance RÉELLE (en pas) jusqu'au début swingué de la note suivante, avec le tick ABSOLU de la note suivante (tk+gap).
     Le swing décale les pas impairs : au swing élevé, la fin d'une note peut dépasser le début de la suivante (non-legato) ou le recouvrement d'un slide peut être absorbé. */
  const span=gap+swingOff(S,tk+gap)-swingOff(S,tk);
  if(slideNext){const fl=B1_LEGATO_MIN_OVERLAP_TICKS/ST;if(dur-span<fl-B1_EPS)dur=span+fl;}
  else if(dur>span+B1_EPS)dur=Math.max(.1,span-B1_SILENCE_TICKS/ST);
  return{id:t.id,ch:t.ch,note:here,vel:s.a?127:Math.min(s.v,112),dur,
    acc:!!s.a,slideIn,prev:slideIn?pitch(S,t,pv):null,t:tk};
}
/* v2 : la probabilité d'un pas est une fonction PURE de (piste, tick absolu, seed) : lecture et export
   tirent exactement les mêmes pas, quel que soit l'ordre ou le nombre de pistes jouées. */
function trackEvent(S,t,tk){
  const s=t.steps[tk%t.len];if(!s||!s.on)return null;
  if(s.p<100&&hash01('p'+t.id,tk,S.seed)*100>=s.p)return null;
  return stepEvent(S,t,s,tk);
}

/* ---------- Evolution Engine v2 : pure, identique en lecture et en export ---------- */
const EVO_SALT=0x5bd1e995;
/* État de lecture : P = copie des pistes qui évolue ; B = pattern de base (pour le « retour »). Rien si l'évolution est coupée.
   S (le pattern de base) n'est JAMAIS modifié par l'évolution. */
function playState(S){return S.evo.on?{P:{tracks:JSON.parse(JSON.stringify(S.tracks))},B:snap(S)}:{P:null,B:null};}
function evoBar(S,P,B,b){                              // applique à P l'évolution de la frontière de mesure b (≥ 1)
  const amt=S.evo.amt;
  if(S.evo.ret>0&&b%S.evo.ret===0){                    // retour au pattern initial
    P.tracks.forEach(t=>{const o=B.tracks.find(x=>x.id===t.id);if(o){t.len=o.len;t.steps=JSON.parse(JSON.stringify(o.steps));}t.off=0;});
    return;
  }
  S.tracks.forEach((st,i)=>{
    if(st.lock||!st.evo)return;
    const every=st.evoEvery>0?st.evoEvery:S.evo.bars;
    if(b%every===0)mutateTrack(S,P.tracks[i],amt,rng(h32(st.id,b,S.seed^EVO_SALT)));   // un flux par piste et par mesure
  });
  if(S.evo.layers&&b%S.evo.bars===0)                   // évolution par couches : des pistes entrent/sortent (sauf le kick)
    S.tracks.forEach((st,i)=>{if(st.id!=='kick'&&!st.lock&&hash01('L'+st.id,b,S.seed)<amt)P.tracks[i].off=P.tracks[i].off?0:1;});
}
/* UNE seule fonction produit les événements d'un pas : la lecture live et l'export l'appellent toutes les deux. */
function tickEvents(S,P,B,tk){
  if(P&&tk>0&&tk%16===0)evoBar(S,P,B,tk/16);
  const out=[];
  S.tracks.forEach((st,i)=>{
    if(st.mute)return;
    const t=P?P.tracks[i]:st;if(t.off)return;
    const e=trackEvent(S,t,tk);if(e){e.t=tk+swingOff(S,tk);out.push(e);}
  });
  return out;
}
function renderEvents(S,bars,evo){
  const ps=evo?playState(S):{P:null,B:null},out=[];
  for(let tk=0;tk<bars*16;tk++)out.push(...tickEvents(S,ps.P,ps.B,tk));
  return out;
}
/* Réalignement des cycles : plus petit commun multiple des longueurs (et de la mesure de 16 pas). */
const gcd=(a,b)=>b?gcd(b,a%b):a;
function cycleSteps(S){let L=16;S.tracks.forEach(t=>{if(!t.mute)L=L/gcd(L,t.len)*t.len;});return L;}
function cycleBars(S){return cycleSteps(S)/16;}

/* ---------- MIDI (SMF) et ZIP ---------- */
function vlq(n){n=Math.max(0,Math.round(n));const b=[n&127];while(n>>=7)b.unshift((n&127)|128);return b;}
const utf8=s=>Array.from(new TextEncoder().encode(s));
/* v2.1 : messages d'initialisation d'une piste (Program Change puis CC), canal = t.ch. Envoyés au pas 0 de chaque .mid et au démarrage de la lecture live. */
function initMsgs(t){
  const c=clamp((t.ch|0)||1,1,16)-1,out=[];
  if(t.pc>=0&&t.pc<=127)out.push([0xC0|c,t.pc|0]);
  (t.cc||[]).forEach(x=>{if(x&&x.n>=0&&x.n<=127&&x.v>=0&&x.v<=127)out.push([0xB0|c,x.n|0,x.v|0]);});
  return out;
}
/* « 74=100, 71=40 » -> [{n:74,v:100},{n:71,v:40}] ; null si invalide ; au plus 8 contrôleurs */
function parseCC(str){
  const t=String(str||'').trim();if(!t)return[];
  const out=[];
  for(const part of t.split(/[,;\s]+/).filter(Boolean)){
    const m=/^(\d{1,3})=(\d{1,3})$/.exec(part);
    if(!m||+m[1]>127||+m[2]>127)return null;
    out.push({n:+m[1],v:+m[2]});
  }
  return out.length>8?null:out;
}
const ccText=cc=>(cc||[]).map(x=>x.n+'='+x.v).join(', ');
function midiTrack(name,evs,total,bpm,tempo,init){
  const raw=[{at:0,o:0,b:[0xFF,3,...vlq(utf8(name).length),...utf8(name)]}];
  if(tempo){const us=Math.round(6e7/bpm);raw.push({at:0,o:0,b:[0xFF,0x51,3,us>>16&255,us>>8&255,us&255]},{at:0,o:0,b:[0xFF,0x58,4,4,2,24,8]});}
  (init||[]).forEach(b=>raw.push({at:0,o:0,b}));
  evs.forEach(e=>{
    const a=Math.round(e.t*ST);if(a>=total)return;
    const z=Math.max(a+1,Math.min(total,a+Math.max(1,Math.round(e.dur*ST))));
    const c=clamp(e.ch|0,1,16)-1,nt=clamp(e.note|0,0,127),vl=clamp(e.vel|0,1,127);   // v2.2 (B4) : bornes de sécurité (aucun effet sur un état valide)
    raw.push({at:a,o:2,b:[0x90|c,nt,vl]},{at:z,o:1,b:[0x80|c,nt,0]});
  });
  raw.sort((x,y)=>x.at-y.at||x.o-y.o);
  const out=[];let last=0;
  raw.forEach(e=>{out.push(...vlq(e.at-last),...e.b);last=e.at;});
  out.push(...vlq(Math.max(0,total-last)),0xFF,0x2F,0);
  return out;
}
function smf(format,tracks){
  const b=[0x4D,0x54,0x68,0x64,0,0,0,6,0,format,tracks.length>>8&255,tracks.length&255,PPQ>>8,PPQ&255];
  tracks.forEach(t=>{const n=t.length;b.push(0x4D,0x54,0x72,0x6B,n>>>24&255,n>>>16&255,n>>>8&255,n&255);for(let i=0;i<n;i++)b.push(t[i]);});
  return new Uint8Array(b);
}
let CRC_T=null;
function crc32(u){
  if(!CRC_T){CRC_T=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;CRC_T[n]=c>>>0;}}
  let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRC_T[(c^u[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0;
}
function makeZip(files){
  const enc=new TextEncoder(),parts=[],cen=[];let off=0;
  files.forEach(f=>{
    const nm=enc.encode(f.name),crc=crc32(f.data),sz=f.data.length;
    const lh=new DataView(new ArrayBuffer(30));
    lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(12,0x21,true);
    lh.setUint32(14,crc,true);lh.setUint32(18,sz,true);lh.setUint32(22,sz,true);lh.setUint16(26,nm.length,true);
    parts.push(new Uint8Array(lh.buffer),nm,f.data);
    const ch=new DataView(new ArrayBuffer(46));
    ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(14,0x21,true);
    ch.setUint32(16,crc,true);ch.setUint32(20,sz,true);ch.setUint32(24,sz,true);ch.setUint16(28,nm.length,true);ch.setUint32(42,off,true);
    cen.push(new Uint8Array(ch.buffer),nm);
    off+=30+nm.length+sz;
  });
  const cs=cen.reduce((a,b)=>a+b.length,0),end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);
  end.setUint32(12,cs,true);end.setUint32(16,off,true);
  return[...parts,...cen,new Uint8Array(end.buffer)];
}
function exportFiles(S,bars,evo){
  const evs=renderEvents(S,bars,evo),total=bars*16*ST,files=[];
  const of=t=>evs.filter(e=>e.id===t.id);
  S.tracks.forEach((t,i)=>{const e=of(t);if(e.length)files.push({name:`${i+1}-${t.id}.mid`,data:smf(0,[midiTrack(t.name,e,total,S.bpm,true,initMsgs(t))])});});
  files.push({name:'0-toutes-les-pistes.mid',data:smf(1,[midiTrack('Tempo',[],total,S.bpm,true),...S.tracks.map(t=>midiTrack(t.name,of(t),total,S.bpm,false,initMsgs(t)))])});
  const txt=`Psykatrie Groove Lab\r\nStyle : ${STYLES[S.style].label}\r\nTempo : ${S.bpm} BPM, swing ${S.swing} %\r\nTonalité : ${NOTE_NAMES[S.root]} ${S.scale}\r\nSeed : ${S.seed}\r\nDurée : ${bars} mesures en 4/4 (1 mesure = 16 pas), 480 PPQ\r\nBoucle : ${(bars*16)%cycleSteps(S)===0?'alignée (toutes les pistes retombent en phase)':'NON alignée : cycle exact = '+cycleBars(S)+' mesures'}${evo&&S.evo.on?' ; évolution incluse (la boucle ne se répète pas à l\'identique)':''}\r\nCanaux : ${S.tracks.map(t=>t.name+' '+t.ch+(t.pc>=0?' (PC '+t.pc+')':'')+((t.cc||[]).length?' (CC '+ccText(t.cc)+')':'')).join(', ')}\r\nNotes batterie par défaut (GM) : kick 36, clap 39, hat 42/46, perc 37/41/45/50\r\n`;
  files.push({name:'LISEZMOI.txt',data:new TextEncoder().encode(txt)});
  return files;
}
if(typeof module!=='undefined'){module.exports={newState,GTS_VERSION,migrate,sanitizeState,generateAll,genTrack,genLegacy,rng,h32,trackRng,mutateTrack,morphTo,snap,renderEvents,tickEvents,playState,evoBar,cycleSteps,cycleBars,trackEvent,stepEvent,pitch,noteName,initMsgs,parseCC,ccText,exportFiles,makeZip,crc32,smf,midiTrack,applyStyle,resizeTrack,registerEngine,ENGINES,tr,hash01,blank,clamp,rint,pick,degToSemi,swingOff,stepSec,NOTE_NAMES,DEF_CHAR,TRACK_DEFS,LENS,STYLES,SCALES,PPQ,ST,vlq};require('./styles.js');}
/* ---------- Moteurs de style v2 : ACIDCORE et TRIBE (modules séparés) ----------
   Chaque moteur est un objet enregistré avec registerEngine(clé, moteur) :
     layout : longueurs de pistes imposées au changement de style (sauf pistes verrouillées)
     char   : valeurs initiales des macros  S.char = { stab, vari, cplx, chaos }  (0..1)
     evo    : réglages d'évolution initiaux (bars, amt, ret, layers)
     <id>   : générateur d'une piste (S, t, r) -> steps[] ; une piste non définie retombe sur genLegacy (v1)
   Les moteurs « acid » et « hardtek » ne sont pas encore séparés : ils utilisent toujours genLegacy.
   Toute hypothèse musicale ci-dessous est un POINT DE DÉPART à corriger par l'utilisateur (voir docs/12). */
/* L'objet X est évalué HORS de la fonction (sinon les noms déstructurés ci-dessous masqueraient les globaux : TDZ). */
(function (X) {
  const { blank, rint, pick, clamp, registerEngine } = X;

  const mk = n => blank(n);
  const put = (s, i, v, x) => { if (i >= 0 && i < s.length) Object.assign(s[i], { on: 1, v: clamp(Math.round(v), 30, 127) }, x || {}); };
  /* Composition additive : découpe n pas en groupes de tailles tirées dans `sizes` (rythmes « 3+3+2 »). */
  function comp(r, n, sizes) {
    const out = []; let left = n;
    while (left > 0) {
      const ok = sizes.filter(z => z <= left);
      if (!ok.length) { out[out.length - 1] += left; break; }
      const z = pick(r, ok); out.push(z); left -= z;
    }
    return out;
  }
  const starts = c => { let p = 0; return c.map(z => { const s = p; p += z; return s; }); };
  const T332 = [3, 3, 2, 3, 3, 2];                       // tresillo doublé : 16 pas
  const S332 = starts(T332);                              // [0,3,6,8,11,14]

  /* =========================== ACIDCORE ===========================
     Hypothèses : 4/4 martelé, hat ouvert sur les contretemps, ligne 303 quasi continue sur 2 mesures
     (appel / réponse), répétition obsessionnelle d'une cellule de 4 ou 8 pas, accents sur un gabarit
     syncopé, quelques notes de TENSION (b2, b5) et une RÉSOLUTION vers la tonique en fin de phrase. */
  const ACC = [[0, 3, 6, 10, 12], [0, 4, 8, 12], [0, 3, 7, 10, 13], [0, 2, 6, 8, 11, 14]];
  const TENSION = [1, 4, 6], STABLE = [2, 3, 5, 7];       // degrés de « Acidcore (phrygien + b5) »
  const ACIDCORE = {
    char: { stab: .8, vari: .35, cplx: .55, chaos: .15 },
    layout: { acid: 32, lead: 32, perc: 16 },
    evo: { bars: 2, amt: .12, ret: 8, layers: 0 },
    kick(S, t, r) {
      const c = S.char, n = t.len, s = mk(n);
      for (let i = 0; i < n; i++) {
        const q = i % 16;
        if (q % 4 === 0) put(s, i, 118);
        else if (q >= 14 && r() < .1 + .35 * c.vari) put(s, i, 92);               // double-kick de fin de mesure
        else if (q === 10 && r() < c.chaos * .4) put(s, i, 84);
      }
      return s;
    },
    clap(S, t, r) {
      const c = S.char, n = t.len, s = mk(n);
      for (let i = 0; i < n; i++) {
        const q = i % 16;
        if (q % 8 === 4) put(s, i, 106);
        else if (q >= 13 && r() < c.cplx * .5) put(s, i, 66 + (q - 12) * 10);     // roulement de clap vers la mesure suivante
        else if (q === 7 && r() < c.chaos * .3) put(s, i, 60, { p: 80 });
      }
      return s;
    },
    hat(S, t, r) {
      const d = t.dens / 100, n = t.len, s = mk(n);
      for (let i = 0; i < n; i++) {
        const q = i % 16;
        if (q % 4 === 2) put(s, i, 100, { n: 1 });                                  // hat ouvert sur chaque contretemps de croche
        else if (q % 2 === 1 && r() < .55 + .4 * d) put(s, i, q % 4 === 1 ? 64 : 78);
      }
      return s;
    },
    acid(S, t, r) {
      const c = S.char, n = t.len, d = t.dens / 100, s = mk(n), bars = Math.max(1, Math.ceil(n / 16));
      const pool = () => r() < .5 ? 0 : (r() < .15 + .5 * c.cplx ? pick(r, TENSION) : pick(r, STABLE));
      const cl = r() < .3 + .4 * c.cplx ? 8 : 4;                                   // cellule obsessionnelle
      const cell = Array.from({ length: cl }, (_, j) => j === 0 ? 0 : pool());
      const accT = ACC[Math.floor(r() * ACC.length)];
      const bar0 = mk(16);
      for (let i = 0; i < 16; i++) {
        const isAcc = accT.includes(i), pRest = (1 - d) * (i % 2 ? 1 : .3);
        if (i === 0 || isAcc || r() >= pRest)
          Object.assign(bar0[i], { on: 1, n: cell[i % cl], o: (i % 4 === 3 && r() < .1 + .25 * c.vari) ? 1 : 0, a: isAcc ? 1 : 0, v: isAcc ? 100 : 92 + rint(r, -4, 4) });
      }
      const nSl = 1 + Math.round(c.cplx * 2), cand = [2, 5, 7, 9, 11, 13];
      for (let k = 0; k < nSl; k++) { const i = pick(r, cand); if (bar0[i].on && bar0[i - 1].on && bar0[i].n !== bar0[i - 1].n) bar0[i].s = 1; }
      const core = [];
      for (let b = 0; b < bars; b++) {
        const bar = bar0.map(x => ({ ...x }));
        if (b > 0) for (let i = 1; i < 12; i++) {                                  // appel : mesure 1 recopiée, plus ou moins fidèlement
          if (r() >= c.stab && bar[i].on) { if (r() < .6) bar[i].n = pool(); else if (i + 1 < 12 && bar[i].a && !bar[i + 1].a && bar[i + 1].on) { bar[i].a = 0; bar[i + 1].a = 1; } }
        }
        if (b === bars - 1) {                                                      // RÉSOLUTION : tension, approche par b2, tonique accentuée en slide
          Object.assign(bar[12], { on: 1, n: pick(r, TENSION), a: 1, s: 0, o: 0, v: 100 });
          Object.assign(bar[13], { on: 1, n: pick(r, TENSION), a: 0, s: 0, o: 0, v: 94 });
          Object.assign(bar[14], { on: 1, n: 1, a: 0, s: 0, o: 0, v: 94 });
          Object.assign(bar[15], { on: 1, n: 0, a: 1, s: 1, o: 0, v: 104 });
        } else {                                                                   // phrase ouverte : la tension reste suspendue
          Object.assign(bar[12], { on: 1, n: 0, a: 0, s: 0, o: 0, v: 94 });
          Object.assign(bar[13], { on: 1, n: pick(r, STABLE), a: 0, s: 0, o: 0, v: 92 });
          Object.assign(bar[14], { on: 1, n: 4, a: 1, s: 0, o: 0, v: 100 });
          Object.assign(bar[15], { on: 1, n: pick(r, [1, 4, 7]), a: 0, s: 1, o: 0, v: 96 });
        }
        for (let i = 0; i < 16 && b * 16 + i < n; i++) s[b * 16 + i] = bar[i];
        for (let j = 0; j < cl; j++) if (b * 16 + j < n) core.push(b * 16 + j);
        accT.forEach(i => { if (b * 16 + i < n) core.push(b * 16 + i); });
      }
      t.core = [...new Set(core)];
      return s;
    }
  };

  /* ============================ TRIBE ============================
     Hypothèses : le groove naît des percussions en rythmes additifs asymétriques (3+3+2…) joués sur des
     cycles de longueurs différentes (16 / 24 / 20 pas : le motif complet ne revient qu'au bout de 15 mesures),
     kick brisé, shaker continu accentué par groupes, basse profonde et rare, stabs hypnotiques ;
     l'évolution passe par l'entrée et la sortie de COUCHES plus que par la modification des notes. */
  const TRIBE = {
    char: { stab: .7, vari: .4, cplx: .6, chaos: .2 },
    layout: { perc: 24, lead: 20, acid: 16 },
    evo: { bars: 4, amt: .2, ret: 16, layers: 1 },
    kick(S, t, r) {
      const c = S.char, n = t.len, s = mk(n);
      for (let i = 0; i < n; i++) {
        const q = i % 16;
        if (q === 0 || q === 8) put(s, i, 118);
        else if ([3, 6, 11, 14].includes(q) && r() < .25 + .45 * c.cplx) put(s, i, 96 + rint(r, -6, 6));
        else if ((q === 7 || q === 15) && r() < c.chaos * .4) put(s, i, 80, { p: 85 });
      }
      t.core = [0, 8].filter(i => i < n);
      return s;
    },
    clap(S, t, r) {
      const c = S.char, n = t.len, s = mk(n), on4 = r() < .55;
      for (let i = 0; i < n; i++) {
        const q = i % 16;
        if (q === 12) put(s, i, 100);
        else if (q === 4 && on4) put(s, i, 92);
        else if ((q === 6 || q === 11) && r() < c.cplx * .2) put(s, i, 70, { p: 70 });
      }
      return s;
    },
    hat(S, t, r) {
      const d = t.dens / 100, n = t.len, s = mk(n), acc = new Set(S332);
      for (let i = 0; i < n; i++) {
        const q = i % 16;
        if (q === 14 && r() < .6) put(s, i, 92, { n: 1 });                         // hat ouvert juste avant la mesure suivante
        else if (acc.has(q)) put(s, i, 92);                                         // accent sur chaque début de groupe 3+3+2
        else if (r() < .5 + .45 * d) put(s, i, 58 + rint(r, 0, 12));
      }
      t.core = S332.filter(i => i < n);
      return s;
    },
    perc(S, t, r) {
      const c = S.char, n = t.len, s = mk(n);
      const A = comp(r, n, [3, 3, 3, 2, 4]), sA = starts(A);
      sA.forEach((p, k) => put(s, p, 100 + rint(r, -6, 6), { n: 2 }));             // tom grave sur chaque début de groupe
      sA.forEach((p, k) => { if (A[k] >= 3 && r() < .35 + .4 * c.cplx) { const q = p + A[k] - 1; if (!s[q].on) put(s, q, 76 + rint(r, -6, 6), { n: 3 }); } });   // levée vers le groupe suivant
      const C = comp(r, n, [2, 3, 5]), rot = rint(r, 0, n - 1);                     // 2e cycle indépendant, décalé : contre-rythme
      starts(C).forEach(p => { const q = (p + rot) % n; if (!s[q].on) put(s, q, 64 + rint(r, 0, 10), { n: 0, p: c.chaos > .4 ? 80 : 100 }); });
      for (let i = 0; i < n; i++) if (!s[i].on && r() < c.chaos * .12) put(s, i, 54, { n: 1, p: 70 });
      t.core = sA;
      return s;
    },
    acid(S, t, r) {                                                                 // basse profonde, rare, calée sur les groupes 3+3+2
      const c = S.char, d = t.dens / 100, n = t.len, s = mk(n), core = [];
      S332.forEach((p, k) => {
        if (p >= n) return;
        if (p === 0 || r() < .5 + .5 * d) {
          const deg = p === 0 ? 0 : (r() < .6 ? 0 : pick(r, [2, 3, 4]));
          put(s, p, 98 + rint(r, -4, 4), { n: deg, o: deg === 0 && r() < .35 ? -1 : 0, l: T332[k], a: p === 0 || r() < .2 * c.vari ? 1 : 0, s: (p > 0 && r() < .1 + .15 * c.vari) ? 1 : 0 });
          core.push(p);
        }
      });
      t.core = core;
      return s;
    },
    lead(S, t, r) {                                                                 // stabs hypnotiques sur un cycle de 20 pas
      const c = S.char, d = t.dens / 100, n = t.len, s = mk(n), core = [];
      const G = comp(r, n, [3, 4, 5]);
      starts(G).forEach((p, k) => {
        if (k === 0 || r() < .3 + d) {
          put(s, p, 86 + rint(r, -6, 8), { n: pick(r, [0, 2, 4, 7]), o: r() < .5 ? 1 : 0, l: pick(r, [2, 3]), a: r() < .1 ? 1 : 0, p: c.chaos > .4 ? 80 : 100 });
          if (k === 0) core.push(p);
        }
      });
      t.core = core;
      return s;
    }
  };

  registerEngine('core', ACIDCORE);
  registerEngine('tribe', TRIBE);
})((typeof module !== 'undefined') ? require('./engine.js') : { blank, rint, pick, clamp, registerEngine });
/* ====================================================================================================
   GTS V3 — noyau (espace de noms unique `GTS3`).
   Règles de ce dossier (src/v3/) :
   - AUCUN accès à window / document / navigator / AudioContext / localStorage ici : le moteur V3 doit pouvoir être exécuté
     tel quel dans un environnement sans navigateur (Node, moteur JS embarqué d'un plugin). Vérifié par tests/v3/test-portabilite.js.
   - Les globaux du moteur V2 (blank, rng, h32, clamp, genTrack, trackRng, cycleSteps, STYLES…) ne sont lus QUE dans ce fichier,
     via l'adaptateur GTS3.v2. Les autres modules passent par GTS3.v2 (vérifié par un test statique).
   - Les fichiers V2 (engine.js, styles.js, audio.js) ne sont pas modifiés (vérifié par SHA-256 : tests/v3/test-v2-intact.js).
   Trois versions distinctes (ne jamais les confondre) :
     APP_VERSION        version de l'application
     PROJECT_FORMAT     format de fichier projet (S.v : 1 ou 2 = V2 ; 3 = V3)
     GENERATOR_VERSION  version des générateurs V3 : même graine + mêmes paramètres + même GENERATOR_VERSION = même résultat
   ==================================================================================================== */
const GTS3 = {
  APP_VERSION: '3.0.0-dev.3',
  PROJECT_FORMAT: 3,
  GENERATOR_VERSION: 1,
  DNA_VERSION: 1,
  grammars: {},
  presets: {},
  ports: {},
};
/* Adaptateur V2 : seul point de lecture des globaux du moteur V2 (résolus à l'appel, après le chargement d'engine.js). */
GTS3.v2 = {
  /* GHI integration seam: scale table access and optional event filter.
     The filter is installed once; when GHI is OFF it returns the original event array. */
  scales: () => SCALES,
  installTickFilter: f => {
    if (GTS3._rawTick) return;
    GTS3._rawTick = tickEvents;
    tickEvents = (S, P, B, tk) => {
      const raw = GTS3._rawTick(S, P, B, tk);
      try { return f(S, raw, tk); }
      catch (e) {
        GTS3._fault = String(e && e.message || e);
        if (GTS3.onFault) GTS3.onFault(GTS3._fault);
        return raw;
      }
    };
  },
  /* Explicit source for isolated V3 pipelines: bypasses the legacy global GHI wrapper when present. */
  rawTickEvents: (S, P, B, tk) => (GTS3._rawTick || tickEvents)(S, P, B, tk),

  blank: n => blank(n),
  clamp: (x, a, b) => clamp(x, a, b),
  rint: (r, a, b) => rint(r, a, b),
  pick: (r, a) => pick(r, a),
  rng: seed => rng(seed),
  h32: (s, i, seed) => h32(s, i, seed),
  trackRng: (S, t, salt) => trackRng(S, t, salt),
  genTrack: (S, t, r) => genTrack(S, t, r),
  cycleSteps: S => cycleSteps(S),
  sanitizeState: o => sanitizeState(o),
  migrate: S => migrate(S),
  resizeTrack: (t, n) => resizeTrack(t, n),
  trackIds: () => TRACK_DEFS.map(d => d.id),
  styleKeys: () => Object.keys(STYLES),
  lens: () => LENS.slice(),
  hash01: (s, i, seed) => hash01(s, i, seed),
};
GTS3.util = (function (V) {
  const mod = (a, n) => ((a % n) + n) % n;
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const lcm = (a, b) => (a / gcd(a, b)) * b;
  const deep = o => JSON.parse(JSON.stringify(o));
  /* Empreinte déterministe (FNV-1a étendu, 32 bits) : sert à tracer un contexte, PAS à la sécurité. */
  const hash = str => V.h32(String(str), 0, 0).toString(16).padStart(8, '0');
  return { mod, gcd, lcm, deep, hash };
})(GTS3.v2);
/* Graine V3 d'un rôle : (rôle, sel, graine du projet, version de générateur). Flux INDÉPENDANT par rôle, distinct des flux V2 (préfixe « v3/ »). */
GTS3.seed3 = function (S, role, salt) {
  return GTS3.v2.h32('v3/' + role, (salt | 0), (((S.seed >>> 0) ^ (3 << 16) ^ GTS3.GENERATOR_VERSION) >>> 0));
};
GTS3.rng3 = (S, role, salt) => GTS3.v2.rng(GTS3.seed3(S, role, salt));
/* GTS V3 — identité d'événement indépendante de la génération V2.
   roleId = fonction musicale ; trackId = piste/générateur source ; instrumentId = instance sonore ciblée.
   id reste un alias de roleId pour les dispatchers historiques.
   Le fallback legacy ne distingue qu'une instance par rôle : ne pas l'utiliser pour des doublons de rôle. */
GTS3.eventIdentity = (() => {
  const valid = x => typeof x === 'string' && x.trim().length > 0;
  const roleOf = e => {
    const role = valid(e.roleId) ? e.roleId : e.id;
    if (!valid(role)) throw new TypeError('event roleId/id must be a non-empty string');
    if (valid(e.roleId) && valid(e.id) && e.roleId !== e.id) {
      throw new TypeError('event id alias conflicts with roleId');
    }
    return role;
  };
  const legacy = roleId => ({
    trackId: 'legacy-track:' + roleId,
    instrumentId: 'legacy-instrument:' + roleId
  });
  const legacyResolver = (event, index, roleId) => legacy(roleId || roleOf(event));

  function normalize(events, resolver) {
    if (!Array.isArray(events)) throw new TypeError('events must be an array');
    if (resolver != null && typeof resolver !== 'function' &&
        !(resolver && typeof resolver.resolve === 'function')) {
      throw new TypeError('identity resolver must be a function or expose resolve()');
    }
    let changed = false;
    const out = events.map((event, index) => {
      if (!event || typeof event !== 'object' || Array.isArray(event)) {
        throw new TypeError('event at index ' + index + ' must be an object');
      }
      const roleId = roleOf(event);
      let identity;
      if (typeof resolver === 'function') identity = resolver(event, index, roleId);
      else if (resolver && typeof resolver.resolve === 'function') identity = resolver.resolve(event, index, roleId);
      else if (valid(event.trackId) && valid(event.instrumentId)) {
        identity = { trackId: event.trackId, instrumentId: event.instrumentId };
      } else if (event.trackId == null && event.instrumentId == null) {
        identity = legacy(roleId);
      } else {
        throw new TypeError('event must provide both trackId and instrumentId');
      }
      if (!identity || !valid(identity.trackId) || !valid(identity.instrumentId)) {
        throw new TypeError('identity resolver must return non-empty trackId and instrumentId');
      }
      const trackId = identity.trackId.trim(), instrumentId = identity.instrumentId.trim();
      const eventChanged = event.id !== roleId || event.roleId !== roleId ||
        event.trackId !== trackId || event.instrumentId !== instrumentId;
      if (eventChanged) changed = true;
      return eventChanged ? Object.assign({}, event, { id: roleId, roleId, trackId, instrumentId }) : event;
    });
    return changed ? out : events;
  }

  function assert(events) {
    if (!Array.isArray(events)) throw new TypeError('events must be an array');
    events.forEach((event, index) => {
      if (!event || typeof event !== 'object' || !valid(event.roleId) ||
          event.id !== event.roleId || !valid(event.trackId) || !valid(event.instrumentId)) {
        throw new TypeError('event identity invalid at index ' + index);
      }
    });
    return true;
  }

  return Object.freeze({ legacyResolver, normalize, assert });
})();
/* GTS V3 — registre d'instances d'instruments audio/MIDI.
   Ce registre route par instrumentId + trackId + roleId ; il ne déduit jamais une instance du seul rôle.
   Les moteurs et adaptateurs restent possédés par l'appelant, sauf owned:true explicite. */
GTS3.createInstrumentRegistry = function (options) {
  options = options || {};
  const entries = new Map();
  const onError = typeof options.onError === 'function' ? options.onError : () => {};
  let disposed = false;
  const valid = x => typeof x === 'string' && x.trim().length > 0;
  const assertActive = () => { if (disposed) throw new Error('instrument registry disposed'); };

  function rolesOf(value) {
    const roles = (Array.isArray(value) ? value.slice() : [value]).map(x => valid(x) ? x.trim() : x);
    if (!roles.length || roles.some(x => !valid(x))) throw new TypeError('instrument roles must be non-empty strings');
    if (new Set(roles).size !== roles.length) throw new TypeError('instrument roles must be unique');
    return roles;
  }

  function register(spec) {
    assertActive();
    if (!spec || typeof spec !== 'object') throw new TypeError('instrument registration must be an object');
    const instrumentId = spec.instrumentId, trackId = spec.trackId;
    if (!valid(instrumentId) || !valid(trackId)) throw new TypeError('instrumentId and trackId are required');
    const instrumentKey = instrumentId.trim(), trackKey = trackId.trim();
    if (entries.has(instrumentKey)) throw new Error('instrument already registered: ' + instrumentKey);
    const roles = rolesOf(spec.roles);
    const audio = spec.audio || null, midi = spec.midi || null;
    if (audio && (typeof audio !== 'object' || typeof audio.trigger !== 'function')) {
      throw new TypeError('audio instance must expose trigger(event, when, stepDuration)');
    }
    if (midi && (typeof midi !== 'object' || typeof midi.send !== 'function')) {
      throw new TypeError('MIDI route must expose send(event, when, stepDuration)');
    }
    if (!audio && !midi) throw new TypeError('instrument requires an audio engine or MIDI route');
    entries.set(instrumentKey, {
      instrumentId: instrumentKey, trackId: trackKey, roles: new Set(roles),
      audio, midi, enabled: spec.enabled !== false, owned: spec.owned === true, dispatches: 0,
      disposal: { audioDone: !audio || !spec.owned || typeof audio.dispose !== 'function', midiDone: !midi || !spec.owned || typeof midi.dispose !== 'function' }
    });
    return instrumentKey;
  }

  function match(event) {
    if (!event || typeof event !== 'object' || Array.isArray(event)) return { entry: null, reason: 'invalid-event' };
    const roleId = event.roleId || event.id;
    if (!valid(roleId) || (valid(event.roleId) && valid(event.id) && event.roleId !== event.id)) {
      return { entry: null, reason: 'invalid-role' };
    }
    if (!valid(event.instrumentId) || !valid(event.trackId)) return { entry: null, reason: 'missing-identity' };
    const entry = entries.get(event.instrumentId);
    if (!entry) return { entry: null, reason: 'unknown-instrument' };
    if (!entry.enabled) return { entry: null, reason: 'disabled' };
    if (entry.trackId !== event.trackId) return { entry: null, reason: 'track-mismatch' };
    if (!entry.roles.has(roleId)) return { entry: null, reason: 'role-mismatch' };
    return { entry, reason: null };
  }

  function dispatchAudio(event, when, stepDuration) {
    assertActive();
    const m = match(event); if (!m.entry || !m.entry.audio) return { routed: false, reason: m.reason || 'no-audio-engine' };
    const detail = m.entry.audio.trigger(event, when, stepDuration);
    // Un moteur peut refuser explicitement l'événement en renvoyant { rejected: true } : il n'est alors pas compté
    // comme routé. Les autres retours (undefined, false pour une piste muette, objet de détail) restent « routés ».
    if (detail && typeof detail === 'object' && detail.rejected === true) {
      return { routed: false, reason: 'audio-rejected', instrumentId: m.entry.instrumentId };
    }
    m.entry.dispatches++;
    const out = { routed: true, instrumentId: m.entry.instrumentId, target: 'audio' };
    if (detail !== undefined) out.detail = detail;
    return out;
  }

  function dispatchMidi(event, when, stepDuration) {
    assertActive();
    const m = match(event); if (!m.entry || !m.entry.midi) return { routed: false, reason: m.reason || 'no-midi-route' };
    m.entry.midi.send(event, when, stepDuration); m.entry.dispatches++;
    return { routed: true, instrumentId: m.entry.instrumentId, target: 'midi' };
  }

  function dispatch(event, when, stepDuration) {
    const audio = dispatchAudio(event, when, stepDuration);
    const midi = dispatchMidi(event, when, stepDuration);
    return { audio, midi, instrumentId: audio.routed || midi.routed ? event.instrumentId : null };
  }

  function panic(entry, at) {
    const errors = [];
    if (entry.audio && typeof entry.audio.allNotesOff === 'function') {
      try { entry.audio.allNotesOff(at); } catch (e) { errors.push(e); }
    }
    if (entry.midi && typeof entry.midi.allNotesOff === 'function') {
      try { entry.midi.allNotesOff(at); } catch (e) { errors.push(e); }
    }
    errors.forEach(error => { try { onError({ instrumentId: entry.instrumentId, error }); } catch (ignored) {} });
    return errors.length === 0;
  }

  function allNotesOff(instrumentId, at) {
    assertActive();
    if (instrumentId != null) {
      const entry = entries.get(instrumentId); return entry ? panic(entry, at) : false;
    }
    let clean = true; entries.forEach(entry => { if (!panic(entry, at)) clean = false; });
    return clean;
  }

  function unregister(instrumentId, at) {
    assertActive();
    const entry = entries.get(instrumentId); if (!entry) return false;
    panic(entry, at);
    if (entry.owned) {
      [entry.audio, entry.midi].forEach(target => {
        if (target && typeof target.dispose === 'function') {
          try { target.dispose(); } catch (error) { try { onError({ instrumentId, error }); } catch (ignored) {} }
        }
      });
    }
    entries.delete(instrumentId);
    return true;
  }

  /* Detailed, retryable unregister for transactional retirement.
     Legacy unregister remains behavior-compatible; new coordinators must use this API. */
  function unregisterDetailed(instrumentId, at) {
    assertActive();
    const entry = entries.get(instrumentId);
    if (!entry) return { ok: true, removed: false, alreadyRemoved: true, errors: [], warnings: [] };
    entry.enabled = false;
    const warnings = [];
    const errors = [];
    const panicErrors = [];
    if (entry.audio && typeof entry.audio.allNotesOff === 'function') {
      try { entry.audio.allNotesOff(at); } catch (error) { panicErrors.push(error); }
    }
    if (entry.midi && typeof entry.midi.allNotesOff === 'function') {
      try { entry.midi.allNotesOff(at); } catch (error) { panicErrors.push(error); }
    }
    panicErrors.forEach(error => {
      warnings.push({ phase: 'panic', message: error && error.message ? error.message : String(error) });
      try { onError({ instrumentId, error }); } catch (ignored) {}
    });
    if (entry.owned) {
      const targets = [
        { key: 'audioDone', target: entry.audio },
        { key: 'midiDone', target: entry.midi }
      ];
      targets.forEach(item => {
        if (entry.disposal[item.key]) return;
        if (!item.target || typeof item.target.dispose !== 'function') {
          entry.disposal[item.key] = true;
          return;
        }
        try {
          item.target.dispose(at);
          entry.disposal[item.key] = true;
        } catch (error) {
          errors.push({
            target: item.key === 'audioDone' ? 'audio' : 'midi',
            message: error && error.message ? error.message : String(error)
          });
          try { onError({ instrumentId, error }); } catch (ignored) {}
        }
      });
    }
    if (errors.length) return { ok: false, removed: false, pending: true, instrumentId: entry.instrumentId, errors, warnings };
    entries.delete(instrumentId);
    return { ok: true, removed: true, instrumentId: entry.instrumentId, errors: [], warnings };
  }

  function setEnabled(instrumentId, enabled) {
    assertActive(); const entry = entries.get(instrumentId); if (!entry) return false;
    entry.enabled = !!enabled; if (!entry.enabled) panic(entry);
    return true;
  }

  function list() {
    assertActive();
    return Array.from(entries.values()).map(e => ({
      instrumentId: e.instrumentId, trackId: e.trackId, roles: Array.from(e.roles),
      enabled: e.enabled, hasAudio: !!e.audio, hasMidi: !!e.midi, owned: e.owned, dispatches: e.dispatches
    }));
  }

  function clear(at) {
    assertActive();
    Array.from(entries.keys()).forEach(id => unregister(id, at));
  }

  function dispose(at) {
    if (disposed) return;
    Array.from(entries.keys()).forEach(id => unregister(id, at));
    disposed = true;
  }

  function disposeDetailed(at) {
    if (disposed) return { ok: true, alreadyDisposed: true, pending: [], errors: [] };
    const results = Array.from(entries.keys()).map(id => unregisterDetailed(id, at));
    const pending = results.filter(result => !result.ok);
    if (entries.size === 0) {
      disposed = true;
      return { ok: true, pending: [], errors: [], warnings: results.flatMap(result => result.warnings || []) };
    }
    return {
      ok: false,
      pending: Array.from(entries.keys()),
      errors: pending.flatMap(result => result.errors || []),
      warnings: results.flatMap(result => result.warnings || [])
    };
  }

  return {
    register, unregister, unregisterDetailed, setEnabled, list, dispatch, dispatchAudio, dispatchMidi,
    allNotesOff, clear, dispose, disposeDetailed,
    get size() { return entries.size; },
    get disposed() { return disposed; }
  };
};
/* GTS V3 — pipeline événementiel portable, sans branchement global.
   Chaque pipeline possède ses registrations et son cycle de vie. Aucun patch de tickEvents,
   aucun accès DOM/audio/MIDI, aucune destruction implicite des filtres enregistrés. */
GTS3.createEventPipeline = function (options) {
  options = options || {};
  const entries = new Map();
  const onError = typeof options.onError === 'function' ? options.onError : () => {};
  let sequence = 0, disposed = false, processing = false;
  const assertActive = () => { if (disposed) throw new Error('GHI event pipeline disposed'); };
  const ordered = () => Array.from(entries.values()).sort((a, b) => a.priority - b.priority || a.sequence - b.sequence);
  function add(id, filter, opts) {
    assertActive(); opts = opts || {};
    if (typeof id !== 'string' || !id.trim()) throw new TypeError('pipeline filter id must be a non-empty string');
    if (entries.has(id)) throw new Error('pipeline filter already registered: ' + id);
    if (!(typeof filter === 'function' || (filter && typeof filter.filter === 'function'))) throw new TypeError('pipeline filter must be a function or expose filter()');
    for (const existing of entries.values()) if (existing.filter === filter) throw new Error('pipeline filter instance already registered: ' + existing.id);
    const priority = opts.priority == null ? 0 : Number(opts.priority);
    if (!Number.isFinite(priority)) throw new TypeError('pipeline priority must be finite');
    entries.set(id, { id, filter, priority, sequence: sequence++, enabled: opts.enabled !== false, failures: 0 });
    return id;
  }
  function remove(id) { assertActive(); return entries.delete(id); }
  function setEnabled(id, enabled) {
    assertActive(); const e = entries.get(id); if (!e) return false;
    e.enabled = !!enabled; return true;
  }
  function clear() { assertActive(); entries.clear(); }
  function list() {
    assertActive();
    return ordered().map(e => ({ id: e.id, priority: e.priority, enabled: e.enabled, failures: e.failures }));
  }
  function process(S, events, tick) {
    assertActive();
    if (processing) throw new Error('GHI event pipeline is not reentrant');
    if (!Array.isArray(events)) throw new TypeError('pipeline events must be an array');
    const active = ordered().filter(e => e.enabled);
    if (!active.length) return events;
    let current = events;
    processing = true;
    try {
      for (const entry of active) {
        if (disposed) break;
        try {
          const next = typeof entry.filter === 'function'
            ? entry.filter(S, current, tick)
            : entry.filter.filter(S, current, tick);
          if (!Array.isArray(next)) throw new TypeError('filter "' + entry.id + '" did not return an event array');
          current = next;
        } catch (error) {
          entry.failures++;
          entry.enabled = false; // un filtre défaillant est isolé ; réactivation explicite via setEnabled()
          try { onError({ id: entry.id, error, tick }); } catch (ignored) { /* observateur non fiable : ne casse pas le pipeline */ }
        }
      }
      return current;
    } finally { processing = false; }
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    entries.clear(); // les filtres enregistrés restent possédés par leur appelant
  }
  return {
    add, remove, setEnabled, clear, list, process, dispose,
    get size() { return entries.size; },
    get disposed() { return disposed; }
  };
};

/* Explicit, opt-in generation path. It reads raw V2 events through the single adapter seam,
   then applies only the caller-supplied pipeline. It never changes global tickEvents. */
GTS3.tickEventsWithPipeline = function (S, P, B, tick, pipeline, identityResolver) {
  if (!pipeline || typeof pipeline.process !== 'function') throw new TypeError('an EventPipeline instance is required');
  const raw = GTS3.v2.rawTickEvents(S, P, B, tick);
  /* Identity enrichment is explicit and opt-in so an empty pipeline without a resolver
     remains deeply identical to the legacy generator output. */
  const events = identityResolver == null ? raw : GTS3.eventIdentity.normalize(raw, identityResolver);
  return pipeline.process(S, events, tick);
};
/* GTS V3 — runtime explicite génération → filtres → identité → dispatch audio/MIDI.
   Ce module ne modifie aucun scheduler global. L'hôte l'appelle depuis son ordonnanceur,
   ou utilise processEvents() pour une source d'événements externe/multi-piste. */
GTS3.createInstrumentRuntime = function (options) {
  options = options || {};
  const registry = options.registry;
  if (!registry || typeof registry.dispatch !== 'function') {
    throw new TypeError('an instrument registry is required');
  }
  const pipeline = options.pipeline || GTS3.createEventPipeline(options.pipelineOptions);
  if (!pipeline || typeof pipeline.process !== 'function') {
    throw new TypeError('an EventPipeline instance is required');
  }
  const resolver = options.identityResolver || null;
  const ownsPipeline = options.ownPipeline === true || (!options.pipeline && options.ownPipeline !== false);
  const ownsRegistry = options.ownRegistry === true;
  const onUnrouted = typeof options.onUnrouted === 'function' ? options.onUnrouted : () => {};
  let disposed = false;
  const assertActive = () => { if (disposed) throw new Error('instrument runtime disposed'); };

  function processEvents(S, events, tick, when, stepDuration) {
    assertActive();
    if (!Array.isArray(events)) throw new TypeError('runtime events must be an array');
    const identified = GTS3.eventIdentity.normalize(events, resolver);
    const filtered = pipeline.process(S, identified, tick);
    GTS3.eventIdentity.assert(filtered);
    const dispatches = filtered.map(event => {
      const eventOffset = Number.isFinite(+event.offset) ? +event.offset : 0;
      const eventWhen = when + eventOffset * stepDuration;
      const result = registry.dispatch(event, eventWhen, stepDuration);
      if (!result.audio.routed && !result.midi.routed) {
        try { onUnrouted({ event, result, tick }); } catch (ignored) { /* observateur non fiable */ }
      }
      return { event, result };
    });
    return { tick, events: filtered, dispatches };
  }

  function processTick(S, P, B, tick, when, stepDuration) {
    assertActive();
    if (!GTS3.v2 || typeof GTS3.v2.rawTickEvents !== 'function') {
      throw new Error('V2 raw event source is unavailable');
    }
    const raw = GTS3.v2.rawTickEvents(S, P, B, tick);
    return processEvents(S, raw, tick, when, stepDuration);
  }

  function processTrackTick(S, tracks, tick, when, stepDuration, seed) {
    assertActive();
    if (!GTS3.TrackModel || typeof GTS3.TrackModel.eventsAtTick !== 'function') {
      throw new Error('V3 TrackModel event source is unavailable');
    }
    const raw = tracks && typeof tracks.eventsAtTick === 'function'
      ? tracks.eventsAtTick(tick, seed)
      : GTS3.TrackModel.eventsAtTick(tracks, tick, seed);
    return processEvents(S, raw, tick, when, stepDuration);
  }

  function dispose() {
    if (disposed) return;
    if (ownsPipeline && typeof pipeline.dispose === 'function') pipeline.dispose();
    if (ownsRegistry && typeof registry.dispose === 'function') registry.dispose();
    disposed = true;
  }

  return {
    processEvents, processTick, processTrackTick, dispose,
    pipeline, registry,
    get disposed() { return disposed; }
  };
};
/* GTS V3 — modèle de pistes/instances indépendant du moteur sonore et du générateur.
   Une piste possède son rôle, sa programmation, son générateur, son instrument, son mixer et sa route MIDI.
   Changer instrument.engineId ou instrument.params ne réécrit jamais pattern.steps. */
GTS3.TrackModel = (() => {
  /* Contrat MIDI13 : ordre stable des 13 rôles canoniques et canaux par défaut. */
  const CANONICAL_ROLES = Object.freeze([
    'kick', 'bass', 'snare', 'clap', 'closed_hat', 'open_hat', 'shaker',
    'cymbals', 'percussion', 'acid_1', 'acid_2', 'lead_1', 'lead_2'
  ]);
  /* Compatibilité de lecture avec les anciens projets V3 ; aucune conversion implicite. */
  const LEGACY_ROLES = Object.freeze(['hat', 'perc', 'acid', 'lead', 'bassline', 'poly-synth']);
  const ROLES = Object.freeze(CANONICAL_ROLES.concat(LEGACY_ROLES));
  const GENERATORS = Object.freeze(['manual', 'style', 'algorithm', 'ai', 'external-midi', 'imported']);
  const FAMILIES = Object.freeze(['drum', 'synth', 'sample', 'external-midi']);
  const DRUM_ROLES = new Set([
    'kick', 'snare', 'clap', 'closed_hat', 'open_hat', 'shaker', 'cymbals', 'percussion',
    'hat', 'perc'
  ]);
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const validId = x => typeof x === 'string' && x.trim().length > 0 && x.trim().length <= 120;
  const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const clone = x => JSON.parse(JSON.stringify(x));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const number = (x, d, a, b, notes, label) => {
    const n = Number(x);
    if (!Number.isFinite(n)) { if (x !== undefined) notes.push(label + ' invalide : valeur par défaut.'); return d; }
    const v = clamp(n, a, b);
    if (v !== n) notes.push(label + ' hors plage : valeur limitée.');
    return v;
  };
  const boolean = (x, d) => x === undefined ? d : !!x;
  const plain = (x, d) => obj(x) ? clone(x) : clone(d);
  const familyFor = role => DRUM_ROLES.has(role) ? 'drum' : 'synth';

  function create(spec) {
    const r = sanitize([spec]);
    if (!r.ok) throw new TypeError(r.error);
    return r.tracks[0];
  }

  function sanitize(input) {
    if (!Array.isArray(input)) return { ok: false, error: 'v3tracks doit être un tableau', tracks: [], notes: [] };
    const notes = [], tracks = [], trackIds = new Set(), instrumentIds = new Set();
    for (let i = 0; i < input.length; i++) {
      const x = input[i], at = 'v3tracks[' + i + ']';
      if (!obj(x)) return { ok: false, error: at + ' doit être un objet', tracks: [], notes };
      if (!validId(x.trackId)) return { ok: false, error: at + '.trackId absent ou invalide', tracks: [], notes };
      if (!validId(x.instrumentId)) return { ok: false, error: at + '.instrumentId absent ou invalide', tracks: [], notes };
      const trackId = x.trackId.trim(), instrumentId = x.instrumentId.trim();
      if (trackIds.has(trackId)) return { ok: false, error: 'trackId dupliqué : ' + trackId, tracks: [], notes };
      if (instrumentIds.has(instrumentId)) return { ok: false, error: 'instrumentId dupliqué : ' + instrumentId, tracks: [], notes };
      trackIds.add(trackId); instrumentIds.add(instrumentId);
      if (!ROLES.includes(x.roleId)) return { ok: false, error: at + '.roleId inconnu', tracks: [], notes };

      const name = typeof x.name === 'string' && x.name.trim() ? x.name.trim().slice(0, 64) : x.roleId.toUpperCase();
      const gen = obj(x.generator) ? x.generator : {};
      let generatorType = GENERATORS.includes(gen.type) ? gen.type : 'manual';
      if (gen.type !== undefined && generatorType !== gen.type) notes.push(at + '.generator.type inconnu : manual appliqué.');
      const pattern = obj(x.pattern) ? x.pattern : {};
      const rawLength = Number(pattern.length);
      const length = Number.isInteger(rawLength) && rawLength >= 1 && rawLength <= 4096 ? rawLength : 16;
      if (pattern.length !== undefined && length !== rawLength) notes.push(at + '.pattern.length invalide : 16 appliqué.');
      const sourceSteps = Array.isArray(pattern.steps) ? pattern.steps : [];
      if (sourceSteps.length > 4096) return { ok: false, error: at + '.pattern.steps dépasse 4096 pas', tracks: [], notes };
      const steps = Array.from({ length }, (_, step) => {
        const s = obj(sourceSteps[step]) ? sourceSteps[step] : {};
        return {
          on: boolean(s.on, false),
          velocity: Math.round(number(s.velocity, 100, 1, 127, notes, at + '.pattern.steps[' + step + '].velocity')),
          note: Math.round(number(s.note, 60, 0, 127, notes, at + '.pattern.steps[' + step + '].note')),
          duration: number(s.duration, 1, .01, 4096, notes, at + '.pattern.steps[' + step + '].duration'),
          accent: boolean(s.accent, false),
          slide: boolean(s.slide, false),
          probability: number(s.probability, 100, 0, 100, notes, at + '.pattern.steps[' + step + '].probability'),
          offset: number(s.offset, 0, -0.5, 0.5, notes, at + '.pattern.steps[' + step + '].offset'),
          ratchet: Math.round(number(s.ratchet, 1, 1, 16, notes, at + '.pattern.steps[' + step + '].ratchet')),
          n: Math.round(number(s.n, 0, 0, 127, notes, at + '.pattern.steps[' + step + '].n'))
        };
      });
      if (sourceSteps.length > length) notes.push(at + '.pattern.steps tronqués à la longueur du pattern.');
      const inst = obj(x.instrument) ? x.instrument : {};
      const family = FAMILIES.includes(inst.family) ? inst.family : familyFor(x.roleId);
      if (inst.family !== undefined && family !== inst.family) notes.push(at + '.instrument.family inconnu : famille par rôle appliquée.');
      const mixer = obj(x.mixer) ? x.mixer : {};
      const midi = obj(x.midi) ? x.midi : {};
      tracks.push({
        trackId, instrumentId, roleId: x.roleId, name,
        enabled: boolean(x.enabled, true),
        generator: {
          type: generatorType,
          id: validId(gen.id) ? gen.id.trim() : generatorType,
          params: plain(gen.params, {})
        },
        pattern: {
          patternId: validId(pattern.patternId) ? pattern.patternId.trim() : trackId + ':pattern',
          length, steps
        },
        instrument: {
          family,
          engineId: validId(inst.engineId) ? inst.engineId.trim() : null,
          presetId: validId(inst.presetId) ? inst.presetId.trim() : null,
          params: plain(inst.params, {})
        },
        mixer: {
          gain: number(mixer.gain, 1, 0, 4, notes, at + '.mixer.gain'),
          pan: number(mixer.pan, 0, -1, 1, notes, at + '.mixer.pan'),
          mute: boolean(mixer.mute, false),
          solo: boolean(mixer.solo, false),
          groupId: validId(mixer.groupId) ? mixer.groupId.trim() : null,
          sends: plain(mixer.sends, {})
        },
        midi: {
          enabled: boolean(midi.enabled, false),
          port: typeof midi.port === 'string' ? midi.port.slice(0, 120) : '',
          channel: Math.round(number(midi.channel, 1, 1, 16, notes, at + '.midi.channel'))
        }
      });
    }
    return { ok: true, tracks, notes };
  }

  function eventsForTracks(tracks, tick, seed) {
    if (!Number.isInteger(tick) || tick < 0) throw new TypeError('track tick must be a non-negative integer');
    const out = [], projectSeed = Number.isFinite(+seed) ? (+seed >>> 0) : 0;
    const anySolo = tracks.some(track => track && track.mixer && track.mixer.solo);
    tracks.forEach(track => {
      if (!track.enabled || track.mixer.mute) return;
      if (anySolo && !track.mixer.solo) return;
      const pattern = track.pattern, stepIndex = tick % pattern.length, step = pattern.steps[stepIndex];
      if (!step || !step.on) return;
      const chance = GTS3.v2.hash01('v3track:' + track.trackId, tick, projectSeed) * 100;
      if (chance >= step.probability) return;
      const count = step.ratchet, duration = step.duration / count;
      for (let i = 0; i < count; i++) {
        const offset = step.offset + i / count;
        out.push({
          id: track.roleId, roleId: track.roleId,
          trackId: track.trackId, instrumentId: track.instrumentId,
          eventId: track.trackId + '@' + tick + ':' + i,
          tick,
          note: step.note, vel: step.velocity, dur: duration,
          acc: step.accent, slideIn: step.slide, n: step.n,
          ch: track.midi.channel, offset,
          ratchetIndex: i, ratchetCount: count, patternId: pattern.patternId
        });
      }
    });
    return out;
  }

  function compile(input) {
    const clean = sanitize(input);
    if (!clean.ok) throw new TypeError(clean.error);
    const snapshot = clean.tracks;
    let disposed = false;
    return Object.freeze({
      eventsAtTick(tick, seed) {
        if (disposed) throw new Error('compiled track sequence disposed');
        return eventsForTracks(snapshot, tick, seed);
      },
      get trackCount() { return disposed ? 0 : snapshot.length; },
      dispose() { if (disposed) return; snapshot.length = 0; disposed = true; },
      get disposed() { return disposed; }
    });
  }

  function eventsAtTick(input, tick, seed) {
    const sequence = compile(input);
    try { return sequence.eventsAtTick(tick, seed); }
    finally { sequence.dispose(); }
  }

  function assert(input) {
    const r = sanitize(input);
    if (!r.ok) throw new TypeError(r.error);
    return true;
  }

  return Object.freeze({ ROLES, CANONICAL_ROLES, LEGACY_ROLES, GENERATORS, FAMILIES, create, sanitize, assert, compile, eventsAtTick });
})();
/* GTS V3 - contrat de donnees P0/P1 des instances d'instruments (Dual Acid).
   Ce module est PUR : aucun acces DOM / Web Audio / stockage. Il valide et normalise :
     - les definitions de moteurs (code, non serialisees) : engineId -> fabrique + schema ;
     - les descripteurs d'instances persists dans S.v3instances : {instanceId, engineId, params} ;
     - la liaison Track <-> Instance (1:1 pour ce jalon) : v3tracks[].instrumentId === instanceId.
   Une instance VIVANTE (moteur Web Audio, noeuds, voix) n'est jamais serialisee : voir instrument-factory.js. */
GTS3.InstanceModel = (() => {
  const ENGINE_ID = 'gts-synth';
  const MAX_INSTANCES = 64;
  /* Definitions de moteurs : identifiant de DEFINITION (engineId), jamais un identifiant d'instance. */
  const ENGINES = Object.freeze({
    'gts-synth': Object.freeze({ engineId: 'gts-synth', family: 'synth', label: 'GTS Synth', schema: 'GTS3.synth', role: 'acid' })
  });
  const DESCRIPTOR_KEYS = Object.freeze(['instanceId', 'engineId', 'params']);
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const clone = x => JSON.parse(JSON.stringify(x));
  const validId = x => typeof x === 'string' && x.trim().length > 0 && x.trim().length <= 120;

  function sanitizeParams(raw, paramSchema, at, notes) {
    if (raw === undefined) return { ok: true, params: {} };
    if (!obj(raw)) return { ok: false, error: at + '.params doit etre un objet' };
    const out = {};
    const keys = Object.keys(raw);
    if (!paramSchema) {
      if (keys.length) notes.push(at + '.params : validation moteur differee (schema ' + ENGINE_ID + ' indisponible).');
      for (const k of keys) {
        const v = raw[k];
        if (typeof v !== 'number' || !Number.isFinite(v)) return { ok: false, error: at + '.params.' + k + ' doit etre un nombre fini' };
        out[k] = v;
      }
      return { ok: true, params: out };
    }
    for (const k of keys) {
      const v = raw[k];
      if (typeof v !== 'number' || !Number.isFinite(v)) return { ok: false, error: at + '.params.' + k + ' doit etre un nombre fini' };
      if (!own(paramSchema, k)) return { ok: false, error: at + '.params : parametre inconnu "' + k + '" (aucune suppression silencieuse)' };
      const s = paramSchema[k];
      const c = Math.max(s.min, Math.min(s.max, v));
      if (c !== v) notes.push(at + '.params.' + k + ' ' + v + ' -> ' + c + ' (borne).');
      out[k] = c;
    }
    return { ok: true, params: out };
  }

  function sanitizeOne(x, paramSchema, at, notes) {
    if (!obj(x)) return { ok: false, error: at + ' doit etre un objet' };
    for (const k of Object.keys(x)) {
      if (!DESCRIPTOR_KEYS.includes(k)) return { ok: false, error: at + ' : cle inconnue "' + k + '" (aucune suppression silencieuse)' };
    }
    if (!validId(x.instanceId)) return { ok: false, error: at + '.instanceId absent ou invalide' };
    if (typeof x.engineId !== 'string' || !own(ENGINES, x.engineId)) {
      return { ok: false, error: at + '.engineId inconnu : ' + JSON.stringify(x.engineId) + ' (moteurs connus : ' + Object.keys(ENGINES).join(', ') + ')' };
    }
    const instanceId = x.instanceId.trim();
    const engineId = x.engineId.trim();
    if (engineId !== x.engineId) return { ok: false, error: at + '.engineId invalide' };
    const pr = sanitizeParams(x.params, paramSchema, at, notes);
    if (!pr.ok) return pr;
    return { ok: true, instance: { instanceId, engineId, params: pr.params } };
  }

  function sanitize(input, opts) {
    opts = opts || {};
    const paramSchema = opts.paramSchema || null;
    const notes = [];
    if (!Array.isArray(input)) return { ok: false, error: 'v3instances doit etre un tableau', instances: [], notes };
    if (input.length > MAX_INSTANCES) return { ok: false, error: 'v3instances : ' + MAX_INSTANCES + ' instances au maximum', instances: [], notes };
    const instances = [], seen = new Set();
    for (let i = 0; i < input.length; i++) {
      const r = sanitizeOne(input[i], paramSchema, 'v3instances[' + i + ']', notes);
      if (!r.ok) return { ok: false, error: r.error, instances: [], notes };
      if (seen.has(r.instance.instanceId)) return { ok: false, error: 'instanceId duplique : ' + r.instance.instanceId, instances: [], notes };
      seen.add(r.instance.instanceId);
      instances.push(r.instance);
    }
    return { ok: true, error: null, instances, notes };
  }

  function create(spec, opts) {
    const r = sanitize([spec], opts);
    if (!r.ok) throw new TypeError(r.error);
    return r.instances[0];
  }

  /* Lie les pistes aux instances. Retourne les liaisons effectives (trackId <-> instanceId).
     Les pistes non liees restent legacy ; les instances non liees sont conservees mais non instanciees. */
  function bind(instances, tracks) {
    const notes = [];
    if (!Array.isArray(instances)) return { ok: false, error: 'instances doit etre un tableau', bindings: [], unbound: [], notes };
    if (!Array.isArray(tracks)) return { ok: false, error: 'tracks doit etre un tableau', bindings: [], unbound: [], notes };
    const byId = new Map();
    for (const inst of instances) {
      if (!obj(inst) || !validId(inst.instanceId)) return { ok: false, error: 'instance sans instanceId valide', bindings: [], unbound: [], notes };
      const id = inst.instanceId.trim();
      if (byId.has(id)) return { ok: false, error: 'instanceId duplique : ' + id, bindings: [], unbound: [], notes };
      if (!own(ENGINES, inst.engineId)) return { ok: false, error: 'instance ' + id + ' : engineId inconnu', bindings: [], unbound: [], notes };
      byId.set(id, inst);
    }
    const bindings = [], boundInstances = new Set(), boundTracks = new Set();
    for (const track of tracks) {
      if (!obj(track)) return { ok: false, error: 'piste invalide', bindings: [], unbound: [], notes };
      const trackId = typeof track.trackId === 'string' ? track.trackId.trim() : '';
      const instrumentId = typeof track.instrumentId === 'string' ? track.instrumentId.trim() : '';
      if (!trackId || !instrumentId) return { ok: false, error: 'piste sans trackId ou instrumentId', bindings: [], unbound: [], notes };
      const inst = byId.get(instrumentId);
      if (!inst) {
        if (track.instrument && track.instrument.engineId === ENGINE_ID) {
          notes.push('piste ' + trackId + ' declare ' + ENGINE_ID + ' sans instance : conservee, non jouee par V3.');
        }
        continue;
      }
      const at = 'piste ' + trackId;
      if (track.roleId !== 'acid') return { ok: false, error: at + ' : role ' + JSON.stringify(track.roleId) + ' non pris en charge par une instance P0/P1 (acid uniquement)', bindings: [], unbound: [], notes };
      if (boundTracks.has(trackId)) return { ok: false, error: 'piste liee deux fois : ' + trackId, bindings: [], unbound: [], notes };
      if (boundInstances.has(inst.instanceId)) return { ok: false, error: 'instance liee a plusieurs pistes (1:1 attendu) : ' + inst.instanceId, bindings: [], unbound: [], notes };
      const tEngine = track.instrument && track.instrument.engineId;
      if (tEngine !== undefined && tEngine !== null && tEngine !== '') {
        if (tEngine !== inst.engineId) return { ok: false, error: at + ' : instrument.engineId (' + tEngine + ') differe de l\'instance ' + inst.instanceId + ' (' + inst.engineId + ')', bindings: [], unbound: [], notes };
      } else {
        notes.push(at + ' : instrument.engineId absent, l\'instance ' + inst.instanceId + ' fait foi.');
      }
      if (track.instrument && obj(track.instrument.params) && Object.keys(track.instrument.params).length) {
        notes.push(at + ' : instrument.params ignores (l\'instance ' + inst.instanceId + ' est la source unique des parametres).');
      }
      const mixer = obj(track.mixer) ? track.mixer : {};
      let gain = mixer.gain === undefined ? 1 : Number(mixer.gain);
      if (!Number.isFinite(gain)) { notes.push(at + '.mixer.gain invalide : 1 applique.'); gain = 1; }
      if (gain < 0 || gain > 4) { const g2 = Math.max(0, Math.min(4, gain)); notes.push(at + '.mixer.gain ' + gain + ' -> ' + g2 + ' (borne).'); gain = g2; }
      bindings.push({ trackId, instanceId: inst.instanceId, roleId: track.roleId, engineId: inst.engineId, gain, mute: !!mixer.mute });
      boundInstances.add(inst.instanceId); boundTracks.add(trackId);
    }
    const unbound = [];
    for (const inst of instances) {
      if (!boundInstances.has(inst.instanceId)) {
        unbound.push(inst.instanceId);
        notes.push('instance ' + inst.instanceId + ' non liee a une piste : conservee, non instanciee.');
      }
    }
    return { ok: true, error: null, bindings, unbound, notes };
  }

  return Object.freeze({ ENGINE_ID, ENGINES, MAX_INSTANCES, sanitize, create, bind });
})();
/* GTS V3 - Factory d'instances d'instruments + gestionnaire d'hydratation atomique (P0/P1 Dual Acid).
   Aucun acces aux globaux du navigateur : l'AudioContext (`ac`), la fabrique de moteur (`createEngine`) et le schema
   de parametres (`paramSchema`) sont INJECTES. Testable avec des doubles en Node et avec un vrai contexte Web Audio.
   Graphe par instance : engine.out -> GainNode(instance) -> Common Sum -> destination (hors de ce module pour la somme).
   Une instance vivante n'est jamais serialisee : le descripteur {instanceId, engineId, params} est la seule source. */
GTS3.createInstrumentFactory = function (options) {
  options = options || {};
  const ac = options.ac;
  if (!ac || typeof ac.createGain !== 'function') throw new TypeError('createInstrumentFactory : ac (AudioContext) requis');
  const createEngine = options.createEngine;
  if (typeof createEngine !== 'function') throw new TypeError('createInstrumentFactory : createEngine requis');
  const paramSchema = options.paramSchema || null;
  const ENGINE_ID = 'gts-synth';
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const validId = x => typeof x === 'string' && x.trim().length > 0 && x.trim().length <= 120;
  const registry = options.registry || GTS3.createInstrumentRegistry({
    onError: info => { if (typeof options.onError === 'function') options.onError(info); }
  });
  const runtime = GTS3.createInstrumentRuntime({ registry });
  const ownsOutput = !options.output;
  const output = options.output || ac.createGain();
  if (!output || typeof output.connect !== 'function') throw new TypeError('createInstrumentFactory : sortie commune invalide');
  const hosts = new Map();
  const disposedHosts = [];
  const orphanedResources = [];
  let attached = false, disposed = false, disposing = false, compiled = null, boundTrackIds = [];
  let runtimeDisposed = false, outputDisconnected = !ownsOutput;
  const now = () => Number.isFinite(ac.currentTime) ? ac.currentTime : 0;
  const assertActive = () => { if (disposed || disposing) throw new Error('instrument factory disposed or disposing'); };

  function ramp(param, value, when) {
    if (!param) return;
    const t = when === undefined || when === null ? now() : Math.max(now(), Number(when) || 0);
    if (typeof param.cancelScheduledValues === 'function') { try { param.cancelScheduledValues(t); } catch (e) { /* ignore */ } }
    if (typeof param.setTargetAtTime === 'function') param.setTargetAtTime(value, t, 0.012);
    else if (typeof param.setValueAtTime === 'function') param.setValueAtTime(value, t);
    else param.value = value;
  }

  function cleanup(engine, gainNode, registered, instanceId, when) {
    const record = {
      engine, gainNode, registered, instanceId, engineDone: !engine,
      registryDone: !registered, gainDone: !gainNode, warnings: []
    };
    if (registered && typeof registry.unregisterDetailed === 'function') {
      try {
        const result = registry.unregisterDetailed(instanceId, when);
        record.registryDone = !!(result && (result.removed || result.alreadyRemoved));
        record.engineDone = record.registryDone;
        record.warnings.push(...(result && result.warnings || []));
        if (result && result.errors) record.warnings.push(...result.errors);
      } catch (e) {
        record.warnings.push({ phase: 'registry-cleanup', message: e && e.message ? e.message : String(e) });
      }
    } else if (registered) {
      try {
        registry.unregister(instanceId, when);
        record.registryDone = true;
        record.engineDone = true;
        record.warnings.push({ phase: 'registry-cleanup', message: 'legacy unregister: disposal outcome not observable' });
      } catch (e) {
        record.warnings.push({ phase: 'registry-cleanup', message: e && e.message ? e.message : String(e) });
      }
    } else if (engine) {
      if (typeof engine.allNotesOff === 'function') {
        try { engine.allNotesOff(when); } catch (e) { record.warnings.push({ phase: 'panic', message: e && e.message ? e.message : String(e) }); }
      }
      if (typeof engine.dispose === 'function') {
        try { engine.dispose(when); record.engineDone = true; }
        catch (e) { record.warnings.push({ phase: 'engine-dispose', message: e && e.message ? e.message : String(e) }); }
      } else {
        record.warnings.push({ phase: 'engine-dispose', message: 'engine.dispose indisponible' });
      }
    }
    if (gainNode) {
      try {
        if (typeof gainNode.disconnect === 'function') gainNode.disconnect();
        record.gainDone = true;
      } catch (e) {
        record.warnings.push({ phase: 'gain-disconnect', message: e && e.message ? e.message : String(e) });
      }
    }
    if (!record.registryDone || !record.engineDone || !record.gainDone) orphanedResources.push(record);
    return { ok: record.registryDone && record.engineDone && record.gainDone, pending: !(record.registryDone && record.engineDone && record.gainDone), record };
  }

  function retryOrphanedResource(record, when) {
    const errors = [];
    if (!record.registryDone && record.registered) {
      try {
        const result = registry.unregisterDetailed(record.instanceId, when);
        if (result && (result.removed || result.alreadyRemoved)) {
          record.registryDone = true;
          record.engineDone = true;
        } else (result && result.errors || []).forEach(e => errors.push(e));
      } catch (e) { errors.push({ phase: 'registry-cleanup', message: e && e.message ? e.message : String(e) }); }
    } else if (!record.engineDone && record.engine) {
      try {
        if (typeof record.engine.dispose !== 'function') throw new Error('engine.dispose indisponible');
        record.engine.dispose(when);
        record.engineDone = true;
      } catch (e) { errors.push({ phase: 'engine-dispose', message: e && e.message ? e.message : String(e) }); }
    }
    if (!record.gainDone && record.gainNode) {
      try {
        if (typeof record.gainNode.disconnect === 'function') record.gainNode.disconnect();
        record.gainDone = true;
      } catch (e) { errors.push({ phase: 'gain-disconnect', message: e && e.message ? e.message : String(e) }); }
    }
    const ok = record.registryDone && record.engineDone && record.gainDone;
    if (ok) {
      const i = orphanedResources.indexOf(record);
      if (i >= 0) orphanedResources.splice(i, 1);
    }
    return { ok, pending: !ok, instanceId: record.instanceId, errors, warnings: record.warnings || [] };
  }

  function create(spec, binding, opts) {
    assertActive();
    opts = opts || {};
    if (!spec || typeof spec !== 'object') throw new TypeError('instance : descripteur objet attendu');
    if (!validId(spec.instanceId)) throw new TypeError('instance : instanceId invalide');
    const instanceId = spec.instanceId.trim();
    if (spec.engineId !== ENGINE_ID) throw new TypeError('instance ' + instanceId + ' : engineId non pris en charge (' + JSON.stringify(spec.engineId) + ')');
    if (hosts.has(instanceId)) throw new Error('instance deja active : ' + instanceId);
    const params = spec.params === undefined ? {} : spec.params;
    if (!params || typeof params !== 'object' || Array.isArray(params)) throw new TypeError('instance ' + instanceId + ' : params objet attendu');
    const b = binding || {};
    if (!validId(b.trackId)) throw new TypeError('instance ' + instanceId + ' : trackId requis');
    const trackId = b.trackId.trim();
    const roleId = b.roleId === undefined ? 'acid' : b.roleId;
    if (roleId !== 'acid') throw new TypeError('instance ' + instanceId + ' : role acid uniquement en P0/P1');
    let gain = b.gain === undefined ? 1 : Number(b.gain);
    if (!Number.isFinite(gain)) throw new TypeError('instance ' + instanceId + ' : gain invalide');
    gain = clamp(gain, 0, 4);
    const mute = !!b.mute;
    const when = opts.when === undefined ? now() : Math.max(now(), Number(opts.when) || 0);
    let engine = null, gainNode = null, registered = false;
    const steps = [];
    try {
      engine = createEngine(ac, {});
      steps.push('engine-created');
      if (!engine || typeof engine.trigger !== 'function' || typeof engine.setParam !== 'function' || typeof engine.dispose !== 'function' || !engine.out) {
        throw new TypeError('moteur invalide (trigger, setParam, dispose, out attendus)');
      }
      const keys = Object.keys(params);
      for (const k of keys) {
        const v = params[k];
        if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError('parametre invalide : ' + k);
        if (paramSchema && !own(paramSchema, k)) throw new TypeError('parametre inconnu : ' + k);
        const ok = engine.setParam(k, v);
        if (ok === false) throw new Error('parametre refuse par le moteur : ' + k);
      }
      steps.push('params-applied');
      if (typeof engine.getParams === 'function') {
        const got = engine.getParams() || {};
        for (const k of keys) {
          const exp = paramSchema && paramSchema[k] ? clamp(params[k], paramSchema[k].min, paramSchema[k].max) : params[k];
          if (Math.abs(Number(got[k]) - exp) > 1e-9) throw new Error('parametre non applique : ' + k + ' (attendu ' + exp + ', lu ' + got[k] + ')');
        }
      }
      gainNode = ac.createGain();
      if (!gainNode || !gainNode.gain || typeof gainNode.connect !== 'function') throw new TypeError('noeud de gain indisponible');
      gainNode.gain.value = mute ? 0 : gain;
      engine.out.connect(gainNode);
      gainNode.connect(output);
      steps.push('outputs-connected');
      registry.register({ instrumentId: instanceId, trackId, roles: [roleId], audio: engine, owned: true });
      registered = true;
      steps.push('registered');
      const host = {
        instanceId, engineId: ENGINE_ID, trackId, roleId, engine, gainNode, gain, mute,
        ready: true, failed: false, disposed: false, error: null,
        cleanup: { registry: false, gain: false, warnings: [] },
        steps, params: Object.assign({}, params), createdAt: when
      };
      hosts.set(instanceId, host);
      steps.push('ready');
      return host;
    } catch (e) {
      cleanup(engine, gainNode, registered, instanceId, when);
      const msg = e && e.message ? e.message : String(e);
      throw new Error('instance ' + instanceId + ' : ' + msg);
    }
  }

  function get(instanceId) {
    if (disposed) return null;
    return hosts.get(instanceId) || null;
  }

  function setParam(instanceId, key, value, when) {
    assertActive();
    const h = hosts.get(instanceId);
    if (!h || typeof key !== 'string' || !own(paramSchema || {}, key)) return false;
    const n = Number(value);
    if (!Number.isFinite(n)) return false;
    const spec = paramSchema[key];
    const v = clamp(n, spec.min, spec.max);
    const ok = h.engine.setParam(key, v, when);
    if (ok === false) return false;
    if (typeof h.engine.getParam === 'function') {
      const actual = Number(h.engine.getParam(key));
      if (!Number.isFinite(actual) || Math.abs(actual - v) > 1e-8) return false;
    } else if (typeof h.engine.getParams === 'function') {
      const actual = Number(h.engine.getParams()[key]);
      if (!Number.isFinite(actual) || Math.abs(actual - v) > 1e-8) return false;
    }
    h.params[key] = v;
    return true;
  }

  function setGain(instanceId, value, when) {
    assertActive();
    const h = hosts.get(instanceId);
    if (!h) return false;
    const g = Number(value);
    if (!Number.isFinite(g)) return false;
    h.gain = clamp(g, 0, 4);
    ramp(h.gainNode.gain, h.mute ? 0 : h.gain, when);
    return true;
  }

  function setMute(instanceId, muted, when) {
    assertActive();
    const h = hosts.get(instanceId);
    if (!h) return false;
    h.mute = !!muted;
    const t = when === undefined || when === null ? now() : Math.max(now(), Number(when) || 0);
    registry.setEnabled(instanceId, !h.mute);
    ramp(h.gainNode.gain, h.mute ? 0 : h.gain, t);
    return true;
  }

  function disposeInstance(instanceId, when) {
    if (disposed) return false;
    const h = hosts.get(instanceId);
    if (!h) return false;
    const t = when === undefined || when === null ? now() : Math.max(now(), Number(when) || 0);
    let error = null;
    try { registry.unregister(instanceId, t); } catch (e) { error = e; }
    try {
      ramp(h.gainNode.gain, 0, t);
      if (h.gainNode && typeof h.gainNode.disconnect === 'function') h.gainNode.disconnect();
    } catch (e) { if (!error) error = e; }
    h.ready = false; h.disposed = true;
    hosts.delete(instanceId);
    disposedHosts.push({ instanceId, at: t });
    if (error) throw error;
    return true;
  }

  function disposeInstanceDetailed(instanceId, when) {
    if (disposed) return { ok: true, alreadyDisposed: true, instanceId };
    const h = hosts.get(instanceId);
    if (!h) return { ok: true, alreadyDisposed: true, instanceId };
    const t = when === undefined || when === null ? now() : Math.max(now(), Number(when) || 0);
    const errors = [];
    const warnings = h.cleanup.warnings || (h.cleanup.warnings = []);

    if (!h.cleanup.registry) {
      try {
        let result;
        if (typeof registry.unregisterDetailed === 'function') {
          result = registry.unregisterDetailed(instanceId, t);
        } else {
          const removed = registry.unregister(instanceId, t);
          result = { ok: !!removed, removed: !!removed };
        }
        if (result && (result.removed || result.alreadyRemoved)) {
          h.cleanup.registry = true;
          (result.warnings || []).forEach(w => warnings.push(w));
        } else {
          (result && result.errors || []).forEach(e => errors.push(e));
          if (!errors.length) errors.push({ phase: 'registry', message: 'registry entry remains pending' });
        }
      } catch (e) {
        errors.push({ phase: 'registry', message: e && e.message ? e.message : String(e) });
      }
    }

    if (!h.cleanup.gain) {
      try {
        ramp(h.gainNode && h.gainNode.gain, 0, t);
        if (h.gainNode && typeof h.gainNode.disconnect === 'function') h.gainNode.disconnect();
        h.cleanup.gain = true;
      } catch (e) {
        errors.push({ phase: 'gain-node', message: e && e.message ? e.message : String(e) });
      }
    }

    if (h.cleanup.registry && h.cleanup.gain) {
      h.ready = false; h.disposed = true;
      hosts.delete(instanceId);
      disposedHosts.push({ instanceId, at: t });
      return { ok: true, removed: true, instanceId, warnings };
    }
    h.ready = false; h.failed = true;
    h.error = errors.map(e => e.message).join('; ') || 'cleanup pending';
    return { ok: false, pending: true, instanceId, errors, warnings };
  }

  function list() {
    if (disposed) return [];
    return Array.from(hosts.values()).map(h => ({
      instanceId: h.instanceId, engineId: h.engineId, trackId: h.trackId, roleId: h.roleId,
      ready: h.ready, disposed: h.disposed, failed: h.failed, error: h.error,
      gain: h.gain, mute: h.mute, hasEngine: !!h.engine, steps: h.steps.slice()
    }));
  }

  function verify() {
    assertActive();
    const errors = [];
    const entries = registry.list();
    if (entries.length !== hosts.size) errors.push('registre : ' + entries.length + ' entree(s) pour ' + hosts.size + ' instance(s)');
    const engines = new Set(), gains = new Set();
    for (const h of hosts.values()) {
      if (!h.ready || h.disposed) errors.push(h.instanceId + ' : instance non prete');
      if (!h.engine || !h.gainNode) errors.push(h.instanceId + ' : ressources manquantes');
      if (engines.has(h.engine)) errors.push(h.instanceId + ' : moteur partage');
      engines.add(h.engine);
      if (gains.has(h.gainNode)) errors.push(h.instanceId + ' : noeud de gain partage');
      gains.add(h.gainNode);
      const e = entries.find(x => x.instrumentId === h.instanceId);
      if (!e) errors.push(h.instanceId + ' : absent du registre');
      else if (!e.hasAudio || e.trackId !== h.trackId || !e.roles.includes(h.roleId) || e.owned !== true) errors.push(h.instanceId + ' : enregistrement incorrect');
    }
    if (errors.length) throw new Error('verification runtime : ' + errors.join(' ; '));
    return true;
  }

  function attach(destination) {
    assertActive();
    if (!destination || typeof destination.connect !== 'function') throw new TypeError('destination invalide');
    if (attached) return true;
    output.connect(destination);
    attached = true;
    return true;
  }

  function detachDetailed() {
    if (!attached) return { ok: true, alreadyDetached: true };
    if (typeof output.disconnect !== 'function') return { ok: false, pending: true, errors: [{ phase: 'detach', message: 'output.disconnect indisponible' }] };
    try {
      output.disconnect();
      attached = false;
      return { ok: true };
    } catch (e) {
      return { ok: false, pending: true, errors: [{ phase: 'detach', message: e && e.message ? e.message : String(e) }] };
    }
  }

  function detach() {
    const result = detachDetailed();
    return result.ok;
  }

  function compileTracks(tracks, bindings) {
    assertActive();
    const ids = new Set((bindings || []).map(b => b.trackId));
    if (!GTS3.TrackModel || typeof GTS3.TrackModel.compile !== 'function') throw new Error('TrackModel indisponible');
    const picked = (tracks || []).filter(t => ids.has(t.trackId)).map(t => Object.assign({}, t, {
      mixer: Object.assign({}, t.mixer || {}, { mute: false })
    }));
    if (compiled && typeof compiled.dispose === 'function') compiled.dispose();
    compiled = GTS3.TrackModel.compile(picked);
    boundTrackIds = Array.from(ids);
    return compiled;
  }

  function processTick(S, tick, when, stepDuration, seed) {
    assertActive();
    if (!compiled) throw new Error('aucune piste compilee');
    return runtime.processTrackTick(S || {}, compiled, tick, when, stepDuration, seed);
  }

  function retryOrphaned(when) {
    const reports = orphanedResources.slice().map(record => retryOrphanedResource(record, when));
    return { ok: orphanedResources.length === 0, pending: orphanedResources.length, reports };
  }

  function disposeDetailed(when) {
    if (disposed) return { ok: true, alreadyDisposed: true, pending: [], errors: [], warnings: [] };
    disposing = true;
    const t = when === undefined || when === null ? now() : Math.max(now(), Number(when) || 0);
    const results = Array.from(hosts.keys()).map(id => disposeInstanceDetailed(id, t));
    const pendingInstances = results.filter(result => !result.ok);
    const errors = pendingInstances.flatMap(result => result.errors || []);
    const warnings = results.flatMap(result => result.warnings || []);
    const orphanReport = retryOrphaned(t);
    orphanReport.reports.forEach(report => errors.push(...(report.errors || [])));
    if (hosts.size || orphanedResources.length) {
      return { ok: false, pending: { hosts: Array.from(hosts.keys()), orphaned: orphanedResources.length }, errors, warnings, orphaned: orphanReport };
    }

    if (typeof registry.disposeDetailed === 'function') {
      try {
        const rr = registry.disposeDetailed(t);
        if (!rr.ok) {
          (rr.errors || []).forEach(e => errors.push(e));
          return { ok: false, pending: rr.pending || [], errors, warnings: warnings.concat(rr.warnings || []) };
        }
        warnings.push(...(rr.warnings || []));
      } catch (e) {
        errors.push({ phase: 'registry-dispose', message: e && e.message ? e.message : String(e) });
        return { ok: false, pending: ['registry'], errors, warnings };
      }
    } else {
      try { registry.dispose(t); } catch (e) {
        errors.push({ phase: 'registry-dispose', message: e && e.message ? e.message : String(e) });
        return { ok: false, pending: ['registry'], errors, warnings };
      }
    }

    if (!runtimeDisposed) {
      try { runtime.dispose(); runtimeDisposed = true; }
      catch (e) { errors.push({ phase: 'runtime-dispose', message: e && e.message ? e.message : String(e) }); }
    }
    const detached = detachDetailed();
    if (!detached.ok) errors.push(...detached.errors);
    if (compiled && typeof compiled.dispose === 'function') {
      try { compiled.dispose(); compiled = null; }
      catch (e) { errors.push({ phase: 'compiled-dispose', message: e && e.message ? e.message : String(e) }); }
    }
    if (!outputDisconnected && typeof output.disconnect === 'function') {
      try { output.disconnect(); outputDisconnected = true; }
      catch (e) { errors.push({ phase: 'output-disconnect', message: e && e.message ? e.message : String(e) }); }
    }
    if (errors.length || !runtimeDisposed || !outputDisconnected || attached || compiled) {
      return { ok: false, pending: ['factory-resources'], errors, warnings };
    }
    disposed = true;
    disposing = false;
    return { ok: true, pending: [], errors: [], warnings };
  }

  function dispose(when) {
    if (disposed) return;
    const t = when === undefined || when === null ? now() : Math.max(now(), Number(when) || 0);
    Array.from(hosts.keys()).forEach(id => { try { disposeInstance(id, t); } catch (e) { /* ignore */ } });
    try { registry.dispose(t); } catch (e) { /* ignore */ }
    try { runtime.dispose(); } catch (e) { /* ignore */ }
    try { detach(); } catch (e) { /* ignore */ }
    if (compiled && typeof compiled.dispose === 'function') { try { compiled.dispose(); } catch (e) { /* ignore */ } compiled = null; }
    if (ownsOutput && typeof output.disconnect === 'function') { try { output.disconnect(); } catch (e) { /* ignore */ } }
    disposed = true;
  }

  return {
    create, get, list, setParam, setGain, setMute, disposeInstance, disposeInstanceDetailed, dispose, disposeDetailed, verify, attach, detach, detachDetailed, compileTracks, processTick,
    registry, runtime, output,
    get compiled() { return compiled; },
    get boundTrackIds() { return boundTrackIds.slice(); },
    get attached() { return attached; },
    get disposed() { return disposed; },
    get hostCount() { return hosts.size; },
    get orphanedCount() { return orphanedResources.length; },
    get disposedCount() { return disposedHosts.length; },
    get ownsOutput() { return ownsOutput; }
  };
};

/* Gestionnaire d'hydratation ATOMIQUE avec staging.
   Ordre impose : valider -> construire un runtime temporaire -> creer toutes les instances -> appliquer les parametres
   -> connecter les sorties -> verifier que toutes sont operationnelles -> basculer -> detruire l'ancien runtime.
   En cas d'echec : le runtime temporaire est detruit, l'ancien reste intact (jamais de projet partiellement charge). */
GTS3.createAcidRuntimeManager = function (options) {
  options = options || {};
  const ac = options.ac;
  if (!ac) throw new TypeError('createAcidRuntimeManager : ac requis');
  if (typeof options.createEngine !== 'function') throw new TypeError('createAcidRuntimeManager : createEngine requis');
  if (!GTS3.InstanceModel || !GTS3.TrackModel) throw new Error('createAcidRuntimeManager : InstanceModel/TrackModel requis');
  const createEngine = options.createEngine;
  const paramSchema = options.paramSchema || null;
  const destination = options.destination || null;
  let current = null, bindings = [], notes = [], lastError = null, generation = 0, disposed = false, disposing = false;
  const stagedHandles = new Set();
  const retiredRuntimes = new Set();
  const now = () => Number.isFinite(ac.currentTime) ? ac.currentTime : 0;

  function emptySwap(when) {
    const old = current;
    current = null; bindings = []; notes = []; generation++; lastError = null;
    if (old) {
      try { old.detach(); } catch (e) { /* ignore */ }
      try { old.dispose(when); } catch (e) { /* ignore */ }
    }
  }

  /* Prépare un runtime isolé sans toucher au runtime actif.
     Le handle retourné sépare explicitement publication, abandon et retraite de l'ancien runtime.
     Aucun attachement à la destination live n'est effectué, sauf stagingDestination explicite. */
  function prepare(instances, tracks, opts) {
    if (disposed || disposing) return { ok: false, error: 'gestionnaire runtime dispose ou en nettoyage', notes: [] };
    opts = opts || {};
    const when = opts.when === undefined ? now() : Math.max(now(), Number(opts.when) || 0);
    const expectedCurrent = current;
    const expectedGeneration = generation;
    const im = GTS3.InstanceModel.sanitize(instances, { paramSchema });
    if (!im.ok) { lastError = im.error; return { ok: false, error: im.error, notes: im.notes || [] }; }
    const tm = GTS3.TrackModel.sanitize(tracks || []);
    if (!tm.ok) { lastError = tm.error; return { ok: false, error: tm.error, notes: im.notes || [] }; }
    const bd = GTS3.InstanceModel.bind(im.instances, tm.tracks);
    const allNotes = (im.notes || []).concat(tm.notes || [], bd.notes || []);
    if (!bd.ok) { lastError = bd.error; return { ok: false, error: bd.error, notes: allNotes }; }

    let temp = null;
    let state = 'prepared';
    try {
      if (bd.bindings.length) {
        temp = GTS3.createInstrumentFactory({ ac, createEngine, paramSchema });
        const instById = new Map(im.instances.map(i => [i.instanceId, i]));
        for (const b of bd.bindings) {
          const spec = instById.get(b.instanceId);
          temp.create(spec, { trackId: b.trackId, roleId: b.roleId, gain: b.gain, mute: b.mute }, { when });
        }
        temp.verify();
        temp.compileTracks(tm.tracks, bd.bindings);
        const list = temp.list();
        if (list.length !== bd.bindings.length || !list.every(h => h.ready)) {
          throw new Error('toutes les instances ne sont pas operationnelles');
        }
        if (opts.stagingDestination) temp.attach(opts.stagingDestination);
      }

      const handle = {
        verify() {
          if (state !== 'prepared') throw new Error('staging Acid non disponible : ' + state);
          if (temp) temp.verify();
          return true;
        },
        publish() {
          if (state !== 'prepared') throw new Error('staging Acid deja consomme : ' + state);
          if (disposed || disposing) throw new Error('gestionnaire runtime dispose avant publication');
          if (current !== expectedCurrent || generation !== expectedGeneration) {
            throw new Error('conflit de generation : runtime actif modifie pendant le staging');
          }
          // Section synchrone et sans callback : conserver l'ancien runtime pour sa retraite post-commit.
          const previousRuntime = current;
          if (previousRuntime) retiredRuntimes.add(previousRuntime);
          const previousBindings = bindings.slice();
          const previousNotes = notes.slice();
          current = temp;
          bindings = bd.bindings.slice();
          notes = allNotes.slice();
          generation++;
          lastError = null;
          state = 'published';
          stagedHandles.delete(handle);
          return {
            ok: true,
            runtime: current,
            previousRuntime,
            previousBindings,
            previousNotes,
            generation,
            hosts: current ? current.list() : [],
            bindings: bindings.slice(),
            unbound: bd.unbound,
            notes: notes.slice()
          };
        },
        abort() {
          if (state === 'aborted') return { ok: true, alreadyAborted: true };
          if (state === 'published') return { ok: false, error: 'staging deja publie : abort interdit' };
          if (state !== 'prepared' && state !== 'cleanup-pending') return { ok: false, error: 'etat staging invalide : ' + state };
          let cleanup;
          if (!temp) cleanup = { ok: true };
          else if (typeof temp.disposeDetailed === 'function') cleanup = temp.disposeDetailed(when);
          else {
            try { temp.detach(); temp.dispose(when); cleanup = { ok: true }; }
            catch (e) { cleanup = { ok: false, pending: true, errors: [{ message: e && e.message ? e.message : String(e) }] }; }
          }
          if (cleanup.ok) {
            state = 'aborted';
            stagedHandles.delete(handle);
            return { ok: true, cleanup };
          }
          state = 'cleanup-pending';
          return { ok: false, pending: true, cleanup };
        },
        get state() { return state; },
        get bindings() { return bd.bindings.slice(); },
        get notes() { return allNotes.slice(); },
        get unbound() { return bd.unbound.slice(); }
      };
      stagedHandles.add(handle);
      return { ok: true, staged: handle, hosts: temp ? temp.list() : [], bindings: bd.bindings.slice(), unbound: bd.unbound, notes: allNotes };
    } catch (e) {
      const msg = e && e.message ? e.message : String(e);
      let cleanup = { ok: true };
      if (temp) {
        try {
          cleanup = typeof temp.disposeDetailed === 'function'
            ? temp.disposeDetailed(when)
            : (temp.detach(), temp.dispose(when), { ok: true });
        } catch (x) {
          cleanup = { ok: false, pending: true, errors: [{ message: x && x.message ? x.message : String(x) }] };
        }
        if (!cleanup.ok) retiredRuntimes.add(temp);
      }
      lastError = msg;
      return { ok: false, error: msg, notes: allNotes, cleanup };
    }
  }

  function retireRuntime(runtime, when) {
    if (!runtime) return { ok: true, alreadyRetired: true };
    let report;
    try {
      report = typeof runtime.disposeDetailed === 'function'
        ? runtime.disposeDetailed(when)
        : (runtime.detach(), runtime.dispose(when), { ok: true });
    } catch (e) {
      report = { ok: false, pending: true, errors: [{ message: e && e.message ? e.message : String(e) }] };
    }
    if (report.ok) retiredRuntimes.delete(runtime);
    else retiredRuntimes.add(runtime);
    return report;
  }

  function retryCleanup(when) {
    const reports = [];
    Array.from(retiredRuntimes).forEach(runtime => reports.push(retireRuntime(runtime, when)));
    return {
      ok: retiredRuntimes.size === 0,
      pending: retiredRuntimes.size,
      reports
    };
  }

  function hydrate(instances, tracks, opts) {
    if (disposed || disposing) return { ok: false, error: 'gestionnaire runtime dispose ou en nettoyage', notes: [] };
    opts = opts || {};
    const dest = opts.destination !== undefined ? opts.destination : destination;
    const when = opts.when === undefined ? now() : Math.max(now(), Number(opts.when) || 0);
    const stagedResult = prepare(instances, tracks, {
      when,
      stagingDestination: dest || undefined
    });
    if (!stagedResult.ok) return stagedResult;
    let published;
    try {
      published = stagedResult.staged.publish();
    } catch (e) {
      try { stagedResult.staged.abort(); } catch (ignored) { /* best effort */ }
      const msg = e && e.message ? e.message : String(e);
      lastError = msg;
      return { ok: false, error: msg, notes: stagedResult.notes || [] };
    }
    const old = published.previousRuntime;
    const report = old ? retireRuntime(old, when) : { ok: true, alreadyRetired: true };
    const cleanup = { status: report.ok ? 'complete' : 'pending', report };
    return {
      ok: true,
      runtime: published.runtime,
      hosts: published.hosts,
      bindings: published.bindings,
      unbound: published.unbound,
      notes: published.notes,
      cleanup
    };
  }

  function setParam(instanceId, key, value, when) { return !disposed && !disposing && current ? current.setParam(instanceId, key, value, when) : false; }
  function setGain(instanceId, value, when) { return !disposed && !disposing && current ? current.setGain(instanceId, value, when) : false; }
  function setMute(instanceId, muted, when) { return !disposed && !disposing && current ? current.setMute(instanceId, muted, when) : false; }
  function disposeInstance(instanceId, when) { return !disposed && !disposing && current ? current.disposeInstance(instanceId, when) : false; }
  function get(instanceId) { return !disposed && !disposing && current ? current.get(instanceId) : null; }
  function list() { return !disposed && !disposing && current ? current.list() : []; }
  function claimRoles() {
    if (disposed || disposing || !current) return [];
    const roles = new Set();
    for (const h of current.list()) if (h.ready) roles.add(h.roleId);
    return Array.from(roles);
  }
  function disposeDetailed(when) {
    if (disposed) return { ok: true, alreadyDisposed: true, pending: [], errors: [] };
    disposing = true;
    const stagedResults = Array.from(stagedHandles).map(handle => {
      try { return handle.abort(); }
      catch (e) { return { ok: false, pending: true, cleanup: { errors: [{ message: e && e.message ? e.message : String(e) }] } }; }
    });
    const stagedPending = stagedResults.filter(result => !result.ok);
    let activeResult = { ok: true };
    if (current) {
      activeResult = typeof current.disposeDetailed === 'function'
        ? current.disposeDetailed(when)
        : (current.detach(), current.dispose(when), { ok: true });
      if (activeResult.ok) {
        current = null;
        bindings = [];
        notes = [];
      }
    }
    const retiredResult = retryCleanup(when);
    if (stagedPending.length || stagedHandles.size || !activeResult.ok || !retiredResult.ok) {
      return {
        ok: false,
        pending: {
          staged: Array.from(stagedHandles).length,
          activeRuntime: current ? current.hostCount : 0,
          retiredRuntimes: retiredRuntimes.size
        },
        staged: stagedResults,
        active: activeResult,
        retired: retiredResult
      };
    }
    current = null; bindings = []; notes = [];
    generation++;
    disposed = true;
    disposing = false;
    return { ok: true, pending: { staged: 0, activeRuntime: 0, retiredRuntimes: 0 }, staged: stagedResults, active: activeResult, retired: retiredResult };
  }
  function dispose(when) { return disposeDetailed(when); }

  return {
    prepare, hydrate, setParam, setGain, setMute, disposeInstance, get, list, claimRoles, retireRuntime, retryCleanup, dispose, disposeDetailed,
    get current() { return current; },
    get hosts() { return current ? current.list() : []; },
    get bindings() { return bindings.slice(); },
    get notes() { return notes.slice(); },
    get lastError() { return lastError; },
    get generation() { return generation; },
    get retiredCount() { return retiredRuntimes.size; },
    get disposing() { return disposing; },
    get disposed() { return disposed; }
  };
};
const GTS3_DRUM_NOISE_CACHE = new WeakMap();
/* HI-GTS — voix de batterie 808-style (VoiceHandle spécialisés) et définition de kit « drum-808 ».
   Une voix = UN rôle sonore (kick, snare, hat ou tom) avec son état propre : oscillateurs actifs, enveloppes,
   filtre automatisé, état de choke du charleston et sortie. Aucune voix ne crée de chaîne master/FX.
   Ressource partagée : uniquement le buffer de bruit, IMMUABLE après création, mis en cache par AudioContext (WeakMap).
   Tout le reste est alloué par voix : deux pistes du même rôle ne partagent jamais d'état audio.
   Ce module est la source unique du DSP 808 : `GTS3.createDrumEngine808` (drum-engine-808.js) le compose. */
GTS3.drumVoices808 = (() => {
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const finite = (x, fallback) => Number.isFinite(Number(x)) ? Number(x) : fallback;
  const VOICE_IDS = Object.freeze(['kick', 'snare', 'hat', 'tom']);
  /* [min, max, défaut] — clés préfixées par la voix, comme le schéma historique du moteur. */
  const SPECS = Object.freeze({
    'kick.tune': [30, 90, 48], 'kick.decay': [.08, 2.2, .72], 'kick.punch': [0, 1, .32], 'kick.level': [0, 1.5, .9], 'kick.cut': [120, 18000, 18000],
    'snare.tune': [100, 500, 210], 'snare.tone': [500, 12000, 4200], 'snare.decay': [.04, 1.2, .24], 'snare.noise': [0, 1, .72], 'snare.level': [0, 1.5, .78], 'snare.cut': [120, 18000, 18000],
    'hat.tone': [.5, 2, 1], 'hat.decay': [.025, .8, .12], 'hat.openDecay': [.08, 2.5, .62], 'hat.noise': [0, 1, .3], 'hat.level': [0, 1.5, .48], 'hat.cut': [120, 18000, 16000],
    'tom.tune': [55, 420, 160], 'tom.decay': [.08, 1.5, .38], 'tom.level': [0, 1.5, .7], 'tom.cut': [120, 18000, 18000]
  });
  const HAT_FREQS = Object.freeze([205.3, 304.4, 369.6, 522.7, 540, 800]);
  const keysOf = voiceId => Object.keys(SPECS).filter(k => k.slice(0, k.indexOf('.')) === voiceId);

  function sharedNoise(ac) {
    let b = GTS3_DRUM_NOISE_CACHE.get(ac) || null;
    if (b) return b;
    const rate = ac.sampleRate || 44100, length = Math.max(256, Math.floor(rate * 1.3));
    b = ac.createBuffer(1, length, rate);
    const d = b.getChannelData(0);
    let x = 0x6d2b79f5;
    for (let i = 0; i < length; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; d[i] = ((x >>> 0) / 2147483648) - 1; }
    GTS3_DRUM_NOISE_CACHE.set(ac, b);
    return b;
  }

  /* createVoice(ac, voiceId, options) -> VoiceHandle
       trigger(event, when) · setParam(key, value, when) · getParam(key) · getParams() · allNotesOff(when) · dispose(when)
       output (nœud de sortie, APRÈS le filtre de voix) · bus (entrée interne, conservée pour la compatibilité du moteur)
     L'événement n'est jamais muté. Lit `velocity` ou `vel`, `accent` ou `acc`, et `open` pour le charleston. */
  function createVoice(ac, voiceId, options) {
    options = options || {};
    if (!ac || typeof ac.createGain !== 'function' || typeof ac.createOscillator !== 'function') throw new TypeError('DrumVoice808 : AudioContext invalide');
    if (!VOICE_IDS.includes(voiceId)) throw new TypeError('DrumVoice808 : voix inconnue : ' + voiceId);
    const own = keysOf(voiceId), params = Object.create(null);
    own.forEach(k => params[k] = SPECS[k][2]);
    const bus = ac.createGain(), filter = ac.createBiquadFilter();
    bus.gain.value = 1; filter.type = 'lowpass'; filter.frequency.value = voiceId === 'hat' ? 16000 : 18000; filter.Q.value = .0001;
    bus.connect(filter);
    const now = () => Number.isFinite(ac.currentTime) ? ac.currentTime : 0;
    const at = t => Math.max(now(), finite(t, now()));
    let disposed = false, openHat = null;
    const active = new Set();
    let noiseBuffer = options.noiseBuffer || null;
    const noise = () => noiseBuffer || (noiseBuffer = sharedNoise(ac));
    const assertActive = () => { if (disposed) throw new Error('DrumVoice808 disposed'); };
    function track(node) { active.add(node); node.onended = () => { active.delete(node); try { node.disconnect(); } catch (e) { /* ignore */ } }; return node; }
    function env(g, t, peak, decay, floor) {
      g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(.0001, t);
      g.gain.linearRampToValueAtTime(Math.max(.0001, peak), t + .002);
      g.gain.exponentialRampToValueAtTime(Math.max(.0001, floor || .0001), t + Math.max(.008, decay));
    }
    function kick(e, t) {
      const vel = e.vel, acc = e.accent ? 1.18 : 1;
      const osc = ac.createOscillator(), amp = ac.createGain();
      osc.type = 'sine'; const base = params['kick.tune'], punch = params['kick.punch'], decay = params['kick.decay'];
      osc.frequency.setValueAtTime(base * (1 + 3.1 * punch), t);
      osc.frequency.exponentialRampToValueAtTime(base, t + .012 + .075 * punch);
      env(amp, t, vel * acc * params['kick.level'], decay, .0001);
      osc.connect(amp); amp.connect(bus); track(osc);
      osc.start(t); osc.stop(t + decay + .025);
    }
    function snare(e, t) {
      const vel = e.vel, acc = e.accent ? 1.15 : 1, d = params['snare.decay'];
      const osc1 = ac.createOscillator(), osc2 = ac.createOscillator(), tone = ac.createGain();
      osc1.type = 'triangle'; osc2.type = 'sine';
      osc1.frequency.setValueAtTime(params['snare.tune'], t); osc2.frequency.setValueAtTime(params['snare.tune'] * 1.48, t);
      env(tone, t, vel * acc * params['snare.level'] * .45, d * .72, .0001);
      osc1.connect(tone); osc2.connect(tone); tone.connect(bus); track(osc1); track(osc2);
      osc1.start(t); osc2.start(t); osc1.stop(t + d + .03); osc2.stop(t + d + .03);
      const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), ng = ac.createGain();
      src.buffer = noise(); bp.type = 'bandpass'; bp.frequency.value = params['snare.tone']; bp.Q.value = .72;
      env(ng, t, vel * acc * params['snare.noise'] * params['snare.level'], d, .0001);
      src.connect(bp); bp.connect(ng); ng.connect(bus); track(src);
      src.start(t); src.stop(t + d + .03);
    }
    let hatOscs = null, hatNoise = null, hatMix = null, hatGate = null, hatNoiseGain = null;
    function ensureHat() {
      if (hatMix) return;
      hatMix = ac.createGain(); hatMix.gain.value = 1;
      const metal = ac.createGain(); metal.gain.value = .12;
      hatOscs = HAT_FREQS.map(f => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = f * params['hat.tone']; g.gain.value = 1 / 6; o.connect(g); g.connect(metal); o.start(); return o; });
      hatNoise = ac.createBufferSource(); hatNoise.buffer = noise(); hatNoise.loop = true;
      hatNoiseGain = ac.createGain(); hatNoiseGain.gain.value = params['hat.noise']; hatNoise.connect(hatNoiseGain); hatNoiseGain.connect(hatMix);
      metal.connect(hatMix); hatGate = ac.createGain(); hatGate.gain.value = .0001; hatMix.connect(hatGate); hatGate.connect(bus); hatNoise.start();
    }
    function hat(e, t, open) {
      ensureHat();
      if (openHat && openHat.end > t) { hatGate.gain.cancelScheduledValues(t); hatGate.gain.setTargetAtTime(.0001, t, .003); }
      openHat = null;
      const d = open ? params['hat.openDecay'] : params['hat.decay'];
      hatGate.gain.cancelScheduledValues(t); hatGate.gain.setValueAtTime(.0001, t);
      hatGate.gain.linearRampToValueAtTime(e.vel * params['hat.level'], t + .001);
      hatGate.gain.setTargetAtTime(.0001, t + .001, d / 4.6);
      if (open) openHat = { end: t + d * 1.6 + .02 };
    }
    function tom(e, t) {
      const vel = e.vel, d = params['tom.decay'], f = params['tom.tune'];
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(f * 1.65, t); o.frequency.exponentialRampToValueAtTime(f, t + .045);
      env(g, t, vel * params['tom.level'], d, .0001); o.connect(g); g.connect(bus); track(o);
      o.start(t); o.stop(t + d + .03);
    }
    function trigger(event, when) {
      assertActive();
      if (!event || typeof event !== 'object') return false;
      const raw = finite(event.velocity, event.vel === undefined ? 100 : event.vel);
      const e = { vel: clamp(raw, 1, 127) / 127, accent: event.accent !== undefined ? !!event.accent : !!event.acc };
      const t = at(when);
      if (voiceId === 'kick') kick(e, t);
      else if (voiceId === 'snare') snare(e, t);
      else if (voiceId === 'hat') hat(e, t, !!event.open || event.voiceId === 'openHat' || event.id === 'openHat');
      else tom(e, t);
      return true;
    }
    function setParam(key, value, when) {
      assertActive();
      const s = Object.prototype.hasOwnProperty.call(SPECS, key) && own.includes(key) ? SPECS[key] : null;
      if (!s || value === null || value === '' || typeof value === 'boolean' || !Number.isFinite(Number(value))) return false;
      params[key] = clamp(Number(value), s[0], s[1]);
      const t = at(when), name = key.slice(key.indexOf('.') + 1);
      if (name === 'cut') filter.frequency.setTargetAtTime(params[key], t, .02);
      if (key === 'hat.tone' && hatOscs) hatOscs.forEach((o, i) => o.frequency.setTargetAtTime(HAT_FREQS[i] * params[key], t, .02));
      if (key === 'hat.noise' && hatNoiseGain) hatNoiseGain.gain.setTargetAtTime(params[key], t, .02);
      return true;
    }
    function getParam(key) { return Object.prototype.hasOwnProperty.call(params, key) ? params[key] : undefined; }
    function getParams() { return Object.assign({}, params); }
    function allNotesOff(when) {
      assertActive(); const t = at(when);
      if (hatGate) { hatGate.gain.cancelScheduledValues(t); hatGate.gain.setTargetAtTime(.0001, t, .002); }
      openHat = null;
      active.forEach(n => { try { if (typeof n.stop === 'function') n.stop(t); else if (n.gain) n.gain.setTargetAtTime(.0001, t, .002); } catch (e) { /* ignore */ } });
    }
    function dispose(when) {
      if (disposed) return;
      const t = at(when); allNotesOff(t);
      if (hatOscs) hatOscs.forEach(o => { try { o.stop(t); o.disconnect(); } catch (e) { /* ignore */ } });
      if (hatNoise) { try { hatNoise.stop(t); hatNoise.disconnect(); } catch (e) { /* ignore */ } }
      [hatMix, hatGate, hatNoiseGain].forEach(n => { if (n) try { n.disconnect(); } catch (e) { /* ignore */ } });
      try { bus.disconnect(); } catch (e) { /* ignore */ }
      try { filter.disconnect(); } catch (e) { /* ignore */ }
      disposed = true;
    }
    const schema = Object.create(null);
    own.forEach(k => schema[k] = { min: SPECS[k][0], max: SPECS[k][1], default: SPECS[k][2] });
    const handle = {
      voiceId, bus, output: filter, SCHEMA: schema, trigger, setParam, getParam, getParams, allNotesOff, dispose,
      get disposed() { return disposed; }, get activeNodeCount() { return active.size; }
    };
    if (options.params) {
      Object.keys(options.params).forEach(k => {
        if (!setParam(k, options.params[k], 0)) { dispose(0); throw new TypeError('DrumVoice808 : paramètre invalide pour ' + voiceId + ' : ' + k); }
      });
    }
    return handle;
  }

  const schema = Object.create(null);
  Object.keys(SPECS).forEach(k => schema[k] = { min: SPECS[k][0], max: SPECS[k][1], default: SPECS[k][2] });
  return Object.freeze({ VOICE_IDS, SPECS, SCHEMA: Object.freeze(schema), keysOf, createVoice, sharedNoise });
})();

/* Définition immuable de kit : famille, rôles de piste → voix, schéma, fabrique de voix.
   Une future famille (909, 707…) ajoutera sa propre définition sans toucher au propriétaire de kit. */
GTS3.drumKitDefinitions = GTS3.drumKitDefinitions || {};
GTS3.drumKitDefinitions['drum-808'] = Object.freeze({
  definitionId: 'drum-808', family: '808-style',
  roles: Object.freeze({ kick: 'kick', clap: 'snare', hat: 'hat', perc: 'tom' }),
  voiceIds: GTS3.drumVoices808.VOICE_IDS, schema: GTS3.drumVoices808.SCHEMA,
  createVoice: (ac, voiceId, options) => GTS3.drumVoices808.createVoice(ac, voiceId, options)
});
/* HI-GTS — moteur de batterie 808-style V1 (composition de voix).
   Moteur autonome, sans dépendance UI, séquenceur ou mixer global ; aucune chaîne master/FX.
   Les quatre voix sont des VoiceHandle de `GTS3.drumVoices808` (source unique du DSP) sommés dans `out`.
   Ce moteur « kit complet » reste disponible pour un usage mono-piste ou hors mixer. Pour plusieurs pistes
   indépendantes, utiliser `GTS3.createDrumKitFactory` : une voix par piste, sans bus de voix partagé. */
GTS3.createDrumEngine808 = function (ac, options) {
  options = options || {};
  if (!ac || typeof ac.createGain !== 'function' || typeof ac.createOscillator !== 'function')
    throw new TypeError('DrumEngine808 : AudioContext invalide');
  const V = GTS3.drumVoices808, ids = V.VOICE_IDS;
  const out = ac.createGain(); out.gain.value = 1;
  const voices = Object.create(null), voiceOut = Object.create(null);
  ids.forEach(id => {
    const v = V.createVoice(ac, id, { noiseBuffer: options.noiseBuffer });
    v.output.connect(out); voices[id] = v; voiceOut[id] = v.bus;
  });
  let disposed = false;
  const assertActive = () => { if (disposed) throw new Error('DrumEngine808 disposed'); };
  const voiceOf = key => { const i = key.indexOf('.'); return i > 0 ? voices[key.slice(0, i)] : undefined; };
  function trigger(event, when) {
    assertActive(); if (!event || typeof event !== 'object') return false;
    const id = event.voiceId || event.id;
    if (id === 'kick') return voices.kick.trigger(event, when);
    if (id === 'snare' || id === 'clap') return voices.snare.trigger(event, when);
    if (id === 'hat' || id === 'closedHat' || id === 'openHat') return voices.hat.trigger(Object.assign({}, event, { open: id === 'openHat' || !!event.open }), when);
    if (id === 'tom' || id === 'perc') return voices.tom.trigger(event, when);
    return false;
  }
  function setParam(id, value, when) { assertActive(); const v = voiceOf(String(id)); return v ? v.setParam(id, value, when) : false; }
  function getParam(id) { const v = voiceOf(String(id)); return v ? v.getParam(id) : undefined; }
  function getParams() { return ids.reduce((a, id) => Object.assign(a, voices[id].getParams()), {}); }
  function allNotesOff(when) { assertActive(); ids.forEach(id => voices[id].allNotesOff(when)); }
  function dispose(when) {
    if (disposed) return;
    ids.forEach(id => voices[id].dispose(when));
    try { out.disconnect(); } catch (e) { /* ignore */ }
    disposed = true;
  }
  return { out, voiceOut, SCHEMA: V.SCHEMA, VOICE_IDS: ids, trigger, setParam, getParam, getParams, allNotesOff, dispose,
    get disposed() { return disposed; }, get activeNodeCount() { return ids.reduce((n, id) => n + voices[id].activeNodeCount, 0); },
    get engineId() { return 'drum-808-v1'; } };
};
/* HI-GTS V3 — canal de mixage d'UNE piste de batterie : gain → pan → destination.
   Le canal est propriétaire de ses deux nœuds ; il n'est jamais partagé entre pistes.
   Contrat « fail-closed » : sans GainNode ET StereoPannerNode, la création échoue (pas de repli silencieux vers
   un contrôle commun à tout le kit). La sourdine/solo sont des états du canal ; la logique de solo entre pistes
   (qui supprime quoi) appartient au propriétaire du kit, qui appelle setSuppressed(). */
GTS3.createDrumTrackChannel = function (ac, options) {
  options = options || {};
  if (!ac || typeof ac.createGain !== 'function') throw new TypeError('DrumTrackChannel : AudioContext invalide');
  if (typeof ac.createStereoPanner !== 'function') throw new TypeError('DrumTrackChannel : StereoPannerNode requis (pan indépendant par piste)');
  const dest = options.destination;
  if (!dest || typeof dest.connect !== 'function') throw new TypeError('DrumTrackChannel : destination invalide');
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const now = () => Number.isFinite(ac.currentTime) ? ac.currentTime : 0;
  const when = w => w === undefined || w === null ? now() : Math.max(now(), Number(w) || 0);
  const num = (x, d) => (x === undefined || x === null || x === '' || typeof x === 'boolean' || !Number.isFinite(Number(x))) ? d : Number(x);
  let gain = clamp(num(options.gain, 1), 0, 4), pan = clamp(num(options.pan, 0), -1, 1);
  let mute = !!options.mute, solo = !!options.solo, suppressed = false, disposed = false;
  const gainNode = ac.createGain(), panNode = ac.createStereoPanner();
  const effective = () => (mute || suppressed) ? 0 : gain;
  gainNode.gain.value = effective(); panNode.pan.value = pan;
  gainNode.connect(panNode); panNode.connect(dest);
  function ramp(param, value, w) {
    const t = when(w);
    if (typeof param.cancelScheduledValues === 'function') { try { param.cancelScheduledValues(t); } catch (e) { /* ignore */ } }
    if (typeof param.setTargetAtTime === 'function') param.setTargetAtTime(value, t, .012); else param.value = value;
  }
  const assertActive = () => { if (disposed) throw new Error('DrumTrackChannel disposed'); };
  function setGain(v, w) { assertActive(); const n = num(v, NaN); if (!Number.isFinite(n)) return false; gain = clamp(n, 0, 4); ramp(gainNode.gain, effective(), w); return true; }
  function setPan(v, w) { assertActive(); const n = num(v, NaN); if (!Number.isFinite(n)) return false; pan = clamp(n, -1, 1); ramp(panNode.pan, pan, w); return true; }
  function setMute(v, w) { assertActive(); mute = !!v; ramp(gainNode.gain, effective(), w); return true; }
  function setSolo(v) { assertActive(); solo = !!v; return true; }
  function setSuppressed(v, w) { assertActive(); const s = !!v; if (s === suppressed) return true; suppressed = s; ramp(gainNode.gain, effective(), w); return true; }
  function dispose(w) {
    if (disposed) return;
    const t = when(w);
    try { ramp(gainNode.gain, 0, t); } catch (e) { /* ignore */ }
    try { gainNode.disconnect(); } catch (e) { /* ignore */ }
    try { panNode.disconnect(); } catch (e) { /* ignore */ }
    disposed = true;
  }
  return {
    input: gainNode, output: panNode, gainNode, panNode, setGain, setPan, setMute, setSolo, setSuppressed, dispose,
    get state() { return { gain, pan, mute, solo }; },
    get silent() { return mute || suppressed; },
    get solo() { return solo; },
    get disposed() { return disposed; }
  };
};
/* HI-GTS V3 — DrumKitFactory V2 : propriétaire logique d'un kit, chemin audio indépendant par piste.
   Topologie (une fois par piste liée) :
     VoiceHandle(rôle de la piste) → DrumTrackChannel (gain → pan) → kit.out (somme) → output du kit
   - Le kit est le SEUL propriétaire du cycle de vie (voix, canaux, somme) ; le registre n'alloue rien.
   - Chaque piste reçoit sa propre voix, spécialisée par rôle : deux pistes « hat » ont deux banques de charleston,
     deux enveloppes, deux filtres automatisés ; aucun bus de voix n'est partagé en amont du mixage.
   - Seule ressource partagée : le buffer de bruit immuable, mis en cache par AudioContext.
   - Une piste ne crée que la voix dont elle a besoin (pas de moteur 4 voix par piste).
   - Les événements source ne sont jamais copiés ni mutés ; l'identité (trackId, instrumentId, roleId) reste celle du scheduler.
   - Mute/solo : l'adaptateur ignore les déclenchements d'une piste silencieuse et le gain du canal descend à 0 (queues lissées). */
GTS3.createDrumKitFactory = function (options) {
  options = options || {};
  const ac = options.ac, registry = options.registry;
  if (!registry || typeof registry.register !== 'function' || typeof registry.unregister !== 'function') {
    throw new TypeError('DrumKitFactory : instrument registry requis');
  }
  if (!ac || typeof ac.createGain !== 'function') throw new TypeError('DrumKitFactory : AudioContext (ac) requis');
  const definition = typeof options.definition === 'string'
    ? (GTS3.drumKitDefinitions || {})[options.definition] : (options.definition || (GTS3.drumKitDefinitions || {})['drum-808']);
  if (!definition || typeof definition.createVoice !== 'function' || !definition.roles || !Array.isArray(definition.voiceIds)) {
    throw new TypeError('DrumKitFactory : définition de kit invalide');
  }
  const valid = x => typeof x === 'string' && x.trim().length > 0 && x.trim().length <= 120;
  const kitId = valid(options.kitId) ? options.kitId.trim() : 'drum-kit';
  const roles = Object.assign({}, definition.roles, options.roleMap || {});
  Object.keys(roles).forEach(r => { if (!definition.voiceIds.includes(roles[r])) throw new TypeError('DrumKitFactory : rôle ' + r + ' → voix inconnue ' + roles[r]); });
  const out = ac.createGain(); out.gain.value = 1;
  if (options.output) {
    if (typeof options.output.connect !== 'function') throw new TypeError('DrumKitFactory : output invalide');
    out.connect(options.output);
  }
  const tracks = new Map(), instrumentIds = new Set();
  let disposed = false, closing = null;
  const assertActive = () => { if (disposed) throw new Error('DrumKitFactory disposed'); };
  const mixerNum = (m, k, d, lo, hi) => {
    if (m[k] === undefined) return d;
    const n = typeof m[k] === 'boolean' || m[k] === null || m[k] === '' ? NaN : Number(m[k]);
    if (!Number.isFinite(n) || n < lo || n > hi) throw new TypeError('mixer.' + k + ' invalide (' + lo + '..' + hi + ') : ' + m[k]);
    return n;
  };

  /* Quand une piste devient silencieuse (mute ou solo d'une autre), son gain descend à 0 puis ses voix en cours sont
     arrêtées après le fondu : sinon les queues (charleston ouvert, kick long) réapparaîtraient au dé-mute. */
  const FADE_S = .1;
  function settleSilence(b, wasSilent, when) {
    if (wasSilent || !b.channel.silent || b.voice.disposed) return;
    const now = Number.isFinite(ac.currentTime) ? ac.currentTime : 0;
    try { b.voice.allNotesOff(Math.max(now, Number(when) || 0) + FADE_S); } catch (e) { /* ignore */ }
  }
  function recomputeSolo(when) {
    let anySolo = false;
    tracks.forEach(b => { if (b.channel.solo) anySolo = true; });
    tracks.forEach(b => { const was = b.channel.silent; b.channel.setSuppressed(anySolo && !b.channel.solo, when); settleSilence(b, was, when); });
  }

  function teardown(when) {
    if (disposed) return;
    disposed = true;
    try { out.disconnect(); } catch (e) { /* ignore */ }
  }

  /* Unique chemin de libération d'une piste (idempotent) : voix, canal, indices ; le dernier retrait détruit le kit. */
  function releaseTrack(trackId, when) {
    const b = tracks.get(trackId);
    if (!b) return false;
    tracks.delete(trackId); instrumentIds.delete(b.instrumentId);
    try { b.voice.dispose(when); } catch (e) { /* ignore */ }
    try { b.channel.dispose(when); } catch (e) { /* ignore */ }
    if (tracks.size === 0) teardown(when); else recomputeSolo(when);
    return true;
  }

  function bindTrack(binding) {
    assertActive();
    if (!binding || typeof binding !== 'object') throw new TypeError('DrumKitFactory.bindTrack : binding requis');
    const trackId = valid(binding.trackId) ? binding.trackId.trim() : '';
    const instrumentId = valid(binding.instrumentId) ? binding.instrumentId.trim() : '';
    const roleId = valid(binding.roleId) ? binding.roleId.trim() : '';
    if (!trackId || !instrumentId || !roleId) throw new TypeError('trackId, instrumentId et roleId requis');
    if (tracks.has(trackId)) throw new Error('drum track already bound: ' + trackId);
    if (instrumentIds.has(instrumentId)) throw new Error('drum instrumentId already bound: ' + instrumentId);
    const voiceId = Object.prototype.hasOwnProperty.call(roles, roleId) ? roles[roleId] : undefined;
    if (!valid(voiceId)) throw new TypeError('unsupported drum role/voice mapping: ' + roleId);
    const m = binding.mixer === undefined ? {} : binding.mixer;
    if (!m || typeof m !== 'object' || Array.isArray(m)) throw new TypeError('mixer : objet attendu');
    const gain = mixerNum(m, 'gain', 1, 0, 4), pan = mixerNum(m, 'pan', 0, -1, 1);
    let voice = null, channel = null, registered = false;
    try {
      voice = definition.createVoice(ac, voiceId, { params: binding.params });
      channel = GTS3.createDrumTrackChannel(ac, { destination: out, gain, pan, mute: !!m.mute, solo: !!m.solo });
      voice.output.connect(channel.input);
      const adapter = Object.freeze({
        trigger(event, when) {
          const b = tracks.get(trackId);
          if (!b || b.channel.silent) return false;
          return b.voice.trigger(event, when);
        },
        allNotesOff(when) { const b = tracks.get(trackId); if (b && !b.voice.disposed) b.voice.allNotesOff(when); },
        dispose() { releaseTrack(trackId, closing); }
      });
      registry.register({ instrumentId, trackId, roles: [roleId], audio: adapter, owned: true });
      registered = true;
      tracks.set(trackId, { trackId, instrumentId, roleId, voiceId, voice, channel });
      instrumentIds.add(instrumentId);
      recomputeSolo();
    } catch (e) {
      if (registered) { try { registry.unregister(instrumentId); } catch (ignored) { /* ignore */ } }
      tracks.delete(trackId); instrumentIds.delete(instrumentId);
      if (voice) { try { voice.dispose(); } catch (ignored) { /* ignore */ } }
      if (channel) { try { channel.dispose(); } catch (ignored) { /* ignore */ } }
      throw e;
    }
    return Object.freeze({ kitId, trackId, instrumentId, roleId, voiceId });
  }

  function unbindTrack(trackId, when) {
    assertActive();
    const b = tracks.get(trackId);
    if (!b) return false;
    closing = when;
    try {
      // Chemin nominal : le registre panique puis dispose l'adaptateur (propriétaire déclaré) → releaseTrack.
      if (!registry.disposed && registry.list().some(x => x.instrumentId === b.instrumentId)) registry.unregister(b.instrumentId, when);
      releaseTrack(trackId, when); // repli idempotent (entrée de registre déjà retirée ailleurs)
    } finally { closing = undefined; }
    return true;
  }

  const trackOrNull = trackId => tracks.get(trackId) || null;
  function setTrackGain(trackId, v, when) { assertActive(); const b = trackOrNull(trackId); return b ? b.channel.setGain(v, when) : false; }
  function setTrackPan(trackId, v, when) { assertActive(); const b = trackOrNull(trackId); return b ? b.channel.setPan(v, when) : false; }
  function setTrackMute(trackId, v, when) { assertActive(); const b = trackOrNull(trackId); if (!b) return false; const was = b.channel.silent; b.channel.setMute(v, when); settleSilence(b, was, when); return true; }
  function setTrackSolo(trackId, v, when) {
    assertActive(); const b = trackOrNull(trackId); if (!b) return false;
    b.channel.setSolo(v); recomputeSolo(when); return true;
  }
  function setTrackParam(trackId, key, v, when) { assertActive(); const b = trackOrNull(trackId); return b ? b.voice.setParam(key, v, when) : false; }

  function trackState(b) {
    return { kitId, trackId: b.trackId, instrumentId: b.instrumentId, roleId: b.roleId, voiceId: b.voiceId,
      mixer: b.channel.state, silent: b.channel.silent, params: b.voice.getParams() };
  }
  function getTrackState(trackId) { assertActive(); const b = trackOrNull(trackId); return b ? trackState(b) : null; }
  /* Taps audio d'UNE piste, en lecture seule : sortie de voix, entrée/gain/pan du canal. Pour mesure et diagnostic
     (analyseurs, tests) ; ne jamais rerouter ces nœuds : le kit en reste propriétaire. */
  function getTrackTaps(trackId) {
    assertActive(); const b = trackOrNull(trackId); if (!b) return null;
    return Object.freeze({ voiceOutput: b.voice.output, voiceBus: b.voice.bus, channelInput: b.channel.input, gainNode: b.channel.gainNode, panNode: b.channel.panNode });
  }
  function listBindings() {
    assertActive();
    return Array.from(tracks.values(), b => ({ kitId, trackId: b.trackId, instrumentId: b.instrumentId, roleId: b.roleId, voiceId: b.voiceId }));
  }
  /* Descripteur sérialisable (JSON pur) : définition, pistes, mixer, paramètres. Jamais de nœud audio. */
  function describe() {
    assertActive();
    return JSON.parse(JSON.stringify({ kitId, definitionId: definition.definitionId,
      tracks: Array.from(tracks.values(), b => ({ trackId: b.trackId, instrumentId: b.instrumentId, roleId: b.roleId, mixer: b.channel.state, params: b.voice.getParams() })) }));
  }
  /* Panic/stop : coupe les voix en cours de toutes les pistes du kit ; idempotent, sans détruire le kit. */
  function panic(when) {
    if (disposed) return false;
    tracks.forEach(b => { try { if (!b.voice.disposed) b.voice.allNotesOff(when); } catch (e) { /* ignore */ } });
    return true;
  }
  function dispose(when) {
    if (disposed) return;
    closing = when;
    try {
      Array.from(tracks.keys()).forEach(trackId => {
        const b = tracks.get(trackId); if (!b) return;
        try { if (!registry.disposed) registry.unregister(b.instrumentId, when); } catch (e) { /* ignore */ }
        releaseTrack(trackId, when);
      });
      teardown(when);
    } finally { closing = undefined; }
  }

  return {
    kitId, definitionId: definition.definitionId, out, output: out,
    bindTrack, unbindTrack, listBindings, getTrackState, getTrackTaps, describe,
    setTrackGain, setTrackPan, setTrackMute, setTrackSolo, setTrackParam, panic, dispose,
    get trackCount() { return tracks.size; },
    get disposed() { return disposed; }
  };
};

/* Hydratation atomique depuis un descripteur : tout ou rien (rollback du registre et des nœuds en cas d'échec). */
GTS3.createDrumKitFromDescriptor = function (descriptor, options) {
  if (!descriptor || typeof descriptor !== 'object' || !Array.isArray(descriptor.tracks)) throw new TypeError('descripteur de kit invalide');
  const defs = GTS3.drumKitDefinitions || {};
  if (!Object.prototype.hasOwnProperty.call(defs, descriptor.definitionId)) throw new TypeError('définition de kit inconnue : ' + descriptor.definitionId);
  const kit = GTS3.createDrumKitFactory(Object.assign({}, options, { kitId: descriptor.kitId, definition: descriptor.definitionId }));
  try {
    descriptor.tracks.forEach(t => kit.bindTrack({ trackId: t.trackId, instrumentId: t.instrumentId, roleId: t.roleId, mixer: t.mixer, params: t.params }));
  } catch (e) { kit.dispose(); throw e; }
  return kit;
};
/* GTS V3 — ADN musical (DNA) : schéma, assainissement, préréglages.
   Un DNA décrit l'INTENTION d'un projet : grammaire de style, énergie, syncope, remplissage, relations entre rôles.
   Il ne remplace rien de V2 : sans S.dna / avec S.genVersion≠3, le projet reste un projet V2. */
GTS3.dna = (function (V, U) {
  const REL_TYPES = ['avoid', 'follow', 'complete', 'respond'];
  const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);       // jamais de clé héritée (« __proto__ », « constructor »…)
  const num = (x, d, a, b) => (typeof x === 'number' && isFinite(x) ? V.clamp(x, a, b) : d);

  function defaults(grammarId) {
    const P = own(GTS3.presets, grammarId) ? GTS3.presets[grammarId] : null;
    return P ? U.deep(P) : null;
  }
  /* sanitize(raw, notes) -> DNA valide (copie). Ne lève jamais d'exception ; chaque correction ajoute une note lisible. */
  function sanitize(raw, notes) {
    notes = notes || [];
    const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    let gid = typeof o.grammar === 'string' && own(GTS3.grammars, o.grammar) ? o.grammar : null;
    if (!gid) { gid = Object.keys(GTS3.grammars)[0] || null; if (o.grammar !== undefined) notes.push('DNA : grammaire « ' + String(o.grammar) + ' » inconnue, remplacée par « ' + gid + ' ».'); }
    const base = defaults(gid) || { v: 1, grammar: gid, energy: .6, sync: .5, fill: .5, relations: [] };
    const G = GTS3.grammars[gid];
    const dna = { v: GTS3.DNA_VERSION, grammar: gid,
      energy: num(o.energy, base.energy, 0, 1), sync: num(o.sync, base.sync, 0, 1), fill: num(o.fill, base.fill, 0, 1), relations: [] };
    const src = Array.isArray(o.relations) ? o.relations : base.relations;
    const seen = new Set();
    src.forEach((x, i) => {
      const bad = why => notes.push('DNA : relation n°' + (i + 1) + ' ignorée (' + why + ').');
      if (!x || typeof x !== 'object') return bad('format');
      const prio = G ? G.roles : [];
      if (!prio.includes(x.from) || !prio.includes(x.to)) return bad('rôle hors grammaire');
      if (prio.indexOf(x.from) >= prio.indexOf(x.to)) return bad('la source doit précéder la cible dans l\'ordre de priorité (pas de cycle)');
      if (!REL_TYPES.includes(x.type)) return bad('type inconnu');
      const okScope = typeof x.scope === 'string' && (x.scope === 'all' || (G.positions && own(G.positions, x.scope)));
      if (x.scope !== undefined && !okScope) notes.push('DNA : relation n°' + (i + 1) + ' : portée « ' + String(x.scope).slice(0, 40) + ' » inconnue, remplacée par « all ».');
      const scope = okScope ? x.scope : 'all';
      const key = x.from + '>' + x.to + ':' + x.type + ':' + scope;
      if (seen.has(key)) return bad('doublon');
      seen.add(key);
      dna.relations.push({ from: x.from, to: x.to, type: x.type, scope, strength: num(x.strength, .5, 0, 1) });
    });
    return dna;
  }
  return { REL_TYPES, defaults, sanitize };
})(GTS3.v2, GTS3.util);
/* GTS V3 — relations entre rôles : évaluation, pondération de génération, réparation bornée et traçable.
   Une relation {from,to,type,scope,strength} relie une SOURCE (déjà fixée) à une CIBLE (seul rôle modifiable).
   Positions : `scope` désigne un ensemble de positions nommé par la grammaire (mod 16) ; 'all' = tous les pas.
   Sémantique (P = positions du scope, p parcourt le cycle ppcm des deux longueurs) :
     avoid     événements = pas de P où la source attaque ; violation = la cible attaque aussi
     follow    événements = pas de P où la source attaque ; violation = la cible n'attaque pas
     complete  événements = pas de P ; violation = ni la source ni la cible n'attaque
     respond   fenêtres de 8 pas : si la source attaque dans la fenêtre w, la cible doit attaquer dans la fenêtre w+1
   strength ∈ [0,1] : 0 = libre (aucune contrainte, aucune réparation) ; 1 = aucune violation tolérée.
   Violations tolérées = floor((1−strength) × événements). Seules les violations AU-DELÀ de la tolérance sont réparées. */
GTS3.relations = (function (V, U) {
  const BAR = 16, WIN = 8, EPS = 1e-9;
  const attacks = steps => steps.reduce((n, s) => n + (s.on ? 1 : 0), 0);
  const inScope = (G, scope, p) => scope === 'all' || !Object.prototype.hasOwnProperty.call(G.positions, scope) || G.positions[scope].includes(U.mod(p, BAR));
  const at = (T, p) => !!T.steps[U.mod(p, T.len)].on;
  const tol = (strength, n) => Math.floor((1 - strength) * n + EPS);

  /* evaluate(rel, from, to, G) avec from/to = {len, steps}. -> {n, viol:[p…], allowed} ; viol = positions absolues du cycle */
  function evaluate(rel, F, T, G) {
    const L = U.lcm(F.len, T.len), viol = [];
    let n = 0;
    if (rel.type === 'respond') {
      const W = Math.floor(L / WIN);
      for (let w = 0; w < W; w++) {
        let src = false;
        for (let p = w * WIN; p < (w + 1) * WIN; p++) if (at(F, p) && inScope(G, rel.scope, p)) { src = true; break; }
        if (!src) continue;
        n++;
        const nx = (w + 1) % W;
        let ok = false;
        for (let p = nx * WIN; p < (nx + 1) * WIN; p++) if (at(T, p)) { ok = true; break; }
        if (!ok) viol.push(nx * WIN);
      }
    } else {
      for (let p = 0; p < L; p++) {
        if (!inScope(G, rel.scope, p)) continue;
        const f = at(F, p), t = at(T, p);
        if (rel.type === 'avoid') { if (f) { n++; if (t) viol.push(p); } }
        else if (rel.type === 'follow') { if (f) { n++; if (!t) viol.push(p); } }
        else if (rel.type === 'complete') { n++; if (!f && !t) viol.push(p); }
      }
    }
    return { n, viol, allowed: tol(rel.strength, n) };
  }

  /* weights(role, rels, tracks, len, G) -> tableau de multiplicateurs de probabilité (≥0) par pas de la cible.
     avoid : × (1 − 0,9·strength) là où la source attaque ; follow/complete : × (1 + 3·strength) là où la relation demande une attaque. */
  function weights(role, rels, tracks, len, G) {
    const w = new Array(len).fill(1);
    rels.forEach(rel => {
      if (rel.to !== role || rel.strength <= 0) return;
      const F = tracks[rel.from]; if (!F) return;
      const L = U.lcm(F.len, len);
      for (let p = 0; p < L; p++) {
        if (!inScope(G, rel.scope, p)) continue;
        const i = U.mod(p, len), f = at(F, p);
        if (rel.type === 'avoid' && f) w[i] *= (1 - .9 * rel.strength);
        else if (rel.type === 'follow' && f) w[i] *= (1 + 3 * rel.strength);
        else if (rel.type === 'complete' && !f) w[i] *= (1 + 3 * rel.strength);
      }
    });
    return w;
  }

  /* Réparation. T = {len, steps} (copie modifiée), others = {role:{len,steps}} (lecture seule).
     opts : protect = Set d'indices intouchables ; budget = nb max de modifications ; vel = vélocité d'un pas ajouté. */
  function repair(role, T, rels, others, G, opts) {
    const mine = rels.filter(r => r.to === role && r.strength > 0 && others[r.from]);
    const log = [];
    let budget = opts.budget;
    const protect = opts.protect || new Set();
    const avoids = mine.filter(r => r.type === 'avoid');
    const clashes = i => avoids.some(r => { const F = others[r.from], L = U.lcm(F.len, T.len);
      for (let p = U.mod(i, T.len); p < L; p += T.len) if (inScope(G, r.scope, p) && at(F, p)) return true; return false; });
    const required = i => mine.some(r => { if (r.type !== 'follow') return false; const F = others[r.from], L = U.lcm(F.len, T.len);
      for (let p = U.mod(i, T.len); p < L; p += T.len) if (inScope(G, r.scope, p) && at(F, p)) return true; return false; });
    const addAt = (i, why, rel) => {
      const s = T.steps[i]; if (s.on || clashes(i)) return false;
      s.on = 1; s.v = opts.vel; log.push({ rel: key(rel), role, op: 'add', at: i, why }); budget--; return true;
    };
    function fixAvoid(rel, i) {
      const s = T.steps[i];
      if (protect.has(i) || required(i)) return false;
      for (const d of [1, -1, 2, -2]) {
        const j = U.mod(i + d, T.len);
        if (T.steps[j].on || protect.has(j) || clashes(j)) continue;
        Object.assign(T.steps[j], { ...s, on: 1 }); s.on = 0;
        log.push({ rel: key(rel), role, op: 'shift', at: i, to: j }); budget--; return true;
      }
      if (s.v < 70) { s.on = 0; log.push({ rel: key(rel), role, op: 'drop', at: i }); budget--; return true; }
      return false;
    }
    for (let pass = 0; pass < 2 && budget > 0; pass++) {
      for (const rel of mine) {
        const F = others[rel.from];
        const tried = new Set();
        for (;;) {
          if (budget <= 0) break;
          const ev = evaluate(rel, F, T, G);
          if (ev.viol.length <= ev.allowed) break;
          const p = ev.viol.find(x => !tried.has(U.mod(x, T.len)));
          if (p === undefined) break;
          const i = U.mod(p, T.len); tried.add(i);
          if (rel.type === 'avoid') fixAvoid(rel, i);
          else if (rel.type === 'follow' || rel.type === 'complete') addAt(i, rel.type, rel);
          else if (rel.type === 'respond') { for (const d of [2, 6, 3, 5, 0, 1, 4, 7]) if (addAt(U.mod(p + d, T.len), 'respond', rel)) break; }
        }
      }
    }
    return { steps: T.steps, log, budgetLeft: budget };
  }
  const key = r => r.from + '>' + r.to + ':' + r.type + (r.scope !== 'all' ? '@' + r.scope : '');

  /* report(rels, tracks, G, repairedCount) : une ligne par relation dont les deux rôles sont présents. */
  function report(rels, tracks, G, repairs) {
    return rels.filter(r => tracks[r.from] && tracks[r.to]).map(rel => {
      const ev = evaluate(rel, tracks[rel.from], tracks[rel.to], G);
      const rep = (repairs || []).filter(x => x.rel === key(rel)).length;
      return { key: key(rel), from: rel.from, to: rel.to, type: rel.type, scope: rel.scope, strength: rel.strength,
        scopeEvents: ev.n, violations: ev.viol.length, allowed: ev.allowed, repaired: rep,
        remaining: Math.max(0, ev.viol.length - ev.allowed), score: ev.n ? +(1 - ev.viol.length / ev.n).toFixed(3) : 1 };
    });
  }
  return { evaluate, weights, repair, report, key, attacks, inScope, BAR, WIN };
})(GTS3.v2, GTS3.util);
/* GTS V3 — registre des grammaires de style.
   Une grammaire = DONNÉES (rôles par ordre de priorité, longueurs, ensembles de positions nommés, ancres, relations par défaut)
   + CODE (un générateur par rôle couvert). Une grammaire peut ne couvrir qu'une partie des rôles : les autres pistes gardent
   leurs générateurs V2 (mêmes graines que V2). Une grammaire invalide est REFUSÉE à l'enregistrement (exception explicite). */
GTS3.registerGrammar = function (g) {
  const V = GTS3.v2, U = GTS3.util, fail = m => { throw new Error('Grammaire invalide « ' + (g && g.id) + ' » : ' + m); };
  if (!g || typeof g.id !== 'string' || !g.id) fail('id manquant');
  if (!Array.isArray(g.roles) || !g.roles.length || new Set(g.roles).size !== g.roles.length) fail('roles (liste non vide, sans doublon)');
  const ids = V.trackIds();
  g.roles.forEach(r => { if (!ids.includes(r)) fail('rôle inconnu « ' + r + ' »'); if (typeof g.generate[r] !== 'function') fail('générateur manquant pour « ' + r + ' »'); if (!V.lens().includes(g.len[r])) fail('longueur de « ' + r + ' » hors de la liste des longueurs V2'); });
  if (g.bar !== 16) fail('bar doit valoir 16 (grille V2)');
  Object.keys(g.positions).forEach(k => { if (!Array.isArray(g.positions[k]) || g.positions[k].some(x => !Number.isInteger(x) || x < 0 || x >= g.bar)) fail('positions « ' + k + ' » invalides'); });
  Object.keys(g.anchors || {}).forEach(r => { if (!g.roles.includes(r)) fail('ancres pour un rôle hors grammaire : ' + r); });
  GTS3.grammars[g.id] = g;
  GTS3.presets[g.id] = { v: GTS3.DNA_VERSION, grammar: g.id, energy: g.preset.energy, sync: g.preset.sync, fill: g.preset.fill, relations: U.deep(g.relations) };
  return g;
};
/* Indices d'ancres d'un rôle sur toute la longueur de la piste (sert de « noyau d'identité » t.core pour l'évolution V2). */
GTS3.anchorIndices = function (G, role, len) {
  const a = (G.anchors && G.anchors[role]) || [], out = [];
  for (let i = 0; i < len; i++) if (a.includes(i % G.bar)) out.push(i);
  return out;
};
/* GTS V3 — grammaire HARDTEK, tranche 1 : section rythmique coordonnée KICK / CLAP / HAT.
   Toutes les hypothèses musicales ci-dessous sont des POINTS DE DÉPART à corriger à l'oreille (voir docs/20) :
   - kick : 4 temps toujours présents (ancres 0,4,8,12) + cellules de « roll » hors ancre devant le temps suivant, budget borné par l'énergie ;
   - clap : contretemps 4 et 12 (backbeat) + remplissage de fin de phrase (4 derniers pas) + fantômes rares ;
   - hat  : croches en contretemps (2,6,10,14, hat ouvert n:1) + double-croches fermées qui ÉVITENT le kick.
   Phrase = 32 pas (2 mesures). Perc / acid / lead restent générés par V2 (polymétrie et phasing de V2 conservés).
   Tirages aléatoires : un tirage est TOUJOURS consommé à la même place, que la pondération des relations soit nulle ou non
   (la force des relations change le résultat de façon continue, et force 0 ≡ génération indépendante). */
(function (V, U) {
  const { blank, clamp, rint } = V;
  const BAR = 16;
  const step = (s, i, v, x) => { Object.assign(s[i], { on: 1, v: clamp(Math.round(v), 30, 127) }, x || {}); };

  /* Cellules de roll : décalages (en pas) après un temps, dans la fenêtre 1..3. */
  const CELLS = [
    { id: 'pickup', at: [3], v: [92], w: 3 },
    { id: 'off8', at: [2], v: [84], w: 1.5 },
    { id: 'pair', at: [2, 3], v: [86, 94], w: 1.5 },
    { id: 'roll3', at: [1, 2, 3], v: [78, 86, 96], w: 0.6 },
    { id: 'skip', at: [1, 3], v: [76, 92], w: 0.6 },
  ];

  function kick(dna, P, r, w) {
    const n = P.len, s = blank(n), e = dna.energy, sy = dna.sync, d = P.dens;
    const bars = n / BAR, phraseEnd = n - 4;
    const budget = Math.round(n * .22 * (.5 + e));
    let used = 0;
    for (let b = 0; b < bars; b++) for (let k = 0; k < 4; k++) {
      const pos = b * BAR + k * 4;
      step(s, pos, (k === 0 ? 118 : 110) + rint(r, -3, 4));
      const lastBeat = pos + 4 >= phraseEnd && b === bars - 1 && k === 3;
      const pCell = clamp((.12 + .5 * d) * (.4 + .9 * e) * (lastBeat ? 1.8 : 1), 0, .9);
      const u = r(), uc = r(), ucs = r(), vj = r();                      // quatre tirages consommés dans tous les cas
      if (u >= pCell || used >= budget) continue;
      const ws = CELLS.map(c => c.w * (c.at.length > 1 ? .6 + sy : 1));
      let tot = ws.reduce((a, x) => a + x, 0), acc = 0, ci = 0;
      for (; ci < ws.length - 1; ci++) { acc += ws[ci]; if (uc * tot < acc) break; }
      const c = CELLS[ci];
      c.at.forEach((o, j) => {
        const i = pos + o; if (i >= n || s[i].on) return;
        const wi = w ? w[i] : 1;
        if (ucs < clamp(wi, 0, 1)) { step(s, i, c.v[j] + Math.round((vj - .5) * 8)); used++; }
      });
    }
    return s;
  }
  function clap(dna, P, r, w) {
    const n = P.len, s = blank(n), e = dna.energy, d = P.dens, bars = n / BAR;
    for (let b = 0; b < bars; b++) for (const q of [4, 12]) step(s, b * BAR + q, 106 + rint(r, 0, 8));
    for (let i = 0; i < n; i++) {
      const u = r(), vv = r();
      if (s[i].on) continue;
      const inFill = i >= n - 4;
      const p = (inFill ? dna.fill * (.25 + .5 * e) : d * .05 * (.5 + e)) * (w ? w[i] : 1);
      if (u < clamp(p, 0, 1)) step(s, i, inFill ? 70 + Math.floor(vv * 26) : 58 + Math.floor(vv * 10));
    }
    return s;
  }
  function hat(dna, P, r, w) {
    const n = P.len, s = blank(n), sy = dna.sync, e = dna.energy, d = P.dens;
    for (let i = 0; i < n; i++) {
      const b = i % 4, u = r(), vv = r(), wi = w ? w[i] : 1;
      if (b === 2) { if (u < clamp(.92 * wi, 0, 1)) step(s, i, 96 + Math.floor(vv * 9), { n: 1 }); }
      else if (b % 2) { if (u < clamp(d * (.5 + .8 * sy) * wi, 0, 1)) step(s, i, 66 + Math.floor(vv * 25)); }
      else if (u < clamp(d * .12 * (1.2 - e) * wi, 0, 1)) step(s, i, 52 + Math.floor(vv * 9));
    }
    return s;
  }

  GTS3.registerGrammar({
    id: 'hardtek', label: 'Hardtek (V3, tranche rythmique)', bar: BAR, phrase: 32,
    roles: ['kick', 'clap', 'hat'],
    len: { kick: 32, clap: 32, hat: 32 },
    positions: {
      beat: [0, 4, 8, 12], backbeat: [4, 12], offbeat8: [2, 6, 10, 14],
      offbeat: [1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15], pickup: [3, 7, 11, 15],
    },
    anchors: { kick: [0, 4, 8, 12], clap: [4, 12] },
    relations: [
      { from: 'kick', to: 'clap', type: 'follow', scope: 'backbeat', strength: .9 },
      { from: 'kick', to: 'clap', type: 'avoid', scope: 'offbeat', strength: .8 },
      { from: 'kick', to: 'hat', type: 'avoid', scope: 'all', strength: .7 },
      { from: 'clap', to: 'hat', type: 'avoid', scope: 'all', strength: .4 },
    ],
    preset: { energy: .6, sync: .5, fill: .5 },
    generate: { kick, clap, hat },
  });
})(GTS3.v2, GTS3.util);
/* HI-GTS — générateurs MIDI13 purs.
   Contrat : generate(input) ne lit ni ne modifie S, le DOM, l'audio ou un singleton.
   Même entrée (rôle, style, tempo, graine, longueur, paramètres) => mêmes steps. */
GTS3.Midi13Generators = (() => {
  'use strict';
  const ROLES = Object.freeze([
    'kick','bass','snare','clap','closed_hat','open_hat','shaker','cymbals',
    'percussion','acid_1','acid_2','lead_1','lead_2'
  ]);
  const STYLES = Object.freeze({
    acid:    { bpm:147, kick:[0,4,8,12], back:[4,12], scale:[0,1,3,5,7,8,10], swing:.00, hatDiv:2, bassDiv:4, acidDiv:2, leadDiv:4 },
    hardtek: { bpm:167, kick:[0,3,6,8,11,14], back:[4,12], scale:[0,2,3,5,7,8,10], swing:.00, hatDiv:1, bassDiv:3, acidDiv:3, leadDiv:4 },
    tribe:   { bpm:163, kick:[0,5,8,13], back:[4,11], scale:[0,1,4,5,7,8,10], swing:.12, hatDiv:2, bassDiv:2, acidDiv:2, leadDiv:3 },
    core:    { bpm:155, kick:[0,4,7,8,12,15], back:[4,12], scale:[0,1,3,5,6,7,8,10], swing:.04, hatDiv:1, bassDiv:2, acidDiv:2, leadDiv:4 }
  });
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const finite=(n,d)=>Number.isFinite(Number(n))?Number(n):d;
  function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
  function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)|0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
  function density(value, fallback){
    // Tous les contrôles sont normalisés sur [0,1]. Une valeur >1 est saturée,
    // jamais réinterprétée comme un pourcentage (1.01 ne doit pas devenir 1.01 %).
    return clamp(finite(value,fallback),0,1);
  }
  function generate(input){
    const x=input&&typeof input==='object'?input:{}, role=x.roleId;
    const styleId=x.styleId===undefined||x.styleId===null||x.styleId===''?'acid':x.styleId;
    if(!ROLES.includes(role)) throw new TypeError('MIDI13 roleId inconnu: '+role);
    if(!Object.prototype.hasOwnProperty.call(STYLES,styleId)) throw new TypeError('MIDI13 styleId inconnu: '+styleId);
    const style=STYLES[styleId], bpm=clamp(finite(x.bpm,style.bpm),60,240);
    const length=clamp(Math.round(finite(x.length,16)),1,256);
    const params=x.params&&typeof x.params==='object'?x.params:{};
    // Portée des contrôles : dens pilote la probabilité des rôles qui l'emploient ;
    // accent et slide sont des contrôles d'articulation propres aux générateurs Acid.
    const dens=density(params.dens,.72), accent=clamp(density(params.accent,.35),0,1);
    const slide=clamp(density(params.slide,.25),0,1);
    const speed=clamp((bpm-120)/100,0,1);
    const seed=hash([role,x.trackId||role,x.instrumentId||'',styleId,bpm,x.seed>>>0].join('|'));
    const random=rng(seed);
    const steps=Array.from({length},()=>({on:false,velocity:96,note:60,duration:1,accent:false,slide:false,probability:100,offset:0,ratchet:1,n:0}));
    const set=(i,values)=>{if(i>=0&&i<length)steps[i]=Object.assign({},steps[i],values,{on:true});};
    const pos=(i,a)=>a.includes(i%16);
    const vary=(a,b)=>a+Math.floor(random()*(b-a+1));
    const swingAt=i=>(i%2===1?style.swing:0);
    const scaleNote=(degree,octave)=>36+12*octave+style.scale[((degree%style.scale.length)+style.scale.length)%style.scale.length]+12*Math.floor(degree/style.scale.length);
    const kick=()=>{
      for(let i=0;i<length;i++){
        const anchor=pos(i,style.kick), pickup=(i%16===15&&styleId==='hardtek');
        if(anchor)set(i,{note:36,velocity:vary(108,124),duration:1,accent:true});
        else if(pickup&&random()<dens*.35)set(i,{note:36,velocity:vary(72,94),duration:1,probability:78});
      }
    };
    const snare=()=>{
      for(let i=0;i<length;i++)if(pos(i,style.back))set(i,{note:38,velocity:vary(100,118),duration:1,accent:true});
      if(styleId==='tribe')for(let i=0;i<length;i++)if(i%16===14&&random()<dens*.35)set(i,{note:38,velocity:vary(62,82),duration:1,probability:65});
    };
    const clap=()=>{
      for(let i=0;i<length;i++)if(pos(i,style.back)&&random()>.12)set(i,{note:39,velocity:vary(78,104),duration:1,accent:true,offset:swingAt(i)*.08});
      for(let i=0;i<length;i++)if(i%16===15&&random()<dens*.16)set(i,{note:39,velocity:vary(55,76),duration:1,probability:72});
    };
    const closedHat=()=>{
      const div=style.hatDiv;
      for(let i=0;i<length;i++)if(i%div===0&&random()<clamp(dens*(.78+speed*.22),0,1)){
        set(i,{note:42,velocity:vary(48,91)+(i%4===0?8:0),duration:.5,accent:i%4===0,offset:swingAt(i)*.12});
      }
    };
    const openHat=()=>{
      for(let i=0;i<length;i++)if((i%8===6||styleId==='hardtek'&&i%16===14)&&random()<.72){
        set(i,{note:46,velocity:vary(76,104),duration:2,accent:i%16===14,offset:swingAt(i)*.08});
      }
    };
    const shaker=()=>{
      const div=styleId==='tribe'?1:2;
      for(let i=0;i<length;i++)if(i%div===1%div&&random()<clamp(dens*(.55+speed*.35),0,1)){
        set(i,{note:70,velocity:vary(34,72),duration:.25,offset:swingAt(i)*.16,ratchet:styleId==='tribe'&&i%4===3?2:1});
      }
    };
    const cymbals=()=>{
      for(let i=0;i<length;i++)if(i%16===0||((styleId==='core'||styleId==='tribe')&&i%16===8&&random()<.7)){
        set(i,{note:i%16===0?49:51,velocity:i%16===0?vary(104,120):vary(72,94),duration:3,accent:i%16===0});
      }
    };
    const percussion=()=>{
      for(let i=0;i<length;i++){
        const tribeCell=styleId==='tribe'&&(i%5===2||i%7===4);
        const hardCell=styleId==='hardtek'&&(i%8===3||i%8===7);
        const acidCell=styleId==='acid'&&(i%6===3);
        const coreCell=styleId==='core'&&(i%4===3);
        if((tribeCell||hardCell||acidCell||coreCell)&&random()<dens){
          const note=styleId==='tribe'?vary(72,79):styleId==='core'?vary(45,50):vary(75,77);
          set(i,{note,velocity:vary(56,96),duration:1,offset:swingAt(i)*.1});
        }
      }
    };
    const bass=()=>{
      let degree=0;
      for(let i=0;i<length;i++)if(i%style.bassDiv===0&&random()<dens){
        if(random()>.55)degree=clamp(degree+(random()>.5?1:-1),0,style.scale.length-1);
        set(i,{note:clamp(scaleNote(degree,-1),0,127),velocity:vary(88,112),duration:styleId==='tribe'?3:2,accent:i%16===0,slide:false});
      }
    };
    const acid=(variant)=>{
      let degree=variant?2:0, phrase=[];
      const count=styleId==='hardtek'?5:styleId==='tribe'?8:7;
      for(let j=0;j<count;j++){
        if(j)degree=clamp(degree+(random()>.48?1:-1)*(variant?2:1),0,style.scale.length-1);
        phrase.push(scaleNote(degree,0)+(variant?5:0));
      }
      for(let i=0;i<length;i++)if(i%style.acidDiv===0&&random()<clamp(dens*(.82+speed*.18),0,1)){
        const note=phrase[Math.floor(i/style.acidDiv)%phrase.length];
        set(i,{note:clamp(note,0,127),velocity:vary(82,116)-(variant?7:0),duration:variant?1.5:1,accent:random()<accent,slide:random()<slide*(variant?.7:1),probability:styleId==='core'?88:100,offset:swingAt(i)*.06});
      }
    };
    const lead=(variant)=>{
      let degree=variant?4:1, phrase=[];
      const count=styleId==='tribe'?7:5;
      for(let j=0;j<count;j++){
        if(j)degree=clamp(degree+(random()>.5?2:-1),0,style.scale.length-1);
        phrase.push(scaleNote(degree,1)+(variant?2:0));
      }
      for(let i=0;i<length;i++)if(i%style.leadDiv===0&&random()<dens*.78){
        set(i,{note:clamp(phrase[Math.floor(i/style.leadDiv)%phrase.length],0,127),velocity:vary(68,100)-(variant?10:0),duration:variant?3:2,accent:i%16===0,offset:swingAt(i)*.05});
      }
    };
    switch(role){
      case 'kick':kick();break;
      case 'bass':bass();break;
      case 'snare':snare();break;
      case 'clap':clap();break;
      case 'closed_hat':closedHat();break;
      case 'open_hat':openHat();break;
      case 'shaker':shaker();break;
      case 'cymbals':cymbals();break;
      case 'percussion':percussion();break;
      case 'acid_1':acid(0);break;
      case 'acid_2':acid(1);break;
      case 'lead_1':lead(0);break;
      case 'lead_2':lead(1);break;
    }
    return {steps,meta:{generator:'midi13:'+role,seed,styleId,roleId:role,bpm,length}};
  }
  return Object.freeze({ROLES,STYLES,generate});
})();/* HI-GTS Preview A — adaptateur pur générateurs MIDI13 -> pistes canoniques.
   Ne touche jamais S.tracks (chemin historique V2). Les données produites vivent dans S.v3tracks
   et respectent TrackModel ; aucun runtime audio ou routage externe n'est revendiqué ici. */
GTS3.Midi13Project = (() => {
  const ROLES = GTS3.TrackModel.CANONICAL_ROLES;
  const DRUMS = new Set(['kick','snare','clap','closed_hat','open_hat','shaker','cymbals','percussion']);
  const DEFAULT_LENGTH = 32;
  const clone = o => JSON.parse(JSON.stringify(o));

  function paramsFor(role, supplied) {
    const p = supplied && typeof supplied === 'object' ? supplied : {};
    return {
      dens: Number.isFinite(+p.dens) ? +p.dens : .72,
      accent: Number.isFinite(+p.accent) ? +p.accent : .35,
      slide: Number.isFinite(+p.slide) ? +p.slide : .25
    };
  }

  function build(S, options) {
    options = options || {};
    if (!S || typeof S !== 'object') throw new TypeError('Midi13Project.build : projet attendu');
    const existing = Array.isArray(S.v3tracks) ? S.v3tracks : [];
    const byRole = new Map(existing.filter(t => t && ROLES.includes(t.roleId)).map(t => [t.roleId,t]));
    const styleId = options.styleId || S.style || 'acid';
    const bpm = options.bpm === undefined ? S.bpm : options.bpm;
    const seed = options.seed === undefined ? S.seed : options.seed;
    const length = Math.max(1,Math.min(256,Math.round(Number(options.length) || DEFAULT_LENGTH)));
    const preserve = options.preserveExisting === true;
    let created = 0, preserved = 0;
    const tracks = ROLES.map((role,index) => {
      const old = byRole.get(role);
      // Initialisation non destructive : une piste canonique existante est conservée telle quelle
      // (identifiants, phrase, paramètres, mixage, routage). Seules les pistes absentes sont créées.
      if (preserve && old) { preserved++; return clone(old); }
      if (!old) created++;
      const trackId = old ? old.trackId : 'midi13-track-' + role;
      const instrumentId = old ? old.instrumentId : 'midi13-instrument-' + role;
      const params = paramsFor(role, options.paramsByRole && options.paramsByRole[role] || old && old.generator && old.generator.params);
      const generated = GTS3.Midi13Generators.generate({
        roleId: role, trackId, instrumentId, styleId, bpm, seed, length, params
      });
      const base = old ? clone(old) : {
        trackId, instrumentId, roleId: role, name: role.replace(/_/g,' ').toUpperCase(),
        enabled: true,
        generator: { type:'style', id:'midi13:'+role, params },
        pattern: { patternId:trackId+':pattern', length, steps:[] },
        instrument: { family:DRUMS.has(role)?'drum':'synth', engineId:null, presetId:null, params:{} },
        mixer: { gain:1, pan:0, mute:false, solo:false, groupId:null, sends:{} },
        midi: { enabled:false, port:'', channel:index+1 }
      };
      base.roleId = role;
      base.generator = { type:'style', id:'midi13:'+role, params:clone(params) };
      base.pattern = {
        patternId: base.pattern && base.pattern.patternId || trackId+':pattern',
        length: generated.steps.length,
        steps: generated.steps.map(s => ({
          on:s.on, velocity:s.velocity, note:s.note, duration:s.duration,
          accent:s.accent, slide:s.slide, probability:s.probability,
          offset:s.offset, ratchet:s.ratchet, n:s.n
        }))
      };
      // Preserve user channel/port choices. Default channels follow the canonical MIDI13 map.
      base.midi = Object.assign({ enabled:false, port:'', channel:index+1 }, base.midi || {});
      return base;
    });
    // Preserve legacy/experimental V3 tracks (notably independently created Acid instances).
    existing.filter(t => t && !ROLES.includes(t.roleId)).forEach(t => tracks.push(clone(t)));
    const clean = GTS3.TrackModel.sanitize(tracks);
    if (!clean.ok) throw new TypeError('Midi13Project.build : '+clean.error);
    return { tracks:clean.tracks, report:{ roleCount:ROLES.length, created, preserved, totalTrackCount:clean.tracks.length, styleId, bpm:generatedBpm(bpm,styleId), seed:Number(seed)||0, length, notes:clean.notes } };
  }

  function generatedBpm(value, styleId) {
    const style = GTS3.Midi13Generators.STYLES[styleId] || GTS3.Midi13Generators.STYLES.acid;
    const n = Number(value);
    return Math.max(60,Math.min(240,Number.isFinite(n)?n:style.bpm));
  }

  /* apply() = initialisation : ne régénère jamais une piste canonique déjà présente.
     La régénération est l'action explicite et ciblée regenerateTrack(). */
  function apply(S, options) {
    const result = build(S, Object.assign({}, options, { preserveExisting:true }));
    S.v3tracks = result.tracks;
    S.genVersion = 3;
    if (GTS3.dna && !S.dna) S.dna = GTS3.dna.sanitize(null, []);
    return result.report;
  }

  function regenerateTrack(S, roleId, options) {
    if (!ROLES.includes(roleId)) throw new TypeError('MIDI13 rôle inconnu : '+roleId);
    const all = build(S, options);
    const current = Array.isArray(S.v3tracks) ? S.v3tracks.slice() : [];
    if (!current.some(t => t && ROLES.includes(t.roleId))) {
      S.v3tracks = all.tracks;
      S.genVersion = 3;
      if (GTS3.dna && !S.dna) S.dna = GTS3.dna.sanitize(null, []);
      return { roleId, trackCount:S.v3tracks.length, initialized:true };
    }
    const replacement = all.tracks.find(t=>t.roleId===roleId);
    const at = current.findIndex(t=>t.roleId===roleId);
    if (at < 0) current.push(replacement); else current[at] = replacement;
    const ordered = ROLES.map(role=>current.find(t=>t.roleId===role)).filter(Boolean)
      .concat(current.filter(t=>t && !ROLES.includes(t.roleId)));
    const clean = GTS3.TrackModel.sanitize(ordered);
    if (!clean.ok) throw new TypeError(clean.error);
    S.v3tracks = clean.tracks;
    S.genVersion = 3;
    if (GTS3.dna && !S.dna) S.dna = GTS3.dna.sanitize(null, []);
    return { roleId, trackCount:S.v3tracks.length };
  }

  return Object.freeze({ ROLES, DEFAULT_LENGTH, build, apply, regenerateTrack });
})();
/* GTS V3 — composition coordonnée.
   GTS3.compose(S, {mode, role, salt}) -> {tracks, report, notes, ctxHash}   FONCTION PURE : n'écrit JAMAIS dans S.
   GTS3.applyCompose(S, res)           applique le résultat (à appeler APRÈS pushUndo côté interface).
   GTS3.run(S, opts)                   compose + applique (Gen individuel : incrémente S.gen comme V2).
   Modes :
     'all'          composition globale : pistes verrouillées = contexte fixe ; rôles de la grammaire générés dans l'ordre de priorité,
                    chacun coordonné avec les précédents ; pistes hors grammaire = générateurs V2 aux graines V2 (identiques à V2).
     'one'          régénère UNE piste (rôle) ; toutes les autres sont du contexte fixe (Mute inclus : une piste muette reste dans le contexte).
     'recoordinate' ne régénère rien : répare (réparations bornées) les pistes non verrouillées de la grammaire par rapport aux autres.
   Garanties : seule la cible est modifiée ; une piste Lock n'est JAMAIS modifiée par la coordination ; force 0 = aucune contrainte. */
GTS3.compose = function (S, opts) {
  const V = GTS3.v2, U = GTS3.util, R = GTS3.relations;
  opts = opts || {};
  const mode = opts.mode || 'all';
  if (!['all', 'one', 'recoordinate'].includes(mode)) throw new Error('compose : mode inconnu « ' + mode + ' »');
  const notes = [];
  const dna = GTS3.dna.sanitize(S.dna, notes);
  const G = Object.prototype.hasOwnProperty.call(GTS3.grammars, dna.grammar) ? GTS3.grammars[dna.grammar] : null;
  if (!G) throw new Error('compose : aucune grammaire enregistrée');
  const salt = opts.salt !== undefined ? (opts.salt | 0) : (mode === 'all' ? 0 : (S.gen | 0));
  const byId = {}; S.tracks.forEach(t => { byId[t.id] = t; });
  const out = {}, info = {}, ctx = {}, repairs = [];
  const copy = t => ({ len: t.len, steps: U.deep(t.steps) });
  const anchorSet = (role, len) => new Set(GTS3.anchorIndices(G, role, len));
  const budgetFor = steps => Math.max(2, Math.ceil(.15 * R.attacks(steps)));
  const fixedFor = role => { const o = {}; Object.keys(ctx).forEach(k => { if (k !== role) o[k] = ctx[k]; }); return o; };
  const lenNote = (t, len) => { if (t.len !== len && t.len !== 16) notes.push(t.name + ' : longueur ' + t.len + ' → ' + len + ' pas (la phrase de la grammaire est fixe ; verrouille la piste pour garder sa longueur).'); };
  const v2gen = (t, tag) => { const steps = V.genTrack(S, t, V.trackRng(S, t, salt)); out[t.id] = { len: t.len, steps, core: [] }; info[t.id] = { action: tag, len: t.len, attacks: R.attacks(steps) }; };

  if (mode === 'one') {
    const role = opts.role;
    if (!byId[role]) throw new Error('compose : piste inconnue « ' + role + ' »');
    G.roles.forEach(k => { if (k !== role && byId[k]) ctx[k] = copy(byId[k]); });
    if (G.roles.includes(role)) {
      const t = byId[role], len = G.len[role];
      lenNote(t, len);
      const w = R.weights(role, dna.relations, ctx, len, G);
      let steps = G.generate[role](dna, { len, dens: t.dens / 100 }, V.rng(GTS3.seed3(S, role, salt)), w);
      const rp = R.repair(role, { len, steps }, dna.relations, ctx, G, { budget: budgetFor(steps), protect: anchorSet(role, len), vel: 84 });
      steps = rp.steps; repairs.push(...rp.log);
      out[role] = { len, steps, core: GTS3.anchorIndices(G, role, len) };
      info[role] = { action: 'generated', len, attacks: R.attacks(steps) };
    } else v2gen(byId[role], 'v2');
    G.roles.forEach(k => { if (k !== role && byId[k]) info[k] = { action: byId[k].lock ? 'locked' : 'context', len: byId[k].len, attacks: R.attacks(byId[k].steps) }; });
  } else if (mode === 'all') {
    G.roles.forEach(k => { if (byId[k] && byId[k].lock) { ctx[k] = copy(byId[k]); info[k] = { action: 'locked', len: byId[k].len, attacks: R.attacks(byId[k].steps) }; } });
    G.roles.forEach(role => {
      const t = byId[role]; if (!t || t.lock) return;
      const len = G.len[role]; lenNote(t, len);
      const w = R.weights(role, dna.relations, fixedFor(role), len, G);
      let steps = G.generate[role](dna, { len, dens: t.dens / 100 }, V.rng(GTS3.seed3(S, role, salt)), w);
      const rp = R.repair(role, { len, steps }, dna.relations, fixedFor(role), G, { budget: budgetFor(steps), protect: anchorSet(role, len), vel: 84 });
      steps = rp.steps; repairs.push(...rp.log);
      ctx[role] = { len, steps };
      out[role] = { len, steps, core: GTS3.anchorIndices(G, role, len) };
      info[role] = { action: 'generated', len, attacks: R.attacks(steps) };
    });
    S.tracks.forEach(t => { if (!G.roles.includes(t.id) && !t.lock) v2gen(t, 'v2'); else if (!G.roles.includes(t.id)) info[t.id] = { action: 'locked', len: t.len, attacks: R.attacks(t.steps) }; });
  } else { // recoordinate
    G.roles.forEach(k => { if (byId[k]) ctx[k] = copy(byId[k]); });
    G.roles.forEach(role => {
      const t = byId[role]; if (!t) return;
      if (t.lock) { info[role] = { action: 'locked', len: t.len, attacks: R.attacks(t.steps) }; return; }
      const before = JSON.stringify(ctx[role].steps);
      const rp = R.repair(role, { len: t.len, steps: copy(t).steps }, dna.relations, fixedFor(role), G, { budget: budgetFor(t.steps), protect: anchorSet(role, t.len), vel: 84 });
      repairs.push(...rp.log);
      const changed = JSON.stringify(rp.steps) !== before;
      ctx[role] = { len: t.len, steps: rp.steps };
      if (changed) out[role] = { len: t.len, steps: rp.steps, core: (t.core || []).slice() };
      info[role] = { action: changed ? 'repaired' : 'unchanged', len: t.len, attacks: R.attacks(rp.steps) };
    });
  }
  /* Relations évaluées sur l'ÉTAT FINAL (sorties + pistes inchangées), y compris celles dont le rôle régénéré est la SOURCE. */
  const fin = {};
  G.roles.forEach(k => { if (out[k]) fin[k] = { len: out[k].len, steps: out[k].steps }; else if (byId[k]) fin[k] = { len: byId[k].len, steps: byId[k].steps }; });
  const report = { mode, grammar: dna.grammar, generatorVersion: GTS3.GENERATOR_VERSION, salt, roles: info,
    relations: R.report(dna.relations, fin, G, repairs), repairs, repairCount: repairs.length };
  const ctxHash = U.hash(JSON.stringify({ mode, role: opts.role || null, salt, seed: S.seed, dna, gv: GTS3.GENERATOR_VERSION,
    fixed: Object.keys(ctx).sort().map(k => [k, ctx[k].len, ctx[k].steps.map(s => (s.on ? 1 : 0) + ':' + s.v).join(',')]) }));
  report.ctxHash = ctxHash; report.notes = notes.slice();
  return { tracks: out, report, notes, ctxHash, dna };
};
GTS3.applyCompose = function (S, res) {
  S.genVersion = 3;
  S.dna = GTS3.util.deep(res.dna);
  S.tracks.forEach(t => {
    const o = res.tracks[t.id]; if (!o) return;
    t.len = o.len; t.steps = GTS3.util.deep(o.steps); t.core = (o.core || []).slice();
  });
  return res.report;
};
GTS3.run = function (S, opts) {
  opts = Object.assign({}, opts);
  if (opts.mode === 'one' && opts.salt === undefined) { S.gen = (S.gen | 0) + 1; opts.salt = S.gen; }
  const res = GTS3.compose(S, opts);
  GTS3.applyCompose(S, res);
  return res.report;
};
/* Analyse sans modification (affichage des relations dans l'interface). */
GTS3.analyze = function (S) {
  const notes = [], dna = GTS3.dna.sanitize(S.dna, notes), G = GTS3.grammars[dna.grammar], fin = {};
  S.tracks.forEach(t => { if (G.roles.includes(t.id)) fin[t.id] = { len: t.len, steps: t.steps }; });
  return { grammar: dna.grammar, relations: GTS3.relations.report(dna.relations, fin, G, []), notes };
};
/* Force d'une relation (interface) : renvoie un NOUVEAU dna. */
GTS3.setStrength = function (S, idx, strength) {
  const dna = GTS3.dna.sanitize(S.dna, []);
  if (dna.relations[idx]) dna.relations[idx].strength = GTS3.v2.clamp(+strength || 0, 0, 1);
  return dna;
};
/* GTS V3 — Control Change configurables et profils d'appareils.
   Une « mapping » relie une SOURCE (manuel, paramètre GTS, automation) à un CC d'un canal / port / appareil :
     {id,label,enabled,target:{type:'track'|'device',id},channel:null|1..16,port:null|nom,cc:0..127,min,max,invert,init:null|0..127,source}
     source : {kind:'manual'} | {kind:'dna',param:'energy'|'sync'|'fill'} | {kind:'lane',lane:{…}}
     lane   : {type:'steps',values:[0..1…],every:'step'|'bar'} | {type:'ramp',from,to,bars,mode:'loop'|'pingpong'} | {type:'random',base,amp,every:N barres}
   Les automations sont des fonctions PURES de la position (tick) et de la graine : même résultat en lecture, en évolution et en test.
   AUCUN profil d'appareil prédéfini : les numéros de CC de chaque machine ne sont pas inventés. L'utilisateur crée ses profils (ou utilise « MIDI learn »),
   ils sont stockés dans le projet et exportables. Les profils officiels vérifiés viendront APRÈS vérification de la documentation constructeur (docs/20). */
GTS3.cc = (function (V, U) {
  const SRC = ['manual', 'dna', 'lane'], DNA_PARAMS = ['energy', 'sync', 'fill'], LANES = ['steps', 'ramp', 'random'];
  const int = (x, d, a, b) => (Number.isFinite(+x) && x !== null && x !== '' && x !== undefined ? V.clamp(Math.round(+x), a, b) : d);
  const num01 = (x, d) => (Number.isFinite(+x) && x !== null && x !== '' ? V.clamp(+x, 0, 1) : d);
  const text = (x, d) => (typeof x === 'string' ? x.slice(0, 60) : d);

  function sanitizeLane(l) {
    if (!l || typeof l !== 'object' || !LANES.includes(l.type)) return { type: 'ramp', from: 0, to: 1, bars: 8, mode: 'loop' };
    if (l.type === 'steps') return { type: 'steps', values: (Array.isArray(l.values) ? l.values : [0]).slice(0, 64).map(x => num01(x, 0)), every: l.every === 'bar' ? 'bar' : 'step' };
    if (l.type === 'ramp') return { type: 'ramp', from: num01(l.from, 0), to: num01(l.to, 1), bars: int(l.bars, 8, 1, 256), mode: l.mode === 'pingpong' ? 'pingpong' : 'loop' };
    return { type: 'random', base: num01(l.base, .5), amp: num01(l.amp, .3), every: int(l.every, 1, 1, 64) };
  }
  function sanitizeMaps(raw, notes) {
    notes = notes || []; if (!Array.isArray(raw)) return [];
    const ids = new Set(), out = [];
    raw.slice(0, 64).forEach((m, i) => {
      if (!m || typeof m !== 'object' || Array.isArray(m)) { notes.push('CC : entrée n°' + (i + 1) + ' ignorée.'); return; }
      let id = text(m.id, '') || 'cc' + (i + 1); while (ids.has(id)) id += '_'; ids.add(id);
      const tg = m.target && typeof m.target === 'object' ? m.target : {};
      const target = { type: tg.type === 'device' ? 'device' : 'track', id: text(tg.id, tg.type === 'device' ? '' : 'acid') };
      if (target.type === 'track' && !V.trackIds().includes(target.id)) { notes.push('CC « ' + id + ' » : piste inconnue, remplacée par ACID.'); target.id = 'acid'; }
      const src = m.source && typeof m.source === 'object' && SRC.includes(m.source.kind) ? m.source : { kind: 'manual' };
      const source = { kind: src.kind };
      if (src.kind === 'dna') source.param = DNA_PARAMS.includes(src.param) ? src.param : 'energy';
      if (src.kind === 'lane') source.lane = sanitizeLane(src.lane);
      out.push({ id, label: text(m.label, id), enabled: m.enabled !== false, target, channel: m.channel === null || m.channel === undefined ? null : int(m.channel, 1, 1, 16),
        port: typeof m.port === 'string' && m.port.length <= 120 && m.port ? m.port : null, cc: int(m.cc, 74, 0, 127), min: int(m.min, 0, 0, 127), max: int(m.max, 127, 0, 127),
        invert: !!m.invert, init: m.init === null || m.init === undefined ? null : int(m.init, 0, 0, 127), source });
    });
    return out;
  }
  function sanitizeDevices(raw, notes) {
    notes = notes || []; if (!Array.isArray(raw)) return [];
    const ids = new Set(), out = [];
    raw.slice(0, 16).forEach((d, i) => {
      if (!d || typeof d !== 'object' || Array.isArray(d)) { notes.push('Appareil n°' + (i + 1) + ' ignoré.'); return; }
      let id = text(d.id, '') || 'dev' + (i + 1); while (ids.has(id)) id += '_'; ids.add(id);
      const ccs = (Array.isArray(d.ccs) ? d.ccs : []).slice(0, 128).filter(c => c && typeof c === 'object').map(c => ({ cc: int(c.cc, 0, 0, 127), name: text(c.name, 'CC'), min: int(c.min, 0, 0, 127), max: int(c.max, 127, 0, 127), def: c.def === null || c.def === undefined ? null : int(c.def, 0, 0, 127) }));
      out.push({ id, name: text(d.name, id), port: typeof d.port === 'string' && d.port.length <= 120 ? d.port : '', channel: int(d.channel, 1, 1, 16), note: text(d.note, ''), ccs });
    });
    return out;
  }
  const template = () => ({ id: 'nouvel-appareil', name: 'Nouvel appareil', port: '', channel: 1, note: 'Profil vide : renseigne les CC d\'après la documentation de TA machine ou avec MIDI learn.', ccs: [] });
  const exportDevice = d => JSON.stringify({ gtsDevice: 1, ...d }, null, 1);
  function importDevice(str) { let o; try { o = JSON.parse(str); } catch (e) { return { ok: false, error: 'JSON illisible' }; } if (!o || o.gtsDevice !== 1) return { ok: false, error: 'ce fichier n\'est pas un profil d\'appareil GTS' }; const notes = []; const d = sanitizeDevices([o], notes)[0]; return d ? { ok: true, device: d, notes } : { ok: false, error: 'profil invalide' }; }
  /* Génère les mappings d'un profil (un par CC déclaré) : à l'utilisateur de les activer. */
  function mapsFromDevice(dev) { return sanitizeMaps(dev.ccs.map((c, i) => ({ id: dev.id + '-cc' + c.cc, label: dev.name + ' · ' + c.name, enabled: false, target: { type: 'device', id: dev.id }, cc: c.cc, min: c.min, max: c.max, init: c.def, source: { kind: 'manual' } })), []); }

  /* ---- Valeurs et messages ---- */
  function scale(m, x) { x = V.clamp(+x || 0, 0, 1); if (m.invert) x = 1 - x; return V.clamp(Math.round(m.min + x * (m.max - m.min)), 0, 127); }
  function channelOf(m, S, conf) {
    if (m.channel) return m.channel;
    if (m.target.type === 'track') { const t = S.tracks.find(x => x.id === m.target.id); return t ? V.clamp(t.ch | 0, 1, 16) : 1; }
    const d = ((conf && conf.devices) || []).find(x => x.id === m.target.id); return d ? d.channel : 1;
  }
  function portOf(m, S, conf) {
    if (m.port) return m.port;
    if (m.target.type === 'device') { const d = ((conf && conf.devices) || []).find(x => x.id === m.target.id); return d && d.port ? d.port : null; }
    return (((conf && conf.routes) || {})[m.target.id] || {}).port || null;       // null = port par défaut de l'environnement
  }
  const message = (m, x, S, conf) => ({ port: portOf(m, S, conf), bytes: [0xB0 | (channelOf(m, S, conf) - 1), m.cc, scale(m, x)], mapId: m.id });
  function initMessages(maps, S, conf) { return maps.filter(m => m.enabled && m.init !== null).map(m => ({ port: portOf(m, S, conf), bytes: [0xB0 | (channelOf(m, S, conf) - 1), m.cc, V.clamp(m.init, 0, 127)], mapId: m.id })); }

  /* x ∈ [0,1] d'une lane à la position `bar` (mesures, fractionnaires : tick/16) */
  function laneValue(lane, bar, seed, id) {
    if (lane.type === 'steps') { const n = lane.values.length, pos = lane.every === 'bar' ? Math.floor(bar) : Math.floor(bar * 16); return lane.values[U.mod(pos, n)]; }
    if (lane.type === 'ramp') { const ph = U.mod(bar, lane.bars) / lane.bars, u = lane.mode === 'pingpong' ? (ph < .5 ? ph * 2 : 2 - ph * 2) : ph; return lane.from + (lane.to - lane.from) * u; }
    const e = Math.floor(bar / lane.every); return V.clamp(lane.base + lane.amp * (2 * V.hash01('cc/' + id, e, seed) - 1), 0, 1);
  }
  function valueOf(m, S, tick) {
    if (m.source.kind === 'dna') return S.dna ? V.clamp(+S.dna[m.source.param], 0, 1) : null;
    if (m.source.kind === 'lane') return laneValue(m.source.lane, tick / 16, S.seed, m.id);
    return null;
  }
  /* Événements d'automation à un pas : ne produit un message que si la valeur MIDI a changé (`last` = Map mapId -> dernière valeur envoyée). */
  function eventsForTick(maps, S, conf, tick, last) {
    const out = [];
    maps.forEach(m => {
      if (!m.enabled || m.source.kind === 'manual') return;
      const x = valueOf(m, S, tick); if (x === null) return;
      const msg = message(m, x, S, conf), v = msg.bytes[2];
      if (last.get(m.id) === v) return;
      last.set(m.id, v); out.push(msg);
    });
    return out;
  }
  /* MIDI learn : octets reçus -> {channel,cc,value} (CC uniquement) */
  function learn(bytes) { return bytes && (bytes[0] & 0xF0) === 0xB0 && bytes.length === 3 ? { channel: (bytes[0] & 15) + 1, cc: bytes[1], value: bytes[2] } : null; }
  return { sanitizeMaps, sanitizeDevices, sanitizeLane, template, exportDevice, importDevice, mapsFromDevice, scale, message, initMessages, laneValue, valueOf, eventsForTick, learn, channelOf, portOf };
})(GTS3.v2, GTS3.util);
/* GTS V3 — file d'envoi MIDI portable (multi-ports) et configuration MIDI du projet.
   AUCUNE dépendance au navigateur : les ports sont des ADAPTATEURS (voir ports.js) ; l'heure vient de `now()` fourni par l'environnement.
   Reprend le principe validé en v2.2 (B2) : messages gardés dans une file logicielle, envoyés seulement s'ils tombent dans l'horizon,
   avec leur horodatage exact ; registre des Note-On partis pour pouvoir fermer proprement à l'arrêt.
   STATUT : logique testée en SIMULATION (ports factices). Aucune validation sur matériel réel (voir docs/20, liste H). */
GTS3.midi = (function (V, U) {
  const PRIO = b => { const s = b[0]; if (s === 0xFC) return 0; if ((s & 0xF0) === 0x80 || ((s & 0xF0) === 0x90 && b[2] === 0)) return 1; if ((s & 0xF0) === 0xB0) return 2; if (s === 0xFA || s === 0xFB) return 3; if (s === 0xF8) return 4; return 5; };
  const isRealtime = b => b[0] >= 0xF8;
  const isSPP = b => b[0] === 0xF2;                         // dev.3 : Song Position Pointer (3 octets, système commun, pas temps réel)
  const isNoteOn = b => (b[0] & 0xF0) === 0x90 && b[2] > 0;
  const isNoteOff = b => (b[0] & 0xF0) === 0x80 || ((b[0] & 0xF0) === 0x90 && b[2] === 0);
  const validBytes = b => Array.isArray(b) && b.length >= 1 && b.length <= 3 && b.every(x => Number.isInteger(x) && x >= 0 && x <= 255) &&
    (b[0] >= 0xF8 ? b.length === 1 : (b[0] & 0x80) !== 0 && b.slice(1).every(x => x <= 127));

  function SendQueue(o) {
    this.now = o.now; this.horizon = o.horizonMs === undefined ? 60 : o.horizonMs;
    this.ports = new Map(); this.q = []; this.ledger = []; this.seq = 0;
    this.stats = { sent: 0, blocked: 0, deduped: 0, missing: 0, invalid: 0 };
  }
  SendQueue.prototype.setPort = function (name, out) { const bad = GTS3.ports.validate('midiOut', out); if (bad.length) throw new Error('port « ' + name + ' » invalide : ' + bad.join(', ')); this.ports.set(name, out); };
  SendQueue.prototype.removePort = function (name) { this.ports.delete(name); this.q = this.q.filter(m => m.port !== name); };
  SendQueue.prototype.push = function (port, bytes, ts, meta) {
    if (!validBytes(bytes)) { this.stats.invalid++; return false; }
    this.q.push({ port, bytes: bytes.slice(), ts, seq: this.seq++, meta: meta || null }); return true;
  };
  SendQueue.prototype.cancel = function (pred) { const n = this.q.length; this.q = this.q.filter(m => !pred(m)); return n - this.q.length; };
  SendQueue.prototype.pending = function () { return this.q.length; };
  /* pred (facultatif) : n'envoie que les messages qui le satisfont (ex. seulement le transport) ; les autres restent en file. */
  SendQueue.prototype.pump = function (pred) {
    const now = this.now(), lim = now + this.horizon, due = [], rest = [];
    for (const m of this.q) ((!pred || pred(m)) && m.ts <= lim ? due : rest).push(m);
    this.q = rest;
    due.sort((a, b) => a.ts - b.ts || PRIO(a.bytes) - PRIO(b.bytes) || a.seq - b.seq);
    const seen = new Set();
    for (const m of due) {
      const key = m.port + '|' + m.bytes.join(',') + '|' + m.ts;
      if (!isRealtime(m.bytes) && seen.has(key)) { this.stats.deduped++; continue; }      // même message, même port, même instant : envoi en double évité
      seen.add(key);
      const p = this.ports.get(m.port);
      if (!p) { this.stats.missing++; continue; }                                         // port absent : on n'envoie PAS ailleurs
      const c = p.caps || {};
      if (isRealtime(m.bytes) && !((m.bytes[0] === 0xF8 && c.clock) || (m.bytes[0] !== 0xF8 && c.transport))) { this.stats.blocked++; continue; }
      if ((m.bytes[0] & 0xF0) === 0xB0 && c.cc === false) { this.stats.blocked++; continue; }
      if (((m.bytes[0] & 0xF0) === 0x90 || (m.bytes[0] & 0xF0) === 0x80) && c.note === false) { this.stats.blocked++; continue; }
      p.send(m.bytes, m.ts); this.stats.sent++;
      if (isNoteOn(m.bytes)) this.ledger.push({ port: m.port, ch: m.bytes[0] & 15, note: m.bytes[1], on: m.ts, off: false });
      else if (isNoteOff(m.bytes)) { const l = this.ledger.find(x => !x.off && x.port === m.port && x.ch === (m.bytes[0] & 15) && x.note === m.bytes[1]); if (l) l.off = true; }
    }
    if (this.ledger.length > 512) this.ledger = this.ledger.filter(l => !l.off);
    return due.length;
  };
  /* Arrêt propre : file abandonnée ; Note-Off pour toute note sans Note-Off envoyé ; CC123 sur les 16 canaux des ports qui ont reçu des notes.
     Un Note-On déjà CONFIÉ au port avec un horodatage futur (≤ horizon) jouera quand même : son Note-Off est donc horodaté sur le même instant
     (note de durée nulle, comme la v2.2) ; un Note-Off immédiat partirait AVANT lui et la note resterait bloquée. CC123 : après la dernière de ces notes. */
  SendQueue.prototype.stopAll = function () {
    this.q = [];
    const now = this.now(), usedPorts = new Map();
    const send = (p, b, ts) => { if (ts !== undefined && ts > now) p.send(b, ts); else p.send(b); };
    this.ledger.forEach(l => {
      const p = this.ports.get(l.port), fut = l.on > now ? l.on : undefined;
      if (!usedPorts.has(l.port)) usedPorts.set(l.port, undefined);
      if (fut !== undefined && (usedPorts.get(l.port) === undefined || fut > usedPorts.get(l.port))) usedPorts.set(l.port, fut);
      if (!l.off) { if (p) send(p, [0x80 | l.ch, l.note, 0], fut); l.off = true; }
    });
    usedPorts.forEach((lastTs, n) => { const p = this.ports.get(n); if (p && (p.caps || {}).cc !== false) for (let c = 0; c < 16; c++) send(p, [0xB0 | c, 123, 0], lastTs); });
    this.ledger = [];
  };

  /* ---- Configuration MIDI du projet (S.v3midi), assainie ---- */
  const MODES = ['internal', 'master', 'slave'], LOSS = ['stop', 'freerun'];
  const str = (x, d) => (typeof x === 'string' && x.length && x.length <= 120 ? x : d);
  function sanitizeConf(raw, notes) {
    notes = notes || []; const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const sy = o.sync && typeof o.sync === 'object' ? o.sync : {};
    const sync = {
      mode: MODES.includes(sy.mode) ? sy.mode : 'internal',
      outputs: Array.isArray(sy.outputs) ? [...new Set(sy.outputs.filter(x => typeof x === 'string' && x.length && x.length <= 120))].slice(0, 16) : [],
      input: typeof sy.input === 'string' && sy.input.length <= 120 ? sy.input : '',
      lossPolicy: LOSS.includes(sy.lossPolicy) ? sy.lossPolicy : 'stop',
      lossMs: V.clamp(Math.round(+sy.lossMs) || 500, 100, 5000),
      leadMs: sy.leadMs === null || sy.leadMs === '' || sy.leadMs === undefined || !Number.isFinite(+sy.leadMs) ? 30 : V.clamp(Math.round(+sy.leadMs), 0, 100),   // avance (ms) donnée à l'audio pour un pas cadencé par l'horloge externe
      followTempo: sy.followTempo !== false, followTransport: sy.followTransport !== false,
      clockWhenStopped: !!sy.clockWhenStopped, autoStartOnClock: !!sy.autoStartOnClock,
    };
    if (sy.mode !== undefined && !MODES.includes(sy.mode)) notes.push('MIDI : mode de synchro « ' + String(sy.mode) + ' » inconnu, remplacé par « internal ».');
    const routes = {};
    if (o.routes && typeof o.routes === 'object') Object.keys(o.routes).forEach(id => { if (V.trackIds().includes(id) && o.routes[id] && typeof o.routes[id].port === 'string' && o.routes[id].port.length <= 120) routes[id] = { port: o.routes[id].port }; else notes.push('MIDI : route « ' + id + ' » ignorée.'); });
    return { v: 1, sync, routes, ccMaps: GTS3.cc ? GTS3.cc.sanitizeMaps(o.ccMaps, notes) : [], devices: GTS3.cc ? GTS3.cc.sanitizeDevices(o.devices, notes) : [] };
  }
  /* Avertissements de configuration (jamais bloquants) : boucle de synchro, ports absents, canaux partagés. */
  function warnings(conf, avail, S) {
    const w = [], sy = conf.sync, outs = (avail && avail.outputs) || [], ins = (avail && avail.inputs) || [];
    if (sy.mode === 'master' && !sy.outputs.length) w.push('Mode maître sans sortie choisie : aucune horloge ne sera envoyée.');
    if (sy.mode === 'slave' && !sy.input) w.push('Mode esclave sans entrée choisie : GTS ne suivra aucune horloge.');
    if (sy.mode === 'master' && sy.input) w.push('Mode maître : l\'entrée « ' + sy.input + ' » est ignorée pour l\'horloge (aucune boucle de synchro).');
    if (sy.mode === 'slave' && sy.outputs.length) w.push('Mode esclave : aucune horloge n\'est renvoyée sur les sorties (pas de MIDI Thru d\'horloge).');
    if (sy.mode === 'slave' && sy.input && sy.outputs.some(o => o === sy.input)) w.push('Une sortie porte le même nom que l\'entrée d\'horloge (« ' + sy.input + ' ») : risque de boucle si l\'appareil renvoie l\'horloge.');
    sy.outputs.forEach(o => { if (outs.length && !outs.includes(o)) w.push('Sortie de synchro « ' + o + ' » absente.'); });
    if (sy.mode === 'slave' && sy.input && ins.length && !ins.includes(sy.input)) w.push('Entrée d\'horloge « ' + sy.input + ' » absente.');
    Object.keys(conf.routes).forEach(id => { if (outs.length && !outs.includes(conf.routes[id].port)) w.push('Piste ' + id.toUpperCase() + ' : port « ' + conf.routes[id].port + ' » absent — ses notes ne sont envoyées nulle part.'); });
    if (S) { const g = {}; S.tracks.forEach(t => { const k = ((conf.routes[t.id] || {}).port || '(défaut)') + ' · canal ' + t.ch; (g[k] = g[k] || []).push(t); });
      Object.keys(g).forEach(k => { if (g[k].length > 1 && !g[k].every(t => t.type === 'drum')) w.push('Conflit : ' + g[k].map(t => t.name).join(' + ') + ' sur ' + k + ' (pistes mélodiques sur le même port et canal).'); }); }
    return w;
  }
  return { SendQueue, sanitizeConf, warnings, validBytes, isRealtime, isSPP, isNoteOn, isNoteOff, PRIO, MODES, LOSS };
})(GTS3.v2, GTS3.util);
/* GTS V3 — transport et synchronisation MIDI : MAÎTRE, ESCLAVE, contrôleur (anti-boucle).
   Octets temps réel : F8 horloge (24 par noire = 6 par pas de double-croche), FA Start, FB Continue, FC Stop.
   Portable (aucun DOM). Testé en SIMULATION : aucune garantie de comportement sur un appareil réel tant que les tests matériels
   (docs/20, liste H : H-SYNC-1…) ne sont pas faits. Les attentes de timing d'un appareil donné (premier F8 après Start, etc.) sont des hypothèses. */
GTS3.transport = (function (V, U) {
  const CLOCK = 0xF8, START = 0xFA, CONTINUE = 0xFB, STOP = 0xFC, SPP = 0xF2, PPQN = 24, PPS = 6;      // 6 impulsions par pas (16ᵉ)

  /* ---------- MAÎTRE : produit des messages horodatés dans une SendQueue, sur les ports choisis ---------- */
  function Master(o) { this.q = o.queue; this.ports = (o.ports || []).slice(); this.clockWhenStopped = !!o.clockWhenStopped; this.running = false; this.pulses = 0; this.lastStepEnd = null; }
  Master.prototype.setPorts = function (p) { this.ports = p.slice(); };
  Master.prototype._all = function (bytes, ts, meta) { this.ports.forEach(p => this.q.push(p, bytes, ts, meta)); };
  Master.prototype.start = function (ts) { this.running = true; this.pulses = 0; this._all([START], ts, { k: 'transport' }); };
  Master.prototype.continue = function (ts) { this.running = true; this._all([CONTINUE], ts, { k: 'transport' }); };
  Master.prototype.stop = function (ts) {
    this.running = false;
    this.q.cancel(m => m.meta && m.meta.k === 'clock' && this.ports.includes(m.port));          // les impulsions programmées mais non parties ne partiront pas
    this._all([STOP], ts, { k: 'transport' });
  };
  /* dev.3 (décision 3) : impulsion d'horloge émise À L'ARRÊT quand l'option clockWhenStopped est active (certaines boîtes à rythmes / arpégiateurs
     ont besoin d'une horloge permanente). Une seule impulsion par appel : l'interface cadence les appels (minuteur indépendant de la lecture). */
  Master.prototype.idle = function (tMs) { if (this.running || !this.clockWhenStopped) return 0; this._all([CLOCK], tMs, { k: 'clock', idle: true }); return 1; };
  Master.prototype.setClockWhenStopped = function (v) { this.clockWhenStopped = !!v; };
  /* Un pas démarre à tMs et dure stepMs : 6 impulsions réparties régulièrement (l'horloge ne suit PAS le swing : elle reste régulière). */
  Master.prototype.step = function (tMs, stepMs) {
    if (!this.running && !this.clockWhenStopped) return 0;
    for (let k = 0; k < PPS; k++) this._all([CLOCK], tMs + (k * stepMs) / PPS, { k: 'clock' });
    this.pulses += PPS; return PPS;
  };

  /* ---------- ESCLAVE : transforme des octets reçus (avec leur heure d'arrivée) en événements ----------
     Le transport (Start/Continue/Stop) et l'horloge (F8) sont deux flux indépendants :
       followTransport=false : on ignore Start/Stop/Continue (on peut suivre le tempo seul) ;
       followTempo (dev.3) : le tempo est TOUJOURS mesuré et annoncé (événement 'tempo') ; followTempo ne décide plus que de l'écriture du tempo du projet
                           par l'interface. Les durées et le swing se calculent sur le tempo mesuré (décision 4).
     Position (dev.3, décisions 1 et 5) : le compteur d'impulsions (pulse) et l'index de pas sont la POSITION. Start → 0 ; Song Position Pointer (F2, 14 bits,
     en « MIDI beats » = 6 impulsions = 1 pas) → position*6 ; Continue reprend à la position courante (celle du SPP reçu, sinon la dernière jouée).
     Retour d'horloge après perte (décision 2) : les impulsions manquantes sont estimées (round(durée de la coupure / intervalle) − 1) et ajoutées au
     compteur, la grille des pas reste alignée sur celle du maître.
     Événements : {type:'start'|'continue'|'stop'|'step'|'tempo'|'lost'|'recovered'|'spp', t, …}                                              */
  function Slave(o) {
    this.on = o.onEvent; this.lossMs = o.lossMs || 500; this.policy = o.policy || 'stop';
    this.followTempo = o.followTempo !== false; this.followTransport = o.followTransport !== false; this.autoStart = !!o.autoStartOnClock;
    this.running = false; this.pulse = 0; this.stepIndex = 0; this.last = null; this.iv = []; this.bpm = null; this.lost = false; this.clockCount = 0; this.ignored = 0;
    this.ivMs = null; this.lostLast = null; this.malformed = 0; this.missedTotal = 0;
  }
  Slave.prototype._emit = function (e) { this.on(e); };
  Slave.prototype.feed = function (bytes, t) {
    const s = bytes[0];
    if (s === CLOCK) {
      if (this.lost) {
        let missed = 0;
        if (this.running && this.ivMs && this.lostLast !== null) {                          // dev.3 : réaligne la grille sur celle du maître
          missed = Math.max(0, Math.round((t - this.lostLast) / this.ivMs) - 1);
          this.pulse += missed; this.stepIndex = Math.ceil(this.pulse / PPS); this.missedTotal += missed;
        }
        this.lost = false; this.last = null; this.iv = []; this.lostLast = null; this._emit({ type: 'recovered', t, missed });
      }
      this.clockCount++;
      if (this.last !== null) {
        const d = t - this.last;
        if (d > 0 && d < 1000) { this.iv.push(d); if (this.iv.length > PPQN) this.iv.shift(); }
        if (this.iv.length >= 4) { const sorted = this.iv.slice().sort((a, b) => a - b); this.ivMs = sorted[sorted.length >> 1]; }
        if (this.iv.length >= 12) {
          const sorted = this.iv.slice().sort((a, b) => a - b), med = sorted[sorted.length >> 1];
          const good = this.iv.filter(x => Math.abs(x - med) <= .3 * med);                   // rejette les intervalles aberrants (gigue de l'événement MIDI)
          const bpm = 60000 / ((good.reduce((a, b) => a + b, 0) / good.length) * PPQN);
          if (this.bpm === null || Math.abs(bpm - this.bpm) >= .5) { this.bpm = bpm; this._emit({ type: 'tempo', bpm: +bpm.toFixed(2), t }); }
        }
      }
      this.last = t;
      if (!this.running && this.autoStart && this.followTransport) { this.running = true; this.pulse = 0; this.stepIndex = 0; this._emit({ type: 'start', t, auto: true }); }
      if (this.running) {
        if (this.pulse % PPS === 0) { this._emit({ type: 'step', index: this.stepIndex, t }); this.stepIndex++; }
        this.pulse++;
      }
      return;
    }
    if (s === SPP) {                                                                           // Song Position Pointer : 3 octets, LSB puis MSB (7 bits chacun)
      if (bytes.length !== 3 || bytes[1] > 127 || bytes[2] > 127) { this.malformed++; return; }
      if (!this.followTransport) { this.ignored++; return; }
      const pos = (bytes[2] << 7) | bytes[1];
      this.pulse = pos * PPS; this.stepIndex = pos; this._emit({ type: 'spp', pos, t });
      return;
    }
    if (s === START || s === CONTINUE || s === STOP) {
      if (!this.followTransport) { this.ignored++; return; }
      if (s !== STOP) { this.last = null; this.iv = []; }                                  // dev.3 : l'horloge a pu s'arrêter pendant le Stop : l'ancienne dernière impulsion ne doit pas déclencher une « perte » dès le Continue/Start
      if (s === START) { this.running = true; this.pulse = 0; this.stepIndex = 0; this._emit({ type: 'start', t }); }
      else if (s === CONTINUE) { this.running = true; this._emit({ type: 'continue', t, pos: this.stepIndex }); }
      else { if (this.running) { this.running = false; this._emit({ type: 'stop', t }); } }
    }
  };
  /* À appeler régulièrement (ex. 100 ms) : détecte la perte d'horloge. Ne se déclenche que si l'horloge a déjà été reçue ET que le transport tourne. */
  Slave.prototype.check = function (now) {
    if (this.last === null || this.lost || !this.running) return;
    if (now - this.last > this.lossMs) { this.lost = true; this.lostLast = this.last; this._emit({ type: 'lost', t: now, policy: this.policy }); if (this.policy === 'stop') { this.running = false; this._emit({ type: 'stop', t: now, reason: 'perte d\'horloge' }); } }
  };

  /* ---------- CONTRÔLEUR : un seul mode à la fois (interne / maître / esclave) = pas de conflit de maître ni de boucle ---------- */
  function Controller(o) { this.mode = 'internal'; this.master = o.master; this.makeSlave = o.makeSlave; this.slave = null; this.log = []; this.ignoredRealtime = 0; }
  Controller.prototype.setMode = function (mode, conf) {
    if (!GTS3.midi.MODES.includes(mode)) throw new Error('mode de synchro inconnu : ' + mode);
    if (this.mode === 'master' && mode !== 'master' && this.master.running) this.master.stop(this.master.q.now());   // quitter le mode maître arrête proprement le transport émis
    this.mode = mode;
    this.slave = mode === 'slave' ? this.makeSlave(conf) : null;
    if (mode === 'master') this.master.setPorts(conf.outputs);
    if (mode !== 'master') this.master.setPorts([]);                                  // en interne ou esclave : AUCUN message temps réel émis
  };
  /* Octets reçus : seul le mode esclave les traite. En mode maître ou interne, l'horloge entrante est comptée et IGNORÉE (anti-boucle). */
  Controller.prototype.onInput = function (bytes, t) {
    if (!GTS3.midi.isRealtime(bytes) && !GTS3.midi.isSPP(bytes)) return;                       // dev.3 : le Song Position Pointer (F2) est transmis à l'esclave
    if (this.mode !== 'slave') { this.ignoredRealtime++; return; }
    this.slave.feed(bytes, t);
  };
  return { Master, Slave, Controller, CLOCK, START, CONTINUE, STOP, SPP, PPQN, PPS };
})(GTS3.v2, GTS3.util);
/* ---------- GTS V3 : GHI — noyau d'intelligence harmonique géométrique (PUR) ----------
   Fichier NOUVEAU. Aucune dépendance : ni S, ni DOM, ni audio, ni MIDI, ni transport. Reçoit des paramètres et des questions, rend des hauteurs.
   ORIGINES : AUTEUR (Áureo Puerta Carreño, livre 1) : numérotation en horloge, cycles d'intervalle k (gammes mères), miroir quartes/quintes, majeur/mineur en miroir ;
   STANDARD : Tonnetz, transformations P/L/R (Riemann), plus court chemin entre triades, cycle des quintes ;
   GTS EXPÉRIMENTAL : comportements STABLE/TENSION/TRANSFORM/EXPLORE, fonction de coût de resolve(), poids, coordonnées 3D du tore (visualisation du Tonnetz standard,
   NON présentée comme formalisation démontrée du modèle original). */
GTS3.GHI = (() => {const mod=(x,n=12)=>((x%n)+n)%n,NAMES=['do','do♯','ré','ré♯','mi','fa','fa♯','sol','sol♯','la','la♯','si'],clock=p=>p===0?12:p,gcd=(a,b)=>b?gcd(b,a%b):a;
const SCALES={majeure:[0,2,4,5,7,9,11],mineure:[0,2,3,5,7,8,10],dorien:[0,2,3,5,7,9,10],phrygien:[0,1,3,5,7,8,10],lydien:[0,2,4,6,7,9,11],mixolydien:[0,2,4,5,7,9,10],locrien:[0,1,3,5,6,8,10],'mineure harm.':[0,2,3,5,7,8,11],'phrygien dom.':[0,1,4,5,7,8,10],'tons entiers':[0,2,4,6,8,10],diminuée:[0,2,3,5,6,8,9,11],'pentat. mineure':[0,3,5,7,10],chromatique:[0,1,2,3,4,5,6,7,8,9,10,11],acidcore:[0,1,3,5,6,7,8,10]};
const cycle=k=>{const n=12/gcd(12,mod(k)||12),o=[];for(let i=0;i<n;i++)o.push(mod(i*k));return o};
const triad=(r,q)=>q==='M'?[mod(r),mod(r+4),mod(r+7)]:[mod(r),mod(r+3),mod(r+7)];
const PLR={P:(r,q)=>[r,q==='M'?'m':'M'],L:(r,q)=>q==='M'?[mod(r+4),'m']:[mod(r+8),'M'],R:(r,q)=>q==='M'?[mod(r+9),'m']:[mod(r+3),'M']};
const mirrorSet=(s,n)=>s.map(p=>mod(n-p)),own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),scaleSet=(r,name)=>SCALES[own(SCALES,name)?name:'majeure'].map(i=>mod(r+i));
const relative=(r,name)=>name==='majeure'?[mod(r+9),'mineure']:name==='mineure'?[mod(r+3),'majeure']:[r,name];
const f5=p=>mod(7*p),fdist=(a,b)=>{const d=mod(f5(b)-f5(a));return Math.min(d,12-d)};
const tkey=(r,q)=>q+r;function tdist(a,b){const A=tkey(...a),B=tkey(...b);if(A===B)return 0;const seen={[A]:0};let fr=[a];while(fr.length){const nx=[];for(const t of fr)for(const m of 'PLR'){const u=PLR[m](...t),k=tkey(...u);if(!(k in seen)){seen[k]=seen[tkey(...t)]+1;if(k===B)return seen[k];nx.push(u)}}fr=nx}return -1}
const torus=p=>{const a=f5(p);return{u:(a/4)%1,v:a/12}};
const rng=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pick=(r,items)=>{let tot=0;for(const i of items)tot+=i[1];let x=r()*tot;for(const i of items){x-=i[1];if(x<=0)return i[0]}return items[0][0]};
/* état harmonique : {root,scale,chord:[r,q]} ; une mesure = 16 pas */
/* Pondération par distance : plus un candidat est proche de la distance visée (croissante avec l'énergie), plus il a de poids. Tonnetz (triades) et quintes (régions) mesurés depuis l'accord/la tonique de DÉPART (home). */
const near=(cs,f,tgt)=>cs.map(c=>[c,1/(1+Math.pow(f(c)-tgt,2))]);
function nextRegion(st,beh,r,en){let{root,scale,chord}=st,ev='';const home=st.home||st.chord;
 if(beh==='STABLE'){const deg=pick(r,[[0,4],[5,2],[7,2],[9,1]]);chord=[mod(root+deg),(MINQ.test(scale)||(scale==='majeure'&&deg===9))?'m':'M'];ev='degré '+deg}
 else if(beh==='TENSION'){const cs=[[root,MINQ.test(scale)?'m':'M'],[mod(root+7),'M'],[mod(root+6),'m'],[mod(root+1),'M']];chord=pick(r,near(cs,c=>tdist(home,c),.5+3*en));ev='tension d='+tdist(home,chord)}
 else if(beh==='TRANSFORM'){const m=pick(r,near(['P','L','R'],m=>tdist(home,PLR[m](...chord)),1+3*en));chord=PLR[m](...chord);ev=m+' d='+tdist(home,chord);root=chord[0];scale=chord[1]==='M'?'majeure':'mineure'}
 else{const mv=pick(r,near([['f+',mod(root+7)],['f-',mod(root+5)],['f2',mod(root+2)],['mir',root],['exo',root]],c=>fdist(home[0],c[1]),1+4*en).map(([c,w])=>[c[0],w*(c[0]==='mir'?1+en:c[0]==='exo'?.05+.8*en:1)]));ev=mv;
  if(mv==='f+')root=mod(root+7);else if(mv==='f-')root=mod(root+5);else if(mv==='f2')root=mod(root+2);
  else if(mv==='mir'){[root,scale]=relative(root,scale==='majeure'||scale==='mineure'?scale:'majeure')}
  else scale=pick(r,[['phrygien dom.',1],['tons entiers',1],['diminuée',1],['lydien',1],['dorien',1]]);
  chord=[root,MINQ.test(scale)?'m':'M'];ev+=' qd='+fdist(home[0],root)}
 return{root,scale,chord,ev,home}}
function bar(st,beh,r,en,steps=16){const nx=nextRegion(st,beh,r,en),sc=scaleSet(nx.root,nx.scale),ch=triad(...nx.chord),out=[];
 const tens=[mod(nx.root+6),mod(nx.root+1),mod(nx.root+11)];let last=40+nx.root%12;if(last>52)last-=12;
 for(let i=0;i<steps;i++){const strong=i%4===0,on=strong||r()<.35+.55*en;if(!on){out.push({on:false});continue}
  const items=[];for(let m=34;m<=55;m++){const p=mod(m);let w=0;if(ch.includes(p))w=3;else if(sc.includes(p))w=1.5;else if(beh==='TENSION'||beh==='EXPLORE')w=(tens.includes(p)?.9:.3)*(.3+en);if(!w)continue;w*=1/(1+Math.abs(m-last)/4);items.push([m,w])}
  const m=pick(r,items);out.push({on:true,note:m,pc:mod(m),acc:strong?r()<.55:r()<.15,slide:Math.abs(m-last)<=2&&r()<.35,out:!sc.includes(mod(m))&&!ch.includes(mod(m))});last=m}
 return{...nx,steps:out,scaleSet:sc,chordSet:ch}}
function selfTest(){const T=[],t=(n,c)=>T.push([n,!!c]);
 t('12 classes → 12 positions de tore distinctes',new Set([...Array(12).keys()].map(p=>{const q=torus(p);return q.u.toFixed(3)+','+q.v.toFixed(3)})).size===12);
 t('cycle 5 (quartes) = cycle 7 (quintes) parcouru à l\'envers',JSON.stringify(cycle(5))===JSON.stringify([0,...cycle(7).slice(1).reverse()]));
 t('cycles : 1→12 notes, 2→6, 3→4, 4→3, 6→2',[1,2,3,4,6].map(k=>cycle(k).length).join()==='12,6,4,3,2');
 t('mi majeur (4,8,11) et do♯ mineur (1,4,8) liés par R',(()=>{const r=PLR.R(4,'M');return r[0]===1&&r[1]==='m'})());
 t('mi majeur et do♯ mineur : mêmes 7 notes (relative)',(()=>{const a=scaleSet(4,'majeure').sort((x,y)=>x-y),[r,n]=relative(4,'majeure'),b=scaleSet(r,n).sort((x,y)=>x-y);return a.join()===b.join()})());
 t('P, L, R sont des involutions (24 triades)',[...Array(12).keys()].every(r=>['M','m'].every(q=>'PLR'.split('').every(m=>{const u=PLR[m](r,q),v=PLR[m](...u);return v[0]===r&&v[1]===q}))));
 t('miroir d\'ensemble : involution et do majeur → do mineur (axe 7)',mirrorSet(mirrorSet([0,4,7],7),7).join()==='0,4,7'&&mirrorSet([0,4,7],7).sort((a,b)=>a-b).join()==='0,3,7');
 t('Tonnetz : diamètre du graphe des 24 triades = 5, do M→do m = 1',(()=>{let mx=0;for(let r=0;r<12;r++)for(const q of 'Mm')for(let r2=0;r2<12;r2++)for(const q2 of 'Mm')mx=Math.max(mx,tdist([r,q],[r2,q2]));return mx===5&&tdist([0,'M'],[0,'m'])===1})());
 t('distance de quintes do→sol = 1, do→fa♯ = 6',fdist(0,7)===1&&fdist(0,6)===6);
 t('tierce majeure = déplacement pur le long du tube (u constant)',[...Array(12).keys()].every(p=>Math.abs(torus(p).u-torus(mod(p+4)).u)<1e-9));
 const r=rng(1);let okS=true,okT=true;for(let k=0;k<200;k++){const b=bar({root:mod(k),scale:'mineure',chord:[0,'m']},'STABLE',r,.6);for(const s of b.steps)if(s.on&&s.out)okS=false}
 t('STABLE : 100 % des notes dans la gamme ou l\'accord (200 mesures)',okS);
 let outT=0,tot=0;const r2=rng(2);for(let k=0;k<200;k++){const b=bar({root:0,scale:'mineure',chord:[0,'m']},'TENSION',r2,.9);for(const s of b.steps)if(s.on){tot++;if(s.out)outT++}}
 t('TENSION : des notes hors gamme apparaissent ('+(100*outT/tot).toFixed(1)+' %)',outT/tot>.02&&outT/tot<.5);
 const a1=bar({root:0,scale:'majeure',chord:[0,'M']},'EXPLORE',rng(9),.7),a2=bar({root:0,scale:'majeure',chord:[0,'M']},'EXPLORE',rng(9),.7);
 t('déterminisme : même graine → même mesure',JSON.stringify(a1)===JSON.stringify(a2));
 t('EXPLORE s\'éloigne de la tonique initiale en 64 mesures',(()=>{let st={root:0,scale:'majeure',chord:[0,'M']},r=rng(5),mx=0;for(let i=0;i<64;i++){const b=bar(st,'EXPLORE',r,.8);st={root:b.root,scale:b.scale,chord:b.chord};mx=Math.max(mx,fdist(0,b.root))}return mx>=2})());
 return T}

/* ---- Intégration GTS : progression harmonique (pure, mémoïsée) et re-harmonisation d'une note ---- */
const MEMO=new Map(),MINQ=/mineure|phrygien|dorien|locrien|harm|acidcore/;
function prog(P,seed,bar,memo){const key=JSON.stringify([P,seed]);let a=memo.get(key);const an=P.anchor;if(!a){if(memo.size>24)memo.clear();const c0=an?an.chord:[P.root,MINQ.test(P.scale)?'m':'M'];a=[{root:an?an.root:P.root,scale:an?an.scale:P.scale,chord:c0,home:an?an.home:c0,ev:an?'ancré':'init'}];memo.set(key,a)}
 const bpc=P.bpc||1,b0=an?an.bar:0;while(a.length<=bar){const i=a.length,prev=a[i-1];if(i<=b0||(i-b0)%bpc){a.push(prev);continue}const n=nextRegion(prev,P.beh,rng(seed*7919+i*104729),P.en);n.home=prev.home;a.push(n)}return a}
function makeContext(memo){return function(P,seed,bar){const a=prog(P,seed,bar+1,memo),c=a[bar],n=a[bar+1];return{root:c.root,scale:c.scale,chord:c.chord.slice(),ev:c.ev,home:c.home.slice(),scaleSet:scaleSet(c.root,c.scale),chordSet:triad(...c.chord),next:triad(...n.chord),nextChord:n.chord.slice(),beh:P.beh,en:P.en,dist:tdist(c.home,c.chord),fifths:fdist(c.home[0],c.root)}}}
const context=makeContext(MEMO);
function createContext(){const memo=new Map(),reader=makeContext(memo);let disposed=false;const read=(P,seed,bar)=>{if(disposed)throw new Error('GHI context disposed');return reader(P,seed,bar)};return Object.freeze({context:read,clear:()=>{if(!disposed)memo.clear()},dispose:()=>{if(!disposed){memo.clear();disposed=true}},get size(){return memo.size},get disposed(){return disposed}})}
/* Immutable host snapshot: no V2 state, UI, transport or event-array reference crosses this boundary. */
function hash01(label,index,seed){
 let h=((seed>>>0)^2166136261)>>>0,s=String(label)+'|'+String(index);
 for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)>>>0;
 h^=h>>>16;h=Math.imul(h,0x7feb352d)>>>0;h^=h>>>15;h=Math.imul(h,0x846ca68b)>>>0;h^=h>>>16;
 return(h>>>0)/4294967296;
}
function createFilterContext(snapshot={}){
 const x=snapshot&&typeof snapshot==='object'?snapshot:{};
 const seed=Number.isFinite(+x.seed)?(+x.seed>>>0):0;
 const root=Number.isFinite(+x.root)?mod(Math.trunc(+x.root)):0;
 const scale=own(SCALES,x.scale)?x.scale:'majeure';
 const locks=x.locks&&typeof x.locks==='object'?x.locks:{};
 const instrumentId=typeof x.instrumentId==='string'&&x.instrumentId?x.instrumentId:null;
 const trackId=typeof x.trackId==='string'&&x.trackId?x.trackId:null;
 const hash=typeof x.hash01==='function'?x.hash01:hash01;
 return Object.freeze({seed,root,scale,locks:Object.freeze({acid:!!locks.acid,lead:!!locks.lead}),instrumentId,trackId,hash01:hash});
}
function resolve(ctx,q){let best=q.pitch,bc=1e9;const pos=q.tick%16,strong=q.strong||q.accent,beh=ctx.beh,en=ctx.en,col=beh==='TENSION'||beh==='EXPLORE';
 for(let m=q.pitch-6;m<=q.pitch+6;m++){if(m<0||m>127)continue;const pc=mod(m),inC=ctx.chordSet.includes(pc),inS=ctx.scaleSet.includes(pc);let c=Math.abs(m-q.pitch)*.9;
  if(strong)c+=inC?-.8:2.2;if(!inS)c+=col?3.4-2.6*en*q.rnd('t',m):6;
  if(pos>=13){if(ctx.next.includes(pc))c-=1.1;if(beh==='TENSION'&&pc===mod(ctx.nextChord[0]-1))c-=.9}
  if(pos<=1&&inC)c-=.5;c+=.35*q.rnd('j',m);if(c<bc){bc=c;best=m}}return best}
return{own,NAMES,SCALES,clock,mod,cycle,triad,PLR,mirrorSet,scaleSet,relative,fdist,tdist,torus,rng,bar,selfTest,context,createContext,createFilterContext,resolve,nextRegion}})();
/* ---------- GTS V3 : GHI — schéma de configuration pur ---------- 
   Aucun état d'instance, aucun DOM, aucun patch de tickEvents, aucun accès au cache harmonique.
   Partagé par la factory, la sérialisation et l'interface ; les filtres/runtime restent des objets séparés. */
GTS3.GHIConfig = (() => {
  const own = GTS3.GHI.own, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const DEF = Object.freeze({ on: false, beh: 'STABLE', amount: 60, root: null, structure: null, bpc: 1, lockToo: false, acid: true, lead: true });
  const copyAnchor = a => a && typeof a === 'object'
    ? { bar: a.bar, root: a.root, scale: a.scale, chord: Array.isArray(a.chord) ? a.chord.slice() : [], home: Array.isArray(a.home) ? a.home.slice() : [] }
    : null;
  const copy = c => Object.assign({}, c, { anchor: copyAnchor(c.anchor) });
  const sane = c => {
    const o = Object.assign({}, DEF, c || {});
    o.on = !!o.on;
    if (!['STABLE', 'TENSION', 'TRANSFORM', 'EXPLORE'].includes(o.beh)) o.beh = 'STABLE';
    o.amount = clamp(+o.amount || 0, 0, 100);
    o.bpc = [1, 2, 4].includes(+o.bpc) ? +o.bpc : 1;
    o.root = (o.root == null || o.root === '') ? null : (((+o.root | 0) % 12) + 12) % 12;
    o.structure = typeof o.structure === 'string' && own(GTS3.GHI.SCALES, o.structure) ? o.structure : null;
    const a = o.anchor; o.anchor = null;
    if (a && typeof a === 'object' && Number.isInteger(a.bar) && a.bar >= 0 && own(GTS3.GHI.SCALES, a.scale) &&
        Number.isInteger(a.root) && Array.isArray(a.chord) && Array.isArray(a.home) &&
        ['M', 'm'].includes(a.chord[1]) && ['M', 'm'].includes(a.home[1])) {
      o.anchor = {
        bar: a.bar, root: ((a.root % 12) + 12) % 12, scale: a.scale,
        chord: [((a.chord[0] | 0) % 12 + 12) % 12, a.chord[1]],
        home: [((a.home[0] | 0) % 12 + 12) % 12, a.home[1]]
      };
    }
    o.lockToo = !!o.lockToo; o.acid = o.acid !== false; o.lead = o.lead !== false;
    return o;
  };
  return Object.freeze({ DEF, copy, copyAnchor, sane });
})();
/* GTS V3 - fichiers projet : lecture / ecriture / export compatible V2.
   - Format V3 : S avec v:3, genVersion:3, dna:{.}, v3:{app,generator,format}. Un V2.2 REFUSE explicitement ce fichier (v ? {1,2}) :
     il ne le charge pas en perdant le DNA sans le dire.
   - Sauvegarde automatique interne : passe par le MEME canon que l'export (toProject -> sanitizeProject).
   - Export compatible V2 : copie sans dna / genVersion / v3 / v3midi / v3ghi / v3tracks / v3instances, v:2 - lisible par V2.2 sans note.
   - P0/P1 : S.v3instances (descripteurs d'instances d'instruments) est valide par GTS3.InstanceModel et lie a S.v3tracks
     (v3tracks[].instrumentId === instanceId). Les noeuds audio et voix ne sont JAMAIS serialises. */
function gtsInstanceSchema() { return GTS3.synth && GTS3.synth.BYID ? GTS3.synth.BYID : null; }
GTS3.toProject = function (S) {
  const o = GTS3.util.deep(S);
  if (S.v3midi) o.v3midi = GTS3.midi.sanitizeConf(S.v3midi, []);
  if (S.v3ghi) o.v3ghi = GTS3.GHIConfig.sane(S.v3ghi);
  let tracksForBind = null;
  if (S.v3tracks !== undefined) {
    const tracks = GTS3.TrackModel.sanitize(S.v3tracks);
    if (!tracks.ok) throw new TypeError(tracks.error);
    o.v3tracks = tracks.tracks; tracksForBind = tracks.tracks;
  }
  if (S.v3instances !== undefined) {
    if (!GTS3.InstanceModel) throw new TypeError('GTS3.InstanceModel indisponible');
    const ir = GTS3.InstanceModel.sanitize(S.v3instances, { paramSchema: gtsInstanceSchema() });
    if (!ir.ok) throw new TypeError(ir.error);
    if (tracksForBind !== null) {
      const bd = GTS3.InstanceModel.bind(ir.instances, tracksForBind);
      if (!bd.ok) throw new TypeError(bd.error);
    }
    o.v3instances = ir.instances;
  }
  if (S.genVersion === 3) {
    o.v = 3; o.genVersion = 3;
    o.dna = GTS3.dna.sanitize(S.dna, []);
    o.v3 = { app: GTS3.APP_VERSION, generator: GTS3.GENERATOR_VERSION, format: GTS3.PROJECT_FORMAT };
  } else if (S.dna || S.v3midi || S.v3ghi || S.v3tracks !== undefined || S.v3instances !== undefined) { // mode V2 avec DNA / reglages V3 dormants : le retour V2 -> V3 reste sans perte
    o.genVersion = 2; if (S.dna) o.dna = GTS3.dna.sanitize(S.dna, []);
  }
  return o;
};
/* Canon unique de persistance : Project State -> toProject() -> Storage/Export -> sanitizeProject() -> Hydration -> Runtime.
   Serialisation stable (cles triees) : le meme projet produit exactement les memes octets, quel que soit l'ordre d'insertion. */
GTS3.canonicalProjectJSON = function (S) {
  const stable = x => {
    if (Array.isArray(x)) return '[' + x.map(stable).join(',') + ']';
    if (x && typeof x === 'object') return '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + stable(x[k])).join(',') + '}';
    return JSON.stringify(x);
  };
  return stable(GTS3.toProject(S));
};
GTS3.exportV2 = function (S) {
  const o = GTS3.util.deep(S);
  delete o.genVersion; delete o.dna; delete o.v3; delete o.v3midi; delete o.v3ghi; delete o.v3tracks; delete o.v3instances; o.v = 2;
  return o;
};
/* sanitizeProject(o) -> {ok, error, state, notes, isV3}  - enveloppe de sanitizeState V2 (qui reste inchangee). */
GTS3.sanitizeProject = function (o) {
  const V = GTS3.v2;
  if (!o || typeof o !== 'object' || Array.isArray(o)) return { ok: false, error: 'le fichier n\'est pas un projet', notes: [] };
  const wantsV3 = o.v === 3 || o.genVersion === 3;
  if (typeof o.v === 'number' && o.v > GTS3.PROJECT_FORMAT) return { ok: false, error: 'format de projet v' + o.v + ' inconnu (cette version lit jusqu\'a v' + GTS3.PROJECT_FORMAT + ')', notes: [] };
  if (o.genVersion !== undefined && o.genVersion !== 2 && o.genVersion !== 3) return { ok: false, error: 'genVersion ' + JSON.stringify(o.genVersion) + ' inconnue', notes: [] };
  const readInstances = (raw, state, notes) => {
    if (!GTS3.InstanceModel) return { ok: false, error: 'GTS3.InstanceModel indisponible' };
    const ir = GTS3.InstanceModel.sanitize(raw, { paramSchema: gtsInstanceSchema() });
    if (!ir.ok) return { ok: false, error: ir.error };
    const bd = GTS3.InstanceModel.bind(ir.instances, Array.isArray(state.v3tracks) ? state.v3tracks : []);
    if (!bd.ok) return { ok: false, error: bd.error };
    state.v3instances = ir.instances;
    notes.push(...(ir.notes || []), ...(bd.notes || []));
    return { ok: true };
  };
  if (!wantsV3) {
    if ((o.genVersion === undefined || o.genVersion === 2) &&
        (o.dna !== undefined || o.v3midi !== undefined || o.v3ghi !== undefined || o.v3tracks !== undefined || o.v3instances !== undefined)) {
      const c = GTS3.util.deep(o), dna = c.dna, mc = c.v3midi, gc = c.v3ghi, tm = c.v3tracks, ins = c.v3instances;
      delete c.dna; delete c.genVersion; delete c.v3midi; delete c.v3ghi; delete c.v3tracks; delete c.v3instances;
      const r = V.sanitizeState(c); if (!r.ok) return r;
      if (o.genVersion === 2) r.state.genVersion = 2;
      if (dna !== undefined) r.state.dna = GTS3.dna.sanitize(dna, r.notes);
      if (mc !== undefined) r.state.v3midi = GTS3.midi.sanitizeConf(mc, r.notes);
      if (gc !== undefined) r.state.v3ghi = GTS3.GHIConfig.sane(gc);
      if (tm !== undefined) {
        const tr = GTS3.TrackModel.sanitize(tm);
        if (!tr.ok) return { ok: false, error: tr.error, notes: r.notes };
        r.state.v3tracks = tr.tracks; r.notes.push(...tr.notes);
      }
      if (ins !== undefined) {
        const ir = readInstances(ins, r.state, r.notes);
        if (!ir.ok) return { ok: false, error: ir.error, notes: r.notes };
      }
      r.isV3 = false; return r;
    }
    const r = V.sanitizeState(o); r.isV3 = false; return r;
  }
  const copy = GTS3.util.deep(o), dna = copy.dna, mconf = copy.v3midi, ghc = copy.v3ghi, tm = copy.v3tracks, ins = copy.v3instances;
  delete copy.dna; delete copy.genVersion; delete copy.v3; delete copy.v3midi; delete copy.v3ghi; delete copy.v3tracks; delete copy.v3instances;
  copy.v = 2;
  const r = V.sanitizeState(copy);
  if (!r.ok) return r;
  const notes = r.notes.slice();
  if (dna === undefined) notes.push('DNA absent : prereglage de la grammaire applique.');
  r.state.dna = GTS3.dna.sanitize(dna, notes);
  if (mconf !== undefined) r.state.v3midi = GTS3.midi.sanitizeConf(mconf, notes);
  if (ghc !== undefined) r.state.v3ghi = GTS3.GHIConfig.sane(ghc);
  if (tm !== undefined) {
    const tr = GTS3.TrackModel.sanitize(tm);
    if (!tr.ok) return { ok: false, error: tr.error, notes };
    r.state.v3tracks = tr.tracks; notes.push(...tr.notes);
  }
  if (ins !== undefined) {
    const ir = readInstances(ins, r.state, notes);
    if (!ir.ok) return { ok: false, error: ir.error, notes };
  }
  r.state.genVersion = 3;
  r.notes = notes; r.isV3 = true;
  return r;
};
/* GTS V3 — PORTS : contrats entre le moteur (portable) et son environnement (navigateur, plugin, application native).
   Le moteur ne connaît ni Web MIDI, ni Web Audio, ni une API de plugin : il ne parle qu'à ces contrats.
   Chaque environnement fournit ses ADAPTATEURS ; les capacités ne sont PAS supposées identiques
   (ex. un plugin peut ne pas pouvoir émettre d'horloge MIDI vers un port matériel ; un navigateur ne reçoit pas toujours l'horloge).
   Les adaptateurs déclarent donc `caps` (capacités réelles) et le moteur/l'interface s'y adaptent.

   midiOut  : { id, name, caps:{clock,transport,cc,note}, send(bytes:number[], atMs?:number) }
   midiIn   : { id, name, caps:{clock,transport,cc,note}, onMessage(cb:(bytes:number[], atMs:number)=>void) -> unsubscribe }
   clock    : { now() -> ms monotone }
   storage  : { get(key)->string|null, set(key,string) }                                                                       */
GTS3.ports = (function () {
  const KINDS = {
    midiOut: ['id', 'name', 'caps', 'send'],
    midiIn: ['id', 'name', 'caps', 'onMessage'],
    clock: ['now'],
    storage: ['get', 'set'],
  };
  const CAPS = ['clock', 'transport', 'cc', 'note'];
  /* validate(kind, impl) -> [] si conforme, sinon liste de problèmes. */
  function validate(kind, impl) {
    const need = KINDS[kind];
    if (!need) return ['type de port inconnu : ' + kind];
    const bad = [];
    if (!impl || typeof impl !== 'object') return ['adaptateur absent'];
    need.forEach(k => { if (impl[k] === undefined) bad.push('membre manquant : ' + k); });
    ['send', 'onMessage', 'now', 'get', 'set'].forEach(k => { if (need.includes(k) && impl[k] !== undefined && typeof impl[k] !== 'function') bad.push(k + ' doit être une fonction'); });
    if (need.includes('caps') && impl.caps) CAPS.forEach(c => { if (typeof impl.caps[c] !== 'boolean') bad.push('caps.' + c + ' doit être un booléen (déclarer la capacité réelle)'); });
    return bad;
  }
  /* Adaptateur de simulation (tests) : enregistre les messages ; AUCUNE valeur matérielle. */
  function mockOut(id, caps) {
    const sent = [];
    return { id, name: 'MOCK ' + id, caps: Object.assign({ clock: true, transport: true, cc: true, note: true }, caps || {}), sent, send(bytes, atMs) { sent.push({ bytes: bytes.slice(), atMs: atMs === undefined ? null : atMs }); } };
  }
  return { KINDS, CAPS, validate, mockOut };
})();
/* ---------- GTS V3 : GHI — fabrique de filtres d'événements ---------- 
   Chaque filtre possède configuration, cache harmonique et cycle de vie privés.
   API portable : filterWithContext(FilterContext, evs, tk), ctxAtContext(FilterContext, tk), rebaseContext(FilterContext, tk).
   API legacy : filter(S, evs, tk), ctxAt(S, tk), rebase(S, tk) traduisent l'état V2 via contextFromState().
   Le chemin portable ne lit ni S, ni GTS3.v2, ni DOM, ni transport. */

GTS3.createGhiFilter = (initial) => {
  const C = GTS3.GHIConfig, DEF = C.DEF;
  const runtime = GTS3.GHI.createContext();
  let cfg = C.copy(DEF), disposed = false;
  const sane = C.sane;
  const assertActive = () => { if (disposed) throw new Error('GHI filter disposed'); };

  const nameOf = intervals => {
    const s = Array.isArray(intervals) ? intervals.join() : '';
    for (const k in GTS3.GHI.SCALES) if (GTS3.GHI.SCALES[k].join() === s) return k;
    return Array.isArray(intervals) && intervals[2] === 3 ? 'mineure' : 'majeure';
  };

  const paramsFromContext = (fc, c) => ({
    beh: c.beh, en: c.amount / 100,
    root: c.root == null ? fc.root : c.root,
    scale: c.structure || fc.scale,
    bpc: c.bpc,
    anchor: c.anchor ? C.copyAnchor(c.anchor) : undefined
  });

  /* The only V2 bridge: convert project state into a detached, immutable FilterContext. */
  const contextFromState = S => {
    const tracks = Array.isArray(S.tracks) ? S.tracks : [];
    return GTS3.GHI.createFilterContext({
      seed: S.seed,
      root: S.root,
      scale: nameOf(GTS3.v2.scales()[S.scale] || [0, 2, 4, 5, 7, 9, 11]),
      locks: {
        acid: !!(tracks.find(t => t.id === 'acid') || {}).lock,
        lead: !!(tracks.find(t => t.id === 'lead') || {}).lock
      },
      hash01: GTS3.v2.hash01
    });
  };

  const params = (S, c) => paramsFromContext(contextFromState(S), c);
  const ctxAtContext = (fc, tk, c = cfg) => {
    assertActive();
    return runtime.context(paramsFromContext(fc, c), fc.seed, Math.floor(tk / 16));
  };
  const ctxAt = (S, tk, c = cfg) => ctxAtContext(contextFromState(S), tk, c);

  function filterWithContext(fc, evs, tk, c = cfg) {
    assertActive();
    if (!c.on || c.amount <= 0 || !evs.length) return evs;
    if (!fc || !Number.isInteger(fc.seed) || typeof fc.hash01 !== 'function' ||
        !GTS3.GHI.own(GTS3.GHI.SCALES, fc.scale) || !fc.locks) {
      throw new TypeError('Invalid GHI FilterContext');
    }
    const P = paramsFromContext(fc, c), h = fc.hash01, ctx = runtime.context(P, fc.seed, Math.floor(tk / 16));
    let changed = false;
    const out = evs.map(e => {
      if (!((e.id === 'acid' && c.acid) || (e.id === 'lead' && c.lead))) return e;
      if (fc.instrumentId && e.instrumentId !== fc.instrumentId) return e;
      if (fc.trackId && e.trackId !== fc.trackId) return e;
      if (fc.locks[e.id] && !c.lockToo) return e;
      if (h('ghisel' + e.id, tk, fc.seed) * 100 >= c.amount) return e;
      const mk = (pitch, tick) => GTS3.GHI.resolve(
        tick === tk ? ctx : runtime.context(P, fc.seed, Math.floor(tick / 16)),
        {
          pitch, tick, strong: tick % 4 === 0, accent: !!e.acc,
          rnd: (group, midi) => h('ghi' + group + e.id + midi, tick, fc.seed)
        }
      );
      const result = Object.assign({}, e, { note: mk(e.note, tk) });
      if (e.prev != null && tk > 0) result.prev = mk(e.prev, tk - 1);
      if (result.note !== e.note || result.prev !== e.prev) changed = true;
      return result;
    });
    return changed ? out : evs;
  }

  function filter(S, evs, tk, c = cfg) {
    assertActive();
    if (!c.on || c.amount <= 0 || !evs.length) return evs;
    return filterWithContext(contextFromState(S), evs, tk, c);
  }

  const rawTick = (...a) => (GTS3._rawTick || tickEvents)(...a);
  function compare(S, bars = 8, c = cfg) {
    assertActive();
    const on = Object.assign({}, c, { on: true });
    let melodic = 0, changed = 0, rhythmSame = true, samples = [];
    for (let tk = 0; tk < bars * 16; tk++) {
      const raw = rawTick(S, null, null, tk), filtered = filter(S, raw, tk, on);
      raw.forEach((e, i) => {
        const g = filtered[i];
        if (e.id !== 'acid' && e.id !== 'lead') return;
        melodic++;
        if (g.note !== e.note) {
          changed++;
          if (samples.length < 6) samples.push({ tick: tk, id: e.id, off: e.note, on: g.note });
        }
        for (const k of ['id', 'ch', 'vel', 'dur', 'acc', 'slideIn', 't']) if (e[k] !== g[k]) rhythmSame = false;
      });
    }
    return { bars, melodic, changed, pct: melodic ? Math.round(1000 * changed / melodic) / 10 : 0, rhythmSame, samples };
  }

  const rebaseContext = (fc, tk) => {
    assertActive();
    if (!cfg.on) { cfg.anchor = null; return; }
    const x = ctxAtContext(fc, tk, cfg);
    cfg.anchor = { bar: Math.floor(tk / 16), root: x.root, scale: x.scale, chord: x.chord.slice(), home: x.home.slice() };
  };
  const rebase = (S, tk) => rebaseContext(contextFromState(S), tk);

  if (initial) cfg = sane(Object.assign({}, cfg, initial));
  const dispose = () => { if (!disposed) { runtime.dispose(); disposed = true; } };
  return {
    DEF,
    get: () => C.copy(cfg),
    set: c => { assertActive(); cfg = sane(Object.assign({}, cfg, c)); return C.copy(cfg); },
    replace: c => { assertActive(); cfg = sane(c); return C.copy(cfg); },
    rebase, rebaseContext,
    clearAnchor: () => { assertActive(); cfg.anchor = null; },
    disable: () => { assertActive(); cfg.on = false; },
    sane, filter, filterWithContext, compare, ctxAt, ctxAtContext, params,
    clearCache: () => { assertActive(); runtime.clear(); },
    dispose, get cacheSize() { return runtime.size; }, get disposed() { return disposed; }
  };
};

;if(typeof globalThis!=="undefined"){globalThis.GTS3=GTS3;}
