# Consignes pour OpenCode : HI-GTS, correction du découpage

Salut OpenCode. J'ai relu ton dossier de passation et exécuté les modules sous Node 22. La base est là, mais le dossier `src/` ne fonctionne pas encore. Voici quoi corriger, dans cet ordre.

## Règles
- La référence est le monolithe `C:\Users\User\OneDrive\GTS psykatrie groove lab\HIGTS-V3.1.0-dev.1-ghi.html`. Ne le modifie jamais, travaille sur une copie.
- **Découpe en copiant le code, ne le réécris pas de mémoire.**
- Ne marque rien ✅ sans avoir lancé la commande, et colle sa sortie réelle.
- Si une information manque, demande au lieu d'inventer.
- Aucune nouvelle fonction avant la fin des étapes 1 à 3.

## Étape 1 : référence
Avant de toucher au code, génère depuis le monolithe les exports MIDI des 6 styles (graine 303, 16 mesures, sans puis avec évolution), ainsi qu'un projet V3 avec GHI. Ils serviront de comparaison octet par octet. Cherche aussi les suites de tests citées dans `ETAT-DES-LIEUX.md` : `tests/` n'est pas dans le dossier.

## Étape 2 : découpage complet
- `engine.js` plante au chargement : `generateAll`, `h32` et `trackRng` manquent. Reprends-les du monolithe.
- Collisions de noms globaux entre scripts (`gcd`, `rng`, `pick`, `clamp`) : isole `ghi-core.js` et `synth-engine.js` chacun dans un espace de noms, en gardant `module.exports`.
- `ui.js` n'est fait que de `TODO` : porte la vraie interface, le scheduler, les voix audio et le MIDI.
- Il manque le V3, l'adaptateur GHI (le filtre sur `tickEvents`), le synth5 et le script `SKIN_MAP`.
- `initApp` est appelé deux fois (`ui.js` et `index.html`) : garde un seul appel.
- `build.js` ne concatène rien et vise le dossier parent (`..`). Il doit produire un HTML autonome dans `dist/`.
- `package.json` appelle `tests/run-all.js`, qui n'existe pas.

**Critère de fin :** zéro erreur console, lecture audible, et MIDI identiques à ceux de l'étape 1.

## Étape 3 : bugs
Moteur `synth-engine.js` :
1. `isActive` ne repasse jamais à `false` après le release.
2. Triangle (oscillateur et LFO) entre -1 et 0 : utiliser `1 - 4*Math.abs(p - 0.5)`.
3. Résonance 0 : `k` devient infini, silence. Borner `q` à 0,5 minimum.
4. Pulse : le second polyBLEP doit être à `(p + 1 - pulseWidth) % 1`.
5. Sortie mesurée jusqu'à 1,84 : gain par voix, puis limiteur borné à 1.
6. Même note rejouée : la première voix reste coincée. La relâcher avant.
7. Vol de voix : le commentaire dit « la plus vieille », le code prend la plus grave.
8. LFO `random` : `Math.random` à chaque échantillon. Faire un vrai S&H avec graine.
9. HP et BP sont calculés mais impossibles à sélectionner.
10. Les wavetables sont cochées ✅ dans `SYNTH-PROPOSITION.md` mais n'existent pas : corrige le statut.

Ailleurs :
- `sanitizeState` efface `ghiNote` : les notes forcées sont perdues au rechargement. Vérifie dans le monolithe, corrige et ajoute un test.
- `styles.css`, skin `core` : `#c3340` n'est pas une couleur valide.
- Gammes « Arabien » et « Persan » identiques. Persan usuel : `[0,1,4,5,6,8,11]`. Demande à Dr. Nano avant de changer, car cela modifie les patterns existants.

La règle « ne pas modifier `engine.js` » ne doit pas protéger un bug : signale chaque correction et la différence MIDI qu'elle provoque.

## Étape 4 : seulement ensuite
Intégration du nouveau synthé, puis moteurs dédiés pour Hardtek et Acid Tekno (ils utilisent encore le générateur générique). Dr. Nano valide à l'oreille.

## Rapport attendu à chaque étape
Fichiers modifiés, commandes lancées, sorties réelles, ce qui reste cassé.
