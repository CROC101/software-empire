import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("every coloured gradient of the sky is mixed in srgb (the reason is at the top of sky.css)", () => {
  const css = readFileSync(`${import.meta.dirname}/sky.css`, "utf8");
  // a mask runs from black to transparent: no oklch colour in it
  const heads = [...css.matchAll(/-gradient\(([^,()]*),(?! black)/g)].map((m) => m[1] ?? "");
  assert.ok(heads.length > 0);
  assert.deepEqual(
    heads.filter((h) => !h.trimEnd().endsWith(" in srgb")),
    [],
  );
});
