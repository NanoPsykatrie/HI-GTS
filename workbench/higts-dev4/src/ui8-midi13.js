/* HI-GTS M2 — éditeur 13 parties et transport MIDI Web indépendant du V2.2. */
GTS3.Midi13UI = (() => {
  const ROLES = GTS3.ProjectModel.ROLES;
  function create(options) {
    const state = GTS3.ProjectModel.createProjectV3(options || {});
    state.bpm = Math.max(100, Math.min(220, Math.round(Number(options && options.bpm) || 147)));
    return state;
  }
  function trackAt(state, roleId, index) {
    if (!GTS3.ProjectModel.isCanonicalProject(state)) throw new TypeError('projet MIDI 13 non canonique');
    const track = state.v3tracks.find(t => t.roleId === roleId);
    if (!track || !Number.isInteger(index) || index < 0 || index >= track.pattern.length) throw new RangeError('piste ou pas invalide');
    return track;
  }
  function toggleStep(state, roleId, index) {
    const track = trackAt(state, roleId, index);
    track.pattern.steps[index].on = !track.pattern.steps[index].on;
    return track.pattern.steps[index].on;
  }
  function setStep(state, roleId, index, patch) {
    const track = trackAt(state, roleId, index), s = track.pattern.steps[index];
    if (patch && patch.note !== undefined) s.note = Math.max(0, Math.min(127, Math.round(+patch.note || 0)));
    if (patch && patch.velocity !== undefined) s.velocity = Math.max(1, Math.min(127, Math.round(+patch.velocity || 1)));
    if (patch && patch.duration !== undefined) s.duration = Math.max(.01, Math.min(4096, +patch.duration || 1));
    if (patch && patch.notes !== undefined && (roleId === 'lead_1' || roleId === 'lead_2'))
      s.notes = [...new Set((Array.isArray(patch.notes) ? patch.notes : []).slice(0, 8).map(n => Math.max(0, Math.min(127, Math.round(+n || 0)))))];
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
    if (!result.ok || !result.isV3)
      throw new TypeError('fichier refusé : projet V3 requis' + (result.error ? ' (' + result.error + ')' : ''));
    const migrated = GTS3.ProjectModel.migrateLegacy13(result.state.v3tracks);
    if (!migrated.ok) throw new TypeError('migration du projet MIDI13 impossible : ' + migrated.error);
    result.state.v3tracks = migrated.tracks;
    if (!GTS3.ProjectModel.isCanonicalProject(result.state))
      throw new TypeError('fichier refusé : projet V3 canonique à 13 parties requis');
    return result.state;
  }
  return Object.freeze({ ROLES, create, toggleStep, setStep, setBpm, serialize, hydrate });
})();
const MIDI13_CSS = '#midi13panel .m13tracks{display:grid;gap:7px;margin-top:12px}#midi13panel .m13track{display:grid;grid-template-columns:minmax(105px,150px) minmax(0,1fr);gap:8px;align-items:center;padding:6px 0;border-top:1px solid var(--line)}#midi13panel .m13name{font:700 14px var(--display);letter-spacing:.08em}#midi13panel .m13steps{display:grid;grid-template-columns:repeat(16,minmax(18px,1fr));gap:3px}#midi13panel .m13step{min-width:0;height:27px;padding:0;border:1px solid var(--line);background:var(--cell);color:var(--fg);font:10px var(--mono);cursor:pointer}#midi13panel .m13step.on{background:var(--t-acid);color:#101112;border-color:var(--t-acid)}#midi13panel .m13step:focus-visible{outline:2px solid var(--accent);outline-offset:1px}#midi13panel .m13meta{font:11px var(--mono);color:var(--mute)}#midi13panel .m13chord{grid-column:1/-1;display:flex;gap:6px;align-items:center;flex-wrap:wrap}#midi13panel .m13chord input{width:190px}@media(max-width:620px){#midi13panel .m13track{grid-template-columns:1fr;gap:4px}#midi13panel .m13steps{gap:2px}#midi13panel .m13step{height:24px}}';
function midi13Init() {
  const root = $('midi13panel'); if (!root || root.dataset.ready === '1') return;
  root.dataset.ready = '1'; root.hidden = false;
  const css = h('style', { id: 'midi13css' }); css.textContent = MIDI13_CSS; document.head.append(css);
  let project = GTS3.Midi13UI.create({ namespace: 'studio-midi13' });
  const player = new GTS3.Midi13Live.Player();
  let midiAccess = null, playTimer = null;
  const status = text => { const el = $('m13status'); if (el) el.textContent = text; };
  function stopLive(message) {
    clearInterval(playTimer); playTimer = null;
    const result = player.stop();
    if ($('m13play')) $('m13play').disabled = !(midiAccess && $('m13output').value);
    if ($('m13stop')) $('m13stop').disabled = true;
    if (message) status(message + (result.errors.length ? ' · erreurs MIDI : ' + result.errors.join('; ') : ''));
  }
  function refreshOutputs() {
    if (!midiAccess) return;
    const select = $('m13output'), previous = select.value;
    select.textContent = '';
    const outputs = Array.from(midiAccess.outputs.values()).filter(o => o.state !== 'disconnected');
    select.append(h('option', { value: '', text: 'Choisir une sortie MIDI…' }));
    outputs.forEach(o => select.append(h('option', { value: o.id, text: o.name || o.manufacturer || o.id })));
    if (outputs.some(o => o.id === previous)) select.value = previous;
    select.disabled = !outputs.length;
    $('m13play').disabled = !select.value;
    if (player.running && (!player.output || player.output.state === 'disconnected' || !outputs.some(o => o.id === player.output.id && o.state !== 'disconnected'))) { stopLive('Sortie MIDI déconnectée : arrêt de sécurité.'); return; }
    if (!outputs.length) status('Aucune sortie MIDI détectée.');
  }
  const render = () => {
    $('m13bpm').value = project.bpm || 147;
    $('m13count').textContent = '13 pistes · canaux MIDI 1–13 · projet indépendant';
    const box = $('m13tracks'); box.textContent = '';
    project.v3tracks.forEach(track => {
      const row = h('div', { class: 'm13track', 'data-role': track.roleId });
      const name = h('div', { class: 'm13name', text: track.name });
      const meta = h('div', { class: 'm13meta', text: 'CH ' + track.midi.channel + ' · ' + track.instrument.family.toUpperCase() });
      const grid = h('div', { class: 'm13steps', 'aria-label': track.name + ' — 16 pas' });
      track.pattern.steps.forEach((step, i) => grid.append(h('button', {
        type: 'button', class: 'm13step' + (step.on ? ' on' : ''), text: String(i + 1),
        'aria-label': track.name + ', pas ' + (i + 1) + (step.on ? ', actif' : ', inactif'),
        'aria-pressed': String(!!step.on),
        onclick: () => { GTS3.Midi13UI.toggleStep(project, track.roleId, i); render(); status(track.name + ' · pas ' + (i + 1) + (step.on ? ' activé.' : ' désactivé.')); }
      })));
      row.append(h('div', {}, name, meta), grid);
      if (track.roleId === 'lead_1' || track.roleId === 'lead_2') {
        const stepSel = h('select', { 'aria-label': 'Pas accord ' + track.name }, Array.from({length:16}, (_,i)=>h('option',{value:i,text:'Pas '+(i+1)})));
        const chordInput = h('input', { type:'text', value:(track.pattern.steps[0].notes||[]).join(','), placeholder:'Ex. 60,64,67', 'aria-label':'Notes simultanées '+track.name });
        stepSel.addEventListener('change',()=>{chordInput.value=(track.pattern.steps[+stepSel.value].notes||[]).join(',');});
        const apply = h('button', { class:'btn sm', type:'button', text:'Appliquer accord', onclick:()=>{
          const index=+stepSel.value, values=chordInput.value.split(',').map(x=>Number(x.trim())).filter(Number.isFinite);
          try { GTS3.Midi13UI.setStep(project, track.roleId, index, {notes:values}); status(track.name+' · accord du pas '+(index+1)+' enregistré.'); }
          catch(e){status(e.message);}
        }});
        row.append(h('div',{class:'m13chord'},h('span',{class:'m13meta',text:'Polyphonie ·'}),stepSel,chordInput,apply));
      }
      box.append(row);
    });
  };
  root.textContent = '';
  root.append(
    h('h2', {}, 'Projet MIDI-first ', h('span', { class: 'v3tag', text: 'V3 · 13 parties' })),
    h('p', { class: 'hint', text: 'Éditeur séparé du séquenceur V2.2. Lecture MIDI V3 autonome sur 13 canaux, avec Note-Off et arrêt de sécurité. LEAD 1/2 acceptent des accords multi-notes. Export SMF type 1 sur 13 pistes séparées (4 mesures).' }),
    h('div', { class: 'row' },
      h('button', { id:'m13connect', class:'btn', type:'button', text:'Connecter MIDI', onclick:async()=>{
        if (!navigator.requestMIDIAccess) { status('Web MIDI indisponible : utilise Chrome ou Edge sur localhost/HTTPS.'); return; }
        try { midiAccess=await navigator.requestMIDIAccess({sysex:false}); refreshOutputs(); midiAccess.onstatechange=refreshOutputs; status('Accès Web MIDI autorisé. Choisis une sortie.'); }
        catch(e){status('Accès MIDI refusé : '+e.message);}
      }}),
      h('select',{id:'m13output','aria-label':'Sortie MIDI',disabled:true},h('option',{value:'',text:'Sortie MIDI…'})),
      h('button',{id:'m13play',class:'btn pri',type:'button',text:'Lecture MIDI 13',disabled:true,onclick:()=>{
        const output=midiAccess && midiAccess.outputs.get($('m13output').value);
        if(!output){status('Choisis une sortie MIDI valide.');return;}
        try { player.start(project,output,performance.now()+40); clearInterval(playTimer); playTimer=setInterval(()=>player.pump(),10); $('m13play').disabled=true; $('m13stop').disabled=false; status('Lecture MIDI 13 active · 13 canaux · '+project.bpm+' BPM.'); }
        catch(e){status('Démarrage impossible : '+e.message);}
      }}),
      h('button',{id:'m13stop',class:'btn',type:'button',text:'Stop MIDI',disabled:true,onclick:()=>stopLive('Arrêt MIDI 13.')})),
    h('div', { class: 'row' },
      h('div', { class: 'f' }, h('label', { class: 'lbl', for: 'm13bpm', text: 'Tempo' }), h('input', { id: 'm13bpm', type: 'number', min: 100, max: 220, value: 147, style: 'width:90px', onchange: e => { if(player.running)stopLive('Tempo modifié : lecture arrêtée.'); try { GTS3.Midi13UI.setBpm(project, e.target.value); status('Tempo réglé à ' + project.bpm + ' BPM.'); } catch (x) { status(x.message); } } })),
      h('span', { id: 'm13count', class: 'hint' }),
      h('button', { class: 'btn', type: 'button', text: 'Nouveau projet 13 pistes', onclick: () => { if(player.running)stopLive('Nouveau projet : lecture arrêtée.'); project = GTS3.Midi13UI.create({ namespace: 'studio-midi13-' + Date.now().toString(36) }); render(); status('Nouveau projet MIDI 13 créé.'); } }),
      h('button', { class:'btn', type:'button', text:'Exporter MIDI (.mid)', onclick:()=>{
        try {
          const data=GTS3.Midi13SMF.exportSMF(project,{bars:4});
          const blob=new Blob([data],{type:'audio/midi'}), url=URL.createObjectURL(blob), a=document.createElement('a');
          a.href=url; a.download='hi-gts-midi13.mid'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
          status('Export MIDI type 1 · 13 pistes · 4 mesures.');
        } catch(x) { status('Export MIDI refusé : '+x.message); }
      }}),
      h('button', { class: 'btn pri', type: 'button', text: 'Sauver projet JSON', onclick: () => { try { saveFile('hi-gts-midi13.json', GTS3.Midi13UI.serialize(project), 'projet V3 MIDI-first 13 parties'); } catch (x) { status(x.message); } } }),
      h('label', { class: 'btn', style: 'display:inline-flex;align-items:center;cursor:pointer' }, 'Charger JSON ', h('input', { type: 'file', accept: '.json,application/json', style: 'display:none', onchange: e => { const f = e.target.files && e.target.files[0]; if (!f) return; const reader = new FileReader(); reader.onload = () => { try { if(player.running)stopLive('Chargement : lecture arrêtée.'); project = GTS3.Midi13UI.hydrate(String(reader.result)); render(); status('Projet MIDI 13 chargé et validé.'); } catch (x) { status('Chargement refusé : ' + x.message); } }; reader.readAsText(f); e.target.value = ''; } }))
    ),
    h('p', { class: 'hint', text: 'Clique sur les pas pour les activer ou les désactiver. Pour LEAD 1/2, saisis les notes d’un accord séparées par des virgules (numéros MIDI 0–127).' }),
    h('div', { id: 'm13tracks', class: 'm13tracks' }),
    h('p', { id: 'm13status', class: 'msg', 'aria-live': 'polite' })
  );
  $('m13output').addEventListener('change',()=>{ if(player.running && player.output && $('m13output').value !== player.output.id) stopLive('Sortie modifiée : lecture arrêtée par sécurité.'); $('m13play').disabled=!$('m13output').value; });
  render();
}
if (typeof v3Init === 'function') {
  const midi13PreviousV3Init = v3Init;
  v3Init = function () { midi13PreviousV3Init(); midi13Init(); };
}
