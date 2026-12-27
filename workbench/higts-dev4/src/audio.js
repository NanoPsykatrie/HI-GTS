/* ---------- Écoute : synthés Web Audio + scheduler + sortie MIDI ---------- */
let ac=null,bus=null,previewMaster=null,noiseBuf=null,dlySend=null,dlNode=null;
const fx={cut:.5,res:.55,dly:.25,vol:.8};
let midiOut=null,internal=true,playing=false,tick=0,nextT=0,timer=null,uiDirty=false;
const pq=[];
const hz=m=>440*Math.pow(2,(m-69)/12);

function initAudio(){
  if(ac)return ac;
  ac=new(window.AudioContext||window.webkitAudioContext)();
  const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=6;comp.attack.value=.003;comp.release.value=.12;
  const sh=ac.createWaveShaper(),c=new Float32Array(1024);for(let i=0;i<1024;i++)c[i]=Math.tanh((i/512-1)*1.8);sh.curve=c;
  bus=ac.createGain();bus.gain.value=1;bus.connect(sh);sh.connect(comp);
  previewMaster=ac.createGain();previewMaster.gain.value=fx.vol;comp.connect(previewMaster);previewMaster.connect(ac.destination);
  noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
  const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  dlNode=ac.createDelay(2);const fb=ac.createGain();fb.gain.value=.45;dlNode.connect(fb);fb.connect(dlNode);
  dlySend=ac.createGain();dlySend.gain.value=fx.dly;dlySend.connect(dlNode);dlNode.connect(bus);
  syncFx();return ac;
}
function syncFx(){
  if(!ac)return;
  previewMaster.gain.value=fx.vol;dlySend.gain.value=fx.dly;
  dlNode.delayTime.setTargetAtTime(Math.min(1.9,3*stepSec(S.bpm)),ac.currentTime,.05);
  /* Les macros d'écoute pilotent aussi le moteur GTS et les instances Dual Acid. */
  if (typeof i5ApplyPreviewFx === 'function') i5ApplyPreviewFx();
  if (typeof v3DualApplyPreviewFx === 'function') v3DualApplyPreviewFx();
}
const nz=(t,d)=>{const s=ac.createBufferSource();s.buffer=noiseBuf;s.loop=true;s.start(t,Math.random());s.stop(t+d);return s;};
function filt(type,f,q){const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;if(q)b.Q.value=q;return b;}
function gn(){return ac.createGain();}

function vKick(t,v){
  const o=ac.createOscillator(),g=gn();o.frequency.setValueAtTime(190,t);o.frequency.exponentialRampToValueAtTime(48,t+.14);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.42);o.connect(g);g.connect(bus);o.start(t);o.stop(t+.45);
  const c=nz(t,.02),cg=gn(),cf=filt('highpass',2500);cg.gain.setValueAtTime(v*.25,t);cg.gain.exponentialRampToValueAtTime(.001,t+.02);
  c.connect(cf);cf.connect(cg);cg.connect(bus);
}
function vClap(t,v){
  const f=filt('bandpass',1500,.8),g=gn();f.connect(g);g.connect(bus);nz(t,.3).connect(f);
  g.gain.setValueAtTime(.0001,t);
  [0,.011].forEach(o=>{g.gain.setValueAtTime(v*.9,t+o);g.gain.exponentialRampToValueAtTime(.08*v,t+o+.009);});
  g.gain.setValueAtTime(v*.9,t+.022);g.gain.exponentialRampToValueAtTime(.001,t+.2);
}
function vHat(t,v,open){
  const f=filt('highpass',7500),g=gn();g.gain.setValueAtTime(v*.5,t);g.gain.exponentialRampToValueAtTime(.001,t+(open?.25:.045));
  nz(t,open?.3:.06).connect(f);f.connect(g);g.connect(bus);
}
const PF=[900,150,210,320];
function vPerc(t,v,k){
  const o=ac.createOscillator(),g=gn(),f=PF[k%4];o.type=k?'triangle':'square';
  o.frequency.setValueAtTime(f*1.6,t);o.frequency.exponentialRampToValueAtTime(f,t+.05);
  g.gain.setValueAtTime(v*.5,t);g.gain.exponentialRampToValueAtTime(.001,t+(k?.22:.06));o.connect(g);g.connect(bus);o.start(t);o.stop(t+.25);
}
function vAcid(t,midi,vel,acc,dur,from){
  const o=ac.createOscillator();o.type='sawtooth';
  if(from!=null){o.frequency.setValueAtTime(hz(from),t);o.frequency.exponentialRampToValueAtTime(hz(midi),t+.06);}else o.frequency.setValueAtTime(hz(midi),t);
  const lp=filt('lowpass',400,2+fx.res*16),base=120+fx.cut*900,peak=base+(acc?3600:2000)*(.4+fx.cut);
  lp.frequency.setValueAtTime(from!=null?base*1.6:peak,t);lp.frequency.exponentialRampToValueAtTime(base,t+(acc?.3:.2));
  const g=gn(),lv=(acc?.5:.32)*vel/127*1.1;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(lv,t+.004);
  g.gain.setValueAtTime(lv,t+Math.max(.006,dur-.012));g.gain.linearRampToValueAtTime(.0001,t+dur+.012);
  o.connect(lp);lp.connect(g);g.connect(bus);o.start(t);o.stop(t+dur+.03);
}
function vLead(t,midi,vel,dur){
  const lp=filt('lowpass',1800,3),g=gn(),lv=.16*vel/127;
  [-7,7].forEach(dt=>{const o=ac.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(hz(midi),t);o.detune.value=dt;o.connect(lp);o.start(t);o.stop(t+dur+.12);});
  lp.frequency.setValueAtTime(3200,t);lp.frequency.exponentialRampToValueAtTime(900,t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(lv,t+.01);g.gain.setValueAtTime(lv,t+Math.max(.012,dur-.02));g.gain.linearRampToValueAtTime(.0001,t+dur+.08);
  lp.connect(g);g.connect(bus);g.connect(dlySend);
}
function voice(e,when,sd){
  if(!internal||!ac)return;
  const v=e.vel/127;
  if(e.id==='kick')vKick(when,v);else if(e.id==='clap')vClap(when,v);
  else if(e.id==='hat')vHat(when,v,e.n===1);else if(e.id==='perc')vPerc(when,v,e.n);
  else if(e.id==='acid')vAcid(when,e.note,e.vel,e.acc,e.dur*sd,e.slideIn?e.prev:null);
  else vLead(when,e.note,e.vel,e.dur*sd);
}
/* v2.1 : Program Change + CC de chaque piste (canal de la piste), au démarrage ou à la demande */
function midiInit(){if(!midiOut)return 0;let n=0;S.tracks.forEach(t=>initMsgs(t).forEach(b=>{midiOut.send(b);n++;}));return n;}
/* ---------- v2.2 (B2) : file MIDI logicielle, horizon d'envoi et arrêt propre ----------
   v2.1 envoyait Note-On ET Note-Off immédiatement avec des horodatages futurs (jusqu'à 120 ms + durée de note) : à l'arrêt, ces messages
   restaient dans la file du navigateur / de l'interface et le seul remède (CC123) ne les rattrapait pas (notes qui sonnent après Stop).
   v2.2 : les messages restent dans une file LOGICIELLE (midiQ) ; une pompe, appelée par le timer existant (25 ms), n'envoie que ceux dont
   l'heure tombe dans les MIDI_HORIZON_MS prochaines millisecondes, TOUJOURS avec leur horodatage exact (le timing nominal ne change pas).
   Un registre (midiLedger) mémorise ce qui a réellement été envoyé pour pouvoir le fermer à l'arrêt.
   Limites assumées (voir docs/14) : un Note-On déjà confié au navigateur dans l'horizon peut encore être joué après Stop (il est alors suivi d'un
   Note-Off de même horodatage, donc de durée nulle) ; clear() (Web MIDI) n'existe pas partout et vide TOUT le port : à utiliser avec une sortie dédiée.
   Constante PROVISOIRE (D2) : à comparer sur matériel (30 / 60 / 90 / 120 ms). Un horizon plus court = arrêt plus net mais moins de marge si l'onglet est ralenti. */
const MIDI_HORIZON_MS=60;
let midiQ=[],midiLedger=[],midiSeq=0,midiLastTs=0;
function midiSend(e,when,sd){
  if(!midiOut||!ac)return;
  const ms=performance.now()+(when-ac.currentTime)*1000,off=ms+e.dur*sd*1000;
  const c=clamp(e.ch|0,1,16)-1,nt=clamp(e.note|0,0,127),vl=clamp(e.vel|0,1,127);   // bornes de sécurité (B4) : aucun effet sur un état valide
  const led={ch:c,note:nt,on:ms,off,onSent:false,offSent:false};
  midiLedger.push(led);
  midiQ.push({ts:ms,k:1,data:[0x90|c,nt,vl],led,seq:midiSeq++},{ts:off,k:0,data:[0x80|c,nt,0],led,seq:midiSeq++});
}
function midiPump(){
  if(!midiOut||!midiQ.length)return;
  const now=performance.now(),lim=now+MIDI_HORIZON_MS,due=[],rest=[];
  for(const m of midiQ)(m.ts<=lim?due:rest).push(m);
  midiQ=rest;
  due.sort((a,b)=>a.ts-b.ts||a.k-b.k||a.seq-b.seq);          // à horodatage égal : Note-Off avant Note-On, puis ordre d'appel
  for(const m of due){midiOut.send(m.data,m.ts);if(m.k)m.led.onSent=true;else m.led.offSent=true;if(m.ts>midiLastTs)midiLastTs=m.ts;}
  if(midiLedger.length>256)midiLedger=midiLedger.filter(l=>!(l.offSent&&l.off<now-250));
}
/* Arrêt : (1) la file logicielle est abandonnée (ce qui n'est jamais parti ne partira pas) ; (2) clear() si l'API existe ;
   (3) un Note-Off pour toute note dont le Note-On est parti et dont le Note-Off n'est pas déjà passé : horodaté sur le Note-On s'il est encore futur
   (il sera joué juste après lui, durée nulle) et sans clear(), immédiat sinon ; (4) CC123 sur les 16 canaux (comme en v2.1). */
function midiStopAll(){
  const out=midiOut,q=midiQ;midiQ=[];
  if(!out){midiLedger=[];return;}
  const now=performance.now();let cleared=false;
  if(typeof out.clear==='function'){try{out.clear();cleared=true;}catch(e){}}
  const seen=new Set();
  for(const l of midiLedger){
    if(!l.onSent||(l.offSent&&l.off<=now))continue;
    const ts=(!cleared&&l.on>now)?l.on:0,key=l.ch+':'+l.note+':'+ts;
    if(seen.has(key))continue;seen.add(key);
    out.send([0x80|l.ch,l.note,0],ts);
  }
  for(let c=0;c<16;c++)out.send([0xB0|c,123,0]);
  midiLedger=[];
}
/* v2 : l'état d'évolution PS est créé à chaque Lecture (copie des pistes ; S n'est jamais modifié) et les
   événements viennent de tickEvents(), la MÊME fonction que l'export : ce qu'on entend = ce qu'on exporte. */
let PS={P:null,B:null};
function viewTracks(){return playing&&PS.P?PS.P.tracks:S.tracks;}
function scheduleTick(tk,t0){
  const sd=stepSec(S.bpm),when=t0+swingOff(S,tk)*sd;
  tickEvents(S,PS.P,PS.B,tk).forEach(e=>{voice(e,when,sd);midiSend(e,when,sd);});
  if(PS.P&&tk>0&&tk%16===0)uiDirty=true;
}
function sched(){
  while(nextT<ac.currentTime+.12){
    scheduleTick(tick,nextT);pq.push({t:nextT,tick});
    nextT+=stepSec(S.bpm);tick++;
  }
}
function startPlay(){
  initAudio();ac.resume();syncFx();
  midiInit();PS=playState(S);tick=0;nextT=ac.currentTime+.06;pq.length=0;playing=true;
  if(midiLastTs){const last=ac.currentTime+(midiLastTs-performance.now())/1000+.005;if(last>nextT)nextT=last;}   // v2.2 (B2) : après un arrêt, ne rien programmer avant le dernier horodatage déjà confié au port
  timer=setInterval(()=>{sched();midiPump();},25);
}
function stopPlay(){
  playing=false;clearInterval(timer);pq.length=0;PS={P:null,B:null};uiDirty=true;
  midiStopAll();
}
