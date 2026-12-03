import assert from "node:assert/strict";
import { test } from "node:test";
import { rss, updateId, UPDATES } from "./updates.ts";

void test("updates are newest first with real dates", () => {
  for (const u of UPDATES) assert.match(u.date, /^\d{4}-\d{2}-\d{2}$/);
  const dates = UPDATES.map((u) => u.date);
  assert.deepEqual(dates, [...dates].sort().reverse());
});

void test("every update has its own anchor", () => {
  const ids = UPDATES.map(updateId);
  assert.equal(new Set(ids).size, ids.length);
});

void test("rss escapes text and makes links absolute", () => {
  const xml = rss("https://x.test", [
    { date: "2026-12-03", title: "a < b & c", text: '"q"', href: "/work/stream", pr: 9 },
    { date: "2026-12-02", title: "no pr", text: "t" },
  ]);
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(xml.includes("<title>a &lt; b &amp; c</title>"));
  assert.ok(xml.includes("<description>&quot;q&quot;</description>"));
  assert.ok(xml.includes("<link>https://x.test/work/stream</link>"));
  assert.ok(
    xml.includes(
      '<guid isPermaLink="true">https://github.com/CROC101/software-empire/pull/9</guid>',
    ),
  );
  assert.ok(xml.includes('<guid isPermaLink="false">https://x.test/updates#d-2026-12-02</guid>'));
  assert.ok(xml.includes("<pubDate>Thu, 03 Dec 2026 05:00:00 GMT</pubDate>"));
  assert.ok(xml.includes("<link>https://x.test/updates#d-2026-12-02</link>"));
  assert.equal(xml.match(/<item>/g)?.length, 2);
});
