/**
 * A note as the part of a link after `#`. Browsers never send that part to a server, so a
 * shared note is only seen by whoever has the link.
 */
import { INKS, LOOK, PAPERS, SIZE, type Look } from "./ink";

export type Note = { text: string; look: Look };

/** Stops a tiny link from unpacking into gigabytes. */
const MAX_BYTES = 400_000;

/** Settings from a link or from storage: anything unusable becomes the default. */
export function toLook(value: unknown): Look {
  const raw = (typeof value === "object" && value ? value : {}) as Partial<Look>;
  const whole = (n: unknown, or: number) =>
    typeof n === "number" && Number.isFinite(n) ? Math.round(n) : or;
  return {
    paper: PAPERS.find((paper) => paper === raw.paper) ?? LOOK.paper,
    ink: raw.ink && Object.hasOwn(INKS, raw.ink) ? raw.ink : LOOK.ink,
    size: Math.min(SIZE.max, Math.max(SIZE.min, whole(raw.size, LOOK.size))),
    seed: whole(raw.seed, LOOK.seed),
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
