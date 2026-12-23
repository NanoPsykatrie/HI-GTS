# Variante expérimentale « synthés améliorés » — dérivée de GTS V3.0.0-dev.2 (audit-rev2)

**Ce n'est PAS le paquet gelé/audité.** `index.html` et `dist/` diffèrent de dev.2 ; l'audit indépendant doit continuer de porter sur dev.2.
Les synthés V2 restent le réglage par défaut. Rien n'a été écouté ; essais C (Chrome de bureau + vraie sortie audio) et M (matériel) : aucun.

## À lire dans l'ordre
1. `docs/26-SYNTHES-AMELIORES.md` — ce qui a changé, sources/licences (Open303 MIT), preuves, limites.
2. `docs/27-ARCHITECTURE-PLUGIN-STANDALONE.md` — proposition d'architecture application autonome + plugins (rien d'implémenté).
3. `rapport/RAPPORT-TESTS-synth-exp.txt` — sortie complète de la suite de tests.

## Contenu
- `src/` (moteur V2/V3, `src/v3/`, nouveaux : `src/v3/synth5-core.js`, `src/ui5.js`), `build.js`, `index.html`, `dist/`, `dev.html`, `serve.js`
- `tests/` (dont `tests/synth5/` : tests + rendus de référence Open303 + pilote C++), `tools/`, `tools-render-demo.js`
- `docs/`, `examples/`, `demo/` (2 rendus WAV avec les synthés améliorés), `rapport/`

## Relancer
```
node build.js
bash tests/run-all.sh        # ≈ 5 min ; navigateur : NODE_PATH=$(npm root -g) avec Playwright + Chromium
node tests/synth5/test-synth5-core.js ; node tests/synth5/test-synth5-ui.js
```
