// Geometry for the site guide (@empire/ui site-guide.tsx): where the spotlight hole and the step card go.
// Pure, so the placement rules are tested without a browser.

/** Set when the visitor finishes or skips the guide; it never starts on its own again. */
export const GUIDE_SEEN = "em-guide-seen";
/** Dispatch on window to replay the guide (the help button in the header). */
export const GUIDE_EVENT = "em-site-guide";

export type Box = { x: number; y: number; w: number; h: number };

/** The hole around a target: padded, and cut to the screen so a tall section still fits. */
export function hole(r: Box, vw: number, vh: number, pad = 8, edge = 8): Box {
  const x = Math.max(r.x - pad, edge);
  const y = Math.max(r.y - pad, edge);
  const right = Math.min(r.x + r.w + pad, vw - edge);
  const bottom = Math.min(r.y + r.h + pad, vh - edge);
  return { x, y, w: Math.max(right - x, 0), h: Math.max(bottom - y, 0) };
}

/**
 * Top-left of the step card: below the hole when it fits, else above, else pinned to the
 * bottom of the screen (the hole is taller than what is left). No hole: centred.
 */
export function placeCard(
  target: Box | null,
  card: { w: number; h: number },
  vw: number,
  vh: number,
  gap = 14,
  gutter = 16,
): { x: number; y: number } {
  const clampX = (x: number) =>
    Math.min(Math.max(x, gutter), Math.max(vw - gutter - card.w, gutter));
  if (!target) return { x: clampX((vw - card.w) / 2), y: Math.max((vh - card.h) / 2, gutter) };
  const x = clampX(target.x + target.w / 2 - card.w / 2);
  const below = target.y + target.h + gap;
  if (below + card.h <= vh - gutter) return { x, y: below };
  const above = target.y - gap - card.h;
  if (above >= gutter) return { x, y: above };
  return { x, y: Math.max(vh - gutter - card.h, gutter) };
}

/** What the guide can read about this device; every field but width may be missing. */
export type Device = {
  memory?: number;
  cores?: number;
  width: number;
  saveData?: boolean;
  fps?: number;
};

/**
 * Whether the scene effects (season, festival, rain over the page) may stutter here. One weak
 * sign is not enough (many good phones report 4 GB), so the signs add up to a score.
 */
export function slowDevice(d: Device): boolean {
  let score = 0;
  if (d.saveData) score += 2;
  if (d.memory !== undefined) score += d.memory <= 2 ? 2 : d.memory <= 4 ? 1 : 0;
  if (d.cores !== undefined && d.cores <= 4) score += 1;
  if (d.width < 640) score += 1;
  if (d.fps !== undefined) score += d.fps < 40 ? 2 : d.fps < 52 ? 1 : 0;
  return score >= 2;
}
