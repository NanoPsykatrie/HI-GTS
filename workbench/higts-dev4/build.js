#!/usr/bin/env node
'use strict';
/*
 * build.js — assemble les sources de src/ en pages HTML.
 *
 *   node build.js
 *
 * Produit :
 *   index.html                  Page autonome (double-clic). Inclut le shim de téléchargement.
 *   dist/artifact-fragment.html Fragment identique à ce qui est publié sur claude.ai (sans shim,
 *                               sans <!doctype>, car l'hébergeur ajoute ce squelette).
 *
 * Les scripts sont concaténés dans cet ordre, dans UN SEUL scope global (pas de modules) :
 *   engine.js -> styles.js -> v3/*.js -> audio.js -> ui1.js -> ui3.js -> ui4.js -> synth3.js -> ui5.js -> ui6.js -> ui6-bootstrap.js -> ui7-dual-acid.js -> ui2.js
 * Cet ordre compte : ui2.js démarre l'application à la dernière ligne.
 */
const fs = require('fs');
const path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, f), 'utf8');

const head = R('src/head.html');            // <title>, <meta>, <link> polices, <style>, puis le HTML de la page
/* V3 : modules du moteur V3 (src/v3/), chargés APRÈS engine.js + styles.js (V2, inchangés) et AVANT audio/ui. Ordre = dépendances. */
const V3_CORE = ['core3.js', 'event-identity.js', 'instrument-registry.js', 'event-pipeline.js', 'instrument-runtime.js', 'track-model.js', 'project-model.js', 'midi13-live.js', 'instance-model.js', 'instrument-factory.js', 'drum-voices-808.js', 'drum-engine-808.js', 'drum-track-channel.js', 'drum-kit-factory.js', 'dna.js', 'relations.js', 'grammars.js', 'grammar-hardtek.js', 'compose.js', 'cc.js', 'midi3.js', 'transport.js', 'ghi-core.js', 'ghi-config.js', 'serialize.js', 'ports.js', 'ghi-filter.js'];
/* L'adaptateur GHI qui accroche tickEvents est réservé au bundle application.
   Le moteur portable expose EventPipeline, la factory GHI et les API FilterContext,
   sans créer GTS3.ghi ni installer le wrapper global sur tickEvents. */
const V2_FILES = ['engine.js', 'styles.js'].map(f => R('src/' + f));
const PORTABLE_ENGINE_FILES = V2_FILES.concat(V3_CORE.map(f => R('src/v3/' + f)));
const APP_ENGINE_FILES = PORTABLE_ENGINE_FILES.concat(R('src/v3/ghi-adapter.js'));
const scripts = APP_ENGINE_FILES.concat(['audio.js', 'ui1.js', 'ui3.js', 'ui4.js', 'synth3.js', 'ui5.js', 'ui6.js', 'ui6-bootstrap.js', 'ui7-dual-acid.js', 'ui8-midi13.js', 'ui2.js'].map(f => R('src/' + f))).join('');
const shim = R('src/standalone-shim.js');

// 1. Fragment « claude.ai » : strictement head.html + <script> (octet pour octet la version publiée).
const fragment = head + '<script>\n' + scripts + '</script>\n';
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist/artifact-fragment.html'), fragment);

// 2. Page autonome : on sépare l'en-tête (jusqu'à </style>) du corps pour obtenir un document valide.
const cut = head.indexOf('</style>') + '</style>'.length;
const headPart = head.slice(0, cut), bodyPart = head.slice(cut);
const page = '<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n' +
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n' +
  headPart + '\n<style>:root{padding-block:env(safe-area-inset-top,0px) env(safe-area-inset-bottom,0px)}' +
  'body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>\n</head>\n<body>' +
  bodyPart + '<script>\n' + shim + '</script>\n<script>\n' + scripts + '</script>\n</body>\n</html>\n';
fs.writeFileSync(path.join(__dirname, 'index.html'), page);
/* 3. Bundle MOTEUR PORTABLE (sans audio ni interface) : ce que charge un test Node, ou le moteur JS embarqué d'un futur plugin. */
const bundle = '/* GTS V3 — moteur portable (engine + styles V2 + src/v3 core). Aucun adaptateur UI/GHI singleton. Généré par build.js. */\n' + PORTABLE_ENGINE_FILES.join('') +
  '\n;if(typeof globalThis!=="undefined"){globalThis.GTS3=GTS3;}\n';
fs.writeFileSync(path.join(__dirname, 'dist/gts3-engine.js'), bundle);
console.log('dist/gts3-engine.js', bundle.length, 'octets');
console.log('index.html', page.length, 'octets ; dist/artifact-fragment.html', fragment.length, 'octets');
