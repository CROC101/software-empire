// Sheets of paper for the CrocNotes island: the app's own handwriting and its seven layouts.
// node labels-crocnotes.mjs <folder with hand-page.svg and hand-hand.svg> [path to playwright-core]
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const { chromium } = await import(process.argv[3] ?? "playwright-core");
const hand = (name) =>
  readFileSync(`${process.argv[2]}/${name}.svg`, "utf8").replace(/^<svg[^>]*>|<\/svg>\s*$/g, "");
const sticker = readFileSync(new URL("../../public/stickers/front.webp", import.meta.url)).toString(
  "base64",
);
const INK = "#17191c";
const MARK = ["#ffe35c", "#b5eca0", "#ffc2d6"]; // the three markers of the app

const paper = (w, h, step, first, margin) =>
  `<rect width="${w}" height="${h}" fill="#fbf6e8"/><g stroke="#8fb1d3" stroke-width="3">${Array.from(
    { length: 30 },
    (_, i) => first + i * step,
  )
    .filter((y) => y < h - 10)
    .map((y) => `<path d="M0 ${y}H${w}"/>`)
    .join(
      "",
    )}</g>${margin ? `<path d="M${margin} 0V${h}" stroke="#d4553f" stroke-width="4"/>` : ""}`;

const box = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14"/>`;
const note = (x, y, w, h, c) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${MARK[c]}" stroke-width="5"/>`;
const letter = (t, x, y, s = 90) =>
  `<text x="${x}" y="${y}" font-family="Leelawadee UI" font-weight="700" font-size="${s}" fill="${INK}" stroke="none" text-anchor="middle">${t}</text>`;

const LAYOUTS = {
  kanban: [40, 205, 370]
    .map(
      (x, i) =>
        box(x, 90, 140, 560) +
        note(x + 18, 125, 104, 92, i) +
        (i < 2 ? note(x + 18, 240, 104, 92, (i + 1) % 3) : "") +
        (i < 1 ? note(x + 18, 355, 104, 92, 2) : ""),
    )
    .join(""),
  kwl: [..."KWL"]
    .map(
      (t, i) =>
        box(40 + i * 165, 90, 140, 560) +
        letter(t, 110 + i * 165, 190) +
        `<path d="M${40 + i * 165} 225h140"/>`,
    )
    .join(""),
  swot: [..."SWOT"]
    .map(
      (t, i) =>
        box(40 + (i % 2) * 245, 80 + (i >> 1) * 290, 225, 265) +
        letter(t, 152 + (i % 2) * 245, 260 + (i >> 1) * 290, 150),
    )
    .join(""),
  week: Array.from(
    { length: 7 },
    (_, i) =>
      box(40, 70 + i * 84, 470, 70) +
      note(56 + ((i * 97) % 260), 84 + i * 84, 120 + ((i * 53) % 70), 42, i % 3),
  ).join(""),
  mind: `<path d="M275 360C210 300 190 230 130 190M275 360C340 300 370 230 430 190M275 360C190 390 160 470 120 520M275 360C360 400 390 470 435 520M275 360V130"/><ellipse cx="275" cy="360" rx="118" ry="72" fill="${MARK[0]}"/>${[
    [125, 180],
    [435, 180],
    [115, 530],
    [440, 530],
    [275, 110],
  ]
    .map(
      ([x, y], i) =>
        `<ellipse cx="${x}" cy="${y}" rx="74" ry="46" fill="${i % 2 ? MARK[1] : MARK[2]}"/>`,
    )
    .join("")}`,
  time: `<path d="M275 70V650"/>${[130, 260, 390, 520, 620].map((y, i) => `<circle cx="275" cy="${y}" r="20" fill="${MARK[i % 3]}"/><path d="M${i % 2 ? 235 : 315} ${y}H${i % 2 ? 60 : 490}M${i % 2 ? 60 : 315} ${y + 40}h${i % 2 ? 130 : 120}"/>`).join("")}`,
  venn: `<g fill-opacity="0.75"><circle cx="200" cy="300" r="155" fill="${MARK[0]}"/><circle cx="350" cy="300" r="155" fill="${MARK[2]}"/></g><circle cx="200" cy="300" r="155" fill="none"/><circle cx="350" cy="300" r="155" fill="none"/><path d="M90 540h370M90 600h250"/>`,
};

const wobble = `<filter id="w"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter>`;
const ART = {
  "crocnotes-page": [
    1400,
    900,
    paper(1400, 900, 195.5, 144.5, 0) +
      `<g transform="translate(30 -432) scale(1.65)">${hand("hand-page")}</g>`,
  ],
  "crocnotes-hand": [
    1400,
    900,
    paper(1400, 900, 237, 103, 0) +
      `<g transform="translate(250 -600) scale(2)">${hand("hand-hand")}</g>`,
  ],
  "crocnotes-card": [
    600,
    760,
    `<rect width="600" height="760" fill="#b3261e"/><rect x="26" y="26" width="548" height="708" rx="18" fill="#fbf1dc"/><image href="data:image/webp;base64,${sticker}" x="100" y="70" width="400" height="450"/><text x="300" y="640" font-family="Leelawadee UI" font-weight="700" font-size="76" fill="#b3261e" text-anchor="middle">สวัสดีปีใหม่</text>`,
  ],
  ...Object.fromEntries(
    Object.entries(LAYOUTS).map(([key, body]) => [
      `crocnotes-${key}`,
      [
        550,
        720,
        `${wobble}<rect width="550" height="720" fill="#fbf6e8"/><g filter="url(#w)" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">${body}</g>`,
      ],
    ]),
  ),
};

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, [w, h, body]] of Object.entries(ART)) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(
    `<style>*{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`,
  );
  await page.screenshot({ path: fileURLToPath(new URL(`labels/${name}.png`, import.meta.url)) });
}
await browser.close();
