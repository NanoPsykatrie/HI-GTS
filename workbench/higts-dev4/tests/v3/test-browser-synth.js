#!/usr/bin/env node
'use strict';
/* NB : dans un événement du séquenceur, `dur` est en PAS (comme audio.js : durée = dur × durée d'un pas ; ici 1 pas = 0,125 s). dur:8 = 1 s.
   GTS 3.0.0-dev.3 — mesures du synthé interne par RENDU HORS-LIGNE (OfflineAudioContext dans Chromium headless).
   Ce que ça démontre : hauteurs, enveloppes, crête, absence de composante continue, glissé sans re-déclenchement, choke du charleston, déterminisme.
   Ce que ça NE démontre PAS : que le son est « bon ». Aucune écoute n'a eu lieu (niveau S/mesure, pas L). */
const fs = require('fs'), path = require('path');
const { ok, fin } = require('./h.js');
let chromium; try { chromium = require('playwright').chromium; } catch (e) { console.log('SAUTÉ  Playwright indisponible'); process.exit(0); }
const ROOT = path.join(__dirname, '../..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const FILES = ['src/engine.js', 'src/styles.js', 'src/v3/core3.js', 'src/v3/dna.js', 'src/v3/relations.js', 'src/v3/grammars.js', 'src/v3/grammar-hardtek.js', 'src/v3/compose.js', 'src/v3/cc.js', 'src/v3/midi3.js', 'src/v3/transport.js', 'src/v3/serialize.js', 'src/v3/ports.js', 'src/synth3.js'];
const SR = 44100;
const rms = (x, a, b) => { a = Math.floor(a * SR); b = Math.floor(b * SR); let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, b - a)); };
const peak = x => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
function f0(x, a, b, fmin, fmax) {              // hauteur par autocorrélation normalisée + interpolation parabolique
  a = Math.floor(a * SR); b = Math.floor(b * SR); const lo = Math.floor(SR / fmax), hi = Math.floor(SR / fmin); let best = -1, bl = lo; const r = [];
  for (let L = lo - 1; L <= hi + 1; L++) { let s = 0, e1 = 0, e2 = 0; for (let i = a; i < b - hi - 2; i++) { s += x[i] * x[i + L]; e1 += x[i] * x[i]; e2 += x[i + L] * x[i + L]; } r[L] = s / Math.sqrt(e1 * e2 + 1e-12); }
  for (let L = lo; L <= hi; L++) if (r[L] > best && r[L] >= r[L - 1] && r[L] >= r[L + 1]) { best = r[L]; bl = L; }
  { let bi = -1; for (let L = lo; L <= hi; L++) if (r[L] >= r[L - 1] && r[L] >= r[L + 1] && r[L] >= .92 * best) { bi = L; break; } if (bi > 0) bl = bi; }   // garde contre l'erreur d'octave : on prend le PLUS PETIT retard dont la corrélation est ≥ 92 % du meilleur (un vrai 25 Hz n'a pas de pic à la demi-période)
  const y0 = r[bl - 1], y1 = r[bl], y2 = r[bl + 1], d = (y0 - y2) / (2 * (y0 - 2 * y1 + y2) || 1); return SR / (bl + d);
}
const hfRatio = (x, a, b) => { a = Math.floor(a * SR); b = Math.floor(b * SR); let hp = 0, tot = 1e-12; for (let i = a + 1; i < b; i++) { const d = x[i] - x[i - 1]; hp += d * d; tot += x[i] * x[i]; } return hp / tot; };
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage(), errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.setContent('<html><body></body></html>');
  await page.addScriptTag({ content: FILES.map(R).join('\n') });
  await page.evaluate(`window.RND = async (code, secs, params) => { const oac = new OfflineAudioContext(2, Math.ceil(${SR} * secs), ${SR}); const eng = GTS3.synth.create(oac, { params }); eng.out.connect(oac.destination); new Function('e', 'oac', 'hz', code)(eng, oac, GTS3.synth.hz); const b = await oac.startRendering(); return Array.from(b.getChannelData(0)); };`);
  const rnd = (code, secs, params) => page.evaluate(([c, s, p]) => window.RND(c, s, p), [code, secs, params || null]);
  const nan = x => x.some(v => !Number.isFinite(v));

  console.log('== Kick');
  let k = await rnd(`e.trigger({id:'kick',vel:110,dur:1},.05,.125)`, 1.4);
  ok(!nan(k) && peak(k) > .2 && peak(k) <= 1, 'kick : crête ' + peak(k).toFixed(3) + ' dans ]0,2 ; 1]');
  const kf = f0(k, .30, .38, 25, 120); ok(Math.abs(kf - 50) < 3, 'kick : fondamentale de la queue ' + kf.toFixed(1) + ' Hz ≈ accord 50 Hz');
  const kfe = f0(k, .052, .066, 60, 400); ok(kfe > 90, 'kick : balayage de hauteur au départ (' + kfe.toFixed(0) + ' Hz > 90 Hz)');
  ok(rms(k, .75, .85) < .06 * rms(k, .06, .16), 'kick : décroissance (RMS à 0,8 s < 6 % de celui du début)');
  ok(Math.abs(k.reduce((a, b) => a + b, 0) / k.length) < .01, 'kick : composante continue négligeable');
  const kt = await rnd(`e.trigger({id:'kick',vel:110,dur:1},.05,.125)`, 1.4, { 'kick.tune': 40 }); ok(Math.abs(f0(kt, .30, .38, 25, 120) - 40) < 3, 'kick : le paramètre Accord est suivi (40 Hz)');
  const kd = await rnd(`e.trigger({id:'kick',vel:110,dur:1},.05,.125)`, 1.4, { 'kick.decay': .15 }); ok(rms(kd, .35, .45) < .25 * rms(k, .35, .45), 'kick : le paramètre Decay raccourcit la queue');

  console.log('== Clap / Hat / Perc');
  const cl = await rnd(`e.trigger({id:'clap',vel:110,dur:1},.05,.125)`, .8);
  ok(!nan(cl) && peak(cl) > .1 && peak(cl) <= 1 && rms(cl, .5, .7) < .1 * rms(cl, .05, .15), 'clap : crête ' + peak(cl).toFixed(3) + ', queue décroissante');
  const env = (x, a, b, w) => { const o = []; for (let t = a; t < b; t += w) o.push(rms(x, t, t + w)); return o; };
  const ce = env(cl, .05, .1, .002), cpk = ce.filter((v, i) => i > 0 && i < ce.length - 1 && v > ce[i - 1] && v >= ce[i + 1] && v > .5 * Math.max(...ce)).length;
  ok(cpk >= 3, 'clap : ' + cpk + ' rafales distinctes dans les 50 premières ms (≥ 3)');
  const DRY = { 'hat.rev': 0, 'hat.dly': 0 };
  const hc = await rnd(`e.trigger({id:'hat',vel:110,n:0,dur:.5},.05,.125)`, .6, DRY), ho = await rnd(`e.trigger({id:'hat',vel:110,n:1,dur:.5},.05,.125)`, .9, DRY);
  ok(!nan(hc) && !nan(ho) && rms(ho, .2, .3) > 5 * rms(hc, .2, .3), 'hat : l\'ouvert dure nettement plus que le fermé (RMS à 0,2 s : ' + rms(ho, .2, .3).toFixed(4) + ' vs ' + rms(hc, .2, .3).toFixed(5) + ')');
  ok(hfRatio(hc, .05, .1) > .5, 'hat : spectre aigu (la différence première porte ' + (100 * hfRatio(hc, .05, .1)).toFixed(0) + ' % de l\'énergie)');
  const chk = await rnd(`e.trigger({id:'hat',vel:110,n:1,dur:.5},.05,.125); e.trigger({id:'hat',vel:60,n:0,dur:.5},.2,.125)`, .9, DRY);
  ok(rms(chk, .3, .5) < .15 * rms(ho, .3, .5), 'hat : un fermé COUPE l\'ouvert (choke) : RMS 0,3–0,5 s = ' + (100 * rms(chk, .3, .5) / rms(ho, .3, .5)).toFixed(1) + ' % de l\'ouvert libre');
  const pe = await rnd(`e.trigger({id:'perc',vel:110,n:1,dur:.5},.05,.125); e.trigger({id:'perc',vel:110,n:0,dur:.5},.6,.125)`, 1.1);
  ok(!nan(pe) && rms(pe, .05, .2) > .02 && rms(pe, .6, .7) > .01 && peak(pe) <= 1, 'perc : toms et rim audibles et bornés');

  console.log('== Acid');
  const A = (extra, secs, p) => rnd(extra, secs, Object.assign({ 'acid.res': .3, 'acid.dly': 0, 'acid.rev': 0 }, p || {}));   // voix SÈCHE : l'écho de la note précédente (retour delay 0,8 par défaut) recouvrirait la queue de la note mesurée
  const a1 = await A(`e.trigger({id:'acid',vel:100,note:45,acc:false,slideIn:false,dur:4},.05,.125)`, .8);
  ok(!nan(a1) && peak(a1) > .05 && peak(a1) <= 1, 'acid : note jouée, crête ' + peak(a1).toFixed(3));
  const af = f0(a1, .2, .45, 60, 400); ok(Math.abs(af / 110 - 1) < .01, 'acid : la hauteur est celle de la note (' + af.toFixed(2) + ' Hz pour La2 = 110 Hz)');
  ok(hfRatio(a1, .06, .12) > 1.4 * hfRatio(a1, .5, .6), 'acid : le filtre se referme (aigus du début ' + hfRatio(a1, .06, .12).toFixed(4) + ' > 1,4 × ceux de la fin ' + hfRatio(a1, .5, .6).toFixed(4) + ')');
  const a2 = await A(`e.trigger({id:'acid',vel:100,note:45,acc:true,slideIn:false,dur:4},.05,.125)`, .8);
  ok(rms(a2, .06, .3) > 1.2 * rms(a1, .06, .3), 'acid : l\'accent est plus fort (×' + (rms(a2, .06, .3) / rms(a1, .06, .3)).toFixed(2) + ')');
  const aw0 = await A(`e.trigger({id:'acid',vel:100,note:45,dur:4},.05,.125)`, .5, { 'acid.wave': 0 }), aw1 = await A(`e.trigger({id:'acid',vel:100,note:45,dur:4},.05,.125)`, .5, { 'acid.wave': 1 });
  ok(Math.abs(aw0.length - aw1.length) === 0 && rms(aw0, .1, .4) !== rms(aw1, .1, .4), 'acid : la forme d\'onde change le timbre');
  const slide = `e.trigger({id:'acid',vel:100,note:45,dur:2},.05,.125); e.trigger({id:'acid',vel:100,note:52,slideIn:true,dur:2},.30,.125)`;
  const sl = await A(slide, .9, { 'acid.slide': 70 }), ns = await A(`e.trigger({id:'acid',vel:100,note:45,dur:1},.05,.125); e.trigger({id:'acid',vel:100,note:52,slideIn:false,dur:2},.30,.125)`, .9, { 'acid.slide': 70 });
  const fBefore = f0(sl, .2, .29, 60, 400), fAfter = f0(sl, .5, .7, 60, 400);
  ok(Math.abs(fBefore / 110 - 1) < .02 && Math.abs(fAfter / 164.81 - 1) < .02, 'acid slide : ' + fBefore.toFixed(1) + ' Hz → ' + fAfter.toFixed(1) + ' Hz (110 → 164,8)');
  const midHz = f0(sl, .305, .345, 90, 300); ok(midHz > 111 && midHz < 164, 'acid slide : pendant le glissé la hauteur est intermédiaire (' + midHz.toFixed(1) + ' Hz) : portamento, pas un saut');
  const minE = x => Math.min(...env(x, .29, .33, .004)), refE = rms(sl, .2, .29);
  ok(minE(sl) > .55 * refE, 'acid slide : pas de re-déclenchement d\'enveloppe (creux d\'amplitude minimal = ' + (100 * minE(sl) / refE).toFixed(0) + ' % du niveau tenu)');
  ok(minE(ns) < .35 * rms(ns, .2, .29), 'acid sans slide : l\'enveloppe est bien re-déclenchée (creux ' + (100 * minE(ns) / rms(ns, .2, .29)).toFixed(0) + ' % du niveau)');
  const hi = await A(`e.trigger({id:'acid',vel:127,note:57,acc:true,dur:4},.05,.125)`, .8, { 'acid.res': 1, 'acid.drive': 1, 'acid.envmod': 1, 'acid.cut': 1, 'master.sat': 1, 'acid.level': 1.25 });
  ok(!nan(hi) && peak(hi) <= 1 && Math.abs(hi.reduce((a, b) => a + b, 0) / hi.length) < .03, 'acid : réglages extrêmes (résonance, drive, env mod, saturation à fond) : crête ' + peak(hi).toFixed(3) + ' ≤ 1, continu résiduel < 0,03 (écrêtage d\'un signal asymétrique : ' + (hi.reduce((a, b) => a + b, 0) / hi.length).toFixed(3) + '), pas de NaN');

  console.log('== Lead');
  const LD = { 'lead.sub': 0, 'lead.dly': 0, 'lead.rev': 0 };
  const LQ = Object.assign({ 'lead.level': .12 }, LD);               // niveau bas : on compare des sommes de voix SOUS le seuil du compresseur
  const ld = await rnd(`e.trigger({id:'lead',vel:100,note:57,dur:8},.05,.125)`, 2.2, LD);
  ok(!nan(ld) && peak(ld) > .03 && peak(ld) <= 1, 'lead : crête ' + peak(ld).toFixed(3));
  const lf = f0(ld, .25, .6, 100, 600); ok(Math.abs(lf / 220 - 1) < .015, 'lead : hauteur ' + lf.toFixed(1) + ' Hz pour La3 = 220 Hz');
  ok(rms(ld, 1.9, 2.1) < .01 * rms(ld, .3, .6) + 1e-6, 'lead : le release se termine (RMS à 2 s < 1 % du tenu)');
  const ch = await rnd(`[57,61,64].forEach(n=>e.trigger({id:'lead',vel:100,note:n,dur:8},.05,.125))`, 1.2, LQ);
  const l1q = await rnd(`e.trigger({id:'lead',vel:100,note:57,dur:8},.05,.125)`, 1.2, LQ);
  ok(!nan(ch) && peak(ch) <= 1 && rms(ch, .2, .5) > 1.3 * rms(l1q, .2, .5), 'lead : accord de 3 notes (rms ' + rms(ch, .2, .5).toFixed(5) + ' vs seule ' + rms(l1q, .2, .5).toFixed(5) + ', crête ' + peak(ch).toFixed(3) + ') : RMS ×' + (rms(ch, .2, .5) / rms(l1q, .2, .5)).toFixed(2) + ' par rapport à une note seule, à niveau bas');

  console.log('== Mix extrême, déterminisme, MIDI');
  const big = `const ids=['kick','clap','hat','perc','acid','lead'];for(let i=0;i<64;i++){const t=.05+i*.125/2;ids.forEach((id,j)=>e.trigger({id,vel:127,note:36+((i*7+j*5)%30),acc:i%3==0,slideIn:i%4==1,n:i%4,dur:1.5},t,.125/2));}`;
  const mx = Object.fromEntries(['kick', 'clap', 'hat', 'perc', 'acid', 'lead'].flatMap(g => [[g + '.level', 1.25], [g + '.dly', 1], [g + '.rev', 1]]).concat([['master.vol', 1.2], ['master.sat', 1], ['fx.dfb', .9]]));
  const m1 = await rnd(big, 6, mx), m2 = await rnd(big, 6, mx);
  ok(!nan(m1) && peak(m1) <= 1 + 1e-6, 'mélange extrême (6 voix × 64 pas, tout à fond, feedback 0,9) : crête ' + peak(m1).toFixed(4) + ' ≤ 1, aucun NaN');
  const nf = { 'fx.dfb': 0 };
  const n1 = await rnd(big, 4, nf), n2 = await rnd(big, 4, nf); let dmax = 0; n1.forEach((v, i) => { dmax = Math.max(dmax, Math.abs(v - n2[i])); });
  ok(dmax < 5e-3, 'reproductibilité : deux rendus du même mélange (6 voix, vélocité 127, SANS feedback de delay) diffèrent d\'au plus ' + dmax.toExponential(1) + ' (< 5e-3, −46 dB) ; le code n\'a aucun aléa (bruit et reverb à graine fixe)');
  /* AVEC feedback : Chromium traite les boucles de delay avec un ordre de calcul variable d'un rendu à l'autre (constaté sur un graphe minimal SANS code GTS :
     écart max ≈ 0,1–0,4 sur les échantillons, 1er écho à la même position, énergie ±0,6 %). Constat d'environnement, pas un aléa de GTS ; on borne donc l'énergie, pas l'échantillon. */
  const w1 = await rnd(big, 4), w2 = await rnd(big, 4); const er = x => Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length);
  ok(Math.abs(er(w1) / er(w2) - 1) < .02, 'mélange AVEC feedback de delay : deux rendus ont la même énergie à ' + (100 * Math.abs(er(w1) / er(w2) - 1)).toFixed(2) + ' % près (échantillons non comparés : ordre de calcul des boucles de Chromium variable, voir docs/26)');
  const d1 = await rnd(`e.trigger({id:'kick',vel:110,dur:1},.05,.125);e.trigger({id:'acid',vel:110,note:50,dur:1},.05,.125)`, 1.5, { 'acid.dly': 0, 'acid.rev': 0 }), d2 = await rnd(`e.trigger({id:'kick',vel:110,dur:1},.05,.125);e.trigger({id:'acid',vel:110,note:50,dur:1},.05,.125)`, 1.5, { 'acid.dly': 0, 'acid.rev': 0 });
  ok(d1.every((v, i) => Math.abs(v - d2[i]) < 1e-5), 'reproductibilité : deux rendus de voix sèches diffèrent de moins de 1e-5 (−100 dB)');
  const live = await rnd(`e.noteOn('acid',45,90,.1); e.noteOn('acid',52,90,.4); e.noteOff('acid',52,.7); e.noteOff('acid',45,1.0)`, 1.6, { 'acid.res': .3, 'acid.dly': 0, 'acid.rev': 0 });
  ok(Math.abs(f0(live, .25, .38, 60, 400) / 110 - 1) < .02 && Math.abs(f0(live, .6, .68, 60, 400) / 164.81 - 1) < .03 && Math.abs(f0(live, .85, .98, 60, 400) / 110 - 1) < .03, 'instrument acid : 45 puis 52 tenue (glissé) ; relâcher 52 reprend 45 tenue ; relâcher 45 coupe');
  ok(rms(live, 1.3, 1.55) < .02 * rms(live, .2, .38) + 1e-6, 'instrument acid : silence après le dernier Note-Off');
  const bend = await rnd(`e.noteOn('acid',45,90,.05); e.pitchBend('acid',2,.3)`, .8, { 'acid.res': .3 });
  ok(Math.abs(f0(bend, .5, .75, 60, 400) / (110 * Math.pow(2, 2 / 12)) - 1) < .02, 'pitch bend +2 demi-tons : ' + f0(bend, .5, .75, 60, 400).toFixed(1) + ' Hz (123,5 attendu)');
  const dr = await rnd(`[36,38,42,46,37,41,43,45].forEach((n,i)=>e.noteOn('drums',n,100,.05+i*.2)); e.noteOn('drums',99,100,.0)`, 2);
  ok(!nan(dr) && rms(dr, .05, .15) > .02 && rms(dr, .25, .35) > .01 && peak(dr) <= 1, 'instrument batterie : notes GM 36/38/42/46/37/41/43/45 jouent');
  const ccs = await page.evaluate(() => { const oac = new OfflineAudioContext(2, 4410, 44100), e = GTS3.synth.create(oac); const r = []; r.push(e.cc('acid', 74, 127), e.P['acid.cut']); r.push(e.cc('acid', 71, 0), e.P['acid.res']); r.push(e.cc('lead', 74, 64), +e.P['lead.cut'].toFixed(2)); r.push(e.cc('acid', 55, 10), e.cc('drums', 7, 127), e.P['master.vol'] > 1.19, e.setParam('nope', 1), e.setParam('acid.cut', NaN)); return r; });
  ok(ccs[0] === true && ccs[1] === 1 && ccs[2] === true && ccs[3] === 0 && ccs[4] === true && Math.abs(ccs[5] - .5) < .01 && ccs[6] === false && ccs[7] === true && ccs[8] === true && ccs[9] === false && ccs[10] === false, 'CC → paramètre : CC74 acid = cutoff (127 → 1), CC71 = résonance (0 → 0), CC74 lead 64 ≈ 0,5 ; CC7 sur la batterie = volume master ; CC inconnu / paramètre inconnu / NaN refusés');
  ok(errs.length === 0, 'aucune erreur JS dans la page de test' + (errs.length ? ' : ' + errs[0] : ''));

  /* ===== dev.3 correctif : les COMMANDES doivent avoir un effet AUDIBLE sur la sortie (un potard qui bouge ne prouve pas que le paramètre atteint le son) ===== */
  console.log('== Commandes audibles : cutoff, résonance, delay du lead, volume master, changements EN COURS de note');
  const hpE = (x, a, b, fc) => { const w = 2 * Math.PI * fc / SR, c = Math.cos(w), al = Math.sin(w) / (2 * .7071), b0 = (1 + c) / 2, b1 = -(1 + c), b2 = b0, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al; let x1 = 0, x2 = 0, y1 = 0, y2 = 0, e = 0;
    for (let i = Math.floor(a * SR); i < Math.floor(b * SR); i++) { const y = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = y; e += y * y; } return e; };
  const dB = v => 10 * Math.log10(v + 1e-18);
  const dry = { 'acid.dly': 0, 'acid.rev': 0 };
  const acidSeq = `for(let i=0;i<8;i++) e.trigger({id:'acid',vel:100,note:[45,45,57,45,48,45,52,45][i],acc:i%4==2,slideIn:i%3==1,dur:1},.05+i*.125,.125)`;
  const bright = async cut => dB(hpE(await rnd(acidSeq, 1.2, Object.assign({ 'acid.cut': cut }, dry)), .1, 1.0, 4000));
  const b10 = await bright(.1), b50 = await bright(.5), b90 = await bright(.9);
  ok(b50 - b10 > 6 && b90 - b50 > 3, 'acid : le cutoff est AUDIBLE avec l\'env mod par défaut — énergie > 4 kHz : ' + b10.toFixed(1) + ' → ' + b50.toFixed(1) + ' → ' + b90.toFixed(1) + ' dB (cutoff 0,1 → 0,5 → 0,9 ; dev.2/dev.3 initial : écart ≈ 0 dB)');
  const bres = async r => dB(hpE(await rnd(acidSeq, 1.2, Object.assign({ 'acid.res': r }, dry)), .1, 1.0, 1000));
  const r0 = await bres(0), r6 = await bres(.6), r10 = await bres(1);
  ok(r6 - r0 > 3 && r10 - r6 > 1, 'acid : la résonance est audible — énergie > 1 kHz : ' + r0.toFixed(1) + ' → ' + r6.toFixed(1) + ' → ' + r10.toFixed(1) + ' dB (résonance 0 → 0,6 → 1)');
  const tail = async d => { const x = await rnd(`e.trigger({id:'lead',vel:100,note:57,dur:2},.05,.125)`, 2.4, { 'lead.dly': d, 'lead.rev': 0, 'lead.sub': 0 }); return rms(x, .62, 1.6); };
  const t0 = await tail(0), t4 = await tail(.4);
  ok(t4 > 8 * t0 && t4 > .005, 'lead : l\'envoi delay est audible — RMS des échos (0,62–1,6 s après une note de 0,25 s) : ' + t0.toExponential(1) + ' (envoi 0) → ' + t4.toExponential(1) + ' (envoi 0,4 = défaut)');
  const dfl = await rnd(`e.trigger({id:'lead',vel:100,note:57,dur:2},.05,.125)`, 2.4, { 'lead.rev': 0, 'lead.sub': 0 });
  ok(rms(dfl, .62, 1.6) > .005, 'lead : au réglage d\'usine, l\'écho est audible sans toucher aux potards (RMS ' + rms(dfl, .62, 1.6).toExponential(1) + ')');
  const mixPat = `const T=(id,t,o)=>e.trigger(Object.assign({id,vel:90,dur:1},o||{}),t,.125);for(let i=0;i<16;i++){const t=.05+i*.125;if(i%4==0)T('kick',t,{vel:105});if(i%8==4)T('clap',t);if(i%2==0)T('hat',t,{n:i%8==6?1:0,vel:i%4?60:80});if(i%4!=3)T('acid',t,{note:[45,45,57,45,48,45,52,45][i%8],vel:80,acc:i%4==2,slideIn:i%3==1});if(i%8==0)T('lead',t,{note:[57,60][i/8|0],vel:70,dur:6});}`;
  const mv = async v => { const x = await rnd(mixPat, 2.4, { 'master.vol': v }); return rms(x, .3, 2.0); };
  const m4 = await mv(.4), m8 = await mv(.8), m12 = await mv(1.2);
  ok(Math.abs(m8 / m4 / 2 - 1) < .2 && m12 / m8 > 1.3, 'master : le volume est audible sur TOUTE la course — RMS ' + m4.toFixed(3) + ' (0,4) → ' + m8.toFixed(3) + ' (0,8) → ' + m12.toFixed(3) + ' (1,2) : ×' + (m8 / m4).toFixed(2) + ' puis ×' + (m12 / m8).toFixed(2) + ' (attendu ≈ ×2 puis ×1,5 ; dev.3 initial : ×1,2 au-delà de 0,8, limiteur saturé)');
  const mixX = await rnd(mixPat, 2.4);
  ok(rms(mixX, .3, 2.0) > .08 && rms(mixX, .3, 2.0) < .3 && peak(mixX) < .92, 'mélange par défaut : niveau RMS ' + rms(mixX, .3, 2.0).toFixed(3) + ' (0,08–0,30), crête ' + peak(mixX).toFixed(3) + ' < 0,92 : de la marge avant le limiteur (mesure en direct dans la vraie page avant correctif : RMS 0,38 / crête 0,94, compression moyenne 5,2 dB + écrêtage)');
  /* changement EN COURS de note (OfflineAudioContext.suspend) : un potard tourné pendant que ça joue doit s'entendre tout de suite, pas à la note suivante */
  const liveR = await page.evaluate(async ([SR_, kind]) => {
    const oac = new OfflineAudioContext(2, Math.ceil(SR_ * 2.2), SR_), eng = GTS3.synth.create(oac, { params: { 'acid.envmod': 0, 'acid.cut': .15, 'acid.dly': 0, 'acid.rev': 0, 'acid.res': .3 } });
    eng.out.connect(oac.destination); eng.trigger({ id: 'acid', vel: 100, note: 45, dur: 16 }, .05, .125);
    oac.suspend(1.0).then(() => { eng.setParam('acid.cut', .9); oac.resume(); });
    return Array.from((await oac.startRendering()).getChannelData(0));
  }, [SR, 0]);
  const lb = dB(hpE(liveR, .6, .95, 2500)), la = dB(hpE(liveR, 1.3, 1.65, 2500));
  ok(la - lb > 10, 'acid : cutoff tourné PENDANT une note tenue : énergie > 2,5 kHz ' + lb.toFixed(1) + ' → ' + la.toFixed(1) + ' dB (appliqué immédiatement, pas à la note suivante)');
  /* coût : le charleston ne recrée plus ses oscillateurs à chaque coup */
  const nOsc = await page.evaluate(() => { const oac = new OfflineAudioContext(2, 44100, 44100); let n = 0; const c = oac.createOscillator; oac.createOscillator = function () { n++; return c.apply(this, arguments); }; const eng = GTS3.synth.create(oac, {}); eng.trigger({ id: 'hat', vel: 100, n: 0 }, .05, .125); const n1 = n; for (let i = 1; i < 20; i++) eng.trigger({ id: 'hat', vel: 100, n: i % 2 }, .05 + i * .1, .125); return [n1, n - n1]; });
  ok(nOsc[1] === 0, 'charleston : banque d\'oscillateurs persistante (' + nOsc[0] + ' oscillateurs créés une fois ; 0 créé pour 19 coups de plus ; avant : 6 par coup, ≈ 18 ms de rendu par coup)');
  /* Cycle de vie : deux moteurs créés dans le même OfflineAudioContext doivent rester isolés.
     Ce test vérifie l'API et l'arrêt des sources persistantes ; il ne remplace pas un profil CPU/audio live. */
  const life = await page.evaluate(() => {
    const oac = new OfflineAudioContext(2, 44100, 44100);
    const a = GTS3.synth.create(oac), b = GTS3.synth.create(oac);
    a.out.connect(oac.destination); b.out.connect(oac.destination);
    a.trigger({ id: 'acid', vel: 100, note: 45, dur: 4 }, .01, .125);
    a.trigger({ id: 'hat', vel: 100, n: 1, dur: 1 }, .01, .125);
    b.trigger({ id: 'lead', vel: 90, note: 57, dur: 4 }, .01, .125);
    a.setParam('acid.cut', .9);
    const independent = b.getParams()['acid.cut'] !== a.getParams()['acid.cut'];
    const hasDispose = typeof a.dispose === 'function' && typeof b.dispose === 'function';
    a.dispose(); a.dispose();
    let rejectsTrigger = false, rejectsParam = false;
    try { a.trigger({ id: 'kick', vel: 100, dur: 1 }, .1, .125); } catch (e) { rejectsTrigger = /disposed/.test(e.message); }
    try { a.setParam('acid.cut', .2); } catch (e) { rejectsParam = /disposed/.test(e.message); }
    const rejectsLifecycleApi = [
      () => a.noteOn('acid', 60, 100), () => a.noteOff('acid', 60), () => a.allNotesOff(),
      () => a.pitchBend('acid', 1), () => a.modWheel('acid', .5), () => a.cc('acid', 74, 64),
      () => a.setStep(.2)
    ].every(fn => { try { fn(); return false; } catch (e) { return /disposed/.test(e.message); } });
    let bStillUsable = false;
    try { b.trigger({ id: 'kick', vel: 100, dur: 1 }, .2, .125); bStillUsable = true; } catch (e) { }
    const state = [a.disposed, b.disposed];
    b.dispose();
    return { hasDispose, independent, rejectsTrigger, rejectsParam, rejectsLifecycleApi, bStillUsable, state, finalB: b.disposed };
  });
  console.log('diag  synth lifecycle : ' + JSON.stringify(life));
  ok(life.hasDispose && life.independent && life.rejectsTrigger && life.rejectsParam && life.rejectsLifecycleApi && life.bStillUsable &&
    life.state[0] === true && life.state[1] === false && life.finalB === true,
    'instances synth : paramètres isolés, dispose idempotent, sources arrêtées et API fermée après destruction');
  await browser.close(); fin();
})();
