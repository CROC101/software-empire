import { Button, cn } from "@empire/ui";
import { CircleHelp, Expand } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { interpret, SPREADS, yesNo, type Drawn, type SpreadId, type Topic } from "@/lib/reading";
import { CardBack } from "./card-back";
import { Sheet } from "./sheet";
import { CardFace, cardLabel } from "./tarot-face";

const NOTES = [
  "ไพ่ตั้งตรง คือพลังของไพ่ที่ไหลได้เต็มที่",
  "ไพ่กลับหัว คือพลังเดียวกันที่ติดขัด ล่าช้า หรือหันเข้าข้างใน ไม่ได้แปลว่าร้ายเสมอ",
  "คำสำคัญคือแก่นของไพ่ ลองถามตัวเองว่าคำไหนตรงกับเรื่องที่คิดอยู่",
  "คำทำนายเป็นมุมมองให้ทบทวน การตัดสินใจยังเป็นของคุณ",
];

/**
 * What the cards say, in the order of the spread. A closed card is turned here as well as on the
 * table, so the whole reading works from the keyboard.
 */
export function Reading({
  cards,
  shown,
  spread,
  topic,
  raised = -1,
  pictures,
  onShow,
  onRaise,
  onLarge,
  children,
}: {
  cards: readonly Drawn[];
  shown: number;
  spread: SpreadId;
  topic: Topic;
  /** the card that is lifted on the table */
  raised?: number;
  /** classes of the small pictures beside the text, for where the table is out of sight */
  pictures: string;
  onShow?: (shown: number) => void;
  onRaise?: (pick: number) => void;
  onLarge: (drawn: Drawn) => void;
  /** what can be done after the last card */
  children?: ReactNode;
}) {
  const help = useRef<HTMLDialogElement>(null);
  const positions = SPREADS[spread].positions;
  const many = cards.length > 1;
  const first = cards[0];
  return (
    <>
      {spread === "yesno" && first && shown > 0 && (
        <div className="tt-write mb-6">
          <p className="text-5xl leading-tight font-semibold lg:text-6xl">{yesNo(first).answer}</p>
          <p className="mt-2 text-base leading-relaxed text-pretty">{yesNo(first).note}</p>
        </div>
      )}
      <ol>
        {cards.map((d, i) => {
          const open = i < shown;
          const next = i === shown;
          return (
            <li
              key={d.card.id}
              data-card={i}
              onPointerEnter={() => {
                if (open) onRaise?.(i);
              }}
              className={cn(
                "flex scroll-mt-24 scroll-mb-28 gap-4 border-t border-[color-mix(in_oklab,var(--foreground)_10%,transparent)]",
                open || next ? "py-5" : "py-3",
              )}
            >
              <span className={cn("shrink-0 [perspective:700px]", pictures)}>
                <button
                  type="button"
                  disabled={!open && !next}
                  data-open={open}
                  onClick={() => {
                    if (open) onLarge(d);
                    else onShow?.(i + 1);
                  }}
                  aria-label={
                    open
                      ? `ดูไพ่ ${cardLabel(d)} เต็มจอ`
                      : `เปิดไพ่ใบที่ ${String(i + 1)} ${positions[i] ?? ""}`
                  }
                  className={cn(
                    "tt-turn relative block aspect-[420/731] rounded-[4px]",
                    open || next ? "w-[4.5rem]" : "w-9",
                  )}
                >
                  <span className="tt-side">
                    <CardBack />
                  </span>
                  <span className="tt-side">{open && <CardFace drawn={d} />}</span>
                </button>
              </span>
              <div className="min-w-0 flex-1">
                {many && (
                  <p
                    className={cn(
                      "flex gap-2 text-sm font-medium transition-colors",
                      raised === i || next ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    <span className="w-5 shrink-0 tabular-nums">{i + 1}</span>
                    {positions[i]}
                    {!open && !next && <span className="ml-auto font-normal">คว่ำอยู่</span>}
                  </p>
                )}
                {next && onShow && (
                  <Button
                    className={cn("tt-ink h-11 px-5", many && "mt-3")}
                    onClick={() => {
                      onShow(i + 1);
                    }}
                  >
                    เปิดไพ่{many ? `ใบที่ ${String(i + 1)}` : ""}
                  </Button>
                )}
                {open && (
                  <article className="tt-write">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="mt-1 text-2xl leading-snug font-semibold">{d.card.th}</h2>
                        <p className="text-sm text-muted-foreground">
                          {d.card.en}
                          {d.reversed && <span className="ml-3 text-foreground">กลับหัว</span>}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`ดูไพ่ ${cardLabel(d)} เต็มจอ`}
                        className="-mr-2"
                        onClick={() => {
                          onLarge(d);
                        }}
                      >
                        <Expand className="size-[18px]" strokeWidth={1.5} aria-hidden />
                      </Button>
                    </div>
                    <p className="mt-3 text-base leading-[1.85] text-pretty whitespace-pre-line">
                      {interpret(d, topic, cards.slice(0, i))}
                    </p>
                    <p className="mt-3 text-base leading-[1.85] text-pretty">
                      <span className="mr-2 font-semibold">คำแนะนำ</span>
                      {d.card.advice}
                    </p>
                    <ul
                      aria-label="คำสำคัญ"
                      className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground"
                    >
                      {d.card.keywords.map((k) => (
                        <li key={k}>{k}</li>
                      ))}
                    </ul>
                  </article>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap items-center gap-2 border-t border-[color-mix(in_oklab,var(--foreground)_10%,transparent)] pt-4">
        {onShow && cards.length - shown > 1 && (
          <Button
            variant="outline"
            className="h-11 bg-card px-5"
            onClick={() => {
              onShow(cards.length);
            }}
          >
            เปิดทั้งหมด
          </Button>
        )}
        {shown === cards.length && children}
        <Button
          variant="ghost"
          className="-ml-3 h-11 first:-ml-4"
          onClick={() => {
            help.current?.showModal();
          }}
        >
          <CircleHelp className="size-[18px]" strokeWidth={1.5} aria-hidden />
          อ่านไพ่ยังไง
        </Button>
      </div>
      <Sheet ref={help} title="อ่านไพ่ใบนี้ยังไง">
        <ul className="space-y-3 text-base leading-relaxed">
          {NOTES.map((note) => (
            <li key={note} className="text-pretty">
              {note}
            </li>
          ))}
        </ul>
        <form method="dialog" className="mt-6">
          <Button className="tt-ink h-11 w-full">เข้าใจแล้ว</Button>
        </form>
      </Sheet>
    </>
  );
}
