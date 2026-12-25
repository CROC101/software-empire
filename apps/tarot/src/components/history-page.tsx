import { Button, cn } from "@empire/ui";
import { ChevronLeft, EyeOff, Undo2 } from "lucide-react";
import {
  startTransition,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  ViewTransition,
  type CSSProperties,
  type MouseEvent,
  type RefObject,
} from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { getReadings, hideReading } from "@/lib/api";
import { useTarotData } from "@/lib/data";
import { cardImage } from "@/lib/deck";
import { entryOf, whenOf, type Entry } from "@/lib/journal";
import { boundsOf, LAYOUT } from "@/lib/layout";
import { moonAt, moonLean, moonPath } from "@/lib/moon";
import { quietPose } from "@/lib/poses";
import type { Drawn } from "@/lib/reading";
import { signInUrl, useSession } from "@/lib/session";
import { useLargeCard } from "./large-card";
import { MoonMark } from "./moon-mark";
import { Phrases } from "./phrases";
import { barOf, QuietTable } from "./quiet-table";
import { Reading } from "./reading";
import { useStage } from "./scene";
import { CardFace, cardLabel } from "./tarot-face";

/*
 * The journal lies open on the cloth: every reading on the left page, the chosen one on the right.
 * A narrow screen holds one page at a time. The address says which reading is open (?r=), so it
 * can be linked to and Back works.
 */
export function HistoryPage() {
  const { user, ready } = useSession();
  const stage = useStage(quietPose);
  const { w } = stage;
  const book = w >= 768;
  const owl = { x: w * (book ? 0.415 : 0.3), y: book ? 250 : 166, h: book ? 118 : 66 };
  // the room main leaves, and from it the least height of a page
  const inner = Math.min(w, 1440) - (w < 640 ? 32 : w < 1024 ? 48 : 192);
  const least = Math.round(book ? inner * 0.56 : inner * 1.22);
  return (
    <section
      aria-labelledby="journal-title"
      className="relative"
      style={
        {
          paddingTop: (book ? 262 : 176) - barOf(w),
          "--tt-least": `${String(least)}px`,
        } as CSSProperties
      }
    >
      <QuietTable stage={stage} owl={owl} />
      {ready && <Journal key={user?.id ?? "guest"} signedIn={!!user} book={book} />}
    </section>
  );
}

// where the book is open, counted from the front: shut, the list alone, then entry 0, 1, 2
const SHUT = -2;

function Journal({ signedIn, book }: { signedIn: boolean; book: boolean }) {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [params] = useSearchParams();
  const { profile } = useTarotData();
  const large = useLargeCard();
  const frame = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const last = useRef<string>(null);

  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    getReadings()
      .then((rows) => {
        // as a transition, so the cover turns over by itself
        if (active)
          startTransition(() => {
            setEntries(rows.map(entryOf));
          });
      })
      .catch((e: unknown) => {
        console.error(e);
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [signedIn, attempt]);

  const wanted = params.get("r");
  const found = entries?.findIndex((e) => e.id === wanted) ?? -1;
  // two pages have room for the newest reading before you choose one
  const at = !entries ? SHUT : found < 0 && book && entries.length > 0 ? 0 : found;
  const entry = entries?.[at];

  // which way the leaf turns: on to an older entry, or back
  const [seen, setSeen] = useState({ at, from: at });
  if (seen.at !== at) setSeen({ at, from: seen.at });
  const turn = seen.at >= seen.from ? "tt-on" : "tt-back";

  // deep in a long reading another one starts at the top of the page again
  useLayoutEffect(() => {
    const top = frame.current?.getBoundingClientRect().top ?? 80;
    if (book && top < 64) window.scrollBy({ top: top - 80, behavior: "instant" });
  }, [book, at]);

  // one page at a time: what you came from is gone, so focus goes along
  useEffect(() => {
    if (book) return;
    if (entry) {
      last.current = entry.id;
      titleRef.current?.focus({ preventScroll: true });
    } else if (last.current) {
      document.getElementById(`r-${last.current}`)?.focus({ preventScroll: true });
    }
  }, [book, entry]);

  const hide = async (id: string, next: boolean) => {
    await hideReading(id, next);
    setHidden((was) => {
      const now = new Set(was);
      if (next) now.add(id);
      else now.delete(id);
      return now;
    });
  };

  const word = !entries && (
    <Word
      signedIn={signedIn}
      failed={failed}
      onRetry={() => {
        setFailed(false);
        setAttempt((n) => n + 1);
      }}
    />
  );
  const list = entries && (
    <Contents entries={entries} hidden={hidden} current={entry?.id} book={book} />
  );
  return (
    <>
      {!book && !failed && word}
      <div ref={frame} className="relative grid md:grid-cols-2">
        <div
          aria-hidden
          className="tt-cover absolute -top-2.5 -right-2 -bottom-3.5 -left-1.5 rounded-xl rounded-l-sm md:-right-3 md:left-1/2"
        />
        {book && (
          <>
            <ViewTransition
              name="tt-board"
              default="none"
              update={seen.from === SHUT ? "tt-on" : "none"}
            >
              <div
                aria-hidden
                className={cn(
                  "tt-cover absolute -top-2.5 right-1/2 -bottom-3.5 -left-3 rounded-l-xl",
                  !entries && "invisible",
                )}
              />
            </ViewTransition>
            <ViewTransition name="tt-left" default="none" update={turn}>
              <div className={cn("relative", entries && "tt-leaf tt-leaf-left")}>
                {list ?? <div className="pt-16 pr-6 lg:pt-12 lg:pr-12">{word}</div>}
              </div>
            </ViewTransition>
          </>
        )}
        <ViewTransition name="tt-right" default="none" update={turn}>
          <div className={cn("relative min-h-(--tt-least)", entries && "tt-leaf")}>
            {!entries ? (
              <>
                <Cover owner={profile?.nickname} />
                {!book && failed && word}
              </>
            ) : entry ? (
              <Page
                key={entry.id}
                entry={entry}
                hidden={hidden.has(entry.id)}
                onHide={(next) => hide(entry.id, next)}
                onLarge={large.open}
                titleRef={titleRef}
                book={book}
              />
            ) : (
              <>
                {!book && list}
                {entries.length === 0 && <Blank />}
              </>
            )}
          </div>
        </ViewTransition>
      </div>
      {large.dialog}
    </>
  );
}

const PAD = "px-4 py-6 sm:px-6 lg:px-12 lg:py-12";
const TITLE = "text-3xl leading-tight font-semibold lg:text-[2.75rem]";
const HAIR = "border-[color-mix(in_oklab,var(--foreground)_10%,transparent)]";

const LINE = cn("grid grid-cols-[2.5rem_minmax(0,1fr)_auto] gap-x-3 border-t py-4", HAIR);

/** Beside the shut book: why it is shut and what opens it. */
function Word({
  signedIn,
  failed,
  onRetry,
}: {
  signedIn: boolean;
  failed: boolean;
  onRetry: () => void;
}) {
  if (signedIn && !failed)
    return (
      <>
        <h1 id="journal-title" className={cn(TITLE, "max-md:sr-only")}>
          ประวัติการอ่านไพ่
        </h1>
        <p role="status" className="tt-late mt-4 max-md:sr-only">
          กำลังเปิดสมุดบันทึก
        </p>
      </>
    );
  return (
    <div
      className={
        failed
          ? // on a phone the cover fills the screen: a slip of paper lies on it
            "max-md:absolute max-md:inset-x-10 max-md:top-44 max-md:rotate-[0.8deg] max-md:rounded-[2px] max-md:bg-[var(--tt-paper)] max-md:p-5 max-md:text-[var(--tt-paper-ink)] max-md:shadow-[-1px_2px_4px_var(--tt-shade)] max-md:[--background:var(--tt-paper)] max-md:[--foreground:var(--tt-paper-ink)]"
          : "max-md:mb-10 max-md:pt-14"
      }
    >
      <h1 id="journal-title" className={cn(TITLE, failed && "max-md:sr-only")}>
        ประวัติการอ่านไพ่
      </h1>
      <p
        role={failed ? "alert" : undefined}
        className={cn("max-w-sm leading-relaxed text-pretty md:mt-4", !failed && "mt-4")}
      >
        <Phrases>
          {failed
            ? "โหลดประวัติไม่สำเร็จ ลองเปิดอีกครั้ง"
            : "เข้าสู่ระบบแล้วทุกครั้งที่เปิดไพ่จะถูกเก็บไว้ที่นี่ พร้อมคำถาม ไพ่ที่ออก และพระจันทร์ของคืนนั้น"}
        </Phrases>
      </p>
      {failed ? (
        <Button className="tt-ink mt-6 h-11 px-5" onClick={onRetry}>
          ลองใหม่
        </Button>
      ) : (
        <Button asChild className="tt-ink mt-6 h-11 px-5">
          <a href={signInUrl(window.location.href)}>เข้าสู่ระบบ</a>
        </Button>
      )}
    </div>
  );
}

/** The left page: every reading, newest first, under its month. */
function Contents({
  entries,
  hidden,
  current,
  book,
}: {
  entries: Entry[];
  hidden: ReadonlySet<string>;
  current?: string;
  book: boolean;
}) {
  const [today] = useState(() => whenOf(new Date()));
  const tonight = moonAt();
  const first = entries.at(-1);
  const count = entries.filter((e) => !hidden.has(e.id)).length;
  return (
    <div
      className={cn(
        PAD,
        book && "tt-thin-scrollbar sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto",
      )}
    >
      <h1 id="journal-title" className={TITLE}>
        ประวัติการอ่านไพ่
      </h1>
      {first ? (
        <p className="mt-2 text-sm text-muted-foreground tabular-nums">
          {/* the page asks for fifty */}
          {entries.length === 50 ? "50 ครั้งล่าสุด" : `${String(count)} ครั้ง ตั้งแต่${first.date}`}
        </p>
      ) : (
        <div className={cn(LINE, "mt-8 border-b")}>
          <Day day={today.day} weekday={today.weekday} phase={tonight.phase} />
          <p>
            คืนนี้{tonight.name}
            <span className="mt-1 block text-sm text-muted-foreground tabular-nums">
              สว่าง {tonight.percent}%
            </span>
          </p>
        </div>
      )}
      <ol className={cn(first && "mt-8")}>
        {entries.map((e, i) => (
          <li key={e.id}>
            {e.month !== entries[i - 1]?.month && (
              <h2 className={cn("pb-2 text-sm font-medium", i > 0 && "mt-8")}>{e.month}</h2>
            )}
            <Row entry={e} hidden={hidden.has(e.id)} current={e.id === current} book={book} />
          </li>
        ))}
      </ol>
    </div>
  );
}

function Day({ day, weekday, phase }: { day: string; weekday: string; phase: number }) {
  return (
    <span>
      <span className="block text-2xl leading-none font-semibold tabular-nums">{day}</span>
      <span className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
        {weekday}
        <MoonMark phase={phase} className="size-3.5" />
      </span>
    </span>
  );
}

function Row({
  entry: e,
  hidden,
  current,
  book,
}: {
  entry: Entry;
  hidden: boolean;
  current: boolean;
  book: boolean;
}) {
  return (
    <Link
      id={`r-${e.id}`}
      to={{ search: `?r=${e.id}` }}
      replace={book}
      preventScrollReset={book}
      state={book ? undefined : { list: true }}
      aria-current={current ? "true" : undefined}
      className={cn(
        LINE,
        "group relative outline-none",
        // the touch of light reaches a little past the text on both sides
        "before:pointer-events-none before:absolute before:-inset-x-2 before:inset-y-0 before:rounded-sm hover:before:bg-[color-mix(in_oklab,var(--foreground)_4%,transparent)] focus-visible:before:ring-2 focus-visible:before:ring-ring",
        hidden && "text-muted-foreground",
      )}
    >
      <Day day={e.day} weekday={e.weekday} phase={e.moon.phase} />
      <span className="min-w-0">
        <span
          className={cn(
            "line-clamp-2 leading-snug text-pretty [overflow-wrap:anywhere]",
            current && "font-semibold",
          )}
        >
          {e.title}
        </span>
        <span className="mt-1.5 flex flex-wrap gap-x-3 text-sm text-muted-foreground tabular-nums">
          {e.kind.map((k) => (
            <span key={k}>{k}</span>
          ))}
          <span>{e.time}</span>
          {hidden && <span className="text-foreground">ซ่อนแล้ว</span>}
        </span>
      </span>
      <span
        aria-hidden
        className={cn("flex pt-0.5 pr-1 md:max-lg:hidden", hidden && "opacity-40 grayscale")}
      >
        {e.cards.slice(0, 3).map((d, i) => (
          <img
            key={d.card.id}
            src={cardImage(d.card)}
            alt=""
            loading="lazy"
            decoding="async"
            className={cn(
              "tt-mini aspect-[420/731] w-6 rounded-[2px] object-cover",
              i > 0 && "-ml-3",
            )}
            style={
              {
                "--i": i,
                rotate: `${String((i - 1) * 5 + (e.cards.length === 1 ? 7 : 0))}deg`,
                boxShadow: "-1px 1px 2px var(--tt-shade)",
              } as CSSProperties
            }
          />
        ))}
      </span>
      {current && book && (
        <span
          aria-hidden
          className="tt-ribbon absolute top-5 -right-6 h-4 w-5 lg:-right-12 lg:w-11"
        />
      )}
    </Link>
  );
}

/** The right page: one reading as it was that evening. */
function Page({
  entry,
  hidden,
  onHide,
  onLarge,
  titleRef,
  book,
}: {
  entry: Entry;
  hidden: boolean;
  onHide: (next: boolean) => Promise<void>;
  onLarge: (drawn: Drawn) => void;
  titleRef: RefObject<HTMLHeadingElement | null>;
  book: boolean;
}) {
  const [raised, setRaised] = useState(-1);
  const { cards, spread, topic, moon } = entry;
  const single = cards.length === 1;
  const hide = <Hide hidden={hidden} onHide={onHide} />;
  return (
    <article className={cn(PAD, "@container")}>
      {!book && (
        <div className="-mt-2 mb-4 flex items-start justify-between gap-4">
          <BackToList />
          {hide}
        </div>
      )}
      <div className="relative flex items-start justify-between gap-4">
        <p className="flex items-center gap-3 text-sm leading-relaxed tabular-nums">
          <MoonMark phase={moon.phase} className="size-10" />
          <span>
            <span className="block font-medium">
              {entry.date} <span className="whitespace-nowrap">{entry.time} น.</span>
            </span>
            <span className="block text-muted-foreground">
              {moon.name} สว่าง {moon.percent}%
            </span>
          </span>
        </p>
        {book && hide}
      </div>
      <h2
        ref={titleRef}
        tabIndex={-1}
        className="mt-7 text-2xl leading-snug font-semibold text-balance [overflow-wrap:anywhere] outline-none lg:text-3xl lg:leading-snug"
      >
        <Phrases>{entry.title}</Phrases>
      </h2>
      <p className="mt-2 flex flex-wrap gap-x-4 text-sm text-muted-foreground tabular-nums">
        {entry.kind.map((k) => (
          <span key={k}>{k}</span>
        ))}
        {entry.cost > 0 && <span>ใช้ {entry.cost} เหรียญ</span>}
      </p>
      <div
        className={cn(
          "mt-7",
          single && "@md:grid @md:grid-cols-[auto_minmax(0,1fr)] @md:gap-x-8 @md:*:last:mt-0",
        )}
      >
        <Kept entry={entry} raised={raised} onRaise={setRaised} onLarge={onLarge} />
        <div className="mt-8">
          <Reading
            cards={cards}
            shown={cards.length}
            spread={spread}
            topic={topic}
            raised={raised}
            pictures={cards.length > 3 ? "" : "hidden"}
            onRaise={setRaised}
            onLarge={onLarge}
          />
        </div>
      </div>
    </article>
  );
}

// laid down by hand: no two cards are quite straight
const TILT = [-0.9, 0.7, -0.4, 1.1, -0.7, 0.5, -1.1, 0.8, -0.5, 0.9];

/** The spread as it lay on the table. The same pictures open from the text, by keyboard too. */
function Kept({
  entry,
  raised,
  onRaise,
  onLarge,
}: {
  entry: Entry;
  raised: number;
  onRaise: (pick: number) => void;
  onLarge: (drawn: Drawn) => void;
}) {
  const box = boundsOf(entry.spread);
  const single = entry.cards.length === 1;
  return (
    <div className={cn(!single && "[container-type:inline-size]")}>
      <div
        className="relative"
        style={
          {
            "--u": single
              ? "9.5rem"
              : `min(${(100 / box.w).toFixed(3)}cqw, ${(30 / box.h).toFixed(3)}rem, 9rem)`,
            width: `calc(var(--u) * ${box.w.toFixed(3)})`,
            height: `calc(var(--u) * ${box.h.toFixed(3)})`,
          } as CSSProperties
        }
      >
        {entry.cards.map((d, i) => {
          const place = LAYOUT[entry.spread][i];
          if (!place) return null;
          return (
            <button
              key={d.card.id}
              type="button"
              // the text below has the same button for the keyboard
              tabIndex={-1}
              aria-label={`ดูไพ่ ${cardLabel(d)} เต็มจอ`}
              data-raised={raised === i}
              onPointerEnter={() => {
                onRaise(i);
              }}
              onPointerLeave={() => {
                onRaise(-1);
              }}
              onClick={() => {
                onLarge(d);
              }}
              className="tt-kept absolute aspect-[420/731] overflow-hidden rounded-[3.5%/2%] outline-none"
              style={
                {
                  "--r": `${String((TILT[i] ?? 0) + (place.crossed ? 90 : 0))}deg`,
                  width: "var(--u)",
                  left: `calc(var(--u) * ${(place.x - box.x - 0.5).toFixed(3)})`,
                  top: `calc(var(--u) * ${(place.y - box.y - 731 / 840).toFixed(3)})`,
                } as CSSProperties
              }
            >
              <CardFace drawn={d} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Hiding can be taken back as long as the page is open; next time the entry is gone. */
function Hide({ hidden, onHide }: { hidden: boolean; onHide: (next: boolean) => Promise<void> }) {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const press = () => {
    if (state === "busy") return;
    setState("busy");
    onHide(!hidden).then(
      () => {
        setState("idle");
      },
      (e: unknown) => {
        console.error(e);
        setState("failed");
      },
    );
  };
  // in the open book it takes the gap above the heading, so that nothing has to move for it
  const note = "w-44 pr-3 md:absolute md:top-full md:right-0 md:w-max md:pt-1 md:pr-0";
  return (
    <div className="-mr-3 flex flex-col items-end text-right text-sm">
      <Button
        variant="ghost"
        size="sm"
        aria-busy={state === "busy"}
        className="font-normal"
        onClick={press}
      >
        {hidden ? (
          <Undo2 strokeWidth={1.5} aria-hidden />
        ) : (
          <EyeOff strokeWidth={1.5} aria-hidden />
        )}
        {hidden ? "เลิกซ่อน" : "ซ่อนจากประวัติ"}
      </Button>
      <p role="status" className={cn(note, "text-muted-foreground")}>
        {hidden && state !== "failed" && "ซ่อนแล้ว เปิดสมุดครั้งหน้าจะไม่เห็นหน้านี้"}
      </p>
      {state === "failed" && (
        <p role="alert" className={note}>
          {hidden ? "เลิกซ่อน" : "ซ่อน"}ไม่สำเร็จ ลองใหม่อีกครั้ง
        </p>
      )}
    </div>
  );
}

function BackToList() {
  const from = useLocation().state as { list?: boolean } | null;
  const navigate = useNavigate();
  return (
    <Link
      to="/history"
      replace
      onClick={(e: MouseEvent) => {
        // you came from the list: step back to it, where you left it
        if (!from?.list || e.metaKey || e.ctrlKey) return;
        e.preventDefault();
        void navigate(-1);
      }}
      className="-ml-1 inline-flex h-9 items-center gap-1 rounded-md pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ChevronLeft className="size-[18px]" strokeWidth={1.5} aria-hidden />
      รายการทั้งหมด
    </Link>
  );
}

/** Nothing kept yet: the first page waits for its cards. */
function Blank() {
  return (
    <div className={cn(PAD, "max-md:pt-2")}>
      <svg
        viewBox="-4 -4 300 172"
        aria-hidden
        className="w-full max-w-60 fill-none stroke-current text-muted-foreground md:max-w-80"
        strokeWidth="1.25"
        strokeDasharray="5 5"
        strokeLinecap="round"
      >
        <rect x="2" y="6" width="88" height="153" rx="4" transform="rotate(-1.2 46 82)" />
        <rect x="102" y="4" width="88" height="153" rx="4" transform="rotate(.8 146 80)" />
        <rect x="202" y="7" width="88" height="153" rx="4" transform="rotate(-.5 246 83)" />
      </svg>
      <h2 className="mt-6 text-2xl leading-snug font-semibold md:mt-8 lg:text-3xl">
        หน้าแรกยังว่าง
      </h2>
      <p className="mt-2 max-w-sm leading-relaxed text-pretty">
        เปิดไพ่ครั้งแรกแล้ว ทั้งคำถาม ไพ่ที่ออก และพระจันทร์ของคืนนั้นจะอยู่ตรงนี้
      </p>
      <Button asChild className="tt-ink mt-6 h-11 px-5">
        <Link to="/read">ไปอ่านไพ่</Link>
      </Button>
    </div>
  );
}

const RAYS = Array.from({ length: 72 }, (_, i) => {
  const a = (i / 72) * Math.PI * 2;
  const end = i % 2 ? 112 : 138;
  const [x, y] = [Math.cos(a), Math.sin(a)];
  return `M${(x * 76).toFixed(1)} ${(y * 76).toFixed(1)}L${(x * end).toFixed(1)} ${(y * end).toFixed(1)}`;
}).join("");

/** The shut journal: plum like the card backs, tonight's moon on its cover. */
function Cover({ owner }: { owner?: string }) {
  const { phase } = moonAt();
  return (
    <div aria-hidden>
      <span className="tt-ribbon-end absolute right-[16%] -bottom-11 h-14 w-4" />
      <span className="tt-leaf-edge absolute right-1 -bottom-2.5 left-0 h-3" />
      <div className="tt-front-cover absolute -top-2.5 -right-2 bottom-0 -left-1.5 flex flex-col items-center gap-[7%] rounded-xl rounded-l-sm pt-[13%] pl-7 md:-right-3 md:left-0">
        <span className="absolute inset-4 left-11 rounded-md border border-current opacity-35 lg:inset-5 lg:left-12" />
        <span className="relative w-[min(17rem,64%)] -rotate-[0.6deg] rounded-[2px] bg-[var(--tt-paper)] p-1.5 text-center text-[var(--tt-paper-ink)] shadow-[-1px_2px_3px_color-mix(in_oklab,var(--em-ink-975)_40%,transparent)]">
          <span className="block border border-current/35 px-3 py-3 lg:py-4">
            <span className="block text-lg leading-snug font-semibold lg:text-xl">
              สมุดบันทึกไพ่
            </span>
            {owner ? (
              <span className="mt-1 block truncate text-sm">ของ {owner}</span>
            ) : (
              <span className="mx-auto mt-5 mb-1 block w-3/4 border-b border-dotted border-current" />
            )}
          </span>
        </span>
        <svg viewBox="-140 -140 280 280" className="relative w-[min(21rem,62%)]">
          <path d={RAYS} className="fill-none stroke-current" opacity="0.7" strokeLinecap="round" />
          <circle r="66" className="fill-none stroke-current" opacity="0.55" />
          <g transform={`rotate(${moonLean(phase).toFixed(1)})`}>
            <circle r="54" className="fill-none stroke-current" opacity="0.55" />
            <path d={moonPath(phase, 54)} className="fill-current" />
          </g>
        </svg>
      </div>
    </div>
  );
}
