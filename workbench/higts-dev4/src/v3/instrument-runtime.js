/* GTS V3 — runtime explicite génération → filtres → identité → dispatch audio/MIDI.
   Ce module ne modifie aucun scheduler global. L'hôte l'appelle depuis son ordonnanceur,
   ou utilise processEvents() pour une source d'événements externe/multi-piste. */
GTS3.createInstrumentRuntime = function (options) {
  options = options || {};
  const registry = options.registry;
  if (!registry || typeof registry.dispatch !== 'function') {
    throw new TypeError('an instrument registry is required');
  }
  const pipeline = options.pipeline || GTS3.createEventPipeline(options.pipelineOptions);
  if (!pipeline || typeof pipeline.process !== 'function') {
    throw new TypeError('an EventPipeline instance is required');
  }
  const resolver = options.identityResolver || null;
  const ownsPipeline = options.ownPipeline === true || (!options.pipeline && options.ownPipeline !== false);
  const ownsRegistry = options.ownRegistry === true;
  const onUnrouted = typeof options.onUnrouted === 'function' ? options.onUnrouted : () => {};
  let disposed = false;
  const assertActive = () => { if (disposed) throw new Error('instrument runtime disposed'); };

  function processEvents(S, events, tick, when, stepDuration) {
    assertActive();
    if (!Array.isArray(events)) throw new TypeError('runtime events must be an array');
    const identified = GTS3.eventIdentity.normalize(events, resolver);
    const filtered = pipeline.process(S, identified, tick);
    GTS3.eventIdentity.assert(filtered);
    const dispatches = filtered.map(event => {
      const eventOffset = Number.isFinite(+event.offset) ? +event.offset : 0;
      const eventWhen = when + eventOffset * stepDuration;
      const result = registry.dispatch(event, eventWhen, stepDuration);
      if (!result.audio.routed && !result.midi.routed) {
        try { onUnrouted({ event, result, tick }); } catch (ignored) { /* observateur non fiable */ }
      }
      return { event, result };
    });
    return { tick, events: filtered, dispatches };
  }

  function processTick(S, P, B, tick, when, stepDuration) {
    assertActive();
    if (!GTS3.v2 || typeof GTS3.v2.rawTickEvents !== 'function') {
      throw new Error('V2 raw event source is unavailable');
    }
    const raw = GTS3.v2.rawTickEvents(S, P, B, tick);
    return processEvents(S, raw, tick, when, stepDuration);
  }

  function processTrackTick(S, tracks, tick, when, stepDuration, seed) {
    assertActive();
    if (!GTS3.TrackModel || typeof GTS3.TrackModel.eventsAtTick !== 'function') {
      throw new Error('V3 TrackModel event source is unavailable');
    }
    const raw = tracks && typeof tracks.eventsAtTick === 'function'
      ? tracks.eventsAtTick(tick, seed)
      : GTS3.TrackModel.eventsAtTick(tracks, tick, seed);
    return processEvents(S, raw, tick, when, stepDuration);
  }

  function dispose() {
    if (disposed) return;
    if (ownsPipeline && typeof pipeline.dispose === 'function') pipeline.dispose();
    if (ownsRegistry && typeof registry.dispose === 'function') registry.dispose();
    disposed = true;
  }

  return {
    processEvents, processTick, processTrackTick, dispose,
    pipeline, registry,
    get disposed() { return disposed; }
  };
};
