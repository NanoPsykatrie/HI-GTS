/* ====================================================================================================
   GTS V3 — noyau (espace de noms unique `GTS3`).
   Règles de ce dossier (src/v3/) :
   - AUCUN accès à window / document / navigator / AudioContext / localStorage ici : le moteur V3 doit pouvoir être exécuté
     tel quel dans un environnement sans navigateur (Node, moteur JS embarqué d'un plugin). Vérifié par tests/v3/test-portabilite.js.
   - Les globaux du moteur V2 (blank, rng, h32, clamp, genTrack, trackRng, cycleSteps, STYLES…) ne sont lus QUE dans ce fichier,
     via l'adaptateur GTS3.v2. Les autres modules passent par GTS3.v2 (vérifié par un test statique).
   - Les fichiers V2 (engine.js, styles.js, audio.js) ne sont pas modifiés (vérifié par SHA-256 : tests/v3/test-v2-intact.js).
   Trois versions distinctes (ne jamais les confondre) :
     APP_VERSION        version de l'application
     PROJECT_FORMAT     format de fichier projet (S.v : 1 ou 2 = V2 ; 3 = V3)
     GENERATOR_VERSION  version des générateurs V3 : même graine + mêmes paramètres + même GENERATOR_VERSION = même résultat
   ==================================================================================================== */
const GTS3 = {
  APP_VERSION: '3.0.0-dev.3',
  PROJECT_FORMAT: 3,
  GENERATOR_VERSION: 1,
  DNA_VERSION: 1,
  grammars: {},
  presets: {},
  ports: {},
};
/* Adaptateur V2 : seul point de lecture des globaux du moteur V2 (résolus à l'appel, après le chargement d'engine.js). */
GTS3.v2 = {
  /* GHI integration seam: scale table access and optional event filter.
     The filter is installed once; when GHI is OFF it returns the original event array. */
  scales: () => SCALES,
  installTickFilter: f => {
    if (GTS3._rawTick) return;
    GTS3._rawTick = tickEvents;
    tickEvents = (S, P, B, tk) => {
      const raw = GTS3._rawTick(S, P, B, tk);
      try { return f(S, raw, tk); }
      catch (e) {
        GTS3._fault = String(e && e.message || e);
        if (GTS3.onFault) GTS3.onFault(GTS3._fault);
        return raw;
      }
    };
  },
  /* Explicit source for isolated V3 pipelines: bypasses the legacy global GHI wrapper when present. */
  rawTickEvents: (S, P, B, tk) => (GTS3._rawTick || tickEvents)(S, P, B, tk),

  blank: n => blank(n),
  clamp: (x, a, b) => clamp(x, a, b),
  rint: (r, a, b) => rint(r, a, b),
  pick: (r, a) => pick(r, a),
  rng: seed => rng(seed),
  h32: (s, i, seed) => h32(s, i, seed),
  trackRng: (S, t, salt) => trackRng(S, t, salt),
  genTrack: (S, t, r) => genTrack(S, t, r),
  cycleSteps: S => cycleSteps(S),
  sanitizeState: o => sanitizeState(o),
  migrate: S => migrate(S),
  resizeTrack: (t, n) => resizeTrack(t, n),
  trackIds: () => TRACK_DEFS.map(d => d.id),
  styleKeys: () => Object.keys(STYLES),
  lens: () => LENS.slice(),
  hash01: (s, i, seed) => hash01(s, i, seed),
};
GTS3.util = (function (V) {
  const mod = (a, n) => ((a % n) + n) % n;
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const lcm = (a, b) => (a / gcd(a, b)) * b;
  const deep = o => JSON.parse(JSON.stringify(o));
  /* Empreinte déterministe (FNV-1a étendu, 32 bits) : sert à tracer un contexte, PAS à la sécurité. */
  const hash = str => V.h32(String(str), 0, 0).toString(16).padStart(8, '0');
  return { mod, gcd, lcm, deep, hash };
})(GTS3.v2);
/* Graine V3 d'un rôle : (rôle, sel, graine du projet, version de générateur). Flux INDÉPENDANT par rôle, distinct des flux V2 (préfixe « v3/ »). */
GTS3.seed3 = function (S, role, salt) {
  return GTS3.v2.h32('v3/' + role, (salt | 0), (((S.seed >>> 0) ^ (3 << 16) ^ GTS3.GENERATOR_VERSION) >>> 0));
};
GTS3.rng3 = (S, role, salt) => GTS3.v2.rng(GTS3.seed3(S, role, salt));
