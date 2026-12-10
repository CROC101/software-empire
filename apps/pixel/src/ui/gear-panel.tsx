import { cn } from "@empire/ui";
import { Gem, Hammer, Lock, LockOpen, Pickaxe } from "lucide-react";
import { useState } from "react";
import { CHAPTERS, heroById } from "@/game/data";
import {
  BAG,
  craftBase,
  CRAFT,
  gearBase,
  grade,
  GRADES,
  lines,
  MAX_PLUS,
  quality,
  reforge,
  reforgeCost,
  roll,
  SALVAGE,
  STAT_TH,
  TIER_TH,
  unit,
  upgradeCost,
  type Grade,
  type Item,
  type Tier,
} from "@/game/gear";
import { must } from "@/game/must";
import {
  buyLegend,
  equip,
  FIVE_STARS,
  LEGEND_PRICE,
  sell,
  stash,
  wearer,
  type Save,
} from "@/game/save";
import { HeroChip, MetaTabs, type SetSave } from "./meta-frame";
import { Sprite } from "./sprite";

export const TIER_COLOR: Record<Tier, string> = {
  common: "var(--em-ink-500)",
  epic: "var(--em-violet-400)",
  legend: "var(--em-gold-300)",
};
export const GRADE_COLOR: Record<Grade, string> = {
  C: "var(--em-ink-300)",
  B: "var(--em-croc-400)",
  A: "var(--em-sky-400)",
  S: "var(--em-violet-400)",
  X: "var(--em-coral-400)",
};

/** one item: rarity border, grade letter, + level, lock, who wears it */
export function ItemSlot({
  it,
  save,
  onClick,
  selected,
}: {
  it: Item;
  save: Save;
  onClick: () => void;
  selected?: boolean;
}) {
  const base = gearBase(it.base);
  const g = grade(it);
  const who = wearer(save, it.uid);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={`${base.name} เกรด ${g} +${it.plus}${it.locked ? " ล็อกอยู่" : ""}`}
      className="px-slot grid aspect-square place-items-center p-1"
      style={{ "--rare": TIER_COLOR[base.tier] } as React.CSSProperties}
    >
      <span className="px-grade text-2xl" style={{ color: GRADE_COLOR[g] }}>
        {g}
      </span>
      <span className="absolute left-1 top-0.5 text-[10px] tabular-nums">{quality(it)}%</span>
      {it.plus > 0 && (
        <span className="absolute right-1 top-0.5 text-[10px] font-bold text-(--em-gold-300)">
          +{it.plus}
        </span>
      )}
      {it.locked && <Lock className="absolute bottom-1 left-1 size-3" aria-hidden />}
      {who && <Sprite id={who} className="absolute bottom-0 right-0 h-5 w-4" />}
    </button>
  );
}

function ItemInfo({ it, save }: { it: Item; save: Save }) {
  const base = gearBase(it.base);
  const who = wearer(save, it.uid);
  return (
    <div>
      <p className="text-xs" style={{ color: TIER_COLOR[base.tier] }}>
        {TIER_TH[base.tier]} · {must(CHAPTERS[base.chapter]).name}
      </p>
      <h3 className="font-heading text-lg font-black">
        {base.name} {it.plus > 0 && <span className="text-(--em-gold-300)">+{it.plus}</span>}
      </h3>
      <p className="text-sm">
        เกรด{" "}
        <span className="px-grade" style={{ color: GRADE_COLOR[grade(it)] }}>
          {grade(it)}
        </span>{" "}
        · ค่าสุ่ม {quality(it)}%
      </p>
      <ul className="mt-2 space-y-0.5 text-sm tabular-nums">
        {lines(it).map((l) => (
          <li key={l.stat} className="flex justify-between">
            <span className="text-white/70">{STAT_TH[l.stat]}</span>+{l.value}
            {unit(l.stat)}
          </li>
        ))}
      </ul>
      <p className="mt-1 text-xs text-white/70">
        {who ? `ใส่อยู่กับ ${heroById(who)?.name}` : "ยังไม่มีใครใส่"}
      </p>
    </div>
  );
}

const byQuality = (a: Item, b: Item) =>
  gearBase(b.base).tier.localeCompare(gearBase(a.base).tier) || quality(b) - quality(a);

type GearTab = "bag" | "forge" | "craft" | "legend";

/** the bag and the blacksmith: sell, lock, + levels, reforge, craft, legend shop */
export function GearPanel({
  save,
  setSave,
  tab,
  onTab,
}: {
  save: Save;
  setSave: SetSave;
  tab: GearTab;
  onTab: (t: GearTab) => void;
}) {
  const [pick, setPick] = useState<string | null>(null);
  const [selling, setSelling] = useState<Set<string> | null>(null);
  const [note, setNote] = useState("");
  const it = save.bag.find((i) => i.uid === pick);
  const bag = [...save.bag].sort(byQuality);

  const patch = (uid: string, f: (i: Item) => Item) =>
    setSave((s) => ({ ...s, bag: s.bag.map((i) => (i.uid === uid ? f(i) : i)) }));

  const upgrade = () => {
    if (!it || it.plus >= MAX_PLUS || save.ore < upgradeCost(it)) return;
    const cost = upgradeCost(it);
    setSave((s) => ({
      ...s,
      ore: s.ore - cost,
      bag: s.bag.map((i) => (i.uid === it.uid ? { ...i, plus: i.plus + 1 } : i)),
    }));
  };

  const sellNow = (uids: string[]) => {
    const r = sell(save, uids);
    setSave(() => r.save);
    setNote(r.gems ? `ขายได้ ${r.gems} อัญมณี` : "ไม่มีชิ้นที่ขายได้ (ล็อกหรือมีคนใส่อยู่)");
    setSelling(null);
    if (pick && uids.includes(pick)) setPick(null);
  };

  return (
    <div>
      <MetaTabs
        tabs={[
          { id: "bag", label: "กระเป๋า" },
          { id: "forge", label: "รีฟอร์จ" },
          { id: "craft", label: "ประดิษฐ์" },
          { id: "legend", label: "ตำนาน" },
        ]}
        value={tab}
        onChange={(t) => {
          onTab(t);
          setNote("");
        }}
      />
      <div className="mb-3 flex flex-wrap gap-2 text-sm">
        <span className="px-chip">
          <Gem className="size-3.5 text-(--em-sky-400)" aria-hidden /> {save.gems}
        </span>
        <span className="px-chip">
          <Pickaxe className="size-3.5 text-(--em-gold-300)" aria-hidden /> แร่ {save.ore}
        </span>
        <span className="px-chip">
          กระเป๋า {save.bag.length}/{BAG}
        </span>
      </div>

      {tab === "bag" && (
        <div className="grid gap-4 md:grid-cols-[1fr_17rem]">
          <section>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="px-btn"
                aria-pressed={!!selling}
                onClick={() => setSelling(selling ? null : new Set())}
              >
                เลือกขาย
              </button>
              {selling && (
                <button
                  type="button"
                  className="px-key min-h-9"
                  style={{ "--key": "var(--em-coral-500)" } as React.CSSProperties}
                  disabled={selling.size === 0}
                  onClick={() => sellNow([...selling])}
                >
                  ขาย {selling.size} ชิ้น
                </button>
              )}
              <label className="ml-auto inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={save.autoSell}
                  onChange={(e) => setSave((s) => ({ ...s, autoSell: e.target.checked }))}
                />
                ขายของธรรมดาอัตโนมัติ
              </label>
            </div>
            {bag.length === 0 ? (
              <p className="text-sm text-white/70">กระเป๋าว่าง ชนะด่านแล้วจะได้อุปกรณ์</p>
            ) : (
              <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-8">
                {bag.map((i) => (
                  <ItemSlot
                    key={i.uid}
                    it={i}
                    save={save}
                    selected={selling ? selling.has(i.uid) : pick === i.uid}
                    onClick={() => {
                      if (!selling) {
                        setPick(i.uid);
                        return;
                      }
                      const next = new Set(selling);
                      if (next.has(i.uid)) next.delete(i.uid);
                      else next.add(i.uid);
                      setSelling(next);
                    }}
                  />
                ))}
              </div>
            )}
            {note && (
              <p className="mt-2 text-sm text-(--em-gold-300)" aria-live="polite">
                {note}
              </p>
            )}
          </section>
          <aside className="px-panel h-fit p-3">
            {it ? (
              <>
                <ItemInfo it={it} save={save} />
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    className="px-btn"
                    onClick={() => patch(it.uid, (i) => ({ ...i, locked: !i.locked }))}
                  >
                    {it.locked ? (
                      <LockOpen className="size-4" aria-hidden />
                    ) : (
                      <Lock className="size-4" aria-hidden />
                    )}
                    {it.locked ? "ปลดล็อก" : "ล็อก"}
                  </button>
                  <button
                    type="button"
                    className="px-btn"
                    disabled={it.locked || !!wearer(save, it.uid)}
                    onClick={() => sellNow([it.uid])}
                  >
                    ขาย {SALVAGE[gearBase(it.base).tier]}
                  </button>
                  <button
                    type="button"
                    className="px-key col-span-2"
                    disabled={it.plus >= MAX_PLUS || save.ore < upgradeCost(it)}
                    onClick={upgrade}
                  >
                    {it.plus >= MAX_PLUS
                      ? "ตีบวกเต็มแล้ว"
                      : `ตีบวก +${it.plus + 1} · แร่ ${upgradeCost(it)}`}
                  </button>
                  <button
                    type="button"
                    className="px-btn col-span-2"
                    onClick={() => onTab("forge")}
                  >
                    <Hammer className="size-4" aria-hidden /> ไปรีฟอร์จ
                  </button>
                </div>
              </>
            ) : (
              <p className="text-sm text-white/70">แตะอุปกรณ์เพื่อดูค่าและตีบวก</p>
            )}
          </aside>
        </div>
      )}

      {tab === "forge" && <Forge save={save} setSave={setSave} it={it} onPick={setPick} />}
      {tab === "craft" && <Craft save={save} setSave={setSave} />}
      {tab === "legend" && <Legend save={save} setSave={setSave} />}
    </div>
  );
}

function Forge({
  save,
  setSave,
  it,
  onPick,
}: {
  save: Save;
  setSave: SetSave;
  it?: Item;
  onPick: (uid: string) => void;
}) {
  const [target, setTarget] = useState<Grade | "">("");
  const [note, setNote] = useState("");

  const run = () => {
    if (!it) return;
    const r = reforge(it, save.ore, Math.random, target || undefined);
    if (!r.tries) return;
    setSave((s) => ({
      ...s,
      ore: s.ore - r.spent,
      bag: s.bag.map((i) => (i.uid === it.uid ? r.item : i)),
    }));
    setNote(`สุ่ม ${r.tries} ครั้ง ใช้แร่ ${r.spent} ได้เกรด ${grade(r.item)}`);
  };

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_17rem]">
      <section>
        <p className="mb-2 text-sm text-white/70">
          รีฟอร์จสุ่มค่าทุกบรรทัดใหม่ ค่า + ที่ตีไว้ยังอยู่ เลือกชิ้นที่จะทำ
        </p>
        <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-8">
          {[...save.bag].sort(byQuality).map((i) => (
            <ItemSlot
              key={i.uid}
              it={i}
              save={save}
              selected={it?.uid === i.uid}
              onClick={() => onPick(i.uid)}
            />
          ))}
        </div>
      </section>
      <aside className="px-panel h-fit p-3">
        {it ? (
          <>
            <ItemInfo it={it} save={save} />
            <label className="mt-3 block text-sm">
              สุ่มจนได้เกรด
              <select
                className="mt-1 block w-full bg-(--em-ink-900) p-2"
                value={target}
                onChange={(e) => setTarget(e.target.value as Grade | "")}
              >
                <option value="">สุ่มครั้งเดียว</option>
                {GRADES.slice(1).map((g) => (
                  <option key={g} value={g}>
                    {g} ขึ้นไป (อัตโนมัติ)
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="px-key mt-3 w-full"
              disabled={save.ore < reforgeCost(it)}
              onClick={run}
            >
              <Hammer className="size-4" aria-hidden /> รีฟอร์จ · แร่ {reforgeCost(it)} ต่อครั้ง
            </button>
            {note && (
              <p className="mt-2 text-sm text-(--em-gold-300)" aria-live="polite">
                {note}
              </p>
            )}
          </>
        ) : (
          <p className="text-sm text-white/70">เลือกอุปกรณ์ทางซ้าย</p>
        )}
      </aside>
    </div>
  );
}

function Craft({ save, setSave }: { save: Save; setSave: SetSave }) {
  const [chapter, setChapter] = useState(0);
  const [note, setNote] = useState("");
  const have = save.shards[chapter] ?? 0;

  const make = (tier: Tier) => {
    if (have < CRAFT[tier]) return;
    const r = stash(
      { ...save, shards: save.shards.map((n, i) => (i === chapter ? n - CRAFT[tier] : n)) },
      roll(craftBase(chapter, tier, Math.random), Math.random, ""),
    );
    setSave(() => r.save);
    setNote(
      r.item
        ? `ได้ ${gearBase(r.item.base).name} เกรด ${grade(r.item)}`
        : `กระเป๋าเต็ม ได้ ${r.gems} อัญมณีแทน`,
    );
  };

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {CHAPTERS.slice(0, save.shards.length).map((c, i) => (
          <button
            key={c.name}
            type="button"
            className="px-btn"
            aria-pressed={chapter === i}
            onClick={() => setChapter(i)}
          >
            {c.name} · {save.shards[i]} ชิ้นส่วน
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {(["common", "epic", "legend"] as const).map((tier) => (
          <div
            key={tier}
            className="px-slot flex flex-col items-center gap-2 p-4 text-center"
            style={{ "--rare": TIER_COLOR[tier] } as React.CSSProperties}
          >
            <span className="font-heading text-lg font-black" style={{ color: TIER_COLOR[tier] }}>
              {TIER_TH[tier]}
            </span>
            <span className="text-xs text-white/70">สุ่มอุปกรณ์{TIER_TH[tier]}ของบทนี้ 1 ชิ้น</span>
            <button
              type="button"
              className="px-key w-full"
              disabled={have < CRAFT[tier]}
              onClick={() => make(tier)}
            >
              ประดิษฐ์ · {CRAFT[tier]} ชิ้นส่วน
            </button>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-white/70" aria-live="polite">
        {note || "ชิ้นส่วนได้จากการชนะด่านในบทนั้น บอสให้มากกว่า"}
      </p>
    </div>
  );
}

function Legend({ save, setSave }: { save: Save; setSave: SetSave }) {
  const [pick, setPick] = useState(must(FIVE_STARS[0]));
  const h = must(heroById(pick), pick);
  const owned = !!save.roster[pick];
  return (
    <div className="grid gap-4 md:grid-cols-[1fr_17rem]">
      <section>
        <p className="mb-2 text-sm">
          เหรียญตำนาน{" "}
          <span className="font-bold tabular-nums text-(--em-gold-300)">
            {save.legend}/{LEGEND_PRICE}
          </span>{" "}
          · ได้จากบอสที่ล้มครั้งแรก
        </p>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
          {FIVE_STARS.map((id) => (
            <HeroChip
              key={id}
              hero={must(heroById(id), id)}
              save={save}
              selected={pick === id}
              onClick={() => setPick(id)}
            />
          ))}
        </div>
      </section>
      <aside className="px-panel h-fit p-3 text-center">
        <Sprite id={h.id} className="mx-auto h-28 w-22" />
        <h3 className="font-heading text-lg font-black">{h.name}</h3>
        <p className="text-xs text-white/70">{h.title}</p>
        <button
          type="button"
          className={cn("px-key px-key-gold mt-3 w-full")}
          style={{ "--key": "var(--em-gold-500)" } as React.CSSProperties}
          disabled={save.legend < LEGEND_PRICE}
          onClick={() => setSave((s) => buyLegend(s, h.id))}
        >
          {owned ? "รับดาวเสริม" : "รับฮีโร่"} · {LEGEND_PRICE} เหรียญ
        </button>
      </aside>
    </div>
  );
}

/** slot N of a hero: pick an item from the bag, take it off, or jump to the bag */
export function EquipPicker({
  save,
  setSave,
  hero,
  slot,
  onDone,
  onBag,
}: {
  save: Save;
  setSave: SetSave;
  hero: string;
  slot: 0 | 1;
  onDone: () => void;
  onBag: () => void;
}) {
  const now = save.roster[hero]?.gear[slot] ?? null;
  const [pick, setPick] = useState<string | null>(now);
  const it = save.bag.find((i) => i.uid === pick);
  return (
    <div>
      <h3 className="mb-2 font-heading text-lg font-black">สล็อต {slot + 1}: เลือกอุปกรณ์</h3>
      <div className="grid gap-4 md:grid-cols-[1fr_17rem]">
        <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-8">
          {[...save.bag].sort(byQuality).map((i) => (
            <ItemSlot
              key={i.uid}
              it={i}
              save={save}
              selected={pick === i.uid}
              onClick={() => setPick(i.uid)}
            />
          ))}
          {save.bag.length === 0 && (
            <p className="col-span-full text-sm text-white/70">ยังไม่มีอุปกรณ์</p>
          )}
        </div>
        <aside className="px-panel h-fit p-3">
          {it ? (
            <ItemInfo it={it} save={save} />
          ) : (
            <p className="text-sm text-white/70">เลือกชิ้นที่จะใส่</p>
          )}
          <div className="mt-3 grid gap-2">
            <button
              type="button"
              className="px-key"
              disabled={!it || it.uid === now}
              onClick={() => {
                setSave((s) => equip(s, hero, slot, pick));
                onDone();
              }}
            >
              ใส่อุปกรณ์
            </button>
            <button
              type="button"
              className="px-btn"
              disabled={!now}
              onClick={() => {
                setSave((s) => equip(s, hero, slot, null));
                onDone();
              }}
            >
              ถอดอุปกรณ์
            </button>
            <button type="button" className="px-btn" onClick={onBag}>
              ไปที่อุปกรณ์
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

export type { GearTab };
