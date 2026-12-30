#!/usr/bin/env node
'use strict';
/* Adaptateur MIDI13 -> S.v3tracks : contrat, indépendance V2 et persistance. */
const {load}=require('./load.js');
const {E,GTS3}=load();
const P=GTS3.Midi13Project, roles=GTS3.TrackModel.CANONICAL_ROLES;
let pass=0,fail=0;
const ok=(v,s)=>{if(v){pass++;console.log('ok   ',s);}else{fail++;console.error('FAIL ',s);}};
const S=E.newState(), legacy=JSON.stringify(S.tracks);
const report=P.apply(S,{styleId:'acid',bpm:147,seed:812,length:32});
ok(report.roleCount===13&&S.v3tracks.length===13,'initialise les 13 pistes canoniques');
ok(report.bpm===143,'le BPM rapporté est le BPM réellement appliqué après clamp Acid Tekno (147 → 143)');
ok(S.v3tracks.map(t=>t.roleId).join()===roles.join(),'respecte exactement l’ordre MIDI13 canonique');
ok(S.v3tracks.every((t,i)=>t.trackId&&t.instrumentId&&t.pattern.steps.length===32&&t.midi.channel===i+1),'identités, patterns 32 pas et canaux par défaut indépendants');
ok(S.v3tracks.every(t=>t.pattern.steps.some(s=>s.on)),'chaque piste reçoit une phrase non vide pour le preset de test');
ok(JSON.stringify(S.tracks)===legacy,'ne modifie pas les six pistes V2 historiques');
ok(S.genVersion===3&&!!S.dna,'active le format génératif V3 sans remplacer S.tracks');

const ids=S.v3tracks.map(t=>[t.trackId,t.instrumentId]);
const before=S.v3tracks.find(t=>t.roleId==='acid_1').pattern.steps.map(s=>s.note).join(',');
P.regenerateTrack(S,'acid_2',{styleId:'tribe',bpm:163,seed:813,length:32});
ok(S.v3tracks.length===13&&S.v3tracks.find(t=>t.roleId==='acid_1').pattern.steps.map(s=>s.note).join(',')===before,'régénère Acid 2 sans modifier Acid 1');
ok(S.v3tracks.every((t,i)=>t.trackId===ids[i][0]&&t.instrumentId===ids[i][1]),'conserve les identifiants des pistes lors de la régénération');

const project=GTS3.toProject(S), loaded=GTS3.sanitizeProject(project);
ok(project.v===3&&loaded.ok&&loaded.isV3&&loaded.state.v3tracks.length===13,'sauvegarde et recharge les 13 pistes V3');
ok(JSON.stringify(loaded.state.v3tracks)===JSON.stringify(S.v3tracks),'le round-trip conserve intégralement les patterns générés');

const isolated=E.newState(), beforeV2=JSON.stringify(isolated.tracks);
const result=P.build(isolated,{styleId:'hardtek',bpm:167,seed:99});
ok(result.tracks.length===13&&JSON.stringify(isolated.tracks)===beforeV2&&!isolated.v3tracks,'build() est pur et ne modifie aucun état');

const first=E.newState();
const firstResult=P.regenerateTrack(first,'lead_1',{styleId:'acid',seed:44,length:16});
ok(firstResult.initialized&&first.v3tracks.length===13,'un premier GEN individuel initialise le set canonique complet');

const withLegacy=E.newState();
P.apply(withLegacy,{styleId:'acid',seed:45,length:16});
withLegacy.v3tracks.push(GTS3.TrackModel.create({
  trackId:'legacy-acid-preview',instrumentId:'legacy-acid-instance',roleId:'acid',
  name:'Acid expérimentale',pattern:{length:4,steps:[{on:true,note:45,velocity:100}]}
}));
const total=P.build(withLegacy,{styleId:'tribe',seed:46,length:16});
ok(total.tracks.length===14&&total.tracks.some(t=>t.trackId==='legacy-acid-preview'),'préserve les pistes V3 non canoniques/instances Acid existantes');

const bad=JSON.parse(JSON.stringify(S));bad.v3tracks[0].trackId=bad.v3tracks[1].trackId;
ok(!(()=>{try{P.build(bad);return true;}catch(e){return false;}})(),'refuse les identifiants dupliqués via TrackModel.sanitize');

/* A — initialisation NON destructive : un projet déjà rempli garde ses phrases. */
{
  const R=GTS3.TrackModel.CANONICAL_ROLES, snap=x=>JSON.stringify(x);
  const F=E.newState(); P.apply(F,{styleId:'acid',bpm:147,seed:812,length:32});
  // Édition utilisateur : phrase, réglages, routage et mixage personnalisés sur plusieurs pistes.
  F.v3tracks.forEach((t,i)=>{
    t.pattern.steps.forEach((s,k)=>{s.on=(k+i)%5===0;s.note=40+i;s.velocity=70+i;});
    t.generator.params={dens:.11+i/100,accent:.2,slide:.3};
    t.midi={enabled:i%2===0,port:'Port '+i,channel:16-i};
    t.mixer.gain=.5+i/20;t.mixer.pan=.1;
    t.name='Perso '+i;
  });
  const edited=snap(F.v3tracks), legacyV2=snap(F.tracks);
  const rep=P.apply(F,{styleId:'tribe',bpm:163,seed:999,length:16});
  ok(snap(F.v3tracks)===edited,'A1 : apply() sur un projet rempli ne change aucune piste (pattern, steps, params, midi, mixer, nom)');
  ok(rep.created===0&&rep.preserved===13&&rep.roleCount===13,'A1b : le rapport distingue 0 créée / 13 préservées');
  P.apply(F,{styleId:'hardtek',seed:1,length:64}); P.apply(F,{});
  ok(snap(F.v3tracks)===edited,'A2 : une seconde (et troisième) initialisation ne modifie ni ne détruit les phrases');
  ok(snap(F.tracks)===legacyV2,'A3 : S.tracks (V2) inchangé');
  // Piste canonique absente : seule celle-ci est créée.
  const missingRole='clap', kept=F.v3tracks.filter(t=>t.roleId!==missingRole);
  F.v3tracks=kept.map(t=>JSON.parse(JSON.stringify(t)));
  const before=snap(F.v3tracks);
  const rep2=P.apply(F,{styleId:'acid',seed:5,length:32});
  const after=F.v3tracks;
  ok(after.length===13&&rep2.created===1&&rep2.preserved===12,'A4 : une piste absente est recréée (1 créée / 12 préservées)');
  ok(snap(after.filter(t=>t.roleId!==missingRole))===before,'A5 : les 12 pistes existantes restent identiques octet pour octet');
  const created=after.find(t=>t.roleId===missingRole);
  ok(created&&created.trackId==='midi13-track-clap'&&created.pattern.steps.some(s=>s.on),'A6 : la piste absente reçoit identité et phrase par défaut');
  ok(after.map(t=>t.roleId).join()===R.join(),'A7 : l’ordre canonique est rétabli');
  // La régénération reste possible, mais seulement via l’action explicite et ciblée.
  const k0=snap(F.v3tracks.find(t=>t.roleId==='kick')), a0=snap(F.v3tracks.find(t=>t.roleId==='acid_1'));
  P.regenerateTrack(F,'acid_1',{styleId:'core',seed:77,length:32});
  ok(snap(F.v3tracks.find(t=>t.roleId==='acid_1'))!==a0&&snap(F.v3tracks.find(t=>t.roleId==='kick'))===k0,'A8 : regenerateTrack() reste explicite, ciblé, et ne touche pas les autres pistes');
  const r1=F.v3tracks.find(t=>t.roleId==='acid_1');
  ok(r1.trackId==='midi13-track-acid_1'&&r1.instrumentId==='midi13-instrument-acid_1','A9 : identifiants conservés après régénération ciblée');
  const G=E.newState(); P.apply(G,{styleId:'acid',seed:3,length:16});
  const orig=G.v3tracks.map(t=>t.trackId+'|'+t.instrumentId+'|'+t.midi.channel);
  P.apply(G,{styleId:'core',seed:4,length:16});
  ok(G.v3tracks.map(t=>t.trackId+'|'+t.instrumentId+'|'+t.midi.channel).join()===orig.join(),'A10 : identifiants et canaux stables entre deux initialisations');
}

console.log('Résumé MIDI13 project : '+pass+' réussite(s), '+fail+' échec(s)');
if(fail)process.exit(1);
