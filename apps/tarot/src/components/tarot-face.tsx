import { cn } from "@empire/ui";
import { cardImage } from "@/lib/deck";
import type { Drawn } from "@/lib/reading";

/** A card's name the way it is read aloud, with its way up. */
export const cardLabel = ({ card, reversed }: Drawn) =>
  `${card.th} (${card.en})${reversed ? " กลับหัว" : ""}`;

/** The printed side of a card, upside down when it was drawn that way. */
export function CardFace({ drawn, className }: { drawn: Drawn; className?: string }) {
  return (
    <img
      src={cardImage(drawn.card)}
      alt={cardLabel(drawn)}
      width={420}
      height={731}
      decoding="async"
      draggable={false}
      className={cn("size-full object-cover", drawn.reversed && "rotate-180", className)}
    />
  );
}
