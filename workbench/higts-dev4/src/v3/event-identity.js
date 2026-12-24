/* GTS V3 — identité d'événement indépendante de la génération V2.
   roleId = fonction musicale ; trackId = piste/générateur source ; instrumentId = instance sonore ciblée.
   id reste un alias de roleId pour les dispatchers historiques.
   Le fallback legacy ne distingue qu'une instance par rôle : ne pas l'utiliser pour des doublons de rôle. */
GTS3.eventIdentity = (() => {
  const valid = x => typeof x === 'string' && x.trim().length > 0;
  const roleOf = e => {
    const role = valid(e.roleId) ? e.roleId : e.id;
    if (!valid(role)) throw new TypeError('event roleId/id must be a non-empty string');
    if (valid(e.roleId) && valid(e.id) && e.roleId !== e.id) {
      throw new TypeError('event id alias conflicts with roleId');
    }
    return role;
  };
  const legacy = roleId => ({
    trackId: 'legacy-track:' + roleId,
    instrumentId: 'legacy-instrument:' + roleId
  });
  const legacyResolver = (event, index, roleId) => legacy(roleId || roleOf(event));

  function normalize(events, resolver) {
    if (!Array.isArray(events)) throw new TypeError('events must be an array');
    if (resolver != null && typeof resolver !== 'function' &&
        !(resolver && typeof resolver.resolve === 'function')) {
      throw new TypeError('identity resolver must be a function or expose resolve()');
    }
    let changed = false;
    const out = events.map((event, index) => {
      if (!event || typeof event !== 'object' || Array.isArray(event)) {
        throw new TypeError('event at index ' + index + ' must be an object');
      }
      const roleId = roleOf(event);
      let identity;
      if (typeof resolver === 'function') identity = resolver(event, index, roleId);
      else if (resolver && typeof resolver.resolve === 'function') identity = resolver.resolve(event, index, roleId);
      else if (valid(event.trackId) && valid(event.instrumentId)) {
        identity = { trackId: event.trackId, instrumentId: event.instrumentId };
      } else if (event.trackId == null && event.instrumentId == null) {
        identity = legacy(roleId);
      } else {
        throw new TypeError('event must provide both trackId and instrumentId');
      }
      if (!identity || !valid(identity.trackId) || !valid(identity.instrumentId)) {
        throw new TypeError('identity resolver must return non-empty trackId and instrumentId');
      }
      const trackId = identity.trackId.trim(), instrumentId = identity.instrumentId.trim();
      const next = Object.assign({}, event, { id: roleId, roleId, trackId, instrumentId });
      if (event.id !== next.id || event.roleId !== next.roleId ||
          event.trackId !== next.trackId || event.instrumentId !== next.instrumentId) changed = true;
      return changed || event.id !== next.id || event.roleId !== next.roleId ||
        event.trackId !== next.trackId || event.instrumentId !== next.instrumentId ? next : event;
    });
    return changed ? out : events;
  }

  function assert(events) {
    if (!Array.isArray(events)) throw new TypeError('events must be an array');
    events.forEach((event, index) => {
      if (!event || typeof event !== 'object' || !valid(event.roleId) ||
          event.id !== event.roleId || !valid(event.trackId) || !valid(event.instrumentId)) {
        throw new TypeError('event identity invalid at index ' + index);
      }
    });
    return true;
  }

  return Object.freeze({ legacyResolver, normalize, assert });
})();
