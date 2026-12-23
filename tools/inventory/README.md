# HI-GTS inventory utility

This folder contains a read-only repository inventory helper and the V2.2 reference manifest it uses.

## Usage

From the repository root:

```sh
node tools/inventory/higts-inventory.js path/to/snapshot output.json
```

The script inventories files, hashes, encodings, JavaScript syntax, selected feature markers, V2.2 matches and potential global-name collisions. It does not modify the inspected snapshot. The output JSON is written to the path supplied as the second argument.

The manifest and script must remain together because the script resolves `V2.2-reference-manifest.json` relative to its own directory.

The inventory is a diagnostic aid, not a complete JavaScript module/runtime compatibility test. Review its findings manually.
