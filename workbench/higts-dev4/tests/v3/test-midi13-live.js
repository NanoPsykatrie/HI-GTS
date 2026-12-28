#!/usr/bin/env node
'use strict';
const { load, FILES } = require('./load.js');
const { GTS3 } = load();
const ok=(v,m)=>{if(!v)throw new Error('FAIL '+m);console.log('ok   '+m);};
const P=GTS3.ProjectModel.createProjectV3({namespace:'m2-live-test'}); P.bpm=147;
const sent=[], output={send:(bytes,ts)=>sent.push({bytes:bytes.slice(),ts})};
P.v3tracks[0].pattern.steps[0].on=true; P.v3tracks[0].pattern.steps[0].note=36; P.v3tracks[0].pattern.steps[0].duration=1;
P.v3tracks[9].pattern.steps[0].on=true; P.v3tracks[9].pattern.steps[0].note=48;
P.v3tracks[10].pattern.steps[0].on=true; P.v3tracks[10].pattern.steps[0].note=55;
P.v3tracks[11].pattern.steps[0].on=true; P.v3tracks[11].pattern.steps[0].notes=[60,64,67];
P.v3tracks[12].pattern.steps[0].on=true; P.v3tracks[12].pattern.steps[0].notes=[62,65,69,72];
let now=1000; const player=new GTS3.Midi13Live.Player({now:()=>now,lookaheadMs:30});
const started=player.start(P,output,1000); ok(started.tracks===13 && started.bpm===147,'démarrage validé sur projet canonique 13 parties');
ok(player.pump(1000)===1,'un pas programmé dans la fenêtre lookahead');
const ons=sent.filter(x=>(x.bytes[0]&0xF0)===0x90);
ok(ons.some(x=>x.bytes[0]===0x90&&x.bytes[1]===36),'KICK envoyé sur canal 1');
ok(ons.some(x=>x.bytes[0]===0x99&&x.bytes[1]===48),'ACID 1 envoyé sur canal 10');
ok(ons.some(x=>x.bytes[0]===0x9A&&x.bytes[1]===55),'ACID 2 envoyé sur canal 11');
ok(ons.filter(x=>x.bytes[0]===0x9B).length===3,'LEAD 1 joue trois notes simultanées sur canal 12');
ok(ons.filter(x=>x.bytes[0]===0x9C).length===4,'LEAD 2 joue quatre notes simultanées sur canal 13');
ok(sent.some(x=>x.bytes[0]===0x80&&x.bytes[1]===36),'Note-Off programmé pour le KICK');
const stop=player.stop();
ok(!player.running && stop.panic===5 && stop.noteOffs>=7,'Stop ferme les notes puis envoie CC123 sur les 5 canaux effectivement utilisés');
ok(sent.every(x=>Number.isFinite(x.ts)),'tous les messages portent un horodatage MIDI');
let refused=false;try{player.start({v:3},output,2000);}catch(e){refused=true;}
ok(refused,'projet non canonique refusé');
console.log('Résumé M2 live MIDI : PASS');
