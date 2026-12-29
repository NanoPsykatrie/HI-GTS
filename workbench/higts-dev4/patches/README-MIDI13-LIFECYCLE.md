# MIDI13 Lifecycle P0/P1 patches

## Verified SHA-256

| Patch | SHA-256 |
|-------|--------|
| P0 | `82173a369f91285dfef16aa3313643c71753ec5f810e654a084b5b43f47238b1` |
| P1 | `653030e97a372663dd5f22f4ff073338223a29b55db58c51f02d41d9970a6369` |
| P1-review | `c9cdb61931adb6972cbec78fdb83f3f103b79e4035ff0c62fbda7a1ecc6594df` |

## Base

`8553a45621225839772814a24a583bc52b19ed29` (PR #112 HEAD)

## Apply order

```bash
git checkout 8553a45621225839772814a24a583bc52b19ed29
git switch -c fix/midi13-lifecycle-p0-integration-2026-12-29
git am workbench/higts-dev4/patches/0001-fix-midi13-lifecycle-P0-wire-stopOwner-isolate-owner.patch
git switch -c fix/midi13-lifecycle-p1-ui-independence-2026-12-29
git am workbench/higts-dev4/patches/0001-fix-midi13-lifecycle-P1-UI-wiring-13-tracks-collisio.patch
git switch -c fix/midi13-lifecycle-p1-review-followup-2026-12-29
git am workbench/higts-dev4/patches/0001-fix-midi13-integrate-P0-review-findings-into-P1-matc.patch
```

Expected trees after apply:
- P0: `e3a925a839e493591521320d0175bb169f5a7550`
- P1: `6ab6a6388585bb28ab40c58d5bf19d72bc93ba44`
- P1-review: `776ef903b48f27f6ffa8e1ee7657460da3c92daf`

Local tests on final tree: `bash tests/run-all.sh` RC=0 (browser skip only).

No merge. Draft PR only.
