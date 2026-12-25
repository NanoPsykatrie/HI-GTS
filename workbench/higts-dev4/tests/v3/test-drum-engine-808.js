#!/usr/bin/env node
'use strict';
const { load } = require('./load.js');
const { GTS3 } = load();
let pass=0,fail=0;
const ok=(v,s)=>{if(v){pass++;console.log('ok   ',s);}else{fail++;console.error('FAIL ',s);}};
function audioParam(v=0){return {value:v,setValueAtTime(x){this.value=x;},linearRampToValueAtTime(x){this.value=x;},exponentialRampToValueAtTime(x){this.value=x;},setTargetAtTime(x){this.value=x;},cancelScheduledValues(){}};}
function node(){return {connections:[],gain:audioParam(1),frequency:audioParam(440),Q:audioParam(1),type:'',connect(x){this.connections.push(x);return x;},disconnect(){this.connections=[];},start(){this.started=true;},stop(){this.stopped=true;if(this.onended)this.onended();}};}
const ac={currentTime:0,sampleRate:44100,created:{gain:0,osc:0,filter:0,buffer:0,source:0},
 createGain(){this.created.gain++;return node();},
 createOscillator(){this.created.osc++;return node();},
 createBiquadFilter(){this.created.filter++;return node();},
 createBuffer(ch,len,rate){this.created.buffer++;const data=new Float32Array(len);return {getChannelData(){return data;}};},
 createBufferSource(){this.created.source++;const n=node();n.loop=false;return n;}
};
const kit=GTS3.createDrumEngine808(ac);
ok(kit.engineId==='drum-808-v1'&&kit.out&&kit.voiceOut.kick&&kit.voiceOut.snare&&kit.voiceOut.hat&&kit.voiceOut.tom,'création du moteur et sorties par voix');
ok(kit.VOICE_IDS.join(',')==='kick,snare,hat,tom'&&kit.SCHEMA['kick.cut'].min===120&&kit.SCHEMA['kick.cut'].default===18000,'schéma de voix et paramètres exposé au host');
ok(kit.voiceOut.kick!==kit.voiceOut.snare&&kit.voiceOut.hat!==kit.voiceOut.tom,'bus indépendants par voix');
const second=GTS3.createDrumEngine808(ac);
kit.trigger({voiceId:'snare',velocity:80},0); // initialise le cache partagé avant de vérifier la seconde instance
const buffersBeforeSecond=ac.created.buffer; second.trigger({voiceId:'snare',velocity:80},0);
ok(second.out!==kit.out&&second.voiceOut.kick!==kit.voiceOut.kick,'deux kits possèdent des sorties et états distincts');
ok(ac.created.buffer===buffersBeforeSecond,'le buffer de bruit immuable est partagé entre kits du même AudioContext');
ok(kit.trigger({voiceId:'kick',velocity:120,accent:true},0),'déclenchement kick 808');
ok(kit.trigger({voiceId:'snare',velocity:100},.1),'déclenchement snare tonal + bruit');
const oscBefore=ac.created.osc, sourceBefore=ac.created.source;
for(let i=0;i<12;i++) kit.trigger({voiceId:'hat',velocity:90,open:i===0},.2+i*.05);
ok(ac.created.osc===oscBefore+6,'banque métallique de charleston créée une seule fois');
ok(ac.created.source===sourceBefore+1,'source de bruit du charleston réutilisée');
ok(kit.trigger({voiceId:'tom',velocity:105},1),'déclenchement tom accordable');
ok(kit.setParam('hat.tone',1.25)&&Math.abs(kit.getParam('hat.tone')-1.25)<1e-9,'paramètre de timbre hat appliqué');
ok(kit.setParam('kick.cut',4200)&&kit.getParam('kick.cut')===4200,'filtre par voix réglable');
ok(!kit.setParam('kick.notAParam',1)&&!kit.trigger({voiceId:'unknown'},2),'paramètres et voix inconnus refusés');
kit.allNotesOff(2.1);
ok(kit.activeNodeCount===0,'panic arrête les voix ponctuelles et libère leurs références');
second.dispose(2.2); kit.dispose(2.2);
ok(kit.disposed&&second.disposed,'dispose libère les deux moteurs indépendants');
let threw=false;try{kit.trigger({voiceId:'kick'},3);}catch(e){threw=/disposed/.test(e.message);}
ok(threw,'aucun déclenchement après dispose');
console.log('Résumé Drum Engine 808 : '+pass+' réussite(s), '+fail+' échec(s)');
if(fail)process.exit(1);
