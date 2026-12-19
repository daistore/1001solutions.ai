// Vérifie la section « Créez de la valeur » de la page Concept, dans les 8 langues.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ABOUT = fileURLToPath(new URL("../about", import.meta.url));
const PAGES = {
  en: "index.html",
  fr: "fr/index.html",
  de: "de/index.html",
  es: "es/index.html",
  it: "it/index.html",
  ja: "ja/index.html",
  ru: "ru/index.html",
  zh: "zh/index.html",
};

const lire = (page) => readFileSync(`${ABOUT}/${page}`, "utf8");
const section = (html) => {
  const debut = html.indexOf('<section class="soft" id="valeur">');
  assert.ok(debut >= 0, "section #valeur absente");
  return html.slice(debut, html.indexOf("</section>", debut));
};

for (const [langue, page] of Object.entries(PAGES)) {
  test(`${langue} : section « Créez de la valeur » entre « pourquoi » et « concept »`, () => {
    const html = lire(page);
    const pourquoi = html.indexOf('id="pourquoi"');
    const valeur = html.indexOf('id="valeur"');
    const concept = html.indexOf('id="concept"');
    assert.ok(pourquoi < valeur && valeur < concept, "ordre des sections");
    assert.equal(html.split('id="valeur"').length, 2, "une seule section #valeur");
  });

  test(`${langue} : titre, quatre engagements numérotés, CEO et CFO, styles présents`, () => {
    const html = lire(page);
    const bloc = section(html);
    assert.match(bloc, /<span class="eyebrow">[^<]+<\/span>/);
    assert.match(bloc, /<h2>[\s\S]+<span class="mark">[^<]+<\/span><\/h2>/);
    assert.equal(bloc.match(/<article class="card">/g)?.length, 4);
    for (const n of ["1", "2", "3", "4"]) assert.ok(bloc.includes(`<span class="num">${n}</span>`));
    assert.equal(bloc.match(/<p><strong>/g)?.length, 2, "lignes CEO et CFO");
    assert.match(bloc, /IAS 38/);
    assert.match(bloc, /Adjusted EBITDA/);
    assert.ok(html.includes(".value-grid{"), "styles de la section");
  });
}

test("fr : le texte de Pascal, tel quel", () => {
  const bloc = section(lire(PAGES.fr));
  assert.ok(bloc.includes("Créez de la valeur"));
  assert.ok(bloc.includes("Pas celle des LLM et des Gafam."));
  assert.ok(bloc.includes("Les LLM sont interchangeables. Votre propriété intellectuelle reste chez vous."));
  assert.ok(bloc.includes("Pour le CFO :"));
});
