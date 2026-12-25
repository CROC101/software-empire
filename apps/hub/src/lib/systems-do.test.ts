import assert from "node:assert/strict";
import { test } from "node:test";
import { subsystems } from "./subsystems.ts";
import { SYSTEMS_DO } from "./systems-do.ts";

void test("every system in the registry has its lines, and no other", () => {
  assert.deepEqual(Object.keys(SYSTEMS_DO).sort(), subsystems.map((x) => x.slug).sort());
});

void test("each system says three different things", () => {
  for (const [slug, lines] of Object.entries(SYSTEMS_DO))
    assert.equal(new Set(lines).size, 3, slug);
});
