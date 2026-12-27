// Small painted things that hang in the house: signs, tarot cards, the plan of the systems. node labels.mjs [path to playwright-core]
import { fileURLToPath } from "node:url";

const { chromium } = await import(process.argv[2] ?? "playwright-core");
const out = (name) => fileURLToPath(new URL(`labels/${name}.png`, import.meta.url));
const INK = "#1c2022";
const THAI = `font-family="Leelawadee UI, Noto Sans Thai" font-weight="700" text-anchor="middle"`;

const star = (x, y, r, n = 5, k = 0.42) =>
  `<polygon points="${Array.from({ length: n * 2 }, (_, i) => {
    const g = (i * Math.PI) / n - Math.PI / 2;
    const q = i % 2 ? r * k : r;
    return `${(x + q * Math.cos(g)).toFixed(1)},${(y + q * Math.sin(g)).toFixed(1)}`;
  }).join(" ")}"/>`;

const card = (paper, ink, inside) =>
  `<rect width="400" height="640" rx="26" fill="${paper}"/><rect x="20" y="20" width="360" height="600" rx="16" fill="none" stroke="${ink}" stroke-width="7"/><rect x="34" y="34" width="332" height="572" rx="10" fill="none" stroke="${ink}" stroke-width="2.5"/><g fill="${ink}">${inside}</g>`;

// The same places as the rooms: every system hangs on the one account in the middle.
const ROOMS = [
  ["Tarot", 500, 92],
  ["CrocNotes", 200, 210],
  ["CrocByte", 500, 226],
  ["Canvas", 800, 210],
  ["Community", 130, 355],
  ["Versus", 330, 392],
  ["Stream", 670, 392],
  ["Design", 870, 355],
  ["Commerce", 200, 520],
  ["Toolboxes", 500, 545],
  ["Hardware", 800, 520],
];

const ART = {
  open: [
    640,
    300,
    `<rect width="640" height="300" rx="40" fill="#1f4a3c"/><rect x="18" y="18" width="604" height="264" rx="28" fill="none" stroke="#f4ecd9" stroke-width="6"/><text x="320" y="205" ${THAI} font-size="170" fill="#f4ecd9">เปิด</text>`,
  ],
  onair: [
    800,
    210,
    `<rect width="800" height="210" fill="#c3301f"/><text x="400" y="148" ${THAI} font-size="118" fill="#fff6e6">ออกอากาศ</text>`,
  ],
  house: [
    1200,
    260,
    `<text x="600" y="190" ${THAI} font-size="176" fill="#f6e7c4">บ้านจระเข้</text>`,
  ],
  letters: [
    600,
    760,
    `<rect width="600" height="760" fill="#f7f1e1"/>${[..."กขคงจฉชซญ"].map((c, i) => `<text x="${110 + (i % 3) * 190}" y="${215 + Math.floor(i / 3) * 225}" ${THAI} font-size="170" fill="${["#a4432f", "#2f5d50", INK][(i * 2) % 3]}">${c}</text>`).join("")}`,
  ],
  sun: [
    400,
    640,
    card(
      "#f3e3bd",
      "#8a3b1e",
      `${star(200, 270, 150, 16, 0.66)}<circle cx="200" cy="270" r="84" fill="#f3e3bd"/><circle cx="200" cy="270" r="72"/><path d="M60 520q70-60 140 0t140 0v50H60z"/>`,
    ),
  ],
  moon: [
    400,
    640,
    card(
      "#1d2b4a",
      "#f0dca8",
      `<path d="M255 130a150 150 0 1 0 0 280a118 118 0 1 1 0-280z"/>${star(290, 270, 34)}${star(110, 470, 18)}${star(300, 480, 22)}<path d="M60 560q70-34 140 0t140 0" fill="none" stroke="#f0dca8" stroke-width="8"/>`,
    ),
  ],
  star: [
    400,
    640,
    card(
      "#e9efe4",
      "#1f4a3c",
      `${star(200, 260, 150, 8, 0.45)}${star(100, 470, 34, 8)}${star(300, 470, 34, 8)}${star(200, 530, 40, 8)}`,
    ),
  ],
  plan: [
    1000,
    640,
    `<rect width="1000" height="640" fill="#1d4a5c"/><g stroke="#ffffff" stroke-opacity=".12">${Array.from({ length: 24 }, (_, i) => `<path d="M${i * 42} 0v640M0 ${i * 42}h1000"/>`).join("")}</g><g fill="none" stroke="#f0e9d8" stroke-width="5">${ROOMS.map(([, x, y]) => `<path d="M500 318Q${(500 + x) / 2 + (y - 318) * 0.12} ${(318 + y) / 2 - (x - 500) * 0.06} ${x} ${y}" stroke-width="3" stroke-dasharray="11 9"/>`).join("")}</g>${ROOMS.map(([t, x, y]) => `<rect x="${x - 84}" y="${y - 30}" width="168" height="60" rx="12" fill="#1d4a5c" stroke="#f0e9d8" stroke-width="4"/><text x="${x}" y="${y + 10}" font-family="Segoe UI" font-weight="600" font-size="28" text-anchor="middle" fill="#f0e9d8">${t}</text>`).join("")}<circle cx="500" cy="318" r="42" fill="#ffb45e"/><path d="M486 306a14 14 0 1 1 28 0a14 14 0 0 1-9 13l5 21h-20l5-21a14 14 0 0 1-9-13z" fill="#1d4a5c"/>`,
  ],
  cert: [
    800,
    580,
    `<rect width="800" height="580" fill="#fbf6e6"/><rect x="26" y="26" width="748" height="528" fill="none" stroke="#2f5d50" stroke-width="10"/><rect x="46" y="46" width="708" height="488" fill="none" stroke="#c9a45c" stroke-width="4"/><g fill="#33424a"><rect x="230" y="120" width="340" height="30" rx="6"/><rect x="180" y="215" width="440" height="14" rx="6"/><rect x="220" y="250" width="360" height="14" rx="6"/><rect x="250" y="285" width="300" height="14" rx="6"/><rect x="120" y="450" width="180" height="6"/></g><circle cx="600" cy="430" r="52" fill="#c9a45c"/><g fill="#fbf6e6">${star(600, 430, 32)}</g>`,
  ],
  painting: [
    1200,
    800,
    `<rect width="1200" height="800" fill="#f2b04a"/><circle cx="880" cy="250" r="150" fill="#fbe9c0"/><path d="M0 560h1200v240H0z" fill="#1d4a5c"/><g fill="none" stroke="#f2b04a" stroke-width="12" stroke-linecap="round"><path d="M700 620h330M760 670h210M120 700h220M820 720h110M80 640h120"/></g><path d="M110 590C120 430 220 330 330 330c20-70 150-80 170 0 60 4 90 30 120 66l260 70c60 18 70 60 40 90z" fill="#1f5a45"/><path d="M430 520h470l-20 40H300z" fill="#f4ecd9"/><g fill="#f4ecd9">${Array.from({ length: 9 }, (_, i) => `<path d="M${480 + i * 46} 500l18 46l18-46z"/>`).join("")}</g><circle cx="415" cy="345" r="50" fill="#fbe9c0"/><circle cx="428" cy="348" r="24" fill="#1c2022"/><circle cx="850" cy="462" r="11" fill="#1c2022"/>`,
  ],
};

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, [w, h, body]] of Object.entries(ART)) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(
    `<style>*{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`,
  );
  await page.screenshot({ path: out(name), omitBackground: true });
}
await browser.close();
