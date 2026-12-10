// Langue des pages About.
// - Quand le visiteur choisit une langue dans le sélecteur, ce choix est
//   mémorisé (au clic, avant de changer de page).
// - Sur /about/ (version anglaise de l'accueil), le visiteur est envoyé vers
//   la version de sa langue : celle qu'il a choisie dans le sélecteur, sinon
//   celle de son navigateur, sinon l'anglais.
// - Pas de redirection quand le visiteur arrive sur /about/ depuis une autre
//   page About (menu « The idea », sélecteur) : il veut la page anglaise.
(function () {
  var LANGUES = ["en", "fr", "de", "es", "it", "ja", "ru", "zh"];
  var CLE = "1001solutions-langue";

  function lire() {
    try { return window.localStorage.getItem(CLE); } catch (e) { return null; }
  }
  function ecrire(langue) {
    try { window.localStorage.setItem(CLE, langue); } catch (e) { /* stockage indisponible */ }
  }
  function langueDuChemin(chemin) {
    var m = String(chemin).match(/^\/about\/([a-z]{2})(\/|$)/);
    return m && LANGUES.indexOf(m[1]) >= 0 ? m[1] : "en";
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

  // Choix explicite dans le sélecteur de langue.
  document.addEventListener("click", function (e) {
    var lien = e.target && e.target.closest ? e.target.closest(".lang a[href]") : null;
    if (lien) ecrire(langueDuChemin(lien.getAttribute("href")));
  });

  var chemin = location.pathname;
  if (chemin !== "/about/" && chemin !== "/about/index.html") return;

  var referent = document.referrer || "";
  if (referent.indexOf(location.origin + "/about/") === 0) return;

  var memorisee = lire();
  var cible = LANGUES.indexOf(memorisee) >= 0 ? memorisee : langueDuNavigateur();
  if (cible !== "en") {
    location.replace("/about/" + cible + "/" + location.search + location.hash);
  }
})();
