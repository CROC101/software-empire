import assert from "node:assert/strict";
import { test } from "node:test";
import { whatsNew, type Pull } from "./news.ts";

const pr = (number: number, title: string, merged_at: string | null, login = "CROC101"): Pull => ({
  number,
  title,
  html_url: `https://github.com/x/y/pull/${String(number)}`,
  merged_at,
  user: { login },
});

void test("keeps merged PRs only, newest first, without dependency bumps", () => {
  const list = whatsNew([
    pr(1, "feat(hub): old", "2026-11-01T00:00:00Z"),
    pr(2, "fix(commerce): closed unmerged", null),
    pr(3, "chore(deps): bump next", "2026-11-03T00:00:00Z", "dependabot[bot]"),
    pr(4, "fix(commerce): price rounding", "2026-11-05T00:00:00Z"),
  ]);
  assert.deepEqual(
    list.map((c) => c.number),
    [4, 1],
  );
});

void test("reads the conventional commit title", () => {
  const [a, b, c] = whatsNew([
    pr(1, "feat(hub)!: backup page", "2026-11-03T00:00:00Z"),
    pr(2, "docs: deploy guide", "2026-11-02T00:00:00Z"),
    pr(3, "Merge stuff", "2026-11-01T00:00:00Z"),
  ]);
  assert.deepEqual([a?.kind, a?.scope, a?.title], ["ใหม่", "hub", "backup page"]);
  assert.deepEqual([b?.kind, b?.scope, b?.title], ["อื่น ๆ", null, "deploy guide"]);
  assert.deepEqual([c?.kind, c?.scope, c?.title], ["อื่น ๆ", null, "Merge stuff"]);
});
