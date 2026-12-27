// The opening film, drawn offline: the visitor's machine only plays a small video.
//   node scripts/house/world-film.mjs film <wide|tall> <night|dawn|day|dusk> <master.mkv> [half]
//   node scripts/house/world-film.mjs stills <wide,tall> <night,dawn,…> <folder> <second,second,…> [half]
// Needs Chrome with a real GPU (CHROME=…), esbuild (ESBUILD=…/package.json), Playwright (PLAYWRIGHT=file:///…/index.mjs) and
// Python with PyAV (PYTHON=…). The first run cuts the maps out of the NASA originals (NASA=folder, MAPS=folder for the cuts).
import { spawn } from "node:child_process";
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const [what, shapes, moods, out, ...rest] = process.argv.slice(2);
const half = rest.includes("half");
const seconds = rest.find((r) => r !== "half");
if (!["film", "stills"].includes(what) || !out)
  throw new Error("usage: see the first lines of this file");
const HUB = resolve(import.meta.dirname, "../..");
const NASA = process.env.NASA ?? resolve(HUB, "../../../_downloads/nasa-earth");
const MAPS = process.env.MAPS ?? `${NASA}-film`;
const FPS = 60;
const SAMPLES = Number(process.env.SAMPLES ?? (half ? 16 : 32));
const SIZE = { wide: [1920, 1080], tall: [1080, 2340] };

const pnpm = resolve(HUB, "../../node_modules/.pnpm");
const need = (name) => {
  const dir = readdirSync(pnpm)
    .filter((d) => d.startsWith(`${name}@`))
    .sort()
    .pop();
  return createRequire(join(pnpm, dir, "node_modules", name, "package.json"))(".");
};

/** Colours of the day with the lamps of the night in the fourth channel, cut to the four sizes that the film needs. */
async function cutMaps() {
  if (["world", "asia", "east", "home", "town"].every((n) => existsSync(join(MAPS, `${n}.raw`))))
    return;
  mkdirSync(MAPS, { recursive: true });
  const sharp = need("sharp");
  sharp.cache(false);
  sharp.concurrency(1);
  const cut = (file, [left, top, width, height], [w, h]) =>
    sharp(join(NASA, file), { limitInputPixels: false, sequentialRead: true })
      .extract({ left, top, width, height })
      .resize(w, h, { fit: "fill" })
      .removeAlpha()
      .raw()
      .toBuffer();
  // A lamp is yellow, the ground of the night photograph is bluish.
  const lamp = (px) => {
    const a = Buffer.allocUnsafe(px.length / 3);
    for (let i = 0; i < a.length; i++)
      a[i] = Math.max(0, Math.min(255, ((px[i * 3] - 0.62 * px[i * 3 + 2] - 3) / 104) * 255));
    return a;
  };
  const both = (day, night) => {
    const a = Buffer.allocUnsafe(night.length * 4);
    for (let i = 0; i < night.length; i++) {
      a[i * 4] = day[i * 3];
      a[i * 4 + 1] = day[i * 3 + 1];
      a[i * 4 + 2] = day[i * 3 + 2];
      a[i * 4 + 3] = night[i];
    }
    return a;
  };
  const NIGHT = "BlackMarble_2016_3km.jpg";
  const DAY = "world.topo.bathy.200401.3x5400x2700.jpg";
  const [NIGHT1, DAY1] = [
    "BlackMarble_2016_D1.jpg",
    "world.topo.bathy.200401.3x21600x21600.D1.jpg",
  ];
  const save = (name, data) => writeFileSync(join(MAPS, `${name}.raw`), data);
  const pair = async (day, night, box, nightBox, size) =>
    both(await cut(day, box, size), lamp(await cut(night, nightBox, size)));
  save("world", await pair(DAY, NIGHT, [0, 0, 5400, 2700], [0, 0, 13500, 6750], [5400, 2700]));
  save("asia", lamp(await cut(NIGHT, [8250, 1125, 4125, 3562], [4125, 3562])));
  save("east", await pair(DAY1, NIGHT1, ...Array(2).fill([0, 7200, 14400, 14400]), [3600, 3600]));
  const home = await pair(DAY1, NIGHT1, ...Array(2).fill([0, 15120, 5280, 6240]), [5280, 6240]);
  save("home", home);
  // The lamps from 98.4 to 99.6 degrees east and 19.4 to 18.2 north tell how dense the town is.
  save(
    "town",
    Buffer.from(
      { length: 288 * 288 },
      (_, i) => home[((1824 + Math.floor(i / 288)) * 5280 + 2016 + (i % 288)) * 4 + 3],
    ),
  );
}
await cutMaps();

const { build } = createRequire(process.env.ESBUILD ?? import.meta.url)("esbuild");
const js = (
  await build({
    entryPoints: [join(HUB, "../../packages/ui/src/lib/orbit/film.ts")],
    bundle: true,
    write: false,
    format: "esm",
  })
).outputFiles[0].text;

const page = (shape, mood) => {
  const [w, h] = SIZE[shape].map((n) => (half ? n / 2 : n));
  return `<!doctype html><canvas></canvas><script type=module>
import { createFilm, END } from "/film.js";
try {
  const draw = await createFilm(document.querySelector("canvas"),
    { width: ${w}, height: ${h}, tall: ${shape === "tall"}, mood: "${mood}", maps: "/maps", samples: ${SAMPLES} });
  window.end = END;
  window.shoot = async (t, name) => { await fetch("/frame/" + name, { method: "POST", body: draw(t) }) };
  document.title = "ready";
} catch (e) { console.error(e.message); document.title = "failed" }
</script>`;
};

let take = () => {};
const server = createServer((req, res) => {
  const url = req.url ?? "/";
  if (req.method === "POST") {
    const parts = [];
    req
      .on("data", (d) => parts.push(d))
      .on("end", () => take(url.slice(7), Buffer.concat(parts), () => res.end()));
  } else if (url.startsWith("/film/"))
    res.setHeader("content-type", "text/html").end(page(...url.slice(6).split("/")));
  else if (url === "/film.js") res.setHeader("content-type", "text/javascript").end(js);
  else if (url.startsWith("/maps/")) {
    // the name comes from the folder, never from the request
    const map = readdirSync(MAPS).find((name) => name === url.slice(6));
    if (map) createReadStream(join(MAPS, map)).pipe(res);
    else res.writeHead(404).end();
  } else res.writeHead(404).end();
}).listen(0, "127.0.0.1");
await new Promise((ok) => server.once("listening", ok));

const { chromium } = await import(process.env.PLAYWRIGHT ?? "playwright-core");
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"],
});

/** Ten bits to eight, with a dither so that no bands appear. */
function eight(raw) {
  const px = new Uint32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  const rgb = Buffer.allocUnsafe(px.length * 3);
  for (let i = 0; i < px.length; i++)
    for (let c = 0; c < 3; c++)
      rgb[i * 3 + c] = (((px[i] >>> (c * 10)) & 1023) * 255) / 1023 + Math.random();
  return rgb;
}

const started = Date.now();
const spent = () => `${((Date.now() - started) / 1000).toFixed(0)} s`;
try {
  for (const shape of shapes.split(","))
    for (const mood of moods.split(",")) {
      const [w, h] = SIZE[shape].map((n) => (half ? n / 2 : n));
      const tab = await browser.newPage({ viewport: { width: 200, height: 200 } });
      let trouble = "";
      tab.on(
        "console",
        (m) => m.type() === "error" && !m.text().includes("404") && (trouble += `${m.text()}\n`),
      );
      tab.on("pageerror", (e) => (trouble += `${e.message}\n`));
      await tab.goto(`http://127.0.0.1:${server.address().port}/film/${shape}/${mood}`);
      await tab.waitForFunction(() => document.title, null, { timeout: 600_000 });
      if ((await tab.title()) === "failed") throw new Error(trouble.slice(0, 2500));
      console.log(shape, mood, "scene ready after", spent());
      if (what === "stills") {
        const sharp = need("sharp");
        mkdirSync(out, { recursive: true });
        take = (name, raw, done) =>
          sharp(eight(raw), { raw: { width: w, height: h, channels: 3 } })
            .png({ compressionLevel: 6 })
            .toFile(join(out, `${name}.png`))
            .then(done);
        for (const s of seconds.split(","))
          await tab.evaluate(([t, n]) => window.shoot(t, n), [Number(s), `${shape}-${mood}-${s}`]);
      } else {
        const encoder = spawn(
          process.env.PYTHON ?? "python",
          [
            join(import.meta.dirname, "film-encode.py"),
            "master",
            out,
            String(w),
            String(h),
            String(FPS),
          ],
          { stdio: ["pipe", "inherit", "inherit"] },
        );
        const closed = new Promise((ok) => encoder.on("close", ok));
        take = (_, raw, done) =>
          encoder.stdin.write(raw) ? done() : encoder.stdin.once("drain", done);
        const frames = Math.round((await tab.evaluate(() => window.end)) * FPS);
        for (let i = 0; i < frames; i++) {
          await tab.evaluate((t) => window.shoot(t, "film"), i / FPS);
          if (i % 60 === 59) console.log(`${i + 1}/${frames} frames, ${spent()}`);
        }
        encoder.stdin.end();
        if ((await closed) !== 0) throw new Error("the encoder failed");
        console.log(out, (statSync(out).size / 1e6).toFixed(0), "MB");
      }
      if (trouble) console.log("page:", trouble.slice(0, 1500));
      await tab.close();
    }
} finally {
  await browser.close();
  server.close();
}
console.log("done after", spent());
