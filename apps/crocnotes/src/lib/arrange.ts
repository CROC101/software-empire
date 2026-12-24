/** Moving, copying and removing whole pages. Typed text flows by itself and is not touched. */
import { MAX_BOXES, MAX_COMMENTS, type Box, type Comment, type PageNote } from "./doc";
import { MAX_ITEMS, MAX_PICTURES, type Item } from "./items";
import type { Stroke } from "./pen";

export type Layers = {
  strokes: Stroke[];
  boxes: Box[];
  items: Item[];
  comments: Comment[];
  notes: PageNote[];
};

/**
 * `order[n]` is the old page that becomes page n: left out means removed, twice means copied.
 * null: the copy would not fit in the document.
 */
export function arrange(layers: Layers, order: number[]): (Layers & { pages: number }) | null {
  const seen = new Set<string>();
  const take = <T extends { page: number }>(all: T[], old: number, page: number) =>
    all.filter((one) => one.page === old).map((one) => ({ ...one, page }));
  /** the second time an id comes by, it is a copy and needs its own */
  const own = <T extends { id: string }>(one: T): T => {
    if (!seen.has(one.id)) {
      seen.add(one.id);
      return one;
    }
    return { ...one, id: crypto.randomUUID() };
  };
  const strokes = order.flatMap((old, page) => take(layers.strokes, old, page));
  const boxes = order.flatMap((old, page) => take(layers.boxes, old, page).map(own));
  const items = order.flatMap((old, page) => take(layers.items, old, page).map(own));
  const comments = order.flatMap((old, page) => take(layers.comments, old, page).map(own));
  const notes = order.flatMap((old, page) => take(layers.notes, old, page).map(own));
  const pictures = items.reduce((sum, item) => sum + item.src.length, 0);
  if (comments.length > MAX_COMMENTS) return null;
  if (boxes.length > MAX_BOXES || items.length > MAX_ITEMS || pictures > MAX_PICTURES) return null;
  return { strokes, boxes, items, comments, notes, pages: order.length };
}
