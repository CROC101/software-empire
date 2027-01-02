import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync, readdirSync } from "node:fs";
import { art } from "../src/lib/art.ts";
import {
  news,
  menus,
  features,
  blogs,
  posters,
  films,
  samples,
  searchItems,
} from "../src/lib/content.ts";
import { studioModes } from "../src/lib/studio.ts";
test("all home previews, menus and search covers exist locally", () => {
  const indices = [
    ...news.flatMap((n) => n.frames),
    ...Object.values(menus)
      .flat()
      .map((entry) => entry[1]),
    ...features.map((f) => f.art),
    ...blogs.map((b) => b.id),
    ...films.map((f) => f[0]),
    ...posters.map((_, i) => 90 + i),
    ...searchItems.map((x) => x.id),
  ];
  const files = [...indices.map(art), ...features.map((x) => "/art/" + x.icon), ...samples];
  for (const file of new Set(files)) {
    assert.match(file, /^\/art\/[\w-]+\.(svg|png|webp)$/);
    assert.ok(statSync("public" + file).size > 0, file);
  }
});
test("every studio search entry has a mode with at least one model", () => {
  for (const row of searchItems) {
    assert.ok(row.title.trim());
    if (row.mode) assert.ok(studioModes[row.mode].models.length > 0);
  }
});
test("the bundled artwork has no remote media or active embeds", () => {
  for (const file of readdirSync("public/art")) {
    assert.match(file, /\.(png|webp|svg)$/i);
    if (file.endsWith(".svg"))
      assert.doesNotMatch(
        readFileSync("public/art/" + file, "utf8"),
        /<script|\son\w+\s*=|<foreignObject|(?:href|src)="[^#]|url\([^#]/i,
      );
  }
});
