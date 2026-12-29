#!/usr/bin/env node
'use strict';

/*
 * HI-GTS P2-A baseline — 13 rôles × 4 styles × 100 graines = 5 200 phrases.
 *
 * Usage (depuis workbench/higts-dev4):
 *   node tests/v3/midi13-baseline.js > /tmp/midi13-baseline.json
 *
 * Le JSON contient les fixtures MIDI compactes et leurs métriques descriptives.
 * Ce script ne modifie aucun fichier du projet et ne prétend pas mesurer l'audio.
 *
 * IMPORTANT : dans le générateur de référence, styleId et bpm participent au hash
 * de graine. Les comparaisons entre styles à graine numérique identique sont donc
 * OBSERVATIONNELLES et confondues par le flux aléatoire ; elles ne démontrent pas
 * l'effet causal du style. Cette limite est volontairement enregistrée dans le JSON.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { load, ROOT } = require('./load.js');

const { GTS3 } = load();
const G = GTS3.Midi13Generators;
const ROLES = GTS3.TrackModel.CANONICAL_ROLES;
const STYLES = Object.keys(G.STYLES);
const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1);
const LENGTH = 32;
const PARAMS = Object.freeze({ dens: 0.72, accent: 0.35, slide: 0.25 });
const GENERATOR_PATH = path.join(ROOT, 'src/v3/midi13-generators.js');
const GENERATOR_BLOB_SHA_EXPECTED = '2c36f3444180f39b59c9ee7f3477266a4deb40fa';
const generatorBytes = fs.readFileSync(GENERATOR_PATH);
const generatorSha256 = crypto.createHash('sha256').update(generatorBytes).digest('hex');
const generatorBlobSha = crypto.createHash('sha1')
  .update(Buffer.concat([Buffer.from('blob ' + generatorBytes.length + '\\0'), generatorBytes]))
  .digest('hex');
if (generatorBlobSha !== GENERATOR_BLOB_SHA_EXPECTED) {
  throw new Error('Source midi13-generators.js inattendue : blob ' + generatorBlobSha + ' (attendu ' + GENERATOR_BLOB_SHA_EXPECTED + ')');
}

function mean(a) { return a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0; }
function median(a) {
  if (!a.length) return 0;
  const s = a.slice().sort((x, y) => x - y), m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function round(n, p = 4) { return Number(n.toFixed(p)); }
function stats(a) {
  return {
    mean: round(mean(a)),
    median: round(median(a)),
    min: a.length ? round(Math.min(...a)) : 0,
    max: a.length ? round(Math.max(...a)) : 0
  };
}
function active(step) { return !!step.on; }
function motifStats(steps) {
  const motifs = [];
  for (let i = 0; i + 3 < steps.length; i += 4) {
    motifs.push(steps.slice(i, i + 4).map(s => s.on ? String(s.note) : '-').join(','));
  }
  return { motif4Unique: new Set(motifs).size, motif4Count: motifs.length };
}
function summarize(steps) {
  const events = steps.map((s, step) => ({ s, step })).filter(x => active(x.s));
  const pitches = events.map(x => x.s.note);
  const velocities = events.map(x => x.s.velocity);
  const durations = events.map(x => x.s.duration);
  const offsets = events.map(x => x.s.offset);
  const intervals = pitches.slice(1).map((n, i) => n - pitches[i]);
  const motif = motifStats(steps);
  return {
    eventCount: events.length,
    activeStepRatio: round(events.length / steps.length),
    uniquePitchCount: new Set(pitches).size,
    pitchMin: pitches.length ? Math.min(...pitches) : null,
    pitchMax: pitches.length ? Math.max(...pitches) : null,
    pitchRange: pitches.length ? Math.max(...pitches) - Math.min(...pitches) : 0,
    velocityMean: round(mean(velocities)),
    velocityMin: velocities.length ? Math.min(...velocities) : null,
    velocityMax: velocities.length ? Math.max(...velocities) : null,
    durationMean: round(mean(durations)),
    offsetMean: round(mean(offsets)),
    nonZeroOffsetCount: offsets.filter(x => x !== 0).length,
    accentCount: events.filter(x => x.s.accent).length,
    slideCount: events.filter(x => x.s.slide).length,
    intervalMeanAbs: round(mean(intervals.map(Math.abs))),
    intervalSignChanges: intervals.slice(1).filter((x, i) => Math.sign(x) !== Math.sign(intervals[i]) && x !== 0 && intervals[i] !== 0).length,
    ...motif
  };
}
function compactFixture(steps) {
  return steps.map((s, i) => s.on ? [
    i, s.note, s.velocity, s.duration, s.accent ? 1 : 0,
    s.slide ? 1 : 0, s.probability, s.offset, s.ratchet
  ] : null).filter(Boolean);
}
function jaccard(a, b) {
  const A = new Set(a), B = new Set(b);
  const union = new Set([...A, ...B]);
  if (!union.size) return 1;
  let intersection = 0;
  for (const x of A) if (B.has(x)) intersection++;
  return intersection / union.size;
}

const fixtures = [];
const byStyleRoleSeed = new Map();
const configurations = [];

for (const styleId of STYLES) {
  for (const roleId of ROLES) {
    const rows = [];
    const signatures = new Set();
    for (const seed of SEEDS) {
      const result = G.generate({
        roleId,
        trackId: 'baseline:' + roleId,
        instrumentId: 'baseline-instrument:' + roleId,
        styleId,
        bpm: G.STYLES[styleId].bpm,
        seed,
        length: LENGTH,
        params: PARAMS
      });
      const metrics = summarize(result.steps);
      const fixture = {
        styleId, roleId, seed,
        steps: compactFixture(result.steps),
        metrics
      };
      fixtures.push(fixture);
      rows.push(metrics);
      signatures.add(JSON.stringify(fixture.steps));
      byStyleRoleSeed.set([styleId, roleId, seed].join('|'), fixture);
    }
    const counts = rows.map(x => x.eventCount);
    configurations.push({
      styleId, roleId, bpm: G.STYLES[styleId].bpm,
      seedCount: SEEDS.length,
      nonSilentCount: rows.filter(x => x.eventCount > 0).length,
      nonSilentRate: round(rows.filter(x => x.eventCount > 0).length / rows.length),
      distinctPhraseCount: signatures.size,
      eventCount: stats(counts),
      activeStepRatio: stats(rows.map(x => x.activeStepRatio)),
      uniquePitchCount: stats(rows.map(x => x.uniquePitchCount)),
      pitchRange: stats(rows.map(x => x.pitchRange)),
      velocityMean: stats(rows.map(x => x.velocityMean)),
      durationMean: stats(rows.map(x => x.durationMean)),
      offsetMean: stats(rows.map(x => x.offsetMean)),
      accentCount: stats(rows.map(x => x.accentCount)),
      slideCount: stats(rows.map(x => x.slideCount)),
      intervalMeanAbs: stats(rows.map(x => x.intervalMeanAbs)),
      motif4Unique: stats(rows.map(x => x.motif4Unique))
    });
  }
}

const stylePairs = [];
for (let i = 0; i < STYLES.length; i++) {
  for (let j = i + 1; j < STYLES.length; j++) {
    const styleA = STYLES[i], styleB = STYLES[j];
    for (const roleId of ROLES) {
      const onsetSimilarities = [], exactPhraseMatches = [];
      for (const seed of SEEDS) {
        const a = byStyleRoleSeed.get([styleA, roleId, seed].join('|'));
        const b = byStyleRoleSeed.get([styleB, roleId, seed].join('|'));
        const onA = a.steps.map(x => x[0]);
        const onB = b.steps.map(x => x[0]);
        onsetSimilarities.push(jaccard(onA, onB));
        exactPhraseMatches.push(JSON.stringify(a.steps) === JSON.stringify(b.steps) ? 1 : 0);
      }
      stylePairs.push({
        roleId, styleA, styleB,
        meanOnsetJaccard: round(mean(onsetSimilarities)),
        exactPhraseMatchRate: round(mean(exactPhraseMatches)),
        comparisonValidity: 'OBSERVATIONAL_ONLY_STYLE_AND_BPM_ARE_INCLUDED_IN_GENERATOR_SEED'
      });
    }
  }
}

const output = {
  schema: 'hi-gts-midi13-baseline-v1',
  status: 'BASELINE_FIXTURES_GENERATED_BY_SCRIPT_WHEN_EXECUTED',
  sourceReference: '8553a45621225839772814a24a583bc52b19ed29',
  generatorSha256,
  generatorBlobSha,
  generatorBlobShaExpected: GENERATOR_BLOB_SHA_EXPECTED,
  roleCount: ROLES.length,
  styleCount: STYLES.length,
  seedCountPerConfiguration: SEEDS.length,
  configurationCount: configurations.length,
  fixtureCount: fixtures.length,
  length: LENGTH,
  params: PARAMS,
  seeds: { first: SEEDS[0], last: SEEDS[SEEDS.length - 1], count: SEEDS.length },
  metricsDefinition: {
    eventCount: 'nombre de pas actifs dans la phrase',
    activeStepRatio: 'eventCount / length',
    uniquePitchCount: 'nombre de hauteurs MIDI distinctes',
    pitchRange: 'pitchMax - pitchMin',
    intervalMeanAbs: 'moyenne des intervalles mélodiques absolus entre notes successives',
    motif4Unique: 'nombre de motifs distincts sur fenêtres successives de quatre pas (silence = -)',
    offsetMean: 'moyenne des offsets de timing des événements',
    nonZeroOffsetCount: 'nombre d’événements avec offset différent de zéro'
  },
  limitations: [
    'Mesures MIDI structurelles uniquement : aucune preuve audio, écoute ou validation hardware.',
    'Les paramètres sont fixés à dens=0.72, accent=0.35, slide=0.25 pour cette baseline.',
    'Les comparaisons inter-styles à graine numérique identique sont observationnelles : styleId et bpm participent au hash interne de graine.',
    'Les seuils d’acceptation ne sont pas inventés ici ; ce rapport décrit la référence avant correction.'
  ],
  configurations,
  stylePairs,
  fixtures
};

process.stdout.write(JSON.stringify(output, null, 2) + '\n');
