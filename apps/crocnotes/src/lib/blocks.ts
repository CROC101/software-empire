/** Tables, charts and calendars typed as plain lines and drawn as SVG, plus picture filters. */
import { tr } from "./lang";

export const CHARTS = ["column", "bar", "line", "area", "pie", "donut", "ring"] as const;
export const FILTERS = ["mono", "sepia", "bright", "soft", "contrast", "vivid"] as const;

export type Box = { w: number; h: number; fill: string; line: string; weight: number };

const SERIES = ["#2a78d6", "#008300", "#e87ba4", "#eda100", "#1baf7a", "#eb6834"];
const INK = "#1f2937";

const safe = (text: string) =>
  text.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string,
  );

function words(x: number, y: number, size: number, text: string, anchor = "middle", ink = INK) {
  return `<text x="${x}" y="${y}" font-size="${Math.round(size)}" font-family="sans-serif" text-anchor="${anchor}" dominant-baseline="central" fill="${ink}">${safe(text)}</text>`;
}

/** words that stay inside their own cell however long they are */
function cell(x: number, y: number, w: number, h: number, size: number, text: string) {
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}">${words(w / 2, h / 2, size, text)}</svg>`;
}

export function table(text: string, box: Box): string {
  const rows = text
    .split("\n")
    .filter((r) => r.trim())
    .slice(0, 12)
    .map((r) => r.split("|").slice(0, 8));
  const across = Math.max(1, ...rows.map((r) => r.length));
  const [w, h] = [box.w / across, box.h / Math.max(1, rows.length)];
  const ink = box.line || INK;
  const edge = `stroke="${ink}" stroke-width="${box.weight}"`;
  return rows
    .map((row, y) =>
      Array.from({ length: across }, (_, x) => {
        const fill = y === 0 && box.fill ? box.fill : "#ffffff";
        const rect = `<rect x="${x * w}" y="${y * h}" width="${w}" height="${h}" fill="${fill}" ${edge}/>`;
        const size = Math.min(h * 0.5, 22);
        return rect + cell(x * w, y * h, w, h, size, (row[x] ?? "").trim());
      }).join(""),
    )
    .join("");
}

/** One row per line: a name, a comma, a number. */
export function rows(text: string): [string, number][] {
  return text
    .split("\n")
    .flatMap((line): [string, number][] => {
      const at = line.lastIndexOf(",");
      const value = Number(line.slice(at + 1).trim() || "x");
      if (!Number.isFinite(value)) return [];
      return [[line.slice(0, Math.max(at, 0)).trim(), Math.min(Math.max(value, 0), 1e9)]];
    })
    .slice(0, 12);
}

/** a slice of a circle from one share of the turn to another */
function arc(cx: number, cy: number, r: number, hole: number, from: number, to: number) {
  const at = (share: number, radius: number) => {
    const a = share * 2 * Math.PI - Math.PI / 2;
    return `${cx + radius * Math.cos(a)} ${cy + radius * Math.sin(a)}`;
  };
  // a whole circle cannot be one arc
  const end = Math.min(to, from + 0.9999);
  const big = end - from > 0.5 ? 1 : 0;
  const out = `M${at(from, r)}A${r} ${r} 0 ${big} 1 ${at(end, r)}`;
  if (!hole) return `${out}L${cx} ${cy}Z`;
  return `${out}L${at(end, hole)}A${hole} ${hole} 0 ${big} 0 ${at(from, hole)}Z`;
}

export function chart(text: string, style: string, box: Box): string {
  let data = rows(text);
  if (!data.length) return words(box.w / 2, box.h / 2, 16, tr("ยังไม่มีข้อมูล", "No data yet"));
  const { w, h } = box;
  const accent = box.fill || (SERIES[0] as string);
  const size = Math.max(10, Math.min(16, w / 28));

  if (style === "ring") {
    const [name, value] = data[0] as [string, number];
    const share = Math.min(value, 100) / 100;
    const [r, cx, cy] = [Math.min(w, h - 28) / 2, w / 2, (h - 28) / 2];
    return (
      `<path d="${arc(cx, cy, r, r * 0.72, 0, 1)}" fill="#e5e7eb"/>` +
      (share ? `<path d="${arc(cx, cy, r, r * 0.72, 0, share)}" fill="${accent}"/>` : "") +
      words(cx, cy, r * 0.42, `${value}%`) +
      words(cx, h - 12, size, name)
    );
  }

  if (style === "pie" || style === "donut") {
    if (data.length > SERIES.length) {
      const rest = data.slice(SERIES.length - 1).reduce((sum, [, v]) => sum + v, 0);
      data = [...data.slice(0, SERIES.length - 1), [tr("อื่นๆ", "Other"), rest]];
    }
    const total = data.reduce((sum, [, v]) => sum + v, 0) || 1;
    const r = Math.min(w * 0.55, h) / 2;
    let done = 0;
    return data
      .map(([name, value], i) => {
        const from = done / total;
        done += value;
        const colour = SERIES[i] as string;
        const y = h / 2 + (i - (data.length - 1) / 2) * size * 1.7;
        const hole = style === "donut" ? r * 0.6 : 0;
        return (
          (value
            ? `<path d="${arc(r, h / 2, r, hole, from, done / total)}" fill="${colour}" stroke="#ffffff" stroke-width="2"/>`
            : "") +
          `<rect x="${r * 2 + 16}" y="${y - size / 2}" width="${size}" height="${size}" rx="3" fill="${colour}"/>` +
          words(r * 2 + 22 + size, y, size, `${name} ${value}`, "start")
        );
      })
      .join("");
  }

  const top = Math.max(...data.map(([, v]) => v)) || 1;
  if (style === "bar") {
    const [band, left] = [h / data.length, w * 0.25];
    const thick = Math.min(band * 0.7, 36);
    return data
      .map(([name, value], i) => {
        const y = i * band + band / 2;
        const long = (value / top) * (w - left - size * 4);
        return (
          words(left - 8, y, size, name, "end") +
          `<rect x="${left}" y="${y - thick / 2}" width="${long}" height="${thick}" rx="4" fill="${accent}"/>` +
          words(left + long + 6, y, size, String(value), "start")
        );
      })
      .join("");
  }

  const floor = h - size * 2;
  const band = w / data.length;
  const points = data.map(([, value], i) => ({
    x: i * band + band / 2,
    y: floor - (value / top) * (floor - size * 2),
  }));
  const marks = data
    .map(([name, value], i) => {
      const { x, y } = points[i] as { x: number; y: number };
      return words(x, h - size, size, name) + words(x, y - size, size, String(value));
    })
    .join("");
  const axis = `<path d="M0 ${floor}H${w}" stroke="${box.line || INK}" stroke-width="1"/>`;
  if (style === "line" || style === "area") {
    const path = points.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join("");
    const under =
      style === "area"
        ? `<path d="${path}L${points.at(-1)?.x} ${floor}L${points[0]?.x} ${floor}Z" fill="${accent}" opacity="0.25"/>`
        : "";
    const dots = points
      .map((p) => `<circle cx="${p.x}" cy="${p.y}" r="4" fill="${accent}"/>`)
      .join("");
    return `${under}<path d="${path}" fill="none" stroke="${accent}" stroke-width="2"/>${dots}${axis}${marks}`;
  }
  const wide = Math.min(band * 0.7, 48);
  const bars = points
    .map((p) => {
      return `<rect x="${p.x - wide / 2}" y="${p.y}" width="${wide}" height="${floor - p.y}" rx="4" fill="${accent}"/>`;
    })
    .join("");
  return bars + axis + marks;
}

/** `month` is YYYY-MM; weeks start on Sunday. */
export function calendar(month: string, box: Box): string {
  const found = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month.trim());
  if (!found) return words(box.w / 2, box.h / 2, 16, tr("เลือกเดือน", "Pick a month"));
  const [year, m] = [Number(found[1]), Number(found[2]) - 1];
  const first = new Date(year, m, 1).getDay();
  const days = new Date(year, m + 1, 0).getDate();
  const weeks = Math.ceil((first + days) / 7);
  const title = new Date(year, m, 1).toLocaleDateString(tr("th-TH", "en-GB"), {
    month: "long",
    year: "numeric",
  });
  const names = tr("อา จ อ พ พฤ ศ ส", "Su Mo Tu We Th Fr Sa").split(" ");
  const [w, head] = [box.w / 7, box.h * 0.13];
  const h = (box.h - head * 2) / weeks;
  const ink = box.line || INK;
  const size = Math.min(h * 0.4, w * 0.4, 20);
  let out = `<rect width="${box.w}" height="${head}" fill="${box.fill || "#ffffff"}"/>`;
  out += words(box.w / 2, head / 2, head * 0.55, title);
  out += names.map((n, i) => words(i * w + w / 2, head * 1.5, size, n)).join("");
  for (let i = 0; i < weeks * 7; i++) {
    const [x, y] = [(i % 7) * w, head * 2 + Math.floor(i / 7) * h];
    out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${ink}" stroke-width="${box.weight}"/>`;
    const day = i - first + 1;
    if (day > 0 && day <= days) out += words(x + 6, y + size * 0.8, size, String(day), "start");
  }
  return out;
}

const tone = (slope: number, lift: number) =>
  `<feComponentTransfer>${["R", "G", "B"].map((c) => `<feFunc${c} type="linear" slope="${slope}" intercept="${lift}"/>`).join("")}</feComponentTransfer>`;

const RECIPES: Record<(typeof FILTERS)[number], string> = {
  mono: `<feColorMatrix type="saturate" values="0"/>`,
  sepia: `<feColorMatrix type="matrix" values="0.393 0.769 0.189 0 0 0.349 0.686 0.168 0 0 0.272 0.534 0.131 0 0 0 0 0 1 0"/>`,
  bright: tone(1.1, 0.08),
  soft: tone(0.8, 0.14),
  contrast: tone(1.35, -0.17),
  vivid: `<feColorMatrix type="saturate" values="1.7"/>`,
};

/** A filter's definition and the attribute that asks for it. */
export function filter(name: string): [string, string] {
  const recipe = RECIPES[name as (typeof FILTERS)[number]];
  if (!recipe) return ["", ""];
  return [
    `<filter id="gn-f-${name}" color-interpolation-filters="sRGB">${recipe}</filter>`,
    ` filter="url(#gn-f-${name})"`,
  ];
}
