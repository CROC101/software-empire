import {
  BarChart3,
  BookOpen,
  ChevronsUp,
  FastForward,
  Flame,
  Gem,
  LogOut,
  Plus,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
  Timer,
  Users,
} from "lucide-react";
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
import { COST } from "@/game/summon";
import { waveFoes, type Wave } from "@/game/waves";
import type { Tab } from "./app";
import { Backdrop, Sprite, Stars } from "./sprite";

type Fx =
  | { id: number; kind: "num"; uid: string; text: string; tone: "dmg" | "crit" | "heal" | "shield" }
  | { id: number; kind: "skill"; uid: string; text: string }
  | { id: number; kind: "burst"; uid: string; color: string; big: boolean }
  | { id: number; kind: "cutin"; uid: string; ref: string; name: string; color: string };

const BEAT = 640; // ms per action at 1x

const MENU: { id: Tab; label: string; icon: typeof Swords; key: string }[] = [
  { id: "home", label: "เล่น", icon: Swords, key: "var(--em-blue-600)" },
  { id: "team", label: "ทีม", icon: Users, key: "var(--em-violet-600)" },
  { id: "heroes", label: "ฮีโร่", icon: BookOpen, key: "var(--em-croc-600)" },
];

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const clock = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

/** where a unit stands, in % of the stage: allies left, foes right, front rows toward the middle */
function spot(u: Unit) {
  const front = u.row === "front";
  const x = u.side === "ally" ? (front ? 40 : 22) : front ? 62 : 82;
  const y = 52 + (u.slot % 2) * 20 + (front ? 0 : -6);
  return { left: `${x}%`, top: `${y}%` };
}

function Bar({
  value,
  max,
  color,
  text,
  label,
  className = "h-1.5",
}: {
  value: number;
  max: number;
  color: string;
  text?: string;
  label?: string;
  className?: string;
}) {
  return (
    <div className={`px-bar ${className}`} role={label ? "img" : undefined} aria-label={label}>
      <i style={{ background: color, transform: `scaleX(${max ? value / max : 0})` }} />
      {text && <span>{text}</span>}
    </div>
  );
}

const Dot = ({ color }: { color: string }) => (
  <span className="inline-block size-2 shrink-0" style={{ background: color }} aria-hidden />
);

export function BattleView({
  wave,
  allies,
  seed,
  speed,
  auto,
  gems,
  scrolls,
  account,
  onSpeed,
  onAuto,
  onDone,
  onLeave,
  onMenu,
}: {
  wave: Wave;
  allies: Unit[];
  /** fresh per fight (the parent makes it in its click handler) */
  seed: number;
  speed: 1 | 2 | 3;
  auto: boolean;
  gems: number;
  scrolls: number;
  account: { level: number; xp: number; need: number };
  onSpeed: () => void;
  onAuto: () => void;
  onDone: (won: boolean, allies: Unit[]) => void;
  onLeave: () => void;
  onMenu: (tab: Tab) => void;
}) {
  // the engine mutates this object in place; `tick` re-renders after each beat
  const [b] = useState<Battle>(() => newBattle(allies, waveFoes(wave)));
  const [rng] = useState(() => seeded(seed % 100000));
  const [, setTick] = useState(0);
  const [fx, setFx] = useState<Fx[]>([]);
  const [acting, setActing] = useState<string | null>(null);
  const [hurt, setHurt] = useState<Set<string>>(new Set());
  const [cutin, setCutin] = useState<Extract<Fx, { kind: "cutin" }> | null>(null);
  const [secs, setSecs] = useState(0);
  const [dealt, setDealt] = useState<Record<string, number>>({});
  const nextId = useRef(0);
  const ended = useRef(false);

  const play = useCallback(
    (events: BattleEvent[]) => {
      const add: Fx[] = [];
      const hit = new Set<string>();
      const gain: Record<string, number> = {};
      for (const e of events) {
        const id = nextId.current++;
        if (e.kind === "act") setActing(e.from);
        if (e.kind === "ult") {
          const u = must(
            b.units.find((x) => x.uid === e.from),
            e.from,
          );
          setCutin({
            id,
            kind: "cutin",
            uid: u.uid,
            ref: u.ref,
            name: e.name,
            color: ELEMENT_INFO[u.element].color,
          });
          setActing(e.from);
          add.push({ id: nextId.current++, kind: "skill", uid: u.uid, text: e.name });
        }
        if (e.kind === "hit") {
          const from = must(
            b.units.find((x) => x.uid === e.from),
            e.from,
          );
          if (from.side === "ally") gain[from.uid] = (gain[from.uid] ?? 0) + e.dmg;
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
      if (Object.keys(gain).length)
        setDealt((d) => {
          const next = { ...d };
          for (const [uid, n] of Object.entries(gain)) next[uid] = (next[uid] ?? 0) + n;
          return next;
        });
      if (add.length) {
        setFx((f) => [...f, ...add]);
        const ids = new Set(add.map((a) => a.id));
        setTimeout(() => setFx((f) => f.filter((x) => !ids.has(x.id))), 1000);
      }
      setTick((t) => t + 1);
    },
    [b],
  );

  const tap = (u: Unit) => {
    if (u.side !== "ally" || !ultReady(u) || b.winner) return;
    play(fireUlt(b, u.uid, rng));
  };

  // the fight clock stops when someone wins
  useEffect(() => {
    const t = setInterval(() => {
      if (!b.winner) setSecs((s) => s + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [b]);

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
  const boss = b.units.find((u) => u.boss);
  const foesLeft = b.units.filter((u) => u.side === "foe" && u.hp > 0).length;
  const total = Object.values(dealt).reduce((a, n) => a + n, 0);
  const best = Math.max(1, ...Object.values(dealt));
  const inRow = allyUnits.filter((u) => heroById(u.ref)?.role === u.row).length;
  const pulls = Math.floor(gems / COST.one);

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[var(--em-ink-975)] text-white">
      <div className="relative flex-1 overflow-hidden">
        <Backdrop chapter={wave.chapter} className="absolute inset-0 size-full" />

        {/* ---------- top HUD ---------- */}
        <div className="absolute inset-x-0 top-0 z-30 flex flex-wrap items-start justify-between gap-2 p-2 sm:p-3">
          <div className="flex flex-col gap-2">
            <div className="px-panel flex items-center gap-2 p-1.5 pr-3">
              <span
                className="grid size-10 place-items-center bg-[var(--em-blue-600)] font-heading text-lg font-black tabular-nums"
                aria-label={`เลเวลผู้เล่น ${account.level}`}
              >
                {account.level}
              </span>
              <div className="w-24 sm:w-32">
                <p className="text-xs text-white/70">เลเวลผู้เล่น</p>
                <Bar
                  value={account.xp}
                  max={account.need}
                  color="var(--em-gold-500)"
                  text={`${account.xp}/${account.need}`}
                  className=""
                />
              </div>
            </div>
            <div className="px-panel p-2">
              <p className="px-tag">
                {wave.mode === "story" ? wave.chapter.name : "โหมดไม่สิ้นสุด"}
              </p>
              <p className="text-xs text-white/70">ด่าน {wave.n}</p>
              <div className="mt-2 flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={onLeave}
                  className="px-key"
                  style={{ "--key": "var(--em-coral-500)" } as React.CSSProperties}
                >
                  <LogOut className="size-4" aria-hidden /> ออกจากด่าน
                </button>
                <button
                  type="button"
                  onClick={onAuto}
                  aria-pressed={auto}
                  className="px-key"
                  style={
                    {
                      "--key": auto ? "var(--em-croc-600)" : "var(--em-ink-700)",
                    } as React.CSSProperties
                  }
                >
                  ท่าไม้ตายอัตโนมัติ: {auto ? "เปิด" : "ปิด"}
                </button>
              </div>
            </div>
          </div>

          <div className="order-last flex w-full flex-col items-center gap-2 sm:order-none sm:w-auto sm:flex-1">
            <section
              className="px-panel w-full max-w-sm px-3 py-2 text-center"
              aria-label="ข้อมูลศัตรู"
            >
              <p className="px-tag text-sm">
                {boss ? `บอส ${boss.name}` : `ศัตรูรอบที่ ${wave.step}/10`}
              </p>
              <div className="mt-1 flex items-center justify-center gap-4 text-xs tabular-nums">
                <span className="inline-flex items-center gap-1" aria-label="เวลาที่สู้">
                  <Timer className="size-4 text-white/70" aria-hidden />
                  {clock(secs)}
                </span>
                {boss ? (
                  <span className="inline-flex items-center gap-1" aria-label="พลังบอส">
                    <Flame className="size-4 text-[var(--em-coral-400)]" aria-hidden />
                    {Math.round((boss.gauge / GAUGE_FULL) * 100)}%
                  </span>
                ) : (
                  <span>ศัตรูเหลือ {foesLeft}</span>
                )}
                <span className="inline-flex items-center gap-1" aria-label="ความเสียหายรวม">
                  <Swords className="size-4 text-[var(--em-gold-300)]" aria-hidden />
                  {compact.format(total)}
                </span>
              </div>
            </section>
            <button
              type="button"
              onClick={onSpeed}
              className="px-key"
              style={{ "--key": "var(--em-ink-700)" } as React.CSSProperties}
              aria-label={`ความเร็ว ${speed} เท่า`}
            >
              <FastForward className="size-4" aria-hidden /> {speed}x
            </button>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="px-panel flex items-center gap-3 py-1 pl-3 pr-1 text-sm tabular-nums">
              <span className="inline-flex items-center gap-1" aria-label={`อัญมณี ${gems}`}>
                <Gem className="size-4 text-[var(--em-sky-400)]" aria-hidden />
                {gems.toLocaleString("th-TH")}
              </span>
              <span className="inline-flex items-center gap-1" aria-label={`คัมภีร์ ${scrolls}`}>
                <ScrollText className="size-4 text-[var(--em-gold-300)]" aria-hidden />
                {scrolls}
              </span>
              <button
                type="button"
                onClick={() => onMenu("summon")}
                className="px-key min-h-9 px-2"
                style={{ "--key": "var(--em-croc-600)" } as React.CSSProperties}
                aria-label="ไปหน้าอัญเชิญ"
              >
                <Plus className="size-4" aria-hidden />
              </button>
            </div>
            <details className="px-panel w-48 text-sm">
              <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-3">
                <BarChart3 className="size-4 text-white/70" aria-hidden /> สถิติความเสียหาย
              </summary>
              <ul className="flex flex-col gap-1.5 px-3 pb-3">
                {allyUnits.map((u) => (
                  <li key={u.uid}>
                    <p className="flex justify-between text-xs">
                      <span className="truncate">{u.name}</span>
                      <span className="tabular-nums">{compact.format(dealt[u.uid] ?? 0)}</span>
                    </p>
                    <Bar
                      value={dealt[u.uid] ?? 0}
                      max={best}
                      color={ELEMENT_INFO[u.element].color}
                    />
                  </li>
                ))}
              </ul>
            </details>
          </div>
        </div>

        {/* ---------- left menu ---------- */}
        <nav
          className="absolute left-2 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-2 sm:flex"
          aria-label="เมนูเกม"
        >
          {MENU.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onMenu(m.id)}
              className="px-tile"
              style={{ "--key": m.key } as React.CSSProperties}
            >
              <m.icon className="size-6" aria-hidden />
              {m.label}
            </button>
          ))}
        </nav>

        {/* ---------- the field ---------- */}
        {b.units.map((u) => {
          const down = u.hp <= 0;
          const dir = u.side === "ally" ? 1 : -1;
          const el = ELEMENT_INFO[u.element];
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
                      className={
                        u.boss
                          ? "mx-auto h-36 w-28 sm:h-56 sm:w-44"
                          : "mx-auto h-20 w-16 sm:h-28 sm:w-22"
                      }
                    />
                  </div>
                </div>
                {u.shield > 0 && (
                  <div className="px-shield pointer-events-none absolute inset-0" aria-hidden />
                )}
                {!down && u.boss && (
                  <div className="mx-auto mt-1 w-36 sm:w-56">
                    <p className="flex items-center gap-1 text-xs">
                      <Dot color={el.color} />
                      <span className="sr-only">ธาตุ{el.th}</span>
                      <span className="px-tag truncate">{u.name}</span>
                      <span className="ml-auto text-white/70">Lv.{u.level}</span>
                    </p>
                    <Bar
                      value={u.hp}
                      max={u.maxHp}
                      color="var(--em-coral-500)"
                      text={`${compact.format(u.hp)} / ${compact.format(u.maxHp)}`}
                      className=""
                    />
                  </div>
                )}
                {!down && !u.boss && u.side === "ally" && (
                  <div className="mx-auto mt-0.5 w-20 sm:w-24">
                    <p className="flex items-center justify-center gap-1 text-[11px]">
                      <span className="truncate text-white [text-shadow:0_1px_0_rgb(0_0_0/0.9)]">
                        {u.name}
                      </span>
                      {u.shield > 0 && (
                        <Shield className="size-3 text-[var(--em-sky-400)]" aria-label="มีโล่" />
                      )}
                      {u.rally > 0 && (
                        <ChevronsUp
                          className="size-3 text-[var(--em-gold-300)]"
                          aria-label="พลังโจมตีขึ้น"
                        />
                      )}
                    </p>
                    <Bar
                      value={u.hp}
                      max={u.maxHp}
                      color="var(--em-croc-400)"
                      text={compact.format(u.hp)}
                      className=""
                    />
                    <Bar
                      value={u.gauge}
                      max={GAUGE_FULL}
                      color="var(--em-sky-400)"
                      className="mt-px h-1"
                    />
                  </div>
                )}
                {!down && !u.boss && u.side === "foe" && (
                  <div className="mx-auto mt-0.5 w-14 sm:w-18">
                    <Bar value={u.hp} max={u.maxHp} color="var(--em-coral-500)" />
                  </div>
                )}
                {fx
                  .filter((f) => f.uid === u.uid)
                  .map((f) =>
                    f.kind === "num" ? (
                      <span key={f.id} className={`px-num px-num-${f.tone}`}>
                        {f.text}
                      </span>
                    ) : f.kind === "skill" ? (
                      <span key={f.id} className="px-num px-num-skill">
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
            className="px-cutin pointer-events-none absolute inset-0 z-40 flex items-center"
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

      {/* ---------- bottom HUD: row bonus, the team (tap a full gauge), summon ---------- */}
      <div className="flex items-stretch gap-2 border-t-2 border-black/60 bg-[var(--em-ink-950)] p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="px-panel hidden w-44 shrink-0 flex-col justify-center p-2 lg:flex">
          <p className="px-tag">โบนัสแถว</p>
          <p className="text-xs tabular-nums">
            ยืนแถวถนัด {inRow}/{allyUnits.length} ตัว
          </p>
          <p className="text-[11px] text-white/70">ตัวที่ยืนถูกแถวได้พลัง +10%</p>
        </div>

        <div className="grid flex-1 grid-cols-4 gap-1.5 sm:gap-2">
          {allyUnits.map((u) => {
            const ready = ultReady(u) && !b.winner;
            const hero = heroById(u.ref);
            return (
              <button
                key={u.uid}
                type="button"
                onClick={() => tap(u)}
                disabled={!ready}
                className={`px-panel relative flex flex-col items-center gap-1 p-1.5 text-left sm:flex-row sm:items-start ${
                  ready ? "px-ready border-[var(--em-gold-300)]" : ""
                } ${u.hp <= 0 ? "opacity-40" : ""}`}
                aria-label={
                  ready
                    ? `ใช้ท่าไม้ตาย ${u.ultName} ของ ${u.name}`
                    : `${u.name} พลัง ${u.gauge} จาก 100`
                }
              >
                <Sprite id={u.ref} className="h-10 w-8 shrink-0 sm:h-14 sm:w-11" />
                <div className="w-full min-w-0 flex-1">
                  <p className="flex items-center gap-1 text-xs font-semibold">
                    <Dot color={ELEMENT_INFO[u.element].color} />
                    <span className="truncate">{u.name}</span>
                  </p>
                  <p className="hidden items-center gap-1 text-[11px] text-white/70 sm:flex">
                    {hero && <Stars n={hero.stars} />} Lv.{u.level}
                  </p>
                  <Bar
                    value={u.hp}
                    max={u.maxHp}
                    color="var(--em-croc-400)"
                    text={`${compact.format(u.hp)}/${compact.format(u.maxHp)}`}
                    className="mt-0.5"
                  />
                  <Bar
                    value={u.gauge}
                    max={GAUGE_FULL}
                    color="var(--em-sky-400)"
                    text={`${u.gauge}/${GAUGE_FULL}`}
                    className="mt-0.5"
                  />
                </div>
                {ready && (
                  <span className="px-tag absolute inset-x-0 -top-2.5 text-center">
                    แตะ! ท่าไม้ตาย
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onMenu("summon")}
          className="px-tile relative hidden shrink-0 self-center sm:flex"
          style={{ "--key": "var(--em-fuchsia-500)" } as React.CSSProperties}
        >
          {pulls > 0 && (
            <span className="absolute -top-2.5 bg-[var(--em-coral-500)] px-1.5 text-[11px] leading-5">
              สุ่มได้ {pulls}
            </span>
          )}
          <Sparkles className="size-6" aria-hidden />
          อัญเชิญ
        </button>
      </div>
    </div>
  );
}
