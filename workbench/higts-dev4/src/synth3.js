/* ---------- GTS 3.0.0-dev.3 — synthé interne « GTS Synth » (synthèse pure, Web Audio) ----------
   Fichier NOUVEAU. Aucun échantillon : kick, clap, hat, perc, ACID (monophonique, glissé 303), LEAD (polyphonique, supersaw + chorus), delay ping-pong,
   réverbération à réponse impulsionnelle synthétisée, chaîne master (saturation douce → compresseur → limiteur → écrêtage doux : le signal ne dépasse jamais ±1).
   Aucune dépendance au DOM : create(ac) accepte un AudioContext OU un OfflineAudioContext (c'est ainsi que les tests le mesurent, tests/v3/test-browser-synth.js).
   STATUT : mesuré en rendu hors-ligne (hauteur, enveloppes, crête, continu, balayage de filtre, choke du charleston). La QUALITÉ SONORE (« est-ce que ça sonne ? ») ne se
   mesure pas : elle se juge à l'écoute ; les valeurs par défaut sont des hypothèses à régler à l'oreille. Aucune écoute n'a été faite ici. */
GTS3.synth = (function () {
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, x) => a + (b - a) * x;
  const expmap = (a, b, x) => a * Math.pow(b / a, x);

  /* ---- Schéma des paramètres : source unique pour l'interface (potards), les presets et le MIDI (CC). ---- */
  const MIX = (lv, dly, rev) => [['level', 'Niveau', 0, 1.25, lv], ['pan', 'Pan', -1, 1, 0], ['dly', 'Envoi delay', 0, 1, dly], ['rev', 'Envoi reverb', 0, 1, rev]];
  const G = (g, name, arr) => arr.map(([k, label, min, max, def, unit, curve]) => ({ id: g + '.' + k, group: g, groupName: name, key: k, label, min, max, def, unit: unit || '', curve: curve || 'lin' }));
  const SCHEMA = [].concat(
    G('kick', 'KICK', [['tune', 'Accord', 30, 90, 50, 'Hz'], ['punch', 'Punch', 0, 1, .6], ['decay', 'Decay', .12, 1.2, .42, 's', 'exp'], ['click', 'Click', 0, 1, .25], ['drive', 'Drive', 0, 1, .3]].concat(MIX(.95, 0, 0))),
    G('clap', 'CLAP', [['tone', 'Timbre', 800, 3000, 1500, 'Hz', 'exp'], ['decay', 'Decay', .08, .6, .22, 's', 'exp']].concat(MIX(.8, .05, .3))),
    G('hat', 'HAT', [['tone', 'Timbre', -1, 1, 0], ['closed', 'Fermé', .02, .12, .045, 's', 'exp'], ['open', 'Ouvert', .12, .8, .28, 's', 'exp']].concat(MIX(.55, 0, .1))),
    G('perc', 'PERC', [['tune', 'Accord', -12, 12, 0, 'st'], ['decay', 'Decay', .06, .5, .2, 's', 'exp'], ['fm', 'FM', 0, 1, .35]].concat(MIX(.6, .1, .2))),
    G('acid', 'ACID', [['cut', 'Cutoff', 0, 1, .38], ['res', 'Résonance', 0, 1, .6], ['envmod', 'Env mod', 0, 1, .55], ['decay', 'Decay env', .08, 1.6, .3, 's', 'exp'], ['wave', 'Onde (scie→carré)', 0, 1, 0],
      ['slide', 'Slide', 20, 200, 70, 'ms', 'exp'], ['drive', 'Drive', 0, 1, .35], ['accent', 'Accent', 0, 1, .7], ['mod', 'Molette → cutoff', 0, 1, .5]].concat(MIX(.8, .3, .1))),
    G('lead', 'LEAD', [['cut', 'Cutoff', 0, 1, .55], ['res', 'Résonance', 0, 1, .25], ['envmod', 'Env mod', 0, 1, .4], ['atk', 'Attaque', .002, 1.5, .01, 's', 'exp'], ['dec', 'Decay', .03, 2, .35, 's', 'exp'], ['sus', 'Sustain', 0, 1, .6],
      ['rel', 'Release', .02, 2.5, .18, 's', 'exp'], ['detune', 'Désaccord', 0, 40, 14, 'ct'], ['sub', 'Sub', 0, 1, .25], ['chorus', 'Chorus', 0, 1, .4], ['mod', 'Molette → cutoff', 0, 1, .5]].concat(MIX(.6, .4, .25))),
    G('fx', 'FX', [['dsteps', 'Delay (pas)', 1, 8, 3, 'pas'], ['dfb', 'Feedback', 0, .9, .4], ['dtone', 'Ton du delay', 800, 9000, 3500, 'Hz', 'exp'], ['dret', 'Retour delay', 0, 1, .8], ['rret', 'Retour reverb', 0, 1, .35]]),
    G('master', 'MASTER', [['vol', 'Volume', 0, 1.2, .8], ['sat', 'Saturation', 0, 1, .25], ['glue', 'Glue (compression)', 0, 1, .4]])
  );
  const BYID = {}; SCHEMA.forEach(s => { BYID[s.id] = s; });
  const toNorm = (s, v) => s.curve === 'exp' ? Math.log(clamp(v, s.min, s.max) / s.min) / Math.log(s.max / s.min) : (clamp(v, s.min, s.max) - s.min) / (s.max - s.min);
  const fromNorm = (s, x) => { x = clamp(x, 0, 1); return s.curve === 'exp' ? s.min * Math.pow(s.max / s.min, x) : s.min + (s.max - s.min) * x; };
  /* Contrôleurs MIDI du synthé (le synthé est le nôtre : ces numéros sont NOS choix, pas ceux d'une machine). Appliqués à la cible du canal (acid / lead / batterie → master). */
  const DEFAULT_CCMAP = { cut: 74, res: 71, decay: 75, envmod: 76, slide: 77, drive: 78, wave: 79, level: 7, pan: 10, rev: 91, dly: 94, atk: 73, rel: 72, sus: 70, sub: 80, detune: 81, chorus: 93 };

  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const shaper = k => { const n = 2048, c = new Float32Array(n), d = Math.tanh(k); for (let i = 0; i < n; i++) c[i] = Math.tanh(k * (i / (n - 1) * 2 - 1)) / d; return c; };
  const softclip = () => { const n = 2048, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(1.1 * x) / Math.tanh(1.1) * .98; } return c; };

  const TRIM = .35;
  function create(ac, o) {
    o = o || {};
    const P = {}; SCHEMA.forEach(s => { P[s.id] = s.def; });
    if (o.params) Object.keys(o.params).forEach(k => { if (BYID[k] && Number.isFinite(+o.params[k])) P[k] = clamp(+o.params[k], BYID[k].min, BYID[k].max); });
    const ccMap = Object.assign({}, DEFAULT_CCMAP, o.ccMap || {});
    const g = () => ac.createGain(), sr = ac.sampleRate;
    const p = id => P[id];
    const PREVIEW = Object.create(null);
    const effective = id => Object.prototype.hasOwnProperty.call(PREVIEW, id) ? PREVIEW[id] : P[id];
    const state = { sd: .125, bend: { acid: 0, lead: 0 }, mod: { acid: 0, lead: 0 }, ccVal: {} };
    let disposed = false;
    const assertActive = () => { if (disposed) throw new Error('GTS synth instance disposed'); };

    /* bruit déterministe (2 s) */
    const noiseBuf = ac.createBuffer(1, sr * 2, sr); { const d = noiseBuf.getChannelData(0), r = mulberry(0xC0FFEE); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; }
    const nz = (t, d, r) => { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.start(t, (r === undefined ? .37 : r) % 1.5); s.stop(t + d); return s; };
    const bq = (type, f, q) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q !== undefined) b.Q.value = q; return b; };
    let rr = 1; const rnd = () => (rr = (rr * 16807) % 2147483647) / 2147483647;     // jitter de départ de bruit, déterministe

    /* ---- chaîne master ---- */
    const mixBus = g(), satPre = g(), dcOut = bq('highpass', 20, .5), sat = ac.createWaveShaper(), comp = ac.createDynamicsCompressor(), lim = ac.createDynamicsCompressor(), clip = ac.createWaveShaper(), outG = g(), fin = g();
    mixBus.gain.value = TRIM;                                    // marge de niveau (dev.3 correctif) : la somme des 6 groupes dépassait 0 dBFS AVANT le compresseur (crête 1,39 mesurée), donc écrêtage/limitation audibles
    sat.curve = shaper(2); sat.oversample = '2x'; clip.curve = softclip();
    const DRV = shaper(3);                                         // courbe de saturation partagée : le « drive » est un pré-gain (la courbe n'est jamais réaffectée)
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = .012; comp.release.value = .16;
    lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .08;
    /* volume AVANT le limiteur et l'écrêtage doux : la crête de sortie ne dépasse jamais 0,98 quel que soit le réglage */
    mixBus.connect(satPre); satPre.connect(sat); sat.connect(dcOut); dcOut.connect(comp); comp.connect(outG); outG.connect(lim); lim.connect(clip); clip.connect(fin);
    const out = fin;
    const analyser = ac.createAnalyser ? ac.createAnalyser() : null; if (analyser) { analyser.fftSize = 1024; fin.connect(analyser); }

    /* ---- bandes de mixage par groupe : niveau, pan, envois delay / reverb ---- */
    const strips = {};
    const dlyIn = g(), revIn = g();
    ['kick', 'clap', 'hat', 'perc', 'acid', 'lead'].forEach(k => {
      const inN = g(), lvl = g(), pan = ac.createStereoPanner ? ac.createStereoPanner() : g(), sd = g(), sr_ = g();
      inN.connect(lvl); lvl.connect(pan); pan.connect(mixBus); lvl.connect(sd); sd.connect(dlyIn); lvl.connect(sr_); sr_.connect(revIn);
      strips[k] = { in: inN, lvl, pan, sd, sr: sr_ };
    });
    /* delay ping-pong filtré */
    const dL = ac.createDelay(4), dR = ac.createDelay(4), fbL = g(), fbR = g(), tone = bq('lowpass', 3500, .5), tone2 = bq('lowpass', 3500, .5), dRet = g(), pL = ac.createStereoPanner ? ac.createStereoPanner() : g(), pR = ac.createStereoPanner ? ac.createStereoPanner() : g();
    dlyIn.connect(dL); dL.connect(tone); tone.connect(fbL); fbL.connect(dR); dR.connect(tone2); tone2.connect(fbR); fbR.connect(dL);
    dL.connect(pL); dR.connect(pR); if (pL.pan) { pL.pan.value = -.7; pR.pan.value = .7; } pL.connect(dRet); pR.connect(dRet); dRet.connect(mixBus);
    /* reverb : IR stéréo synthétisée (bruit à décroissance exponentielle et amortissement croissant), déterministe */
    const conv = ac.createConvolver(), rRet = g(), rHp = bq('highpass', 220, .5);
    { const len = Math.floor(sr * 1.9), ir = ac.createBuffer(2, len, sr);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c), r = mulberry(7001 + c * 313); let lp = 0;
        for (let i = 0; i < len; i++) { const x = i / len, a = Math.exp(-4.6 * x), k = .85 - .75 * x; lp = lp * (1 - k) + (r() * 2 - 1) * k; d[i] = lp * a * (x < .004 ? x / .004 : 1) * .5; } }
      conv.buffer = ir; }
    revIn.connect(rHp); rHp.connect(conv); conv.connect(rRet); rRet.connect(mixBus);

    function applyAll(t, immediate) {                                   // immediate : à la création, valeurs posées d'emblée (sinon les envois fuiraient pendant la 1re ms)
      t = t === undefined ? ac.currentTime : t;
      const T = (a, v) => { if (immediate) a.value = v; else a.setTargetAtTime(v, t, .02); };
      Object.keys(strips).forEach(k => { const s = strips[k]; T(s.lvl.gain, p(k + '.level')); if (s.pan.pan) T(s.pan.pan, p(k + '.pan')); T(s.sd.gain, p(k + '.dly')); T(s.sr.gain, p(k + '.rev')); });
      const dt = clamp(Math.round(p('fx.dsteps')) * state.sd, .01, 3.9);
      if (immediate) { dL.delayTime.value = dt; dR.delayTime.value = dt; } else { dL.delayTime.setTargetAtTime(dt, t, .03); dR.delayTime.setTargetAtTime(dt, t, .03); }
      T(fbL.gain, p('fx.dfb')); T(fbR.gain, p('fx.dfb')); T(tone.frequency, p('fx.dtone')); T(tone2.frequency, p('fx.dtone')); T(dRet.gain, p('fx.dret')); T(rRet.gain, p('fx.rret'));
      T(outG.gain, p('master.vol')); T(comp.ratio, 1.5 + p('master.glue') * 4); T(comp.threshold, -8 - p('master.glue') * 16);
      T(satPre.gain, .5 + p('master.sat') * 1.5);
    }
    const refreshSat = () => { };

    /* ---- voix de batterie ---- */
    function kick(t, v) {
      const k = id => p('kick.' + id), f0 = k('tune'), f1 = f0 * (1 + 3.5 * k('punch')), tp = .015 + .09 * k('punch'), dec = k('decay');
      const os = ac.createOscillator(), ga = g(), ws = ac.createWaveShaper(), pre = g(); ws.curve = DRV; pre.gain.value = .6 + k('drive') * 2.4;
      os.frequency.setValueAtTime(f1, t); os.frequency.exponentialRampToValueAtTime(f0, t + tp);
      ga.gain.setValueAtTime(.0001, t); ga.gain.linearRampToValueAtTime(v, t + .002); ga.gain.exponentialRampToValueAtTime(.0005, t + .002 + dec);
      os.connect(pre); pre.connect(ws); ws.connect(ga); ga.connect(strips.kick.in); os.start(t); os.stop(t + dec + .06);
      if (k('click') > 0) { const c = nz(t, .02, rnd() * 1.4), hp = bq('highpass', 2500, .7), cg = g(); cg.gain.setValueAtTime(v * k('click') * .6, t); cg.gain.exponentialRampToValueAtTime(.0005, t + .012); c.connect(hp); hp.connect(cg); cg.connect(strips.kick.in); }
    }
    function clap(t, v) {
      const bp = bq('bandpass', p('clap.tone'), 1.1), hp = bq('highpass', 500, .6), ga = g(), dec = p('clap.decay');
      nz(t, dec + .1, rnd() * 1.4).connect(bp); bp.connect(hp); hp.connect(ga); ga.connect(strips.clap.in);
      ga.gain.setValueAtTime(.0001, t);
      [0, .011, .023].forEach(of => { ga.gain.setValueAtTime(v * .9, t + of); ga.gain.setTargetAtTime(.04 * v, t + of + .001, .0035); });
      ga.gain.setValueAtTime(v, t + .036); ga.gain.setTargetAtTime(0, t + .038, dec / 5);
    }
    let openHat = null;
    const HATF = [205.3, 304.4, 369.6, 522.7, 540, 800];
    /* dev.3 : banque de charleston PERSISTANTE (6 carrés + bruit + filtres tournent en continu) ; chaque coup ne crée plus qu'un gain d'enveloppe.
       Avant : 6 oscillateurs + bruit + 2 filtres recréés à CHAQUE coup = ~18 ms de rendu par coup mesurés (4,7 × le coût de l'acid entier). */
    let HB = null;
    const hatMul = () => Math.pow(2, p('hat.tone') * .5);
    function ensureHat() {
      if (HB) return HB;
      const m = hatMul(), sm = g(), bp = bq('bandpass', 10000 * m, .8), hp = bq('highpass', 7000, .6), out = g(), ng = g();
      sm.gain.value = .11; ng.gain.value = .35;
      const oscs = HATF.map(f => { const os = ac.createOscillator(); os.type = 'square'; os.frequency.value = f * m; os.connect(sm); os.start(); return os; });
      const nsrc = ac.createBufferSource(); nsrc.buffer = noiseBuf; nsrc.loop = true; nsrc.connect(ng); nsrc.start();
      sm.connect(bp); ng.connect(bp); bp.connect(hp); hp.connect(out);
      HB = { oscs, bp, out, nsrc }; return HB;
    }
    function hatTune(t) { if (!HB) return; const m = hatMul(); HB.oscs.forEach((o, i) => o.frequency.setTargetAtTime(HATF[i] * m, t, .02)); HB.bp.frequency.setTargetAtTime(10000 * m, t, .02); }
    function hat(t, v, open) {
      const hb = ensureHat();
      if (openHat && openHat.end > t) { openHat.g.gain.cancelScheduledValues(t); openHat.g.gain.setTargetAtTime(0, t, .004); openHat.end = t; }
      const ga = g(), dec = open ? p('hat.open') : p('hat.closed'), tau = dec / 4.6, len = dec * 1.6 + .02;
      hb.out.connect(ga); ga.connect(strips.hat.in);
      ga.gain.setValueAtTime(.0001, t); ga.gain.linearRampToValueAtTime(v * .9, t + .0008); ga.gain.setTargetAtTime(0, t + .0008, tau);
      const cs = ac.createConstantSource(); cs.start(t); cs.stop(t + len); cs.onended = () => { try { hb.out.disconnect(ga); } catch (e) { } try { ga.disconnect(); } catch (e) { } };   // libère le gain du coup
      if (open) openHat = { g: ga, end: t + len };
    }
    const PERCF = [800, 150, 210, 320];
    function perc(t, v, n) {
      const k = (n | 0) & 3, f = PERCF[k] * Math.pow(2, p('perc.tune') / 12), dec = k ? p('perc.decay') : p('perc.decay') * .4, fm = p('perc.fm');
      const car = ac.createOscillator(), mod = ac.createOscillator(), mg = g(), ga = g();
      car.type = k ? 'sine' : 'triangle'; car.frequency.setValueAtTime(f * 1.7, t); car.frequency.exponentialRampToValueAtTime(f, t + .04);
      mod.frequency.value = f * 1.58; mg.gain.setValueAtTime(f * fm * 1.5, t); mg.gain.exponentialRampToValueAtTime(1, t + dec * .6);
      mod.connect(mg); mg.connect(car.frequency);
      ga.gain.setValueAtTime(.0001, t); ga.gain.linearRampToValueAtTime(v * .8, t + .001); ga.gain.exponentialRampToValueAtTime(.0005, t + dec);
      car.connect(ga); ga.connect(strips.perc.in); car.start(t); mod.start(t); car.stop(t + dec + .03); mod.stop(t + dec + .03);
    }

    /* ---- ACID : une seule voix monophonique persistante (glissé sans re-déclenchement d'enveloppe, comme une 303) ---- */
    let A = null;
    function ensureAcid() {
      if (A) return A;
      const o1 = ac.createOscillator(), o2 = ac.createOscillator(), g1 = g(), g2 = g(), sum = g(), f1 = bq('lowpass', 0, 0), f2 = bq('lowpass', 0, 0), cutSrc = ac.createConstantSource(), envSrc = ac.createConstantSource(), amp = g(), ws = ac.createWaveShaper(), dc = bq('highpass', 28, .5), cmp = g();
      o1.type = 'sawtooth'; o2.type = 'square'; f1.frequency.value = 0; f2.frequency.value = 0;
      cutSrc.offset.value = acidBase(); envSrc.offset.value = 0;
      cutSrc.connect(f1.frequency); cutSrc.connect(f2.frequency); envSrc.connect(f1.frequency); envSrc.connect(f2.frequency);
      f1.Q.value = effective('acid.res') * 21; f2.Q.value = effective('acid.res') * 5;
      o1.connect(g1); o2.connect(g2); g1.connect(sum); g2.connect(sum); sum.connect(f1); f1.connect(f2); f2.connect(amp); amp.connect(ws); ws.connect(dc); dc.connect(cmp); cmp.connect(strips.acid.in);
      const pre = g(); amp.disconnect(); amp.connect(pre); pre.connect(ws); ws.curve = DRV;
      amp.gain.value = 0; o1.frequency.value = 110; o2.frequency.value = 110; o1.start(); o2.start(); cutSrc.start(); envSrc.start();
      A = { o1, o2, g1, g2, f1, f2, cutSrc, envSrc, amp, ws, pre, cmp, cur: null, gateOff: -1, notes: [], lvl: 0 };
      return A;
    }
    const acidBase = () => expmap(70, 5000, clamp(effective('acid.cut') + state.mod.acid * p('acid.mod') * .6, 0, 1));
    function acidLive(t, changes) {
      if (!A) return;
      changes = changes || { cut: true, res: true };
      if (changes.cut) { A.cutSrc.offset.cancelScheduledValues(t); A.cutSrc.offset.setTargetAtTime(acidBase(), t, .03); }
      if (changes.res) { A.f1.Q.setTargetAtTime(effective('acid.res') * 21, t, .01); A.f2.Q.setTargetAtTime(effective('acid.res') * 5, t, .01); }
    }
    function acidOn(t, midi, vel, acc, slide) {
      const a = ensureAcid(), k = id => p('acid.' + id), f = hz(midi), mod = state.mod.acid, wave = k('wave');
      const base = acidBase(), boost = acc ? 1 + k('accent') * .9 : 1;
      const peak = Math.min(base * Math.pow(2, k('envmod') * 4 * boost * (.55 + .45 * vel / 127)), 15000);   // dev.3 : l'enveloppe monte de N OCTAVES au-dessus du cutoff (avant : + N × 7000 Hz absolus, qui écrasaient le réglage du cutoff)
      const dec = acc ? Math.min(k('decay'), .22) : k('decay'), tau = dec / 3;
      // Q est initialisé à la création et ne change qu'à la demande réelle de Résonance.
      a.g1.gain.setValueAtTime(.5 * (1 - wave * .6), t); a.g2.gain.setValueAtTime(.32 * wave, t);
      const legato = slide && a.cur !== null && t < a.gateOff + .002;
      [a.o1, a.o2].forEach(o => { o.frequency.cancelScheduledValues(t); if (legato) { o.frequency.setTargetAtTime(f, t, k('slide') / 3000); } else o.frequency.setValueAtTime(f, t); });
      const lv = (acc ? .5 : .34) * (.45 + .55 * vel / 127) * (acc ? 1 + k('accent') * .45 : 1);
      a.amp.gain.cancelScheduledValues(t);
      if (legato) { a.amp.gain.setValueAtTime(a.lvl, t); a.amp.gain.setTargetAtTime(lv, t, .01); }
      else {
        a.amp.gain.setTargetAtTime(lv, t, .0018);
        // La base (cutSrc) et l'enveloppe (envSrc) sont indépendantes : changer le cutoff ne détruit pas la décroissance.
        a.envSrc.offset.cancelScheduledValues(t);
        a.envSrc.offset.setValueAtTime(Math.max(0, peak - base), t);
        a.envSrc.offset.setTargetAtTime(0, t, tau);
      }
      a.lvl = lv; a.cur = midi; a.gateOff = Infinity;
      a.pre.gain.setValueAtTime(.8 + k('drive') * 3.2, t); a.cmp.gain.setValueAtTime(1 / (1 + k('drive') * .6), t);
    }
    function acidOff(t) {
      const a = A; if (!a) return;
      a.amp.gain.cancelScheduledValues(t); a.amp.gain.setTargetAtTime(0, t, .010); a.gateOff = t;
    }

    /* ---- LEAD : polyphonie (8), supersaw 5 scies + sub, filtre passe-bas, ADSR, chorus ---- */
    const chorusIn = g(), chDry = g(), chWet = g(), cD1 = ac.createDelay(.05), cD2 = ac.createDelay(.05), cL = ac.createOscillator(), cLg = g(), cLg2 = g();
    chorusIn.connect(chDry); chDry.connect(strips.lead.in);
    cD1.delayTime.value = .014; cD2.delayTime.value = .019; cL.frequency.value = .42; cLg.gain.value = .0035; cLg2.gain.value = -.0035; cL.connect(cLg); cL.connect(cLg2); cLg.connect(cD1.delayTime); cLg2.connect(cD2.delayTime); cL.start();
    chorusIn.connect(cD1); chorusIn.connect(cD2);
    const cP1 = ac.createStereoPanner ? ac.createStereoPanner() : g(), cP2 = ac.createStereoPanner ? ac.createStereoPanner() : g(); if (cP1.pan) { cP1.pan.value = -.8; cP2.pan.value = .8; }
    cD1.connect(cP1); cD2.connect(cP2); cP1.connect(chWet); cP2.connect(chWet); chWet.connect(strips.lead.in);
    const leadVoices = [];
    function leadOn(t, midi, vel, durS) {
      const k = id => p('lead.' + id), mod = state.mod.lead;
      for (let i = leadVoices.length - 1; i >= 0; i--) if (leadVoices[i].end < t - .1) leadVoices.splice(i, 1);
      while (leadVoices.filter(v => !v.released).length >= 8) { const v = leadVoices.find(x => !x.released); v.kill(t); }
      const lp = bq('lowpass', 800, k('res') * 14), amp = g(), sub = ac.createOscillator(), sg = g(), oscs = [];
      const base = expmap(150, 9000, clamp(k('cut') + mod * k('mod') * .6, 0, 1)), peak = Math.min(base * Math.pow(2, k('envmod') * 3.5 * (.5 + .5 * vel / 127)), 16000);
      const spread = k('detune'), det = [-1, -.5, 0, .5, 1], gs = [.55, .8, 1, .8, .55], norm = .5 / 3.7, lv = 2.2 * (.3 + .7 * vel / 127), A_ = k('atk'), D_ = k('dec'), S_ = k('sus'), R_ = k('rel');
      det.forEach((d, i) => { const o = ac.createOscillator(), og = g(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz(midi), t); o.detune.setValueAtTime(d * spread + state.bend.lead * 100, t); og.gain.value = gs[i] * norm; o.connect(og); og.connect(lp); o.start(t); oscs.push(o); });
      sub.type = 'sine'; sub.frequency.setValueAtTime(hz(midi - 12), t); sg.gain.value = k('sub') * .35; sub.connect(sg); sg.connect(lp); sub.start(t); oscs.push(sub);
      lp.frequency.setValueAtTime(peak, t); lp.frequency.setTargetAtTime(base, t, D_ / 3);
      amp.gain.setValueAtTime(.0001, t); amp.gain.linearRampToValueAtTime(lv, t + A_); amp.gain.setTargetAtTime(lv * S_, t + A_, D_ / 3);
      lp.connect(amp); amp.connect(chorusIn);
      const v = { midi, oscs, amp, lp, released: false, end: Infinity,
        off(tt) { if (this.released) return; this.released = true; amp.gain.cancelScheduledValues(tt); amp.gain.setTargetAtTime(0, tt, R_ / 4); this.end = tt + R_ * 1.6 + .05; oscs.forEach(o => o.stop(this.end)); },
        kill(tt) { amp.gain.cancelScheduledValues(tt); amp.gain.setTargetAtTime(0, tt, .006); oscs.forEach(o => { try { o.stop(tt + .05); } catch (e) { } }); this.released = true; this.end = tt + .05; } };
      leadVoices.push(v);
      if (durS !== undefined && durS !== null) v.off(t + durS);
      chDry.gain.setTargetAtTime(1 - k('chorus') * .35, t, .02); chWet.gain.setTargetAtTime(k('chorus') * .7, t, .02);
      return v;
    }

    /* ---- API ---- */
    function trigger(e, when, sd) {                                   // événement du séquenceur (même forme que audio.js : id, note, vel, acc, slideIn, dur en pas, n)
      assertActive();
      setStep(sd); refreshSat();
      const v = clamp(e.vel / 127, .02, 1), dur = e.dur * sd;
      if (e.id === 'kick') kick(when, v); else if (e.id === 'clap') clap(when, v);
      else if (e.id === 'hat') hat(when, v, e.n === 1); else if (e.id === 'perc') perc(when, v, e.n);
      else if (e.id === 'acid') { acidOn(when, e.note, e.vel, !!e.acc, !!e.slideIn); acidOff(when + Math.max(.01, dur)); }
      else if (e.id === 'lead') leadOn(when, e.note, e.vel, Math.max(.02, dur));
    }
    function setStep(sd) {
      assertActive();
      if (sd && Math.abs(sd - state.sd) > 1e-6) { state.sd = sd; const dt = clamp(Math.round(p('fx.dsteps')) * sd, .01, 3.9), t = ac.currentTime; dL.delayTime.setTargetAtTime(dt, t, .03); dR.delayTime.setTargetAtTime(dt, t, .03); }
    }
    /* MIDI temps réel (mode instrument) : cible = 'acid' | 'lead' | 'drums' */
    const DRUMS = { 36: ['kick'], 35: ['kick'], 37: ['perc', 0], 38: ['clap'], 39: ['clap'], 40: ['clap'], 42: ['hat', 0], 44: ['hat', 0], 46: ['hat', 1], 41: ['perc', 1], 43: ['perc', 2], 45: ['perc', 3], 47: ['perc', 3] };
    const held = { acid: [], lead: new Map() };
    function noteOn(target, midi, vel, t, o2) {
      assertActive();
      t = t === undefined ? ac.currentTime + .005 : t; vel = clamp(vel | 0, 1, 127); refreshSat();
      if (target === 'drums') { const d = DRUMS[midi]; if (!d) return false; const v = vel / 127; if (d[0] === 'kick') kick(t, v); else if (d[0] === 'clap') clap(t, v); else if (d[0] === 'hat') hat(t, v, d[1] === 1); else perc(t, v, d[1]); return true; }
      if (target === 'acid') {
        const st = held.acid, acc = vel >= ((o2 && o2.accentVel) || 100), legato = st.length > 0; st.push({ midi, vel });
        acidOn(t, midi, vel, acc, legato); return true;
      }
      if (target === 'lead') { const old = held.lead.get(midi); if (old) old.kill(t); held.lead.set(midi, leadOn(t, midi, vel)); return true; }
      return false;
    }
    function noteOff(target, midi, t) {
      assertActive();
      t = t === undefined ? ac.currentTime + .005 : t;
      if (target === 'acid') {
        const st = held.acid, i = st.findIndex(x => x.midi === midi); if (i < 0) return;
        const wasTop = i === st.length - 1; st.splice(i, 1);
        if (!st.length) acidOff(t); else if (wasTop) { const b = st[st.length - 1]; acidOn(t, b.midi, b.vel, false, true); }       // dernière note tenue qui reprend (priorité à la dernière note), glissée
      } else if (target === 'lead') { const v = held.lead.get(midi); if (v) { v.off(t); held.lead.delete(midi); } }
    }
    function allNotesOff(t) {
      assertActive();
      t = t === undefined ? ac.currentTime : t; held.acid.length = 0; acidOff(t); held.lead.forEach(v => v.off(t)); held.lead.clear(); leadVoices.forEach(v => v.off(t));
    }
    function dispose(t) {
      if (disposed) return;
      t = t === undefined ? ac.currentTime : t;
      allNotesOff(t);
      const stop = node => { if (node && typeof node.stop === 'function') { try { node.stop(t); } catch (e) { /* déjà arrêté ou jamais démarré */ } } };
      const disconnect = node => { if (node && typeof node.disconnect === 'function') { try { node.disconnect(); } catch (e) { /* déjà déconnecté */ } } };
      if (A) {
        [A.o1, A.o2, A.cutSrc, A.envSrc].forEach(stop);
        [A.o1, A.o2, A.g1, A.g2, A.f1, A.f2, A.cutSrc, A.envSrc, A.amp, A.ws, A.pre, A.dc, A.cmp].forEach(disconnect);
        A = null;
      }
      if (HB) {
        HB.oscs.forEach(stop); stop(HB.nsrc);
        [HB.oscs, HB.nsrc, HB.bp, HB.out].flat().forEach(disconnect);
        HB = null;
      }
      leadVoices.forEach(v => {
        try { v.kill(t); } catch (e) { }
        (v.oscs || []).forEach(node => { stop(node); disconnect(node); });
        disconnect(v.lp); disconnect(v.amp);
      });
      leadVoices.length = 0;
      stop(cL);
      const nodes = [
        mixBus, satPre, sat, dcOut, comp, outG, lim, clip, fin, analyser,
        dlyIn, revIn, dL, dR, fbL, fbR, tone, tone2, dRet, pL, pR,
        conv, rRet, rHp, chorusIn, chDry, chWet, cD1, cD2, cL, cLg, cLg2, cP1, cP2
      ];
      Object.keys(strips).forEach(k => Object.keys(strips[k]).forEach(key => nodes.push(strips[k][key])));
      nodes.forEach(disconnect);
      openHat = null;
      disposed = true;
    }
    function pitchBend(target, semis, t) {
      assertActive();
      t = t === undefined ? ac.currentTime : t; if (target !== 'acid' && target !== 'lead') return;
      state.bend[target] = semis;
      if (target === 'acid' && A) [A.o1, A.o2].forEach(o => o.detune.setTargetAtTime(semis * 100, t, .004));
      if (target === 'lead') leadVoices.forEach(v => { if (!v.released) v.oscs.forEach((o, i) => { if (i < 5) o.detune.setTargetAtTime([-1, -.5, 0, .5, 1][i] * p('lead.detune') + semis * 100, t, .004); }); });
    }
    function modWheel(target, x01) {
      assertActive();
      if (target === 'acid' || target === 'lead') {
        const before = target === 'acid' ? acidBase() : null;
        state.mod[target] = clamp(x01, 0, 1);
        if (target === 'acid' && acidBase() !== before) acidLive(ac.currentTime, { cut: true });
      }
    }
    function setParam(id, v, when) {
      assertActive();
      const spec = BYID[id];
      if (!spec || !Number.isFinite(+v)) return false;
      const cutBefore = acidBase(), resBefore = effective('acid.res');
      P[id] = clamp(+v, spec.min, spec.max);
      const t = when === undefined || when === null ? ac.currentTime : Math.max(ac.currentTime, Number(when) || 0);
      const dot = id.indexOf('.'), group = id.slice(0, dot), key = id.slice(dot + 1);

      /* Mise à jour ciblée : un potard ne doit jamais recalculer les autres strips,
         le delay, la reverb et le master. Les paramètres de synthèse non-live sont
         lus au prochain déclenchement de leur voix. */
      const strip = strips[group];
      if (strip) {
        if (key === 'level') strip.lvl.gain.setTargetAtTime(p(id), t, .02);
        else if (key === 'pan' && strip.pan.pan) strip.pan.pan.setTargetAtTime(p(id), t, .02);
        else if (key === 'dly') strip.sd.gain.setTargetAtTime(effective(id), t, .02);
        else if (key === 'rev') strip.sr.gain.setTargetAtTime(p(id), t, .02);
      }
      if (group === 'fx') {
        if (key === 'dsteps') {
          const dt = clamp(Math.round(p('fx.dsteps')) * state.sd, .01, 3.9);
          dL.delayTime.setTargetAtTime(dt, t, .03); dR.delayTime.setTargetAtTime(dt, t, .03);
        } else if (key === 'dfb') { fbL.gain.setTargetAtTime(p(id), t, .02); fbR.gain.setTargetAtTime(p(id), t, .02); }
        else if (key === 'dtone') { tone.frequency.setTargetAtTime(p(id), t, .02); tone2.frequency.setTargetAtTime(p(id), t, .02); }
        else if (key === 'dret') dRet.gain.setTargetAtTime(p(id), t, .02);
        else if (key === 'rret') rRet.gain.setTargetAtTime(p(id), t, .02);
      }
      if (group === 'master') {
        if (key === 'vol') outG.gain.setTargetAtTime(p(id), t, .02);
        else if (key === 'glue') { comp.ratio.setTargetAtTime(1.5 + p(id) * 4, t, .02); comp.threshold.setTargetAtTime(-8 - p(id) * 16, t, .02); }
        else if (key === 'sat') satPre.gain.setTargetAtTime(.5 + p(id) * 1.5, t, .02);
      }
      if (id === 'acid.cut' || id === 'acid.mod') { if (acidBase() !== cutBefore) acidLive(t, { cut: true }); }
      else if (id === 'acid.res' && effective('acid.res') !== resBefore) acidLive(t, { res: true });
      if (id === 'hat.tone') hatTune(t);
      if (id === 'lead.cut' || id === 'lead.res') leadVoices.forEach(x => {
        if (!x.released && x.lp) {
          x.lp.frequency.setTargetAtTime(expmap(150, 9000, clamp(p('lead.cut') + state.mod.lead * p('lead.mod') * .6, 0, 1)), t, .03);
          x.lp.Q.setTargetAtTime(p('lead.res') * 14, t, .01);
        }
      });
      return true;
    }
    /* CC → paramètre de la cible : 'acid'/'lead' ; 'drums' → master */
    function cc(target, num, val) {
      assertActive();
      let key = Object.keys(ccMap).find(k => ccMap[k] === num); if (target === 'drums') { target = 'master'; if (key === 'level') key = 'vol'; }
      if (num === 1) { modWheel(target, val / 127); return true; }
      if (!key) return false; let id = target + '.' + key; if (!BYID[id]) return false;
      return setParam(id, fromNorm(BYID[id], val / 127));
    }
    const PREVIEW_IDS = ['acid.cut', 'acid.res', 'lead.dly'];
    function setPreviewParams(patch, when) {
      assertActive();
      if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return false;
      const ids = Object.keys(patch), resolved = {};
      // Première passe : valider intégralement le lot avant toute mutation.
      for (const id of ids) {
        if (PREVIEW_IDS.indexOf(id) < 0) return false;
        const value = patch[id];
        if (value === null) { resolved[id] = null; continue; }
        if (!Number.isFinite(+value)) return false;
        const spec = BYID[id];
        resolved[id] = clamp(+value, spec.min, spec.max);
      }
      const t = when === undefined || when === null ? ac.currentTime : Math.max(ac.currentTime, Number(when) || 0);
      const cutBefore = acidBase(), resBefore = effective('acid.res'), dlyBefore = effective('lead.dly');
      let touched = false;
      for (const id of ids) {
        const value = resolved[id], has = Object.prototype.hasOwnProperty.call(PREVIEW, id);
        if (value === null) { if (has) { delete PREVIEW[id]; touched = true; } }
        else if (!has || PREVIEW[id] !== value) { PREVIEW[id] = value; touched = true; }
      }
      if (!touched) return true;
      const cutChanged = acidBase() !== cutBefore, resChanged = effective('acid.res') !== resBefore;
      if (cutChanged || resChanged) acidLive(t, { cut: cutChanged, res: resChanged });
      if (effective('lead.dly') !== dlyBefore) strips.lead.sd.gain.setTargetAtTime(effective('lead.dly'), t, .02);
      return true;
    }
    function setPreviewParam(id, v, when) { return setPreviewParams({ [id]: v }, when); }
    function clearPreviewParam(id, when) { return setPreviewParams({ [id]: null }, when); }
    function getPreviewParam(id) { return Object.prototype.hasOwnProperty.call(PREVIEW, id) ? PREVIEW[id] : undefined; }
    function getParam(id) { return Object.prototype.hasOwnProperty.call(BYID, id) ? P[id] : undefined; }
    function getParams() { return Object.assign({}, P); }
    applyAll(ac.currentTime, true);
    return { out, analyser, SCHEMA, P, ccMap, trigger, noteOn, noteOff, allNotesOff, pitchBend, modWheel, setParam, setPreviewParam, setPreviewParams, clearPreviewParam, getPreviewParam, getParam, getParams, cc, setStep, dispose, state,
      get disposed() { return disposed; },
      _acidNodes: () => A ? { cutSrc: A.cutSrc, envSrc: A.envSrc, f1: A.f1, f2: A.f2 } : null,
      _voices: { kick, clap, hat, perc }, _nodes: { mixBus, satPre, sat, dcOut, comp, outG, lim, clip, fin, strips, dRet, rRet } };
  }
  return { create, SCHEMA, BYID, toNorm, fromNorm, DEFAULT_CCMAP, hz };
})();
