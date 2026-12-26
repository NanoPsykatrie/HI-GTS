/* RÉFÉRENCE FIGÉE : src/v3/drum-engine-808.js tel que dans PR #52 (d570acf), avant la refactorisation en voix. Sert uniquement au test de non-régression audio (rendu hors ligne) ; ne pas modifier. */
const GTS3_DRUM_NOISE_CACHE = new WeakMap();
/* HI-GTS — moteur de batterie 808-style V1.
   Moteur autonome, sans dépendance UI, séquenceur ou mixer global.
   Les sorties de voix sont exposées séparément ; aucune chaîne master/FX n'est créée ici. */
GTS3.createDrumEngine808 = function (ac, options) {
  options = options || {};
  if (!ac || typeof ac.createGain !== 'function' || typeof ac.createOscillator !== 'function')
    throw new TypeError('DrumEngine808 : AudioContext invalide');
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const finite = (x, fallback) => Number.isFinite(Number(x)) ? Number(x) : fallback;
  const specs = {
    'kick.tune': [30, 90, 48], 'kick.decay': [.08, 2.2, .72], 'kick.punch': [0, 1, .32], 'kick.level': [0, 1.5, .9], 'kick.cut': [120, 18000, 18000],
    'snare.tune': [100, 500, 210], 'snare.tone': [500, 12000, 4200], 'snare.decay': [.04, 1.2, .24], 'snare.noise': [0, 1, .72], 'snare.level': [0, 1.5, .78], 'snare.cut': [120, 18000, 18000],
    'hat.tone': [.5, 2, 1], 'hat.decay': [.025, .8, .12], 'hat.openDecay': [.08, 2.5, .62], 'hat.noise': [0, 1, .3], 'hat.level': [0, 1.5, .48], 'hat.cut': [120, 18000, 16000],
    'tom.tune': [55, 420, 160], 'tom.decay': [.08, 1.5, .38], 'tom.level': [0, 1.5, .7], 'tom.cut': [120, 18000, 18000]
  };
  const params = Object.create(null);
  Object.keys(specs).forEach(k => params[k] = specs[k][2]);
  const voiceOut = Object.create(null), voiceFilter = Object.create(null);
  const out = ac.createGain(); out.gain.value = 1;
  ['kick','snare','hat','tom'].forEach(id => {
    const bus = ac.createGain(), filter = ac.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = id === 'hat' ? 16000 : 18000; filter.Q.value = .0001;
    bus.connect(filter); filter.connect(out); voiceOut[id] = bus; voiceFilter[id] = filter;
  });
  const now = () => Number.isFinite(ac.currentTime) ? ac.currentTime : 0;
  const at = t => Math.max(now(), finite(t, now()));
  const param = (id, value) => {
    const p = voiceFilter[id];
    if (p && p.frequency) p.frequency.setTargetAtTime(value, now(), .02);
  };
  let disposed = false, openHat = null, active = new Set(), noiseBuffer = options.noiseBuffer || GTS3_DRUM_NOISE_CACHE.get(ac) || null;
  function assertActive(){ if(disposed) throw new Error('DrumEngine808 disposed'); }
  function noise() {
    if (noiseBuffer) return noiseBuffer;
    // Une instance peut avoir été créée avant qu'une autre n'initialise le cache.
    // Relire le WeakMap au moment de la première utilisation évite un buffer par kit.
    noiseBuffer = GTS3_DRUM_NOISE_CACHE.get(ac) || null;
    if (noiseBuffer) return noiseBuffer;
    const length = Math.max(256, Math.floor((ac.sampleRate || 44100) * 1.3));
    const b = ac.createBuffer(1, length, ac.sampleRate || 44100), d = b.getChannelData(0);
    let x = 0x6d2b79f5;
    for (let i=0;i<length;i++){ x ^= x << 13; x ^= x >>> 17; x ^= x << 5; d[i] = ((x >>> 0) / 2147483648) - 1; }
    noiseBuffer = b; GTS3_DRUM_NOISE_CACHE.set(ac,b); return b;
  }
  function track(node){ active.add(node); node.onended = () => { active.delete(node); try{node.disconnect();}catch(e){} }; return node; }
  function env(g, t, peak, decay, floor) {
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(.0001,t);
    g.gain.linearRampToValueAtTime(Math.max(.0001,peak),t+.002);
    g.gain.exponentialRampToValueAtTime(Math.max(.0001,floor || .0001),t+Math.max(.008,decay));
  }
  function kick(event,t) {
    const vel=clamp(finite(event.velocity,100)/127,0,1), acc=event.accent?1.18:1;
    const osc=ac.createOscillator(), amp=ac.createGain();
    osc.type='sine'; const base=params['kick.tune'], punch=params['kick.punch'], decay=params['kick.decay'];
    osc.frequency.setValueAtTime(base*(1+3.1*punch),t);
    osc.frequency.exponentialRampToValueAtTime(base,t+.012+.075*punch);
    env(amp,t,vel*acc*params['kick.level'],decay,.0001);
    osc.connect(amp); amp.connect(voiceOut.kick); track(osc);
    osc.start(t); osc.stop(t+decay+.025);
  }
  function snare(event,t) {
    const vel=clamp(finite(event.velocity,100)/127,0,1), acc=event.accent?1.15:1, d=params['snare.decay'];
    const osc1=ac.createOscillator(), osc2=ac.createOscillator(), tone=ac.createGain();
    osc1.type='triangle'; osc2.type='sine';
    osc1.frequency.setValueAtTime(params['snare.tune'],t); osc2.frequency.setValueAtTime(params['snare.tune']*1.48,t);
    env(tone,t,vel*acc*params['snare.level']*.45,d*.72,.0001);
    osc1.connect(tone); osc2.connect(tone); tone.connect(voiceOut.snare); track(osc1);track(osc2);
    osc1.start(t);osc2.start(t);osc1.stop(t+d+.03);osc2.stop(t+d+.03);
    const src=ac.createBufferSource(), bp=ac.createBiquadFilter(), ng=ac.createGain();
    src.buffer=noise(); bp.type='bandpass';bp.frequency.value=params['snare.tone'];bp.Q.value=.72;
    env(ng,t,vel*acc*params['snare.noise']*params['snare.level'],d,.0001);
    src.connect(bp);bp.connect(ng);ng.connect(voiceOut.snare);track(src);
    src.start(t);src.stop(t+d+.03);
  }
  let hatOscs=null, hatNoise=null, hatMix=null, hatGate=null, hatNoiseGain=null;
  function ensureHat() {
    if(hatMix)return;
    hatMix=ac.createGain();hatMix.gain.value=1;
    const metal=ac.createGain();metal.gain.value=.12;
    const freqs=[205.3,304.4,369.6,522.7,540,800];
    hatOscs=freqs.map(f=>{const o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.value=f*params['hat.tone'];g.gain.value=1/6;o.connect(g);g.connect(metal);o.start();return o;});
    hatNoise=ac.createBufferSource();hatNoise.buffer=noise();hatNoise.loop=true;
    hatNoiseGain=ac.createGain();hatNoiseGain.gain.value=params['hat.noise'];hatNoise.connect(hatNoiseGain);hatNoiseGain.connect(hatMix);
    metal.connect(hatMix);hatGate=ac.createGain();hatGate.gain.value=.0001;hatMix.connect(hatGate);hatGate.connect(voiceOut.hat);hatNoise.start();
  }
  function hat(event,t,open) {
    ensureHat();
    if(openHat&&openHat.end>t){hatGate.gain.cancelScheduledValues(t);hatGate.gain.setTargetAtTime(.0001,t,.003);} openHat=null;
    const d=open?params['hat.openDecay']:params['hat.decay'];
    hatGate.gain.cancelScheduledValues(t);hatGate.gain.setValueAtTime(.0001,t);
    hatGate.gain.linearRampToValueAtTime(clamp(finite(event.velocity,100)/127,0,1)*params['hat.level'],t+.001);
    hatGate.gain.setTargetAtTime(.0001,t+.001,d/4.6);
    if(open)openHat={end:t+d*1.6+.02};
  }
  function tom(event,t) {
    const vel=clamp(finite(event.velocity,100)/127,0,1), d=params['tom.decay'], f=params['tom.tune'];
    const o=ac.createOscillator(),g=ac.createGain();o.type='sine';
    o.frequency.setValueAtTime(f*1.65,t);o.frequency.exponentialRampToValueAtTime(f,t+.045);
    env(g,t,vel*params['tom.level'],d,.0001);o.connect(g);g.connect(voiceOut.tom);track(o);
    o.start(t);o.stop(t+d+.03);
  }
  function trigger(event,when) {
    assertActive(); if(!event||typeof event!=='object')return false;
    const id=event.voiceId||event.id, t=at(when), accent=!!event.accent;
    const e={velocity:clamp(finite(event.velocity,event.vel===undefined?100:event.vel),1,127),accent};
    if(id==='kick')kick(e,t); else if(id==='snare'||id==='clap')snare(e,t);
    else if(id==='hat'||id==='closedHat'||id==='openHat')hat(e,t,id==='openHat'||!!event.open);
    else if(id==='tom'||id==='perc')tom(e,t); else return false;
    return true;
  }
  function setParam(id,value,when) {
    assertActive();const s=specs[id];if(!s||!Number.isFinite(Number(value)))return false;
    params[id]=clamp(Number(value),s[0],s[1]);const t=at(when);
    const dot=id.indexOf('.'), voice=id.slice(0,dot), key=id.slice(dot+1);
    if(key==='cut'&&voiceFilter[voice])voiceFilter[voice].frequency.setTargetAtTime(params[id],t,.02);
    if(id==='hat.tone'&&hatOscs){const m=params[id];const fs=[205.3,304.4,369.6,522.7,540,800];hatOscs.forEach((o,i)=>o.frequency.setTargetAtTime(fs[i]*m,t,.02));}
    if(id==='hat.noise'&&hatNoiseGain)hatNoiseGain.gain.setTargetAtTime(params[id],t,.02);
    return true;
  }
  function getParam(id){return Object.prototype.hasOwnProperty.call(params,id)?params[id]:undefined;}
  function getParams(){return Object.assign({},params);}
  function allNotesOff(t) {
    assertActive();t=at(t);
    if(hatGate){hatGate.gain.cancelScheduledValues(t);hatGate.gain.setTargetAtTime(.0001,t,.002);} openHat=null;
    active.forEach(n=>{try{if(typeof n.stop==='function')n.stop(t);else if(n.gain)n.gain.setTargetAtTime(.0001,t,.002);}catch(e){}});
  }
  function dispose(t) {
    if(disposed)return;t=at(t);allNotesOff(t);
    if(hatOscs)hatOscs.forEach(o=>{try{o.stop(t);o.disconnect();}catch(e){}});
    if(hatNoise){try{hatNoise.stop(t);hatNoise.disconnect();}catch(e){}}
    [hatMix,hatGate,hatNoiseGain].forEach(n=>{if(n)try{n.disconnect();}catch(e){}});
    Object.values(voiceOut).forEach(n=>{try{n.disconnect();}catch(e){}});
    Object.values(voiceFilter).forEach(n=>{try{n.disconnect();}catch(e){}});
    try{out.disconnect();}catch(e){};disposed=true;
  }
  const schema=Object.create(null);Object.keys(specs).forEach(k=>schema[k]={min:specs[k][0],max:specs[k][1],default:specs[k][2]});
  return {out,voiceOut,SCHEMA:schema,VOICE_IDS:['kick','snare','hat','tom'],trigger,setParam,getParam,getParams,allNotesOff,dispose,
    get disposed(){return disposed;},get activeNodeCount(){return active.size;},get engineId(){return 'drum-808-v1';}};
};
