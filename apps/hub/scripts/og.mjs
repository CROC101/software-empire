// Draws the link-preview cards (1200x630): public/og.jpg for the hub and public/og/<slug>.jpg for
// every case study. Chrome renders them, so Thai text shapes right and the colours are the real tokens.
// Needs Chrome installed, nothing else running. Re-run after changing src/lib/work.ts or a room:
//   pnpm --filter @empire/hub og
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { subsystems } from "@empire/core/subsystems";
import { at, EYES } from "../src/lib/house.ts";
import { phrases, WORK } from "../src/lib/work.ts";

const HUB = join(import.meta.dirname, "..");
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
const page = (body) => `<!doctype html><html lang="th" class="dark"><head><meta charset="utf-8">
<link rel="stylesheet" href="${file(join(HUB, "../../packages/ui/src/palette.css"))}">
<link rel="stylesheet" href="${file(join(HUB, "../../packages/ui/src/sky.css"))}">
<link rel="stylesheet" href="${file(join(HUB, "src/app/globals.css"))}">
<link rel="stylesheet" href="${file(join(HUB, "src/app/house/house.css"))}">
<style>
@font-face { font-family: Noto; src: url("${pub("fonts/NotoSansThai-Variable.woff2")}"); font-weight: 100 900; }
@font-face { font-family: Jakarta; src: url("${pub("fonts/PlusJakartaSans-Variable.woff2")}"); font-weight: 200 800; }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; overflow: hidden; position: relative; padding: 0 56px;
  display: flex; align-items: center; justify-content: space-between;
  font: 400 27px/1.6 Jakarta, Noto, sans-serif; background: var(--em-ink-975); color: var(--em-ink-50); }
.words { position: relative; display: flex; flex-direction: column; justify-content: space-between; }
.brand { display: flex; align-items: center; gap: 12px; font-weight: 600; font-size: 26px; line-height: 40px; }
.brand img { height: 40px; }
h1 { font-weight: 600; letter-spacing: -.01em; }
p { color: var(--em-ink-300); }
p span { display: inline-block; text-wrap: balance; }
small { font-size: 18px; color: var(--em-ink-400); }
.room { height: 420px; width: 360px; }
.room h1 { font-size: 60px; line-height: 1.16; margin-bottom: 14px; }
.view { width: 672px; height: 420px; border-radius: 16px;
  outline: 1px solid color-mix(in oklab, var(--em-ink-50) 32%, transparent); }
.home { height: 526px; }
.home h1 { font-size: 78px; line-height: 1.24; margin-bottom: 20px; }
.home p { font-size: 25px; }
.picture { position: absolute; right: -8px; bottom: -6px; width: 690px; }
.picture img { display: block; width: 100%; }
.moon { position: absolute; left: 1064px; top: 108px; width: 62px; height: 62px; border-radius: 50%;
  background: radial-gradient(circle at 34% 34%, oklch(.84 .03 95) 0 11%, transparent 12%),
    radial-gradient(circle at 62% 58%, oklch(.86 .03 95) 0 8%, transparent 9%), oklch(.95 .03 95); }
.em-sky-stars { position: absolute; animation: none; }
</style></head><body>${body}</body></html>`;
const brand = `<div class="brand"><img src="${pub("crocwork-logo.webp")}">crocwork.studio</div>`;

const room = (w) =>
  page(`<div class="words room">
  ${brand}
  <div><h1>${esc(w.title)}</h1><p>${phrases(w.pitch)
    .map((phrase) => `<span>${esc(phrase)}</span>`)
    .join(" ")}</p></div>
  <small>ผลงานของ ศราวุฒิ ภูสี · Chiang Mai</small>
</div>
<img class="view" src="${pub(`house/night-${w.slug}.webp`)}">`);

const eye = (box) => {
  const place = Object.entries(at(box)).map(([side, value]) => `${side}:${value}`);
  return `<i class="house-eye" style="${place.join(";")}"><i class="house-pupil"></i></i>`;
};
// the words of the hero in src/lib/cms.ts, a file only the server can load
const home = () =>
  page(`<i class="em-sky-stars"></i><i class="em-sky-stars" data-near></i><i class="moon"></i>
<div class="picture"><img src="${pub("house/night.webp")}">${EYES.map(eye).join("")}</div>
<div class="words home">
  ${brand}
  <div><h1>บ้านนี้มี ${String(subsystems.length)} ห้อง<br>ลองใช้ได้จริง</h1>
  <p>ระบบที่ผมสร้างทำงานได้จริง ห้องละหนึ่งระบบ<br>ล็อกอินครั้งเดียว ใช้ได้ทุกระบบ</p></div>
  <small>ผลงานของ ศราวุฒิ ภูสี · Chiang Mai</small>
</div>`);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(join(tmpdir(), "og-"));
const PORT = 9342;
const chrome = spawn(CHROME, [
  "--headless=new",
  `--remote-debugging-port=${String(PORT)}`,
  `--user-data-dir=${profile}`,
  "--allow-file-access-from-files",
  "--hide-scrollbars",
  "--disable-lcd-text", // no coloured edges on the letters, JPEG smears them
  "about:blank",
]);

try {
  let tab;
  for (let i = 0; i < 40 && !tab; i++) {
    await sleep(250);
    tab = await fetch(`http://127.0.0.1:${String(PORT)}/json`)
      .then((r) => r.json())
      .then((t) => t.find((x) => x.type === "page"))
      .catch(() => undefined);
  }
  if (!tab) throw new Error("Chrome did not start");
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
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
  mkdirSync(join(HUB, "public/og"), { recursive: true });
  const cards = [["og.jpg", home()], ...WORK.map((w) => [`og/${w.slug}.jpg`, room(w)])];
  for (const [name, card] of cards) {
    const html = join(profile, "card.html");
    writeFileSync(html, card);
    await call("Page.navigate", { url: file(html) });
    await sleep(800);
    await call("Runtime.evaluate", {
      expression:
        "Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())])",
      awaitPromise: true,
    });
    const { data } = await call("Page.captureScreenshot", { format: "jpeg", quality: 82 });
    writeFileSync(join(HUB, "public", name), Buffer.from(data, "base64"));
    console.log(name);
  }
  ws.close();
} finally {
  chrome.kill();
  await sleep(500);
  rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
}
