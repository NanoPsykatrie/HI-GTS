#!/usr/bin/env node
'use strict';
const {load}=require('./load.js');
const {GTS3}=load();
const assert=(v,m)=>{if(!v)throw new Error('FAIL '+m);console.log('ok   '+m);};
function parseSMF(data){
  const u=data instanceof Uint8Array?data:Uint8Array.from(data), text=(a,b)=>String.fromCharCode(...u.slice(a,b));
  assert(text(0,4)==='MThd','signature MThd');
  const view=new DataView(u.buffer,u.byteOffset,u.byteLength);
  assert(view.getUint16(8)===1,'format SMF type 1');
  const trackCount=view.getUint16(10), ppq=view.getUint16(12);
  let p=14; const tracks=[];
  function readVLQ(buf,state){let n=0,b;do{b=buf[state.p++];n=(n<<7)|(b&127);}while(b&128);return n;}
  for(let t=0;t<trackCount;t++){
    assert(text(p,p+4)==='MTrk','track chunk '+(t+1));
    const len=view.getUint32(p+4);p+=8;const end=p+len,events=[];let tick=0;
    while(p<end){
      tick+=readVLQ(u,{get p(){return p;},set p(v){p=v;}});
      let status=u[p++];
      if(status===0xff){const type=u[p++],state={p};const n=readVLQ(u,state);p=state.p;const payload=u.slice(p,p+n);p+=n;events.push({tick,type,payload});if(type===0x2f)break;}
      else {const kind=status&0xf0,channel=status&15,n=(kind===0xc0||kind===0xd0)?1:2;const a=u[p++],b=n===2?u[p++]:0;events.push({tick,kind,channel,a,b});}
    }
    tracks.push(events);p=end;
  }
  return {trackCount,ppq,tracks};
}
const P=GTS3.ProjectModel.createProjectV3({namespace:'smf-check'});P.bpm=167;
P.v3tracks.forEach((t,i)=>{t.pattern.steps[0].on=true;t.pattern.steps[0].note=36+i;t.pattern.steps[0].velocity=100;});
P.v3tracks[11].pattern.steps[0].notes=[60,64,67];
P.v3tracks[12].pattern.steps[0].notes=[62,65,69,72];
const parsed=parseSMF(GTS3.Midi13SMF.exportSMF(P,{bars:1}));
assert(parsed.trackCount===14,'1 piste tempo + 13 pistes instruments');
assert(parsed.ppq===480,'résolution PPQ 480');
assert(parsed.tracks.slice(1).every(t=>t.some(e=>e.type===0x03)),'les 13 pistes portent un nom');
for(let i=0;i<13;i++){
  const ev=parsed.tracks[i+1].filter(e=>e.kind===0x90&&e.b>0);
  assert(ev.length===(i===11?3:i===12?4:1),'rôle '+P.v3tracks[i].roleId+' exporté sur sa propre piste');
  assert(ev.every(e=>e.channel===i),'canal MIDI '+(i+1)+' correctement adressé');
}
for(let i=1;i<14;i++){
  const ev=parsed.tracks[i].filter(e=>e.kind===0x90||e.kind===0x80);
  assert(ev.filter(e=>e.kind===0x90&&e.b>0).length===ev.filter(e=>e.kind===0x80).length,'Note-Off appariés piste '+i);
}
const Q=GTS3.ProjectModel.createProjectV3({namespace:'smf-loop'});Q.v3tracks[0].pattern.length=4;Q.v3tracks[0].pattern.steps=Q.v3tracks[0].pattern.steps.slice(0,4);Q.v3tracks[0].pattern.steps[0].on=true;
Q.v3tracks[1].pattern.length=8;Q.v3tracks[1].pattern.steps=Q.v3tracks[1].pattern.steps.slice(0,8);Q.v3tracks[1].pattern.steps[0].on=true;
const loops=parseSMF(GTS3.Midi13SMF.exportSMF(Q,{bars:4}));
const k=loops.tracks[1].filter(e=>e.kind===0x90&&e.b>0).length;
const b=loops.tracks[2].filter(e=>e.kind===0x90&&e.b>0).length;
assert(k===16&&b===8,'export respecte les boucles indépendantes des patterns de longueurs 4 et 8');
let rejected=false;try{GTS3.Midi13SMF.exportSMF({v:3},{bars:1});}catch(e){rejected=true;}
assert(rejected,'export refuse un projet non canonique');
console.log('Résumé MIDI13 SMF : PASS');
