#!/usr/bin/env node
'use strict';
const { load } = require('./load.js');
const { GTS3 } = load();
let pass=0,fail=0;
const ok=(v,s)=>{if(v){pass++;console.log('ok   ',s);}else{fail++;console.error('FAIL ',s);}};
const throws=(fn,re)=>{try{fn();return false;}catch(e){return !re||re.test(String(e.message));}};
const registry=GTS3.createInstrumentRegistry();
const calls=[], panic=[], dispose=[];
const engine={
  VOICE_IDS:['kick','snare','hat','tom'], out:{},
  trigger:(e,t,d)=>{calls.push({e,t,d});return true;},
  allNotesOff:t=>panic.push(t),
  dispose:t=>dispose.push(t)
};
const kit=GTS3.createDrumKitFactory({kitId:'kit-A',registry,ac:{},createEngine:()=>engine});
const bindings=[
  kit.bindTrack({trackId:'track-kick',instrumentId:'inst-kick',roleId:'kick'}),
  kit.bindTrack({trackId:'track-clap',instrumentId:'inst-clap',roleId:'clap'}),
  kit.bindTrack({trackId:'track-hat',instrumentId:'inst-hat',roleId:'hat'}),
  kit.bindTrack({trackId:'track-perc',instrumentId:'inst-perc',roleId:'perc'})
];
ok(kit.trackCount===4&&registry.size===4&&kit.listBindings().length===4,'un kit unique possède quatre bindings de piste distincts');
const events=bindings.map((b,i)=>({id:b.roleId,roleId:b.roleId,trackId:b.trackId,instrumentId:b.instrumentId,vel:90+i,note:60+i}));
events.forEach((e,i)=>registry.dispatchAudio(e,1+i*.1,.125));
ok(calls.length===4&&calls.map(x=>x.e.voiceId).join(',')==='kick,snare,hat,tom','dispatch exact et adaptation kick/clap/hat/perc vers les voix du kit');
ok(calls[1].e.trackId==='track-clap'&&calls[1].e.instrumentId==='inst-clap'&&calls[1].e.note===61,'l’adaptateur conserve identité, hauteur et données source');
ok(throws(()=>kit.bindTrack({trackId:'track-kick',instrumentId:'inst-other',roleId:'kick'}),/already bound/),'une piste ne peut pas être liée deux fois');
ok(throws(()=>kit.bindTrack({trackId:'track-x',instrumentId:'inst-x',roleId:'lead'}),/unsupported/),'un rôle non batterie est refusé');
ok(kit.unbindTrack('track-kick',2)&&kit.trackCount===3&&dispose.length===0&&panic.length===0,'retirer une piste ne panique ni ne détruit le kit partagé');
ok(!registry.dispatchAudio(events[0],2,.125).routed&&registry.dispatchAudio(events[1],2,.125).routed,'le binding retiré est bloqué et les autres pistes continuent');
kit.dispose(3);kit.dispose(3);
ok(kit.disposed&&kit.trackCount===0&&dispose.length===1&&panic.length===1,'dispose du kit partagé est idempotent et exécuté une seule fois');
ok(throws(()=>kit.bindTrack({trackId:'x',instrumentId:'x',roleId:'kick'}),/disposed/),'aucun nouveau binding après dispose');
const registry2=GTS3.createInstrumentRegistry();
let disposed2=0;
const kit2=GTS3.createDrumKitFactory({registry:registry2,createEngine:()=>({VOICE_IDS:['kick','snare','hat','tom'],trigger(){},allNotesOff(){},dispose(){disposed2++;}})});
kit2.bindTrack({trackId:'only',instrumentId:'only-inst',roleId:'kick'});
kit2.unbindTrack('only',4);
ok(kit2.disposed&&disposed2===1&&registry2.size===0,'le dernier unbind détruit le moteur exactement une fois');
console.log('Résumé DrumKitFactory : '+pass+' réussite(s), '+fail+' échec(s)');
if(fail)process.exit(1);
