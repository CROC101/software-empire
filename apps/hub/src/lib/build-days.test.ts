import assert from "node:assert/strict";
import { buildDays } from "./build-days.ts";

// run by `node --test`: a file passes when nothing throws
assert.deepEqual(
  buildDays([
    { name: "Hub", since: "2026-10-15" },
    { name: "Community", since: "2026-10-15" },
    { name: "Stream", since: "2026-11-18" },
  ]),
  [
    { date: "2026-10-15", names: ["Hub", "Community"] },
    { date: "2026-11-18", names: ["Stream"] },
  ],
);
assert.deepEqual(buildDays([]), []);
