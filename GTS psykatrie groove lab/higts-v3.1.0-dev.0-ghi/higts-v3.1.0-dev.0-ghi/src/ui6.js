/* ---------- HIGTS : section GHI de l'interface (injectée, comme ui5.js) ----------
   N'écrit que dans GTS3.ghi (réglages). Ne touche ni au transport, ni à l'audio, ni au MIDI, ni aux pistes. Réglages mémorisés à part (localStorage, facultatif), hors JSON de projet. */
(function () {
  const G = GTS3.ghi, host = $('vol') && $('vol').closest('details'); if (!host) return;
  try { const o = JSON.parse(localStorage.getItem('gts-ghi') || 'null'); if (o) G.set(Object.assign(o, { on: false })); } catch (x) { }   // toujours OFF au démarrage : l'utilisateur choisit
  const NAMES = GTS3.GHI.NAMES, d = document.createElement('details'); d.open = true;
  d.innerHTML = '<summary>GHI — Intelligence harmonique géométrique</summary>' +
    '<div class="row" style="margin-top:8px"><label class="chk"><input id="ghiOn" type="checkbox"> GHI ON</label>' +
    '<div class="f"><label class="lbl" for="ghiBeh">Comportement</label><select id="ghiBeh"><option>STABLE</option><option>TENSION</option><option>TRANSFORM</option><option>EXPLORE</option></select></div>' +
    '<div class="f"><label class="lbl" for="ghiRoot">Tonique</label><select id="ghiRoot"><option value="">projet</option>' + NAMES.map((n, i) => '<option value="' + i + '">' + n + '</option>').join('') + '</select></div>' +
    '<div class="f"><label class="lbl" for="ghiSt">Structure</label><select id="ghiSt"><option value="">projet</option>' + Object.keys(GTS3.GHI.SCALES).map(n => '<option>' + n + '</option>').join('') + '</select></div></div>' +
    '<div class="row"><div class="f grow"><label class="lbl" for="ghiAmt">Intensité <span id="ghiAv"></span></label><input id="ghiAmt" type="range" min="0" max="100"></div>' +
    '<div class="f"><label class="lbl" for="ghiBpc">Mesures / accord</label><select id="ghiBpc"><option>1</option><option>2</option><option>4</option></select></div>' +
    '<label class="chk"><input id="ghiLk" type="checkbox"> aussi pistes verrouillées</label></div>' +
    '<div class="row"><button id="ghiCmp">Comparer OFF / ON</button><canvas id="ghiCv" width="110" height="110" style="width:110px;height:110px;border-radius:8px;background:#0e111b"></canvas><div id="ghiState" class="hint" style="flex:1;min-width:180px"></div></div><p id="ghiRes" class="hint"></p>' +
    '<p class="hint">Origine : numérotation en horloge, gammes mères et miroir = Áureo Puerta Carreño (livre 1) ; Tonnetz et P/L/R = théorie standard ; comportements, poids et coordonnées du tore = extensions expérimentales GTS. Le GHI ne change que la hauteur des notes Acid et Lead.</p>';
  host.parentNode.insertBefore(d, host);
  const c = G.get(); $('ghiOn').checked = c.on; $('ghiBeh').value = c.beh; $('ghiRoot').value = c.root == null ? '' : c.root; $('ghiSt').value = c.structure || ''; $('ghiAmt').value = c.amount; $('ghiBpc').value = c.bpc; $('ghiLk').checked = c.lockToo;
  function read() { G.set({ on: $('ghiOn').checked, beh: $('ghiBeh').value, root: $('ghiRoot').value, structure: $('ghiSt').value || null, amount: +$('ghiAmt').value, bpc: +$('ghiBpc').value, lockToo: $('ghiLk').checked });
    try { localStorage.setItem('gts-ghi', JSON.stringify(G.get())); } catch (x) { } paint(); }
  for (const id of ['ghiOn', 'ghiBeh', 'ghiRoot', 'ghiSt', 'ghiAmt', 'ghiBpc', 'ghiLk']) $(id).addEventListener('input', read);
  $('ghiCmp').onclick = () => { const r = G.compare(S, 8, Object.assign(G.get(), { on: true }));
    $('ghiRes').textContent = 'Mêmes conditions, 8 mesures : ' + r.changed + ' / ' + r.melodic + ' notes Acid/Lead modifiées (' + r.pct + ' %) ; rythme identique : ' + (r.rhythmSame ? 'oui' : 'NON') + '. ' + r.samples.slice(0, 4).map(s => s.id + '@' + s.tick + ' ' + s.off + '→' + s.on).join(' · '); };
  function paint() { if (typeof S === 'undefined' || !S || !S.tracks) return; const g = $('ghiCv').getContext('2d'), c = G.get(); $('ghiAv').textContent = c.amount + ' %'; g.clearRect(0, 0, 110, 110);
    const tk = (typeof playing !== 'undefined' && playing) ? tick : 0, x = G.ctxAt(S, tk, c), on = c.on;
    const pos = p => [55 + 42 * Math.sin(2 * Math.PI * p / 12), 55 - 42 * Math.cos(2 * Math.PI * p / 12)];
    for (let p = 0; p < 12; p++) { const [px, py] = pos(p), inC = x.chordSet.includes(p), inS = x.scaleSet.includes(p); g.beginPath(); g.arc(px, py, inC ? 8 : inS ? 6 : 3, 0, 7); g.fillStyle = !on ? '#2b3150' : inC ? '#ffb454' : inS ? '#37507a' : '#171b2b'; g.fill(); }
    $('ghiState').textContent = on ? (NAMES[x.root] + ' ' + x.scale + ' · accord ' + NAMES[x.chord[0]] + (x.chord[1] === 'M' ? ' maj' : ' min') + ' · mouvement ' + x.ev + ' · mesure ' + (Math.floor(tk / 16) + 1) + ' · distance Tonnetz ' + x.dist + ', quintes ' + x.fifths) : 'GHI OFF : génération actuelle de GTS, inchangée.'; }
  setInterval(paint, 250); setTimeout(paint, 0);
  document.title = 'HIGTS — Harmonic Intelligent Generative Tekno Sequencer';
})();
