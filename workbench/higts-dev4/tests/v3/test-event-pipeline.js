#!/usr/bin/env node
'use strict';
const { load } = require('./load.js'), { ok, eq, fin } = require('./h.js');
const { GTS3 } = load();
console.log('== Event Pipeline : contrat additif et isolation');
const sourceCalls = [];
const source = (S, P, B, tk) => { sourceCalls.push(tk); return [{ id: 'acid', note: 60, t: tk }, { id: 'kick', note: 36, t: tk }]; };
const a = GTS3.events.create({ source }), b = GTS3.events.create({ source });
const rawA = a.process({}, null, null, 4);
ok(rawA.length === 2 && rawA[0].note === 60, 'source brute transmise sans transformation');
const order = [];
const removeLate = a.use('late', (S, ev) => { order.push('late'); return ev.map(e => e.id === 'acid' ? { ...e, note: e.note + 2 } : e); }, 20);
a.use('early', (S, ev) => { order.push('early'); return ev.map(e => e.id === 'acid' ? { ...e, note: e.note + 1 } : e); }, 10);
const transformed = a.process({}, null, null, 5);
eq(order, ['early', 'late'], 'filtres exécutés par priorité, ordre stable');
ok(transformed[0].note === 63 && transformed[1].note === 36, 'les filtres peuvent transformer sélectivement les événements');
ok(b.process({}, null, null, 5)[0].note === 60 && b.filters().length === 0, 'deux instances : aucun filtre partagé');
removeLate();
ok(a.filters().length === 1, 'désinstallation ciblée du filtre');
const fault = GTS3.events.create({ source, onError: (e, id) => sourceCalls.push(id) });
fault.use('broken', () => { throw new Error('test fault'); });
const fallback = fault.process({}, null, null, 6);
ok(fallback.length === 2 && fallback[0].note === 60 && sourceCalls.includes('broken'), 'fail-open retourne les événements bruts et signale le filtre fautif');
const strict = GTS3.events.create({ source, failOpen: false });
strict.use('broken', () => { throw new Error('strict fault'); });
let threw = false; try { strict.process({}, null, null, 7); } catch (_) { threw = true; }
ok(threw, 'failOpen=false propage explicitement les erreurs');
const bad = GTS3.events.create({ source: () => null });
let invalid = false; try { bad.process({}, null, null, 0); } catch (_) { invalid = true; }
ok(invalid, 'source non conforme détectée');
a.dispose(); ok(a.disposed, 'dispose marque l’instance détruite');
let disposed = false; try { a.process({}, null, null, 8); } catch (_) { disposed = true; }
ok(disposed, 'instance détruite inutilisable');
b.dispose(); fault.dispose(); strict.dispose(); bad.dispose();
fin();
