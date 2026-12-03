// Draws the link-preview card (1200x630) for every case study into public/og/<slug>.jpg.
// Chrome renders it, so Thai text shapes right and the colours are the real palette tokens.
// Needs Chrome installed, nothing else running. Re-run after changing src/lib/work.ts:
//   pnpm --filter @empire/hub og
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { WORK } from "../src/lib/work.ts";

const HUB = join(import.meta.dirname, "..");
const OUT = join(HUB, "public/og");
const file = (p) => pathToFileURL(p).href;
const pub = (p) => file(join(HUB, "public", p));
const CHROME =
  process.env.CHROME ??
  (process.platform === "win32"
    ? "C:/Program Files/Google/Chrome/Application/chrome.exe"
    : process.platform === "darwin"
      ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
      : "google-chrome");

const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${String(c.charCodeAt(0))};`);
// Thai has no spaces between words: break lines only where the copy has a space
const card = (w) => `<!doctype html><html lang="th"><head><meta charset="utf-8">
<link rel="stylesheet" href="${file(join(HUB, "../../packages/ui/src/palette.css"))}">
<style>
@font-face { font-family: Noto; src: url("${pub("fonts/NotoSansThai-Variable.woff2")}"); font-weight: 100 900; }
@font-face { font-family: Jakarta; src: url("${pub("fonts/PlusJakartaSans-Variable.woff2")}"); font-weight: 200 800; }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; overflow: hidden; font-family: Jakarta, Noto, sans-serif;
  background: var(--em-ink-975); color: var(--em-ink-0); position: relative; }
.sea { position: absolute; inset: auto 0 0 0; height: 300px; opacity: .7;
  background: linear-gradient(transparent, var(--em-blue-700) 70%, var(--em-blue-600)); }
.text { position: absolute; left: 72px; top: 64px; width: 620px; display: flex; flex-direction: column; gap: 22px; }
.brand { display: flex; align-items: center; gap: 12px; font-weight: 700; font-size: 26px; }
.brand img { height: 40px; }
.eyebrow { font-family: ui-monospace, monospace; font-size: 20px; letter-spacing: .2em;
  text-transform: uppercase; color: var(--em-sky-500); }
h1 { font-weight: 900; font-size: 92px; line-height: 1.02; letter-spacing: -.02em; }
p { font-family: Noto, sans-serif; font-size: 32px; line-height: 1.45; color: var(--em-ink-100); }
p span { white-space: nowrap; }
.who { position: absolute; left: 72px; bottom: 56px; font-family: Noto, sans-serif; font-size: 22px; color: var(--em-ink-300); }
.phone { position: absolute; right: 90px; top: 58px; width: 300px; height: 650px; border-radius: 44px;
  border: 10px solid var(--em-ink-800); overflow: hidden; transform: rotate(4deg);
  box-shadow: 0 30px 80px oklch(0 0 0 / .5); background: var(--em-ink-0); }
.phone img { width: 100%; height: 100%; object-fit: cover; object-position: top; }
</style></head><body>
<div class="sea"></div>
<div class="phone"><img src="${pub(w.shots[0].slice(1))}"></div>
<div class="text">
  <div class="brand"><img src="${pub("crocwork-logo.webp")}">crocwork.studio</div>
  <div class="eyebrow">case study · ${esc(w.tag)}</div>
  <h1>${esc(w.title)}</h1>
  <p>${w.pitch
    .split(" ")
    .map((phrase) => `<span>${esc(phrase)}</span>`)
    .join(" ")}</p>
</div>
<div class="who">ผลงานของ ศราวุฒิ ภูสี · Chiang Mai</div>
</body></html>`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(join(tmpdir(), "og-"));
const PORT = 9342;
const chrome = spawn(CHROME, [
  "--headless=new",
  `--remote-debugging-port=${String(PORT)}`,
  `--user-data-dir=${profile}`,
  "--allow-file-access-from-files",
  "--hide-scrollbars",
  "about:blank",
]);

try {
  let page;
  for (let i = 0; i < 40 && !page; i++) {
    await sleep(250);
    page = await fetch(`http://127.0.0.1:${String(PORT)}/json`)
      .then((r) => r.json())
      .then((t) => t.find((x) => x.type === "page"))
      .catch(() => undefined);
  }
  if (!page) throw new Error("Chrome did not start");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const call = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const n = ++id;
      const onMsg = (e) => {
        const d = JSON.parse(e.data);
        if (d.id !== n) return;
        ws.removeEventListener("message", onMsg);
        if (d.error) reject(new Error(`${method}: ${d.error.message}`));
        else resolve(d.result);
      };
      ws.addEventListener("message", onMsg);
      ws.send(JSON.stringify({ id: n, method, params }));
    });

  await call("Page.enable");
  await call("Emulation.setDeviceMetricsOverride", {
    width: 1200,
    height: 630,
    deviceScaleFactor: 1,
    mobile: false,
  });
  mkdirSync(OUT, { recursive: true });
  for (const w of WORK) {
    const html = join(profile, `${w.slug}.html`);
    writeFileSync(html, card(w));
    await call("Page.navigate", { url: file(html) });
    await sleep(800);
    await call("Runtime.evaluate", {
      expression:
        "Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())])",
      awaitPromise: true,
    });
    const { data } = await call("Page.captureScreenshot", { format: "jpeg", quality: 82 });
    writeFileSync(join(OUT, `${w.slug}.jpg`), Buffer.from(data, "base64"));
    console.log(`og/${w.slug}.jpg`);
  }
  ws.close();
} finally {
  chrome.kill();
  await sleep(500);
  rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
}
