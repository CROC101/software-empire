// Run after pnpm build, with pnpm start running in a second terminal.
// This checks the exported HTML and local resources. Browser interaction tests are separate.
import assert from "node:assert/strict";
import { paths, clean, routeLabel } from "../src/lib/routes.ts";

const port = Number(process.env.PORT || 3291);
const origin = new URL("http://127.0.0.1:" + port);
const known = new Set(paths);
const images = new Map();
const links = new Set();
const errors = [];
const urls = paths.flatMap((path) => (path === "/" ? ["/"] : [path, path + "/"]));

async function request(path, method = "GET") {
  const url = new URL(path, origin);
  assert.equal(url.origin, origin.origin, "Only loopback requests are allowed");
  return fetch(url, { method, redirect: "manual", signal: AbortSignal.timeout(15000) });
}

async function audit(items, callback) {
  const queue = items.values();
  async function worker() {
    for (const path of queue) {
      try {
        await callback(path);
      } catch (error) {
        errors.push(path + ": " + error.message);
      }
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker));
}

// React escapes text and quoted attributes in the static HTML.
const entities = {
  "&amp;": "&",
  "&quot;": '"',
  "&#x27;": "'",
  "&#39;": "'",
  "&gt;": ">",
  "&lt;": "<",
};
function decode(value) {
  return value.replace(/&(amp|quot|#x27|#39|gt|lt);/g, (match) => entities[match]);
}

function inspectLinks(html, path) {
  const base = new URL(path, origin);
  for (const [tag, type] of html.matchAll(/<(a|img)\s[^>]*>/g)) {
    const attr = type === "a" ? /\shref="([^"]*)"/ : /\ssrc="([^"]*)"/;
    const value = attr.exec(tag)?.[1];
    assert.ok(value, "Missing URL in " + tag.slice(0, 100));
    const url = new URL(decode(value), base);
    if (type === "img") {
      if (url.protocol === "data:") continue;
      assert.equal(url.origin, origin.origin, "External image " + url.href);
      images.set(url.pathname + url.search, path);
    } else if (url.origin === origin.origin) {
      const target = clean(decodeURIComponent(url.pathname));
      if (known.has(target)) links.add(target);
      else if (/\sdownload(=|\s|>)/.test(tag)) images.set(url.pathname + url.search, path);
      else errors.push(path + ": unregistered link " + value);
    }
  }
}

async function inspectPage(path) {
  const missing = !known.has(clean(path));
  const response = await request(path);
  const html = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  assert.equal(response.status, missing ? 404 : 200, "HTTP " + response.status);
  assert.match(response.headers.get("content-type") || "", /^text\/html/);
  assert.ok(!html.includes("__next_error__"), "Next.js error page");
  if (missing) {
    assert.ok(
      html.includes('href="/routes/"') && html.includes('href="/"'),
      "Missing 404 navigation",
    );
  } else {
    const title = decode(html.match(/<title>([^<]+)<\/title>/i)?.[1] || "");
    assert.ok(
      path === "/"
        ? title.includes("Bosona")
        : title.startsWith(routeLabel(clean(path)) + " ·"),
      "Unexpected title " + title,
    );
    assert.ok(html.includes('data-ready="false"'), "Missing workspace");
  }
  const text = html
    .replace(/<(head|style|header|footer|nav)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  assert.ok(text.length >= 10, "Missing page content");
  inspectLinks(html, path);
}

async function inspectImage(path) {
  const response = await request(path, "HEAD");
  const label = "Image referenced by " + images.get(path);
  assert.equal(response.status, 200, label + " returned HTTP " + response.status);
  assert.match(response.headers.get("content-type") || "", /^image\//, label);
  assert.ok(Number(response.headers.get("content-length")) > 0, "Empty " + label);
}

// Fail immediately for an unavailable or stale preview, before scheduling the whole manifest.
await inspectPage("/");
await inspectPage("/missing-page-for-export-audit/");
await audit(urls.slice(1), inspectPage);
await audit([...images.keys()], inspectImage);
console.log(
  "Checked",
  paths.length,
  "routes across",
  urls.length,
  "URLs,",
  links.size,
  "internal link destinations,",
  images.size,
  "local images and the 404 page.",
);
if (errors.length) {
  for (const error of errors.slice(0, 30)) console.error(error);
  console.error(errors.length, "export audit failure(s)");
  process.exitCode = 1;
}
