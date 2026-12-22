import fs from "node:fs";
import assert from "node:assert/strict";
const base = new URL("../atlas/", import.meta.url);
const read = (file) => fs.readFileSync(new URL(file, base), "utf8");
const json = (file) => JSON.parse(read(file));
const catalog = json("catalog.json");
const byId = new Map(catalog.map((x) => [x.id, x]));
assert.equal(byId.size, catalog.length);
const refs = new Set();
for (const x of catalog) {
  assert.match(x.id, /^[a-f0-9]{14}$/);
  assert.ok(x.title && ["ES", "EN", "PT", "CA"].includes(x.lang));
  assert.ok(["Atlas", "ManosAbiertas", "open-school"].includes(x.source));
  if (x.source !== "Atlas") assert.match(x.sha, /^[0-9a-f]{40}$/);
  const blocks = json("data/" + x.id + ".json");
  assert.ok(
    blocks.length &&
      blocks.every((b) => b.length === 2 && typeof b[1] === "string"),
  );
  if (x.children) {
    assert.equal(x.children.length, x.group === "rutas" ? 5 : 3);
    for (const id of x.children) {
      assert.equal(
        byId.get(id)?.group,
        x.group === "rutas" ? "modulos" : "lecciones",
      );
      assert(!refs.has(id));
      refs.add(id);
    }
  }
}
assert.equal(refs.size, 200);
const quizzes = json("questions.json");
let count = 0;
for (const [id, items] of Object.entries(quizzes)) {
  assert(byId.has(id));
  for (const q of items) {
    assert(q.pregunta && q.explicacion && q.opciones.length >= 2);
    assert(Number.isInteger(q.correcta) && q.opciones[q.correcta]);
    count++;
  }
}
assert.equal(count, 81);
assert.equal(catalog.filter((x) => x.group === "universal-modulos").length, 14);
for (const [id, lines] of Object.entries(json("lecturas.json"))) {
  assert.equal(byId.get(id)?.lang, "ES");
  assert(lines.every((line) => typeof line === "string"));
}
for (const f of [
  "index.html",
  "labs.html",
  "campus.css",
  "app.js",
  "art.js",
  "icons.svg",
  "manrope.woff2",
  "biblioteca.parquet",
  "omega.js",
  "omega.html",
  "marea.html",
  "orbita.html",
]) {
  assert(fs.statSync(new URL(f, base)).size > 0);
}
console.log({
  materials: catalog.length,
  androidLinks: refs.size,
  questions: count,
});
