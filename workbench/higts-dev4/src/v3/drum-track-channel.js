/* HI-GTS V3 — canal de mixage d'UNE piste de batterie : gain → pan → destination.
   Le canal est propriétaire de ses deux nœuds ; il n'est jamais partagé entre pistes.
   Contrat « fail-closed » : sans GainNode ET StereoPannerNode, la création échoue (pas de repli silencieux vers
   un contrôle commun à tout le kit). La sourdine/solo sont des états du canal ; la logique de solo entre pistes
   (qui supprime quoi) appartient au propriétaire du kit, qui appelle setSuppressed(). */
GTS3.createDrumTrackChannel = function (ac, options) {
  options = options || {};
  if (!ac || typeof ac.createGain !== 'function') throw new TypeError('DrumTrackChannel : AudioContext invalide');
  if (typeof ac.createStereoPanner !== 'function') throw new TypeError('DrumTrackChannel : StereoPannerNode requis (pan indépendant par piste)');
  const dest = options.destination;
  if (!dest || typeof dest.connect !== 'function') throw new TypeError('DrumTrackChannel : destination invalide');
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const now = () => Number.isFinite(ac.currentTime) ? ac.currentTime : 0;
  const when = w => w === undefined || w === null ? now() : Math.max(now(), Number(w) || 0);
  const num = (x, d) => (x === undefined || x === null || x === '' || typeof x === 'boolean' || !Number.isFinite(Number(x))) ? d : Number(x);
  let gain = clamp(num(options.gain, 1), 0, 4), pan = clamp(num(options.pan, 0), -1, 1);
  let mute = !!options.mute, solo = !!options.solo, suppressed = false, disposed = false;
  const gainNode = ac.createGain(), panNode = ac.createStereoPanner();
  const effective = () => (mute || suppressed) ? 0 : gain;
  gainNode.gain.value = effective(); panNode.pan.value = pan;
  gainNode.connect(panNode); panNode.connect(dest);
  function ramp(param, value, w) {
    const t = when(w);
    if (typeof param.cancelScheduledValues === 'function') { try { param.cancelScheduledValues(t); } catch (e) { /* ignore */ } }
    if (typeof param.setTargetAtTime === 'function') param.setTargetAtTime(value, t, .012); else param.value = value;
  }
  const assertActive = () => { if (disposed) throw new Error('DrumTrackChannel disposed'); };
  function setGain(v, w) { assertActive(); const n = num(v, NaN); if (!Number.isFinite(n)) return false; gain = clamp(n, 0, 4); ramp(gainNode.gain, effective(), w); return true; }
  function setPan(v, w) { assertActive(); const n = num(v, NaN); if (!Number.isFinite(n)) return false; pan = clamp(n, -1, 1); ramp(panNode.pan, pan, w); return true; }
  function setMute(v, w) { assertActive(); mute = !!v; ramp(gainNode.gain, effective(), w); return true; }
  function setSolo(v) { assertActive(); solo = !!v; return true; }
  function setSuppressed(v, w) { assertActive(); const s = !!v; if (s === suppressed) return true; suppressed = s; ramp(gainNode.gain, effective(), w); return true; }
  function dispose(w) {
    if (disposed) return;
    const t = when(w);
    try { ramp(gainNode.gain, 0, t); } catch (e) { /* ignore */ }
    try { gainNode.disconnect(); } catch (e) { /* ignore */ }
    try { panNode.disconnect(); } catch (e) { /* ignore */ }
    disposed = true;
  }
  return {
    input: gainNode, output: panNode, gainNode, panNode, setGain, setPan, setMute, setSolo, setSuppressed, dispose,
    get state() { return { gain, pan, mute, solo }; },
    get silent() { return mute || suppressed; },
    get solo() { return solo; },
    get disposed() { return disposed; }
  };
};
