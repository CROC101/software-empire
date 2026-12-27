// Re-shoots every real screen in public/previews at 2x, so the hub shows the systems as they are now.
// Public apps are shot from the live site; community, canva, versus and hardware need a session, so they
// are shot from localhost signed in with the local seed account (supabase/seed.sql): pnpm db:reset, hub on
// :3000, community :3001, canva :3006, versus :3011, hardware :3013. CrocNotes (:3012) opens on its studio.
// Needs Chrome. A base can be swapped with SHOT_<APP>=<url>.
//   pnpm --filter @empire/hub shots              every screen
//   pnpm --filter @empire/hub shots tarot m-     only files starting with "tarot" or "m-"
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUT = join(import.meta.dirname, "../public/previews");
const EMAIL = process.env.SHOT_EMAIL ?? "admin@empire.local";
const PASSWORD = process.env.SHOT_PASSWORD ?? "empire-demo-2026"; // local seed only
const CHROME =
  process.env.CHROME ??
  (process.platform === "win32"
    ? "C:/Program Files/Google/Chrome/Application/chrome.exe"
    : process.platform === "darwin"
      ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
      : "google-chrome");

const live = (app) => `https://crocwork-${app}.crocwork.workers.dev`;
const BASE = {
  hub: process.env.SHOT_HUB ?? live("hub"),
  community: process.env.SHOT_COMMUNITY ?? "http://localhost:3001",
  canva: process.env.SHOT_CANVA ?? "http://localhost:3006",
  toolboxes: process.env.SHOT_TOOLBOXES ?? live("toolboxes"),
  tarot: process.env.SHOT_TAROT ?? live("tarot"),
  design: process.env.SHOT_DESIGN ?? live("design"),
  commerce: process.env.SHOT_COMMERCE ?? live("commerce"),
  stream: process.env.SHOT_STREAM ?? live("stream"),
  versus: process.env.SHOT_VERSUS ?? "http://localhost:3011",
  hardware: process.env.SHOT_HARDWARE ?? "http://localhost:3013",
  crocnotes: process.env.SHOT_CROCNOTES ?? "http://localhost:3012",
};
const LOGIN = process.env.SHOT_LOGIN ?? "http://localhost:3000/login";

const DESKTOP = { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false };
const PHONE = { width: 390, height: 844, deviceScaleFactor: 2, mobile: true };
// the screen of the laptop on the first page (laptop-stage.tsx)
const LAPTOP = { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false };
const OPEN_STUDIO = `[...document.querySelectorAll("button, a")].find((e) => e.textContent.trim() === "สตูดิโอ")?.click()`;
// every file under /previews the hub uses (sections.tsx: DESKTOP_SHOTS, SHOTS, TUNNEL, LAPTOP)
const ALL = [
  ["hub.webp", "hub", "/", DESKTOP],
  ["community.webp", "community", "/feed", DESKTOP],
  ["canva.webp", "canva", "/", DESKTOP],
  ["toolboxes.webp", "toolboxes", "/", DESKTOP],
  ["tarot.webp", "tarot", "/", DESKTOP],
  ["design.webp", "design", "/", DESKTOP],
  ["m-community.webp", "community", "/feed", PHONE],
  ["m-messages.webp", "community", "/messages", PHONE],
  ["m-canva.webp", "canva", "/", PHONE],
  ["m-toolboxes.webp", "toolboxes", "/", PHONE],
  ["m-tools.webp", "toolboxes", "/tools", PHONE],
  ["m-commerce.webp", "commerce", "/", PHONE],
  ["m-tarot.webp", "tarot", "/", PHONE],
  ["m-design.webp", "design", "/", PHONE],
  ["m-stream.webp", "stream", "/", PHONE],
  ["home-community.webp", "community", "/feed", LAPTOP],
  ["home-canva.webp", "canva", "/", LAPTOP],
  ["home-toolboxes.webp", "toolboxes", "/", LAPTOP],
  ["home-tarot.webp", "tarot", "/", LAPTOP],
  ["home-design.webp", "design", "/", LAPTOP],
  ["home-commerce.webp", "commerce", "/", LAPTOP],
  ["home-stream.webp", "stream", "/", LAPTOP],
  ["home-versus.webp", "versus", "/", LAPTOP],
  ["home-hardware.webp", "hardware", "/", LAPTOP],
  ["home-crocnotes.webp", "crocnotes", "/", LAPTOP, OPEN_STUDIO],
  ["home-crocbyte.webp", "hub", "/crocbyte", LAPTOP],
];
const only = process.argv.slice(2);
const SHOTS = only.length ? ALL.filter(([f]) => only.some((o) => f.startsWith(o))) : ALL;
// a screen behind a session needs the seed sign-in first (localhost only, never a live account)
const needsLogin = SHOTS.some(([, app]) =>
  ["community", "canva", "versus", "hardware"].includes(app),
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(join(tmpdir(), "shots-"));
const PORT = 9341;
const chrome = spawn(CHROME, [
  "--headless=new",
  `--remote-debugging-port=${String(PORT)}`,
  `--user-data-dir=${profile}`,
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
  const run = (expression) =>
    call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }).then(
      (r) => r.result.value,
    );
  const open = async (url) => {
    await call("Page.navigate", { url });
    await sleep(1500);
    await run("document.fonts.ready.then(() => true)");
  };

  await call("Page.enable");
  await call("Network.enable");
  // apps that sync a "system" account preference into the shared cookie follow this
  await call("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-color-scheme", value: "light" }],
  });
  const lightCookies = async (url) => {
    for (const [name, value] of [
      ["em-theme", "light"],
      ["em-ambience", "off"],
      ["em-consent", "1"], // the hub's cookie notice would sit over the hero
    ]) {
      await call("Network.setCookie", { name, value, url });
    }
  };
  await lightCookies("http://localhost/");

  // first-visit intros (hub build tour, tarot splash + tour) would cover the screens, on every origin
  await call("Page.addScriptToEvaluateOnNewDocument", {
    source:
      "try { localStorage.setItem('house-intro', '1'); localStorage.setItem('em-intro-seen', '1'); localStorage.setItem('tt-intro', '1'); sessionStorage.setItem('tt-splash', '1') } catch {}",
  });

  if (needsLogin) {
    // sign in at the hub; the session cookie is shared by every localhost port
    await call("Emulation.setDeviceMetricsOverride", DESKTOP);
    await open(LOGIN);
    await run(`(() => {
      const set = (n, v) => {
        const el = document.querySelector('input[name="' + n + '"]');
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, v);
        el.dispatchEvent(new Event("input", { bubbles: true }));
      };
      set("email", ${JSON.stringify(EMAIL)});
      set("password", ${JSON.stringify(PASSWORD)});
      document.querySelector('button[name="intent"][value="signin"]').click();
    })()`);
    await sleep(4000);
    if ((await run("location.pathname")).startsWith("/login")) throw new Error("sign-in failed");
  }

  for (const [file, app, path, metrics, press] of SHOTS) {
    const url = BASE[app] + path;
    await call("Emulation.setDeviceMetricsOverride", metrics);
    await lightCookies(url); // canva writes the account's theme back into the shared cookie
    await open(url);
    await sleep(6500); // data, images and entrance animations settle
    if (press) {
      await run(press);
      await sleep(2500);
    }
    const { data } = await call("Page.captureScreenshot", { format: "webp", quality: 86 });
    writeFileSync(join(OUT, file), Buffer.from(data, "base64"));
    console.log(
      `${file}  ${url}  ${String(metrics.width * metrics.deviceScaleFactor)}x${String(metrics.height * metrics.deviceScaleFactor)}`,
    );
  }
  ws.close();
} finally {
  chrome.kill();
  await sleep(500);
  rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
}
