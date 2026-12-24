/*
 * standalone-shim.js — AJOUT (le code applicatif n'est pas modifié).
 *
 * Dans claude.ai, l'application obtient le téléchargement de fichiers via
 *   window.claude.use('downloads')  ->  { save({filename, data}) }
 * (ui2.js, dernière ligne, puis saveFile()). Hors de claude.ai, window.claude n'existe pas : sans ce
 * fichier, « Exporter les MIDI », « Sauver le projet » afficheraient « Téléchargement indisponible ».
 *
 * Ce shim reproduit uniquement le contrat utilisé : use('downloads') -> { save } ; use(autre) -> null.
 * Il ne fait rien si window.claude existe déjà (donc inoffensif dans claude.ai).
 */
(function () {
  if (window.claude && window.claude.use) return;
  var downloads = {
    save: function (req) {
      return new Promise(function (resolve, reject) {
        try {
          var blob = req.data instanceof Blob ? req.data : new Blob([req.data]);
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = req.filename;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
          resolve({ status: 'saved' });
        } catch (e) {
          reject({ code: 'unavailable', message: String(e) });
        }
      });
    }
  };
  window.claude = { use: function (name) { return Promise.resolve(name === 'downloads' ? downloads : null); } };
})();
