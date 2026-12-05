import assert from "node:assert/strict";
import { test } from "node:test";
import { answerFromSite, nearestFacts, stripThinking, systemPrompt } from "./croc-answer.ts";

const FACTS = [
  { q: "คิดราคายังไง", a: "คิดเป็นก้อน", tags: "ราคา ค่าจ้าง งบ เท่าไหร่" },
  { q: "ติดต่อยังไง", a: "ส่งอีเมล", href: "#contact", tags: "ติดต่อ อีเมล จ้าง" },
  { q: "Community คืออะไร", a: "โซเชียล", href: "/go/community", tags: "community โซเชียล แชต" },
];

test("matches Thai questions without spaces", () => {
  assert.equal(answerFromSite(FACTS, "ราคาเท่าไหร่ครับ")?.a, "คิดเป็นก้อน");
  assert.equal(answerFromSite(FACTS, "อยากติดต่อ")?.href, "#contact");
  assert.equal(answerFromSite(FACTS, "ติดต่อยังไงคะ")?.href, "#contact");
});

test("matches English names, any case", () => {
  assert.equal(answerFromSite(FACTS, "COMMUNITY?")?.href, "/go/community");
});

test("returns null for unrelated or empty questions", () => {
  assert.equal(answerFromSite(FACTS, "พยากรณ์อากาศพรุ่งนี้"), null);
  assert.equal(answerFromSite(FACTS, "  ?! "), null);
});

test("prompt carries every fact, thinking is stripped", () => {
  const p = systemPrompt(FACTS);
  for (const f of FACTS) assert.ok(p.includes(f.a));
  assert.equal(stripThinking("<think>hmm\nok</think>\nสวัสดี"), "สวัสดี");
});

test("the AI gets the nearest facts first, at most n", () => {
  assert.equal(nearestFacts(FACTS, "แชต community", 2)[0].href, "/go/community");
  assert.equal(nearestFacts(FACTS, "แชต community", 2).length, 2);
  assert.equal(nearestFacts(FACTS, "สวัสดี").length, FACTS.length);
});
