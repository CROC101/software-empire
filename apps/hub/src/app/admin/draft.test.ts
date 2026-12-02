import assert from "node:assert/strict";
import { plan, same, withDraft } from "./draft.ts";

// run by `node --test`: a file passes when nothing throws
assert.ok(
  same({ label: "Go", href: "/" }, { href: "/", label: "Go" }),
  "key order does not matter",
);
assert.ok(same(undefined, null), "no row and a reset are the same");
assert.ok(!same({ text: "a" }, { text: "b" }));

const live = [
  { key: "hero.title", kind: "text", value: { text: "old" } },
  { key: "hero.note", kind: "text", value: { text: "note" } },
];
assert.deepEqual(
  withDraft(live, [
    { key: "hero.title", kind: "text", value: { text: "new" } },
    { key: "hero.note", kind: "text", value: null },
    { key: "hero.cta", kind: "link", value: { label: "Go", href: "/" } },
  ]).map((r) => [r.key, r.value]),
  [
    ["hero.title", { text: "new" }],
    ["hero.cta", { label: "Go", href: "/" }],
  ],
  "the draft changes, removes and adds rows",
);

const { keep, drop } = plan(live, [
  { key: "hero.title", kind: "text", value: { text: "old" } },
  { key: "hero.note", kind: "text", value: null },
  { key: "hero.cta", kind: "text", value: null },
]);
assert.deepEqual(
  keep.map((w) => w.key),
  ["hero.note"],
  "only a real change stays in the draft",
);
assert.deepEqual(
  drop,
  ["hero.title", "hero.cta"],
  "a value equal to the live one leaves the draft",
);
