/* HI-GTS — générateurs MIDI13 purs.
   Aucun accès à S, DOM, audio ou état global. Même entrée => même pattern.
   Les identités de piste sont incorporées à la graine afin d'isoler les flux. */
GTS3.Midi13Generators = (() => {
  'use strict';
  const ROLES = Object.freeze(['kick','bass','snare','clap','closed_hat','open_hat','shaker','cymbals','percussion','acid_1','acid_2','lead_1','lead_2']);
  const STYLES = Object.freeze({
    acid:    {kick:[0,4,8,12], back:[4,12], hat:2, swing:0, scale:[0,2,3,5,7,8,10], root:36},
    hardtek: {kick:[0,3,6,8,11,14], back:[4,12], hat:1, swing:0, scale:[0,2,3,5,7,8,10], root:36},
    tribe:   {kick:[0,5,8,13], back:[4,11], hat:2, swing:1, scale:[0,2,3,5,7,9,10], root:36},
    core:    {kick:[0,4,7,8,12,15], back:[4,12], hat:1, swing:0, scale:[0,1,3,5,7,8,10], root:36}
  });
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
  function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)|0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
  function generate(input){
    const x=input||{}, role=x.roleId, styleId=STYLES[x.styleId]?x.styleId:'acid';
    if(!ROLES.includes(role)) throw new TypeError('MIDI13 roleId inconnu: '+role);
    const style=STYLES[styleId], length=clamp(Math.round(+x.length||16),1,256);
    const params=x.params||{}, dens=clamp(Number.isFinite(+params.dens)?+params.dens:0.72,0,1);
    const seed=(hash(role+'|'+(x.trackId||role)+'|'+(x.instrumentId||'')+'|'+styleId+'|'+(x.seed>>>0))>>>0);
    const random=rng(seed), steps=Array.from({length},()=>({on:false,velocity:100,note:60,duration:1,accent:false,slide:false,probability:100,offset:0,ratchet:1,n:0}));
    const set=(i,o)=>{if(i<length)steps[i]=Object.assign({},steps[i],o,{on:true});};
    const at=(a,i)=>a.includes(i%16);
    const variation=()=>random();
    const kick=()=>{for(let i=0;i<length;i++)if(at(style.kick,i)&&variation()<(.88+dens*.12))set(i,{note:36,velocity:108+Math.floor(random()*20),duration:1});};
    const backbeat=(isClap)=>{for(let i=0;i<length;i++)if(at(style.back,i)&&(isClap?random()>.22:true))set(i,{note:isClap?39:38,velocity:isClap?82:108,duration:1,offset:isClap?0.015:0});};
    const hats=(open)=>{for(let i=0;i<length;i++){const beat=open?(i%8===6):(i%style.hat===0);if(beat&&random()<(open?.58:dens))set(i,{note:open?46:42,velocity:open?88:55+Math.floor(random()*40),duration:open?2:1,accent:!open&&i%4===0,offset:style.swing&&i%2?0.08:0});}};
    const shaker=()=>{for(let i=0;i<length;i++)if(i%2===1&&random()<dens)set(i,{note:70,velocity:38+Math.floor(random()*38),duration:0.5,offset:style.swing?0.08:0});};
    const cymbals=()=>{for(let i=0;i<length;i++)if(i%16===0||i%16===8&&styleId!=='acid')set(i,{note:i%16===0?49:51,velocity:i%16===0?112:82,duration:3});};
    const percussion=()=>{for(let i=0;i<length;i++)if((i%7===3||i%8===6)&&random()<dens)set(i,{note: random()>.5? percNote(role,styleId): percNote(role,styleId)+2,velocity:62+Math.floor(random()*35),duration:1});};
    const percNote=(_,s)=>s==='tribe'?75:s==='core'? tomNote(random()): percBase(random());
    const percBase=r=>r>.5?76:77, tomNote=r=>r>.5?45:47;
    const melodic=(lead,variant)=>{
      const scale=style.scale, root=style.root+(lead?12:0)+(variant?5:0), phrase=[];
      const count=lead? (styleId==='tribe'?7:5) : (styleId==='hardtek'?5:7);
      let degree=variant?2:0;
      for(let j=0;j<count;j++){if(j)degree=clamp(degree+(random()>.55?1:-1)*(lead?2:1),0,scale.length-1);phrase.push(root+scale[degree]);}
      const spacing=lead?(styleId==='tribe'?3:4):(styleId==='hardtek'?3:2);
      for(let i=0;i<length;i++)if(i%spacing===0&&random()<(lead?.72:dens)){
        const ix=Math.floor(i/spacing)%phrase.length, note=phrase[ix];
        set(i,{note,velocity:lead?78+Math.floor(random()*30):90+Math.floor(random()*35),duration:lead?2:1,accent:!lead&&i%4===0,slide:!lead&&i%spacing===0&&random()>.68,offset:style.swing&&i%2?0.06:0});
      }
    };
    switch(role){
      case 'kick':kick();break;
      case 'bass':melodic(false,0);steps.forEach(s=>{if(s.on){s.note-=12;s.duration=2;s.slide=false;}});break;
      case 'snare':backbeat(false);break;
      case 'clap':backbeat(true);break;
      case 'closed_hat':hats(false);break;
      case 'open_hat':hats(true);break;
      case 'shaker':shaker();break;
      case 'cymbals':cymbals();break;
      case 'percussion':percussion();break;
      case 'acid_1':melodic(false,0);break;
      case 'acid_2':melodic(false,1);steps.forEach(s=>{if(s.on){s.velocity=clamp(s.velocity-8,1,127);s.slide=!s.slide;}});break;
      case 'lead_1':melodic(true,0);break;
      case 'lead_2':melodic(true,1);steps.forEach(s=>{if(s.on){s.duration=3;s.velocity=clamp(s.velocity-12,1,127);}});break;
    }
    return {steps,meta:{generator:'midi13:'+role,seed,styleId,roleId:role,length}};
  }
  return Object.freeze({ROLES,STYLES,generate});
})();
