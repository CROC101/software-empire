import {
  Backpack,
  BarChart3,
  Castle,
  ChevronRight,
  ChevronsRight,
  ChevronsUp,
  Egg,
  Flame,
  Gem,
  LogOut,
  Medal,
  MessageCircle,
  Plus,
  ScrollText,
  Shield,
  Sparkles,
  Store,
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
import type { Panel } from "./meta-frame";
import { Backdrop, BossBackdrop, ElementTag, Sprite, Stars } from "./sprite";

type Fx =
  | {
      id: number;
      kind: "num";
      uid: string;
      text: string;
      tone: "dmg" | "crit" | "heal" | "shield" | "miss";
    }
  | { id: number; kind: "skill"; uid: string; text: string }
  | { id: number; kind: "burst"; uid: string; color: string; big: boolean }
  | { id: number; kind: "cutin"; uid: string; ref: string; name: string; color: string };

const BEAT = 640; // ms per action at 1x

/** the side menu; entries without a tab are parts of the game still to come */
const MENU: { id?: Tab | Panel; label: string; icon: typeof Swords; key: string }[] = [
  { id: "home", label: "ต่อสู้", icon: Swords, key: "var(--em-coral-500)" },
  { id: "heroes", label: "ฮีโร่", icon: Users, key: "var(--em-violet-600)" },
  {
    id: "gear",
    label: "กระเป๋า",
    icon: Backpack,
    key: "color-mix(in oklab, var(--em-gold-500) 45%, var(--em-ink-900))",
  },
  { id: "emblem", label: "เหรียญตรา", icon: Medal, key: "var(--em-blue-600)" },
  { label: "สัตว์เลี้ยง", icon: Egg, key: "var(--em-gold-500)" },
  { label: "กิลด์", icon: Castle, key: "var(--em-croc-600)" },
  { label: "แชท", icon: MessageCircle, key: "var(--em-blue-600)" },
  { label: "ร้านค้า", icon: Store, key: "var(--em-coral-500)" },
];

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const clock = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

/** where a unit stands, in % of the stage: allies left, foes right, front rows toward the middle */
function spot(u: Unit) {
  const front = u.row === "front";
  const x = u.side === "ally" ? (front ? 40 : 22) : front ? 62 : 82;
  // the boss stands lowest, so its head clears the top HUD
  // everyone stands on the plaza (the lower half of the stage); feet sit at y
  const y = u.boss ? 88 : 64 + (u.slot % 2) * 18 + (front ? 0 : -5);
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
  onMenu: (to: Tab | Panel) => void;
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
            ref: u.art ?? u.ref,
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
          if (e.miss) {
            add.push({ id, kind: "num", uid: e.to, text: "หลบ", tone: "miss" });
            continue;
          }
          hit.add(e.to);
          add.push({
            id,
            kind: "num",
            uid: e.to,
            text: e.dmg.toLocaleString("en"),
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
        if (e.kind === "freeze")
          add.push({ id, kind: "num", uid: e.to, text: "หยุดนิ่ง", tone: "miss" });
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
  const rage = boss ? Math.round((boss.gauge / GAUGE_FULL) * 100) : 0;
  const title = boss
    ? "บอสการบุกรุก"
    : wave.mode === "story"
      ? wave.chapter.name
      : "โหมดไม่สิ้นสุด";
  const sub = boss
    ? `${boss.name} - ${wave.chapter.name}`
    : `ด่าน ${wave.n} · ศัตรูรอบที่ ${wave.step}/10`;

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[var(--em-ink-975)] text-white">
      <div className="relative flex-1 overflow-hidden">
        {wave.boss ? (
          <BossBackdrop className="absolute inset-0 size-full" />
        ) : (
          <Backdrop chapter={wave.chapter} className="absolute inset-0 size-full" />
        )}

        {/* ---------- top HUD ---------- */}
        <div className="absolute inset-x-0 top-0 z-30 flex flex-wrap items-start justify-between gap-2 p-2 sm:p-3">
          <div className="flex flex-col gap-2">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={onLeave}
                className="px-key px-key-gold min-h-10 px-2.5"
                style={{ "--key": "var(--em-coral-500)" } as React.CSSProperties}
                aria-label="ออกจากด่าน"
              >
                <LogOut className="size-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => onMenu("team")}
                className="px-key px-key-gold min-h-10 px-2.5"
                style={{ "--key": "var(--em-violet-600)" } as React.CSSProperties}
                aria-label="จัดทีม"
              >
                <Users className="size-4" aria-hidden />
              </button>
            </div>
            <div className="px-frame flex items-center gap-2 px-2.5 py-1.5">
              <span
                className="px-title text-xl tabular-nums sm:text-2xl"
                aria-label={`เลเวลผู้เล่น ${account.level}`}
              >
                Lv {account.level}
              </span>
              <div className="w-28 sm:w-40">
                <Bar
                  value={account.xp}
                  max={account.need}
                  color="var(--em-violet-500)"
                  text={`${account.xp.toLocaleString("en")} / ${account.need.toLocaleString("en")} XP`}
                  className=""
                />
              </div>
            </div>
          </div>

          <div className="order-last flex w-full flex-col items-center gap-2 sm:order-none sm:w-auto sm:flex-1">
            <section
              className="px-frame px-banner w-full max-w-md px-4 py-2 text-center"
              aria-label="ข้อมูลด่าน"
            >
              <h1 className="px-title text-2xl leading-tight sm:text-3xl">{title}</h1>
              <p className="text-xs text-white/80 sm:text-sm">{sub}</p>
              <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5 text-xs sm:text-sm">
                <span className="px-chip" aria-label="เวลาที่สู้">
                  <Timer className="size-4 text-white/70" aria-hidden />
                  {clock(secs)}
                </span>
                {boss ? (
                  <span className="px-chip" aria-label="ความโกรธของบอส">
                    <Flame className="size-4 text-[var(--em-coral-400)]" aria-hidden />
                    ความโกรธ {rage}%
                  </span>
                ) : (
                  <span className="px-chip">ศัตรูเหลือ {foesLeft}</span>
                )}
                <span
                  className="px-chip font-semibold text-[var(--em-gold-300)]"
                  aria-label="ความเสียหายรวม"
                >
                  <Swords className="size-4" aria-hidden />
                  {total.toLocaleString("en")}
                </span>
              </div>
            </section>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onSpeed}
                className="px-key px-key-gold px-big"
                style={{ "--key": "var(--em-sky-500)" } as React.CSSProperties}
                aria-label={`ความเร็ว ${speed} เท่า`}
              >
                <ChevronsRight className="size-5" aria-hidden /> {speed}X
              </button>
              <button
                type="button"
                onClick={onAuto}
                aria-pressed={auto}
                aria-label="ท่าไม้ตายอัตโนมัติ"
                className="px-key px-key-gold px-big"
                style={
                  {
                    "--key": auto ? "var(--em-croc-600)" : "var(--em-ink-700)",
                  } as React.CSSProperties
                }
              >
                อัตโนมัติ
                <span className="text-xs font-semibold opacity-80">{auto ? "เปิด" : "ปิด"}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="px-frame flex items-center gap-3 py-1 pl-3 pr-1 text-sm tabular-nums">
              <span className="inline-flex items-center gap-1" aria-label={`คัมภีร์ ${scrolls}`}>
                <ScrollText className="size-4 text-[var(--em-gold-300)]" aria-hidden />
                {scrolls.toLocaleString("en")}
              </span>
              <span className="inline-flex items-center gap-1" aria-label={`อัญมณี ${gems}`}>
                <Gem className="size-4 text-[var(--em-sky-400)]" aria-hidden />
                {gems.toLocaleString("en")}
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
            <p
              className="px-frame flex w-52 items-center gap-2 py-1 pl-3 pr-1 text-sm"
              title="ตอนนี้เล่นคนเดียวในเครื่องนี้ โหมดเล่นกับเพื่อนยังไม่มา"
            >
              <Users className="size-4 text-[var(--em-sky-400)]" aria-hidden />
              ผู้เล่น
              <span className="ml-auto bg-[var(--em-gold-500)] px-2.5 font-heading font-bold tabular-nums text-[var(--em-ink-975)]">
                1
              </span>
            </p>
            <details className="px-frame w-52 text-sm">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3">
                <BarChart3 className="size-4 text-white/70" aria-hidden /> สถิติการต่อสู้
                <ChevronRight className="ml-auto size-4" aria-hidden />
              </summary>
              <ul className="flex flex-col gap-1.5 px-3 pb-2">
                {allyUnits.map((u) => (
                  <li key={u.uid}>
                    <p className="flex justify-between text-xs">
                      <span className="truncate">{u.name}</span>
                      <span className="tabular-nums">
                        {(dealt[u.uid] ?? 0).toLocaleString("en")}
                      </span>
                    </p>
                    <Bar
                      value={dealt[u.uid] ?? 0}
                      max={best}
                      color={ELEMENT_INFO[u.element].color}
                    />
                  </li>
                ))}
              </ul>
              <p className="border-t border-black/50 px-3 py-2 text-xs text-white/80">
                ยืนแถวถนัด {inRow}/{allyUnits.length} ตัว ได้พลัง +10%
              </p>
            </details>
          </div>
        </div>

        {/* ---------- left menu: the parts still to come are shown, locked ---------- */}
        <nav
          className="absolute bottom-2 left-1 top-32 z-30 hidden flex-col gap-2.5 overflow-y-auto p-2 pt-3 sm:flex"
          aria-label="เมนูเกม"
        >
          {MENU.map((m) => (
            <button
              key={m.label}
              type="button"
              onClick={m.id ? () => onMenu(m.id ?? "home") : undefined}
              disabled={!m.id}
              className="px-tile relative size-16 shrink-0"
              style={{ "--key": m.key } as React.CSSProperties}
            >
              {!m.id && <span className="px-soon">เร็วๆ นี้</span>}
              <m.icon className="size-6" aria-hidden />
              {m.label}
            </button>
          ))}
        </nav>

        {/* ---------- the field ---------- */}
        {b.units.some((u) => u.frozen > 0 && u.hp > 0) && (
          <div className="px-timestop pointer-events-none absolute inset-0 z-10" aria-hidden>
            <span className="px-timestop-clock" />
          </div>
        )}
        {b.units.map((u) => {
          const down = u.hp <= 0;
          const dir = u.side === "ally" ? 1 : -1;
          const el = ELEMENT_INFO[u.element];
          return (
            <div
              key={u.uid}
              className="absolute -translate-x-1/2 -translate-y-full"
              style={{
                ...spot(u),
                zIndex: u.boss ? 20 : 10 + (u.slot % 2) * 2 + (u.row === "front" ? 1 : 0),
              }}
            >
              <div
                className={`relative ${down ? "px-down" : ""}`}
                style={{ "--dir": dir } as React.CSSProperties}
              >
                {!down && u.boss && (
                  <div className="mx-auto mb-1 w-44 sm:w-72">
                    <p className="mb-0.5 flex items-center gap-1 text-xs">
                      <Dot color={el.color} />
                      <span className="sr-only">ธาตุ{el.th}</span>
                      <span className="px-tag truncate">{u.name}</span>
                      <span className="text-white/80">Lv.{u.level}</span>
                      {u.shield > 0 && (
                        <Shield className="size-3.5 text-[var(--em-sky-400)]" aria-label="มีโล่" />
                      )}
                      {u.rally > 0 && (
                        <ChevronsUp
                          className="size-3.5 text-[var(--em-gold-300)]"
                          aria-label="พลังโจมตีขึ้น"
                        />
                      )}
                      <span className="ml-auto flex gap-1">
                        {rage >= 80 && <span className="px-danger">อันตราย</span>}
                        {u.hp * 4 < u.maxHp && (
                          <span className="px-danger bg-[var(--em-gold-500)] text-[var(--em-ink-975)]">
                            วิกฤต
                          </span>
                        )}
                      </span>
                    </p>
                    <div className="px-frame p-0.5">
                      <Bar
                        value={u.hp}
                        max={u.maxHp}
                        color="var(--em-coral-500)"
                        text={`${compact.format(u.hp)} / ${compact.format(u.maxHp)}`}
                        className=""
                      />
                    </div>
                  </div>
                )}
                {!down && !u.boss && u.side === "ally" && (
                  <div className="mx-auto mb-1 w-20 sm:w-24">
                    <p className="flex items-center justify-center gap-1 text-[11px]">
                      <Dot color={el.color} />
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
                      color="var(--em-violet-500)"
                      className="mt-px h-1"
                    />
                  </div>
                )}
                {!down && !u.boss && u.side === "foe" && (
                  <div className="mx-auto mb-1 w-14 sm:w-18">
                    <Bar value={u.hp} max={u.maxHp} color="var(--em-coral-500)" />
                  </div>
                )}
                {!down && u.side === "ally" && (
                  <div
                    className="px-aura vt-live pointer-events-none absolute inset-x-[-18%] -bottom-1.5 h-4 sm:h-5"
                    style={{ "--aura": el.color } as React.CSSProperties}
                    aria-hidden
                  />
                )}
                <div
                  className={`${acting === u.uid ? "px-lunge" : ""} ${hurt.has(u.uid) ? "px-hurt" : ""}`}
                >
                  <div
                    className={down ? "" : "px-idle vt-live"}
                    style={{ animationDelay: `${u.slot * 0.2}s` }}
                  >
                    <Sprite
                      id={u.art ?? u.ref}
                      flip={u.side === "foe"}
                      className={
                        u.boss
                          ? "mx-auto h-52 w-40 sm:h-96 sm:w-72"
                          : "mx-auto h-20 w-16 sm:h-36 sm:w-28"
                      }
                    />
                  </div>
                </div>
                {u.shield > 0 && (
                  <div className="px-shield pointer-events-none absolute inset-0" aria-hidden />
                )}
                {fx
                  .filter((f) => f.uid === u.uid)
                  .map((f) =>
                    f.kind === "num" ? (
                      <span key={f.id} className={`px-num px-num-${f.tone}`}>
                        {f.tone === "crit" && <small>คริติคอล</small>}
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
                  {heroById(cutin.ref.split("~")[0] ?? "")?.name ??
                    b.units.find((u) => u.uid === cutin.uid)?.name}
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
            key={`dim${cutin.id}`}
            className="px-dim pointer-events-none absolute inset-0 z-30"
            aria-hidden
          />
        )}
        {cutin && (
          <div
            className="px-flash pointer-events-none absolute inset-0 z-20 bg-white"
            aria-hidden
          />
        )}
      </div>

      {/* ---------- bottom HUD: the team (tap a full gauge), summon ---------- */}
      <div className="flex items-stretch gap-3 border-t-2 border-[var(--em-gold-500)] bg-[var(--em-ink-975)] p-2 pt-3.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-3 sm:pt-4">
        <div className="grid flex-1 grid-cols-4 gap-2 sm:gap-3">
          {allyUnits.map((u) => {
            const ready = ultReady(u) && !b.winner;
            const hero = heroById(u.ref);
            const el = ELEMENT_INFO[u.element];
            return (
              <button
                key={u.uid}
                type="button"
                onClick={() => tap(u)}
                disabled={!ready}
                className={`px-frame flex flex-col items-center gap-1 p-1.5 text-left sm:flex-row sm:gap-2.5 sm:p-2 ${
                  ready ? "px-ready" : ""
                } ${u.hp <= 0 ? "opacity-40" : ""}`}
                aria-label={
                  ready
                    ? `ใช้ท่าไม้ตาย ${u.ultName} ของ ${u.name}`
                    : `${u.name} พลัง ${u.gauge} จาก 100`
                }
              >
                <span
                  className="px-portrait grid size-11 shrink-0 place-items-center sm:size-16"
                  style={{
                    background: `color-mix(in oklab, ${el.color} 35%, var(--em-ink-950))`,
                  }}
                >
                  <Sprite id={u.art ?? u.ref} className="h-10 w-8 sm:h-14 sm:w-11" />
                </span>
                <div className="w-full min-w-0 flex-1">
                  <p className="truncate font-heading text-xs font-bold sm:text-sm">{u.name}</p>
                  <p className="hidden items-center gap-2 sm:flex">
                    <ElementTag element={u.element} />
                    {hero && <Stars n={hero.stars} />}
                    <span className="ml-auto text-[11px] text-white/70">Lv.{u.level}</span>
                  </p>
                  <Bar
                    value={u.hp}
                    max={u.maxHp}
                    color="var(--em-croc-400)"
                    text={`${compact.format(u.hp)} / ${compact.format(u.maxHp)}`}
                    className="mt-1"
                  />
                  <Bar
                    value={u.gauge}
                    max={GAUGE_FULL}
                    color="var(--em-violet-500)"
                    text={`${u.gauge}/${GAUGE_FULL}`}
                    className="mt-0.5"
                  />
                </div>
                {ready && (
                  <span className="px-tag absolute inset-x-0 -top-3 text-center">
                    แตะใช้ท่าไม้ตาย
                  </span>
                )}
              </button>
            );
          })}
          {Array.from({ length: Math.max(0, 4 - allyUnits.length) }, (_, i) => (
            <button
              key={`empty${i}`}
              type="button"
              onClick={() => onMenu("team")}
              className="px-frame flex flex-col items-center justify-center gap-1 p-1.5 text-xs text-white/70 sm:flex-row sm:gap-2"
            >
              <Plus className="size-5" aria-hidden />
              ช่องว่าง แตะจัดทีม
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onMenu("summon")}
          className="px-frame hidden w-24 shrink-0 flex-col items-center justify-center gap-1.5 pt-3 font-heading text-sm font-bold sm:flex lg:w-28"
        >
          <span className="px-ribbon">{pulls > 0 ? `สุ่มได้ ${pulls}` : "ไปหน้าอัญเชิญ"}</span>
          <span className="px-orb grid size-12 place-items-center">
            <Sparkles className="size-6" aria-hidden />
          </span>
          อัญเชิญ
        </button>
      </div>
    </div>
  );
}
