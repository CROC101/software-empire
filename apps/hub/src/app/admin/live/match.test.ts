import assert from "node:assert/strict";
import { test } from "node:test";
import { findTexts, words, type Box } from "./match.ts";

const el = (textContent: string, children: Box[] = []): Box => ({ textContent, children });

void test("words fold spaces and line breaks", () => {
  assert.equal(words("  ดู\n  ผลงาน \t"), "ดู ผลงาน");
});

void test("finds the one text-only element; skips repeats and markup", () => {
  const title = el("ระบบที่ผมสร้าง");
  const cta = el(" ดูผลงาน ");
  const mixed = el("ยังรันอยู่ตอนนี้", [el("ยังรัน"), el("อยู่ตอนนี้")]);
  const root = el("", [el("", [title, el("", [cta])]), el("ซ้ำ"), el("ซ้ำ"), mixed]);
  const found = findTexts(root, [
    "ระบบที่ผมสร้าง",
    "ดูผลงาน",
    "ซ้ำ",
    "ยังรันอยู่ตอนนี้",
    "ไม่มี",
    "",
  ]);
  assert.equal(found.get("ระบบที่ผมสร้าง"), title);
  assert.equal(found.get("ดูผลงาน"), cta);
  assert.equal(found.has("ซ้ำ"), false);
  assert.equal(found.has("ยังรันอยู่ตอนนี้"), false);
  assert.equal(found.size, 2);
});

void test("hidden copies do not count as repeats", () => {
  const heading = el("เกี่ยวกับผม");
  const menu = el("เกี่ยวกับผม");
  const found = findTexts(el("", [heading, menu]), ["เกี่ยวกับผม"], (e) => e !== menu);
  assert.equal(found.get("เกี่ยวกับผม"), heading);
});
