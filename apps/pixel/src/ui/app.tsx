import { subsystems } from "@empire/core/subsystems";
import { must } from "@/game/must";
import { HubSwitcher, cn } from "@empire/ui";
import {
  BookOpen,
  Gem,
  Infinity as Loop,
  Play,
  RotateCcw,
  ScrollText,
  Sparkles,
  Swords,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { makeAlly, type Unit } from "@/game/battle";
import {
  CHAPTERS,
  ELEMENT_INFO,
  HEROES,
  heroById,
  MAX_LEVEL,
  xpNeed,
  type Hero,
} from "@/game/data";
import {
  accountLevel,
  addHeroes,
  addXp,
  loadSave,
  SCROLL_XP,
  writeSave,
  type Save,
} from "@/game/save";
import { COST, PITY, RATES, summon } from "@/game/summon";
import { reward, STORY_WAVES, waveInfo, type Mode } from "@/game/waves";
import { BattleView } from "./battle-view";
import { Backdrop, ElementTag, Sprite, Stars } from "./sprite";

export type Tab = "home" | "team" | "summon" | "heroes";
type Run = { mode: Mode; n: number; key: number };
type Result = { won: boolean; gems: number; xp: number; scrolls: number; firstClear: boolean };

const TABS: { id: Tab; label: string; icon: typeof Play }[] = [
  { id: "home", label: "ผจญภัย", icon: Swords },
  { id: "team", label: "ทีม", icon: Users },
  { id: "summon", label: "อัญเชิญ", icon: Sparkles },
  { id: "heroes", label: "ฮีโร่", icon: BookOpen },
];

const hubUrl = import.meta.env.VITE_HUB_URL ?? "http://localhost:3000";

export function App() {
  if (typeof location !== "undefined" && location.pathname !== "/") return <NotFound />;
  return <Game />;
}

function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[var(--background)] p-6 text-center text-[var(--foreground)]">
      <div>
        <Sprite id="slime-w" className="mx-auto h-30 w-24" />
        <h1 className="mt-4 font-heading text-3xl font-black">ไม่เจอหน้านี้</h1>
        <p className="mt-2 text-[var(--muted-foreground)]">
          สไลม์กินหน้านี้ไปแล้ว กลับไปเล่นต่อที่หน้าแรกได้เลย
        </p>
        <a href="/" className="px-cta mt-6 inline-flex">
          กลับหน้าแรก
        </a>
      </div>
    </main>
  );
}

function Game() {
  const [save, setSave] = useState<Save>(() => loadSave());
  const [tab, setTab] = useState<Tab>("home");
  const [run, setRun] = useState<Run | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => writeSave(save), [save]);

  const allies = useMemo(
    () =>
      save.team.flatMap((id, slot) => {
        const o = id ? save.roster[id] : undefined;
        return id && o ? [makeAlly(id, o.level, o.dupes, slot)] : [];
      }),
    [save.team, save.roster],
  );

  const start = (mode: Mode, n: number) => {
    setResult(null);
    setRun({ mode, n, key: Date.now() });
  };

  const done = (won: boolean, _units: Unit[]) => {
    if (!run) return;
    const w = waveInfo(run.mode, run.n);
    const firstClear = run.mode === "story" && run.n > save.story;
    if (!won) {
      setResult({ won, gems: 0, xp: 0, scrolls: 0, firstClear: false });
      return;
    }
    const r = reward(w, firstClear);
    setSave((s) => {
      const roster = { ...s.roster };
      for (const id of s.team) {
        const o = id ? roster[id] : undefined;
        if (id && o) roster[id] = addXp(o, r.xp);
      }
      return {
        ...s,
        roster,
        gems: s.gems + r.gems,
        scrolls: s.scrolls + r.scrolls,
        xp: s.xp + r.xp,
        story: run.mode === "story" ? Math.max(s.story, run.n) : s.story,
        best: run.mode === "infinite" ? Math.max(s.best, run.n) : s.best,
      };
    });
    setResult({ won, ...r, firstClear });
  };

  if (run) {
    const w = waveInfo(run.mode, run.n);
    const canNext = run.mode === "infinite" || run.n < STORY_WAVES;
    return (
      <>
        <BattleView
          key={run.key}
          wave={w}
          allies={allies}
          seed={run.key}
          speed={save.speed}
          auto={save.auto}
          gems={save.gems}
          scrolls={save.scrolls}
          account={accountLevel(save.xp)}
          onSpeed={() =>
            setSave((s) => ({ ...s, speed: s.speed === 3 ? 1 : s.speed === 1 ? 2 : 3 }))
          }
          onAuto={() => setSave((s) => ({ ...s, auto: !s.auto }))}
          onDone={done}
          onLeave={() => setRun(null)}
          onMenu={(t) => {
            setRun(null);
            setResult(null);
            setTab(t);
          }}
        />
        {result && (
          <ResultSheet
            result={result}
            boss={w.boss}
            onNext={result.won && canNext ? () => start(run.mode, run.n + 1) : undefined}
            onRetry={() => start(run.mode, run.n)}
            onHome={() => {
              setRun(null);
              setResult(null);
            }}
          />
        )}
      </>
    );
  }

  return (
    <div className="min-h-dvh bg-[var(--background)] text-[var(--foreground)]">
      <header className="vt-top sticky top-0 z-30 border-b border-[var(--border)] bg-[color-mix(in_oklab,var(--background)_88%,transparent)] backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-2 px-4 py-2">
          <HubSwitcher
            hubUrl={hubUrl}
            apps={subsystems}
            current="pixel"
            cookieDomain={import.meta.env.VITE_COOKIE_DOMAIN}
            iconOnly
            className="size-11 justify-center rounded-md text-[var(--foreground)] hover:bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)]"
          />
          <p className="flex-1 font-heading text-lg font-black">
            crocwork <span className="text-[var(--primary)]">pixel</span>
          </p>
          <span
            className="inline-flex items-center gap-1 text-sm tabular-nums"
            aria-label={`อัญมณี ${save.gems}`}
          >
            <Gem className="size-4 text-[var(--primary)]" aria-hidden />
            {save.gems.toLocaleString("th-TH")}
          </span>
          <span
            className="ml-3 inline-flex items-center gap-1 text-sm tabular-nums"
            aria-label={`คัมภีร์ ${save.scrolls}`}
          >
            <ScrollText className="size-4 text-[var(--muted-foreground)]" aria-hidden />
            {save.scrolls}
          </span>
        </div>
        <nav className="mx-auto flex w-full max-w-5xl gap-1 px-4 pb-2" aria-label="เมนูเกม">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? "page" : undefined}
              className={cn(
                "inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-sm transition-colors sm:flex-none sm:px-4",
                tab === t.id
                  ? "bg-[color-mix(in_oklab,var(--primary)_14%,transparent)] font-semibold text-[var(--primary)]"
                  : "text-[var(--muted-foreground)] hover:bg-[color-mix(in_oklab,var(--foreground)_6%,transparent)]",
              )}
            >
              <t.icon className="size-4" aria-hidden />
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main id="content" className="mx-auto w-full max-w-5xl px-4 pb-16 pt-6">
        {tab === "home" && <Home save={save} onStart={start} />}
        {tab === "team" && <Team save={save} setSave={setSave} />}
        {tab === "summon" && <Summon save={save} setSave={setSave} />}
        {tab === "heroes" && <Heroes save={save} setSave={setSave} />}
      </main>
    </div>
  );
}

/* ---------- home: the team on the current chapter's land, story and infinite ---------- */

function Home({ save, onStart }: { save: Save; onStart: (mode: Mode, n: number) => void }) {
  const next = Math.min(save.story + 1, STORY_WAVES);
  const w = waveInfo("story", next);
  const allClear = save.story >= STORY_WAVES;
  const [replay, setReplay] = useState(false);
  const team = save.team.filter((id): id is string => !!id);

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-xl border border-[var(--border)]">
        <Backdrop chapter={w.chapter} className="absolute inset-0 size-full" />
        <div className="relative flex min-h-[19rem] flex-col justify-between gap-6 p-5 sm:min-h-[22rem] sm:p-8">
          <div className="max-w-md rounded-lg bg-[color-mix(in_oklab,var(--em-ink-975)_55%,transparent)] p-4 text-white">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-white/70">
              Story · {save.story}/{STORY_WAVES}
            </p>
            <h1 className="mt-1 font-heading text-2xl font-black sm:text-3xl">
              {allClear ? "จบเนื้อเรื่องแล้ว" : w.chapter.name}
            </h1>
            <p className="mt-1 text-sm text-white/80">
              {allClear
                ? "ลองโหมดไม่สิ้นสุดดูว่าทีมไปได้ไกลแค่ไหน"
                : w.boss
                  ? `ด่าน ${next} บอสประจำบท ระวังท่าไม้ตาย`
                  : `ด่าน ${next} จาก ${STORY_WAVES}`}
            </p>
          </div>
          <div className="flex items-end justify-between gap-3">
            <div className="flex items-end gap-1 sm:gap-3">
              {team.map((id, i) => (
                <div key={id} className="px-idle vt-live" style={{ animationDelay: `${i * 0.2}s` }}>
                  <Sprite id={id} className="h-20 w-16 sm:h-28 sm:w-22" />
                </div>
              ))}
            </div>
            {!allClear && (
              <button
                type="button"
                className="px-cta shrink-0"
                onClick={() => onStart("story", next)}
                disabled={!team.length}
              >
                <Play className="size-4" aria-hidden /> {save.story ? "เล่นต่อ" : "เริ่มผจญภัย"}
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
          <h2 className="flex items-center gap-2 font-heading text-lg font-black">
            <Loop className="size-5 text-[var(--primary)]" aria-hidden /> โหมดไม่สิ้นสุด
          </h2>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            ด่านไม่มีวันหมด ศัตรูแรงขึ้นทุกด่าน บอสทุก 10 ด่าน ได้อัญมณี 60%
            ของด่านปกติแต่เล่นซ้ำได้เรื่อยๆ
          </p>
          <p className="mt-3 text-sm tabular-nums">สถิติไกลสุด: ด่าน {save.best}</p>
          <button
            type="button"
            className="px-cta mt-4"
            onClick={() => onStart("infinite", 1)}
            disabled={!team.length}
          >
            <Play className="size-4" aria-hidden /> เริ่มจากด่าน 1
          </button>
        </section>

        <section className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
          <h2 className="flex items-center gap-2 font-heading text-lg font-black">
            <RotateCcw className="size-5 text-[var(--primary)]" aria-hidden /> เล่นซ้ำเพื่อฟาร์ม
          </h2>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            ด่านที่ผ่านแล้วให้ค่าประสบการณ์เต็ม อัญมณีด่านละ 5 ด่านบอสให้คัมภีร์ 3 เล่มทุกครั้ง
          </p>
          {save.story === 0 ? (
            <p className="mt-3 text-sm text-[var(--muted-foreground)]">
              ผ่านด่านแรกก่อน แล้วด่านจะมาอยู่ตรงนี้
            </p>
          ) : (
            <>
              <button
                type="button"
                className="px-ghost mt-4"
                onClick={() => setReplay((r) => !r)}
                aria-expanded={replay}
              >
                เลือกด่าน
              </button>
              {replay && (
                <div className="mt-3 space-y-3">
                  {CHAPTERS.map((c, ci) => {
                    const first = ci * 10 + 1;
                    if (first > save.story) return null;
                    return (
                      <div key={c.name}>
                        <p className="text-xs text-[var(--muted-foreground)]">{c.name}</p>
                        <div className="mt-1 grid grid-cols-10 gap-1">
                          {Array.from({ length: 10 }, (_, i) => first + i).map((n) => (
                            <button
                              key={n}
                              type="button"
                              disabled={n > save.story}
                              onClick={() => onStart("story", n)}
                              className={cn(
                                "aspect-square rounded-sm border text-xs tabular-nums disabled:opacity-30",
                                n % 10 === 0
                                  ? "border-[var(--em-coral-400)] text-[var(--em-coral-400)]"
                                  : "border-[var(--border)]",
                              )}
                              aria-label={`ด่าน ${n}${n % 10 === 0 ? " บอส" : ""}`}
                            >
                              {n}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

/* ---------- team: 2 front, 2 back; tap a slot, then a hero ---------- */

function Team({ save, setSave }: { save: Save; setSave: (f: (s: Save) => Save) => void }) {
  const [slot, setSlot] = useState(0);
  const owned = HEROES.filter((h) => save.roster[h.id]);

  const place = (id: string) =>
    setSave((s) => {
      const team = [...s.team];
      const was = team.indexOf(id);
      if (was >= 0) team[was] = team[slot] ?? null; // already in the team: swap places
      team[slot] = id;
      return { ...s, team };
    });
  const clear = () =>
    setSave((s) => {
      if (s.team.filter(Boolean).length <= 1) return s; // a team needs one hero
      const team = [...s.team];
      team[slot] = null;
      return { ...s, team };
    });

  return (
    <div className="space-y-6">
      <section>
        <h1 className="font-heading text-2xl font-black">จัดทีม</h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          แถวหน้ารับดาเมจแทนแถวหลัง ฮีโร่ที่ยืนตรงแถวถนัดได้พลังเพิ่ม 10% แตะช่อง
          แล้วแตะฮีโร่ที่จะใส่
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {save.team.map((id, i) => {
            const h = id ? heroById(id) : undefined;
            const row = i < 2 ? "front" : "back";
            return (
              <button
                key={i}
                type="button"
                onClick={() => setSlot(i)}
                aria-pressed={slot === i}
                className={cn(
                  "flex flex-col items-center rounded-lg border bg-[var(--card)] p-3 text-center transition-colors",
                  slot === i
                    ? "border-[var(--primary)] ring-2 ring-[color-mix(in_oklab,var(--primary)_35%,transparent)]"
                    : "border-[var(--border)]",
                )}
              >
                <span className="text-xs text-[var(--muted-foreground)]">
                  {row === "front" ? "แถวหน้า" : "แถวหลัง"}
                </span>
                {h ? (
                  <>
                    <Sprite id={h.id} className="mt-1 h-20 w-16" />
                    <span className="mt-1 text-sm font-semibold">{h.name}</span>
                    <span className="text-xs text-[var(--muted-foreground)]">
                      Lv {save.roster[h.id]?.level} {h.role === row ? "· ถนัดแถวนี้" : ""}
                    </span>
                  </>
                ) : (
                  <span className="grid h-28 place-items-center text-sm text-[var(--muted-foreground)]">
                    ว่าง
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          className="px-ghost mt-3"
          onClick={clear}
          disabled={!save.team[slot] || save.team.filter(Boolean).length <= 1}
        >
          เอาออกจากช่องนี้
        </button>
      </section>

      <section>
        <h2 className="font-heading text-lg font-black">ฮีโร่ของคุณ ({owned.length})</h2>
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {owned.map((h) => (
            <HeroTile
              key={h.id}
              hero={h}
              save={save}
              onClick={() => place(h.id)}
              inTeam={save.team.includes(h.id)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function HeroTile({
  hero,
  save,
  onClick,
  inTeam,
  selected,
}: {
  hero: Hero;
  save: Save;
  onClick: () => void;
  inTeam?: boolean;
  selected?: boolean;
}) {
  const o = save.roster[hero.id];
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative flex flex-col items-center rounded-lg border bg-[var(--card)] p-2 text-center transition-colors hover:border-[var(--primary)]",
        selected ? "border-[var(--primary)]" : "border-[var(--border)]",
        hero.stars === 5 && o && "px-rare",
      )}
      aria-label={o ? `${hero.name} เลเวล ${o.level}` : `${hero.name} ยังไม่มี`}
    >
      <span
        className="absolute left-1.5 top-1.5 size-2"
        style={{ background: ELEMENT_INFO[hero.element].color }}
        aria-hidden
      />
      {inTeam && (
        <span className="absolute right-1.5 top-1 text-[11px] text-[var(--primary)]">ในทีม</span>
      )}
      <Sprite id={hero.id} silhouette={!o} className="h-16 w-13" />
      <span className="mt-1 w-full truncate text-xs font-semibold">{o ? hero.name : "???"}</span>
      <Stars n={hero.stars} />
      {o && (
        <span className="text-[11px] tabular-nums text-[var(--muted-foreground)]">
          Lv {o.level}
        </span>
      )}
    </button>
  );
}

/* ---------- summon: 1 or 10, pity at 60 ---------- */

function Summon({ save, setSave }: { save: Save; setSave: (f: (s: Save) => Save) => void }) {
  const [got, setGot] = useState<{ ids: string[]; fresh: Set<string>; key: number } | null>(null);

  const pull = (count: 1 | 10) => {
    const cost = count === 1 ? COST.one : COST.ten;
    if (save.gems < cost) return;
    const r = summon(count, save.pity, Math.random);
    const fresh = new Set(r.ids.filter((id) => !save.roster[id]));
    setSave((s) => ({ ...addHeroes(s, r.ids), gems: s.gems - cost, pity: r.pity }));
    setGot({ ids: r.ids, fresh, key: Date.now() });
  };

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--em-ink-975)] p-6 text-white sm:p-8">
        <div
          className="px-portal pointer-events-none absolute -right-16 -top-16 size-72 rounded-full sm:size-96"
          aria-hidden
        />
        <div className="relative max-w-md">
          <h1 className="font-heading text-2xl font-black sm:text-3xl">อัญเชิญฮีโร่</h1>
          <p className="mt-2 text-sm text-white/75">
            5 ดาว {RATES.five * 100}% · 4 ดาว {RATES.four * 100}% · 3 ดาว{" "}
            {Math.round((1 - RATES.five - RATES.four) * 100)}%
            <br />
            ครบ {PITY} ครั้งยังไม่ได้ 5 ดาว ครั้งถัดไปได้แน่นอน · อัญเชิญ 10 ครั้งได้ 4
            ดาวขึ้นไปอย่างน้อย 1 ตัว
          </p>
          <div
            className="mt-4 h-2 max-w-xs bg-white/15"
            role="progressbar"
            aria-valuenow={save.pity}
            aria-valuemax={PITY}
            aria-label="การันตี 5 ดาว"
          >
            <div
              className="h-full origin-left bg-[var(--em-gold-300)] transition-transform"
              style={{ transform: `scaleX(${save.pity / PITY})` }}
            />
          </div>
          <p className="mt-1 text-xs tabular-nums text-white/70">
            การันตี {save.pity}/{PITY}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              className="px-cta"
              onClick={() => pull(1)}
              disabled={save.gems < COST.one}
            >
              อัญเชิญ 1 ครั้ง · <Gem className="size-4" aria-hidden /> {COST.one}
            </button>
            <button
              type="button"
              className="px-cta"
              onClick={() => pull(10)}
              disabled={save.gems < COST.ten}
            >
              อัญเชิญ 10 ครั้ง · <Gem className="size-4" aria-hidden /> {COST.ten}
            </button>
          </div>
          {save.gems < COST.one && (
            <p className="mt-3 text-sm text-white/75">
              อัญมณีไม่พอ ผ่านด่านใหม่หรือเล่นโหมดไม่สิ้นสุดเพื่อเก็บเพิ่ม
            </p>
          )}
        </div>
      </section>

      {got && (
        <section aria-live="polite">
          <h2 className="font-heading text-lg font-black">ได้รับ</h2>
          <div key={got.key} className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-10">
            {got.ids.map((id, i) => {
              const h = must(heroById(id), id);
              return (
                <div
                  key={i}
                  className={cn(
                    "px-reveal relative flex flex-col items-center rounded-lg border bg-[var(--card)] p-1.5",
                    h.stars === 5
                      ? "px-rare border-[var(--em-gold-300)]"
                      : "border-[var(--border)]",
                  )}
                  style={{ animationDelay: `${i * 90}ms` }}
                >
                  {got.fresh.has(id) && (
                    <span className="text-[10px] font-semibold text-[var(--primary)]">ใหม่</span>
                  )}
                  <Sprite id={id} className="h-14 w-11" />
                  <span className="w-full truncate text-center text-[11px]">{h.name}</span>
                  <Stars n={h.stars} />
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-[var(--muted-foreground)]">
            ตัวที่มีอยู่แล้วกลายเป็นดาวเสริม พลังเพิ่มตัวละ 5% สูงสุด 5 ครั้ง
          </p>
        </section>
      )}
    </div>
  );
}

/* ---------- heroes: collection, stats, scrolls for XP ---------- */

function Heroes({ save, setSave }: { save: Save; setSave: (f: (s: Save) => Save) => void }) {
  const [pick, setPick] = useState(save.team.find(Boolean) ?? must(HEROES[0]).id);
  const h = must(heroById(pick), pick);
  const o = save.roster[h.id];
  const u = makeAlly(h.id, o?.level ?? 1, o?.dupes ?? 0, h.role === "front" ? 0 : 2);

  const readScroll = () =>
    setSave((s) => {
      const have = s.roster[h.id];
      if (!have || s.scrolls < 1 || have.level >= MAX_LEVEL) return s;
      return {
        ...s,
        scrolls: s.scrolls - 1,
        roster: { ...s.roster, [h.id]: addXp(have, SCROLL_XP) },
      };
    });

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_20rem]">
      <section>
        <h1 className="font-heading text-2xl font-black">ฮีโร่ทั้งหมด</h1>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          มีแล้ว {Object.keys(save.roster).length} จาก {HEROES.length} ตัว
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {HEROES.map((x) => (
            <HeroTile
              key={x.id}
              hero={x}
              save={save}
              onClick={() => setPick(x.id)}
              selected={x.id === pick}
              inTeam={save.team.includes(x.id)}
            />
          ))}
        </div>
      </section>

      <aside className="h-fit rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 md:sticky md:top-32">
        <div className="flex items-center gap-4">
          <Sprite id={h.id} silhouette={!o} className="h-28 w-22 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs text-[var(--muted-foreground)]">{h.title}</p>
            <h2 className="font-heading text-xl font-black">{o ? h.name : "???"}</h2>
            <Stars n={h.stars} />
            <div className="mt-1 flex gap-3">
              <ElementTag element={h.element} />
              <span className="text-xs text-[var(--muted-foreground)]">
                {h.role === "front" ? "แถวหน้า" : "แถวหลัง"}
              </span>
            </div>
          </div>
        </div>

        {o ? (
          <>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 text-sm tabular-nums">
              <dt className="text-[var(--muted-foreground)]">เลเวล</dt>
              <dd className="text-right">
                {o.level}/{MAX_LEVEL}
              </dd>
              <dt className="text-[var(--muted-foreground)]">พลังชีวิต</dt>
              <dd className="text-right">{u.maxHp}</dd>
              <dt className="text-[var(--muted-foreground)]">โจมตี</dt>
              <dd className="text-right">{u.atk}</dd>
              <dt className="text-[var(--muted-foreground)]">ป้องกัน</dt>
              <dd className="text-right">{u.def}</dd>
              <dt className="text-[var(--muted-foreground)]">ความเร็ว</dt>
              <dd className="text-right">{u.spd}</dd>
              <dt className="text-[var(--muted-foreground)]">ดาวเสริม</dt>
              <dd className="text-right">{o.dupes}/5</dd>
            </dl>
            {o.level < MAX_LEVEL && (
              <>
                <div className="mt-3 h-1.5 bg-[var(--muted)]">
                  <div
                    className="h-full origin-left bg-[var(--primary)]"
                    style={{ transform: `scaleX(${o.xp / xpNeed(o.level)})` }}
                  />
                </div>
                <p className="mt-1 text-xs tabular-nums text-[var(--muted-foreground)]">
                  ค่าประสบการณ์ {o.xp}/{xpNeed(o.level)}
                </p>
              </>
            )}
            <p className="mt-4 text-sm">
              <span className="font-semibold">ท่าไม้ตาย: {h.ultName}</span>
              <br />
              <span className="text-[var(--muted-foreground)]">{ULT_TEXT[h.ult]}</span>
            </p>
            <button
              type="button"
              className="px-cta mt-4 w-full justify-center"
              onClick={readScroll}
              disabled={save.scrolls < 1 || o.level >= MAX_LEVEL}
            >
              <ScrollText className="size-4" aria-hidden /> ใช้คัมภีร์ (+{SCROLL_XP} ค่าประสบการณ์)
              · เหลือ {save.scrolls}
            </button>
          </>
        ) : (
          <p className="mt-4 text-sm text-[var(--muted-foreground)]">
            ยังไม่มีฮีโร่ตัวนี้ ลองอัญเชิญดู
          </p>
        )}
      </aside>
    </div>
  );
}

const ULT_TEXT: Record<Hero["ult"], string> = {
  blast: "โจมตีศัตรูทุกตัวพร้อมกัน",
  strike: "โจมตีแรงมากใส่ศัตรูที่เลือดน้อยที่สุด",
  heal: "ฟื้นพลังชีวิตให้ทั้งทีม",
  guard: "สร้างโล่ให้ทั้งทีม แล้วโจมตี",
  rally: "ปลุกใจทั้งทีม โจมตีแรงขึ้น 30% สองรอบ แล้วโจมตี",
};

/* ---------- result ---------- */

function ResultSheet({
  result,
  boss,
  onNext,
  onRetry,
  onHome,
}: {
  result: Result;
  boss: boolean;
  onNext?: () => void;
  onRetry: () => void;
  onHome: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-title"
    >
      <div className="px-reveal w-full max-w-sm rounded-xl border border-white/10 bg-[var(--em-ink-975)] p-6 text-center text-white">
        <h2 id="result-title" className="font-heading text-3xl font-black">
          {result.won ? (boss ? "ล้มบอสได้แล้ว" : "ชนะ") : "แพ้"}
        </h2>
        {result.won ? (
          <ul className="mt-4 space-y-1 text-sm tabular-nums">
            <li className="inline-flex items-center gap-1">
              <Gem className="size-4 text-[var(--em-sky-400)]" aria-hidden /> +{result.gems} อัญมณี
              {result.firstClear ? " (ผ่านครั้งแรก)" : ""}
            </li>
            <li>+{result.xp} ค่าประสบการณ์ให้ทุกตัวในทีม</li>
            {result.scrolls > 0 && <li>+{result.scrolls} คัมภีร์</li>}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-white/75">
            ลองอัปเลเวลด้วยคัมภีร์ จัดแถวใหม่ หรือใช้ธาตุที่ชนะทางศัตรู
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {onNext && (
            <button type="button" className="px-cta" onClick={onNext} autoFocus>
              ด่านต่อไป
            </button>
          )}
          <button type="button" className="px-btn" onClick={onRetry} autoFocus={!onNext}>
            <RotateCcw className="size-4" aria-hidden /> เล่นอีกครั้ง
          </button>
          <button type="button" className="px-btn" onClick={onHome}>
            กลับหน้าแรก
          </button>
        </div>
      </div>
    </div>
  );
}
