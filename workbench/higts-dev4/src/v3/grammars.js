/* GTS V3 — registre des grammaires de style.
   Une grammaire = DONNÉES (rôles par ordre de priorité, longueurs, ensembles de positions nommés, ancres, relations par défaut)
   + CODE (un générateur par rôle couvert). Une grammaire peut ne couvrir qu'une partie des rôles : les autres pistes gardent
   leurs générateurs V2 (mêmes graines que V2). Une grammaire invalide est REFUSÉE à l'enregistrement (exception explicite). */
GTS3.registerGrammar = function (g) {
  const V = GTS3.v2, U = GTS3.util, fail = m => { throw new Error('Grammaire invalide « ' + (g && g.id) + ' » : ' + m); };
  if (!g || typeof g.id !== 'string' || !g.id) fail('id manquant');
  if (!Array.isArray(g.roles) || !g.roles.length || new Set(g.roles).size !== g.roles.length) fail('roles (liste non vide, sans doublon)');
  const ids = V.trackIds();
  g.roles.forEach(r => { if (!ids.includes(r)) fail('rôle inconnu « ' + r + ' »'); if (typeof g.generate[r] !== 'function') fail('générateur manquant pour « ' + r + ' »'); if (!V.lens().includes(g.len[r])) fail('longueur de « ' + r + ' » hors de la liste des longueurs V2'); });
  if (g.bar !== 16) fail('bar doit valoir 16 (grille V2)');
  Object.keys(g.positions).forEach(k => { if (!Array.isArray(g.positions[k]) || g.positions[k].some(x => !Number.isInteger(x) || x < 0 || x >= g.bar)) fail('positions « ' + k + ' » invalides'); });
  Object.keys(g.anchors || {}).forEach(r => { if (!g.roles.includes(r)) fail('ancres pour un rôle hors grammaire : ' + r); });
  GTS3.grammars[g.id] = g;
  GTS3.presets[g.id] = { v: GTS3.DNA_VERSION, grammar: g.id, energy: g.preset.energy, sync: g.preset.sync, fill: g.preset.fill, relations: U.deep(g.relations) };
  return g;
};
/* Indices d'ancres d'un rôle sur toute la longueur de la piste (sert de « noyau d'identité » t.core pour l'évolution V2). */
GTS3.anchorIndices = function (G, role, len) {
  const a = (G.anchors && G.anchors[role]) || [], out = [];
  for (let i = 0; i < len; i++) if (a.includes(i % G.bar)) out.push(i);
  return out;
};
