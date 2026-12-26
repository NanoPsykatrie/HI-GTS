const GTS3_DRUM_NOISE_CACHE = new WeakMap();
/* HI-GTS — voix de batterie 808-style (VoiceHandle spécialisés) et définition de kit « drum-808 ».
   Une voix = UN rôle sonore (kick, snare, hat ou tom) avec son état propre : oscillateurs actifs, enveloppes,
   filtre automatisé, état de choke du charleston et sortie. Aucune voix ne crée de chaîne master/FX.
   Ressource partagée : uniquement le buffer de bruit, IMMUABLE après création, mis en cache par AudioContext (WeakMap).
   Tout le reste est alloué par voix : deux pistes du même rôle ne partagent jamais d'état audio.
   Ce module est la source unique du DSP 808 : `GTS3.createDrumEngine808` (drum-engine-808.js) le compose. */
GTS3.drumVoices808 = (() => {
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const finite = (x, fallback) => Number.isFinite(Number(x)) ? Number(x) : fallback;
  const VOICE_IDS = Object.freeze(['kick', 'snare', 'hat', 'tom']);
  /* [min, max, défaut] — clés préfixées par la voix, comme le schéma historique du moteur. */
  const SPECS = Object.freeze({
    'kick.tune': [30, 90, 48], 'kick.decay': [.08, 2.2, .72], 'kick.punch': [0, 1, .32], 'kick.level': [0, 1.5, .9], 'kick.cut': [120, 18000, 18000],
    'snare.tune': [100, 500, 210], 'snare.tone': [500, 12000, 4200], 'snare.decay': [.04, 1.2, .24], 'snare.noise': [0, 1, .72], 'snare.level': [0, 1.5, .78], 'snare.cut': [120, 18000, 18000],
    'hat.tone': [.5, 2, 1], 'hat.decay': [.025, .8, .12], 'hat.openDecay': [.08, 2.5, .62], 'hat.noise': [0, 1, .3], 'hat.level': [0, 1.5, .48], 'hat.cut': [120, 18000, 16000],
    'tom.tune': [55, 420, 160], 'tom.decay': [.08, 1.5, .38], 'tom.level': [0, 1.5, .7], 'tom.cut': [120, 18000, 18000]
  });
  const HAT_FREQS = Object.freeze([205.3, 304.4, 369.6, 522.7, 540, 800]);
  const keysOf = voiceId => Object.keys(SPECS).filter(k => k.slice(0, k.indexOf('.')) === voiceId);

  function sharedNoise(ac) {
    let b = GTS3_DRUM_NOISE_CACHE.get(ac) || null;
    if (b) return b;
    const rate = ac.sampleRate || 44100, length = Math.max(256, Math.floor(rate * 1.3));
    b = ac.createBuffer(1, length, rate);
    const d = b.getChannelData(0);
    let x = 0x6d2b79f5;
    for (let i = 0; i < length; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; d[i] = ((x >>> 0) / 2147483648) - 1; }
    GTS3_DRUM_NOISE_CACHE.set(ac, b);
    return b;
  }

  /* createVoice(ac, voiceId, options) -> VoiceHandle
       trigger(event, when) · setParam(key, value, when) · getParam(key) · getParams() · allNotesOff(when) · dispose(when)
       output (nœud de sortie, APRÈS le filtre de voix) · bus (entrée interne, conservée pour la compatibilité du moteur)
     L'événement n'est jamais muté. Lit `velocity` ou `vel`, `accent` ou `acc`, et `open` pour le charleston. */
  function createVoice(ac, voiceId, options) {
    options = options || {};
    if (!ac || typeof ac.createGain !== 'function' || typeof ac.createOscillator !== 'function') throw new TypeError('DrumVoice808 : AudioContext invalide');
    if (!VOICE_IDS.includes(voiceId)) throw new TypeError('DrumVoice808 : voix inconnue : ' + voiceId);
    const own = keysOf(voiceId), params = Object.create(null);
    own.forEach(k => params[k] = SPECS[k][2]);
    const bus = ac.createGain(), filter = ac.createBiquadFilter();
    bus.gain.value = 1; filter.type = 'lowpass'; filter.frequency.value = voiceId === 'hat' ? 16000 : 18000; filter.Q.value = .0001;
    bus.connect(filter);
    const now = () => Number.isFinite(ac.currentTime) ? ac.currentTime : 0;
    const at = t => Math.max(now(), finite(t, now()));
    let disposed = false, openHat = null;
    const active = new Set();
    let noiseBuffer = options.noiseBuffer || null;
    const noise = () => noiseBuffer || (noiseBuffer = sharedNoise(ac));
    const assertActive = () => { if (disposed) throw new Error('DrumVoice808 disposed'); };
    function track(node) { active.add(node); node.onended = () => { active.delete(node); try { node.disconnect(); } catch (e) { /* ignore */ } }; return node; }
    function env(g, t, peak, decay, floor) {
      g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(.0001, t);
      g.gain.linearRampToValueAtTime(Math.max(.0001, peak), t + .002);
      g.gain.exponentialRampToValueAtTime(Math.max(.0001, floor || .0001), t + Math.max(.008, decay));
    }
    function kick(e, t) {
      const vel = e.vel, acc = e.accent ? 1.18 : 1;
      const osc = ac.createOscillator(), amp = ac.createGain();
      osc.type = 'sine'; const base = params['kick.tune'], punch = params['kick.punch'], decay = params['kick.decay'];
      osc.frequency.setValueAtTime(base * (1 + 3.1 * punch), t);
      osc.frequency.exponentialRampToValueAtTime(base, t + .012 + .075 * punch);
      env(amp, t, vel * acc * params['kick.level'], decay, .0001);
      osc.connect(amp); amp.connect(bus); track(osc);
      osc.start(t); osc.stop(t + decay + .025);
    }
    function snare(e, t) {
      const vel = e.vel, acc = e.accent ? 1.15 : 1, d = params['snare.decay'];
      const osc1 = ac.createOscillator(), osc2 = ac.createOscillator(), tone = ac.createGain();
      osc1.type = 'triangle'; osc2.type = 'sine';
      osc1.frequency.setValueAtTime(params['snare.tune'], t); osc2.frequency.setValueAtTime(params['snare.tune'] * 1.48, t);
      env(tone, t, vel * acc * params['snare.level'] * .45, d * .72, .0001);
      osc1.connect(tone); osc2.connect(tone); tone.connect(bus); track(osc1); track(osc2);
      osc1.start(t); osc2.start(t); osc1.stop(t + d + .03); osc2.stop(t + d + .03);
      const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), ng = ac.createGain();
      src.buffer = noise(); bp.type = 'bandpass'; bp.frequency.value = params['snare.tone']; bp.Q.value = .72;
      env(ng, t, vel * acc * params['snare.noise'] * params['snare.level'], d, .0001);
      src.connect(bp); bp.connect(ng); ng.connect(bus); track(src);
      src.start(t); src.stop(t + d + .03);
    }
    let hatOscs = null, hatNoise = null, hatMix = null, hatGate = null, hatNoiseGain = null;
    function ensureHat() {
      if (hatMix) return;
      hatMix = ac.createGain(); hatMix.gain.value = 1;
      const metal = ac.createGain(); metal.gain.value = .12;
      hatOscs = HAT_FREQS.map(f => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = f * params['hat.tone']; g.gain.value = 1 / 6; o.connect(g); g.connect(metal); o.start(); return o; });
      hatNoise = ac.createBufferSource(); hatNoise.buffer = noise(); hatNoise.loop = true;
      hatNoiseGain = ac.createGain(); hatNoiseGain.gain.value = params['hat.noise']; hatNoise.connect(hatNoiseGain); hatNoiseGain.connect(hatMix);
      metal.connect(hatMix); hatGate = ac.createGain(); hatGate.gain.value = .0001; hatMix.connect(hatGate); hatGate.connect(bus); hatNoise.start();
    }
    function hat(e, t, open) {
      ensureHat();
      if (openHat && openHat.end > t) { hatGate.gain.cancelScheduledValues(t); hatGate.gain.setTargetAtTime(.0001, t, .003); }
      openHat = null;
      const d = open ? params['hat.openDecay'] : params['hat.decay'];
      hatGate.gain.cancelScheduledValues(t); hatGate.gain.setValueAtTime(.0001, t);
      hatGate.gain.linearRampToValueAtTime(e.vel * params['hat.level'], t + .001);
      hatGate.gain.setTargetAtTime(.0001, t + .001, d / 4.6);
      if (open) openHat = { end: t + d * 1.6 + .02 };
    }
    function tom(e, t) {
      const vel = e.vel, d = params['tom.decay'], f = params['tom.tune'];
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(f * 1.65, t); o.frequency.exponentialRampToValueAtTime(f, t + .045);
      env(g, t, vel * params['tom.level'], d, .0001); o.connect(g); g.connect(bus); track(o);
      o.start(t); o.stop(t + d + .03);
    }
    function trigger(event, when) {
      assertActive();
      if (!event || typeof event !== 'object') return false;
      const raw = finite(event.velocity, event.vel === undefined ? 100 : event.vel);
      const e = { vel: clamp(raw, 1, 127) / 127, accent: event.accent !== undefined ? !!event.accent : !!event.acc };
      const t = at(when);
      if (voiceId === 'kick') kick(e, t);
      else if (voiceId === 'snare') snare(e, t);
      else if (voiceId === 'hat') hat(e, t, !!event.open || event.voiceId === 'openHat' || event.id === 'openHat');
      else tom(e, t);
      return true;
    }
    function setParam(key, value, when) {
      assertActive();
      const s = Object.prototype.hasOwnProperty.call(SPECS, key) && own.includes(key) ? SPECS[key] : null;
      if (!s || value === null || value === '' || typeof value === 'boolean' || !Number.isFinite(Number(value))) return false;
      params[key] = clamp(Number(value), s[0], s[1]);
      const t = at(when), name = key.slice(key.indexOf('.') + 1);
      if (name === 'cut') filter.frequency.setTargetAtTime(params[key], t, .02);
      if (key === 'hat.tone' && hatOscs) hatOscs.forEach((o, i) => o.frequency.setTargetAtTime(HAT_FREQS[i] * params[key], t, .02));
      if (key === 'hat.noise' && hatNoiseGain) hatNoiseGain.gain.setTargetAtTime(params[key], t, .02);
      return true;
    }
    function getParam(key) { return Object.prototype.hasOwnProperty.call(params, key) ? params[key] : undefined; }
    function getParams() { return Object.assign({}, params); }
    function allNotesOff(when) {
      assertActive(); const t = at(when);
      if (hatGate) { hatGate.gain.cancelScheduledValues(t); hatGate.gain.setTargetAtTime(.0001, t, .002); }
      openHat = null;
      active.forEach(n => { try { if (typeof n.stop === 'function') n.stop(t); else if (n.gain) n.gain.setTargetAtTime(.0001, t, .002); } catch (e) { /* ignore */ } });
    }
    function dispose(when) {
      if (disposed) return;
      const t = at(when); allNotesOff(t);
      if (hatOscs) hatOscs.forEach(o => { try { o.stop(t); o.disconnect(); } catch (e) { /* ignore */ } });
      if (hatNoise) { try { hatNoise.stop(t); hatNoise.disconnect(); } catch (e) { /* ignore */ } }
      [hatMix, hatGate, hatNoiseGain].forEach(n => { if (n) try { n.disconnect(); } catch (e) { /* ignore */ } });
      try { bus.disconnect(); } catch (e) { /* ignore */ }
      try { filter.disconnect(); } catch (e) { /* ignore */ }
      disposed = true;
    }
    const schema = Object.create(null);
    own.forEach(k => schema[k] = { min: SPECS[k][0], max: SPECS[k][1], default: SPECS[k][2] });
    const handle = {
      voiceId, bus, output: filter, SCHEMA: schema, trigger, setParam, getParam, getParams, allNotesOff, dispose,
      get disposed() { return disposed; }, get activeNodeCount() { return active.size; }
    };
    if (options.params) {
      Object.keys(options.params).forEach(k => {
        if (!setParam(k, options.params[k], 0)) { dispose(0); throw new TypeError('DrumVoice808 : paramètre invalide pour ' + voiceId + ' : ' + k); }
      });
    }
    return handle;
  }

  const schema = Object.create(null);
  Object.keys(SPECS).forEach(k => schema[k] = { min: SPECS[k][0], max: SPECS[k][1], default: SPECS[k][2] });
  return Object.freeze({ VOICE_IDS, SPECS, SCHEMA: Object.freeze(schema), keysOf, createVoice, sharedNoise });
})();

/* Définition immuable de kit : famille, rôles de piste → voix, schéma, fabrique de voix.
   Une future famille (909, 707…) ajoutera sa propre définition sans toucher au propriétaire de kit. */
GTS3.drumKitDefinitions = GTS3.drumKitDefinitions || {};
GTS3.drumKitDefinitions['drum-808'] = Object.freeze({
  definitionId: 'drum-808', family: '808-style',
  roles: Object.freeze({ kick: 'kick', clap: 'snare', hat: 'hat', perc: 'tom' }),
  voiceIds: GTS3.drumVoices808.VOICE_IDS, schema: GTS3.drumVoices808.SCHEMA,
  createVoice: (ac, voiceId, options) => GTS3.drumVoices808.createVoice(ac, voiceId, options)
});
