import { expect, test } from "vitest";
import { MAX_BRAND, toBrand } from "./brand";

test("keeps only hex colours, once each, the newest ones", () => {
  expect(toBrand(["#AABBCC", "#AABBCC", "red", 5, '#000000"/><script'])).toEqual(["#AABBCC"]);
  expect(toBrand("#000000")).toEqual([]);
  const many = Array.from({ length: 12 }, (_, i) => `#0000${String(i).padStart(2, "0")}`);
  expect(toBrand(many)).toEqual(many.slice(-MAX_BRAND));
});
