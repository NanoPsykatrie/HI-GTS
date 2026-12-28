/* HI-GTS M1b — éditeur indépendant du projet MIDI-first à 13 parties.
   Surface séparée du projet V2.2 : aucune écriture dans S.tracks, aucun transport/audio live ici.
   Les événements restent mono-note par pas à ce jalon ; la polyphonie Lead viendra avec le contrat M2. */
GTS3.Midi13UI = (() => {
  const ROLES = GTS3.ProjectModel.ROLES;
  function create(options) { const state = GTS3.ProjectModel.createProjectV3(options || {}); state.bpm = Math.max(100, Math.min(220, Math.round(Number(options && options.bpm) || 147))); return state; }
  function toggleStep(state, roleId, index) {
    if (!GTS3.ProjectModel.isCanonicalProject(state)) throw new TypeError('projet MIDI 13 non canonique');
    const track = state.v3tracks.find(t => t.roleId === roleId);
    if (!track || !Number.isInteger(index) || index < 0 || index >= track.pattern.length) throw new RangeError('piste ou pas invalide');
    track.pattern.steps[index].on = !track.pattern.steps[index].on;
    return track.pattern.steps[index].on;
  }
  function setStep(state, roleId, index, patch) {
    if (!GTS3.ProjectModel.isCanonicalProject(state)) throw new TypeError('projet MIDI 13 non canonique');
    const track = state.v3tracks.find(t => t.roleId === roleId);
    if (!track || !Number.isInteger(index) || index < 0 || index >= track.pattern.length) throw new RangeError('piste ou pas invalide');
    const s = track.pattern.steps[index];
    if (patch && patch.note !== undefined) s.note = Math.max(0, Math.min(127, Math.round(+patch.note || 0)));
    if (patch && patch.velocity !== undefined) s.velocity = Math.max(1, Math.min(127, Math.round(+patch.velocity || 1)));
    if (patch && patch.duration !== undefined) s.duration = Math.max(.01, Math.min(4096, +patch.duration || 1));
    return s;
  }
  function setBpm(state, bpm) {
    if (!GTS3.ProjectModel.isCanonicalProject(state)) throw new TypeError('projet MIDI 13 non canonique');
    const n = Math.round(Number(bpm));
    if (!Number.isFinite(n)) throw new TypeError('tempo invalide');
    state.bpm = Math.max(100, Math.min(220, n));
    return state.bpm;
  }
  function serialize(state) {
    if (!GTS3.ProjectModel.isCanonicalProject(state)) throw new TypeError('refus de sauvegarder : projet MIDI 13 non canonique');
    return JSON.stringify(GTS3.toProject(state), null, 2);
  }
  function hydrate(raw) {
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const result = GTS3.sanitizeProject(obj);
    if (!result.ok || !result.isV3 || !GTS3.ProjectModel.isCanonicalProject(result.state))
      throw new TypeError('fichier refusé : projet V3 canonique à 13 parties requis' + (result.error ? ' (' + result.error + ')' : ''));
    return result.state;
  }
  return Object.freeze({ ROLES, create, toggleStep, setStep, setBpm, serialize, hydrate });
})();
const MIDI13_CSS = '#midi13panel .m13tracks{display:grid;gap:7px;margin-top:12px}#midi13panel .m13track{display:grid;grid-template-columns:minmax(105px,150px) minmax(0,1fr);gap:8px;align-items:center;padding:6px 0;border-top:1px solid var(--line)}#midi13panel .m13name{font:700 14px var(--display);letter-spacing:.08em}#midi13panel .m13steps{display:grid;grid-template-columns:repeat(16,minmax(18px,1fr));gap:3px}#midi13panel .m13step{min-width:0;height:27px;padding:0;border:1px solid var(--line);background:var(--cell);color:var(--fg);font:10px var(--mono);cursor:pointer}#midi13panel .m13step.on{background:var(--t-acid);color:#101112;border-color:var(--t-acid)}#midi13panel .m13step:focus-visible{outline:2px solid var(--accent);outline-offset:1px}#midi13panel .m13meta{font:11px var(--mono);color:var(--mute)}@media(max-width:620px){#midi13panel .m13track{grid-template-columns:1fr;gap:4px}#midi13panel .m13steps{gap:2px}#midi13panel .m13step{height:24px}}';
function midi13Init() {
  const root = $('midi13panel'); if (!root || root.dataset.ready === '1') return;
  root.dataset.ready = '1'; root.hidden = false;
  const css = h('style', { id: 'midi13css' }); css.textContent = MIDI13_CSS; document.head.append(css);
  let project = GTS3.Midi13UI.create({ namespace: 'studio-midi13' });
  const status = text => { const el = $('m13status'); if (el) el.textContent = text; };
  const render = () => {
    $('m13bpm').value = project.bpm || 147;
    $('m13count').textContent = '13 pistes · canaux MIDI 1–13 · projet indépendant';
    const box = $('m13tracks'); box.textContent = '';
    project.v3tracks.forEach(track => {
      const row = h('div', { class: 'm13track', 'data-role': track.roleId });
      const name = h('div', { class: 'm13name', text: track.name });
      const meta = h('div', { class: 'm13meta', text: 'CH ' + track.midi.channel + ' · ' + track.instrument.family.toUpperCase() });
      const label = h('div', {}, name, meta);
      const grid = h('div', { class: 'm13steps', 'aria-label': track.name + ' — 16 pas' });
      track.pattern.steps.forEach((step, i) => grid.append(h('button', {
        type: 'button', class: 'm13step' + (step.on ? ' on' : ''), text: String(i + 1),
        'aria-label': track.name + ', pas ' + (i + 1) + (step.on ? ', actif' : ', inactif'),
        'aria-pressed': String(!!step.on),
        onclick: () => { GTS3.Midi13UI.toggleStep(project, track.roleId, i); render(); status(track.name + ' · pas ' + (i + 1) + (step.on ? ' activé.' : ' désactivé.')); }
      })));
      row.append(label, grid); box.append(row);
    });
  };
  root.textContent = '';
  root.append(
    h('h2', {}, 'Projet MIDI-first ', h('span', { class: 'v3tag', text: 'V3 · éditeur 13 parties' })),
    h('p', { class: 'hint', text: 'Éditeur séparé du séquenceur V2.2. Les 13 patterns sont indépendants et routés sur les canaux 1 à 13. Cette étape édite et sauvegarde les données ; l’émission MIDI live et l’export 13 pistes ne sont pas encore raccordés.' }),
    h('div', { class: 'row' },
      h('div', { class: 'f' }, h('label', { class: 'lbl', for: 'm13bpm', text: 'Tempo' }), h('input', { id: 'm13bpm', type: 'number', min: 100, max: 220, value: 147, style: 'width:90px', onchange: e => { try { GTS3.Midi13UI.setBpm(project, e.target.value); status('Tempo réglé à ' + project.bpm + ' BPM.'); } catch (x) { status(x.message); } } })),
      h('span', { id: 'm13count', class: 'hint' }),
      h('button', { class: 'btn', type: 'button', text: 'Nouveau projet 13 pistes', onclick: () => { project = GTS3.Midi13UI.create({ namespace: 'studio-midi13-' + Date.now().toString(36) }); render(); status('Nouveau projet MIDI 13 créé.'); } }),
      h('button', { class: 'btn pri', type: 'button', text: 'Sauver projet JSON', onclick: () => { try { saveFile('hi-gts-midi13.json', GTS3.Midi13UI.serialize(project), 'projet V3 MIDI-first 13 parties'); } catch (x) { status(x.message); } } }),
      h('label', { class: 'btn', style: 'display:inline-flex;align-items:center;cursor:pointer' }, 'Charger JSON ', h('input', { type: 'file', accept: '.json,application/json', style: 'display:none', onchange: e => { const f = e.target.files && e.target.files[0]; if (!f) return; const reader = new FileReader(); reader.onload = () => { try { project = GTS3.Midi13UI.hydrate(String(reader.result)); render(); status('Projet MIDI 13 chargé et validé.'); } catch (x) { status('Chargement refusé : ' + x.message); } }; reader.readAsText(f); e.target.value = ''; } }))
    ),
    h('p', { class: 'hint', text: 'Clique sur les pas pour les activer ou les désactiver. Chaque ligne possède son propre pattern de 16 pas.' }),
    h('div', { id: 'm13tracks', class: 'm13tracks' }),
    h('p', { id: 'm13status', class: 'msg', 'aria-live': 'polite' })
  );
  render();
}
if (typeof v3Init === 'function') {
  const midi13PreviousV3Init = v3Init;
  v3Init = function () { midi13PreviousV3Init(); midi13Init(); };
}
