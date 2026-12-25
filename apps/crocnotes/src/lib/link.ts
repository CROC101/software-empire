/**
 * A note as the part of a link after `#`. Browsers never send that part to a server, so a
 * shared note is only seen by whoever has the link.
 */
import {
  ALIGNS,
  CROC,
  INKS,
  LATIN,
  LEADING,
  LOOK,
  STOCKS,
  MARKERS,
  PAPERS,
  SIZE,
  VARY,
  vary,
  type Look,
} from "./ink";

export type Note = { text: string; look: Look };

/** Stops a tiny link from unpacking into gigabytes. */
const MAX_BYTES = 400_000;

/** Settings from a link or from storage: anything unusable becomes the default. */
export function toLook(value: unknown): Look {
  const raw = (typeof value === "object" && value ? value : {}) as Partial<Look>;
  const whole = (n: unknown, or: number) =>
    typeof n === "number" && Number.isFinite(n) ? Math.round(n) : or;
  const within = (
    key: "size" | "leading" | "latin" | keyof typeof VARY,
    { min, max }: { min: number; max: number },
  ) => Math.min(max, Math.max(min, whole(raw[key], LOOK[key])));
  return {
    ...vary((key) => within(key, VARY[key])),
    landscape: raw.landscape === true,
    stock: raw.stock && Object.hasOwn(STOCKS, raw.stock) ? raw.stock : LOOK.stock,
    paper: PAPERS.find((paper) => paper === raw.paper) ?? LOOK.paper,
    ink: raw.ink && Object.hasOwn(INKS, raw.ink) ? raw.ink : LOOK.ink,
    size: within("size", SIZE),
    seed: whole(raw.seed, LOOK.seed),
    marker: raw.marker && Object.hasOwn(MARKERS, raw.marker) ? raw.marker : LOOK.marker,
    align: ALIGNS.find((align) => align === raw.align) ?? LOOK.align,
    leading: within("leading", LEADING),
    latin: within("latin", LATIN),
    grain: raw.grain === true,
    croc: CROC.find((croc) => croc === raw.croc) ?? LOOK.croc,
  };
}

export async function toHash({ text, look }: Note): Promise<string> {
  const stream = new Blob([JSON.stringify({ text, ...look })])
    .stream()
    .pipeThrough(new CompressionStream("deflate-raw"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `n=${btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "")}`;
}

/** The note in a link, or null when there is none or it is broken. */
export async function fromHash(hash: string): Promise<Note | null> {
  const packed = /^#?n=([\w-]+)$/.exec(hash)?.[1];
  if (!packed) return null;
  try {
    const binary = atob(packed.replaceAll("-", "+").replaceAll("_", "/"));
    const reader = new Blob([Uint8Array.from(binary, (c) => c.charCodeAt(0))])
      .stream()
      .pipeThrough(new DecompressionStream("deflate-raw"))
      .getReader();
    const decoder = new TextDecoder();
    let [json, size] = ["", 0];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_BYTES) {
        await reader.cancel();
        return null;
      }
      json += decoder.decode(value, { stream: true });
    }
    const raw = JSON.parse(json) as { text?: unknown } | null;
    return typeof raw?.text === "string" ? { text: raw.text, look: toLook(raw) } : null;
  } catch {
    return null;
  }
}
