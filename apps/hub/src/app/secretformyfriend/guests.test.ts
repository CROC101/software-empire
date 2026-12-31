import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";

import { GUESTS, LOOKS, type Name } from "./guests.ts";

void test("every guest has a picture and comes at least once", () => {
  const coming = new Set(
    Object.values(GUESTS)
      .flat()
      .map(({ who }) => who),
  );
  for (const who of Object.keys(LOOKS) as Name[]) {
    assert.ok(existsSync(new URL(`./cats/${who}.webp`, import.meta.url)), who);
    assert.ok(coming.has(who), who);
  }
});

void test("exactly one cat stands by for each of the twelve wishes", () => {
  for (let n = 0; n <= 12; n++) {
    assert.equal(
      GUESTS.wishes.filter(({ from = 0, till = n }) => n >= from && n <= till).length,
      1,
      `wish ${n}`,
    );
  }
});
