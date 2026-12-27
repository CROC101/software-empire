import assert from "node:assert/strict";
import { test } from "node:test";
import { byChapter, chapterAt, CHAPTERS, startOrder } from "./chapters.ts";
import { ROOMS } from "./house.ts";

const HOME = { app: "hub", page: "home" };
const keys = (...list: string[]) => list.map((key) => ({ key }));

void test("a section stands in one chapter only, and every chapter lights a real window", () => {
  const all = CHAPTERS.flatMap((c): readonly string[] => c.sections);
  assert.equal(new Set(all).size, all.length);
  for (const c of CHAPTERS) assert.ok(ROOMS.some((r) => r.slug === c.room));
});

void test("the owner's order holds inside a chapter, never across one", () => {
  const own = keys("hero", "faq", "status", "skills", "services", "about");
  assert.deepEqual(
    byChapter(HOME, own),
    keys("hero", "skills", "about", "faq", "services", "status"),
  );
});

void test("other pages keep their order, even with the same keys", () => {
  const crocbyte = keys("faq", "about");
  assert.equal(chapterAt({ app: "hub", page: "crocbyte" }, "about"), -1);
  assert.deepEqual(byChapter({ app: "hub", page: "crocbyte" }, crocbyte), crocbyte);
});

void test("without rows of the owner the page starts in the order of the chapters", () => {
  assert.deepEqual(
    startOrder(keys("hero", "contact", "depth", "about", "banners")),
    keys("hero", "about", "depth", "banners", "contact"),
  );
});
