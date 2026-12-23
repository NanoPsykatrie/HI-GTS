'use strict';
/* Petit harnais commun : ok(cond,msg) ; fin() renvoie le code de sortie. Sortie « ok / ÉCHEC » comme les tests V2. */
let n = 0, fail = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('ÉCHEC  ' + m); } else console.log('ok     ' + m); };
const eq = (a, b, m) => { const A = JSON.stringify(a), B = JSON.stringify(b); ok(A === B, m + (A === B ? '' : '  [obtenu ' + A.slice(0, 120) + ' ≠ attendu ' + B.slice(0, 120) + ']')); };
const throws = (f, m) => { let t = false; try { f(); } catch (e) { t = true; } ok(t, m); };
const fin = () => { console.log(fail ? fail + ' échec(s) sur ' + n : 'tout est vert (' + n + ')'); process.exit(fail ? 1 : 0); };
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
/* t apparié : moyenne des différences / (écart-type / √n) */
const tPaired = (a, b) => { const d = a.map((x, i) => x - b[i]); const s = sd(d) * Math.sqrt(d.length / (d.length - 1)); return s === 0 ? 0 : mean(d) / (s / Math.sqrt(d.length)); };
module.exports = { ok, eq, throws, fin, mean, sd, tPaired };
