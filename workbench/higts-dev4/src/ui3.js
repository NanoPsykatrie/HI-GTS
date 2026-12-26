/* ---------- GTS V3 : panneau « Composition coordonnée » (interface) ----------
   Fichier NOUVEAU (V3). Les seules lignes V2 touchées sont les accroches balisées « V3 » dans ui1.js, ui2.js et head.html
   (vérifié par tests/v3/test-v2-intact.js). En mode V2 (S.genVersion≠3), tout le comportement V2 est inchangé.
   « La machine propose, le musicien décide » : le basculement V2/V3, la modification du DNA et des forces de relations ne
   régénèrent RIEN ; seuls « Recomposer », « Recoordonner » et Gen/Tout générer écrivent dans les pistes (après Annuler possible). */
let V3LAST = null;                 // dernier rapport de composition (non sauvegardé)
const V3_CSS = '#v3panel .v3rel{display:grid;grid-template-columns:minmax(120px,1.2fr) minmax(110px,1.4fr) 5.5em;gap:6px 10px;align-items:center;padding:4px 0;border-top:1px solid var(--line)}' +
  '#v3panel .v3rel .nm{font-size:13px;min-width:0;overflow-wrap:anywhere}#v3panel .v3rel .sc{font:600 12px var(--display);text-align:right}' +
  '#v3panel .v3rel .sc.ko{color:var(--accent)}#v3panel .v3rel .sc.free{color:var(--mute)}' +
  '#v3panel details{margin-top:8px}#v3panel summary{cursor:pointer;color:var(--mute);font-size:12px}#v3panel pre{white-space:pre-wrap;font-size:11px;margin:6px 0 0;color:var(--mute)}' +
  '#v3panel .v3tag{font:600 11px var(--display);letter-spacing:.12em;text-transform:uppercase;color:var(--mute)}';
function v3Gen(t) {                // appelé par le bouton « Gen » d'une piste (accroche ui1.js)
  if (S.genVersion !== 3) return false;
  V3LAST = GTS3.run(S, { mode: 'one', role: t.id });
  v3Sync(); return true;
}
function v3All() { V3LAST = GTS3.run(S, { mode: 'all' }); }   // appelé par regen / Caractère (accroches ui2.js)
function v3Toggle() {
  if (structBlocked('Mode V3')) return;
  pushUndo();
  if (S.genVersion === 3) { S.genVersion = 2; msg("Mode V2 : les pistes ne changent pas ; « Gen » et « Tout générer » utilisent de nouveau les générateurs V2. Le DNA reste mémorisé."); }
  else { S.genVersion = 3; S.dna = GTS3.dna.sanitize(S.dna, []); msg("Mode V3 : les pistes ne changent pas. « Gen » / « Tout générer » composent désormais de façon coordonnée (KICK/CLAP/HAT en V3, les autres pistes en V2). Annuler rétablit l'état précédent."); }
  changed(); v3Sync();
}
function v3Compose(mode) {
  if (structBlocked(mode === 'all' ? 'Recomposer' : 'Recoordonner')) return;
  pushUndo();
  const before = JSON.stringify(S.tracks);
  V3LAST = GTS3.run(S, { mode });
  sel = null; refreshControls(); syncAll(); changed();
  if (mode === 'recoordinate') msg(JSON.stringify(S.tracks) === before ? "Recoordonner : rien à corriger (ou seules des pistes verrouillées sont en cause : voir le rapport)." : "Recoordonner : " + V3LAST.repairCount + " correction(s) bornée(s), détail dans le rapport. Annuler les retire.");
  else msg("Recomposé (V3) avec la graine " + S.seed + " : même graine + mêmes réglages = même résultat." + ((V3LAST.notes || []).length ? ' ⚠ ' + V3LAST.notes.join(' ') : ''));
}
function v3SetDna(key, val) {
  if (structBlocked('DNA')) { v3Sync(); return; }
  pushUndo(); S.dna = GTS3.dna.sanitize(S.dna, []); S.dna[key] = val; changed(); v3Sync();
  msg("DNA modifié : rien n'a été régénéré. « Recomposer » applique ce réglage.");
}
function v3ExportCompatibleV2() {
  try {
    const project = GTS3.exportV2(S);
    saveFile('projet-psykatrie-compatible-v2.json', JSON.stringify(project), 'projet compatible V2 (sans DNA)');
  } catch (e) {
    msg((e && e.message ? e.message : String(e)) + ' Aucune exportation n’a ete effectuee.');
  }
}
function v3SetStrength(i, val) {
  if (structBlocked('Force de relation')) { v3Sync(); return; }
  pushUndo(); S.dna = GTS3.setStrength(S, i, val); changed(); v3Sync();
  msg("Force modifiée : rien n'a été changé dans les pistes. « Recoordonner » (corrections bornées) ou « Recomposer » l'appliquent.");
}
function v3Compare() {
  if (structBlocked('Comparer V2 / V3')) return;
  pushUndo();
  const A = JSON.parse(JSON.stringify(S)); A.genVersion = 2; generateAll(A);
  const B = JSON.parse(JSON.stringify(S)); B.genVersion = 3; B.dna = GTS3.dna.sanitize(S.dna, []); GTS3.run(B, { mode: 'all' });
  S.A = snap(A); S.B = snap(B); S.morph = 0; morphTo(S, S.A, S.B, 0);
  sel = null; refreshControls(); syncAll(); changed();
  msg("Comparaison : A = génération V2, B = génération V3, même graine (" + S.seed + "). Section Morph : Position 0 % = V2, 100 % = V3. Les pistes verrouillées ne changent pas. Annuler restaure ton projet.");
}
function v3Init() {
  const root = $('v3panel'); if (!root) return;
  const st = h('style', { id: 'v3css' }); st.textContent = V3_CSS; document.head.append(st);
  root.hidden = false; root.textContent = '';
  const slider = (id, label, key) => h('div', { class: 'f grow' }, h('label', { class: 'lbl', for: id }, label + ' ', h('output', { id: id + 'V' })),
    h('input', { id, type: 'range', min: 0, max: 100, step: 5, oninput: e => { $(id + 'V').textContent = e.target.value + ' %'; }, onchange: e => v3SetDna(key, +e.target.value / 100) }));
  root.append(
    h('h2', {}, 'Composition coordonnée ', h('span', { class: 'v3tag', text: 'V3 · expérimental' })),
    h('div', { class: 'row' },
      h('button', { id: 'v3toggle', class: 'btn', type: 'button', 'aria-pressed': 'false', onclick: v3Toggle }),
      h('span', { id: 'v3state', class: 'hint' })),
    h('div', { id: 'v3body' },
      h('div', { class: 'row', style: 'margin-top:10px' },
        h('div', { class: 'f' }, h('span', { class: 'lbl', text: 'Grammaire' }), h('output', { id: 'v3gram' })),
        slider('v3en', 'Énergie', 'energy'), slider('v3sy', 'Syncope', 'sync'), slider('v3fi', 'Remplissage', 'fill')),
      h('div', { class: 'row', style: 'margin-top:10px' },
        h('button', { id: 'v3comp', class: 'btn pri', type: 'button', text: 'Recomposer (V3)', onclick: () => v3Compose('all') }),
        h('button', { id: 'v3reco', class: 'btn', type: 'button', text: 'Recoordonner', onclick: () => v3Compose('recoordinate'), title: 'Corrige les collisions KICK/CLAP/HAT sans régénérer (corrections bornées, tracées)' }),
        h('button', { id: 'v3cmp', class: 'btn', type: 'button', text: 'Comparer V2 / V3', onclick: v3Compare }),
        h('button', { id: 'v3exp', class: 'btn', type: 'button', text: 'Exporter compatible V2', onclick: v3ExportCompatibleV2 })),
      h('div', { id: 'v3rels', style: 'margin-top:10px' }),
      h('details', {}, h('summary', { text: 'Rapport de la dernière composition' }), h('pre', { id: 'v3rep' })),
      h('p', { class: 'hint', text: "Force d'une relation : 0 % = libre (aucune contrainte), 100 % = aucune collision tolérée. Les pistes Lock ne sont jamais modifiées par la coordination ; une piste Mute reste dans le contexte musical. PERC / ACID / LEAD restent générées par V2." })));
  v3Sync(); if (typeof v4Init === 'function') v4Init();
}
function v3Sync() {
  const root = $('v3panel'); if (!root || root.hidden) return;
  const on = S.genVersion === 3, b = $('v3toggle');
  b.textContent = on ? 'Mode V3 actif — revenir à V2' : 'Passer en mode V3';
  b.setAttribute('aria-pressed', String(on));
  $('v3state').textContent = on ? 'Gen / Tout générer composent en V3 (KICK, CLAP, HAT) ; les autres pistes en V2.' : 'Mode V2 : générateurs V2 inchangés. Le passage en V3 ne modifie aucune piste.';
  $('v3body').hidden = false;
  const dna = GTS3.dna.sanitize(S.dna, []);
  $('v3gram').textContent = GTS3.grammars[dna.grammar].label;
  [['v3en', 'energy'], ['v3sy', 'sync'], ['v3fi', 'fill']].forEach(([id, k]) => { $(id).value = Math.round(dna[k] * 100); $(id + 'V').textContent = Math.round(dna[k] * 100) + ' %'; $(id).disabled = !on; });
  ['v3comp', 'v3reco'].forEach(id => { $(id).disabled = !on; });
  const an = GTS3.analyze(S), box = $('v3rels'), sig = dna.relations.map(r => r.from + r.to + r.type + r.scope).join('|');
  if (box.dataset.sig !== sig) {
    box.textContent = ''; box.dataset.sig = sig;
    dna.relations.forEach((r, i) => box.append(h('div', { class: 'v3rel', 'data-i': i },
      h('span', { class: 'nm' }), h('input', { type: 'range', min: 0, max: 100, step: 5, 'aria-label': 'Force de la relation ' + (i + 1),
        oninput: e => { e.target.parentNode.querySelector('.nm').dataset.pv = e.target.value; }, onchange: e => v3SetStrength(i, +e.target.value / 100) }),
      h('span', { class: 'sc' }))));
  }
  const TXT = { avoid: 'évite', follow: 'suit', complete: 'complète', respond: 'répond à' };
  [...box.children].forEach((row, i) => {
    const r = dna.relations[i], a = an.relations[i];
    row.querySelector('.nm').textContent = r.to.toUpperCase() + ' ' + TXT[r.type] + ' ' + r.from.toUpperCase() + (r.scope !== 'all' ? ' (' + r.scope + ')' : '') + ' · ' + Math.round(r.strength * 100) + ' %';
    const inp = row.querySelector('input'); inp.value = Math.round(r.strength * 100); inp.disabled = !on;
    const sc = row.querySelector('.sc');
    if (!a) { sc.textContent = '—'; sc.className = 'sc free'; return; }
    sc.textContent = r.strength === 0 ? 'libre' : (a.violations + '/' + a.scopeEvents + ' coll.');
    sc.className = 'sc ' + (r.strength === 0 ? 'free' : a.remaining > 0 ? 'ko' : '');
    sc.title = 'collisions ' + a.violations + ' sur ' + a.scopeEvents + ' événements ; tolérées ' + a.allowed;
  });
  const rep = $('v3rep');
  if (!V3LAST) rep.textContent = 'Aucune composition V3 dans cette session. Les compteurs ci-dessus décrivent les pistes actuelles.';
  else {
    const L = ['mode : ' + V3LAST.mode + ' · grammaire ' + V3LAST.grammar + ' · générateur v' + V3LAST.generatorVersion + ' · sel ' + V3LAST.salt + ' · empreinte ' + V3LAST.ctxHash];
    Object.keys(V3LAST.roles).forEach(k => L.push(k + ' : ' + V3LAST.roles[k].action + ' (' + V3LAST.roles[k].attacks + ' attaques)'));
    V3LAST.relations.forEach(r => L.push('relation ' + r.key + ' force ' + Math.round(r.strength * 100) + ' % : ' + r.violations + ' collision(s) / ' + r.scopeEvents + ', tolérées ' + r.allowed + ', réparées ' + r.repaired + ', restantes ' + r.remaining));
    (V3LAST.notes || []).forEach(n => L.push('⚠ ' + n));
    L.push(V3LAST.repairCount ? 'réparations : ' + V3LAST.repairs.map(x => x.role + ' ' + x.op + ' @' + x.at + (x.to !== undefined ? '→' + x.to : '')).join(', ') : 'réparations : aucune');
    rep.textContent = L.join('\n');
  }
  if (typeof v4Sync === 'function') v4Sync();
}
