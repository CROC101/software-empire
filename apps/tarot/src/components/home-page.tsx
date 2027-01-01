import { Button, cn } from "@empire/ui";
import { Maximize2 } from "lucide-react";
import { useMemo, useRef, useState, ViewTransition, type CSSProperties } from "react";
import { Link } from "react-router";
import { project } from "@/lib/camera";
import { ELEMENT_TH, elementOf } from "@/lib/deck";
import { moonAt } from "@/lib/moon";
import { homePose } from "@/lib/poses";
import {
  bangkokDay,
  dailyCard,
  interpret,
  SPREAD_IDS,
  SPREADS,
  TOPICS,
  type Drawn,
  type Topic,
} from "@/lib/reading";
import { useSession } from "@/lib/session";
import { Announcement } from "./announce";
import { Cast } from "./cast";
import { CheckIn } from "./check-in";
import { Coin } from "./coin";
import { LargeCard } from "./large-card";
import { Owl, OWL_OUTLINE } from "./owl";
import { useStage } from "./scene";
import { Sheet } from "./sheet";
import { SpreadMini } from "./spread-mini";
import { StandingCard, standWidth } from "./stand";
import { CardFace, cardLabel } from "./tarot-face";

const thaiDate = new Intl.DateTimeFormat("th-TH", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "Asia/Bangkok",
});

const DISCLAIMER =
  "คำทำนายเพื่อความบันเทิงและการทบทวนตัวเอง ไม่ใช่คำแนะนำทางการแพทย์ การเงิน หรือกฎหมาย";

const TOPIC_BLURB: Record<Topic, string> = {
  general: "ชีวิตช่วงนี้",
  love: "ใจเขาใจเรา",
  work: "งานและเป้าหมาย",
  money: "รายรับรายจ่าย",
  study: "สอบและสมาธิ",
  health: "กายและใจ",
};

export function HomePage() {
  const { user, ready } = useSession();
  const who = user?.id ?? "guest";
  return (
    <>
      <Today key={who} who={who} ready={ready} />
      <div className="space-y-20 lg:space-y-28">
        <CheckIn />
        <Ask />
        <Announcement />
        <p className="max-w-prose text-sm text-balance text-muted-foreground">{DISCLAIMER}</p>
      </div>
    </>
  );
}

const TURNED = "tt-day"; // who turned which day's card, so a second visit finds it open

function Today({ who, ready }: { who: string; ready: boolean }) {
  const stage = useStage(homePose);
  const day = bangkokDay();
  const drawn = useMemo(() => dailyCard(who, day), [who, day]);
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(TURNED) === `${who}:${day}`;
    } catch {
      return false;
    }
  });
  const help = useRef<HTMLDialogElement>(null);
  const large = useRef<HTMLDialogElement>(null);
  const moon = moonAt();

  const turn = (next: boolean) => {
    setOpen(next);
    try {
      if (next) localStorage.setItem(TURNED, `${who}:${day}`);
      else localStorage.removeItem(TURNED);
    } catch {
      // the card simply starts closed next time
    }
  };

  // everything below is measured from the scene's own camera, so the props stand on the drawn cloth
  const { w, h, camera } = stage;
  const phone = w < 768;
  const narrow = w < 1024;
  const bar = narrow ? 56 : 64; // the header, which is part of the scene
  const u = Math.min(1100, Math.max(620, Math.min(h, w)));
  const cardW = phone ? 164 : u * (narrow ? 0.25 : 0.27);
  const standW = standWidth(cardW);
  const card = { x: w * (phone ? 0.335 : narrow ? 0.595 : 0.625), y: project(camera, 0, 0.12).y };
  const owl = {
    x: w * (phone ? 0.785 : narrow ? 0.875 : 0.83),
    y: project(camera, 0, phone ? -0.06 : 0.02).y,
    h: phone ? 158 : u * (narrow ? 0.29 : 0.34),
  };
  const textTop = phone ? card.y + 34 : u * 0.5;

  return (
    <section
      aria-labelledby="today-title"
      className="relative"
      style={{ paddingTop: textTop - bar, minHeight: phone ? undefined : u * 0.88 - bar }}
    >
      <Cast
        stage={stage}
        things={[
          {
            x: card.x,
            y: card.y - 2,
            size: standW,
            length: phone ? 80 : 230,
            half: [
              [0.49, 0],
              [0.49, 0.02],
              [0.49, 1],
            ],
            foot: [standW * 0.51, 4],
          },
          {
            x: owl.x,
            y: owl.y - owl.h * 0.025,
            size: owl.h,
            length: owl.h * (phone ? 0.5 : 0.8),
            half: OWL_OUTLINE,
            foot: [owl.h * 0.2, owl.h * 0.03],
            fade: 0.3,
          },
        ]}
      />
      <div
        className="absolute left-1/2 w-0"
        // positions count from the top of the page
        style={{ top: -bar }}
      >
        <div className="absolute" style={{ left: -w / 2, width: w }}>
          <p
            className={cn(
              "tt-on-sky absolute text-sm leading-snug",
              phone ? "text-right" : "text-right whitespace-nowrap",
            )}
            style={{
              right: w - stage.moon.x + stage.moon.r + (phone ? 12 : 18),
              top: stage.moon.y - 20,
            }}
          >
            {moon.name}
            <span className="block tabular-nums">สว่าง {moon.percent}%</span>
          </p>

          <ViewTransition name="tt-owl" share="tt-owl">
            <Owl
              className="absolute"
              style={{ left: owl.x - (owl.h * 172) / 268 / 2, top: owl.y - owl.h, height: owl.h }}
            />
          </ViewTransition>

          <StandingCard
            {...card}
            w={cardW}
            phase={moon.phase}
            face={<CardFace drawn={drawn} />}
            open={open}
            onTurn={turn}
            disabled={!ready}
            label={open ? `${cardLabel(drawn)} แตะเพื่อคว่ำไพ่` : "แตะหรือลากเพื่อเปิดไพ่ประจำวัน"}
          />
        </div>
      </div>

      <div
        className="relative max-w-[34rem] max-md:pb-16 md:pb-20"
        style={{
          // never under the stand: from the page's edge to its left end
          width: phone
            ? undefined
            : card.x - standW / 2 - Math.max(narrow ? 24 : 96, w / 2 - 624) - 24,
        }}
      >
        {open ? (
          <Reading
            drawn={drawn}
            onLarge={() => large.current?.showModal()}
            onHelp={() => help.current?.showModal()}
          />
        ) : (
          <>
            <p>{thaiDate.format(new Date())}</p>
            <h1
              id="today-title"
              className="mt-1 text-4xl leading-tight font-semibold lg:text-[3.5rem]"
            >
              ไพ่ประจำวัน
            </h1>
            <p className="mt-3 max-w-[26rem] text-lg text-balance text-muted-foreground">
              นกฮูกหยิบไว้ให้คุณหนึ่งใบแล้ว ตั้งสมาธิ แล้วแตะหรือลากไพ่
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Button
                className="tt-ink h-12 px-6 text-base"
                disabled={!ready}
                onClick={() => {
                  turn(true);
                }}
              >
                เปิดไพ่วันนี้
              </Button>
              <button
                type="button"
                onClick={() => help.current?.showModal()}
                className="min-h-10 underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"
              >
                ไพ่ประจำวันคืออะไร
              </button>
            </div>
          </>
        )}
      </div>

      <DailyHelp ref={help} />
      <LargeCard ref={large} drawn={drawn} />
    </section>
  );
}

/** What the turned card says: its name first, then the facts, then the reading. */
function Reading({
  drawn,
  onLarge,
  onHelp,
}: {
  drawn: Drawn;
  onLarge: () => void;
  onHelp: () => void;
}) {
  const { card, reversed } = drawn;
  const facts = [
    ["ทิศไพ่", reversed ? "ไพ่กลับหัว" : "ไพ่ตั้งตรง"],
    ["ธาตุ", ELEMENT_TH[elementOf(card)]],
    ["คำสำคัญ", card.keywords.join(" ")],
  ] as const;
  return (
    <div aria-live="polite">
      <h1 id="today-title" className="font-normal">
        ไพ่ประจำ{thaiDate.format(new Date())}
      </h1>
      <h2 className="tt-settle mt-1 text-4xl leading-tight font-semibold lg:text-5xl">{card.th}</h2>
      <p className="tt-settle text-muted-foreground" style={{ "--i": 1 } as CSSProperties}>
        {card.en}
      </p>
      <dl
        className="tt-settle mt-4 flex flex-wrap gap-x-8 gap-y-2"
        style={{ "--i": 2 } as CSSProperties}
      >
        {facts.map(([term, value]) => (
          <div key={term}>
            <dt className="text-sm text-muted-foreground">{term}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <p
        className="tt-settle mt-5 text-lg leading-relaxed text-pretty"
        style={{ "--i": 3 } as CSSProperties}
      >
        {interpret(drawn, "general")}
      </p>
      <p
        className="tt-settle mt-3 leading-relaxed text-pretty"
        style={{ "--i": 4 } as CSSProperties}
      >
        <span className="font-semibold">คำแนะนำ</span> {card.advice}
      </p>
      <div
        className="tt-settle mt-5 flex flex-wrap items-center gap-x-5 gap-y-3"
        style={{ "--i": 5 } as CSSProperties}
      >
        <Button asChild className="tt-ink h-11 px-5">
          <Link to="/read">ถามไพ่ต่อ</Link>
        </Button>
        <Button variant="outline" className="h-11" onClick={onLarge}>
          <Maximize2 className="size-4" strokeWidth={1.5} aria-hidden />
          ดูไพ่เต็มจอ
        </Button>
        <button
          type="button"
          onClick={onHelp}
          className="min-h-10 underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"
        >
          ไพ่ประจำวันคืออะไร
        </button>
      </div>
    </div>
  );
}

function DailyHelp({ ref }: { ref: React.Ref<HTMLDialogElement> }) {
  return (
    <Sheet ref={ref} title="ไพ่ประจำวันคืออะไร">
      <div className="space-y-3 leading-relaxed">
        <p>
          วันละหนึ่งใบ เปลี่ยนตอนเที่ยงคืนตามเวลาไทย ทั้งวันเป็นใบเดิม
          เข้าสู่ระบบแล้วจะได้ไพ่ของตัวเอง ถ้ายังไม่เข้า ทุกคนเห็นใบเดียวกัน
        </p>
        <p>
          เป็นธีมของวัน ไม่ใช่คำตอบของคำถามใด ลองถือไว้ในใจแล้วสังเกตว่าวันนี้เรื่องไหนตรงกับไพ่
        </p>
        <p>ตั้งตรงหรือกลับหัว กลับหัวคือพลังเดียวกันที่ติดขัดหรือหันเข้าข้างใน ไม่ได้แปลว่าร้าย</p>
        <p>อยากถามเรื่องเฉพาะ ไปที่ “อ่านไพ่” แล้วเลือกหัวข้อหรือกระดานไพ่</p>
        <p className="text-sm text-muted-foreground">{DISCLAIMER}</p>
      </div>
      <form method="dialog" className="mt-6">
        <Button className="tt-ink h-11 w-full">เข้าใจแล้ว</Button>
      </form>
    </Sheet>
  );
}

/** The five spreads as they lie on a table, all at one scale, and the six things people ask. */
function Ask() {
  return (
    <section aria-labelledby="ask-title">
      <div aria-hidden className="tt-stitch mb-10" />
      <h2 id="ask-title" className="text-2xl font-semibold lg:text-3xl">
        อ่านไพ่ทาโรต์
      </h2>
      <p className="mt-1.5 text-muted-foreground">ตั้งคำถาม เลือกไพ่ แล้วรับคำทำนาย</p>
      <Button asChild variant="outline" className="mt-5 h-11">
        <Link to="/read">เริ่มอ่านไพ่</Link>
      </Button>

      {/* one card size for all five: they rise to the right, and the heading stands over the low end */}
      <ul className="mt-6 md:mt-0 md:grid md:grid-flow-col md:grid-rows-[auto_auto] md:justify-between md:gap-x-4 lg:-mt-28 lg:gap-x-6">
        {SPREAD_IDS.map((id) => {
          const { label, blurb, cost } = SPREADS[id];
          return (
            <li
              key={id}
              className="max-md:border-t max-md:first:border-t-0 md:row-span-2 md:grid md:grid-rows-subgrid"
            >
              <Link
                to={`/read?spread=${id}`}
                className="group flex rounded-md max-md:items-center max-md:gap-5 max-md:py-4 md:row-span-2 md:grid md:grid-rows-subgrid md:gap-y-5"
              >
                <span className="self-end max-md:grid max-md:w-20 max-md:shrink-0 max-md:place-items-center max-md:self-center">
                  <SpreadMini id={id} unit={14} className="md:hidden" />
                  <SpreadMini id={id} unit={30} className="max-md:hidden lg:hidden" />
                  <SpreadMini id={id} unit={46} className="max-lg:hidden" />
                </span>
                <span>
                  <span className="block text-[17px] leading-snug font-semibold">{label}</span>
                  <span className="block text-sm text-muted-foreground">{blurb}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-sm tabular-nums">
                    {cost ? (
                      <>
                        <Coin className="size-4" /> {cost} เหรียญ
                      </>
                    ) : (
                      "ฟรี"
                    )}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <h3 className="mt-14 text-lg font-semibold">หรือเริ่มจากเรื่องที่อยากถาม</h3>
      <ul className="mt-4 grid grid-cols-2 gap-x-8 gap-y-6 sm:flex sm:flex-wrap sm:gap-x-12">
        {TOPICS.map(({ id, label }) => (
          <li key={id}>
            <Link to={`/read?topic=${id}`} className="group block rounded-md">
              <span className="block text-3xl leading-snug font-semibold lg:text-4xl">{label}</span>
              <span
                aria-hidden
                className="tt-stitch block opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
              />
              <span className="mt-1 block text-sm text-muted-foreground">{TOPIC_BLURB[id]}</span>
            </Link>
          </li>
        ))}
        <li>
          <Link to="/zodiac" className="group block rounded-md">
            <span className="block text-3xl leading-snug font-semibold lg:text-4xl">ดวงราศี</span>
            <span
              aria-hidden
              className="tt-stitch block opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
            />
            <span className="mt-1 block text-sm text-muted-foreground">ไพ่ประจำราศี</span>
          </Link>
        </li>
      </ul>
    </section>
  );
}
