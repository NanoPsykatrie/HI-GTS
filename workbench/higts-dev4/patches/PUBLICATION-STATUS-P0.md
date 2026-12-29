# P0 publication status (2026-12-29)

## Verified locally

| Item | Value |
|------|-------|
| Original patch SHA-256 | `82173a369f91285dfef16aa3313643c71753ec5f810e654a084b5b43f47238b1` |
| Base | `8553a45621225839772814a24a583bc52b19ed29` |
| Tree after `git am` | `e3a925a839e493591521320d0175bb169f5a7550` |
| Local tests on full tree | run-all RC=0 (after P0+P1+review stack) |

## What is on this branch NOW

- Markers / README / partial `run-all.sh`
- **NOT** the complete original source tree
- `test-midi13-lifecycle.js` may be incomplete/placeholder — **do not trust until replaced**

## How to complete publication (Nano / authenticated machine)

```bash
git fetch origin
git checkout 8553a45621225839772814a24a583bc52b19ed29
git switch -C fix/midi13-lifecycle-p0-integration-2026-12-29
git am 0001-fix-midi13-lifecycle-P0-wire-stopOwner-isolate-owner.patch
# verify:
git rev-parse HEAD^{tree}   # must be e3a925a839e493591521320d0175bb169f5a7550
cd workbench/higts-dev4 && node build.js && bash tests/run-all.sh
git push -u origin fix/midi13-lifecycle-p0-integration-2026-12-29 --force-with-lease
```

Patch file and git bundle are in the project artifacts / prior Grok delivery.

**No Draft PR until the remote tree is e3a925a…**
