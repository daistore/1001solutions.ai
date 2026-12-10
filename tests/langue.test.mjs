// Vérifie la redirection de /about/ vers la langue du visiteur (about/langue.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ABOUT = fileURLToPath(new URL("../about", import.meta.url));
const SCRIPT = readFileSync(join(ABOUT, "langue.js"), "utf8");
const ORIGINE = "https://1001solutions.ai";
const CLE = "1001solutions-langue";

// Exécute langue.js comme le ferait le navigateur et renvoie où il redirige.
// `clic` simule un clic sur un lien du sélecteur de langue (son href).
function visiter(chemin, { langues = ["en-US"], referent = "", memorisee, stockageBloque = false, search = "", hash = "", clic } = {}) {
  const stockage = new Map(memorisee ? [[CLE, memorisee]] : []);
  let redirection = null;
  let surClic = null;
  const localStorage = {
    getItem: (k) => { if (stockageBloque) throw new Error("bloqué"); return stockage.has(k) ? stockage.get(k) : null; },
    setItem: (k, v) => { if (stockageBloque) throw new Error("bloqué"); stockage.set(k, v); },
  };
  const contexte = {
    location: { pathname: chemin, origin: ORIGINE, search, hash, replace: (u) => { redirection = u; } },
    navigator: { languages: langues, language: langues[0] },
    document: {
      referrer: referent,
      addEventListener: (type, f) => { if (type === "click") surClic = f; },
    },
  };
  contexte.window = { localStorage };
  vm.runInNewContext(SCRIPT, contexte);
  if (clic !== undefined) {
    const lien = { getAttribute: () => clic };
    surClic({ target: { closest: (sel) => (sel === ".lang a[href]" ? lien : null) } });
  }
  return { redirection, memorisee: stockage.get(CLE) ?? null };
}

test("navigateur en français : /about/ → /about/fr/", () => {
  assert.equal(visiter("/about/", { langues: ["fr-FR", "en-US"] }).redirection, "/about/fr/");
});

test("chaque langue du site est reconnue", () => {
  for (const [nav, code] of [["de-DE", "de"], ["es-ES", "es"], ["it-IT", "it"], ["ja", "ja"], ["ru-RU", "ru"], ["zh-CN", "zh"], ["zh-TW", "zh"]]) {
    assert.equal(visiter("/about/", { langues: [nav] }).redirection, `/about/${code}/`, nav);
  }
});

test("navigateur en anglais : on reste sur /about/", () => {
  assert.equal(visiter("/about/", { langues: ["en-GB", "fr-FR"] }).redirection, null);
});

test("langue non proposée : on prend la suivante, sinon l'anglais", () => {
  assert.equal(visiter("/about/", { langues: ["pt-BR", "es-ES"] }).redirection, "/about/es/");
  assert.equal(visiter("/about/", { langues: ["pt-BR", "nl"] }).redirection, null);
});

test("arrivée sur /about/ depuis une autre page About : pas de redirection", () => {
  assert.equal(visiter("/about/", { langues: ["fr-FR"], referent: `${ORIGINE}/about/fr/sovereignty/`, memorisee: "fr" }).redirection, null);
});

test("choisir une langue dans le sélecteur la mémorise", () => {
  for (const [href, code] of [["/about/", "en"], ["/about/fr/", "fr"], ["/about/zh/", "zh"]]) {
    assert.equal(visiter("/about/ja/", { clic: href }).memorisee, code, href);
  }
});

test("choisir l'anglais sans référent (navigateur qui ne l'envoie pas) : pas de retour en français", () => {
  const { memorisee } = visiter("/about/fr/", { langues: ["fr-FR"], clic: "/about/" });
  assert.equal(visiter("/about/", { langues: ["fr-FR"], memorisee }).redirection, null);
});

test("un clic hors du sélecteur ne mémorise rien", () => {
  const stockage = visiter("/about/fr/", { clic: undefined });
  assert.equal(stockage.memorisee, null);
});

test("choix mémorisé prioritaire sur la langue du navigateur", () => {
  assert.equal(visiter("/about/", { langues: ["fr-FR"], memorisee: "en" }).redirection, null);
  assert.equal(visiter("/about/", { langues: ["en-US"], memorisee: "ja" }).redirection, "/about/ja/");
});

test("clic sur le logo (passage par la racine) : retour dans la langue de la dernière page vue", () => {
  assert.equal(visiter("/about/", { langues: ["en-US"], referent: `${ORIGINE}/`, memorisee: "de" }).redirection, "/about/de/");
});

test("simple visite d'une page : ni redirection ni mémorisation (lien partagé)", () => {
  for (const chemin of ["/about/fr/", "/about/ja/sovereignty/", "/about/licence/", "/about/gallery/", "/about/zh/gallery/"]) {
    const r = visiter(chemin, { langues: ["fr-FR"] });
    assert.equal(r.redirection, null, chemin);
    assert.equal(r.memorisee, null, chemin);
  }
  assert.equal(visiter("/about/", { langues: ["fr-FR"] }).redirection, "/about/fr/");
});

test("paramètres et ancre conservés", () => {
  assert.equal(visiter("/about/", { langues: ["fr"], search: "?utm=x", hash: "#contact" }).redirection, "/about/fr/?utm=x#contact");
});

test("stockage indisponible : la langue du navigateur suffit", () => {
  assert.equal(visiter("/about/", { langues: ["it-IT"], stockageBloque: true }).redirection, "/about/it/");
  assert.equal(visiter("/about/fr/", { stockageBloque: true, clic: "/about/de/" }).redirection, null);
});

function pages(dossier) {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) return pages(chemin);
    return nom === "index.html" ? [chemin] : [];
  });
}

test("toutes les pages About chargent langue.js dans l'en-tête", () => {
  const toutes = pages(ABOUT);
  assert.ok(toutes.length > 0);
  for (const page of toutes) {
    const html = readFileSync(page, "utf8");
    const tete = html.slice(0, html.indexOf("</head>"));
    assert.equal(tete.split('<script src="/about/langue.js"></script>').length - 1, 1, page);
  }
});
