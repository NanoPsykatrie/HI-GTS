# GTS v2.2 candidate — journal de relance finale

- Date : 2026-12-10 (UTC). Environnement : Linux, Node v22.23.5, Python 3.13.18, Chromium headless via Playwright.
- ZIP testé : `psykatrie-groove-lab-v2.2-candidate.zip` — **sha256 : 4e4cfde21e617af31f477fad79bc398195d0261c5582dadf0b0d08110ded4609** (140 fichiers).
- Méthode : ZIP **extrait dans un dossier vide**, puis `NODE_PATH=$(npm root -g) bash tests/run-all.sh` depuis la racine extraite. Aucun test n'a été lancé depuis le dossier de travail pour ce journal.
- Référence v2.1 (`phase1/ref/.../projet`) : comparée à sa copie d'origine après les tests : **identique** (`diff -rq` sans écart).

## Résultat de `bash tests/run-all.sh` : 0 échec
    == Reconstruction : index.html et dist/ doivent être identiques au dépôt
    OK     build.js reproduit index.html et dist/artifact-fragment.html à l'identique
    == Tests historiques (88 assertions = 41 + 30 + 17)
    OK     test-engine                41/41 tests réussis
    OK     test-v2                    30/30 tests v2 réussis
    OK     test-v21                   17/17 tests v2.1 réussis
    == Non-régression et correctifs v2.2
    OK     test-golden                tout est vert (3)
    OK     test-b1                    tout est vert (7)
    OK     test-b4                    tout est vert (6)
    OK     test-b2-unit               tout est vert (11)
    == Validation indépendante des exports SMF (Python stdlib)
    OK     validate-midi acid         Durées de piste distinctes : [15360] -> OK (identiques)
    OK     validate-midi hardtek      Durées de piste distinctes : [15360] -> OK (identiques)
    OK     validate-midi core         Durées de piste distinctes : [15360] -> OK (identiques)
    OK     validate-midi tribe        Durées de piste distinctes : [15360] -> OK (identiques)
    == Tests navigateur (Playwright + Chromium)
    OK     test-browser               erreurs JS       : aucune
    OK     test-browser-v2            erreurs JS : aucune
    OK     test-browser-b4            tout est vert (35)
    OK     test-browser-b3            tout est vert (27)
    OK     b2 sur v2.1 (référence)  5 échec(s) ATTENDU(S) : la v2.1 ne respecte pas les critères B2 (test rouge) ; sert aussi de mesure de comparaison
    OK     test-browser-b2            tout est vert (9)
    == Résumé : 0 échec(s)

## Deux contrôles supplémentaires (hors run-all, mêmes conditions)
- `node tests/test-b1.js tests/ref-v21/engine.js` → **2 échecs attendus** (v2.1 : 8 762 chevauchements non-legato, 13 960 slides à recouvrement < 2 ticks) : le test distingue bien la v2.1.
- `node tests/test-golden.js tests/ref-v21/engine.js` → G1 144/144 et G2 24/24 identiques (le golden vient de ce moteur) ; **G1b échoue (0/7) comme attendu**, puisque la v2.1 ne contient pas les 7 écarts planifiés B1.

## Avertissements et points à connaître
- `fonts.googleapis.com` bloqué par le réseau de l'environnement (HTTP 403, ~20 connexions par exécution) : sans effet, la page utilise des polices système.
- `test-browser-b2.js` imprime aussi des lignes « mesure … » (horizon, son après Stop, Note-On après Stop, retard sous blocage du fil principal, bruit d'horodatage) : ce sont des mesures, pas des assertions ; elles sont reprises dans docs/14.
- `clear()` (Web MIDI) est absent de ce Chromium : les cas « avec clear() » utilisent un port factice qui l'implémente.
- Non relancés / impossibles ici : Firefox, Safari, Chrome avec Web MIDI réel, tout matériel (voir docs/18 §5, H1–H10) ; aucun fichier de projet v1 réel.
- Le journal ci-dessus est un **fichier séparé** du ZIP (il ne peut pas contenir l'empreinte du ZIP qui le contiendrait).
