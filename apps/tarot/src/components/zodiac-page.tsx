import { Button, cn } from "@empire/ui";
import { Maximize2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState, ViewTransition, type CSSProperties } from "react";
import { Link } from "react-router";
import { useTarotData } from "@/lib/data";
import { ELEMENT_TH, elementOf, type Element } from "@/lib/deck";
import { moonAt } from "@/lib/moon";
import { wheelPose } from "@/lib/poses";
import { bangkokDay, dailyCard, interpret, type Drawn } from "@/lib/reading";
import { signInUrl, useSession } from "@/lib/session";
import { datesOf, degreeOf, harmony, SIGNS, signOf, type Sign } from "@/lib/zodiac";
import { Cast } from "./cast";
import { ElementMark, SignGlyph } from "./glyphs";
import { LargeCard } from "./large-card";
import { Owl } from "./owl";
import { useStage } from "./scene";
import { StandingCard, standWidth } from "./stand";
import { StarWheel, WHEEL } from "./star-wheel";
import { CardFace } from "./tarot-face";

const HARMONY = {
  same: (th: string) => `ไพ่ธาตุเดียวกับราศี${th} พลังของวันไหลง่าย ทำตามจังหวะตัวเองได้เลย`,
  help: (th: string) => `ธาตุของไพ่หนุนราศี${th} วันนี้มีแรงส่งจากข้างนอก`,
  pull: (th: string) => `ธาตุของไพ่ดึงไปคนละทางกับราศี${th} ใจเย็นและยืดหยุ่นไว้`,
};

/** Where the wheel, the owl, the card and the text go, in px from the top of the page. */
function place(w: number, h: number) {
  const bar = w < 1024 ? 56 : 64;
  const left = w < 640 ? 16 : w < 1024 ? 24 : Math.max(96, w / 2 - 624);
  const wide = w >= 1024 && w > h;
  const phone = w < 768;
  const u = Math.min(1100, Math.max(620, Math.min(h, w)));
  const r = Math.round(
    phone
      ? Math.min(w / 2 - 16, Math.max(128, h * 0.2))
      : wide
        ? Math.min(u * 0.27, w * 0.182)
        : u * 0.3,
  );
  const owl = phone ? 72 : u * 0.125;
  const perch = phone ? 132 : bar + 6 + owl;
  const wheel = { x: phone ? w / 2 : left + r + 6, y: perch + (r * WHEEL.perch) / 100 };
  const foot = wheel.y + (r * WHEEL.foot) / 100;
  const card = phone
    ? { x: w - left - 66, y: foot + 118, w: 104 }
    : wide
      ? { x: wheel.x + r * 1.2, y: Math.max(foot + 30, u * 0.93), w: u * 0.2 }
      : { x: w * 0.78, y: foot + 42, w: u * 0.25 };
  const beside = card.x + standWidth(card.w) / 2;
  return {
    bar,
    phone,
    wide,
    r,
    owl,
    perch,
    wheel,
    foot,
    card,
    text: {
      top: phone ? foot + 14 : wide ? u * 0.5 : card.y + 44,
      indent: wide ? beside + 40 - left : 0,
    },
  };
}

/** Half of the wheel's outline in radii, foot first, for its shadow. */
const OUTLINE = [
  [0.62, 0],
  [0.62, 0.1],
  [0.08, 0.14],
  [0.08, 0.24],
  [0.3, 0.31],
  [0.74, 0.57],
  [1, 1.05],
  [1, 1.53],
  [0.74, 2.01],
  [0.3, 2.27],
] as const;

export function ZodiacPage() {
  const { user, ready } = useSession();
  const { profile, loaded } = useTarotData();
  const stage = useStage(wheelPose);
  const { w, h } = stage;
  const [today] = useState(bangkokDay);
  const moon = moonAt();
  const sun = degreeOf(today);
  const own = profile?.birth_date ? signOf(profile.birth_date) : null;
  const [picked, setPicked] = useState<Sign | null>(null);
  const sign = picked ?? own ?? signOf(today);

  const drawn = useMemo(() => dailyCard(`sign:${sign.id}`, today), [sign.id, today]);
  const [openFor, setOpenFor] = useState<string | null>(null);
  const open = openFor === sign.id;
  // a card that is turning away keeps its picture until nobody can see it
  const [face, setFace] = useState(drawn);
  useEffect(() => {
    if (open) return;
    const wait = setTimeout(() => {
      setFace(drawn);
    }, 700);
    return () => {
      clearTimeout(wait);
    };
  }, [open, drawn]);
  const large = useRef<HTMLDialogElement>(null);

  const pick = (next: Sign) => {
    setPicked(next);
    setOpenFor(null);
  };
  const turnCard = (next: boolean) => {
    if (next) setFace(drawn);
    setOpenFor(next ? sign.id : null);
  };

  const { bar, phone, wide, r, owl, perch, wheel, foot, card, text } = place(w, h);

  const action = open ? (
    <div
      className="tt-settle mt-5 flex flex-wrap items-center gap-3"
      style={{ "--i": 4 } as CSSProperties}
    >
      <Button asChild className="tt-ink h-11 px-5">
        <Link to="/read">ถามไพ่ต่อ</Link>
      </Button>
      <Button variant="outline" className="h-11" onClick={() => large.current?.showModal()}>
        <Maximize2 className="size-4" strokeWidth={1.5} aria-hidden />
        ดูไพ่เต็มจอ
      </Button>
    </div>
  ) : (
    <p className="mt-5">
      <Button
        className="tt-ink h-11 px-5"
        onClick={() => {
          turnCard(true);
        }}
      >
        เปิดไพ่ราศี{sign.th}
      </Button>
    </p>
  );
  const head = open ? <CardName sign={sign} drawn={face} /> : <SignName sign={sign} own={own} />;
  const body = open ? (
    <CardText sign={sign} drawn={face} />
  ) : (
    <SignText sign={sign}>
      {((ready && !user) || (loaded && !own)) && (
        <p className="mt-5 max-w-prose text-sm text-balance text-muted-foreground">
          วันนี้ดวงอาทิตย์อยู่ราศี{signOf(today).th} หมุนวงล้อไปที่ราศีของคุณ หรือ
          {!user && (
            <>
              <a
                href={signInUrl(window.location.href)}
                className="whitespace-nowrap text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"
              >
                เข้าสู่ระบบ
              </a>{" "}
              แล้ว
            </>
          )}
          ใส่วันเกิดไว้ที่{" "}
          <Link
            to="/me"
            className="whitespace-nowrap text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"
          >
            หน้าฉัน
          </Link>{" "}
          <span className="whitespace-nowrap">แล้วนกฮูกจะหมุนให้เอง</span>
        </p>
      )}
    </SignText>
  );

  return (
    <>
      <section
        aria-labelledby="sign-title"
        className="relative"
        style={{ paddingTop: text.top - bar, minHeight: phone ? undefined : card.y + 56 - bar }}
      >
        <Cast
          stage={stage}
          things={[
            {
              x: wheel.x,
              y: foot - 2,
              size: r,
              length: r * (phone ? 0.3 : 0.48),
              half: OUTLINE,
              foot: [r * 0.65, phone ? 3 : 5],
            },
            {
              x: card.x,
              y: card.y - 2,
              size: standWidth(card.w),
              length: card.w * (phone ? 0.5 : 0.95),
              half: [
                [0.49, 0],
                [0.49, 0.02],
                [0.49, 1],
              ],
              foot: [standWidth(card.w) * 0.51, 4],
            },
          ]}
        />
        <div className="absolute left-1/2 w-0" style={{ top: -bar }}>
          <div className="absolute overflow-x-clip" style={{ left: -w / 2, width: w }}>
            <div className="absolute" style={{ left: wheel.x, top: wheel.y }}>
              <StarWheel
                r={r}
                sign={sign}
                own={own}
                sun={sun}
                phase={Number(moon.phase.toFixed(3))}
                onPick={pick}
              />
            </div>
            <ViewTransition name="tt-owl" share="tt-owl">
              <Owl
                className="absolute"
                style={{ left: wheel.x - (owl * 172) / 268 / 2, top: perch - owl, height: owl }}
              />
            </ViewTransition>
            <StandingCard
              {...card}
              phase={moon.phase}
              face={<CardFace drawn={face} />}
              open={open}
              onTurn={turnCard}
              label={open ? `ไพ่ราศี${sign.th} ${face.card.th}` : `แตะเพื่อเปิดไพ่ราศี${sign.th}`}
            />
          </div>
        </div>

        {phone ? (
          <div>
            {/* the text runs round the card */}
            <div
              aria-hidden
              className="float-right"
              style={{ width: standWidth(card.w) + 10, height: card.y + 14 - text.top }}
            />
            {head}
            {open ? body : action}
            {open ? action : body}
          </div>
        ) : wide ? (
          <div className="relative max-w-[30rem]" style={{ marginLeft: text.indent }}>
            {head}
            {body}
            {action}
          </div>
        ) : (
          <div className="relative grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-x-10">
            <div>
              {head}
              {action}
            </div>
            <div>{body}</div>
          </div>
        )}
      </section>

      <Legend sun={sun} phase={moon.phase} percent={moon.percent} />
      <Elements sign={sign} />
      <LargeCard ref={large} drawn={face} />
    </>
  );
}

function SignName({ sign, own }: { sign: Sign; own: Sign | null }) {
  return (
    <>
      <h1 id="sign-title" className="font-normal">
        ไพ่ประจำราศีวันนี้
      </h1>
      <h2 className="mt-1 text-4xl leading-tight font-semibold lg:text-5xl">ราศี{sign.th}</h2>
      {sign === own && (
        <p className="mt-1 flex items-center gap-2 text-sm">
          {/* the pin that marks it on the wheel */}
          <span
            aria-hidden
            className="size-2.5 rounded-full border border-[var(--tt-coin-dark)] bg-[var(--tt-coin)]"
          />
          ราศีของคุณ
        </p>
      )}
    </>
  );
}

function SignText({ sign, children }: { sign: Sign; children: React.ReactNode }) {
  return (
    <>
      <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2">
        <Fact term="ช่วงวันเกิด">
          <span className="tabular-nums">{datesOf(sign)}</span>
        </Fact>
        <Fact term="ธาตุประจำราศี">
          <InElement element={sign.element} />
        </Fact>
      </dl>
      <p className="mt-4 text-lg leading-relaxed text-pretty">{sign.trait}</p>
      {children}
    </>
  );
}

function CardName({ sign, drawn: { card } }: { sign: Sign; drawn: Drawn }) {
  return (
    <>
      <h1 id="sign-title" className="font-normal">
        ไพ่ประจำราศี{sign.th}วันนี้
      </h1>
      <h2 className="tt-settle mt-1 text-4xl leading-tight font-semibold lg:text-5xl">{card.th}</h2>
      <p className="tt-settle text-muted-foreground">{card.en}</p>
    </>
  );
}

function CardText({ sign, drawn }: { sign: Sign; drawn: Drawn }) {
  const { card, reversed } = drawn;
  const element = elementOf(card);
  return (
    <div aria-live="polite">
      <dl
        className="tt-settle mt-4 flex flex-wrap gap-x-8 gap-y-2"
        style={{ "--i": 1 } as CSSProperties}
      >
        <Fact term="ทิศไพ่">{reversed ? "ไพ่กลับหัว" : "ไพ่ตั้งตรง"}</Fact>
        <Fact term="ธาตุของไพ่">
          <InElement element={element} />
        </Fact>
        <Fact term="ธาตุประจำราศี">
          <InElement element={sign.element} />
        </Fact>
      </dl>
      <p
        className="tt-settle mt-4 text-lg leading-relaxed text-pretty whitespace-pre-line"
        style={{ "--i": 2 } as CSSProperties}
      >
        {interpret(drawn, "general")}
      </p>
      <p
        className="tt-settle mt-3 leading-relaxed text-pretty"
        style={{ "--i": 3 } as CSSProperties}
      >
        {HARMONY[harmony(sign.element, element)](sign.th)}
      </p>
      <p
        className="tt-settle mt-3 leading-relaxed text-pretty"
        style={{ "--i": 3 } as CSSProperties}
      >
        <span className="font-semibold">คำแนะนำ</span> {card.advice}
      </p>
    </div>
  );
}

const Fact = ({ term, children }: { term: string; children: React.ReactNode }) => (
  <div>
    <dt className="text-sm text-muted-foreground">{term}</dt>
    <dd className="font-medium">{children}</dd>
  </div>
);

const InElement = ({ element }: { element: Element }) => (
  <span className="flex items-center gap-1.5">
    <ElementMark element={element} className="size-4.5" />
    {ELEMENT_TH[element]}
  </span>
);

/** The wheel is a real instrument: what its marks mean, and what they say today. */
function Legend({ sun, phase, percent }: { sun: number; phase: number; percent: number }) {
  const signAt = (deg: number) => SIGNS[Math.floor((deg % 360) / 30)]?.th ?? "";
  const marks = [
    {
      mark: <circle cx="12" cy="12" r="5.4" fill="var(--tt-coin)" />,
      term: `ดวงอาทิตย์อยู่ราศี${signAt(sun)}`,
      text: "เส้นทองชี้จากดวงอาทิตย์ไปหาวันนี้ที่ขอบวง",
    },
    {
      mark: (
        <>
          <circle cx="12" cy="12" r="5.4" fill="none" stroke="currentColor" />
          <path d="M12 6.6a5.4 5.4 0 0 1 0 10.8z" fill="currentColor" />
        </>
      ),
      term: `ดวงจันทร์อยู่แถวราศี${signAt(sun + phase * 360)}`,
      text: `คืนนี้สว่าง ${String(percent)}% และเลื่อนไปราศีถัดไปทุกสองสามวัน`,
    },
    {
      mark: (
        <path
          d="M4 6v12M8 6v5M12 6v5M16 6v5M20 6v12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      ),
      term: "หนึ่งขีดคือหนึ่งวัน",
      text: "หาวันเกิดที่ขอบนอก ราศีที่อยู่ใต้วันนั้นคือราศีของคุณ",
    },
    {
      mark: (
        <>
          <path d="M7 16.4 12 9l5.6 3.4" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="5.6" cy="18" r="1.7" fill="currentColor" />
          <circle cx="12.8" cy="7.4" r="2.5" fill="currentColor" />
          <circle cx="19" cy="13.2" r="1.3" fill="currentColor" />
        </>
      ),
      term: "กลุ่มดาวอยู่ตรงที่จริง",
      text: "จุดใหญ่คือดาวที่สว่างกว่า ตรงกลางคือดาวฝั่งขั้วฟ้าเหนือ",
    },
  ];
  return (
    <section aria-labelledby="legend-title" className="mt-16 lg:mt-24">
      <h2 id="legend-title" className="text-2xl font-semibold lg:text-3xl">
        อ่านวงล้อ
      </h2>
      <dl className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2 xl:grid-cols-4">
        {marks.map(({ mark, term, text }) => (
          <div key={text} className="grid grid-cols-[1.5rem_1fr] content-start gap-x-3">
            <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
              {mark}
            </svg>
            <dt className="font-semibold">{term}</dt>
            <dd className="col-start-2 mt-0.5 text-sm text-pretty text-muted-foreground">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const SIDES: [string, [Element, Element]][] = [
  ["ไฟกับลมหนุนกัน", ["fire", "air"]],
  ["ดินกับน้ำหนุนกัน", ["earth", "water"]],
];

/** All twelve signs in words, on the two sides that decide how a card's element sits with them. */
function Elements({ sign }: { sign: Sign }) {
  return (
    <section aria-labelledby="elements-title" className="mt-16 lg:mt-24">
      <h2 id="elements-title" className="text-2xl font-semibold lg:text-3xl">
        ธาตุของสิบสองราศี
      </h2>
      <p className="mt-2 max-w-prose text-balance text-muted-foreground">
        ไพ่แต่ละใบก็มีธาตุของตัวเอง ถ้าอยู่ฝั่งเดียวกับราศีจะช่วยหนุน ถ้าอยู่คนละฝั่งจะดึงไปคนละทาง
      </p>
      <div className="mt-8 grid gap-y-12 lg:grid-cols-2">
        {SIDES.map(([name, elements], side) => (
          <div
            key={name}
            className={cn(
              side === 1 && "lg:border-l lg:border-dashed lg:border-[var(--tt-thread)] lg:pl-12",
              side === 0 && "lg:pr-12",
            )}
          >
            <h3 className="font-semibold">{name}</h3>
            <div className="mt-4 grid gap-x-8 gap-y-8 sm:grid-cols-2">
              {elements.map((element) => (
                <div key={element}>
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <ElementMark element={element} className="size-5 text-foreground" />
                    {ELEMENT_TH[element]}
                  </p>
                  <ul className="mt-2">
                    {SIGNS.filter((s) => s.element === element).map((s) => (
                      <li
                        key={s.id}
                        className={cn(
                          "flex items-center gap-3 border-t border-foreground/10 py-2.5",
                          s === sign && "font-semibold",
                        )}
                      >
                        <SignGlyph id={s.id} className="size-5" />
                        {s.th}
                        <span className="ml-auto text-sm font-normal whitespace-nowrap text-muted-foreground tabular-nums">
                          {datesOf(s)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-10 max-w-prose text-sm text-muted-foreground">
        ราศีนับแบบไทย (ดวงอาทิตย์ย้ายราศีราววันสงกรานต์) วันเปลี่ยนราศีอาจคลาดได้หนึ่งวัน
      </p>
    </section>
  );
}
