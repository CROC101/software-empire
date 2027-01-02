// Run after pnpm build. Checks that every local link and file named in the exported HTML exists in out/.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const out = join(import.meta.dirname, "..", "out");
const base = process.env.TEMPLATE_BASE || "";
const pages = readdirSync(out, { recursive: true }).filter((file) => String(file).endsWith(".html"));
const errors = new Set();
let checked = 0;

const entities = { "&amp;": "&", "&quot;": '"', "&#x27;": "'", "&#39;": "'" };
const decode = (value) => value.replace(/&(amp|quot|#x27|#39);/g, (match) => entities[match]);

for (const file of pages) {
  const html = readFileSync(join(out, file), "utf8").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  const folder = relative(out, join(out, file, "..")).replaceAll("\\", "/");
  for (const [, , value] of html.matchAll(/\s(href|src|poster)="([^"]*)"/g)) {
    const url = new URL(decode(value), `http://local.test${base}/${folder ? folder + "/" : ""}`);
    if (url.host !== "local.test") continue;
    checked += 1;
    const path = decodeURIComponent(url.pathname);
    if (!path.startsWith(base + "/")) errors.add(`${file}: outside the folder ${value}`);
    const target = join(out, path.slice(base.length));
    const found = existsSync(target) && (statSync(target).isFile() || existsSync(join(target, "index.html")));
    if (!found) errors.add(`${file}: missing ${value}`);
  }
}

assert.ok(pages.length > 20, "Run pnpm build first");
assert.equal(errors.size, 0, [...errors].slice(0, 40).join("\n"));
console.log(`${pages.length} pages, ${checked} links and files, nothing missing`);
