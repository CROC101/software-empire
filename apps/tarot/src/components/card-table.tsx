import { cn, useReducedMotionAfterMount } from "@empire/ui";
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type Ref,
  ViewTransition,
} from "react";
import { CardBack } from "@/components/card-back";
import { Owl } from "@/components/owl";
import { usePoseAt } from "@/components/scene";
import { CardFace } from "@/components/tarot-face";
import { CARD, type Board } from "@/lib/board";
import { project, tabletop, unproject } from "@/lib/camera";
import { CARD_RATIO } from "@/lib/layout";
import { createPack, DECK_SIZE, type Lie, type PackStage } from "@/lib/pack";
import { secureIndex, type Drawn, type SpreadId } from "@/lib/reading";

/** Ask, wash the cards, cut, choose from the fan; the pack is put away; the spread is read. */
export type Step = "ask" | "shuffle" | "cut" | "fan" | "save" | "read";
const STAGE: Record<Step, PackStage> = {
  ask: "deck",
  shuffle: "heap",
  cut: "cut",
  fan: "fan",
  save: "deck",
  read: "deck",
};

export interface TableHandle {
  /** washes the cards for a hand that cannot or does not want to */
  wash: () => void;
  take: () => void;
  takeRest: () => void;
}

const MIXED_ENOUGH = CARD * 7;
const PULL_PX = 90;

/** Whether a point of the table is on a card that lies there. */
function covers(l: Lie, p: { x: number; z: number }) {
  const turn = (-l.a * Math.PI) / 180;
  const [dx, dz] = [p.x - l.x, p.z - l.z];
  const x = dx * Math.cos(turn) - dz * Math.sin(turn);
  const y = dx * Math.sin(turn) + dz * Math.cos(turn);
  return Math.abs(x) < CARD * 0.54 && Math.abs(y) < CARD * CARD_RATIO * 0.53;
}

/** A tick in the hand, on phones that have one. */
const buzz = (ms: number) => {
  if ("vibrate" in navigator) navigator.vibrate(ms);
};

let backUrl: Promise<string> | undefined;
/** The card back as one bitmap, so that 78 cards share a single picture. */
function drawBack(svg: SVGElement) {
  backUrl ??= (async () => {
    const [w, h] = [320, Math.round(320 * CARD_RATIO)];
    const css = getComputedStyle(document.documentElement);
    const copy = svg.cloneNode(true) as SVGElement;
    copy.setAttribute("width", String(w));
    copy.setAttribute("height", String(h));
    const xml = new XMLSerializer()
      .serializeToString(copy)
      .replace(/var\((--[\w-]+)\)/g, (_, name: string) => css.getPropertyValue(name).trim());
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")?.drawImage(img, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((done) => {
      canvas.toBlob(done);
    });
    if (!blob) throw new Error("no picture of the card back");
    return URL.createObjectURL(blob);
  })();
  return backUrl;
}

/**
 * The table while cards are dealt. The cards are plain elements laid on the drawn table by the
 * scene's own camera; lib/pack.ts moves them. Everything the hand does here can also be done with
 * the controls beside the table, so for assistive technology this is a picture.
 */
export function CardTable({
  ref,
  board,
  spread,
  names,
  step,
  height,
  cut,
  at,
  taken,
  shown,
  raised,
  onStart,
  onMixed,
  onCut,
  onCutHere,
  onAt,
  onTake,
  onCard,
  onRaise,
}: {
  ref: Ref<TableHandle>;
  board: Board;
  spread: SpreadId;
  names: readonly string[];
  step: Step;
  height: number;
  cut: number;
  at: number;
  taken: number;
  /** how many cards of the spread are face up */
  shown: number;
  /** the card that is being read, or -1 */
  raised: number;
  /** the waiting deck was touched */
  onStart: () => void;
  onMixed: () => void;
  onCut: (cards: number) => void;
  onCutHere: () => void;
  onAt: (at: number) => void;
  /** a card was taken: all cards of the spread so far */
  onTake: (cards: readonly Drawn[]) => void;
  /** a card of the spread was touched while reading */
  onCard: (pick: number) => void;
  onRaise: (pick: number) => void;
}) {
  const calm = useReducedMotionAfterMount();
  const poseAt = usePoseAt();
  const [pack] = useState(createPack);
  const area = useRef<HTMLDivElement>(null);
  const plane = useRef<HTMLDivElement>(null);
  const owl = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const marks = useRef<(HTMLDivElement | null)[]>([]);
  const casts = useRef<(HTMLDivElement | null)[]>([]);
  /** which of the 78 elements became a card of the spread */
  const [picks, setPicks] = useState<ReadonlyMap<number, Drawn>>(new Map());
  const [hover, setHover] = useState(false);
  const [back, setBack] = useState<string>();
  const camera = useRef(board.pose.camera);
  const grab = useRef<{ x: number; y: number; time: number; armed: boolean; from: number }>(null);
  const fan = useRef({ at, pull: 0 });
  const loop = useRef({ frame: 0, last: 0 });
  const timers = useRef<number[]>([]);
  const now = useRef({ board, spread, calm, onMixed, onTake, mixed: false });

  const { unit } = board;
  const size = { width: CARD * unit, height: CARD * unit * CARD_RATIO };

  const paint = useCallback(
    (time: number) => {
      const { board: b, spread: s, calm: c } = now.current;
      const move = poseAt(time);
      const cam = (move?.pose ?? b.pose).camera;
      camera.current = cam;
      const dt = Math.min(0.05, Math.max(0.001, (time - loop.current.last) / 1000));
      loop.current.last = time;
      const busy = pack.frame(time, dt, b, s, fan.current, c);
      if (plane.current) {
        plane.current.style.transform = `translate(${cam.cx.toFixed(2)}px,${cam.cy.toFixed(2)}px)`;
        plane.current.style.perspective = `${cam.f.toFixed(1)}px`;
      }
      const lay = tabletop(cam, b.unit);
      const put = (el: HTMLDivElement | null | undefined, l: Lie, more = "") => {
        if (!el) return;
        const [x, y, z] = [l.x, l.z, l.y].map((v) => (v * b.unit).toFixed(2));
        el.style.transform = `${lay} translate3d(${String(x)}px,${String(y)}px,${String(z)}px) rotateZ(${l.a.toFixed(2)}deg)${more}`;
      };
      pack.marks.forEach((m, i) => {
        put(marks.current[i], m.at);
      });
      pack.bodies.forEach(({ at: l, pick }, i) => {
        const el = cards.current[i];
        put(el, l, ` rotateX(${l.lean.toFixed(1)}deg) rotateY(${l.turn.toFixed(1)}deg)`);
        if (!el) return;
        el.style.zIndex = pick < 0 ? "" : String(100 + pick);
        if (pick < 0) return;
        el.style.setProperty("--gloss", `${(60 - l.turn * 0.72).toFixed(1)}%`);
        // the light comes from the top right, so a lifted card throws its shadow down to the left
        const cast = casts.current[pick];
        const narrow = Math.max(0.06, Math.abs(Math.cos((l.turn * Math.PI) / 180)));
        put(
          cast,
          { ...l, x: l.x - l.y * 0.42 - CARD * 0.03, z: l.z + l.y * 0.5 + CARD * 0.04, y: 0 },
          ` scaleX(${narrow.toFixed(3)})`,
        );
      });
      if (owl.current) {
        const { x, z, y } = pack.owl.at;
        const p = project(cam, x, z, y);
        owl.current.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${(p.scale / b.unit).toFixed(4)})`;
      }
      if (!now.current.mixed && pack.mixed > MIXED_ENOUGH) {
        now.current.mixed = true;
        now.current.onMixed();
      }
      return busy || move?.still === false;
    },
    [pack, poseAt],
  );

  const wake = useCallback(() => {
    cancelAnimationFrame(loop.current.frame);
    const tick = (time: number) => {
      if (paint(time)) loop.current.frame = requestAnimationFrame(tick);
    };
    loop.current.last = performance.now();
    loop.current.frame = requestAnimationFrame(tick);
  }, [paint]);

  useLayoutEffect(() => {
    Object.assign(now.current, { board, spread, calm, onMixed, onTake });
    fan.current.at = at;
    wake();
  });

  useEffect(() => {
    const { current: state } = loop;
    const { current: waiting } = timers;
    return () => {
      cancelAnimationFrame(state.frame);
      waiting.forEach(clearTimeout);
    };
  }, []);

  // the hand moves on to the next part of the ritual
  const depth = useRef(cut);
  useLayoutEffect(() => {
    depth.current = cut;
    pack.lift(cut);
  }, [cut, pack]);
  useLayoutEffect(() => {
    timers.current.splice(0).forEach(clearTimeout);
    if (step === "ask") pack.reset();
    if (step === "shuffle") now.current.mixed = false;
    pack.go(STAGE[step], performance.now(), step === "ask" ? 0 : depth.current);
    wake();
  }, [step, pack, wake]);

  useLayoutEffect(() => {
    pack.turnTo(shown, performance.now());
    pack.raise(raised);
    wake();
  }, [shown, raised, pack, wake]);

  useEffect(() => {
    const svg = art.current?.querySelector("svg");
    if (!svg) return;
    let live = true;
    // without the picture the cards keep their plain plum back
    drawBack(svg).then(
      (url) => {
        if (live) setBack(url);
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, []);

  // shaking the phone washes the cards
  useEffect(() => {
    if (step !== "shuffle") return;
    const shaken = ({ acceleration: a }: DeviceMotionEvent) => {
      if (!a || Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0) < 6) return;
      pack.shake((a.x ?? 0) * 0.03, -(a.y ?? 0) * 0.03);
      buzz(6);
      wake();
    };
    addEventListener("devicemotion", shaken);
    return () => {
      removeEventListener("devicemotion", shaken);
    };
  }, [step, pack, wake]);

  const takeAt = useCallback(
    (index: number) => {
      // the pack counts, not the page: two cards can be taken before the page is drawn again
      const first = pack.chosen.length === 0;
      const got = pack.chosen.length < names.length && pack.take(index, performance.now());
      if (!got) return;
      buzz(10);
      setPicks((old) => new Map(first ? [] : old).set(got.index, got.card));
      now.current.onTake(pack.chosen);
      wake();
    },
    [names.length, pack, wake],
  );

  useImperativeHandle(
    ref,
    () => ({
      wash() {
        pack.washAlone(performance.now());
        wake();
      },
      take() {
        takeAt(fan.current.at);
      },
      takeRest() {
        const wanted = names.length - pack.chosen.length;
        for (let i = 0; i < wanted; i++)
          timers.current.push(
            window.setTimeout(() => {
              takeAt(secureIndex(pack.left));
            }, i * 170),
          );
      },
    }),
    [names.length, pack, takeAt, wake],
  );

  /** The table's point under the pointer. */
  const under = (e: MouseEvent) => {
    const box = area.current?.getBoundingClientRect();
    return unproject(camera.current, e.clientX - (box?.left ?? 0), e.clientY - (box?.top ?? 0));
  };
  /** Which card of the fan the pointer is on, or -1 beside the fan. */
  const onFan = (e: PointerEvent) => {
    const p = under(e);
    const { x, z, r, half } = board.fan;
    const far = (Math.hypot(p.x - x, p.z - z) - r) / (CARD * CARD_RATIO);
    const u = Math.atan2(p.x - x, z - p.z) / half;
    if (far < -0.75 || far > 1.1 || Math.abs(u) > 1.12) return -1;
    return Math.round(Math.min(1, Math.max(0, (u + 1) / 2)) * (pack.left - 1));
  };
  /** Whether the pointer is on the card that is already pulled up. */
  const onRaised = (e: PointerEvent) => {
    const p = under(e);
    const lying = pack.bodies.filter((b) => b.pick < 0)[fan.current.at];
    return Boolean(lying && covers(lying.at, p));
  };
  /** The card of the spread under the pointer, or -1. */
  const onSpread = (e: MouseEvent) => {
    const p = under(e);
    const picks = pack.bodies.flatMap((b) => (b.pick >= 0 && covers(b.at, p) ? [b.pick] : []));
    // under a crossing card the one whose turn it is answers first
    return picks.includes(shown) ? shown : Math.max(-1, ...picks);
  };
  /** Whether the pointer is on the waiting deck; its top lies a little above the table. */
  const onDeck = (e: MouseEvent) => {
    const p = under(e);
    const top = pack.bodies[DECK_SIZE - 1]?.at;
    return Boolean(top && (covers(top, p) || covers(top, { x: p.x, z: p.z + CARD * 0.4 })));
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const start = { x: e.clientX, y: e.clientY, time: e.timeStamp, armed: false, from: cut };
    if (step === "shuffle") {
      const p = under(e);
      pack.press(p.x, p.z);
      wake();
    } else if (step === "cut") {
      const p = under(e);
      if (Math.hypot(p.x - board.heap.x, (p.z - board.heap.z) / 1.5) > CARD * 1.1) return;
    } else if (step === "fan") {
      const i = onFan(e);
      if (i < 0) return;
      start.armed = e.pointerType === "mouse" || onRaised(e);
      if (!start.armed) onAt(i);
    } else return;
    grab.current = start;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const from = grab.current;
    if (step === "ask") {
      setHover(e.pointerType === "mouse" && onDeck(e));
      return;
    }
    if (step === "read") {
      if (e.pointerType !== "mouse") return;
      const pick = onSpread(e);
      const live = pick >= 0 && pick <= shown;
      setHover(live);
      if (live && pick !== raised) onRaise(pick);
      return;
    }
    if (step === "shuffle" && from) {
      const p = under(e);
      pack.drag(p.x, p.z);
      wake();
    } else if (step === "cut" && from) {
      const cards = Math.round((from.y - e.clientY) / 2.2) + (from.from || 4);
      onCut(Math.min(DECK_SIZE - 4, Math.max(4, cards)));
    } else if (step === "fan") {
      const up = from ? from.y - e.clientY : 0;
      const pulled = from && e.pointerType !== "mouse" && up > Math.abs(e.clientX - from.x) * 0.8;
      fan.current.pull = pulled ? Math.min(1, Math.max(0, up / PULL_PX)) : 0;
      if (!pulled) {
        const i = onFan(e);
        if (i >= 0 && i !== at) onAt(i);
      }
      wake();
    }
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const from = grab.current;
    grab.current = null;
    pack.release();
    if (!from) return;
    const far = Math.hypot(e.clientX - from.x, e.clientY - from.y);
    if (step === "cut" && far > 14) onCutHere();
    if (step === "fan") {
      const { pull } = fan.current;
      fan.current.pull = 0;
      if (pull > 0.55 || (from.armed && far < 12)) takeAt(fan.current.at);
    }
    wake();
  };

  const held = step === "shuffle" || step === "cut" || step === "fan";
  const place = {
    ...size,
    left: -size.width / 2,
    top: -size.height / 2,
    borderRadius: size.width * 0.055,
  };
  const picture = back && `url(${back})`;
  return (
    <div
      ref={area}
      aria-hidden
      className={cn(
        "inset-x-0 top-0 overflow-hidden select-none",
        board.pose.pin ? "fixed" : "absolute",
        held ? "touch-none" : step === "save" && "pointer-events-none",
        (step === "read" || step === "ask") && hover && "cursor-pointer",
        step === "shuffle" && "cursor-grab active:cursor-grabbing",
        step === "cut" && "cursor-ns-resize",
        step === "fan" && "cursor-pointer",
      )}
      style={{ height }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onClick={(e) => {
        if (step === "ask" && onDeck(e)) onStart();
        const pick = step === "read" ? onSpread(e) : -1;
        if (pick >= 0) onCard(pick);
      }}
      onPointerCancel={() => {
        grab.current = null;
        pack.release();
        fan.current.pull = 0;
      }}
    >
      <div ref={art} hidden>
        <CardBack />
      </div>
      <div
        ref={owl}
        className="absolute top-0 left-0 size-0"
        style={{ zIndex: board.owl.onDeck ? 1 : undefined }}
      >
        <span
          className="tt-cast absolute rounded-[50%]"
          style={{
            left: board.owl.tall * unit * -0.4,
            top: board.owl.tall * unit * -0.05,
            width: board.owl.tall * unit * 0.62,
            height: board.owl.tall * unit * 0.12,
          }}
        />
        <ViewTransition name="tt-owl" share="tt-owl">
          <Owl
            className="absolute bottom-0 left-0 max-w-none -translate-x-1/2"
            style={{ height: board.owl.tall * unit, width: "auto" }}
          />
        </ViewTransition>
      </div>
      <div ref={plane} className="absolute top-0 left-0 size-0">
        {Array.from({ length: 10 }, (_, i) => (
          <div
            key={i}
            ref={(el) => {
              marks.current[i] = el;
            }}
            data-next={step === "fan" && i === taken}
            className="tt-mark absolute transition-opacity duration-300"
            style={{ ...place, opacity: i < names.length ? 1 : 0 }}
          >
            <svg className="absolute inset-0 size-full overflow-visible" fill="none">
              <rect
                x="1"
                y="1"
                width={size.width - 2}
                height={size.height - 2}
                rx={size.width * 0.055}
              />
            </svg>
            {names.length > 1 && <span className="absolute top-1.5 left-2.5">{i + 1}</span>}
          </div>
        ))}
        {names.map((name, i) => (
          <div
            key={name}
            ref={(el) => {
              casts.current[i] = el;
            }}
            className="tt-cast absolute"
            style={{ ...place, opacity: i < taken ? 1 : 0 }}
          />
        ))}
        {Array.from({ length: DECK_SIZE }, (_, i) => {
          // the face is not even in the page before the reading begins
          const drawn = step === "read" ? picks.get(i) : undefined;
          return (
            <div
              key={i}
              ref={(el) => {
                cards.current[i] = el;
              }}
              data-open={drawn && ""}
              className="tt-lying absolute"
              style={{ ...place, backgroundImage: drawn ? undefined : picture }}
            >
              {drawn && (
                <>
                  <div className="tt-side tt-lying" style={{ backgroundImage: picture }} />
                  <div className="tt-side">
                    <CardFace drawn={drawn} />
                    <span className="tt-gloss" />
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
