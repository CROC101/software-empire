// Draws the app icon and the two hub tiles from the handwriting itself.
// Run from apps/goodnotes after changing hand.json: node tools/icon.mjs
import { Buffer } from "node:buffer";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { URL } from "node:url";

// sharp comes with the hub's Next.js
const hub = createRequire(new URL("../../hub/package.json", import.meta.url));
const sharp = createRequire(hub.resolve("next/package.json"))("sharp");
const { d, box } = JSON.parse(readFileSync("src/lib/hand.json", "utf8"))["ก"];

function tile({ paper, rule, margin, ink }) {
  const scale = 128 / (box[3] - box[1]);
  const x = 150 - ((box[0] + box[2]) / 2) * scale;
  const rules = [64, 128, 192].map((y) => `<path d="M0 ${y}H256" />`).join("");
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <clipPath id="c"><rect width="256" height="256" rx="56" /></clipPath>
    <g clip-path="url(#c)">
      <rect width="256" height="256" fill="${paper}" />
      <g stroke="${rule}" stroke-width="4">${rules}</g>
      <path d="M56 0V256" stroke="${margin}" stroke-width="6" />
      <path d="${d}" fill="${ink}" stroke="${ink}" stroke-width="${10 / scale}" stroke-linejoin="round"
        transform="translate(${x} 192) scale(${scale})" />
    </g>
  </svg>`);
}

const light = tile({ paper: "#fdfcf8", rule: "#c9d8ea", margin: "#e0605a", ink: "#1f4fb8" });
const dark = tile({ paper: "#1b2536", rule: "#34455f", margin: "#e87a74", ink: "#a9c6ff" });
await sharp(light).resize(64).png().toFile("public/icon.png");
await sharp(light).webp({ quality: 90 }).toFile("../hub/public/logos/goodnotes-light.webp");
await sharp(dark).webp({ quality: 90 }).toFile("../hub/public/logos/goodnotes-dark.webp");
