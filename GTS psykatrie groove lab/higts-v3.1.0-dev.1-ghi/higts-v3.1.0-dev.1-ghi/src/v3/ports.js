/* GTS V3 — PORTS : contrats entre le moteur (portable) et son environnement (navigateur, plugin, application native).
   Le moteur ne connaît ni Web MIDI, ni Web Audio, ni une API de plugin : il ne parle qu'à ces contrats.
   Chaque environnement fournit ses ADAPTATEURS ; les capacités ne sont PAS supposées identiques
   (ex. un plugin peut ne pas pouvoir émettre d'horloge MIDI vers un port matériel ; un navigateur ne reçoit pas toujours l'horloge).
   Les adaptateurs déclarent donc `caps` (capacités réelles) et le moteur/l'interface s'y adaptent.

   midiOut  : { id, name, caps:{clock,transport,cc,note}, send(bytes:number[], atMs?:number) }
   midiIn   : { id, name, caps:{clock,transport,cc,note}, onMessage(cb:(bytes:number[], atMs:number)=>void) -> unsubscribe }
   clock    : { now() -> ms monotone }
   storage  : { get(key)->string|null, set(key,string) }                                                                       */
GTS3.ports = (function () {
  const KINDS = {
    midiOut: ['id', 'name', 'caps', 'send'],
    midiIn: ['id', 'name', 'caps', 'onMessage'],
    clock: ['now'],
    storage: ['get', 'set'],
  };
  const CAPS = ['clock', 'transport', 'cc', 'note'];
  /* validate(kind, impl) -> [] si conforme, sinon liste de problèmes. */
  function validate(kind, impl) {
    const need = KINDS[kind];
    if (!need) return ['type de port inconnu : ' + kind];
    const bad = [];
    if (!impl || typeof impl !== 'object') return ['adaptateur absent'];
    need.forEach(k => { if (impl[k] === undefined) bad.push('membre manquant : ' + k); });
    ['send', 'onMessage', 'now', 'get', 'set'].forEach(k => { if (need.includes(k) && impl[k] !== undefined && typeof impl[k] !== 'function') bad.push(k + ' doit être une fonction'); });
    if (need.includes('caps') && impl.caps) CAPS.forEach(c => { if (typeof impl.caps[c] !== 'boolean') bad.push('caps.' + c + ' doit être un booléen (déclarer la capacité réelle)'); });
    return bad;
  }
  /* Adaptateur de simulation (tests) : enregistre les messages ; AUCUNE valeur matérielle. */
  function mockOut(id, caps) {
    const sent = [];
    return { id, name: 'MOCK ' + id, caps: Object.assign({ clock: true, transport: true, cc: true, note: true }, caps || {}), sent, send(bytes, atMs) { sent.push({ bytes: bytes.slice(), atMs: atMs === undefined ? null : atMs }); } };
  }
  return { KINDS, CAPS, validate, mockOut };
})();
