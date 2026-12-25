'use strict';
/* Harnais minimal des tests POLYSYNTH : charge les modules dans un contexte vm sans DOM/Web Audio,
   affiche ok/ÉCHEC et retourne un code de sortie non nul si un test échoue. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '../..');
const SRC = ['src/v3/polysynth-params.js', 'src/v3/polysynth-dsp.js'];

function loadPoly() {
  const sandbox = { GTS3: {} };
  const ctx = vm.createContext(sandbox);
  for (const f of SRC) {
    const code = fs.readFileSync(path.join(ROOT, f), 'utf8');
    vm.runInContext(code, ctx, { filename: f });
  }
  return sandbox.GTS3;
}

function createSuite(title) {
  let pass = 0, fail = 0;
  const fmt = v => {
    if (typeof v === 'number') return Number.isNaN(v) ? 'NaN' : (Object.is(v, -0) ? '-0' : String(v));
    if (typeof v === 'string') return JSON.stringify(v);
    try { return JSON.stringify(v); } catch (e) { return String(v); }
  };
  const ok = (cond, msg, detail) => {
    if (cond) { pass++; console.log('ok     ' + msg); }
    else { fail++; console.log('ÉCHEC  ' + msg + (detail === undefined ? '' : ' — ' + detail)); }
    return !!cond;
  };
  const eq = (actual, expected, msg) => ok(Object.is(actual, expected), msg, 'obtenu ' + fmt(actual) + ' ≠ attendu ' + fmt(expected));
  const near = (actual, expected, tol, msg) => {
    const good = typeof actual === 'number' && Number.isFinite(actual) && Math.abs(actual - expected) <= tol;
    return ok(good, msg, 'obtenu ' + fmt(actual) + ', attendu ' + fmt(expected) + ' ± ' + fmt(tol) + ' (écart ' + (Number.isFinite(actual) ? fmt(Number(actual - expected)) : '∞/NaN') + ')');
  };
  const deepEq = (actual, expected, msg) => {
    let A, B; try { A = JSON.stringify(actual); B = JSON.stringify(expected); } catch (e) { A = B = null; }
    return ok(A !== null && A === B, msg, 'obtenu ' + fmt(actual) + ' ≠ attendu ' + fmt(expected));
  };
  const noThrow = (fn, msg) => {
    try { const v = fn(); return ok(true, msg, 'retour ' + fmt(v)); }
    catch (e) { return ok(false, msg, 'exception levée : ' + (e && e.message)); }
  };
  const finish = () => {
    console.log(fail ? (title + ' : ' + fail + ' échec(s) sur ' + (pass + fail)) : (title + ' : tout est vert (' + pass + ')'));
    process.exit(fail ? 1 : 0);
  };
  return { ok, eq, near, deepEq, noThrow, finish, get pass() { return pass; }, get fail() { return fail; } };
}

module.exports = { loadPoly, createSuite, ROOT };
