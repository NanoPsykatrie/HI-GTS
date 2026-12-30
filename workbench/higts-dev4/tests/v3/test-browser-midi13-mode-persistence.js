#!/usr/bin/env node
'use strict';
/* P0-A : mode explicite persistant et données MIDI13 dormantes non schedulées en V2. */
const {chromium}=require('playwright'),path=require('path');
const BASE='file://'+path.resolve(__dirname,'../..','index.html');let pass=0,fail=0;
const ok=(v,s)=>{if(v){pass++;console.log('ok     '+s);}else{fail++;console.error('ÉCHEC  '+s);}};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await b.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
await p.goto(BASE);await p.waitForSelector('#i5m13-mode-v2');
let x=await p.evaluate(()=>({mode:S.midi13.mode,panel:!!document.querySelector('#i5midi13-preview'),hidden:document.querySelector('#i5m13-tracks').hidden}));
ok(x.mode==='v2'&&x.panel&&x.hidden,'V2 par défaut, panneau mode visible sans query');
await p.click('#i5m13-mode-midi13');await p.waitForTimeout(20);
x=await p.evaluate(()=>({mode:S.midi13.mode,gen:S.genVersion,n:S.v3tracks.filter(t=>GTS3.TrackModel.CANONICAL_ROLES.includes(t.roleId)).length,hidden:document.querySelector('#i5m13-tracks').hidden}));
ok(x.mode==='midi13'&&x.gen===3&&x.n===13&&!x.hidden,'activation MIDI13 initialise et affiche les 13 pistes');
await p.reload();await p.waitForSelector('#i5m13-mode-v2');
x=await p.evaluate(()=>({mode:S.midi13.mode,n:S.v3tracks.filter(t=>GTS3.TrackModel.CANONICAL_ROLES.includes(t.roleId)).length,hidden:document.querySelector('#i5m13-tracks').hidden}));
ok(x.mode==='midi13'&&x.n===13&&!x.hidden,'rechargement restaure MIDI13 sans paramètre URL');
await p.click('#i5m13-mode-v2');await p.waitForTimeout(20);
x=await p.evaluate(()=>({mode:S.midi13.mode,gen:S.genVersion,n:S.v3tracks.filter(t=>GTS3.TrackModel.CANONICAL_ROLES.includes(t.roleId)).length,hidden:document.querySelector('#i5m13-tracks').hidden,saved:JSON.parse(localStorage.getItem('pgl1'))}));
ok(x.mode==='v2'&&x.gen===2&&x.n===13&&x.hidden,'retour V2 conserve les 13 pistes en mémoire mais les masque');
ok(x.saved.midi13.mode==='v2'&&x.saved.v3tracks.length>=13,'sauvegarde immédiate du mode et des données dormantes');
await p.reload();await p.waitForSelector('#i5m13-mode-v2');
x=await p.evaluate(()=>({mode:S.midi13.mode,gen:S.genVersion,n:S.v3tracks.filter(t=>GTS3.TrackModel.CANONICAL_ROLES.includes(t.roleId)).length,hidden:document.querySelector('#i5m13-tracks').hidden}));
ok(x.mode==='v2'&&x.gen===2&&x.n===13&&x.hidden,'rechargement V2 ne réactive pas MIDI13 dormant');
 
// Migrations historiques : injecter chaque fixture dans un contexte neuf, AVANT le boot.
// Cela évite que les listeners pagehide/visibilitychange de la page V2 courante
// réécrivent localStorage entre l'injection de la fixture et le reload.
const legacyV3=await p.evaluate(()=>{const o=JSON.parse(localStorage.getItem('pgl1'));o.v=3;o.genVersion=3;delete o.midi13;return o;});
const pV3=await b.newPage();pV3.on('pageerror',e=>errors.push(String(e)));
await pV3.addInitScript(o=>{localStorage.setItem('pgl1',JSON.stringify(o));},legacyV3);
await pV3.goto(BASE);await pV3.waitForSelector('#i5m13-mode-v2');
x=await pV3.evaluate(()=>({mode:S.midi13.mode,n:S.v3tracks.filter(t=>GTS3.TrackModel.CANONICAL_ROLES.includes(t.roleId)).length,hidden:document.querySelector('#i5m13-tracks').hidden}));
ok(x.mode==='midi13'&&x.n===13&&!x.hidden,'migration V3 historique sans midi13 → MIDI13'); if(!(x.mode==='midi13'&&x.n===13&&!x.hidden)) console.error('Détails migration V3 : '+JSON.stringify(x));
await pV3.close();

// Migration d'un ancien fichier V2 avec pistes V3 dormantes, mais sans champ explicite.
const legacyV2=Object.assign({},legacyV3,{v:2,genVersion:2});delete legacyV2.midi13;
const pV2=await b.newPage();pV2.on('pageerror',e=>errors.push(String(e)));
await pV2.addInitScript(o=>{localStorage.setItem('pgl1',JSON.stringify(o));},legacyV2);
await pV2.goto(BASE);await pV2.waitForSelector('#i5m13-mode-v2');
x=await pV2.evaluate(()=>({mode:S.midi13.mode,gen:S.genVersion,n:S.v3tracks.filter(t=>GTS3.TrackModel.CANONICAL_ROLES.includes(t.roleId)).length,hidden:document.querySelector('#i5m13-tracks').hidden}));
ok(x.mode==='v2'&&x.gen===2&&x.n===13&&x.hidden,'migration V2 historique avec 13 pistes dormantes → V2');
await pV2.close();
ok(!errors.length,'aucune exception JavaScript'+(errors.length?' : '+errors.join(' | '):''));
await b.close();console.log('Résumé MIDI13 mode persistence : '+pass+' réussite(s), '+fail+' échec(s)');if(fail)process.exit(1);
})().catch(e=>{console.error(e);process.exit(1);});
