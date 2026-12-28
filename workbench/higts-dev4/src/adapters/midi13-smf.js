/* HI-GTS M2 — export SMF type 1 du projet MIDI-first à 13 parties.
   Module déterministe : aucune API navigateur, aucun aléa, aucun accès horloge. */
GTS3.Midi13SMF = (() => {
  const PPQ = 480, TICKS_PER_STEP = PPQ / 4;
  const encoder = new TextEncoder();
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  function flatten(parts, out) { for (const part of parts) { if (part instanceof Uint8Array) out.push(...part); else if (Array.isArray(part)) flatten(part, out); else out.push(part); } }
  const bytes = (...parts) => { const out = []; flatten(parts, out); return Uint8Array.from(out); };
  function vlq(value) {
    let n = Math.max(0, Math.floor(value)), buffer = n & 0x7f;
    const out = [];
    while ((n >>= 7)) { buffer <<= 8; buffer |= ((n & 0x7f) | 0x80); }
    for (;;) { out.push(buffer & 0xff); if (buffer & 0x80) buffer >>= 8; else break; }
    return out;
  }
  function chunk(tag, data) {
    return bytes(Array.from(tag, c => c.charCodeAt(0)),
      [(data.length >>> 24) & 255, (data.length >>> 16) & 255, (data.length >>> 8) & 255, data.length & 255],
      Array.from(data));
  }
  function meta(type, data) { return [0xff, type, ...vlq(data.length), ...data]; }
  function encodeTrack(events, endTick) {
    events.sort((a,b) => a.tick-b.tick || a.priority-b.priority || a.order-b.order);
    const out = [], name = events.nameBytes || [];
    if (name.length) out.push(0x00, ...meta(0x03, name));
    let last = 0;
    for (const e of events) {
      const tick = Math.max(last, Math.round(e.tick));
      out.push(...vlq(tick-last), ...e.data); last = tick;
    }
    out.push(...vlq(Math.max(0, endTick-last)), 0xff, 0x2f, 0x00);
    return chunk('MTrk', out);
  }
  function exportSMF(project, options) {
    if (!GTS3.ProjectModel.isCanonicalProject(project)) throw new TypeError('export refusé : projet V3 canonique à 13 parties requis');
    options = options || {};
    const bars = Math.round(clamp(Number(options.bars) || 4, 1, 64));
    const bpm = Math.round(clamp(Number(project.bpm) || 147, 100, 220));
    const endTick = bars * 4 * PPQ;
    const tempo = Math.round(60000000 / bpm);
    const conductor = [];
    conductor.push({tick:0,priority:0,order:0,data:meta(0x51,[(tempo>>>16)&255,(tempo>>>8)&255,tempo&255])});
    conductor.push({tick:0,priority:1,order:1,data:meta(0x58,[4,2,24,8])});
    const chunks = [encodeTrack(conductor,endTick)];
    let order = 0;
    const anySolo = project.v3tracks.some(t => t.mixer.solo);
    for (const track of project.v3tracks) {
      const events = [];
      events.nameBytes = Array.from(encoder.encode(track.name || track.roleId));
      if (track.enabled && track.midi.enabled && !track.mixer.mute && (!anySolo || track.mixer.solo)) {
        const channel = track.midi.channel - 1;
        const totalSteps = bars * 16;
        for (let globalStep=0; globalStep<totalSteps; globalStep++) {
          const step = track.pattern.steps[globalStep % track.pattern.length];
          if (!step || !step.on || Number(step.probability) <= 0) continue;
          const notes = (track.roleId === 'lead_1' || track.roleId === 'lead_2') && Array.isArray(step.notes) && step.notes.length
            ? [...new Set(step.notes.map(n => Math.round(clamp(Number(n)||0,0,127))))].slice(0,8)
            : [Math.round(clamp(Number(step.note)||0,0,127))];
          const ratchets = Math.round(clamp(Number(step.ratchet)||1,1,16));
          const interval = TICKS_PER_STEP / ratchets;
          const duration = Math.min(clamp(Number(step.duration)||1,.01,4096)*interval,Math.max(1,interval-1));
          const offset = clamp(Number(step.offset)||0,-.5,.5)*TICKS_PER_STEP;
          const velocity = Math.round(clamp((Number(step.velocity)||100)+(step.accent?20:0),1,127));
          for (let r=0;r<ratchets;r++) {
            const tick = Math.max(0,Math.round(globalStep*TICKS_PER_STEP+offset+r*interval));
            for (const note of notes) {
              events.push({tick,priority:1,order:order++,data:[0x90|channel,note,velocity]});
              events.push({tick:tick+Math.max(1,Math.round(duration)),priority:0,order:order++,data:[0x80|channel,note,0]});
            }
          }
        }
      }
      chunks.push(encodeTrack(events,endTick));
    }
    return bytes(chunk('MThd',[0,1,0,14,(PPQ>>>8)&255,PPQ&255]),...chunks);
  }
  return Object.freeze({ PPQ, TICKS_PER_STEP, exportSMF });
})();
