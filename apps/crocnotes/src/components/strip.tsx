/** A strip of paper with the first lines on it, in real handwriting. */
import { memo, useMemo } from "react";
import type { Doc } from "@/lib/doc";
import { write, type Hand } from "@/lib/ink";

/** Safe: the pen draws paths, the words never reach the markup. */
export const Strip = memo(function Strip({
  doc,
  hand,
  height = 280,
  faint = false,
}: {
  doc: Pick<Doc, "text" | "look">;
  hand: Hand;
  height?: number;
  faint?: boolean;
}) {
  const svg = useMemo(
    () =>
      write(doc.text.slice(0, 240), doc.look, Object.keys(hand).length ? hand : undefined, {
        width: 560,
        height,
        left: 32,
        right: 32,
        bottom: 0,
      }).pages[0] ?? "",
    [doc.text, doc.look, hand, height],
  );
  return (
    <span
      className="gn-strip"
      data-empty={faint ? "" : undefined}
      aria-hidden
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
});
