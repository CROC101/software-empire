import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { byPath, languagePath, model, routes } from "../src/shared/catalog.mjs";
import { render } from "../src/site/frame.mjs";

const site = routes.filter((row) => row.owner === "site");

test("every route is unique", () => {
  assert.ok(routes.length > 20);
  assert.equal(byPath.size, routes.length);
});

test("the site pages have a title and no holes in the text", () => {
  for (const row of site) {
    const page = render(row);
    assert.ok(page.title, row.path);
    assert.doesNotMatch(page.markup, /undefined|NaN|\[object|null/, row.path);
  }
});

test("the language links point at pages that exist", () => {
  for (const row of site)
    for (const lang of ["th", "en", "id"]) assert.ok(byPath.has(languagePath(row, lang)), row.path + " " + lang);
});

test("the app pages have a model", () => {
  for (const row of routes) if (row.owner === "app") assert.ok(model(row), row.path);
});

test("the three picture sheets are in the folder", () => {
  for (const name of ["works", "editorial", "faces"])
    assert.ok(existsSync(new URL(`../public/assets/${name}.webp`, import.meta.url)), name);
});

test('no state setter hides a component of the same name', async () => {
  const { readFile } = await import('node:fs/promises')
  for (const name of ['Site', 'Studio', 'Office']) {
    const code = await readFile(new URL(`../src/components/${name}.jsx`, import.meta.url), 'utf8')
    const setters = [...code.matchAll(/\[\w+,\s*(\w+)\]\s*=\s*useState/g)].map(m => m[1]).filter(s => /^[A-Z]/.test(s))
    assert.deepEqual(setters.filter(s => code.includes(`<${s} `) || code.includes(`<${s}>`)), [], name)
  }
})
