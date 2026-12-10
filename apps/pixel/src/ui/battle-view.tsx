import { FastForward, LogOut, Repeat } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  fireUlt,
  GAUGE_FULL,
  newBattle,
  step,
  ultReady,
  type Battle,
  type BattleEvent,
  type Unit,
} from "@/game/battle";
import { ELEMENT_INFO, heroById } from "@/game/data";
import { must } from "@/game/must";
import { seeded } from "@/game/rng";
import { waveFoes, type Wave } from "@/game/waves";
import { Backdrop, Sprite } from "./sprite";

type Fx =
  | { id: number; kind: "num"; uid: string; text: string; tone: "dmg" | "crit" | "heal" | "shield" }
  | { id: number; kind: "burst"; uid: string; color: string; big: boolean }
  | { id: number; kind: "cutin"; uid: string; ref: string; name: string; color: string };

const BEAT = 640; // ms per action at 1x

/** where a unit stands, in % of the stage: allies left, foes right, front rows toward the middle */
function spot(u: Unit) {
  const front = u.row === "front";
  const x = u.side === "ally" ? (front ? 34 : 14) : front ? 66 : 86;
  const y = 52 + (u.slot % 2) * 20 + (front ? 0 : -6);
  return { left: `${x}%`, top: `${y}%` };
}

export function BattleView({
  wave,
  allies,
  seed,
  speed,
  auto,
  onSpeed,
  onAuto,
  onDone,
  onLeave,
}: {
  wave: Wave;
  allies: Unit[];
  /** fresh per fight (the parent makes it in its click handler) */
  seed: number;
  speed: 1 | 2;
  auto: boolean;
  onSpeed: () => void;
  onAuto: () => void;
  onDone: (won: boolean, allies: Unit[]) => void;
  onLeave: () => void;
}) {
  // the engine mutates this object in place; `tick` re-renders after each beat
  const [b] = useState<Battle>(() => newBattle(allies, waveFoes(wave)));
  const [rng] = useState(() => seeded(seed % 100000));
  const [, setTick] = useState(0);
  const [fx, setFx] = useState<Fx[]>([]);
  const [acting, setActing] = useState<string | null>(null);
  const [hurt, setHurt] = useState<Set<string>>(new Set());
  const [cutin, setCutin] = useState<Extract<Fx, { kind: "cutin" }> | null>(null);
  const nextId = useRef(0);
  const ended = useRef(false);

  const play = useCallback(
    (events: BattleEvent[]) => {
      const add: Fx[] = [];
      const hit = new Set<string>();
      for (const e of events) {
        const id = nextId.current++;
        if (e.kind === "act") setActing(e.from);
        if (e.kind === "ult") {
          const u = must(
            b.units.find((x) => x.uid === e.from),
            e.from,
          );
          const c = {
            id,
            kind: "cutin" as const,
            uid: u.uid,
            ref: u.ref,
            name: e.name,
            color: ELEMENT_INFO[u.element].color,
          };
          setCutin(c);
          setActing(e.from);
        }
        if (e.kind === "hit") {
          const from = must(
            b.units.find((x) => x.uid === e.from),
            e.from,
          );
          hit.add(e.to);
          add.push({
            id,
            kind: "num",
            uid: e.to,
            text: String(e.dmg),
            tone: e.crit ? "crit" : "dmg",
          });
          add.push({
            id: nextId.current++,
            kind: "burst",
            uid: e.to,
            color: ELEMENT_INFO[from.element].color,
            big: e.big,
          });
        }
        if (e.kind === "heal" && e.amount > 0)
          add.push({ id, kind: "num", uid: e.to, text: `+${e.amount}`, tone: "heal" });
        if (e.kind === "shield")
          add.push({ id, kind: "num", uid: e.to, text: `โล่ ${e.amount}`, tone: "shield" });
        if (e.kind === "rally")
          add.push({ id, kind: "num", uid: e.to, text: "พลังโจมตีขึ้น", tone: "shield" });
      }
      setHurt(hit);
      if (add.length) {
        setFx((f) => [...f, ...add]);
        const ids = new Set(add.map((a) => a.id));
        setTimeout(() => setFx((f) => f.filter((x) => !ids.has(x.id))), 900);
      }
      setTick((t) => t + 1);
    },
    [b],
  );

  const tap = (u: Unit) => {
    if (u.side !== "ally" || !ultReady(u) || b.winner) return;
    play(fireUlt(b, u.uid, rng));
  };

  useEffect(() => {
    const beat = (cutin ? 1100 : BEAT) / speed;
    const t = setTimeout(() => {
      setCutin(null);
      if (b.winner) {
        if (!ended.current) {
          ended.current = true;
          onDone(
            b.winner === "ally",
            b.units.filter((u) => u.side === "ally"),
          );
        }
        return;
      }
      if (auto) {
        const ready = b.units.find((u) => u.side === "ally" && ultReady(u));
        if (ready) {
          play(fireUlt(b, ready.uid, rng));
          return;
        }
      }
      setActing(null);
      play(step(b, rng));
    }, beat);
    return () => clearTimeout(t);
  });

  const allyUnits = b.units.filter((u) => u.side === "ally");

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[var(--em-ink-975)] text-white">
      <div className="relative flex-1 overflow-hidden">
        <Backdrop chapter={wave.chapter} className="absolute inset-0 size-full" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-3">
          <div className="rounded-md bg-black/45 px-3 py-1.5 text-sm">
            {wave.mode === "story" ? wave.chapter.name : "โหมดไม่สิ้นสุด"} · ด่าน {wave.n}
            {wave.boss && (
              <span className="ml-2 font-semibold text-[var(--em-coral-400)]">บอส</span>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onSpeed}
              className="px-btn"
              aria-label={`ความเร็ว ${speed} เท่า`}
            >
              <FastForward className="size-4" aria-hidden /> {speed}x
            </button>
            <button type="button" onClick={onAuto} className="px-btn" aria-pressed={auto}>
              <Repeat className="size-4" aria-hidden /> ออโต้
            </button>
            <button type="button" onClick={onLeave} className="px-btn" aria-label="ออกจากการต่อสู้">
              <LogOut className="size-4" aria-hidden />
            </button>
          </div>
        </div>

        {b.units.map((u) => {
          const down = u.hp <= 0;
          const dir = u.side === "ally" ? 1 : -1;
          return (
            <div
              key={u.uid}
              className="absolute -translate-x-1/2 -translate-y-full"
              style={{ ...spot(u), zIndex: 10 + (u.slot % 2) * 2 + (u.row === "front" ? 1 : 0) }}
            >
              <div
                className={`relative ${down ? "px-down" : ""}`}
                style={{ "--dir": dir } as React.CSSProperties}
              >
                <div
                  className={`${acting === u.uid ? "px-lunge" : ""} ${hurt.has(u.uid) ? "px-hurt" : ""}`}
                >
                  <div
                    className={down ? "" : "px-idle vt-live"}
                    style={{ animationDelay: `${u.slot * 0.2}s` }}
                  >
                    <Sprite
                      id={u.ref}
                      flip={u.side === "foe"}
                      className={u.boss ? "h-36 w-28 sm:h-48 sm:w-38" : "h-20 w-16 sm:h-28 sm:w-22"}
                    />
                  </div>
                </div>
                {u.shield > 0 && (
                  <div className="px-shield pointer-events-none absolute inset-0" aria-hidden />
                )}
                {!down && (
                  <div className="mx-auto mt-0.5 w-14 sm:w-18">
                    <div className="h-1.5 bg-black/60">
                      <div
                        className="h-full origin-left bg-[var(--em-croc-400)] transition-transform"
                        style={{ transform: `scaleX(${u.hp / u.maxHp})` }}
                      />
                    </div>
                    {(u.side === "ally" || u.boss) && (
                      <div className="mt-px h-1 bg-black/60">
                        <div
                          className="h-full origin-left bg-[var(--em-sky-400)] transition-transform"
                          style={{ transform: `scaleX(${u.gauge / GAUGE_FULL})` }}
                        />
                      </div>
                    )}
                  </div>
                )}
                {fx
                  .filter((f) => f.uid === u.uid)
                  .map((f) =>
                    f.kind === "num" ? (
                      <span key={f.id} className={`px-num px-num-${f.tone}`}>
                        {f.text}
                      </span>
                    ) : f.kind === "burst" ? (
                      <span
                        key={f.id}
                        className="pointer-events-none absolute left-1/2 top-1/3"
                        aria-hidden
                      >
                        {Array.from({ length: f.big ? 12 : 7 }, (_, i) => (
                          <i
                            key={i}
                            className="px-spark"
                            style={
                              {
                                background: f.color,
                                "--a": `${(i / (f.big ? 12 : 7)) * 360}deg`,
                                "--r": f.big ? "46px" : "28px",
                              } as React.CSSProperties
                            }
                          />
                        ))}
                        <i className="px-slash" />
                      </span>
                    ) : null,
                  )}
              </div>
            </div>
          );
        })}

        {cutin && (
          <div
            className="px-cutin pointer-events-none absolute inset-0 z-30 flex items-center"
            aria-live="polite"
          >
            <div
              className="px-cutin-band relative flex h-36 w-full items-center gap-4 overflow-hidden px-6"
              style={{ background: cutin.color }}
            >
              <div className="px-speedlines absolute inset-0" aria-hidden />
              <Sprite
                id={cutin.ref}
                flip={cutin.uid.startsWith("f")}
                className="px-cutin-hero relative h-44 w-36 shrink-0 self-end"
              />
              <div className="relative">
                <p className="text-sm text-black/70">
                  {heroById(cutin.ref)?.name ?? b.units.find((u) => u.uid === cutin.uid)?.name}
                </p>
                <p className="font-heading text-3xl font-semibold text-black sm:text-5xl">
                  {cutin.name}
                </p>
              </div>
            </div>
          </div>
        )}
        {cutin && (
          <div
            className="px-flash pointer-events-none absolute inset-0 z-20 bg-white"
            aria-hidden
          />
        )}
      </div>

      {/* the team bar: tap a full gauge to fire the ultimate */}
      <div className="grid grid-cols-4 gap-2 border-t border-white/10 bg-[var(--em-ink-950)] p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {allyUnits.map((u) => {
          const ready = ultReady(u) && !b.winner;
          return (
            <button
              key={u.uid}
              type="button"
              onClick={() => tap(u)}
              disabled={!ready}
              className={`relative flex flex-col items-center overflow-hidden rounded-md border px-1 pb-1 pt-0.5 text-left transition-colors ${
                ready
                  ? "px-ready border-[var(--em-gold-300)] bg-white/10"
                  : "border-white/10 bg-white/5"
              } ${u.hp <= 0 ? "opacity-40" : ""}`}
              aria-label={
                ready
                  ? `ใช้ท่าไม้ตาย ${u.ultName} ของ ${u.name}`
                  : `${u.name} พลัง ${u.gauge} จาก 100`
              }
            >
              <Sprite id={u.ref} className="h-10 w-8" />
              <span className="w-full truncate text-center text-xs">{u.name}</span>
              <span className="mt-0.5 h-1 w-full bg-black/60">
                <span
                  className="block h-full origin-left bg-[var(--em-sky-400)]"
                  style={{ transform: `scaleX(${u.gauge / GAUGE_FULL})` }}
                />
              </span>
              {ready && (
                <span className="mt-0.5 text-[11px] font-semibold text-[var(--em-gold-300)]">
                  แตะ! ท่าไม้ตาย
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
