/* ---------- Interface : pistes, pas, inspecteur, tête de lecture ---------- */
let S=null,sel=null,dl=null,saveT=null;
const $=id=>document.getElementById(id);
const T={};
function h(tag,props,...kids){
  const e=document.createElement(tag);
  for(const k in props||{}){const v=props[k];
    if(k==='class')e.className=v;else if(k==='text')e.textContent=v;
    else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);
    else if(v!==false&&v!=null)e.setAttribute(k,v===true?'':v);}
  kids.flat().forEach(c=>{if(c!=null)e.append(c);});
  return e;
}
function changed(){if(typeof updCycle==='function')updCycle();clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem('pgl1',GTS3.canonicalProjectJSON(S));}catch(e){if(typeof msg==='function')msg('Sauvegarde automatique impossible : '+(e&&e.message?e.message:'erreur de sérialisation')+'.');}},400);} /* V3: persistance canonique du projet et diagnostic d'échec */
function flushProjectSave(){clearTimeout(saveT);saveT=null;try{localStorage.setItem('pgl1',GTS3.canonicalProjectJSON(S));return true;}catch(e){if(typeof msg==='function')msg('Sauvegarde immédiate impossible : '+(e&&e.message?e.message:'erreur de sérialisation')+'.');return false;}} /*V3*/
window.addEventListener('pagehide',flushProjectSave); /*V3*/
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushProjectSave();}); /*V3*/
const cols=()=>$('seq').clientWidth>=700?16:8;
const mutAmt=()=>+$('muta').value/100;
/* v2 : annuler / rétablir (40 niveaux) — instantanés JSON complets de S ; vidés par un nouveau geste. */
const undoStack=[],redoStack=[];
function updUndoUi(){const u=$('undo'),r=$('redo');if(u)u.disabled=!undoStack.length;if(r)r.disabled=!redoStack.length;}
function pushUndo(){try{undoStack.push(JSON.stringify(S));if(undoStack.length>40)undoStack.shift();redoStack.length=0;}catch(e){}updUndoUi();}
function restoreState(str){if(playing)togglePlay();S=migrate(JSON.parse(str));sel=null;buildTracks();refreshControls();syncFx();changed();}
function undo(){if(!undoStack.length)return;redoStack.push(JSON.stringify(S));restoreState(undoStack.pop());updUndoUi();msg('Annulé.');}
function redo(){if(!redoStack.length)return;undoStack.push(JSON.stringify(S));restoreState(redoStack.pop());updUndoUi();msg('Rétabli.');}

/* v2.2 (B3) : pendant une lecture AVEC évolution, la grille montre le pattern évolué (PS.P) et les commandes qui réécrivent la base S
   n'ont aucun effet audible jusqu'à l'arrêt. Elles sont donc verrouillées (message + contrôles désactivés) au lieu de modifier S en silence.
   Restent actifs : Lock, Mute, réglages d'évolution, tempo, swing, tonalité, gamme, capture A/B, « Capturer l'évolué ». */
function structLocked(){return !!(playing&&PS&&PS.P);}
function structBlocked(label){
  if(!structLocked())return false;
  msg("Lecture avec évolution : « "+label+" » est verrouillé (la base n'est pas ce qui est joué). Arrête la lecture, ou utilise « Capturer l'évolué ».");
  return true;
}
function syncStructLock(){
  const b=structLocked(),tip=b?"Verrouillé pendant la lecture avec évolution":"";
  ['style','seed','genall','mutall','derive','cStab','cVari','cCplx','cChaos'].forEach(id=>{const e=$(id);if(e){e.disabled=b;e.title=tip;}});
  const ok=!!(S.A&&S.B),m=$('morph');if(m){m.disabled=b||!ok;m.title=tip;}
  const q=$('mq');if(q)[...q.children].forEach(x=>{x.disabled=b||!ok;x.title=tip;});
  S.tracks.forEach(t=>{const R=T[t.id];if(!R)return;[R.lenSel,R.gen,R.mut].forEach(e=>{if(e){e.disabled=b;e.title=tip;}});});
}
function buildTracks(){
  const root=$('seq');root.textContent='';
  Object.keys(T).forEach(k=>delete T[k]);
  S.tracks.forEach(t=>{
    const lenSel=h('select',{'aria-label':'Longueur '+t.name,onchange:()=>{if(structBlocked('Longueur')){lenSel.value=t.len;return;}pushUndo();resizeTrack(t,+lenSel.value);if(sel&&sel.id===t.id)sel=null;syncAll();changed();}},
      LENS.map(n=>h('option',{value:n,text:n+' pas'})));
    const dens=h('input',{type:'range',min:0,max:100,'aria-label':'Densité '+t.name,oninput:()=>{t.dens=+dens.value;changed();}});
    const gen=h('button',{class:'btn sm',type:'button',text:'Gen','aria-label':'Générer '+t.name,onclick:()=>{if(structBlocked('Gen'))return;pushUndo();if(v3Gen(t)){fixSel();syncAll();changed();return;}/*V3*/t.core=[];t.steps=genTrack(S,t,trackRng(S,t,++S.gen));fixSel();syncAll();changed();}});/*V3 accroche : Gen en mode V3*/
    const mut=h('button',{class:'btn sm',type:'button',text:'Mut','aria-label':'Muter '+t.name,onclick:()=>{if(structBlocked('Mut'))return;pushUndo();mutateTrack(S,t,mutAmt(),rng((Math.random()*1e9)|0));fixSel();syncAll();changed();}});
    const lock=h('button',{class:'btn sm',type:'button',text:'Lock','aria-pressed':'false',onclick:()=>{t.lock=t.lock?0:1;syncTrack(t);changed();}});
    const mute=h('button',{class:'btn sm',type:'button',text:'Mute','aria-pressed':'false',onclick:()=>{t.mute=t.mute?0:1;syncTrack(t);changed();}});
    const evoSel=h('select',{'aria-label':'Évolution '+t.name,title:'Évolution de cette piste',onchange:()=>{
        const v=+evoSel.value;if(v<0){t.evo=0;}else{t.evo=1;t.evoEvery=v;}changed();}},
      [['0','Évo : globale'],['-1','Évo : non'],['1','Évo : 1 mes.'],['2','Évo : 2 mes.'],['4','Évo : 4 mes.'],['8','Évo : 8 mes.'],['16','Évo : 16 mes.'],['32','Évo : 32 mes.']].map(([v,l])=>h('option',{value:v,text:l})));
    const head=h('div',{class:'th'},h('span',{class:'tn',text:t.name}),lenSel,evoSel,
      h('label',{class:'dens'},h('span',{class:'lbl',text:'Dens.'}),dens),h('div',{class:'btns'},gen,mut,lock,mute));
    const grid=h('div',{class:'steps',role:'group','aria-label':'Pas '+t.name});
    grid.addEventListener('click',ev=>{const c=ev.target.closest('.cell');if(c)tapStep(t,+c.dataset.i);});
    const el=h('div',{class:'trk'+(t.type==='drum'?'':' mel'),'data-id':t.id},head,grid);
    root.append(el);
    T[t.id]={el,grid,lenSel,evoSel,dens,lock,mute,gen,mut,cells:[],ph:-1,cols:0};
  });
  syncAll();
}
function renderSteps(t){
  const R=T[t.id];R.cols=cols();R.grid.style.setProperty('--cols',R.cols);R.grid.textContent='';R.cells=[];R.ph=-1;
  t.steps.forEach((s,i)=>{
    const c=h('button',{class:'cell',type:'button','data-i':i,'aria-label':t.name+' pas '+(i+1)});
    R.cells.push(c);R.grid.append(c);paintCell(t,i);
  });
}
function paintCell(t,i){
  const R=T[t.id],s=t.steps[i],c=R.cells[i];if(!c)return;
  c.className='cell'+(Math.floor(i/4)%2?' b':'')+(s.on?' on':'')+(s.on&&s.a?' acc':'')+(s.on&&s.s?' sld':'')
    +(sel&&sel.id===t.id&&sel.i===i?' sel':'')+(R.ph===i?' ph':'');
  c.style.setProperty('--vel',45+55*s.v/127);
  c.textContent=s.on&&t.type!=='drum'?noteName(pitch(S,t,s)):'';
  c.setAttribute('aria-pressed',s.on?'true':'false');
}
function paintAll(){viewTracks().forEach(t=>t.steps.forEach((_,i)=>paintCell(t,i)));}
function syncTrack(t,vt){
  const R=T[t.id];R.lenSel.value=t.len;R.dens.value=t.dens;R.evoSel.value=t.evo?String(t.evoEvery||0):'-1';
  R.lock.setAttribute('aria-pressed',String(!!t.lock));R.mute.setAttribute('aria-pressed',String(!!t.mute));
  R.el.classList.toggle('dim',!!t.mute||!!(vt&&vt.off));
}
function fixSel(){if(sel){const t=tr(S,sel.id),s=t&&t.steps[sel.i];if(!s||!s.on)sel=null;}}
function syncAll(){
  fixSel();
  viewTracks().forEach(t=>{const R=T[t.id];if(R.cells.length!==t.len||R.cols!==cols())renderSteps(t);else t.steps.forEach((_,i)=>paintCell(t,i));syncTrack(tr(S,t.id),t);});
  renderInsp();syncStructLock();
}
function audition(t,s,i){
  if(!s.on)return;initAudio();ac.resume();
  if(internal)voice(stepEvent(S,t,s,i),ac.currentTime+.01,stepSec(S.bpm));
}
function tapStep(t,i){
  if(playing&&PS.P){msg('Lecture avec évolution : la grille montre le pattern évolué (lecture seule). Arrête la lecture, ou utilise « Capturer l\'évolué ».');return;}
  const s=t.steps[i];
  if(!s.on){s.on=1;s.v=t.type==='drum'?t.vel:100;sel={id:t.id,i};}
  else if(sel&&sel.id===t.id&&sel.i===i){s.on=0;sel=null;}
  else sel={id:t.id,i};
  paintAll();renderInsp();audition(t,s,i);changed();
}
function renderInsp(){
  const box=$('insp');box.textContent='';
  if(playing&&PS.P){box.append(h('p',{class:'hint',text:'Lecture avec évolution : inspecteur indisponible (le pattern affiché évolue).'}));return;}
  if(!sel){box.append(h('p',{class:'hint',text:'Touche un pas pour régler sa note, son accent, son slide, sa vélocité ou sa probabilité.'}));return;}
  const t=tr(S,sel.id),s=t.steps[sel.i],mel=t.type!=='drum',row=h('div',{class:'row'});
  const upd=()=>{paintAll();renderInsp();audition(t,s,sel.i);changed();};
  const stp=(label,val,fn)=>h('div',{class:'f'},h('span',{class:'lbl',text:label}),
    h('div',{class:'stp'},h('button',{type:'button','aria-label':label+' moins',text:'−',onclick:()=>fn(-1)}),h('output',{text:val}),h('button',{type:'button','aria-label':label+' plus',text:'+',onclick:()=>fn(1)})));
  const tog=(label,on,fn)=>h('button',{class:'btn',type:'button','aria-pressed':String(!!on),text:label,onclick:fn});
  row.append(h('div',{class:'f'},h('span',{class:'lbl',text:'Pas'}),h('output',{text:`${t.name} · ${sel.i+1}/${t.len}`})));
  if(mel){
    row.append(stp('Note',noteName(pitch(S,t,s)),d=>{s.n=clamp(s.n+d,-4,9);upd();}));
    row.append(stp('Octave',(s.o>0?'+':'')+s.o,d=>{s.o=clamp(s.o+d,-2,2);upd();}));
  }
  if(t.type==='acid'){row.append(tog('Accent',s.a,()=>{s.a=s.a?0:1;upd();}),tog('Slide',s.s,()=>{s.s=s.s?0:1;upd();}));}
  if(t.type!=='drum')row.append(stp(t.type==='lead'?'Longueur':'Gate',s.l+' pas',d=>{s.l=clamp(s.l+d,1,8);upd();}));
  if(t.id==='hat')row.append(tog('Ouvert',s.n===1,()=>{s.n=s.n===1?0:1;upd();}));
  if(t.id==='perc')row.append(stp('Voix','V'+(s.n+1),d=>{s.n=clamp(s.n+d,0,3);upd();}));
  row.append(stp('Vélocité',s.v,d=>{s.v=clamp(s.v+d*8,30,127);upd();}));
  row.append(stp('Probabilité',s.p+' %',d=>{s.p=clamp(s.p+d*10,10,100);upd();}));
  box.append(row);
}
/* tête de lecture */
function clearPlayhead(){S.tracks.forEach(t=>{const R=T[t.id],c=R.cells[R.ph];if(c)c.classList.remove('ph');R.ph=-1;});$('pos').textContent='MES 01 · 1';}
function setPlayhead(tk){
  S.tracks.forEach(t=>{
    const R=T[t.id],i=tk%t.len;
    if(R.ph!==i){if(R.cells[R.ph])R.cells[R.ph].classList.remove('ph');R.ph=i;if(R.cells[i])R.cells[i].classList.add('ph');}
  });
  $('pos').textContent='MES '+String(Math.floor(tk/16)+1).padStart(2,'0')+' · '+(Math.floor(tk%16/4)+1);
}
function frame(){
  if(playing&&ac){while(pq.length&&pq[0].t<=ac.currentTime)setPlayhead(pq.shift().tick);}
  if(uiDirty){uiDirty=false;syncAll();}
  requestAnimationFrame(frame);
}
