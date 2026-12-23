/* =====================================================================
   HI-GTS — Script de build
   Concatène les modules séparés en un fichier HTML monolithe distribuable.
   Encodage : UTF-8 sans BOM
   ===================================================================== */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');

const files = [
  'index.html'   // contient déjà les <script> src="..." pour les modules
];

function build() {
  if (!fs.existsSync(DIST)) fs.mkdirSync(DIST, { recursive: true });

  /* Pour l'instant, le HTML référence les modules séparément via <script src="...">
     Pour une version monolithe, il faudrait concaténer ici. */
  console.log('Build terminé. Fichiers dans src/ :');
  console.log('  - index.html (référence engine.js, ghi-core.js, synth-engine.js, ui.js)');
  console.log('  - styles.css');
  console.log('  - engine.js (moteur GTS V2)');
  console.log('  - ghi-core.js (noyau GHI pur)');
  console.log('  - synth-engine.js (moteur de synthèse Étape 1)');
  console.log('  - ui.js (à créer : interface utilisateur)');
  console.log('');
  console.log('Pour tester : ouvrez src/index.html dans un navigateur.');
  console.log('Pour le MIDI Out : hébergez en HTTPS (Netlify Drop, GitHub Pages, etc.)');
}

build();
