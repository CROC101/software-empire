/** Headline words: effects and curves, drawn as SVG text in the device's own fonts. */
export const EFFECTS = [
  "plain",
  "shadow",
  "outline",
  "neon",
  "gradient",
  "arch",
  "dip",
  "circle",
] as const;
export const FONTS = ["sans", "serif", "mono", "cursive", "poster"] as const;

const STACKS: Record<string, string> = {
  sans: "system-ui, sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  mono: "Consolas, monospace",
  cursive: "'Segoe Script', 'Comic Sans MS', cursive",
  poster: "Impact, 'Arial Black', sans-serif",
};

const escape = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** letters that take up width: Thai vowels and tone marks above or below do not */
const width = (text: string) => text.replace(/\p{Mn}/gu, "").length || 1;

type Words = {
  id: string;
  text: string;
  w: number;
  h: number;
  fill: string;
  line: string;
  weight: number;
  style: string;
  frame: string;
};

export function title({ id, text, w, h, fill, line, weight, style, frame }: Words): string {
  const curved = style === "arch" || style === "dip" || style === "circle";
  const lines = curved ? [text.replace(/\n/g, " ")] : text.split("\n").slice(0, 8);
  const longest = Math.max(...lines.map(width));
  // how long the line the words sit on is, and how tall the letters may be
  const room = style === "circle" ? Math.PI * Math.min(w, h) * 0.75 : w * 0.95;
  const tall = curved ? h * (style === "circle" ? 0.14 : 0.3) : (h / lines.length) * 0.7;
  const size = Math.max(8, Math.round(Math.min(tall, room / (longest * 0.6))));
  const ref = `gn-t-${id.replace(/[^\w-]/g, "")}`;

  const font = `font-family="${STACKS[frame] ?? STACKS.sans}" font-size="${size}" font-weight="700" text-anchor="middle"`;
  const words = (paint: string) => {
    if (curved) {
      return `<text ${font} ${paint}><textPath href="#${ref}" startOffset="50%">${escape(lines[0] as string)}</textPath></text>`;
    }
    return lines
      .map((l, i) => {
        const y = Math.round((h / lines.length) * (i + 0.5) + size * 0.34);
        return `<text ${font} x="${w / 2}" y="${y}" ${paint}>${escape(l)}</text>`;
      })
      .join("");
  };

  const ink = fill || "none";
  const edge =
    weight && line ? ` stroke="${line}" stroke-width="${weight}" paint-order="stroke"` : "";
  const main = `fill="${ink}"${edge}`;
  const glow = line || fill || "#22d3ee";

  if (style === "shadow") {
    const off = Math.max(2, Math.round(size * 0.07));
    return `<g transform="translate(${off} ${off})" opacity="0.35">${words('fill="#000000"')}</g>${words(main)}`;
  }
  if (style === "outline") {
    const thick = Math.max(1, weight || Math.round(size * 0.04));
    return words(`fill="none" stroke="${fill || line || "#1f2937"}" stroke-width="${thick}"`);
  }
  if (style === "neon") {
    const halo = [0.3, 0.18, 0.08]
      .map((part, i) =>
        words(
          `fill="none" stroke="${glow}" stroke-width="${Math.round(size * part)}" stroke-linejoin="round" opacity="${0.15 + i * 0.2}"`,
        ),
      )
      .join("");
    return halo + words(`fill="${fill || "#ffffff"}"`);
  }
  if (style === "gradient") {
    return `<defs><linearGradient id="${ref}"><stop offset="0" stop-color="${fill || "#2563eb"}"/><stop offset="1" stop-color="${line || "#ec4899"}"/></linearGradient></defs>${words(`fill="url(#${ref})"`)}`;
  }
  if (curved) {
    const [cx, cy, rx, ry] = [w / 2, h / 2, w / 2 - size, h / 2 - size];
    const path =
      style === "arch"
        ? `M0 ${h * 0.8}Q${cx} ${-h * 0.2} ${w} ${h * 0.8}`
        : style === "dip"
          ? `M0 ${h * 0.35}Q${cx} ${h * 1.35} ${w} ${h * 0.35}`
          : `M${cx} ${cy + ry}A${rx} ${ry} 0 1 1 ${cx} ${cy - ry}A${rx} ${ry} 0 1 1 ${cx} ${cy + ry}`;
    return `<defs><path id="${ref}" d="${path}"/></defs>${words(main)}`;
  }
  return words(main);
}
