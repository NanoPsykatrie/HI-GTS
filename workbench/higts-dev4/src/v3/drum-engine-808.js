/* HI-GTS — moteur de batterie 808-style V1 (composition de voix).
   Moteur autonome, sans dépendance UI, séquenceur ou mixer global ; aucune chaîne master/FX.
   Les quatre voix sont des VoiceHandle de `GTS3.drumVoices808` (source unique du DSP) sommés dans `out`.
   Ce moteur « kit complet » reste disponible pour un usage mono-piste ou hors mixer. Pour plusieurs pistes
   indépendantes, utiliser `GTS3.createDrumKitFactory` : une voix par piste, sans bus de voix partagé. */
GTS3.createDrumEngine808 = function (ac, options) {
  options = options || {};
  if (!ac || typeof ac.createGain !== 'function' || typeof ac.createOscillator !== 'function')
    throw new TypeError('DrumEngine808 : AudioContext invalide');
  const V = GTS3.drumVoices808, ids = V.VOICE_IDS;
  const out = ac.createGain(); out.gain.value = 1;
  const voices = Object.create(null), voiceOut = Object.create(null);
  ids.forEach(id => {
    const v = V.createVoice(ac, id, { noiseBuffer: options.noiseBuffer });
    v.output.connect(out); voices[id] = v; voiceOut[id] = v.bus;
  });
  let disposed = false;
  const assertActive = () => { if (disposed) throw new Error('DrumEngine808 disposed'); };
  const voiceOf = key => { const i = key.indexOf('.'); return i > 0 ? voices[key.slice(0, i)] : undefined; };
  function trigger(event, when) {
    assertActive(); if (!event || typeof event !== 'object') return false;
    const id = event.voiceId || event.id;
    if (id === 'kick') return voices.kick.trigger(event, when);
    if (id === 'snare' || id === 'clap') return voices.snare.trigger(event, when);
    if (id === 'hat' || id === 'closedHat' || id === 'openHat') return voices.hat.trigger(Object.assign({}, event, { open: id === 'openHat' || !!event.open }), when);
    if (id === 'tom' || id === 'perc') return voices.tom.trigger(event, when);
    return false;
  }
  function setParam(id, value, when) { assertActive(); const v = voiceOf(String(id)); return v ? v.setParam(id, value, when) : false; }
  function getParam(id) { const v = voiceOf(String(id)); return v ? v.getParam(id) : undefined; }
  function getParams() { return ids.reduce((a, id) => Object.assign(a, voices[id].getParams()), {}); }
  function allNotesOff(when) { assertActive(); ids.forEach(id => voices[id].allNotesOff(when)); }
  function dispose(when) {
    if (disposed) return;
    ids.forEach(id => voices[id].dispose(when));
    try { out.disconnect(); } catch (e) { /* ignore */ }
    disposed = true;
  }
  return { out, voiceOut, SCHEMA: V.SCHEMA, VOICE_IDS: ids, trigger, setParam, getParam, getParams, allNotesOff, dispose,
    get disposed() { return disposed; }, get activeNodeCount() { return ids.reduce((n, id) => n + voices[id].activeNodeCount, 0); },
    get engineId() { return 'drum-808-v1'; } };
};
