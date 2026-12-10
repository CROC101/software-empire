import { subsystems } from "@empire/core/subsystems";
import { CodexPanel, MorePanel, PetsPanel, ShopPanel } from "./extra-panels";
import { DROPS, RARE_TH, RARES } from "@/game/drops";
import { must } from "@/game/must";
import { HubSwitcher, cn } from "@empire/ui";
import {
  Backpack,
  Gem,
  Infinity as Loop,
  Menu,
  Play,
  RotateCcw,
  ScrollText,
  Sparkles,
  Swords,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { Unit } from "@/game/battle";
import { CHAPTERS, ELEMENT_INFO, HEROES, heroById, type Hero } from "@/game/data";
import {
  accountLevel,
  addHeroes,
  addXp,
  allyOf,
  loadSave,
  loot,
  type Loot,
  writeSave,
  type Save,
} from "@/game/save";
import { COST, PITY, RATES, summon } from "@/game/summon";
import { gearBase } from "@/game/gear";
import { seeded } from "@/game/rng";
import { reward, STORY_WAVES, waveInfo, type Mode } from "@/game/waves";
import { BattleView } from "./battle-view";
import { EmblemPanel } from "./emblem-panel";
import { GearPanel, type GearTab } from "./gear-panel";
import { HeroesPanel, type HeroView } from "./heroes-panel";
import { MetaFrame, type Panel } from "./meta-frame";
import { StudioPanel } from "./studio-panel";
import { Backdrop, Sprite, Stars } from "./sprite";

export type Tab = "home" | "team" | "summon";
type Run = { mode: Mode; n: number; key: number };
type Result = {
  won: boolean;
  gems: number;
  xp: number;
  scrolls: number;
  firstClear: boolean;
  loot?: Loot;
};

const TABS: { id: Tab | Panel; label: string; icon: typeof Play }[] = [
  { id: "home", label: "ผจญภัย", icon: Swords },
  { id: "team", label: "ทีม", icon: Users },
  { id: "summon", label: "อัญเชิญ", icon: Sparkles },
  { id: "heroes", label: "ฮีโร่", icon: Users },
  { id: "gear", label: "กระเป๋า", icon: Backpack },
  { id: "more", label: "เพิ่มเติม", icon: Menu },
];

const PANEL_TITLE: Record<Panel, string> = {
  heroes: "ฮีโร่",
  gear: "กระเป๋า",
  emblem: "เหรียญตรา",
  codex: "ดัชนีนักสู้",
  pets: "สัตว์เลี้ยง",
  shop: "ร้านค้า",
  more: "เพิ่มเติม",
  studio: "สตูดิโอ",
};
const isPanel = (t: Tab | Panel): t is Panel => t in PANEL_TITLE;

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
  const [panel, setPanel] = useState<Panel | null>(null);
  const [heroView, setHeroView] = useState<HeroView>({ kind: "list" });
  const [gearTab, setGearTab] = useState<GearTab>("bag");

  useEffect(() => writeSave(save), [save]);

  // gear, emblems, awakening and skins all come in through allyOf
  const allies = useMemo(
    () =>
      save.team.flatMap((id, slot) => {
        const u = id ? allyOf(save, id, slot) : undefined;
        return u ? [u] : [];
      }),
    [save],
  );

  const openPanel = (p: Panel) => {
    setPanel(p);
    if (p === "heroes") setHeroView({ kind: "list" });
  };
  const go = (to: Tab | Panel) => (isPanel(to) ? openPanel(to) : setTab(to));

  const meta = panel && (
    <MetaFrame
      title={PANEL_TITLE[panel]}
      panel={panel}
      onPanel={openPanel}
      onClose={() => setPanel(null)}
      onBack={
        panel === "heroes" && heroView.kind !== "list"
          ? () =>
              setHeroView(
                heroView.kind === "equip" ? { kind: "hero", id: heroView.id } : { kind: "list" },
              )
          : undefined
      }
    >
      {panel === "heroes" && (
        <HeroesPanel
          save={save}
          setSave={setSave}
          view={heroView}
          onView={setHeroView}
          onBag={() => {
            setGearTab("bag");
            setPanel("gear");
          }}
        />
      )}
      {panel === "gear" && (
        <GearPanel save={save} setSave={setSave} tab={gearTab} onTab={setGearTab} />
      )}
      {panel === "emblem" && <EmblemPanel save={save} setSave={setSave} />}
      {panel === "codex" && <CodexPanel save={save} setSave={setSave} />}
      {panel === "pets" && <PetsPanel save={save} setSave={setSave} />}
      {panel === "shop" && <ShopPanel save={save} setSave={setSave} />}
      {panel === "more" && <MorePanel save={save} setSave={setSave} />}
      {panel === "studio" && <StudioPanel />}
    </MetaFrame>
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
    // seeded by the run, so a re-render never rolls the drop twice
    const dropped = loot(save, w, firstClear, seeded(run.key));
    setSave((s) => {
      const roster = { ...s.roster };
      for (const id of s.team) {
        const o = id ? roster[id] : undefined;
        if (id && o) roster[id] = addXp(o, r.xp);
      }
      const after = loot(s, w, firstClear, seeded(run.key)).save;
      return {
        ...after,
        roster,
        gems: after.gems + r.gems,
        scrolls: s.scrolls + r.scrolls,
        xp: s.xp + r.xp,
        story: run.mode === "story" ? Math.max(s.story, run.n) : s.story,
        best: run.mode === "infinite" ? Math.max(s.best, run.n) : s.best,
      };
    });
    setResult({ won, ...r, firstClear, loot: dropped.loot });
  };

  if (run) {
    const w = waveInfo(run.mode, run.n);
    const canNext =
      run.mode === "infinite" ||
      (run.mode === "bossfarm" ? run.n < CHAPTERS.length : run.n < STORY_WAVES);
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
          onMenu={(to) => {
            if (isPanel(to)) {
              openPanel(to);
              return;
            } // panels open over the fight
            setRun(null);
            setResult(null);
            setTab(to);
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
        {meta}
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
              onClick={() => go(t.id)}
              aria-current={tab === t.id || panel === t.id ? "page" : undefined}
              className={cn(
                "inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-sm transition-colors sm:flex-none sm:px-4",
                tab === t.id || panel === t.id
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
      </main>
      {meta}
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

        <section className="px-panel p-5">
          <h2 className="font-heading text-lg font-black">ฟาร์มของหายาก</h2>
          <p className="mt-1 text-sm text-white/70">
            เล่นด่านที่ผ่านแล้วซ้ำ ลุ้นของ{" "}
            {RARES.map((k) => `${RARE_TH[k]} ${DROPS[k]}%`).join(" · ")} ต่อการชนะ
          </p>
          <p className="mt-1 text-xs tabular-nums text-white/60">
            มีแล้ว: {RARES.map((k) => `${RARE_TH[k]} ${save.relics[k]}`).join(" · ")}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="px-cta"
              onClick={() => onStart("farm", Math.max(1, save.story))}
              disabled={!team.length || save.story < 1}
            >
              <Play className="size-4" aria-hidden /> ฟาร์มด่าน {Math.max(1, save.story)}
            </button>
            {CHAPTERS.map((c, i) => (
              <button
                key={c.name}
                type="button"
                className="px-cta"
                onClick={() => onStart("bossfarm", i + 1)}
                disabled={!team.length || save.story < (i + 1) * 10}
              >
                บอส {c.name}
              </button>
            ))}
          </div>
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
            {result.loot && <LootLines loot={result.loot} />}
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

function LootLines({ loot: l }: { loot: Loot }) {
  return (
    <>
      <li>
        +{l.ore} แร่ · +{l.shards} เศษ{CHAPTERS[l.chapter]?.name ?? ""}
      </li>
      {l.item && (
        <li className="font-semibold text-[var(--em-gold-300)]">
          ได้ {gearBase(l.item.base).name}
        </li>
      )}
      {l.salvaged > 0 && <li>กระเป๋าเต็ม แยกชิ้นได้ +{l.salvaged} อัญมณี</li>}
      {l.legend > 0 && <li>+{l.legend} เหรียญตำนาน</li>}
      {l.rare && <li className={`px-rare-drop px-rare-${l.rare}`}>ดรอประดับ{RARE_TH[l.rare]}!</li>}
      {l.tokens > 0 && <li>+{l.tokens} เหรียญสุ่มเหรียญตรา</li>}
    </>
  );
}
