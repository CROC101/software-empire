import { Button, useReducedMotionAfterMount } from "@empire/ui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { getReadings, recordReading } from "@/lib/api";
import { boardFor, type View } from "@/lib/board";
import { useTarotData } from "@/lib/data";
import { DECK_SIZE } from "@/lib/pack";
import { SPREAD_IDS, SPREADS, TOPICS, type Drawn, type SpreadId, type Topic } from "@/lib/reading";
import { signInUrl, useSession } from "@/lib/session";
import { AskForm } from "./ask-form";
import { CardTable, type TableHandle } from "./card-table";
import { useLargeCard } from "./large-card";
import { Reading } from "./reading";
import { Ritual, Title, type RitualStage } from "./ritual";
import { useStage } from "./scene";

type Stage = "ask" | RitualStage | "read";

const VIEW: Record<Stage, View> = {
  ask: "ask",
  shuffle: "deal",
  cut: "deal",
  fan: "deal",
  save: "deal",
  failed: "deal",
  read: "read",
};
const HALF = DECK_SIZE / 2;

export const DISCLAIMER =
  "คำทำนายเพื่อความบันเทิงและการทบทวนตัวเอง ไม่ใช่คำแนะนำทางการแพทย์ การเงิน หรือกฎหมาย";

const stored = (cards: readonly Drawn[]) =>
  cards.map((d) => ({ id: d.card.id, reversed: d.reversed }));

/**
 * The ritual: ask, wash the cards, cut, choose from the fan, and read. It all happens on one table
 * that never leaves the screen; beside it stands what to do now.
 */
export function ReadPage() {
  const [params] = useSearchParams();
  const { user } = useSession();
  const { status, reload, setStatus } = useTarotData();
  const calm = useReducedMotionAfterMount();
  const [spread, setSpread] = useState<SpreadId>(
    () => SPREAD_IDS.find((id) => id === params.get("spread")) ?? "three",
  );
  const [picked, setPicked] = useState<Topic>(
    () => TOPICS.find((t) => t.id === params.get("topic"))?.id ?? "general",
  );
  const [question, setQuestion] = useState("");
  const [stage, setStage] = useState<Stage>("ask");
  const [cards, setCards] = useState<readonly Drawn[]>([]);
  const [shown, setShown] = useState(0);
  const [raised, setRaised] = useState(-1);
  const [cut, setCut] = useState(HALF);
  const [at, setAt] = useState(HALF - 1);
  const [mixed, setMixed] = useState(false);
  const [poor, setPoor] = useState(false);
  const table = useRef<TableHandle>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const large = useLargeCard();

  const def = SPREADS[spread];
  const topic: Topic = "topic" in def ? def.topic : picked;
  const asked = question.trim();
  const view = VIEW[stage];
  const { w, h } = useStage(
    useCallback((width, height) => boardFor(spread, view, width, height).pose, [spread, view]),
  );
  const board = useMemo(() => boardFor(spread, view, w, h), [spread, view, w, h]);
  const wide = w >= 1024;

  // a new part of the ritual begins at the top of the page, for eyes and for screen readers
  const was = useRef(stage);
  useEffect(() => {
    if (was.current === stage) return;
    was.current = stage;
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [stage]);

  const restart = () => {
    setCards([]);
    setShown(0);
    setRaised(-1);
    setCut(HALF);
    setAt(HALF - 1);
    setMixed(false);
    setStage("ask");
  };

  // the coins go before any face is shown, and a lost answer must not cost them twice
  const keep = async (chosen: readonly Drawn[], again = false) => {
    if (!user) {
      setStage("read");
      return;
    }
    setStage("save");
    try {
      if (again && (await isKept(chosen))) reload();
      else {
        const coins = await recordReading(spread, topic, asked, stored(chosen));
        if (status) setStatus({ ...status, coins });
      }
      setStage("read");
    } catch (error) {
      setPoor(error instanceof Error && error.message.includes("not enough coins"));
      setStage("failed");
    }
  };
  const isKept = async (chosen: readonly Drawn[]) => {
    const [last] = await getReadings();
    return (
      last?.spread === spread &&
      last.topic === topic &&
      (last.question ?? "") === asked &&
      chosen.every((d, i) => {
        const card = last.cards[i];
        return card?.id === d.card.id && card.reversed === d.reversed;
      })
    );
  };
  const take = (next: readonly Drawn[]) => {
    setCards(next);
    setAt((old) => Math.min(old, DECK_SIZE - next.length - 1));
    if (next.length === def.positions.length) void keep(next);
  };
  const show = (count: number) => {
    setShown(count);
    setRaised(count - 1);
    const from = shown;
    requestAnimationFrame(() => {
      document
        .querySelector(`[data-card="${String(from)}"]`)
        ?.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
    });
  };
  const touch = (pick: number) => {
    const card = cards[pick];
    if (pick === shown) show(pick + 1);
    else if (card && pick < shown) large.open(card);
    else setRaised(shown); // not its turn yet: the card whose turn it is lifts itself
  };

  const bar = wide ? 64 : 56;
  return (
    <>
      {w > 0 && (
        <div className="absolute top-0 left-1/2 w-0">
          <div className="absolute" style={{ left: -w / 2, width: w }}>
            <CardTable
              ref={table}
              board={board}
              spread={spread}
              names={def.positions}
              step={stage === "failed" ? "save" : stage}
              height={wide ? h : board.bottom}
              cut={cut}
              at={at}
              taken={cards.length}
              shown={shown}
              raised={raised}
              onStart={() => form.current?.requestSubmit()}
              onMixed={() => {
                setMixed(true);
              }}
              onCut={setCut}
              onCutHere={() => {
                setStage("fan");
              }}
              onAt={setAt}
              onTake={take}
              onCard={touch}
              onRaise={setRaised}
            />
          </div>
        </div>
      )}
      <div
        key={view} // new text in a new place, not a text that jumps
        className="relative lg:w-[26rem] lg:pt-10"
        // a margin, not padding: the table above must stay under the finger
        style={{ marginTop: wide ? undefined : board.bottom + 14 - bar }}
      >
        {stage === "ask" ? (
          <AskForm
            form={form}
            heading={heading}
            spread={spread}
            onSpread={setSpread}
            topic={topic}
            onTopic={setPicked}
            question={question}
            onQuestion={setQuestion}
            onStart={() => {
              setStage("shuffle");
            }}
          />
        ) : stage === "read" ? (
          <>
            <Title heading={heading}>{asked ? `“${asked}”` : "คำทำนายของคุณ"}</Title>
            <p className="mt-3 mb-6 flex flex-wrap gap-x-4 text-base">
              <span>{def.label}</span>
              <span className="text-muted-foreground">
                {TOPICS.find((t) => t.id === topic)?.label}
              </span>
            </p>
            <Reading
              cards={cards}
              shown={shown}
              spread={spread}
              topic={topic}
              raised={raised}
              pictures="lg:hidden"
              onShow={show}
              onRaise={setRaised}
              onLarge={large.open}
            >
              <Button
                className="tt-ink h-11 px-5"
                onClick={() => {
                  setQuestion("");
                  restart();
                }}
              >
                อ่านใหม่
              </Button>
              {user && (
                <Button asChild variant="outline" className="h-11 bg-card px-5">
                  <Link to="/history">ดูในสมุดบันทึก</Link>
                </Button>
              )}
            </Reading>
            {!user && (
              <p className="mt-4 text-sm leading-relaxed text-pretty">
                คำทำนายนี้ไม่ได้ถูกเก็บไว้{" "}
                <a
                  href={signInUrl(window.location.href)}
                  className="font-medium underline underline-offset-4"
                >
                  เข้าสู่ระบบ
                </a>{" "}
                ก่อนอ่านครั้งหน้า แล้วทุกครั้งจะอยู่ในสมุดบันทึก
              </p>
            )}
            <p className="mt-4 text-sm leading-relaxed text-pretty text-muted-foreground">
              {DISCLAIMER}
            </p>
          </>
        ) : (
          <Ritual
            key={stage}
            stage={stage}
            heading={heading}
            question={asked}
            positions={def.positions}
            cost={user ? def.cost : 0}
            taken={cards.length}
            cut={cut}
            onCut={setCut}
            at={at}
            onAt={setAt}
            mixed={mixed}
            poor={poor}
            table={table}
            onStage={setStage}
            onBack={restart}
            onRetry={() => void keep(cards, true)}
          />
        )}
      </div>
      {large.dialog}
    </>
  );
}
