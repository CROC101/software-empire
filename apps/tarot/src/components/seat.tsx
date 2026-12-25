import { useState, type CSSProperties, type ReactNode } from "react";
import { moonAt } from "@/lib/moon";
import { quietPose } from "@/lib/poses";
import { barOf, QuietTable } from "./quiet-table";
import { useStage } from "./scene";
import { STAND, standWidth } from "./stand";

/**
 * A seat at the table: one stand on the left with whatever is in it, the page beside it. The page
 * is three parts: `head` beside the card, `aside` under it (on a phone: beside it, under the
 * head), and the children for the rest.
 */
export function Seat({
  stand,
  head,
  aside,
  children,
}: {
  stand: (place: { x: number; y: number; w: number; phase: number }) => ReactNode;
  head: ReactNode;
  aside?: ReactNode;
  children?: ReactNode;
}) {
  const stage = useStage(quietPose);
  const [moon] = useState(moonAt);
  const { w, h } = stage;
  const phone = w < 768;
  const cardW = phone ? 132 : w < 1024 ? 170 : Math.round(Math.min(264, Math.max(210, h * 0.26)));
  const standW = standWidth(cardW);
  // main's own left edge
  const edge = w < 640 ? 16 : w < 1024 ? 24 : Math.max(96, w / 2 - 624);
  const top = phone ? 112 : 140;
  const x = edge + standW / 2;
  const y = Math.round(top + (cardW * 731) / 420 + (standW * STAND.slot) / STAND.width);
  const start = phone ? 176 : 262;
  return (
    <div className="relative" style={{ paddingTop: start - barOf(w) }}>
      <QuietTable
        stage={stage}
        owl={{ x: w * (phone ? 0.64 : 0.72), y: phone ? 166 : 250, h: phone ? 66 : 118 }}
        things={[
          {
            x,
            y: y - 2,
            size: standW,
            length: phone ? 46 : 90,
            half: [
              [0.49, 0],
              [0.49, 0.02],
              [0.49, 1],
            ],
            foot: [standW * 0.51, 4],
          },
        ]}
      >
        {stand({ x, y, w: cardW, phase: moon.phase })}
      </QuietTable>
      <div
        className="grid grid-cols-[var(--stand)_minmax(0,1fr)] gap-x-5 md:grid-rows-[auto_1fr] md:gap-x-12 lg:gap-x-16"
        style={
          { "--stand": `${String(standW)}px`, "--room": `${String(y - start)}px` } as CSSProperties
        }
      >
        <div aria-hidden className="col-start-1 row-span-2 row-start-1 h-(--room) md:hidden" />
        <div className="col-start-2 row-start-1">{head}</div>
        <div className="col-start-2 md:col-start-1 md:row-span-2 md:row-start-1 md:pt-[calc(var(--room)+1.25rem)]">
          {aside}
        </div>
        <div className="col-span-2 md:col-span-1 md:col-start-2">{children}</div>
      </div>
    </div>
  );
}
