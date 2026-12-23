#!/usr/bin/env node
'use strict';
/* Contrôle de MUTATION : `node tools/mutation-check.js`
   Pour chaque « mutant » (une régression volontaire dans src/v3/), on copie le projet dans un dossier temporaire, on applique la mutation
   et on relance les tests V3. Un mutant doit être TUÉ (au moins un test échoue). Un mutant qui survit révèle un test trop faible.
   Ce script ne modifie jamais le dépôt. */
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
const MUTANTS = [
  ['relations.js', 'tolérance inversée (strength ignorée)', 'Math.floor((1 - strength) * n + EPS)', '0'],
  ['relations.js', 'avoid : violation jamais comptée', "if (rel.type === 'avoid') { if (f) { n++; if (t) viol.push(p); } }", "if (rel.type === 'avoid') { if (f) { n++; } }"],
  ['relations.js', 'réparation : ancres non protégées', "if (protect.has(i) || required(i)) return false;", "if (required(i)) return false;"],
  ['relations.js', 'réparation : budget ignoré', "if (budget <= 0) break;\n          const ev", "const ev"],
  ['relations.js', 'pondération avoid supprimée', "w[i] *= (1 - .9 * rel.strength);", "w[i] *= 1;"],
  ['compose.js', 'Lock ignoré en composition globale', "const t = byId[role]; if (!t || t.lock) return;\n      const len = G.len[role];", "const t = byId[role]; if (!t) return;\n      const len = G.len[role];"],
  ['compose.js', 'compose écrit dans S (impureté)', "const notes = [];", "const notes = []; S.gen = (S.gen|0) + 1;"],
  ['compose.js', 'Mute exclu du contexte', "G.roles.forEach(k => { if (k !== role && byId[k]) ctx[k] = copy(byId[k]); });", "G.roles.forEach(k => { if (k !== role && byId[k] && !byId[k].mute) ctx[k] = copy(byId[k]); });"],
  ['compose.js', 'graine V2 pour pistes hors grammaire décalée', "V.trackRng(S, t, salt)", "V.trackRng(S, t, salt + 1)"],
  ['core3.js', 'graine V3 identique pour tous les rôles', "'v3/' + role", "'v3/'"],
  ['serialize.js', 'DNA perdu à la relecture', "r.state.dna = GTS3.dna.sanitize(dna, notes);", "r.state.dna = GTS3.dna.sanitize(undefined, notes);"],
  ['serialize.js', 'export V2 garde le DNA', "delete o.genVersion; delete o.dna; delete o.v3;", "delete o.genVersion; delete o.v3;"],
  ['grammar-hardtek.js', 'kick sans ancre sur le temps 4', "step(s, pos, (k === 0 ? 118 : 110) + rint(r, -3, 4));", "if (k !== 1) step(s, pos, (k === 0 ? 118 : 110) + rint(r, -3, 4));"],
  ['grammar-hardtek.js', 'hat ignore les poids (pas de coordination)', "const b = i % 4, u = r(), vv = r(), wi = w ? w[i] : 1;", "const b = i % 4, u = r(), vv = r(), wi = 1;"],
  ['transport.js', 'horloge : 5 impulsions par pas au lieu de 6', 'PPQN = 24, PPS = 6;', 'PPQN = 24, PPS = 5;'],
  ['transport.js', 'tempo estimé avec 12 ppqn', '(good.reduce((a, b) => a + b, 0) / good.length) * PPQN', '(good.reduce((a, b) => a + b, 0) / good.length) * 12'],
  ['transport.js', 'esclave ignore followTransport', "if (!this.followTransport) { this.ignored++; return; }", ""],
  ['transport.js', 'maître traite l\'horloge entrante (boucle possible)', "if (this.mode !== 'slave') { this.ignoredRealtime++; return; }", "if (this.mode === 'internal') { this.ignoredRealtime++; return; }"],
  ['transport.js', 'perte d\'horloge jamais détectée', "if (now - this.last > this.lossMs)", "if (false)"],
  ['transport.js', 'Stop du maître n\'annule pas les impulsions en attente', "this.q.cancel(m => m.meta && m.meta.k === 'clock' && this.ports.includes(m.port));", ""],
  ['transport.js', 'esclave renvoie l\'horloge (Thru) : sorties conservées', "if (mode !== 'master') this.master.setPorts([]);", ""],
  ['cc.js', 'inversion ignorée', "if (m.invert) x = 1 - x;", ""],
  ['cc.js', 'automation renvoyée à chaque pas', "if (last.get(m.id) === v) return;", ""],
  ['cc.js', 'canal de la piste ignoré', "if (m.target.type === 'track') { const t = S.tracks.find(x => x.id === m.target.id); return t ? V.clamp(t.ch | 0, 1, 16) : 1; }", "if (m.target.type === 'track') return 1;"],
  ['midi3.js', 'port absent : repli sur un autre port', "if (!p) { this.stats.missing++; continue; }", "if (!p) { this.stats.missing++; const alt = this.ports.values().next().value; if (alt) alt.send(m.bytes, m.ts); continue; }"],
  ['midi3.js', 'doublons non filtrés', "if (!isRealtime(m.bytes) && seen.has(key))", "if (false)"],
  ['midi3.js', 'capacité horloge ignorée', "if (isRealtime(m.bytes) && !((m.bytes[0] === 0xF8 && c.clock) || (m.bytes[0] !== 0xF8 && c.transport))) { this.stats.blocked++; continue; }", ""],
  ['midi3.js', 'stopAll sans CC123', "if (p && (p.caps || {}).cc !== false) for (let c = 0; c < 16; c++) send(p, [0xB0 | c, 123, 0], lastTs); });", "});"],
  /* ajoutés par le contre-audit */
  ['midi3.js', 'stopAll : Note-Off immédiat malgré un Note-On futur (note bloquée)', "fut = l.on > now ? l.on : undefined;", "fut = undefined;"],
  ['midi3.js', 'pump(filtre) ignoré', "((!pred || pred(m)) && m.ts <= lim ? due : rest).push(m);", "(m.ts <= lim ? due : rest).push(m);"],
  ['dna.js', 'grammaire héritée acceptée (__proto__)', "own(GTS3.grammars, o.grammar) ? o.grammar : null", "GTS3.grammars[o.grammar] ? o.grammar : null"],
  ['relations.js', 'portée héritée acceptée (__proto__)', "!Object.prototype.hasOwnProperty.call(G.positions, scope) ||", "!G.positions[scope] ||"],
  ['compose.js', 'longueur écrasée sans signalement', "if (t.len !== len && t.len !== 16) notes.push", "if (false) notes.push"],
  ['midi3.js', 'avance de l\'esclave : défaut faux', ": V.clamp(Math.round(+sy.leadMs), 0, 100),", ": V.clamp(Math.round(+sy.leadMs), 0, 1000),"],
  /* dev.3 : SPP, réalignement, horloge à l'arrêt, reprise sans fausse perte */
  ['transport.js', 'SPP : octet de poids fort ignoré', "const pos = (bytes[2] << 7) | bytes[1];", "const pos = bytes[1];"],
  ['transport.js', 'réalignement : impulsions manquantes non ajoutées', "this.pulse += missed;", "this.pulse += 0;"],
  ['transport.js', 'horloge à l\'arrêt émise même si l\'option est décochée', "if (this.running || !this.clockWhenStopped) return 0;", "if (this.running) return 0;"],
  ['transport.js', 'Start/Continue : ancienne impulsion gardée (fausse perte)', "if (s !== STOP) { this.last = null; this.iv = []; }", ""],
];
let survived = 0;
const tests = ['test-v3-unit.js', 'test-v3-compat.js', 'test-portabilite.js', 'test-v3-transport.js', 'test-v3-cc.js', 'test-v3-musical.js', 'test-v3-audit.js', 'test-v3-midi-limites.js'];
MUTANTS.forEach(([file, name, from, to], k) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gts3mut-'));
  cp.execSync('cp -r ' + JSON.stringify(path.join(ROOT, 'src')) + ' ' + JSON.stringify(path.join(ROOT, 'tests')) + ' ' + JSON.stringify(path.join(ROOT, 'dist')) + ' ' + dir);
  const f = path.join(dir, 'src/v3', file); const src = fs.readFileSync(f, 'utf8');
  if (!src.includes(from)) { console.log('ERREUR mutant ' + (k + 1) + ' : motif introuvable dans ' + file); survived++; return; }
  fs.writeFileSync(f, src.replace(from, to));
  let killedBy = null;
  for (const t of tests) { try { cp.execSync('node ' + path.join(dir, 'tests/v3', t), { stdio: 'pipe' }); } catch (e) { killedBy = t; break; } }
  console.log((killedBy ? 'tué     ' : 'SURVIT  ') + String(k + 1).padStart(2) + ' ' + file.padEnd(20) + name + (killedBy ? '  ← ' + killedBy : ''));
  if (!killedBy) survived++;
  cp.execSync('rm -rf ' + dir);
});
console.log(survived ? survived + ' mutant(s) survivant(s) : tests à renforcer' : 'tous les ' + MUTANTS.length + ' mutants sont tués');
process.exit(survived ? 1 : 0);
