import { test } from "node:test";
import assert from "node:assert/strict";
import {
  categories,
  clips,
  drops,
  items,
  get,
  merged,
  pages,
  totals,
  findItems,
} from "../lib/catalog.mjs";
import { statSync } from "node:fs";

test("All items, looks and collections reference valid routes and local media", () => {
  for (const item of items) {
    assert.ok(pages[item.href.slice(1)]);
    assert.ok(categories.some((c) => c[0] === item.category));
    assert.ok(statSync("public" + item.image).size > 0);
  }
  for (const clip of clips) {
    assert.ok(pages["clips/" + clip.id]);
    assert.ok(clip.ids.every(get));
    assert.ok(statSync("public" + clip.img).size > 0);
    assert.ok(statSync("public/media/look" + clip.id + ".mp4").size > 0);
  }
  for (const d of drops)
    assert.ok(d.ids.every(get) && pages["collection/" + d.slug]);
});
test("The cart merges identical variants, caps units, and keeps sizes separate", () => {
  const cart = [{ id: 1, qty: 1, size: "S" }];
  assert.deepEqual(merged(cart, cart[0]), [{ id: 1, qty: 2, size: "S" }]);
  assert.equal(merged(cart, { ...cart[0], size: "L" }).length, 2);
  assert.equal(merged(cart, { ...cart[0], qty: 150 })[0].qty, 99);
  assert.equal(cart[0].qty, 1);
});
test("Coupons, minimum spend and shipping work for both checkout modes", () => {
  assert.deepEqual(totals([{ id: 1, qty: 1 }], "RUSH10"), {
    sum: 1290,
    discount: 129,
    delivery: 0,
    total: 1161,
  });
  assert.equal(totals([{ id: 1, qty: 1 }], "DROP150").discount, 0);
  assert.equal(totals([{ id: 1, qty: 2 }], "DROP150", true).total, 2519);
  assert.equal(totals([{ id: 2, qty: 1 }], "").delivery, 45);
  assert.equal(totals([], "", true).total, 0);
});
test("Search accepts Thai and English, with multiple words", () => {
  assert.equal(findItems(items, "แจ็กเก็ต แดง")[0].id, 1);
  assert.equal(findItems(items, "jersey 27")[0].id, 2);
  assert.equal(findItems(items, "xyz").length, 0);
});
