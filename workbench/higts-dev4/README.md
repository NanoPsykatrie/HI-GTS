# Psykatrie Groove Lab — V2.2 (candidate) + socle V3 (3.0.0-dev.3)

> **Auditeur : `AUDITEUR.md`. V3 en développement : lire d'abord `LISEZMOI-V3.md` (lancement, tests, ce qui est validé / simulé / non validé) et `docs/20-V3-DEVELOPPEMENT.md`.** Le reste de ce README décrit la base V2.2, conservée à l'identique.

Séquenceur génératif de boucles et de phrases MIDI pour la musique électronique underground (Acid Tekno, Hardtek, Mental/Tribe, Acidcore). Page web unique, **sans dépendance**, qui génère, mute, fait évoluer et morphe six pistes (kick, clap, hat, perc, acid, lead), les écoute dans le navigateur et les exporte en fichiers MIDI.

> Devise : la machine propose, le musicien décide.
> Ce dossier est un **paquet de passation et d'audit** : il contient le code complet, les docs techniques, les tests et des exemples. Rien n'y dépend de l'environnement qui l'a produit.

## 1. Lancer (sans rien installer)
1. Décompresser l'archive.
2. Ouvrir **`index.html`** dans Chrome ou Edge (double-clic). Les polices se chargent depuis Internet ; hors ligne, des polices système les remplacent.
3. Premier clic sur un pas ou sur ▶ : le navigateur autorise le son. **Espace** = lecture/arrêt.

Export : *Sortie → Exporter les MIDI (.zip)* (le navigateur télécharge `psykatrie-lab_<tonique>_<gamme>_<bpm>bpm.zip`) ; *Sauver le projet* / *Charger un projet* pour le JSON. Sortie MIDI live : *Sortie MIDI live* (Chrome/Edge uniquement ; **non testée sur du matériel**, voir `docs/07`).

## 2. Modifier le projet
Les sources sont dans **`src/`**. Deux façons de travailler :

| Mode | Commande | Usage |
|---|---|---|
| Sans build | `node serve.js` puis ouvrir `http://localhost:8080/dev.html` | Modifier un fichier de `src/`, recharger (F5). Nécessite Node ≥ 14.14 |
| Avec build | `node build.js` | Régénère `index.html` (autonome) et `dist/artifact-fragment.html` |

`index.html` est un **fichier généré** : ne le modifie pas directement.

### Carte des fichiers
```
index.html                 page autonome générée (inclut le shim de téléchargement)
dev.html, serve.js         mode développement sans build
build.js                   assemblage src/ -> index.html
src/
  head.html                titre, polices, TOUT le CSS, TOUT le HTML
  engine.js                moteur pur : gammes, RNG, génération, mutation, morph, évolution pure, événements, MIDI (SMF), ZIP
  styles.js                v2 : moteurs Acidcore et Tribe (registre ENGINES)
  audio.js                 synthés Web Audio, scheduler temps réel, sortie Web MIDI
  ui1.js                   grilles de pas, inspecteur, tête de lecture
  ui2.js                   panneaux, morph/dérivation, export, projet, démarrage
  standalone-shim.js       AJOUT : téléchargement de fichiers hors claude.ai
dist/artifact-fragment.html  version identique à celle publiée sur claude.ai
tests/                     test-engine.js + test-v2.js (Node), validate-midi.py (Python), test-browser*.js (Playwright, optionnel)
tools/                     make-examples.js (régénère examples/), stats.js (statistiques du générateur)
examples/                  7 projets générés + leurs MIDI (voir examples/README.md)
docs/                      documentation technique (ci-dessous)
```
Ordre de chargement des scripts (scope global unique, pas de modules) : `engine → styles → audio → ui1 → ui2`.

## 3. Tests
```
node tests/test-engine.js                       # 41 assertions sur le moteur, aucune dépendance
node tests/test-v2.js                           # 30 assertions v2 (évolution, cycle, gates, undo, migration)
node tests/test-v21.js                          # 17 assertions v2.1 (canal, Program Change, CC)
bash tests/run-all.sh                           # v2.2 : TOUS les tests, avec résumé (voir docs/18)
node tests/test-golden.js                       # v2.2 : non-régression exacte vs v2.1 (144 exports + 24 états)
node tests/test-b1.js                           # v2.2 B1 : durées au swing élevé (3 744 configurations)
node tests/test-b4.js                           # v2.2 B4 : validation / assainissement JSON (71 états valides, 63 cas de fuzz)
node tests/test-b2-unit.js                      # v2.2 B2 : file MIDI, horodatages exacts, arrêt (horloges simulées)
# navigateur (Playwright) : tests/test-browser-b4.js, test-browser-b3.js, test-browser-b2.js [index.html d'une autre version]
node tools/make-examples.js                     # régénère examples/ (déterministe)
python3 tests/validate-midi.py examples/01-acid-tekno-seed303/export.zip
node tools/stats.js 400                         # distributions réelles du générateur
npm i -D playwright && node tests/test-browser.js   # optionnel : fumée navigateur + vrais téléchargements
```
Le schéma de test vérifie la **cohérence interne**. Il ne remplace ni l'écoute, ni l'essai sur le matériel, ni l'ouverture des .mid dans Ableton/MPC (voir `docs/07`).

## 4. Documentation (`docs/`)
| Fichier | Contenu |
|---|---|
| `01-ARCHITECTURE.md` | modules, modèle de données, flux, persistance, hébergement |
| `02-ALGORITHMES.md` | génération, mutation, évolution, morph, dérivation, RNG |
| `03-REGLES-PAR-STYLE.md` | BPM, gammes, kicks, densités, polymétrie, syncopes, accents par style |
| `04-PHRASES-ACID.md` | logique exacte des phrases acid/lead : notes, octaves, accents, slides, gates, probabilités |
| `05-MIDI.md` | canaux, vélocités, durées, PPQN, timing, synchronisation, SMF, ZIP, Web MIDI |
| `06-REGLES-VS-HASARD.md` | ce qui est règle musicale, hasard borné, hasard pur, ou absent |
| `07-LIMITES-ET-NON-TESTE.md` | 18 constats d'audit, ce qui est testé, ce qui ne l'est pas |
| `08-DEPENDANCES-LICENCES.md` | bibliothèques, polices, outils, licences |
| `09-BRIEF-POUR-CHATGPT.md` | contexte utilisateur, règles de travail, pièges, prompt prêt à coller |
| `10-FEUILLE-DE-ROUTE-4-MOTEURS.md` | état des lieux pour la future architecture à quatre moteurs (non implémentée) |
| `11-PLAN-TECHNIQUE-PRIORISE.md` | état des fonctionnalités, priorisation des 11 suggestions, choix techniques |
| `12-V2-CHANGEMENTS-ET-CALIBRAGE.md` | **changements v2, règles Acidcore/Tribe, comment calibrer** |
| `13-V2.1-ROUTAGE-MIDI.md` | v2.1 : canal / Program Change / CC par piste |
| `14-V2.2-RAPPORTS-DE-TEST.md` | v2.2 : rapport de test par correctif (B4, B3, B1, B2), critères, limites |
| `15-CARTOGRAPHIE-MOTEURS-V2.md` | cartographie exacte des moteurs par style (genLegacy vs moteurs) |
| `16-V2.2-DIFFERENCES-ET-LIMITES.md` | différences v2.1 → v2.2, limites à valider sur matériel |
| `17-COMPATIBILITE-PROJETS-JSON.md` | format JSON, validation, corrections, rejets, migration v1, ce qui n'est testé que par simulation |
| `18-REPRODUCTION-DES-TESTS-ET-VALIDATIONS-MATERIELLES.md` | commandes exactes, résultats attendus, limites, validations matérielles H1–H10 |
| `19-PASSATION-TECHNIQUE-V3.md` | architecture réelle, moteurs, MIDI/lecture, inventaire, dettes, périmètre de réflexion V3 |
| `22-LIMITES-MIDI-RESTANTES.md` | limites MIDI non résolues (SPP, Continue, reprise après perte…) : code actuel, conséquence, solution, tests |
| `23-PLAN-VALIDATION-MATERIELLE.md` | niveaux U/S/C/M, essais Chrome réel et matériel, fiche de relevé |
| `25-PROTOCOLE-C-CHROME-REEL.md` | protocole C1–C7 (Chrome + boucle MIDI) avec l'analyseur `tools/c-reel/analyseur-midi.html` |
| `24-CHANGELOG-DEV1-DEV2.md` | changelog précis dev.1 → dev.2 |
| `26-V3-DEV3-SON-INSTRUMENT-SKINS.md` | dev.3 : décisions MIDI appliquées, moteur de son, mode instrument, skins, limites |
| `21-CONTRE-AUDIT-V3.md` | contre-audit de la V3 : défauts trouvés par sonde, corrigés (note bloquée, clés héritées…), limites restantes |
| `20-V3-DEVELOPPEMENT.md` | V3 : état, architecture, moteur DNA/relations/Hardtek, MIDI maître/esclave/CC (simulation), mesures, tests matériels à faire, limites |
| `STATS-EMPIRIQUES.md` | mesures sur 400 seeds par style (v2) |

## 5. Version 2
Voir `docs/12`. Docs 01–10 = v1 (bannière en tête). Non vérifié : le son, la sortie Web MIDI sur matériel, l'import des .mid dans Ableton/MPC. Les règles Acidcore/Tribe sont des hypothèses à corriger. Aucune licence n'est choisie pour le code : à toi de décider.
