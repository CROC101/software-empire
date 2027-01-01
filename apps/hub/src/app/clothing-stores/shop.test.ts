import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { GET } from "./route.ts";

interface Product {
  id: string;
  dye: string;
  print: string;
}
interface Line {
  id: string;
  n: number;
  print: string;
}
interface Sum {
  sub: number;
  off: number;
  ship: number;
  valid: boolean;
  sum: number;
}
const publicDir = join(import.meta.dirname, "../../../public");
const shop = join(publicDir, "clothing-stores");
const { PRODUCTS, DYES, PRINTS, measure, total } = (await import(
  pathToFileURL(join(shop, "data.js")).href
)) as {
  PRODUCTS: Product[];
  DYES: Record<string, unknown>;
  PRINTS: Record<string, unknown>;
  measure: (mesh: unknown, product: Product) => [string, number][];
  total: (lines: Line[], coupon?: string) => Sum;
};
const line = (id: string, n = 1, print = "none"): Line => ({ id, n, print });

void test("search engines are told to leave the shop out, and its page names only files that exist", async () => {
  const response = GET();
  assert.equal(response.headers.get("X-Robots-Tag"), "noindex, nofollow");
  const page = await response.text();
  assert.match(page, /<meta name="robots" content="noindex, nofollow"\s*\/?>/);
  const files = [...page.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map(([, file]) => file ?? "");
  assert.ok(files.length >= 5);
  for (const file of files) assert.ok(existsSync(join(publicDir, file)), file);
});

void test("the basket adds up: coupons, their limits, printed words and free delivery", () => {
  assert.equal(total([line("tank")]).sum, 390 + 45);
  assert.equal(total([line("tank")], "ตัดแรก").valid, false); // under 500
  assert.equal(total([line("tee")], "ตัดแรก").sum, 590 - 59 + 45);
  assert.equal(total([line("hoodie", 2)], "ตัดแรก").off, 150); // capped
  assert.equal(total([line("hoodie", 2)]).ship, 0); // free from 1500
  assert.equal(total([line("tee", 1, "words")]).sub, 680);
  assert.equal(total([line("tank", 3)], "สามตัว").sum, 1170 - 200 + 45);
  assert.equal(total([line("tank", 2)], "สามตัว").valid, false);
  assert.equal(total([line("tank")], "ส่งฟรี").sum, 390);
});

void test("every garment has its cloth, its sewing film and believable measurements", () => {
  for (const product of PRODUCTS) {
    assert.ok(DYES[product.dye] && PRINTS[product.print], product.id);
    assert.ok(existsSync(join(shop, `m/${product.id}.sew.bin`)), product.id);
    const bytes = readFileSync(join(shop, `m/${product.id}.bin`));
    const head = bytes.subarray(4, 4 + bytes.readUInt32LE(0)).toString();
    const sizes = measure(JSON.parse(head), product);
    assert.ok(
      sizes.every(([, cm]) => cm > 20 && cm < 400),
      product.id,
    );
  }
});
