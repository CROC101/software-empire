import { cn } from "@empire/ui";
import { EvoAura } from "./evo-aura";
import { ScrollText, Search, Sparkles } from "lucide-react";
import { useState } from "react";
import { BASE_CRIT, makeAlly, type Unit } from "@/game/battle";
import {
  ELEMENT_INFO,
  ELEMENTS,
  HEROES,
  heroById,
  MAX_LEVEL,
  xpNeed,
  type Element,
  type Hero,
} from "@/game/data";
import { emblemValue, EMBLEM_TIERS } from "@/game/emblem";
import { gearBase, grade, STAT_TH, unit } from "@/game/gear";
import { must } from "@/game/must";
import {
  addXp,
  allyOf,
  awaken,
  AWAKEN_BONUS,
  AWAKEN_LEVEL,
  AWAKEN_ORE,
  itemOf,
  power,
  SCROLL_XP,
  teamPower,
  applyPreset,
  type Save,
} from "@/game/save";
import { EquipPicker, GRADE_COLOR, TIER_COLOR } from "./gear-panel";
import { HeroChip, MetaTabs, type SetSave } from "./meta-frame";
import { ElementTag, skinRef, Sprite, Stars } from "./sprite";

export const ULT_TEXT: Record<Hero["ult"], string> = {
  blast: "โจมตีศัตรูทุกตัวพร้อมกัน",
  strike: "โจมตีแรงมากใส่ศัตรูที่เลือดน้อยที่สุด",
  heal: "ฟื้นพลังชีวิตให้ทั้งทีม",
  guard: "สร้างโล่ให้ทั้งทีม แล้วโจมตี",
  rally: "ปลุกใจทั้งทีม โจมตีแรงขึ้น 30% สองรอบ แล้วโจมตี",
  timestop: "หยุดเวลา ศัตรูทุกตัวเสียตาถัดไป แล้วปามีดห้าเล่มใส่ตัวที่เลือดน้อยที่สุด",
};

type Sort = "power" | "level" | "stars";
const slotOf = (h: Hero) => (h.role === "front" ? 0 : 2);
const pct = (n: number) => `${Math.round(n * 100)}%`;

/** what the open heroes screen shows; app keeps it so < can step back */
export type HeroView =
  { kind: "list" } | { kind: "hero"; id: string } | { kind: "equip"; id: string; slot: 0 | 1 };

/** team on top (4 cards, presets, power), a searchable grid, then a hero's detail */
export function HeroesPanel({
  save,
  setSave,
  view,
  onView,
  onBag,
}: {
  save: Save;
  setSave: SetSave;
  view: HeroView;
  onView: (v: HeroView) => void;
  onBag: () => void;
}) {
  if (view.kind === "equip")
    return (
      <EquipPicker
        save={save}
        setSave={setSave}
        hero={view.id}
        slot={view.slot}
        onDone={() => onView({ kind: "hero", id: view.id })}
        onBag={onBag}
      />
    );
  if (view.kind === "hero")
    return <HeroDetail save={save} setSave={setSave} id={view.id} onView={onView} />;
  return <HeroList save={save} setSave={setSave} onPick={(id) => onView({ kind: "hero", id })} />;
}

function HeroList({
  save,
  setSave,
  onPick,
}: {
  save: Save;
  setSave: SetSave;
  onPick: (id: string) => void;
}) {
  const [tab, setTab] = useState<"team" | "index">("team");
  const [q, setQ] = useState("");
  const [el, setEl] = useState<Element | "">("");
  const [row, setRow] = useState<Hero["role"] | "">("");
  const [sort, setSort] = useState<Sort>("power");

  const powerOf = (h: Hero) => {
    const u = allyOf(save, h.id, slotOf(h));
    return u ? power(u) : 0;
  };
  const list = HEROES.filter(
    (h) =>
      (tab === "index" || save.roster[h.id]) &&
      (!q || h.name.includes(q.trim())) &&
      (!el || h.element === el) &&
      (!row || h.role === row),
  ).sort((a, b) =>
    sort === "stars"
      ? b.stars - a.stars
      : sort === "level"
        ? (save.roster[b.id]?.level ?? 0) - (save.roster[a.id]?.level ?? 0)
        : powerOf(b) - powerOf(a),
  );

  return (
    <div>
      <section className="px-panel p-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-heading font-black">ทีม</h3>
          <div className="flex gap-1" role="group" aria-label="ชุดทีม">
            {save.presets.map((_, i) => (
              <button
                key={i}
                type="button"
                className="px-btn min-h-8 px-2.5 text-xs"
                aria-pressed={save.preset === i}
                onClick={() => setSave((s) => applyPreset(s, i))}
              >
                ชุด {i + 1}
              </button>
            ))}
          </div>
          <span className="ml-auto text-sm tabular-nums">
            พลังทีม{" "}
            <span className="font-bold text-(--em-gold-300)">
              {teamPower(save).toLocaleString("th-TH")}
            </span>
          </span>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {save.team.map((id, i) => {
            const h = id ? heroById(id) : undefined;
            const u = id ? allyOf(save, id, i) : undefined;
            return h && u ? (
              <button
                key={i}
                type="button"
                onClick={() => onPick(h.id)}
                className="px-slot flex flex-col items-center p-1.5"
                style={{ "--rare": ELEMENT_INFO[h.element].color } as React.CSSProperties}
                aria-label={`${h.name} ช่อง ${i + 1}`}
              >
                <span className="text-[10px] text-white/70">{i < 2 ? "หน้า" : "หลัง"}</span>
                <Sprite id={skinRef(h.id, save.roster[h.id]?.skin ?? 0)} className="h-14 w-11" />
                <span className="w-full truncate text-center text-xs font-semibold">{h.name}</span>
                <span className="text-[10px] tabular-nums text-(--em-gold-300)">
                  {power(u).toLocaleString("th-TH")}
                </span>
              </button>
            ) : (
              <div
                key={i}
                className="px-slot grid min-h-24 place-items-center text-xs text-white/50"
              >
                ช่องว่าง
              </div>
            );
          })}
        </div>
      </section>

      <div className="mt-3">
        <MetaTabs
          tabs={[
            { id: "team", label: "ฮีโร่ของฉัน" },
            { id: "index", label: "ดัชนี" },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        <label className="relative min-w-40 flex-1">
          <span className="sr-only">ค้นหาฮีโร่</span>
          <Search
            className="absolute left-2 top-1/2 size-4 -translate-y-1/2 text-white/60"
            aria-hidden
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ค้นหา"
            className="w-full bg-(--em-ink-900) py-2 pl-8 pr-2 text-sm"
          />
        </label>
        <select
          aria-label="ธาตุ"
          className="bg-(--em-ink-900) p-2 text-sm"
          value={el}
          onChange={(e) => setEl(e.target.value as Element | "")}
        >
          <option value="">ทุกธาตุ</option>
          {ELEMENTS.map((x) => (
            <option key={x} value={x}>
              {ELEMENT_INFO[x].th}
            </option>
          ))}
        </select>
        <select
          aria-label="แถว"
          className="bg-(--em-ink-900) p-2 text-sm"
          value={row}
          onChange={(e) => setRow(e.target.value as Hero["role"] | "")}
        >
          <option value="">ทุกแถว</option>
          <option value="front">แถวหน้า</option>
          <option value="back">แถวหลัง</option>
        </select>
        <select
          aria-label="เรียง"
          className="bg-(--em-ink-900) p-2 text-sm"
          value={sort}
          onChange={(e) => setSort(e.target.value as Sort)}
        >
          <option value="power">เรียงตามพลัง</option>
          <option value="level">เรียงตามเลเวล</option>
          <option value="stars">เรียงตามดาว</option>
        </select>
      </div>
      <p className="mb-2 text-xs text-white/70">
        มีแล้ว {Object.keys(save.roster).length}/{HEROES.length} ตัว
      </p>
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5 lg:grid-cols-7">
        {list.map((h) => (
          <HeroChip
            key={h.id}
            hero={h}
            save={save}
            note={save.team.includes(h.id) ? "ในทีม" : undefined}
            onClick={() => onPick(h.id)}
          />
        ))}
        {list.length === 0 && (
          <p className="col-span-full text-sm text-white/70">ไม่เจอฮีโร่ที่ตรง</p>
        )}
      </div>
    </div>
  );
}

type DetailTab = "stats" | "gear" | "skin" | "up";

function HeroDetail({
  save,
  setSave,
  id,
  onView,
}: {
  save: Save;
  setSave: SetSave;
  id: string;
  onView: (v: HeroView) => void;
}) {
  const [tab, setTab] = useState<DetailTab>("stats");
  const [full, setFull] = useState(true);
  const h = must(heroById(id), id);
  const o = save.roster[id];
  const at = save.team.indexOf(id);
  const slot = at >= 0 ? at : slotOf(h);
  const base = makeAlly(id, o?.level ?? 1, o?.dupes ?? 0, slot);
  const u: Unit = (full && allyOf(save, id, slot)) || base;

  const place = (i: number) =>
    setSave((s) => {
      const team = [...s.team];
      const was = team.indexOf(id);
      if (was >= 0) team[was] = team[i] ?? null;
      team[i] = id;
      return { ...s, team };
    });
  const remove = () =>
    setSave((s) => {
      if (s.team.filter(Boolean).length <= 1) return s; // a team needs one hero
      return { ...s, team: s.team.map((t) => (t === id ? null : t)) };
    });
  const readScroll = () =>
    setSave((s) => {
      const have = s.roster[id];
      if (!have || s.scrolls < 1 || have.level >= MAX_LEVEL) return s;
      return {
        ...s,
        scrolls: s.scrolls - 1,
        roster: { ...s.roster, [id]: addXp(have, SCROLL_XP) },
      };
    });

  const stats: [string, string][] = [
    ["พลังชีวิต", u.maxHp.toLocaleString("th-TH")],
    ["โจมตี", u.atk.toLocaleString("th-TH")],
    ["ความเร็ว", String(u.spd)],
    ["ป้องกัน", u.def.toLocaleString("th-TH")],
    ["คริติคอล", pct(BASE_CRIT + u.crit)],
    ["ดูดเลือด", pct(u.life)],
    ["หลบหลีก", pct(u.dodge)],
    ["พลังรวม", power(u).toLocaleString("th-TH")],
  ];

  return (
    <div className="grid gap-4 md:grid-cols-[16rem_1fr]">
      <section className="px-panel h-fit p-3 text-center">
        <div className="relative mx-auto w-fit">
          {o?.awakened && <EvoAura />}
          <Sprite
            id={skinRef(id, o?.skin ?? 0)}
            silhouette={!o}
            className={cn("relative mx-auto h-36 w-28", o?.awakened && "px-evo-glow")}
          />
        </div>
        <p className="text-xs text-white/70">{h.title}</p>
        <h3 className="font-heading text-xl font-black">{o ? h.name : "???"}</h3>
        <Stars n={h.stars} />
        <div className="mt-1 flex justify-center gap-3">
          <ElementTag element={h.element} />
          <span className="text-xs text-white/70">
            {h.role === "front" ? "แถวหน้า" : "แถวหลัง"}
          </span>
        </div>
        {o && (
          <>
            <p className="mt-2 text-sm tabular-nums">
              Lv {o.level}/{MAX_LEVEL} · ดาวเสริม {o.dupes}/5
              {o.awakened && <span className="ml-1 text-(--em-gold-300)">· ตื่นรู้แล้ว</span>}
            </p>
            {o.level < MAX_LEVEL && (
              <div className="px-bar mt-1 h-2">
                <i style={{ transform: `scaleX(${o.xp / xpNeed(o.level)})` }} />
              </div>
            )}
            <div className="mt-3 grid gap-1.5">
              {at >= 0 ? (
                <button
                  type="button"
                  className="px-btn"
                  onClick={remove}
                  disabled={save.team.filter(Boolean).length <= 1}
                >
                  นำออกจากทีม
                </button>
              ) : (
                <div className="grid grid-cols-4 gap-1" role="group" aria-label="ใส่ทีมช่อง">
                  {save.team.map((t, i) => (
                    <button
                      key={i}
                      type="button"
                      className="px-btn min-h-8 px-1 text-xs"
                      onClick={() => place(i)}
                    >
                      {t ? "แทน" : "ใส่"} {i + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </section>

      <section>
        {!o ? (
          <p className="text-sm text-white/70">ยังไม่มีฮีโร่ตัวนี้ อัญเชิญหรือใช้เหรียญตำนานได้</p>
        ) : (
          <>
            <MetaTabs
              tabs={[
                { id: "stats", label: "สถานะ" },
                { id: "gear", label: "อุปกรณ์" },
                { id: "skin", label: "สกิน" },
                { id: "up", label: "อัปเกรด" },
              ]}
              value={tab}
              onChange={setTab}
            />

            {tab === "stats" && (
              <div>
                <div className="flex gap-1.5" role="group" aria-label="ค่าที่แสดง">
                  <button
                    type="button"
                    className="px-btn min-h-8 text-xs"
                    aria-pressed={!full}
                    onClick={() => setFull(false)}
                  >
                    ค่าพื้นฐาน
                  </button>
                  <button
                    type="button"
                    className="px-btn min-h-8 text-xs"
                    aria-pressed={full}
                    onClick={() => setFull(true)}
                  >
                    รวมอุปกรณ์และตื่นรู้
                  </button>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {stats.map(([k, v]) => (
                    <div key={k} className="px-slot p-2">
                      <dt className="text-xs text-white/70">{k}</dt>
                      <dd className="font-heading text-lg font-black tabular-nums">{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-3 text-sm">
                  <span className="font-semibold">ท่าไม้ตาย: {h.ultName}</span>
                  <br />
                  <span className="text-white/70">{ULT_TEXT[h.ult]}</span>
                </p>
                {o.emblem && (
                  <p className="mt-2 text-sm">
                    เหรียญตรา{" "}
                    <span style={{ color: must(EMBLEM_TIERS[o.emblem.tier]).color }}>
                      {must(EMBLEM_TIERS[o.emblem.tier]).name} {STAT_TH[o.emblem.stat]} +
                      {emblemValue(o.emblem)}
                      {unit(o.emblem.stat)}
                    </span>
                  </p>
                )}
              </div>
            )}

            {tab === "gear" && (
              <div className="grid gap-2 sm:grid-cols-2">
                {([0, 1] as const).map((s) => {
                  const it = itemOf(save, o.gear[s]);
                  return (
                    <button
                      key={s}
                      type="button"
                      className="px-slot flex items-center gap-3 p-3 text-left"
                      style={
                        {
                          "--rare": it ? TIER_COLOR[gearBase(it.base).tier] : undefined,
                        } as React.CSSProperties
                      }
                      onClick={() => onView({ kind: "equip", id, slot: s })}
                    >
                      {it ? (
                        <>
                          <span
                            className="px-grade text-3xl"
                            style={{ color: GRADE_COLOR[grade(it)] }}
                          >
                            {grade(it)}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-xs text-white/70">สล็อต {s + 1}</span>
                            <span className="block truncate font-semibold">
                              {gearBase(it.base).name} {it.plus > 0 && `+${it.plus}`}
                            </span>
                          </span>
                        </>
                      ) : (
                        <span className="text-sm text-white/70">
                          สล็อต {s + 1}: ว่าง แตะเพื่อใส่
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {tab === "skin" && (
              <div className="grid grid-cols-2 gap-2 sm:max-w-sm">
                {[0, 1].map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={o.skin === k}
                    className="px-slot flex flex-col items-center p-3"
                    onClick={() =>
                      setSave((s) => {
                        const have = s.roster[id];
                        return have
                          ? { ...s, roster: { ...s.roster, [id]: { ...have, skin: k } } }
                          : s;
                      })
                    }
                  >
                    <Sprite id={skinRef(id, k)} className="h-28 w-22" />
                    <span className="text-sm">{k ? "สีพิเศษ" : "ชุดดั้งเดิม"}</span>
                  </button>
                ))}
              </div>
            )}

            {tab === "up" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="px-slot p-3">
                  <h4 className="font-semibold">อ่านคัมภีร์</h4>
                  <p className="text-xs text-white/70">
                    +{SCROLL_XP} ค่าประสบการณ์ · เหลือ {save.scrolls} เล่ม
                  </p>
                  <button
                    type="button"
                    className="px-key mt-2 w-full"
                    onClick={readScroll}
                    disabled={save.scrolls < 1 || o.level >= MAX_LEVEL}
                  >
                    <ScrollText className="size-4" aria-hidden /> ใช้คัมภีร์
                  </button>
                </div>
                <div
                  className={cn("px-slot p-3", o.awakened && "px-rare")}
                  style={{ "--rare": "var(--em-gold-500)" } as React.CSSProperties}
                >
                  <h4 className="font-semibold">ตื่นรู้</h4>
                  <p className="text-xs text-white/70">
                    พลังชีวิต โจมตี ป้องกัน +{AWAKEN_BONUS}% · ต้องเลเวล {AWAKEN_LEVEL} และแร่{" "}
                    {AWAKEN_ORE} (มี {save.ore})
                  </p>
                  <button
                    type="button"
                    className="px-key px-key-gold mt-2 w-full"
                    style={{ "--key": "var(--em-gold-500)" } as React.CSSProperties}
                    disabled={o.awakened || o.level < AWAKEN_LEVEL || save.ore < AWAKEN_ORE}
                    onClick={() => setSave((s) => awaken(s, id))}
                  >
                    <Sparkles className="size-4" aria-hidden />{" "}
                    {o.awakened ? "ตื่นรู้แล้ว" : "ตื่นรู้"}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
