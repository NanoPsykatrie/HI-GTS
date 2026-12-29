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

console.log('Résumé MIDI13 project : '+pass+' réussite(s), '+fail+' échec(s)');
if(fail)process.exit(1);
