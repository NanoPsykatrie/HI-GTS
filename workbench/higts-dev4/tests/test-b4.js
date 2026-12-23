#!/usr/bin/env node
'use strict';
/* v2.2 · B4 — validation / assainissement des projets : `node tests/test-b4.js`.
   Critères de succès : (B4-1) aucun état valide n'est modifié (exemples, styles, mutations, évolution) ; (B4-2) idempotence ;
   (B4-3) chaque cas de fuzz est soit rejeté avec un message qui nomme le champ, soit assaini (+ note) ; (B4-4) tout état accepté
   se joue / s'exporte sans exception et ne produit que des événements MIDI valides ; (B4-5) pas de pollution de prototype ;
   (B4-6) un cas rejeté ne renvoie aucun état. LIMITE : logique pure (Node) ; le démarrage tolérant et pgl1.corrupt sont testés
   dans tests/test-browser-b4.js (Chromium). */
const fs=require('fs'),path=require('path');
const E=require('../src/engine.js');
let fail=0,n=0;
const ok=(c,m)=>{n++;if(!c){fail++;console.log('ÉCHEC  '+m);}else console.log('ok     '+m);};
const J=JSON.stringify,clone=o=>JSON.parse(J(o));
const deepEq=(a,b)=>{const norm=x=>J(x,(k,v)=>isObjNotArr(v)?Object.keys(v).sort().reduce((r,kk)=>(r[kk]=v[kk],r),{}):v);return norm(a)===norm(b);};
const isObjNotArr=v=>v&&typeof v==='object'&&!Array.isArray(v);

// B4-1/2 : états valides inchangés
{
  const states=[];
  for(const st of Object.keys(E.STYLES))for(const seed of [1,42,303,999999]){
    const S=E.newState();S.seed=seed;E.applyStyle(S,st);E.generateAll(S);states.push(clone(S));
    S.tracks.forEach(t=>E.mutateTrack(S,t,.9,E.rng(seed)));states.push(clone(S));
    E.tr(S,'acid').lock=1;E.tr(S,'hat').mute=1;S.evo.on=1;S.A=E.snap(S);S.B=E.snap(S);S.morph=40;states.push(clone(S));
    const ps=E.playState(S);for(let b=1;b<=12;b++)E.evoBar(S,ps.P,ps.B,b);const S2=clone(S);S2.tracks=clone(ps.P.tracks).map((t,i)=>({...S.tracks[i],steps:t.steps,len:t.len}));states.push(S2);
  }
  const exdir=path.join(__dirname,'../examples');let ex=0;
  for(const d of fs.readdirSync(exdir)){const f=path.join(exdir,d,'projet.json');if(fs.existsSync(f)){states.push(JSON.parse(fs.readFileSync(f,'utf8')));ex++;}}
  let bad=[],idem=0;
  states.forEach((o,i)=>{const r=E.sanitizeState(clone(o));
    if(!r.ok||r.notes.length||!deepEq(E.migrate(clone(o)),E.migrate(clone(r.state))))bad.push(i+':'+(r.error||r.notes.slice(0,2).join('|')||'diff'));
    else{const r2=E.sanitizeState(clone(r.state));if(!r2.ok||r2.notes.length||!deepEq(r.state,r2.state))idem++;}});
  ok(bad.length===0,'B4-1 : '+states.length+' états valides (dont '+ex+' exemples) acceptés sans aucune modification'+(bad.length?' — écarts : '+bad.slice(0,6).join(' ; '):''));
  ok(idem===0,'B4-2 : sanitize est idempotent sur tous ces états');
}
// B4-3 : table de fuzz
const D=()=>clone(E.newState());
const CASES={
 bpm_9999:[o=>o.bpm=9999,'clamp'],bpm_0:[o=>o.bpm=0,'clamp'],bpm_neg:[o=>o.bpm=-120,'clamp'],bpm_str:[o=>o.bpm='abc','clamp'],bpm_null:[o=>o.bpm=null,'clamp'],
 swing_10:[o=>o.swing=10,'clamp'],swing_999:[o=>o.swing=999,'clamp'],swing_str:[o=>o.swing='x','clamp'],
 seed_str:[o=>o.seed='abc','clamp'],seed_neg:[o=>o.seed=-5,'clamp'],seed_float:[o=>o.seed=1.5e300,'clamp'],
 scale_constructor:[o=>o.scale='constructor','reject','scale'],scale_proto:[o=>{o.scale='__proto__'},'reject','scale'],style_toString:[o=>o.style='toString','reject','style'],style_constructor:[o=>o.style='constructor','reject','style'],
 evo_str:[o=>o.evo='x','reject','evo'],evo_vide:[o=>o.evo={},'clamp'],evo_bars_0:[o=>o.evo.bars=0,'clamp'],evo_bars_neg:[o=>o.evo.bars=-3,'clamp'],evo_amt_9:[o=>o.evo.amt=9,'clamp'],evo_bars_3:[o=>o.evo.bars=3,'clamp'],
 len_inf:[o=>{o.tracks[0].len=1e9;o.tracks[0].steps=[];},'reject','len'],
 len_impair:[o=>{o.tracks[0].len=7;o.tracks[0].steps=o.tracks[0].steps.slice(0,7);},'reject','len'],
 len_zero:[o=>{o.tracks[0].len=0;o.tracks[0].steps=[];},'reject','len'],
 len_str:[o=>o.tracks[0].len='16','reject','len'],
 step_null:[o=>o.tracks[2].steps[3]=null,'reject','pas 4'],step_nombre:[o=>o.tracks[2].steps[3]=5,'reject','pas 4'],step_tableau:[o=>o.tracks[2].steps[3]=[],'reject','pas 4'],
 step_vide:[o=>o.tracks[2].steps[3]={},'clamp'],
 step_v_999:[o=>o.tracks[2].steps[3]={on:1,v:999,n:0,o:0,a:0,s:0,l:1,p:100},'clamp'],
 step_n_neg:[o=>o.tracks[4].steps[0].n=-999,'clamp'],step_n_huge:[o=>o.tracks[4].steps[0].n=1e9,'clamp'],step_o_9:[o=>o.tracks[4].steps[0].o=9,'clamp'],
 step_l_0:[o=>o.tracks[4].steps[0].l=0,'clamp'],step_l_huge:[o=>o.tracks[4].steps[0].l=1e6,'clamp'],step_p_str:[o=>o.tracks[4].steps[0].p='x','clamp'],
 drum_n_out:[o=>o.tracks[0].steps[0].n=77,'clamp'],drum_n_neg:[o=>o.tracks[2].steps[0].n=-3,'clamp'],
 ch_0:[o=>o.tracks[0].ch=0,'clamp'],ch_99:[o=>o.tracks[0].ch=99,'clamp'],ch_str:[o=>o.tracks[0].ch='a','clamp'],
 notes_vide:[o=>o.tracks[0].notes=[],'reject','notes'],notes_absent:[o=>{delete o.tracks[0].notes;},'reject','notes'],notes_128:[o=>o.tracks[0].notes=[200],'reject','notes'],
 pc_999:[o=>o.tracks[0].pc=999,'clamp'],cc_mal:[o=>o.tracks[0].cc=[{n:'x',v:null}],'clamp'],cc_obj:[o=>o.tracks[0].cc={a:1},'clamp'],
 type_inconnu:[o=>o.tracks[4].type='zzz','same'],
 char_absent:[o=>{delete o.char;},'same'],v_1:[o=>{o.v=1;delete o.char;delete o.evo.ret;delete o.evo.layers;},'same'],v_3:[o=>o.v=3,'reject','v'],
 track_dens_str:[o=>o.tracks[1].dens='zz','clamp'],
 proto_pollution:[o=>{Object.defineProperty(o,'__proto__',{value:{polluted:1},enumerable:true});},'same'],
 extra_huge:[o=>o.junk='x'.repeat(5e6),'same'],
 lock_etrange:[o=>o.tracks[0].lock='oui','clamp'],
 steps_len_diff:[o=>o.tracks[1].steps.pop(),'reject','steps'],
 morph_A_incoherent:[o=>{o.A={tracks:'x'};o.B=null;o.morph=50;},'clamp'],morph_A_vide:[o=>{o.A={tracks:[]};o.B={tracks:[]};o.morph=50;},'clamp'],
 tracks_str:[o=>o.tracks='x','reject','tracks'],tracks_5:[o=>o.tracks.pop(),'reject','tracks'],track_null:[o=>o.tracks[3]=null,'reject','tracks[3]'],id_inverse:[o=>{const t=o.tracks;[t[0],t[1]]=[t[1],t[0]];},'reject','tracks[0]'],
 racine:[o=>null,'rootnull'],
};
const safe=(S)=>{
  S=E.migrate(clone(S));
  if(!(S.bpm>=100&&S.bpm<=220&&Number.isFinite(E.stepSec(S.bpm))))return 'bpm';
  const evs=[];for(let tk=0;tk<128;tk++)E.tickEvents(S,null,null,tk).forEach(e=>evs.push(e));
  const ps=E.playState({...S,evo:{...S.evo,on:1}});for(let tk=0;tk<64;tk++)E.tickEvents({...S,evo:{...S.evo,on:1}},ps.P,ps.B,tk).forEach(e=>evs.push(e));
  const badE=evs.find(e=>!(Number.isInteger(e.note)&&e.note>=0&&e.note<=127&&Number.isInteger(e.vel)&&e.vel>=1&&e.vel<=127&&Number.isFinite(e.dur)&&e.dur>0&&Number.isInteger(e.ch)&&e.ch>=1&&e.ch<=16&&Number.isFinite(e.t)));
  if(badE)return 'event '+J(badE).slice(0,80);
  const f=E.exportFiles(S,4,true);if(!f.length)return 'export';
  return null;
};
let rej=0,cl=0,same=0,problems=[];
for(const [k,[f,exp,field]] of Object.entries(CASES)){
  let o=D();if(exp==='rootnull'){const r=E.sanitizeState(null);const r2=E.sanitizeState('x');const r3=E.sanitizeState([]);
    if(r.ok||r2.ok||r3.ok||r.state!==null)problems.push(k+' : racine non-objet acceptée');else rej++;continue;}
  f(o);let r;try{r=E.sanitizeState(o);}catch(e){problems.push(k+' : EXCEPTION '+e.message);continue;}
  if(exp==='reject'){
    if(r.ok||r.state!==null||!r.error||!r.error.includes(field))problems.push(k+' : devait être rejeté en nommant « '+field+' » → '+J({ok:r.ok,e:r.error}));else rej++;
  }else{
    if(!r.ok){problems.push(k+' : rejeté à tort → '+r.error);continue;}
    if(exp==='clamp'&&!r.notes.length)problems.push(k+' : correction sans note');
    if(exp==='same'&&r.notes.length&&k!=='type_inconnu')problems.push(k+' : note inattendue '+r.notes[0]);
    const s=safe(r.state);if(s)problems.push(k+' : état assaini dangereux ('+s+')');
    const r2=E.sanitizeState(clone(r.state));if(!r2.ok||r2.notes.length||!deepEq(r.state,r2.state))problems.push(k+' : non idempotent');
    exp==='clamp'?cl++:same++;
  }
}
ok(problems.length===0,'B4-3/4 : '+Object.keys(CASES).length+' cas de fuzz ('+rej+' rejetés avec champ nommé, '+cl+' assainis avec note, '+same+' acceptés tels quels), tous sûrs à jouer/exporter'+(problems.length?' — '+problems.join(' ; '):''));
ok(({}).polluted===undefined&&Object.prototype.polluted===undefined,'B4-5 : aucune pollution de prototype');
{const o=D();o.tracks[2].steps[0]=null;const r=E.sanitizeState(o);ok(!r.ok&&r.state===null&&o.tracks[2].steps[0]===null,'B4-6 : un projet rejeté ne renvoie aucun état et l\'entrée n\'est pas modifiée');}
{const o=D();o.bpm=9999;o.tracks[0].ch=99;const before=J(o);E.sanitizeState(o);ok(J(o)===before,'B4-7 : l\'entrée n\'est jamais modifiée en place (copie assainie)');}
console.log(fail?fail+' échec(s) sur '+n:'tout est vert ('+n+')');process.exit(fail?1:0);
