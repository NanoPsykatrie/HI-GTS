#!/usr/bin/env bash
# Relance TOUS les tests (v2.2 + V3) : `bash tests/run-all.sh` depuis la racine du projet (extraction propre du ZIP).
# Prérequis : node ≥ 18, python3 ; pour les tests navigateur : Playwright + Chromium (NODE_PATH vers les modules globaux, voir docs/18).
# Sortie : une ligne de résumé par test + code de sortie ≠ 0 si un test échoue. Les avertissements « fonts.googleapis.com » (réseau
# restreint de l'environnement de test) sont sans effet : la page se rabat sur les polices système.
cd "$(dirname "$0")/.." || exit 2
FAIL=0; SKIP=0
run(){ # nom, commande...
  local name="$1"; shift
  local out; out=$("$@" 2>&1); local rc=$?
  local last; last=$(printf '%s\n' "$out" | grep -v 'agent-proxy\|fonts.googleapis\|If you need\|Allowed domains\|Use the Read\|^$' | tail -1)
  if [ $rc -eq 0 ]; then printf 'OK     %-26s %s\n' "$name" "$last"; else printf 'ECHEC  %-26s %s\n' "$name" "$last"; printf '%s\n' "$out" | tail -40; FAIL=$((FAIL+1)); fi
}
echo "== Reconstruction déterministe des artefacts générés"
node build.js >/dev/null || { echo "ECHEC  première reconstruction par build.js"; FAIL=$((FAIL+1)); }
cp index.html /tmp/_idx.first; cp dist/artifact-fragment.html /tmp/_frag.first; cp dist/gts3-engine.js /tmp/_eng.first
node build.js >/dev/null && cmp -s index.html /tmp/_idx.first && cmp -s dist/artifact-fragment.html /tmp/_frag.first && cmp -s dist/gts3-engine.js /tmp/_eng.first \
  && echo "OK     build.js produit deux fois les mêmes artefacts" || { echo "ECHEC  build.js n'est pas déterministe"; FAIL=$((FAIL+1)); }
echo "== V3 : garde-fou V2, moteur portable, compatibilité, musique (sans navigateur)"
run v2-intact       node tests/v3/test-v2-intact.js
run build-bundle-split node tests/v3/test-build-bundle-split.js
run v3-portabilite  node tests/v3/test-portabilite.js
run v3-unit         node tests/v3/test-v3-unit.js
run v3-compat       node tests/v3/test-v3-compat.js
run v3-musical      node tests/v3/test-v3-musical.js
run v3-transport    node tests/v3/test-v3-transport.js
run v3-cc           node tests/v3/test-v3-cc.js
run v3-audit        node tests/v3/test-v3-audit.js
run v3-midi-limites node tests/v3/test-v3-midi-limites.js
echo "== HI-GTS : GHI optionnel, intégration et continuité"
run ghi-integration node tests/ghi/test-ghi.js
run v3-event-pipeline node tests/v3/test-event-pipeline.js
run v3-event-identity node tests/v3/test-event-identity.js
run v3-instrument-registry node tests/v3/test-instrument-registry.js
run v3-instrument-disposal node tests/v3/test-instrument-disposal.js
run v3-instrument-runtime node tests/v3/test-instrument-runtime.js
run v3-track-model node tests/v3/test-track-model.js
run v3-midi13-generators node tests/v3/test-midi13-generators.js
run v3-midi13-project node tests/v3/test-midi13-project.js
run v3-midi13-scheduler node tests/v3/test-midi13-scheduler.js
run v3-instance-model node tests/v3/test-instance-model.js
run v3-dual-acid-runtime node tests/v3/test-dual-acid-runtime.js
run v3-acid-disposal node tests/v3/test-acid-disposal.js
run v3-acid-staging node tests/v3/test-acid-staging.js
run v3-drum-engine-808 node tests/v3/test-drum-engine-808.js
run v3-drum-kit-factory node tests/v3/test-drum-kit-factory.js
run ghi-contract node tests/ghi/test-ghi-contract.js
run ghi-portable-context node tests/ghi/test-ghi-portable-context.js
echo "== Tests historiques (88 assertions = 41 + 30 + 17)"
run test-engine node tests/test-engine.js
run test-v2     node tests/test-v2.js
run test-v21    node tests/test-v21.js
echo "== Non-régression et correctifs v2.2"
run test-golden   node tests/test-golden.js
run test-b1       node tests/test-b1.js
run test-b4       node tests/test-b4.js
run test-b2-unit  node tests/test-b2-unit.js
echo "== Validation indépendante des exports SMF (Python stdlib)"
node -e "
const E=require('./src/engine.js'),fs=require('fs');
for(const [st,sw] of [['acid',50],['hardtek',54],['core',60],['tribe',75]]){const S=E.newState();S.seed=303;E.applyStyle(S,st);E.generateAll(S);S.swing=sw;
 fs.writeFileSync('/tmp/_exp_'+st+'.zip',Buffer.concat(E.makeZip(E.exportFiles(S,8,false)).map(x=>Buffer.from(x))));}"
for st in acid hardtek core tribe; do run "validate-midi $st" python3 tests/validate-midi.py /tmp/_exp_$st.zip; done
echo "== Tests navigateur (Playwright + Chromium)"
if node -e "require('playwright')" 2>/dev/null; then
  # tests de fumée : réussite = code 0 ET la ligne « erreurs JS : aucune »
  smoke(){ local name="$1"; shift; local out; out=$("$@" 2>&1); local rc=$?; local l; l=$(printf '%s\n' "$out" | grep 'erreurs JS' | head -1)
    if [ $rc -eq 0 ] && printf '%s' "$l" | grep -q 'aucune'; then printf 'OK     %-26s %s\n' "$name" "$l"; else printf 'ECHEC  %-26s %s\n' "$name" "${l:-pas de ligne « erreurs JS »}"; FAIL=$((FAIL+1)); fi; }
  smoke test-browser    node tests/test-browser.js
  smoke test-browser-v2 node tests/test-browser-v2.js
  run test-browser-b4  node tests/test-browser-b4.js
  run test-browser-b3  node tests/test-browser-b3.js
  # B2 navigateur : d'abord la référence v2.1 (fournit la mesure de comparaison), puis v2.2
  REFOUT=$(node tests/test-browser-b2.js tests/ref-v21/index.html 2>&1); NREF=$(printf '%s\n' "$REFOUT" | grep -c '^ÉCHEC')
  if [ "$NREF" -gt 0 ]; then printf 'OK     %-26s %s\n' "b2 sur v2.1 (référence)" "$NREF échec(s) ATTENDU(S) : la v2.1 ne respecte pas les critères B2 (test rouge) ; sert aussi de mesure de comparaison"; else printf 'ECHEC  %-26s %s\n' "b2 sur v2.1 (référence)" "aucun échec : le test ne distingue plus la v2.1"; FAIL=$((FAIL+1)); fi
  run test-browser-b2  node tests/test-browser-b2.js
  run v3-browser       node tests/v3/test-browser-v3.js
  run v3-browser-midi  node tests/v3/test-browser-midi.js
  run v3-browser-synth node tests/v3/test-browser-synth.js
  run v3-browser-dual-acid node tests/v3/test-browser-dual-acid.js
  run v3-browser-preview-controls node tests/v3/test-browser-preview-controls.js
  run v3-browser-preview-acid-live node tests/v3/test-browser-preview-acid-live.js
  run v3-browser-preview-v2-isolation node tests/v3/test-browser-preview-v2-isolation.js
  run v3-browser-gts-midi-v2-isolation node tests/v3/test-browser-gts-midi-v2-isolation.js
  run v3-browser-dev3  node tests/v3/test-browser-dev3.js
  run v3-browser-midi13-live-scheduler node tests/v3/test-browser-midi13-live-scheduler.js
  run v3-browser-midi13-acid-runtime node tests/v3/test-browser-midi13-acid-runtime.js
  run v3-browser-midi13-acid-fail-closed node tests/v3/test-browser-midi13-acid-fail-closed.js
  run v3-browser-midi13-v2-isolation node tests/v3/test-browser-midi13-v2-isolation.js
  run v3-browser-midi13-routing node tests/v3/test-browser-midi13-routing.js
  run v3-browser-midi13-mode-persistence node tests/v3/test-browser-midi13-mode-persistence.js
  run v3-browser-midi13-dispatch node tests/v3/test-browser-midi13-dispatch.js
  run v3-browser-drum-routing node tests/v3/test-browser-drum-routing.js
  run v3-c-harness     node tests/v3/test-c-harness.js
  run higts-browser node tests/ghi/test-browser-higts.js
else
  echo "NON RELANCÉ  tests navigateur : Playwright introuvable (voir docs/18, NODE_PATH)"; SKIP=1
fi
echo "== Résumé : $FAIL échec(s)$([ $SKIP -eq 1 ] && echo ', tests navigateur non relancés')"
exit $FAIL
