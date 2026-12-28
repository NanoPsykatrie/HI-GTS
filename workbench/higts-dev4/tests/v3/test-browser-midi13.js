#!/usr/bin/env node
'use strict';
/* M2b browser integration test with fake Web MIDI.
   Verifies the real built page and UI wiring; NOT physical MIDI/Ableton evidence. */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../..', 'index.html');
let pass=0, fail=0;
const ok=(v,m)=>{if(v){pass++;console.log('ok     '+m);}else{fail++;console.error('ÉCHEC  '+m);}};
(async()=>{
 const browser=await chromium.launch();
 const page=await browser.newPage({acceptDownloads:true});
 const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{
   const output={id:'midi13-test',name:'HI-GTS test output',state:'connected',sent:[],clearCount:0,
     send(data,timestamp){this.sent.push({data:Array.from(data),timestamp,at:performance.now()});},
     clear(){this.clearCount++;}};
   const access={outputs:new Map([[output.id,output]]),inputs:new Map(),onstatechange:null};
   window.__midi13Output=output; window.__midi13Access=access;
   Object.defineProperty(navigator,'requestMIDIAccess',{configurable:true,value:async()=>access});
 });
 try{
   await page.goto(URL);
   await page.waitForFunction(()=>{const e=document.getElementById('midi13panel');return e&&!e.hidden&&e.dataset.ready==='1';},null,{timeout:10000});
   const rows=await page.locator('#midi13tracks .m13track').count();
   ok(rows===13,'l’éditeur visible affiche 13 pistes réelles dans le DOM (13 lignes distinctes)');
   const roles=await page.locator('#midi13tracks .m13track').evaluateAll(es=>es.map(e=>e.dataset.role));
   ok(roles.join(',')==='kick,bass,snare,clap,closed_hat,open_hat,shaker,tom,percussion,acid_1,acid_2,lead_1,lead_2',
     'les 13 rôles canoniques sont présents dans le bon ordre');
   await page.locator('[data-role="lead_1"] .m13chord input').fill('60,64,67');
   await page.locator('[data-role="lead_1"] .m13chord button').click();
   await page.locator('[data-role="lead_2"] .m13chord input').fill('62,65,69,72');
   await page.locator('[data-role="lead_2"] .m13chord button').click();
   await page.evaluate(()=>{const roles=Array.from(document.querySelectorAll('#midi13tracks .m13track')).map(e=>e.dataset.role);for(const role of roles){const button=document.querySelector('#midi13tracks [data-role="'+role+'"] .m13step:first-child');if(button)button.click();}});
   await page.locator('#m13connect').click();
   await page.locator('#m13output').selectOption('midi13-test');
   await page.locator('#m13play').click();
   await page.waitForTimeout(180);
   const sent=await page.evaluate(()=>window.__midi13Output.sent.map(x=>x.data));
   const ons=sent.filter(b=>(b[0]&0xf0)===0x90&&b[2]>0);
   const channels=[...new Set(ons.map(b=>b[0]&15))].sort((a,b)=>a-b);
   ok(channels.join(',')==='0,1,2,3,4,5,6,7,8,9,10,11,12',
     'lecture navigateur : les 13 canaux MIDI (1–13) sont effectivement émis par le lecteur');
   ok(ons.filter(b=>b[0]===0x9b).length===3&&ons.filter(b=>b[0]===0x9c).length===4,
     'Lead 1 et Lead 2 émettent respectivement des accords de 3 et 4 notes');
   ok(sent.some(b=>(b[0]&0xf0)===0x80),'des Note-Off sont envoyés pour les notes');
   await page.locator('#m13stop').click();
   const stopped=await page.evaluate(()=>({clear:window.__midi13Output.clearCount,sent:window.__midi13Output.sent.map(x=>x.data)}));
   ok(stopped.clear===1&&stopped.sent.some(b=>b[0]===0xb0&&b[1]===123)&&stopped.sent.some(b=>b[0]===0xbc&&b[1]===123),
     'Stop vide la file MIDI et envoie CC123 sur les canaux utilisés');
   const [midDownload]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Exporter MIDI (.mid)'}).click()]);
   const midPath=await midDownload.path(), mid=fs.readFileSync(midPath);
   ok(mid.slice(0,4).toString('ascii')==='MThd'&&mid.readUInt16BE(8)===1&&mid.readUInt16BE(10)===14,
     'le bouton Export télécharge un SMF type 1 avec 14 pistes (tempo + 13 instruments)');
   const [jsonDownload]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Sauver projet JSON'}).click()]);
   const jsonPath=await jsonDownload.path(), project=JSON.parse(fs.readFileSync(jsonPath,'utf8'));
   ok(project.v3tracks&&project.v3tracks.length===13&&project.v3tracks[11].pattern.steps[0].notes.join(',')==='60,64,67',
     'le bouton Sauver JSON conserve les 13 pistes et les accords Lead');
   await page.locator('#m13play').click();
   await page.waitForTimeout(50);
   await page.evaluate(()=>{
     window.__midi13Output.state='disconnected';
     if(window.__midi13Access.onstatechange)window.__midi13Access.onstatechange({port:window.__midi13Output});
   });
   await page.waitForTimeout(30);
   ok(await page.locator('#m13stop').isDisabled()&&/déconnectée/.test(await page.locator('#m13status').textContent()),
     'déconnexion MIDI détectée : arrêt de sécurité UI exécuté');
 }catch(e){fail++;console.error('ÉCHEC  exception navigateur : '+String(e&&e.stack||e));}
 finally{
   ok(errors.length===0,'aucune exception JavaScript navigateur'+(errors.length?': '+errors.join(' | '):''));
   await browser.close();
   console.log('Résumé navigateur MIDI13 : '+pass+' réussite(s), '+fail+' échec(s)');
   if(fail)process.exit(1);
 }
})();
