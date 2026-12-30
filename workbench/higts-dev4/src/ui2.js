/* ---------- Panneaux, morph, évolution, export, MIDI live, démarrage ---------- */
function msg(t){$('msg').textContent=t;}
/* v2.2 (B4) : la validation est portée par sanitizeState (engine.js). validState reste disponible (compatibilité). */
function validState(o){try{return sanitizeState(o).ok;}catch(e){return false;}}
function noteSummary(notes){return notes.length?" "+notes.length+" correction(s) automatique(s) : "+notes.slice(0,3).join(' ; ')+(notes.length>3?" …":"")+".":"";}
/* Charge un projet déjà assaini ; en cas d'exception pendant la construction de l'interface, l'état précédent est rétabli. */
function adoptState(next,okMsg){
  const prev=JSON.stringify(S);
  try{S=migrate(next);sel=null;buildTracks();refreshControls();syncFx();changed();return true;}
  catch(x){try{S=migrate(JSON.parse(prev));sel=null;buildTracks();refreshControls();syncFx();}catch(y){}
    msg("Projet refusé : construction de l'interface impossible. Le projet précédent est conservé.");return false;}
}
function togglePlay(){
  if(playing){stopPlay();clearPlayhead();}else startPlay();
  $('play').setAttribute('aria-pressed',String(playing));
  $('capEvo').disabled=!(playing&&PS.P);syncStructLock();
  if(playing&&PS.P)msg("Lecture avec évolution : style, seed, générer, muter, longueurs, macros, morph et dériver sont verrouillés. Lock, Mute et les réglages d'évolution restent actifs.");
}
function syncMorphUi(){
  const ok=!!(S.A&&S.B);
  $('capA').setAttribute('aria-pressed',String(!!S.A));$('capB').setAttribute('aria-pressed',String(!!S.B));
  $('morph').disabled=!ok||structLocked();$('morph').value=S.morph||0;$('morphv').textContent=(S.morph||0)+" %";
  [...$('mq').children].forEach(b=>{b.disabled=!ok||structLocked();});
  $('morphhint').textContent=ok?"A et B sont capturés. Glisse pour passer de l'un à l'autre.":"Capture A, puis B (ou dérive B de A), puis glisse. Le morph réécrit les pistes non verrouillées.";
}
function refreshControls(){
  $('bpm').value=S.bpm;$('bpmv').textContent=S.bpm;$('swing').value=S.swing;$('swingv').textContent=S.swing+" %";
  $('style').value=S.style;$('root').value=S.root;$('scale').value=S.scale;$('seed').value=S.seed;
  $('evoOn').checked=!!S.evo.on;$('evoBars').value=S.evo.bars;
  $('evoAmt').value=Math.round(S.evo.amt*100);$('evoAmtV').textContent=Math.round(S.evo.amt*100)+" %";
  $('evoInc').disabled=!S.evo.on;
  $('evoRet').value=String(S.evo.ret||0);$('evoLayers').checked=!!S.evo.layers;
  $('mutav').textContent=$('muta').value+" %";
  CH.forEach(([k,id])=>{$(id).value=Math.round(S.char[k]*100);$(id+'V').textContent=Math.round(S.char[k]*100)+" %";});
  $('charHint').textContent=ENGINES[S.style]?"Moteur « "+STYLES[S.style].label+" » : ces curseurs règlent la génération (au relâchement, les pistes non verrouillées sont régénérées ; Annuler les rétablit) et la résistance du noyau de la phrase à la mutation.":"Le moteur « "+STYLES[S.style].label+" » est encore le générateur v1 : ces curseurs n'ont pas d'effet sur la génération (Stabilité agit seulement si un noyau protégé existe).";
  $('capEvo').disabled=!(playing&&PS.P);updUndoUi();updCycle();syncMorphUi();buildRoute();v3Sync();/*V3 accroche : panneau V3*/
}
/* v2 : macros « Caractère » : [clé dans S.char, id du curseur] */
const CH=[['stab','cStab'],['vari','cVari'],['cplx','cCplx'],['chaos','cChaos']];
/* v2 : information de réalignement (PPCM des longueurs de pistes non muettes) */
function updCycle(){
  const el=$('cycleInfo');if(!el)return;
  const st=cycleSteps(S),b=st/16,bars=$('bars').value==='cycle'?b:+$('bars').value;
  el.textContent="Cycle exact des pistes actives : "+st+" pas = "+b+" mesure"+(b>1?"s":"")+". "+((bars*16)%st===0?"La durée choisie est alignée : l'export reboucle en phase.":"La durée choisie n'est pas un multiple du cycle : au rebouclage, certaines pistes sautent de phase.");
}
/* v2.1 : panneau Routage MIDI (canal, Program Change, CC par piste) */
function buildRoute(){
  const box=$('route');if(!box)return;box.textContent='';
  const warn=()=>{
    const used={};S.tracks.forEach(t=>{(used[t.ch]=used[t.ch]||[]).push(t.name);});
    const d=Object.keys(used).filter(c=>used[c].length>1).map(c=>"canal "+c+" : "+used[c].join(' + '));
    $('routeMsg').textContent=d.length?"Canaux partagés ("+d.join(' ; ')+"). Autorisé ; sur un même canal, les pistes jouent le même instrument.":"";
  };
  S.tracks.forEach(t=>{
    const ch=h('select',{'aria-label':'Canal '+t.name,onchange:()=>{pushUndo();t.ch=+ch.value;warn();changed();}},
      Array.from({length:16},(_,i)=>h('option',{value:i+1,text:'Canal '+(i+1)})));ch.value=t.ch;
    const pc=h('input',{class:'pcv',type:'number',min:0,max:127,placeholder:'PC','aria-label':'Program Change '+t.name,value:t.pc>=0?t.pc:''});
    pc.onchange=()=>{pushUndo();const v=pc.value===''?-1:Math.round(+pc.value);t.pc=(v>=0&&v<=127)?v:-1;pc.value=t.pc>=0?t.pc:'';changed();};
    const cc=h('input',{class:'ccv',type:'text',placeholder:'CC  74=100, 71=40','aria-label':'CC '+t.name,value:ccText(t.cc)});
    cc.onchange=()=>{const r=parseCC(cc.value);if(r===null){cc.classList.add('bad');$('routeMsg').textContent="CC invalide : format « numéro=valeur », 0–127, 8 au maximum.";return;}
      cc.classList.remove('bad');pushUndo();t.cc=r;cc.value=ccText(r);warn();changed();};
    box.append(h('div',{class:'rt'},h('span',{class:'tn',text:t.name}),ch,pc,cc));
  });
  warn();
}
async function saveFile(name,data,note){
  if(!dl){msg("Téléchargement indisponible dans cette vue. Ouvre la page dans claude.ai pour exporter.");return;}
  try{await dl.save({filename:name,data});msg("Enregistré : "+name+(note?" ("+note+")":""));}
  catch(e){const c=e&&e.code;msg(c==="declined"?"Enregistrement annulé.":"Enregistrement impossible"+(c?" ("+c+")":"")+".");}
}
function fname(ext){
  return("psykatrie-lab_"+NOTE_NAMES[S.root]+"_"+S.scale+"_"+S.bpm+"bpm").replace(/#/g,"s").replace(/[^A-Za-z0-9_-]+/g,"-").replace(/-+$/,"")+"."+ext;
}
function bindPanels(){
  let morphUndone=false;
  const doMorph=v=>{if(structBlocked('Morph')){syncMorphUi();return;}if(!morphUndone){pushUndo();morphUndone=true;}S.morph=v;morphTo(S,S.A,S.B,v/100);syncAll();syncMorphUi();changed();};
  const regen=()=>{if(S.midi13&&S.midi13.mode==='midi13')v3All();else generateAll(S);sel=null;refreshControls();syncAll();changed();};/*V3 accroche : Tout générer / style / seed*/
  const fill=(id,items)=>items.forEach(([v,l])=>$(id).append(h('option',{value:v,text:l})));
  fill('style',Object.keys(STYLES).map(k=>[k,STYLES[k].label]));
  fill('root',NOTE_NAMES.map((n,i)=>[i,n]));
  fill('scale',Object.keys(SCALES).map(k=>[k,k]));
  [0,10,30,50,80,100].forEach(v=>$('mq').append(h('button',{class:'btn sm',type:'button',text:v+" %",onclick:()=>doMorph(v)})));
  $('play').onclick=togglePlay;
  $('bpm').oninput=e=>{S.bpm=+e.target.value;$('bpmv').textContent=S.bpm;syncFx();changed();};
  $('swing').oninput=e=>{S.swing=+e.target.value;$('swingv').textContent=S.swing+" %";changed();};
  $('style').onchange=e=>{if(structBlocked('Style')){e.target.value=S.style;return;}pushUndo();applyStyle(S,e.target.value);syncFx();regen();};
  $('root').onchange=e=>{S.root=+e.target.value;syncAll();changed();};
  $('scale').onchange=e=>{S.scale=e.target.value;syncAll();changed();};
  $('seed').onchange=e=>{if(structBlocked('Seed')){e.target.value=S.seed;return;}pushUndo();S.seed=clamp(Math.floor(+e.target.value)||0,0,999999);regen();};
  $('genall').onclick=()=>{if(structBlocked('Tout générer'))return;pushUndo();S.seed=100+Math.floor(Math.random()*899900);regen();};
  $('muta').oninput=e=>{$('mutav').textContent=e.target.value+" %";};
  $('mutall').onclick=()=>{if(structBlocked('Muter tout'))return;pushUndo();S.tracks.forEach(t=>{if(!t.lock)mutateTrack(S,t,mutAmt(),rng((Math.random()*1e9)|0));});syncAll();changed();};
  $('capA').onclick=()=>{S.A=snap(S);syncMorphUi();changed();};
  $('capB').onclick=()=>{S.B=snap(S);syncMorphUi();changed();};
  $('derive').onclick=()=>{
    if(structBlocked('Dériver B de A'))return;pushUndo();if(!S.A)S.A=snap(S);
    const amt=+$('dAmt').value/100,r=rng((Math.random()*1e9)|0),clone=o=>JSON.parse(JSON.stringify(o));
    const D={...S,tracks:S.tracks.map(t=>{const a=S.A.tracks.find(x=>x.id===t.id);return{...t,len:a.len,steps:clone(a.steps)};})};
    D.tracks.forEach(t=>{if(!t.lock)mutateTrack(D,t,amt,r);});
    S.B=snap(D);S.morph=0;morphTo(S,S.A,S.B,0);syncAll();syncMorphUi();changed();
  };
  $('morph').oninput=e=>doMorph(+e.target.value);
  $('morph').addEventListener('change',()=>{morphUndone=false;});   // un geste de curseur = un seul niveau d'annulation
  $('evoOn').onchange=e=>{S.evo.on=e.target.checked?1:0;$('evoInc').disabled=!S.evo.on;changed();};
  $('evoBars').onchange=e=>{S.evo.bars=+e.target.value;changed();};
  $('evoRet').onchange=e=>{S.evo.ret=+e.target.value;changed();};
  $('evoLayers').onchange=e=>{S.evo.layers=e.target.checked?1:0;changed();};
  $('capEvo').onclick=()=>{
    if(!(playing&&PS.P))return;pushUndo();
    S.tracks.forEach((t,i)=>{if(!t.lock){t.len=PS.P.tracks[i].len;t.steps=JSON.parse(JSON.stringify(PS.P.tracks[i].steps));}});
    S.tracks.forEach((t,i)=>{if(!t.lock&&PS.B){PS.B.tracks[i]={id:t.id,len:t.len,steps:JSON.parse(JSON.stringify(t.steps))};}});   // v2.2 (D4) : la base de « retour » devient le pattern capturé
    msg("Pattern évolué capturé dans la base ; le retour d'évolution revient désormais à ce pattern (Annuler le rétablit).");changed();
  };
  CH.forEach(([k,id])=>{
    $(id).oninput=e=>{$(id+'V').textContent=e.target.value+" %";};
    $(id).onchange=e=>{
      if(structBlocked('Caractère')){e.target.value=Math.round(S.char[k]*100);$(id+'V').textContent=e.target.value+" %";return;}
      pushUndo();S.char[k]=+e.target.value/100;
      if(ENGINES[S.style]||(S.midi13&&S.midi13.mode==='midi13')){if(S.midi13&&S.midi13.mode==='midi13')v3All();else generateAll(S);sel=null;syncAll();}/*V3 accroche : Caractère*/
      changed();
    };
  });
  $('undo').onclick=undo;$('redo').onclick=redo;
  $('bars').onchange=updCycle;
  $('evoAmt').oninput=e=>{S.evo.amt=+e.target.value/100;$('evoAmtV').textContent=e.target.value+" %";changed();};
  ['cut','res','dly','vol'].forEach(k=>{$(k).value=Math.round(fx[k]*100);$(k).oninput=e=>{const v=+e.target.value/100;if(typeof I5==='undefined'||I5.snd==='v2')fx[k]=v;else if(I5.previewFx){I5.previewFx[k]=v;if(typeof v3DualPreviewGesture==='function')v3DualPreviewGesture(k);}syncFx();};}); /*V3 H2: en V2 les sliders pilotent fx ; en GTS ils pilotent les overlays volatils previewFx.*/
  $('expMid').onclick=async()=>{
    const bars=$('bars').value==='cycle'?cycleBars(S):+$('bars').value;
    if(bars>256){msg("Le cycle exact dépasse 256 mesures : raccourcis une longueur de piste ou mets une piste en Mute.");return;}
    const files=exportFiles(S,bars,$('evoInc').checked&&!!S.evo.on);
    await saveFile(fname("zip"),new Blob(makeZip(files),{type:"application/zip"}),files.filter(f=>f.name.endsWith(".mid")).length+" fichiers MIDI, "+bars+" mesures");
  };
  $('expJson').onclick=()=>saveFile("projet-psykatrie.json",JSON.stringify(GTS3.toProject(S)),"projet");/*V3 accroche : format projet V3*/
  $('loadJson').onchange=e=>{
    const f=e.target.files[0];if(!f)return;
    const r=new FileReader();
    r.onload=()=>{
      let o;try{o=JSON.parse(r.result);}catch(x){msg("Projet refusé : fichier JSON illisible. Rien n'a été modifié.");return;}
      const res=GTS3.sanitizeProject(o);/*V3 accroche : lecture V2 ou V3*/
      if(!res.ok){msg("Projet refusé : "+res.error+". Rien n'a été modifié.");return;}
      pushUndo();if(playing)togglePlay();
      if(adoptState(res.state))msg("Projet chargé."+noteSummary(res.notes));else undoStack.pop();updUndoUi();
    };
    r.readAsText(f);e.target.value="";
  };
  $('midiBtn').onclick=async()=>{
    try{
      const a=await navigator.requestMIDIAccess(),outs=[...a.outputs.values()];
      if(!outs.length){msg("Aucune sortie MIDI détectée. Branche ton interface puis réessaie.");return;}
      const s=$('midiSel');s.textContent="";outs.forEach((o,i)=>s.append(h('option',{value:i,text:o.name})));
      s.disabled=false;midiStopAll();midiOut=outs[0];s.onchange=()=>{midiStopAll();midiOut=outs[+s.value];midiInit();};   // v2.2 (B2) : on referme proprement l'ancienne sortie avant de changer
      msg("Sortie MIDI active : "+outs[0].name+". Program Change et CC envoyés au démarrage de la lecture.");
    }catch(e){msg("Web MIDI n'est pas disponible dans cette vue. L'export .mid reste disponible.");}
  };
  $('intAudio').onchange=e=>{internal=e.target.checked;};
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&!/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)){
      if(e.code==="KeyZ"&&!e.shiftKey){e.preventDefault();undo();}else if(e.code==="KeyY"||(e.code==="KeyZ"&&e.shiftKey)){e.preventDefault();redo();}
    }
    if(e.code==="Space"&&!/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(document.activeElement.tagName)){e.preventDefault();togglePlay();}
  });
  let rt;window.addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(syncAll,150);});
  window.addEventListener('load',syncAll);
}
/* v2.2 (B4) : démarrage tolérant. Un projet enregistré illisible ou invalide n'empêche plus l'application de démarrer :
   la copie brute est conservée dans « pgl1.corrupt » (sans écraser une sauvegarde précédente), « pgl1 » est retiré, l'application démarre sur un projet neuf. */
function quarantine(raw){
  let kept=false;
  try{if(localStorage.getItem('pgl1.corrupt')===null){localStorage.setItem('pgl1.corrupt',raw);kept=true;}localStorage.removeItem('pgl1');}catch(e){}
  return kept;
}
function loadSaved(){
  let raw=null;try{raw=localStorage.getItem('pgl1');}catch(e){}
  if(raw===null)return{state:null,notes:[],message:null};
  let err=null,o;try{o=JSON.parse(raw);}catch(e){err="JSON illisible";}
  if(err===null){let r;try{r=GTS3.sanitizeProject(o);}catch(e){r={ok:false,error:"validation impossible"};}/*V3 accroche : restauration V2 ou V3*/
    if(r.ok)return{state:migrate(r.state),notes:r.notes,message:r.notes.length?"Projet enregistré restauré."+noteSummary(r.notes):null};
    err=r.error;}
  const kept=quarantine(raw);
  return{state:null,notes:[],message:"Le projet enregistré était invalide ("+err+"). Démarrage sur un projet neuf ; "+(kept?"la copie brute est conservée (pgl1.corrupt).":"une sauvegarde précédente (pgl1.corrupt) existe déjà : la copie brute n'a pas été conservée.")};
}
const boot=loadSaved();
S=boot.state||newState();
let bootMsg=boot.message;
try{buildTracks();}
catch(e){let raw=null;try{raw=JSON.stringify(S);}catch(x){}
  const kept=raw?quarantine(raw):false;S=newState();buildTracks();
  bootMsg="Le projet enregistré a fait échouer la construction de l'interface. Démarrage sur un projet neuf"+(kept?" ; copie conservée (pgl1.corrupt).":".");}
v3Init();/*V3 accroche : création du panneau V3*/
bindPanels();refreshControls();syncFx();requestAnimationFrame(frame);if(bootMsg)msg(bootMsg);
if(window.claude&&window.claude.use){window.claude.use('downloads').then(d=>{dl=d;}).catch(()=>{});}
