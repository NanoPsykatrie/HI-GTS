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
function flushProjectSave(){clearTimeout(saveT);saveT=null;try{localStorage.setItem('pgl1',GTS3.canonicalProjectJSON(S));return true;}catch(e){if(typeof msg==='function')msg('Sauvegarde immédiate impossible : '+(e&&e.message?e.message:'erreur de sérialisation')+'.');return false;}}
window.addEventListener('pagehide',flushProjectSave);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushProjectSave();});
