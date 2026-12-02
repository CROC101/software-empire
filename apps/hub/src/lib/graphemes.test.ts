import assert from "node:assert/strict";
import { graphemes } from "../../../../packages/ui/src/lib/graphemes.ts";

// run by `node --test`: the fast path must split exactly like Intl.Segmenter
const segment = (text: string) =>
  Array.from(new Intl.Segmenter("th", { granularity: "grapheme" }).segment(text), (s) => s.segment);

for (const text of [
  "",
  "ระบบที่ผมสร้าง",
  "ทำงานได้จริง",
  "น้ำใจ ผู้ที่ ก่ำ กำลัง",
  "Built for teams, 2026.",
  "é café naïve",
  "งานจริง 100% ใช้ได้จริง!",
  "hi 👋🏽 ok", // emoji: segmenter path
  "日本語", // other script: segmenter path
]) {
  assert.deepEqual(graphemes(text), segment(text), text);
}
