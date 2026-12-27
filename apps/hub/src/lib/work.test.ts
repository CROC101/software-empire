import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { phrases, WORK } from "./work.ts";

const PUBLIC = join(import.meta.dirname, "../../public");

void test("case study slugs are unique", () => {
  assert.equal(new Set(WORK.map((w) => w.slug)).size, WORK.length);
});

void test("a number is never torn off its word", () => {
  assert.deepEqual(phrases("อ่านไพ่ 1 หรือ 3 ใบ เช็กอินรับเหรียญ"), [
    "อ่านไพ่\u00a01\u00a0หรือ\u00a03\u00a0ใบ",
    "เช็กอินรับเหรียญ",
  ]);
});

void test("every case study has its screens and its link-preview card", () => {
  for (const w of WORK) {
    // a missing card means scripts/og.mjs was not re-run after adding the case study
    for (const path of [...w.shots, w.desktop, `/og/${w.slug}.jpg`]) {
      assert.ok(existsSync(join(PUBLIC, path)), `${w.slug}: public${path} is missing`);
    }
  }
});
