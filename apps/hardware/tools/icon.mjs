// Draws the app icon and the two hub logos. Run from apps/hardware: node tools/icon.mjs
import { Buffer } from "node:buffer";
import { createRequire } from "node:module";
import { URL } from "node:url";
const hub = createRequire(new URL("../../hub/package.json", import.meta.url));
const sharp = createRequire(hub.resolve("next/package.json"))("sharp");

// a case seen from its glass side: fan, graphics card, and the caliper line under the card
const svg = (back, ink, accent) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">
<rect width="256" height="256" rx="56" fill="${back}"/>
<g fill="none" stroke="${ink}" stroke-width="13" stroke-linejoin="round" stroke-linecap="round">
<rect x="58" y="42" width="140" height="172" rx="14"/><circle cx="104" cy="92" r="22"/></g>
<rect x="66" y="132" width="86" height="22" rx="5" fill="${ink}"/>
<path d="M152 174v20M190 174v20M152 184h38" fill="none" stroke="${accent}" stroke-width="10" stroke-linecap="round"/></svg>`;
const light = Buffer.from(svg("#f2f5fa", "#16233c", "#1f63e0"));
const dark = Buffer.from(svg("#16233c", "#f2f5fa", "#6ea3ff"));

await sharp(dark).resize(64).png().toFile("public/icon.png");
for (const [name, art] of [
  ["light", light],
  ["dark", dark],
])
  await sharp(art)
    .resize(256)
    .webp({ quality: 90 })
    .toFile(`../hub/public/logos/hardware-${name}.webp`);
