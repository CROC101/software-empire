import assert from "node:assert/strict";
import { changes } from "./changes.ts";

// run by `node --test`: a file passes when nothing throws
assert.deepEqual(
  changes(
    { slug: "hub", status: "open", login: true },
    { slug: "hub", status: "off", login: true },
  ),
  ["status: open → off"],
  "only what changed, never the slug",
);
assert.deepEqual(
  changes({ text: "two" }, null),
  ["text: two → –"],
  "a removed field shows its old value",
);
assert.deepEqual(
  changes(null, { href: "/apps" }),
  ["href: – → /apps"],
  "a new field shows its value",
);
assert.deepEqual(changes({ n: 1 }, { n: 1 }), [], "no change, no lines");
