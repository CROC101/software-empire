import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// A server component that calls a function exported from a "use client" file gets a stub that
// throws at runtime ("Attempted to call X() from the server"); the build does not catch it. That
// took /admin/content down on prod (cardKey). Client files export components and types only.
const src = import.meta.dirname;
const bad: string[] = [];
for (const rel of readdirSync(src, { recursive: true, encoding: "utf8" })) {
  if (!/\.tsx?$/.test(rel)) continue;
  const code = readFileSync(join(src, rel), "utf8");
  if (!/^["']use client["']/.test(code)) continue;
  for (const m of code.matchAll(/^export (?:async )?(?:const|let|function) ([a-z_$][\w$]*)/gm))
    bad.push(`${rel}: ${m[1]}`);
}
assert.deepEqual(bad, [], "move these out of the client module into a plain .ts file");
