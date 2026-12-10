// Vérifie que le logo de chaque page About pointe vers la page d'accueil du site.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ACCUEIL = "https://1001solutions.ai";

function pages(dossier) {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) return pages(chemin);
    return nom === "index.html" ? [chemin] : [];
  });
}

const toutes = pages(fileURLToPath(new URL("../about", import.meta.url)));

test("il y a des pages About", () => {
  assert.ok(toutes.length > 0);
});

for (const page of toutes) {
  test(`logo vers l'accueil : ${page.split("/about/")[1]}`, () => {
    const liens = [...readFileSync(page, "utf8").matchAll(/<a class="brand" href="([^"]*)"/g)];
    assert.equal(liens.length, 1, "un seul logo cliquable dans l'en-tête");
    assert.equal(liens[0][1], ACCUEIL);
  });
}
