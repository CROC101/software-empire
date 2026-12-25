import { Button } from "@empire/ui";
import { useRef, useState, type CSSProperties, type Ref } from "react";
import { flushSync } from "react-dom";
import type { Drawn } from "@/lib/reading";
import { CardBack } from "./card-back";
import { FlipCard } from "./flip-card";
import { CardFace, cardLabel } from "./tarot-face";

/** One card as large as the screen allows, to turn by hand. Open it with `showModal()`. */
export function LargeCard({ ref, drawn }: { ref: Ref<HTMLDialogElement>; drawn: Drawn }) {
  return (
    <dialog
      ref={ref}
      aria-label={cardLabel(drawn)}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="tt-sheet m-auto max-h-none max-w-none overflow-visible bg-transparent text-[var(--em-ink-50)]"
      style={{ "--tt-dim": "92%" } as CSSProperties}
    >
      <FlipCard
        defaultFlipped
        front={<CardBack />}
        back={<CardFace drawn={drawn} />}
        hoverScale={1}
        radius={18}
        ariaLabel={`${cardLabel(drawn)} ลากเพื่อหมุนไพ่`}
        className="aspect-[420/731] h-[min(78dvh,calc(88vw*731/420))]"
      />
      <form method="dialog" className="mt-4 flex items-center justify-between gap-4">
        <p className="text-sm">ลากเพื่อหมุนไพ่ หรือแตะเพื่อพลิก</p>
        <Button className="h-10 bg-[var(--em-ink-0)] text-[var(--em-ink-950)] hover:bg-[var(--em-ink-100)]">
          ปิด
        </Button>
      </form>
    </dialog>
  );
}

/** For a page with many cards: `open(card)` from anywhere, `dialog` once in its markup. */
export function useLargeCard() {
  const ref = useRef<HTMLDialogElement>(null);
  const [drawn, setDrawn] = useState<Drawn>();
  return {
    open: (next: Drawn) => {
      flushSync(() => {
        setDrawn(next);
      });
      ref.current?.showModal();
    },
    dialog: drawn && <LargeCard key={drawn.card.id} ref={ref} drawn={drawn} />,
  };
}
