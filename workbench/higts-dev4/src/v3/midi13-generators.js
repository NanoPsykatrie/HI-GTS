/* HI-GTS — générateurs MIDI13 purs.
   Contrat : generate(input) ne lit ni ne modifie S, le DOM, l'audio ou un singleton.
   Même entrée (rôle, style, tempo, graine, longueur, paramètres) => mêmes steps. */
GTS3.Midi13Generators = (() => {
  'use strict';
  const ROLES = Object.freeze([
    'kick','bass','snare','clap','closed_hat','open_hat','shaker','cymbals',
    'percussion','acid_1','acid_2','lead_1','lead_2'
  ]);
  const STYLES = Object.freeze({
    acid:    { bpm:138, minBpm:133, maxBpm:143, kick:[0,4,8,12], back:[4,12], scale:[0,1,3,5,7,8,10], swing:.00, hatDiv:2, bassDiv:4, acidDiv:2, leadDiv:4 },
    hardtek: { bpm:170, minBpm:165, maxBpm:175, kick:[0,3,6,8,11,14], back:[4,12], scale:[0,2,3,5,7,8,10], swing:.00, hatDiv:1, bassDiv:3, acidDiv:3, leadDiv:4 },
    tribe:   { bpm:163, minBpm:155, maxBpm:170, kick:[0,5,8,13], back:[4,11], scale:[0,1,4,5,7,8,10], swing:.12, hatDiv:2, bassDiv:2, acidDiv:2, leadDiv:3 },
    core:    { bpm:155, minBpm:145, maxBpm:165, kick:[0,4,7,8,12,15], back:[4,12], scale:[0,1,3,5,6,7,8,10], swing:.04, hatDiv:1, bassDiv:2, acidDiv:2, leadDiv:4 }
  });
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const finite=(n,d)=>Number.isFinite(Number(n))?Number(n):d;
  function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
  function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)|0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
  function density(value, fallback){
    // Tous les contrôles sont normalisés sur [0,1]. Une valeur >1 est saturée,
    // jamais réinterprétée comme un pourcentage (1.01 ne doit pas devenir 1.01 %).
    return clamp(finite(value,fallback),0,1);
  }
  function generate(input){
    const x=input&&typeof input==='object'?input:{}, role=x.roleId;
    const styleId=x.styleId===undefined||x.styleId===null||x.styleId===''?'acid':x.styleId;
    if(!ROLES.includes(role)) throw new TypeError('MIDI13 roleId inconnu: '+role);
    if(!Object.prototype.hasOwnProperty.call(STYLES,styleId)) throw new TypeError('MIDI13 styleId inconnu: '+styleId);
    const style=STYLES[styleId], bpm=clamp(finite(x.bpm,style.bpm),style.minBpm,style.maxBpm);
    const length=clamp(Math.round(finite(x.length,16)),1,256);
    const params=x.params&&typeof x.params==='object'?x.params:{};
    // Portée des contrôles : dens pilote la probabilité des rôles qui l'emploient ;
    // accent et slide sont des contrôles d'articulation propres aux générateurs Acid.
    const dens=density(params.dens,.72), accent=clamp(density(params.accent,.35),0,1);
    const slide=clamp(density(params.slide,.25),0,1);
    const speed=clamp((bpm-120)/100,0,1);
    const seed=hash([role,x.trackId||role,x.instrumentId||'',styleId,bpm,x.seed>>>0].join('|'));
    const random=rng(seed);
    const steps=Array.from({length},()=>({on:false,velocity:96,note:60,duration:1,accent:false,slide:false,probability:100,offset:0,ratchet:1,n:0}));
    const set=(i,values)=>{if(i>=0&&i<length)steps[i]=Object.assign({},steps[i],values,{on:true});};
    const pos=(i,a)=>a.includes(i%16);
    const vary=(a,b)=>a+Math.floor(random()*(b-a+1));
    const swingAt=i=>(i%2===1?style.swing:0);
    const scaleNote=(degree,octave)=>36+12*octave+style.scale[((degree%style.scale.length)+style.scale.length)%style.scale.length]+12*Math.floor(degree/style.scale.length);
    const kick=()=>{
      for(let i=0;i<length;i++){
        const anchor=pos(i,style.kick), pickup=(i%16===15&&styleId==='hardtek');
        if(anchor)set(i,{note:36,velocity:vary(108,124),duration:1,accent:true});
        else if(pickup&&random()<dens*.35)set(i,{note:36,velocity:vary(72,94),duration:1,probability:78});
      }
    };
    const snare=()=>{
      for(let i=0;i<length;i++)if(pos(i,style.back))set(i,{note:38,velocity:vary(100,118),duration:1,accent:true});
      if(styleId==='tribe')for(let i=0;i<length;i++)if(i%16===14&&random()<dens*.35)set(i,{note:38,velocity:vary(62,82),duration:1,probability:65});
    };
    const clap=()=>{
      for(let i=0;i<length;i++)if(pos(i,style.back)&&random()>.12)set(i,{note:39,velocity:vary(78,104),duration:1,accent:true,offset:swingAt(i)*.08});
      for(let i=0;i<length;i++)if(i%16===15&&random()<dens*.16)set(i,{note:39,velocity:vary(55,76),duration:1,probability:72});
    };
    const closedHat=()=>{
      const div=style.hatDiv;
      for(let i=0;i<length;i++)if(i%div===0&&random()<clamp(dens*(.78+speed*.22),0,1)){
        set(i,{note:42,velocity:vary(48,91)+(i%4===0?8:0),duration:.5,accent:i%4===0,offset:swingAt(i)*.12});
      }
    };
    const openHat=()=>{
      for(let i=0;i<length;i++)if((i%8===6||styleId==='hardtek'&&i%16===14)&&random()<.72){
        set(i,{note:46,velocity:vary(76,104),duration:2,accent:i%16===14,offset:swingAt(i)*.08});
      }
    };
    const shaker=()=>{
      const div=styleId==='tribe'?1:2;
      for(let i=0;i<length;i++)if(i%div===1%div&&random()<clamp(dens*(.55+speed*.35),0,1)){
        set(i,{note:70,velocity:vary(34,72),duration:.25,offset:swingAt(i)*.16,ratchet:styleId==='tribe'&&i%4===3?2:1});
      }
    };
    const cymbals=()=>{
      for(let i=0;i<length;i++)if(i%16===0||((styleId==='core'||styleId==='tribe')&&i%16===8&&random()<.7)){
        set(i,{note:i%16===0?49:51,velocity:i%16===0?vary(104,120):vary(72,94),duration:3,accent:i%16===0});
      }
    };
    const percussion=()=>{
      for(let i=0;i<length;i++){
        const tribeCell=styleId==='tribe'&&(i%5===2||i%7===4);
        const hardCell=styleId==='hardtek'&&(i%8===3||i%8===7);
        const acidCell=styleId==='acid'&&(i%6===3);
        const coreCell=styleId==='core'&&(i%4===3);
        if((tribeCell||hardCell||acidCell||coreCell)&&random()<dens){
          const note=styleId==='tribe'?vary(72,79):styleId==='core'?vary(45,50):vary(75,77);
          set(i,{note,velocity:vary(56,96),duration:1,offset:swingAt(i)*.1});
        }
      }
    };
    const bass=()=>{
      let degree=0;
      for(let i=0;i<length;i++)if(i%style.bassDiv===0&&random()<dens){
        if(random()>.55)degree=clamp(degree+(random()>.5?1:-1),0,style.scale.length-1);
        set(i,{note:clamp(scaleNote(degree,-1),0,127),velocity:vary(88,112),duration:styleId==='tribe'?3:2,accent:i%16===0,slide:false});
      }
    };
    const acid=(variant)=>{
      let degree=variant?2:0, phrase=[];
      const count=styleId==='hardtek'?5:styleId==='tribe'?8:7;
      for(let j=0;j<count;j++){
        if(j)degree=clamp(degree+(random()>.48?1:-1)*(variant?2:1),0,style.scale.length-1);
        phrase.push(scaleNote(degree,0)+(variant?5:0));
      }
      for(let i=0;i<length;i++)if(i%style.acidDiv===0&&random()<clamp(dens*(.82+speed*.18),0,1)){
        const note=phrase[Math.floor(i/style.acidDiv)%phrase.length];
        set(i,{note:clamp(note,0,127),velocity:vary(82,116)-(variant?7:0),duration:variant?1.5:1,accent:random()<accent,slide:random()<slide*(variant?.7:1),probability:styleId==='core'?88:100,offset:swingAt(i)*.06});
      }
    };
    const lead=(variant)=>{
      let degree=variant?4:1, phrase=[];
      const count=styleId==='tribe'?7:5;
      for(let j=0;j<count;j++){
        if(j)degree=clamp(degree+(random()>.5?2:-1),0,style.scale.length-1);
        phrase.push(scaleNote(degree,1)+(variant?2:0));
      }
      for(let i=0;i<length;i++)if(i%style.leadDiv===0&&random()<dens*.78){
        set(i,{note:clamp(phrase[Math.floor(i/style.leadDiv)%phrase.length],0,127),velocity:vary(68,100)-(variant?10:0),duration:variant?3:2,accent:i%16===0,offset:swingAt(i)*.05});
      }
    };
    switch(role){
      case 'kick':kick();break;
      case 'bass':bass();break;
      case 'snare':snare();break;
      case 'clap':clap();break;
      case 'closed_hat':closedHat();break;
      case 'open_hat':openHat();break;
      case 'shaker':shaker();break;
      case 'cymbals':cymbals();break;
      case 'percussion':percussion();break;
      case 'acid_1':acid(0);break;
      case 'acid_2':acid(1);break;
      case 'lead_1':lead(0);break;
      case 'lead_2':lead(1);break;
    }
    return {steps,meta:{generator:'midi13:'+role,seed,styleId,roleId:role,bpm,length}};
  }
  return Object.freeze({ROLES,STYLES,generate});
})();