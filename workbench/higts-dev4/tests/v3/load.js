'use strict';
/* Charge le moteur V3 EXACTEMENT comme le navigateur : mêmes sources, même ordre, un seul scope, dans un contexte vm SANS DOM
   (ni window, ni document, ni navigator, ni module). Si le moteur touchait au DOM, ce chargement échouerait.
   load() -> { E, GTS3, ctx } ; E = API V2 exposée (fonctions/constantes d'engine.js nécessaires aux tests). */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '../..');
const FILES = ['src/engine.js', 'src/styles.js', 'src/v3/core3.js', 'src/v3/event-identity.js', 'src/v3/instrument-registry.js', 'src/v3/event-pipeline.js', 'src/v3/instrument-runtime.js', 'src/v3/track-model.js', 'src/v3/instance-model.js', 'src/v3/instrument-factory.js', 'src/v3/drum-voices-808.js', 'src/v3/drum-engine-808.js', 'src/v3/drum-track-channel.js', 'src/v3/drum-kit-factory.js', 'src/v3/dna.js', 'src/v3/relations.js', 'src/v3/grammars.js',
  'src/v3/grammar-hardtek.js', 'src/v3/midi13-generators.js', 'src/v3/midi13-project.js', 'src/v3/compose.js', 'src/v3/cc.js', 'src/v3/midi3.js', 'src/v3/transport.js', 'src/v3/ghi-core.js', 'src/v3/ghi-config.js', 'src/v3/serialize.js', 'src/v3/ports.js', 'src/v3/ghi-filter.js', 'src/v3/ghi-adapter.js'];
function load(opts) {
  opts = opts || {};
  const src = (opts.files || FILES).map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('') +
    '\n;({E:{newState,applyStyle,generateAll,genTrack,genLegacy,rng,h32,trackRng,mutateTrack,renderEvents,cycleSteps,pitch,sanitizeState,migrate,exportFiles,STYLES,ENGINES,blank,resizeTrack,tickEvents,playState,evoBar,SCALES,LENS},GTS3});';
  /* TextEncoder : seul global « Web » utilisé par le moteur V2 (écriture des fichiers .mid) ; fourni au bac à sable. Le noyau V3 n'en utilise aucun. */
  const sandbox = Object.assign({ TextEncoder }, opts.globals || {});
  const ctx = vm.createContext(sandbox);
  const out = vm.runInContext(src, ctx, { filename: 'gts3-bundle.js' });
  return { E: out.E, GTS3: out.GTS3, ctx };
}
module.exports = { load, ROOT, FILES };
