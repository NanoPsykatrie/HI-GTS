/* ---------- GTS : synthés internes « améliorés » (interface + branchement AudioWorklet) ----------
   Fichier NOUVEAU. Le moteur V2 (audio.js) n'est PAS modifié : ce fichier ENVELOPPE `voice` et `stopPlay` comme ui4.js enveloppe le transport.
   Réglage par défaut : « Classiques (V2) » → chaque enveloppe appelle simplement la fonction V2 : comportement V2 inchangé.
   En mode « Améliorés » : les événements de jeu (les MÊMES que ceux du MIDI et de l'export : tickEvents) sont envoyés, horodatés, à un AudioWorklet
   qui exécute src/v3/synth5-core.js (acid = portage d'Open303, MIT ; batterie et lead écrits pour GTS). La sortie rejoint le bus V2 (saturation + compresseur
   + volume) et le delay V2 pour le lead : les réglages Cutoff / Résonance / Delay / Volume existants restent actifs.
   Rien n'est ajouté au projet : ce réglage n'est PAS dans le JSON de projet (comme « Son de l'écoute »). Il est mémorisé à part (localStorage, facultatif).
   STATUT : DSP testé sous Node (docs/26) ; branchement navigateur testé en Chromium HEADLESS (Playwright, page file://, AudioWorklet réel, signal mesuré sur le bus V2 :
   tests/synth5/test-browser-synth5.js, une seule version de Chromium). NON testé : Chrome/Edge/Firefox de bureau, vraie sortie audio, charge CPU et gigue du worklet réels, écoute. */
const S5 = { leadPreset: 'supersaw', fallback: false, mode: 'classic', envMod: 55, decayPos: 35, node: null, state: 'idle', seq: 0, ac: null, err: '' };
const s5_voice = voice, s5_stopPlay = stopPlay;
/* conversion d'un événement de jeu en messages pour le worklet (fonction pure : testée sous Node) */
function s5Messages(e, when, sd, fxv, cfg) {
  const v = Math.max(0.01, Math.min(1, e.vel / 127));
  if (e.id === 'kick') return [{ k: 'kick', t: when, vel: v }];
  if (e.id === 'clap') return [{ k: 'clap', t: when, vel: v }];
  if (e.id === 'hat') return [{ k: 'hat', t: when, vel: v, open: e.n === 1 }];
  if (e.id === 'perc') return [{ k: 'perc', t: when, vel: v, n: e.n | 0 }];
  if (e.id === 'acid') {
    const id = ++cfg.seq, dur = e.dur * sd;
    return [{ k: 'acidOn', t: when, note: e.note, acc: !!e.acc, slide: !!e.slideIn, id, vel: e.vel,
      p: { bright: true, cutoff: 120 * Math.pow(9000 / 120, fxv.cut), res: Math.min(96, fxv.res * 100), envMod: cfg.envMod, decay: 200 * Math.pow(10, cfg.decayPos / 100) } },
      { k: 'acidOff', t: when + dur, id }];
  }
  return [{ k: 'lead', t: when, note: e.note, vel: v, dur: e.dur * sd, cut: 120 * Math.pow(9000 / 120, fxv.cut), preset: cfg.leadPreset || 'supersaw' }];
}
function s5WorkletSource() {
  return '"use strict";\nconst GTS=(' + GTS_Synth5Factory.toString() + ')();\n' +
    'class GtsSynth5 extends AudioWorkletProcessor{\n' +
    ' constructor(o){super();this.eng=new GTS.Engine(sampleRate,1);this.m=new Float64Array(128);this.s=new Float64Array(128);\n' +
    '  this.port.onmessage=e=>this.msg(e.data);const ev=o&&o.processorOptions&&o.processorOptions.events;if(ev)for(const m of ev)this.msg(m);}\n' +
    ' msg(m){if(m.k==="stop"){this.eng.q.length=0;this.eng.allOff();return;}if(m.p)this.eng.setParams(m.p);m.at=Math.round(m.t*sampleRate);this.eng.push(m);}\n' +
    ' process(inputs,outputs){const o=outputs,n=o[0][0].length;if(this.m.length<n){this.m=new Float64Array(n);this.s=new Float64Array(n);}\n' +
    '  this.eng.frame=currentFrame;this.eng.render(this.m,this.s,n);\n' +
    '  for(let i=0;i<n;i++){o[0][0][i]=this.m[i];if(o[1])o[1][0][i]=this.s[i];}return true;}\n' +
    '}\nregisterProcessor("gts-synth5",GtsSynth5);\n';
}
async function s5Ensure() {
  if (S5.state === 'ready' && S5.ac === ac) return true;
  if (S5.state === 'loading') return false;
  S5.state = 'loading'; s5Msg('Chargement des synthés améliorés…');
  try {
    initAudio();
    /* Page ouverte en double-clic (file://) : Chromium refuse un worklet chargé depuis un Blob (origine opaque, MESURÉ en test navigateur). On essaie d'abord une URL data:,
       puis le Blob (page servie en http/https). */
    const code = s5WorkletSource(); let loaded = false, lastErr = null;
    for (const mk of ac.audioWorklet ?  [() => 'data:text/javascript;charset=utf-8,' + encodeURIComponent(code), () => URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))] : []) {
      const url = mk();
      try { await ac.audioWorklet.addModule(url); loaded = true; } catch (x) { lastErr = x; } finally { if (url.startsWith('blob:')) URL.revokeObjectURL(url); }
      if (loaded) break;
    }
    let node;
    if (loaded) { node = new AudioWorkletNode(ac, 'gts-synth5', { numberOfInputs: 0, numberOfOutputs: 2, outputChannelCount: [1, 1] }); node.connect(bus, 0); node.connect(dlySend, 1); S5.fallback = false; }
    else { node = s5Fallback(); S5.fallback = true; }
    S5.node = node; S5.ac = ac; S5.state = 'ready'; S5.err = ''; s5Msg(S5.fallback ? 'Synthés améliorés actifs en mode de secours (sans AudioWorklet, sans envoi delay du lead).' : 'Synthés améliorés actifs (AudioWorklet).');
    return true;
  } catch (x) {
    S5.state = 'failed'; S5.err = String(x && x.message || x); S5.mode = 'classic'; const sel = $('s5mode'); if (sel) sel.value = 'classic';
    s5Msg('Synthés améliorés indisponibles (' + S5.err + ') : retour aux synthés classiques.'); return false;
  }
}
function s5Msg(t) { const p = $('s5msg'); if (p) p.textContent = t; let b = $('s5banner'); if (!b) { b = document.createElement('div'); b.id = 's5banner'; b.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99;background:#151926;color:#e8eaf2;border:1px solid #ffb454;border-radius:8px;padding:8px 10px;font:13px system-ui;display:none'; document.body.appendChild(b); }
  b.textContent = t; b.style.display = 'block'; clearTimeout(b._t); b._t = setTimeout(() => { b.style.display = 'none'; }, 7000); }
/* Secours sans AudioWorklet : le MÊME cœur DSP tourne sur le fil principal dans un ScriptProcessor (moins efficace, universel). L'envoi delay du lead n'y est pas disponible. */
function s5Fallback() {
  const eng = new (GTS_Synth5Factory().Engine)(ac.sampleRate, 1), sp = ac.createScriptProcessor(1024, 0, 1), main = new Float64Array(1024), send = new Float64Array(1024);
  sp.onaudioprocess = ev => { const o = ev.outputBuffer.getChannelData(0), n = o.length; eng.frame = Math.round(ev.playbackTime * ac.sampleRate); eng.render(main, send, n); for (let i = 0; i < n; i++) o[i] = main[i]; };
  sp.connect(bus);
  return { port: { postMessage: m => { if (m.k === 'stop') { eng.q.length = 0; eng.allOff(); return; } if (m.p) eng.setParams(m.p); m.at = Math.round(m.t * ac.sampleRate); eng.push(m); } }, _sp: sp };
}
voice = function (e, when, sd) {
  if (S5.mode !== 'enh' || !internal || !ac) { s5_voice(e, when, sd); return; }
  if (S5.state !== 'ready' || S5.ac !== ac || !S5.node) { s5Ensure(); s5_voice(e, when, sd); return; }       // pas prêt : repli V2 (jamais de silence)
  for (const m of s5Messages(e, when, sd, fx, S5)) S5.node.port.postMessage(m);
};
stopPlay = function () { s5_stopPlay(); if (S5.node) S5.node.port.postMessage({ k: 'stop' }); };
function s5Save() { try { localStorage.setItem('gts-synth5', JSON.stringify({ mode: S5.mode, envMod: S5.envMod, decayPos: S5.decayPos })); } catch (x) { } }
function s5Init() {
  try { const o = JSON.parse(localStorage.getItem('gts-synth5') || 'null'); if (o) { S5.envMod = Math.max(0, Math.min(100, +o.envMod || 55)); S5.decayPos = Math.max(0, Math.min(100, +o.decayPos || 35)); } } catch (x) { }
  const host = $('vol') && $('vol').closest('.row'); if (!host) return;
  const wrap = document.createElement('div');
  wrap.innerHTML = '<div class="row" style="margin-top:10px"><div class="f"><label class="lbl" for="s5mode">Synthés internes</label>' +
    '<select id="s5mode"><option value="classic">Classiques (V2)</option><option value="enh">Améliorés (expérimental)</option></select></div>' +
    '<div class="f grow"><label class="lbl" for="s5env">Env mod acid</label><input id="s5env" type="range" min="0" max="100"></div>' +
    '<div class="f grow"><label class="lbl" for="s5dec">Decay acid</label><input id="s5dec" type="range" min="0" max="100"></div>' +
    '<div class="f"><label class="lbl" for="s5lead">Lead</label><select id="s5lead"><option value="supersaw">Supersaw</option><option value="hoover">Hoover</option><option value="pluck">Pluck psy</option></select></div><button id="s5test" type="button">Tester</button></div>' +
    '<p id="s5msg" class="hint">Améliorés : acid d\'après Open303 (MIT), batterie et lead réécrits. Les réglages Cutoff, Résonance, Delay et Volume restent actifs. Jamais écoutés par le développeur.</p>';
  host.parentNode.insertBefore(wrap, host.nextSibling);
  $('s5mode').value = 'classic';                                                       // toujours classique au démarrage : l'utilisateur choisit
  $('s5env').value = S5.envMod; $('s5dec').value = S5.decayPos;
  $('s5mode').onchange = e => { S5.mode = e.target.value; s5Save(); if (S5.mode === 'enh') s5Ensure(); else s5Msg('Synthés classiques (V2).'); };
  $('s5lead').onchange = e => { S5.leadPreset = e.target.value; };
  $('s5test').onclick = async () => { initAudio(); ac.resume(); if (S5.mode !== 'enh') { S5.mode = 'enh'; $('s5mode').value = 'enh'; } const ok = await s5Ensure(); if (!ok) return; const t = ac.currentTime + 0.1, p = { bright: true, cutoff: 120 * Math.pow(9000 / 120, fx.cut), res: Math.min(96, fx.res * 100), envMod: S5.envMod, decay: 200 * Math.pow(10, S5.decayPos / 100) };
    S5.node.port.postMessage({ k: 'acidOn', t, note: 36, acc: true, slide: false, id: ++S5.seq, vel: 127, p }); S5.node.port.postMessage({ k: 'acidOff', t: t + 0.4, id: S5.seq });
    S5.node.port.postMessage({ k: 'lead', t: t + 0.6, note: 69, vel: 0.9, dur: 0.5, cut: 120 * Math.pow(9000 / 120, fx.cut), preset: S5.leadPreset }); s5Msg('Test : un acid (accent) puis un lead ' + S5.leadPreset + ' — ' + (S5.fallback ? 'mode de secours' : 'AudioWorklet') + '.'); };
  $('s5env').oninput = e => { S5.envMod = +e.target.value; s5Save(); };
  $('s5dec').oninput = e => { S5.decayPos = +e.target.value; s5Save(); };
}
s5Init();
