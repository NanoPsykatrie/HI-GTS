#!/usr/bin/env node
'use strict';
/* Contrat et propriétés structurelles des 13 générateurs — Node, sans audio. */
const { load } = require('./load.js');
const { E, GTS3 } = load();
const M=GTS3.Midi13Generators, roles=GTS3.TrackModel.CANONICAL_ROLES;
let pass=0,fail=0;
const ok=(v,s)=>{if(v){pass++;console.log('ok   ',s);}else{fail++;console.error('FAIL ',s);}};
const make=(role,style='acid',seed=123,bpm)=>M.generate({roleId:role,trackId:role,styleId:style,bpm:bpm||M.STYLES[style].bpm,seed,length:32,params:{dens:.8,accent:.4,slide:.3}});
const sig=x=>JSON.stringify(x.steps);
const attacks=x=>x.steps.map((s,i)=>s.on?i:-1).filter(i=>i>=0);
const throws=(fn,re)=>{try{fn();return false;}catch(e){return !re||re.test(String(e.message));}};
ok(!!M&&roles.join()===M.ROLES.join(),'le module couvre exactement les 13 rôles canoniques');
const all=roles.map(r=>make(r));
ok(all.every(x=>x.steps.length===32&&x.steps.some(s=>s.on)),'chaque rôle génère des événements sur 32 pas');
ok(all.every(x=>x.steps.every(s=>typeof s.on==='boolean'&&Number.isInteger(s.note)&&s.note>=0&&s.note<=127&&Number.isFinite(s.velocity)&&s.velocity>=1&&s.velocity<=127&&Number.isFinite(s.duration)&&s.duration>=.01&&s.probability>=0&&s.probability<=100&&Number.isInteger(s.ratchet)&&s.ratchet>=1&&s.ratchet<=16)),'tous les événements respectent les limites MIDI et TrackModel');
ok(sig(make('acid_1'))===sig(make('acid_1')),'même rôle, style, tempo et graine : résultat déterministe');
ok(sig(make('acid_1','acid',123))!==sig(make('acid_1','acid',124)),'une graine différente peut modifier la phrase');
ok(sig(make('acid_1'))!==sig(make('acid_2')),'Acid 1 et Acid 2 ont des phrases distinctes');
ok(sig(make('lead_1'))!==sig(make('lead_2')),'Lead 1 et Lead 2 ont des phrases distinctes');
ok(sig(make('bass'))!==sig(make('acid_1')),'Bass et Acid ont des phrases distinctes');
const snare=make('snare'), clap=make('clap');
ok(sig(snare)!==sig(clap)&&snare.steps.some((s,i)=>s.on&&clap.steps[i].on&&s.note!==clap.steps[i].note),'Snare et Clap conservent des phrases et notes propres à leur rôle');
ok(attacks(make('closed_hat')).join()!==attacks(make('open_hat')).join(),'Closed Hat et Open Hat ont des placements distincts');
const styles=['acid','hardtek','tribe','core'];
const expectedKick={
  acid:[0,4,8,12], hardtek:[0,3,6,8,11,14],
  tribe:[0,5,8,13], core:[0,4,7,8,12,15]
};
for(const style of styles){
  const kick=make('kick',style);
  const actual=new Set(attacks(kick).map(i=>i%16));
  ok(expectedKick[style].every(i=>actual.has(i)),
    'Kick applique réellement les ancrages rythmiques du style '+style);
}
for(const style of styles){
  const acidDiv=M.STYLES[style].acidDiv, leadDiv=M.STYLES[style].leadDiv;
  const acidCells=attacks(make('acid_1',style));
  const leadCells=attacks(make('lead_1',style));
  ok(acidCells.length>0&&acidCells.every(i=>i%acidDiv===0),
    'Acid applique la division rythmique '+acidDiv+' du style '+style+' indépendamment du seed');
  ok(leadCells.length>0&&leadCells.every(i=>i%leadDiv===0),
    'Lead applique la division rythmique '+leadDiv+' du style '+style+' indépendamment du seed');
  const scale=M.STYLES[style].scale;
  const transposition={bass:0,acid_1:0,acid_2:5,lead_1:0,lead_2:2};
  const melodic=Object.keys(transposition);
  const valid=melodic.every(role=>{
    const allowed=new Set(scale.map(pc=>(pc+transposition[role])%12));
    const notes=make(role,style).steps.filter(s=>s.on).map(s=>s.note%12);
    return notes.length>0&&notes.every(pc=>allowed.has(pc));
  });
  ok(valid,'les notes mélodiques de '+style+' respectent la gamme et les transpositions de rôle');
}
// Référence explicite aux gammes historiques V2 : ne pas laisser le test se valider contre ses propres données.
const v2Scales={
  acid:[0,1,3,5,7,8,10],
  hardtek:[0,2,3,5,7,8,10],
  tribe:[0,1,4,5,7,8,10],
  core:[0,1,3,5,6,7,8,10]
};
for(const style of styles){
  ok(JSON.stringify(M.STYLES[style].scale)===JSON.stringify(v2Scales[style]),
    'la gamme '+style+' correspond exactement à la référence historique V2');
}
// Mesure déterministe sur 100 graines par couple rôle/style : silence et diversité.
let statisticalPass=true;
for(const style of styles){
  for(const role of roles){
    let nonSilent=0;
    const signatures=new Set();
    for(let seed=1;seed<=100;seed++){
      const result=M.generate({roleId:role,trackId:role,styleId:style,
        bpm:M.STYLES[style].bpm,seed,length:32,
        params:{dens:.8,accent:.4,slide:.3}});
      const count=result.steps.filter(step=>step.on).length;
      if(count>0)nonSilent++;
      signatures.add(sig(result));
    }
    const rate=nonSilent/100;
    const okRate=rate>=.90;
    ok(okRate,style+'/'+role+' : au moins 90 % de phrases non silencieuses sur 100 graines ('+nonSilent+'/100)');
    if(!okRate)statisticalPass=false;
    // Les rôles à variation déterministe fixe (ex. cymbals) sont exemptés de diversité.
    if(['bass','closed_hat','open_hat','shaker','percussion','acid_1','acid_2','lead_1','lead_2','clap'].includes(role)){
      const diverse=signatures.size>=2;
      ok(diverse,style+'/'+role+' : au moins deux phrases distinctes sur 100 graines ('+signatures.size+')');
      if(!diverse)statisticalPass=false;
    }
  }
}
ok(statisticalPass,'bilan statistique MIDI13 : aucun couple rôle/style sous les seuils');
const acidTrackA=M.generate({roleId:'acid_1',trackId:'acid-A',instrumentId:'inst-A',styleId:'acid',seed:123,length:32,params:{dens:.8}});
const acidTrackB=M.generate({roleId:'acid_1',trackId:'acid-B',instrumentId:'inst-A',styleId:'acid',seed:123,length:32,params:{dens:.8}});
const acidInstrumentB=M.generate({roleId:'acid_1',trackId:'acid-A',instrumentId:'inst-B',styleId:'acid',seed:123,length:32,params:{dens:.8}});
ok(sig(acidTrackA)!==sig(acidTrackB),'trackId distinct produit un flux de génération distinct');
ok(sig(acidTrackA)!==sig(acidInstrumentB),'instrumentId distinct produit un flux de génération distinct');

const styleKickSignatures=styles.map(style=>attacks(make('kick',style)).join(','));
ok(new Set(styleKickSignatures).size===4,
  'les quatre styles produisent leurs propres placements de Kick, au-delà du seed seul');
const tribeClap=make('clap','tribe');
ok(tribeClap.steps[11].on&&tribeClap.steps[11].offset>0,
  'le swing Tribe est appliqué au backbeat décalé du Clap');
ok(sig(make('acid_1','acid',123,120))!==sig(make('acid_1','acid',123,190)),'le tempo fait partie du contexte de génération');

const boundary=(length)=>M.generate({roleId:'kick',length}).steps.length;
ok(boundary(0)===1,'la longueur 0 est bornée à 1 pas');
ok(boundary(1)===1,'la longueur minimale 1 est respectée');
ok(boundary(256)===256,'la longueur maximale 256 est respectée');
ok(boundary(300)===256,'les longueurs supérieures sont bornées à 256 pas');
const acidWith=(params)=>JSON.stringify(M.generate({roleId:'acid_1',styleId:'acid',seed:123,length:32,params}).steps);
const leadWith=(dens)=>M.generate({roleId:'lead_1',styleId:'acid',seed:123,length:32,params:{dens}}).steps;
const leadLow=leadWith(.05).filter(s=>s.on).length, leadHigh=leadWith(1).filter(s=>s.on).length;
ok(leadHigh>leadLow,'dens augmente effectivement la densité de Lead à graine constante');
ok(sig(M.generate({roleId:'lead_1',styleId:'acid',seed:123,length:32,params:{dens:1}}))===
   sig(M.generate({roleId:'lead_1',styleId:'acid',seed:123,length:32,params:{dens:1.01}})),
  'une densité normalisée supérieure à 1 est saturée à 100 %, sans rupture de convention');
ok(throws(()=>M.generate({roleId:'kick',styleId:'unknown-style'}),/styleId inconnu/),
  'un style inconnu est refusé explicitement au lieu de basculer silencieusement sur Acid');
const percussionRoles=['shaker','cymbals','percussion'];
const percussionSigs=percussionRoles.map(role=>sig(make(role)));
ok(new Set(percussionSigs).size===3,
  'Shaker, Cymbals et Percussion produisent trois structures distinctes');
const shakerNotes=new Set(make('shaker').steps.filter(s=>s.on).map(s=>s.note));
const cymbalNotes=new Set(make('cymbals').steps.filter(s=>s.on).map(s=>s.note));
ok([...shakerNotes].every(n=>n===70)&&[...cymbalNotes].every(n=>n===49||n===51),
  'Shaker et Cymbals conservent leurs familles de notes instrumentales');
ok(make('kick').steps.filter(s=>s.on).every(s=>s.note===36)&&
   make('bass').steps.filter(s=>s.on).every(s=>s.note!==36),
  'Kick et Bass conservent des registres/fonctions de notes distincts');
ok(acidWith({dens:.1,accent:.4,slide:.3})!==acidWith({dens:.8,accent:.4,slide:.3}),'dens modifie effectivement la phrase Acid');
ok(acidWith({dens:.8,accent:.1,slide:.3})!==acidWith({dens:.8,accent:.9,slide:.3}),'accent modifie effectivement les accents Acid');
ok(acidWith({dens:.8,accent:.4,slide:0})!==acidWith({dens:.8,accent:.4,slide:1}),'slide modifie effectivement les slides Acid');
const bpmBounds={acid:[133,143],hardtek:[165,175],tribe:[155,170],core:[145,165]};
for(const style of styles){
  const low=M.generate({roleId:'acid_1',styleId:style,bpm:1}).meta.bpm;
  const high=M.generate({roleId:'acid_1',styleId:style,bpm:999}).meta.bpm;
  ok(low===bpmBounds[style][0]&&high===bpmBounds[style][1],
    'le BPM respecte les bornes propres au style '+style+' ('+bpmBounds[style].join('–')+')');
}

const S=E.newState(), before=JSON.stringify(S);
for(const role of roles){
  const g=make(role);
  const model=GTS3.TrackModel.sanitize([{
    trackId:'test-'+role,instrumentId:'inst-'+role,roleId:role,
    pattern:{length:32,steps:g.steps},midi:{enabled:true,port:'test',channel:1}
  }]);
  ok(model.ok&&model.tracks[0].pattern.steps.length===32,'sortie '+role+' acceptée par TrackModel.sanitize');
}
ok(JSON.stringify(S)===before,'le générateur ne modifie aucun état V2');
const a=make('acid_1'), b=make('acid_1');a.steps[0].on=!a.steps[0].on;
ok(a.steps!==b.steps&&a.steps[0]!==b.steps[0],'chaque appel renvoie des objets indépendants');
ok(throws(()=>M.generate({roleId:'unknown'}),/inconnu/),'un rôle non canonique est rejeté explicitement');
ok(throws(()=>M.generate({roleId:'kick',length:0}),null)===false,'les longueurs invalides sont bornées sans exception');
console.log('Résumé MIDI13 generators : '+pass+' réussite(s), '+fail+' échec(s)');
if(fail)process.exit(1);
