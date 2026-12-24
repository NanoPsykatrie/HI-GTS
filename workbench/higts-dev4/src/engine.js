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
