#!/usr/bin/env node
'use strict';
/* higts-inventory.js — inventaire NON DESTRUCTIF d'une branche HI-GTS (lecture seule : ne modifie, ne déplace, n'efface rien).
   Usage : node higts-inventory.js <dossier> [sortie.json]      (ex. : node higts-inventory.js workbench/higts-dev4)
   Produit : fichiers (taille, SHA-256, encodage, lignes), syntaxe JS, déclarations globales, marqueurs de fonctionnalités, comparaison aux hachages V2.2,
   test de chargement de engine.js / ghi-core.js sous Node, et collisions de noms globaux entre scripts. Envoyer le JSON (pas besoin des fichiers). */
const fs = require('fs'), path = require('path'), cp = require('crypto'), vm = require('vm');
const root = path.resolve(process.argv[2] || '.'), out = process.argv[3] || 'higts-inventory.json';
const SKIP = new Set(['node_modules', '.git', 'dist-old']); const files = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (SKIP.has(e.name)) continue; const p = path.join(d, e.name); e.isDirectory() ? walk(p) : files.push(p); } })(root);
let v22 = {}; try { v22 = JSON.parse(fs.readFileSync(path.join(__dirname, 'V2.2-reference-manifest.json'), 'utf8')).files; } catch (e) { }
const MARK = ['registerEngine', 'psytrance', 'psytek', 'GTS3', 'GHI', 'v3ghi', 'v3midi', 'setForced', 'ghiNote', 'GTS_Synth5Factory', 'HIGTS_SynthFactory', 'AudioWorklet', 'OfflineAudioContext', 'SKIN_MAP', 'themeToggle', 'mix-kick', 'expLive', 'expHw', 'expAudio', 'installTickFilter', 'tickEvents'];
const enc = b => b[0] === 0xFF && b[1] === 0xFE ? 'UTF-16LE (BOM)' : b[0] === 0xFE && b[1] === 0xFF ? 'UTF-16BE (BOM)' : b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF ? 'UTF-8 avec BOM' : (b.length > 3 && b[1] === 0 && b[3] === 0) ? 'UTF-16LE (sans BOM ?)' : 'UTF-8/ASCII';
const rows = [], decl = {};
for (const f of files) { const b = fs.readFileSync(f), rel = path.relative(root, f).replace(/\\/g, '/'), e = enc(b), r = { file: rel, bytes: b.length, sha256: cp.createHash('sha256').update(b).digest('hex'), encoding: e };
  const base = rel.split('/').pop(); for (const k in v22) if (k.endsWith('/' + base) || k === base) r.v22 = r.sha256 === v22[k] ? 'IDENTIQUE à la V2.2' : 'DIFFÉRENT de la V2.2';
  if (/\.(js|html|css|md|json)$/i.test(rel)) { let t = e.startsWith('UTF-16') ? b.toString('utf16le') : b.toString('utf8'); r.lines = t.split('\n').length; r.markers = MARK.filter(m => t.includes(m));
    if (/\.js$/.test(rel) && !e.startsWith('UTF-16')) { try { new vm.Script(t); r.syntax = 'ok'; } catch (x) { r.syntax = 'ERREUR : ' + x.message.slice(0, 80); } for (const m of t.matchAll(/^(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/gm)) (decl[m[1]] = decl[m[1]] || new Set()).add(rel); } }
  rows.push(r); }
const collisions = Object.fromEntries(Object.entries(decl).filter(([k, v]) => v.size > 1 && [...v].every(x => !x.includes('test'))).map(([k, v]) => [k, [...v]]));
const load = {}; for (const n of ['engine.js', 'src/engine.js', 'ghi-core.js', 'src/v3/ghi-core.js', 'synth-engine.js']) { const p = path.join(root, n); if (fs.existsSync(p)) { try { const m = require(p); load[n] = 'charge ; exports : ' + (m && typeof m === 'object' ? Object.keys(m).length : typeof m); if (/engine\.js$/.test(n) && m.newState) { try { const S = m.newState(); m.generateAll(S); load[n] += ' ; newState+generateAll OK'; } catch (x) { load[n] += ' ; ÉCHEC génération : ' + x.message.slice(0, 60); } } } catch (x) { load[n] = 'ÉCHEC au chargement : ' + x.message.slice(0, 90); } } }
const rep = { root, date: new Date().toISOString(), nfiles: rows.length, files: rows, loadTests: load, globalNameCollisions: collisions };
fs.writeFileSync(out, JSON.stringify(rep, null, 1)); console.log('Inventaire : ' + rows.length + ' fichiers → ' + out);
console.log('Encodages non UTF-8 :', rows.filter(r => !/^UTF-8\/ASCII/.test(r.encoding)).map(r => r.file + ' (' + r.encoding + ')').join(', ') || 'aucun');
console.log('Fichiers V2.2 :', rows.filter(r => r.v22).map(r => r.file + ' = ' + r.v22).join(' ; ') || 'aucun fichier V2.2 reconnu par nom');
console.log('Chargement Node :', JSON.stringify(load)); console.log('Collisions de noms globaux entre fichiers :', Object.keys(collisions).join(', ') || 'aucune');
