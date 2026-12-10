// Langue des pages About.
// - Sur chaque page About, mémorise la langue de la page vue.
// - Sur /about/ (version anglaise de l'accueil), envoie le visiteur vers la
//   version de sa langue : celle qu'il a choisie la dernière fois, sinon celle
//   de son navigateur, sinon l'anglais.
// - Pas de redirection quand le visiteur arrive sur /about/ depuis une autre
//   page About (sélecteur de langue, menu) : il a choisi l'anglais.
(function () {
  var LANGUES = ["en", "fr", "de", "es", "it", "ja", "ru", "zh"];
  var CLE = "1001solutions-langue";

  function lire() {
    try { return window.localStorage.getItem(CLE); } catch (e) { return null; }
  }
  function ecrire(langue) {
    try { window.localStorage.setItem(CLE, langue); } catch (e) { /* stockage indisponible */ }
  }
  function langueDuNavigateur() {
    var liste = (navigator.languages && navigator.languages.length)
      ? navigator.languages
      : [navigator.language || ""];
    for (var i = 0; i < liste.length; i++) {
      var code = String(liste[i] || "").toLowerCase().split("-")[0];
      if (LANGUES.indexOf(code) >= 0) return code;
    }
    return "en";
  }

  var chemin = location.pathname;
  var m = chemin.match(/^\/about\/([a-z]{2})(\/|$)/);
  var langueDeLaPage = m && LANGUES.indexOf(m[1]) >= 0 ? m[1] : "en";

  if (chemin === "/about/" || chemin === "/about/index.html") {
    var referent = document.referrer || "";
    var depuisLeSite = referent.indexOf(location.origin + "/about/") === 0;
    if (!depuisLeSite) {
      var memorisee = lire();
      var cible = LANGUES.indexOf(memorisee) >= 0 ? memorisee : langueDuNavigateur();
      if (cible !== "en") {
        location.replace("/about/" + cible + "/" + location.search + location.hash);
        return;
      }
    }
  }
  ecrire(langueDeLaPage);
})();
