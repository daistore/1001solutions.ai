// Vérifie les renvois de la racine (index.html) et des adresses inconnues
// (404.html) vers l'application 1001solutions.daistore.com.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const APP = "https://1001solutions.daistore.com";
const lire = (f) => readFileSync(fileURLToPath(new URL(`../${f}`, import.meta.url)), "utf8");
const RACINE = lire("index.html");
const PAGE_404 = lire("404.html");

// Exécute les scripts d'une page comme le navigateur et renvoie la redirection.
function visiter(html, pathname, search = "", hash = "") {
  let redirection = null;
  const location = { pathname, search, hash, replace: (u) => { redirection = u; } };
  for (const [, code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    vm.runInNewContext(code, { location });
  }
  return redirection;
}

test("racine : renvoi vers l'application, paramètres et ancre gardés", () => {
  assert.equal(visiter(RACINE, "/"), `${APP}/`);
  assert.equal(visiter(RACINE, "/", "?x=1", "#y"), `${APP}/?x=1#y`);
});

test("racine sans JavaScript : meta refresh et lien visible vers l'application", () => {
  assert.match(RACINE, /<meta http-equiv="refresh" content="0; url=https:\/\/1001solutions\.daistore\.com\/">/);
  assert.match(RACINE, /<a href="https:\/\/1001solutions\.daistore\.com\/">/);
  assert.doesNotMatch(RACINE, /\/about\//, "la racine ne mène plus à /about/");
});

test("adresse inconnue : renvoi vers l'application avec le même chemin", () => {
  assert.equal(visiter(PAGE_404, "/login", "?x=1"), `${APP}/login?x=1`);
  assert.equal(visiter(PAGE_404, "/o/acme/apps/42", "", "#top"), `${APP}/o/acme/apps/42#top`);
  assert.equal(visiter(PAGE_404, "/aboutus"), `${APP}/aboutus`);
});

test("adresse inconnue sous /about : vraie page 404, sans renvoi", () => {
  for (const chemin of ["/about/inconnue/", "/about/fr/xyz", "/About/x", "/about"]) {
    assert.equal(visiter(PAGE_404, chemin), null, chemin);
  }
  assert.match(PAGE_404, /<a href="\/about\/" rel="noreferrer">/);
});

test("page 404 : les liens vers /about/ ne transmettent pas le référent (langue du visiteur appliquée)", () => {
  const liens = [...PAGE_404.matchAll(/<a href="\/about\/"[^>]*>/g)].map((m) => m[0]);
  assert.ok(liens.length > 0);
  for (const lien of liens) assert.match(lien, /rel="noreferrer"/);
});

test("page 404 sans JavaScript : liens visibles vers About et vers l'application", () => {
  assert.match(PAGE_404, /<a href="https:\/\/1001solutions\.daistore\.com\/">/);
  assert.doesNotMatch(PAGE_404, /http-equiv="refresh"/, "pas de meta refresh : il renverrait aussi les adresses /about");
});
