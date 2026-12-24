/* ---------- HIGTS : section GHI de l'interface (injectée, comme ui5.js) ----------
   N'écrit que dans GTS3.ghi (réglages) et dans S.v3ghi (clé facultative du projet, comme S.v3midi). Ne touche ni au transport, ni à l'audio, ni au MIDI, ni aux pistes.
   Placement : juste sous « Machine » ; repliée par défaut ; la ligne de titre indique l'état (GHI OFF / ON · comportement). */
GTS3.initGhiUI = function (G) {
  const first = document.querySelector('section.panel'); if (!G || !first) return;
  const NAMES = GTS3.GHI.NAMES, sec = document.createElement('section'); sec.className = 'panel'; sec.id = 'ghipanel';
  sec.innerHTML = '<details id="ghiBox"><summary id="ghiSum">GHI — Intelligence harmonique géométrique · OFF</summary>' +
    '<div class="row" style="margin-top:8px"><label class="chk"><input id="ghiOn" type="checkbox"> GHI ON</label>' +
    '<div class="f"><label class="lbl" for="ghiBeh">Comportement</label><select id="ghiBeh"><option>STABLE</option><option>TENSION</option><option>TRANSFORM</option><option>EXPLORE</option></select></div>' +
    '<div class="f"><label class="lbl" for="ghiRoot">Tonique</label><select id="ghiRoot"><option value="">projet</option>' + NAMES.map((n, i) => '<option value="' + i + '">' + n + '</option>').join('') + '</select></div>' +
    '<div class="f"><label class="lbl" for="ghiSt">Structure</label><select id="ghiSt"><option value="">projet</option>' + Object.keys(GTS3.GHI.SCALES).map(n => '<option>' + n + '</option>').join('') + '</select></div></div>' +
    '<div class="row"><div class="f grow"><label class="lbl" for="ghiAmt">Intensité <span id="ghiAv"></span></label><input id="ghiAmt" type="range" min="0" max="100"></div>' +
    '<div class="f"><label class="lbl" for="ghiBpc">Mesures / accord</label><select id="ghiBpc"><option>1</option><option>2</option><option>4</option></select></div></div>' +
    '<div class="row"><label class="chk"><input id="ghiAc" type="checkbox"> Acid</label><label class="chk"><input id="ghiLd" type="checkbox"> Lead</label><label class="chk"><input id="ghiLk" type="checkbox"> aussi pistes verrouillées</label></div>' +
    '<div class="row"><button id="ghiCmp" type="button">Comparer OFF / ON</button><canvas id="ghiCv" width="110" height="110" style="width:110px;height:110px;border-radius:8px;background:rgba(128,128,128,.14)"></canvas><div id="ghiState" class="hint" style="flex:1;min-width:180px"></div></div><p id="ghiRes" class="hint"></p><p id="ghiFault" class="hint" style="color:#c0392b"></p>' +
    '<p class="hint">Origine : numérotation en horloge, gammes mères et miroir = Áureo Puerta Carreño (livre 1) ; Tonnetz et P/L/R = théorie standard ; comportements, poids et coordonnées du tore = extensions expérimentales GTS. Le GHI ne change que la hauteur des notes Acid et Lead ; les distances de Tonnetz (accords) et de quintes (régions) pondèrent les mouvements. Réglages enregistrés dans le projet.</p></details>';
  first.parentNode.insertBefore(sec, first.nextSibling);
  const h1 = document.querySelector('h1'); if (h1 && !/HIGTS/.test(h1.textContent)) h1.textContent = 'HIGTS · ' + h1.textContent;
  document.title = 'HIGTS — Harmonic Intelligent Generative Tekno Sequencer';
  const ids = ['ghiOn', 'ghiBeh', 'ghiRoot', 'ghiSt', 'ghiAmt', 'ghiBpc', 'ghiAc', 'ghiLd', 'ghiLk'];
  function toUI() { const c = G.get(); $('ghiOn').checked = c.on; $('ghiBeh').value = c.beh; $('ghiRoot').value = c.root == null ? '' : c.root; $('ghiSt').value = c.structure || ''; $('ghiAmt').value = c.amount; $('ghiBpc').value = c.bpc; $('ghiAc').checked = c.acid; $('ghiLd').checked = c.lead; $('ghiLk').checked = c.lockToo; }
  let last = JSON.stringify(G.get()); toUI();
  const live = () => typeof playing !== 'undefined' && playing;
  function read(ev) {
    const id = ev && ev.target && ev.target.id;
    if (live() && (id === 'ghiBeh' || id === 'ghiAmt' || id === 'ghiBpc')) G.rebase(S, tick);       // continuité : la nouvelle progression repart de l'état courant
    else if (id === 'ghiRoot' || id === 'ghiSt' || !live()) G.clearAnchor();
    G.set({ on: $('ghiOn').checked, beh: $('ghiBeh').value, root: $('ghiRoot').value, structure: $('ghiSt').value || null, amount: +$('ghiAmt').value, bpc: +$('ghiBpc').value, acid: $('ghiAc').checked, lead: $('ghiLd').checked, lockToo: $('ghiLk').checked });
    paint();
  }
  for (const id of ids) $(id).addEventListener('input', read);
  $('ghiCmp').onclick = () => { const r = G.compare(S, 8, Object.assign(G.get(), { on: true, anchor: null }));
    $('ghiRes').textContent = 'Mêmes conditions, 8 mesures : ' + r.changed + ' / ' + r.melodic + ' notes Acid/Lead modifiées (' + r.pct + ' %) ; rythme identique : ' + (r.rhythmSame ? 'oui' : 'NON') + '. ' + r.samples.slice(0, 4).map(s => s.id + '@' + s.tick + ' ' + s.off + '→' + s.on).join(' · '); };
  function sync() {   // le projet (S.v3ghi) et les réglages restent cohérents : chargement d'un projet → réglages ; modification → projet
    const sj = S.v3ghi ? JSON.stringify(GTS3.GHIConfig.sane(S.v3ghi)) : null, cur = JSON.stringify(G.get());
    if (sj !== null && sj !== last) { G.replace(S.v3ghi); last = JSON.stringify(G.get()); toUI(); }
    else if (cur !== last) { if (cur === JSON.stringify(GTS3.GHIConfig.sane(null))) delete S.v3ghi; else S.v3ghi = G.get(); last = cur; if (typeof changed === 'function') changed(); }
  }
  function paint() { try { paintInner(); } catch (e) { GTS3._fault = String(e && e.message || e); G.set({ on: false }); try { paintInner(); } catch (e2) { } } }   /* l'interface elle-même ne doit jamais lever d'exception à cause du GHI */
  function paintInner() {
    if (typeof S === 'undefined' || !S || !S.tracks) return; sync(); const c = G.get(), g = $('ghiCv').getContext('2d'); $('ghiAv').textContent = c.amount + ' %'; g.clearRect(0, 0, 110, 110);
    const tk = live() ? tick : 0, x = G.ctxAt(S, tk, c), on = c.on, pos = p => [55 + 42 * Math.sin(2 * Math.PI * p / 12), 55 - 42 * Math.cos(2 * Math.PI * p / 12)];
    for (let p = 0; p < 12; p++) { const [px, py] = pos(p), inC = x.chordSet.includes(p), inS = x.scaleSet.includes(p); g.beginPath(); g.arc(px, py, inC ? 8 : inS ? 6 : 3, 0, 7); g.fillStyle = !on ? '#8a8fa3' : inC ? '#e0861a' : inS ? '#4a78b8' : '#9aa0b4'; g.fill(); }
    const txt = on ? (NAMES[x.root] + ' ' + x.scale + ' · accord ' + NAMES[x.chord[0]] + (x.chord[1] === 'M' ? ' maj' : ' min') + ' · mouvement ' + x.ev + ' · mesure ' + (Math.floor(tk / 16) + 1) + ' · distance Tonnetz ' + x.dist + ', quintes ' + x.fifths) : 'GHI OFF : génération actuelle de GTS, inchangée.';
    $('ghiState').textContent = txt; $('ghiSum').textContent = 'GHI — Intelligence harmonique géométrique · ' + (on ? c.beh + ' ' + c.amount + ' %' : 'OFF');
    if (GTS3._fault) { $('ghiFault').textContent = 'Le GHI a rencontré une erreur (' + GTS3._fault + ') : il a été désactivé et GTS joue sa génération d\'origine.'; $('ghiOn').checked = false; G.set({ on: false }); GTS3._fault = null; }
  }
  setInterval(paint, 250); setTimeout(paint, 0);
};
