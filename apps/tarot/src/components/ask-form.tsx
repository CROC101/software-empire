import { Button, cn, useReducedMotionAfterMount } from "@empire/ui";
import { useId, useRef, useState, type Ref } from "react";
import { Link } from "react-router";
import { useTarotData } from "@/lib/data";
import { SPREAD_IDS, SPREADS, TOPICS, type SpreadId, type Topic } from "@/lib/reading";
import { signInUrl, useSession } from "@/lib/session";
import { Coin } from "./coin";
import { Phrases } from "./phrases";
import { Title } from "./ritual";
import { RadioChip } from "./radio-chip";
import { SpreadMini } from "./spread-mini";

/** The question on a slip of paper, what it is about, and how the cards will lie. */
export function AskForm({
  heading,
  spread,
  onSpread,
  topic,
  onTopic,
  question,
  onQuestion,
  form,
  onStart,
}: {
  heading: Ref<HTMLHeadingElement>;
  spread: SpreadId;
  onSpread: (spread: SpreadId) => void;
  topic: Topic;
  onTopic: (topic: Topic) => void;
  question: string;
  onQuestion: (question: string) => void;
  form: Ref<HTMLFormElement>;
  onStart: () => void;
}) {
  const id = useId();
  const slip = useRef<HTMLTextAreaElement>(null);
  const [missing, setMissing] = useState(false);
  const calm = useReducedMotionAfterMount();
  const { user, ready } = useSession();
  const { status, failed } = useTarotData();
  const def = SPREADS[spread];
  const yesno = spread === "yesno";
  const wrong = missing && yesno && !question.trim();
  const blocked = def.cost > 0 && (!status || status.coins < def.cost);

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        // the deck can be touched before the coins are there: then this shows what is missing
        if (blocked)
          e.currentTarget.lastElementChild?.scrollIntoView({
            block: "center",
            behavior: calm ? "auto" : "smooth",
          });
        else if (yesno && !question.trim()) {
          setMissing(true);
          slip.current?.focus();
        } else onStart();
      }}
    >
      <Title heading={heading}>
        <Phrases>ตั้งคำถามในใจ แล้วเลือกไพ่</Phrases>
      </Title>

      <label htmlFor={id} className="mt-6 block text-sm font-medium">
        คำถาม{!yesno && <span className="font-normal"> (ไม่บังคับ)</span>}
      </label>
      <textarea
        ref={slip}
        id={id}
        rows={2}
        maxLength={120}
        value={question}
        aria-invalid={wrong}
        aria-describedby={wrong ? `${id}-wrong` : undefined}
        placeholder={yesno ? "เช่น ควรย้ายงานปีนี้ไหม" : "เช่น งานใหม่จะไปได้ดีไหม"}
        onChange={(e) => {
          onQuestion(e.currentTarget.value.replace(/\n/g, " "));
        }}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
          e.preventDefault();
          e.currentTarget.form?.requestSubmit();
        }}
        className="mt-1.5 field-sizing-content min-h-[4.75rem] w-full resize-none rounded-[3px] border border-border bg-card px-4 py-2.5 text-base leading-[1.75] text-card-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 aria-invalid:border-destructive"
      />
      {wrong && (
        <p id={`${id}-wrong`} role="alert" className="mt-1.5 text-sm font-medium text-destructive">
          กระดานใช่หรือไม่ ต้องมีคำถามหนึ่งข้อ
        </p>
      )}

      <fieldset className="mt-5" disabled={"topic" in def}>
        <legend className="text-sm font-medium">เรื่องที่อยากรู้</legend>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {TOPICS.map((t) => (
            <RadioChip
              key={t.id}
              name="topic"
              value={t.id}
              checked={topic === t.id}
              onChange={() => {
                onTopic(t.id);
              }}
            >
              {t.label}
            </RadioChip>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-5">
        <legend className="text-sm font-medium">กระดานไพ่</legend>
        <div className="mt-2 grid grid-cols-5 items-stretch">
          {SPREAD_IDS.map((s) => (
            <label key={s} className="group relative flex cursor-pointer flex-col">
              <input
                type="radio"
                name="spread"
                value={s}
                checked={spread === s}
                onChange={() => {
                  onSpread(s);
                }}
                className="peer sr-only"
              />
              <span className="flex h-24 items-end justify-center rounded-t-[4px] pb-2 peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
                <SpreadMini id={s} unit={s === "celtic" || s === "love" ? 11 : 15} />
              </span>
              <span className="flex-1 border-t-2 border-border px-1 pt-2 text-center text-xs leading-snug text-balance text-muted-foreground transition-colors duration-200 group-hover:text-foreground peer-checked:border-foreground peer-checked:font-semibold peer-checked:text-foreground">
                <Phrases>{SPREADS[s].label}</Phrases>
              </span>
            </label>
          ))}
        </div>
        <p className="mt-4 flex items-baseline justify-between gap-4 text-base" aria-live="polite">
          <span>{def.blurb}</span>
          <Price cost={def.cost} />
        </p>
      </fieldset>

      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        {def.cost > 0 && ready && !user ? (
          <Button asChild className="tt-ink h-12 w-full px-6 text-base sm:w-auto">
            <a href={signInUrl(here(spread, topic))}>เข้าสู่ระบบเพื่อใช้เหรียญ</a>
          </Button>
        ) : (
          <Button
            type="submit"
            disabled={blocked}
            className="tt-ink h-12 w-full px-6 text-base sm:w-auto"
          >
            สับไพ่
          </Button>
        )}
        {def.cost > 0 && user && <Purse cost={def.cost} failed={failed} />}
      </div>
    </form>
  );
}

function Price({ cost }: { cost: number }) {
  return (
    <span className="flex shrink-0 items-center gap-1.5 font-medium tabular-nums">
      {cost === 0 ? (
        "ฟรี"
      ) : (
        <>
          <Coin className="size-4" /> {cost} เหรียญ
        </>
      )}
    </span>
  );
}

/** Whether the coins are enough, before anyone starts to shuffle. */
function Purse({ cost, failed }: { cost: number; failed: boolean }) {
  const { status, reload } = useTarotData();
  const link = "font-medium underline underline-offset-4";
  if (!status)
    return (
      <p className="text-sm" role="status">
        {failed ? (
          <>
            ดูยอดเหรียญไม่สำเร็จ{" "}
            <button type="button" className={cn(link, "min-h-6")} onClick={reload}>
              ลองใหม่
            </button>
          </>
        ) : (
          "กำลังดูยอดเหรียญของคุณ"
        )}
      </p>
    );
  if (status.coins >= cost) return <p className="text-sm">คุณมี {status.coins} เหรียญ</p>;
  return (
    <p className="text-sm leading-relaxed">
      ต้องใช้ {cost} เหรียญ คุณมี {status.coins}{" "}
      {status.checked_today ? (
        "พรุ่งนี้เช็กอินรับเพิ่มได้"
      ) : (
        <Link to="/#coins" className={link}>
          เช็กอินรับเหรียญวันนี้
        </Link>
      )}
    </p>
  );
}

/** This page with the choices already made, to come back to after signing in. */
function here(spread: SpreadId, topic: Topic) {
  const url = new URL(window.location.href);
  url.search = new URLSearchParams({ spread, topic }).toString();
  return url.href;
}
