import { useState } from "react";
import { HEROES } from "@/game/data";
import { emblemValue, EMBLEM_TIERS, rerollEmblem, type Emblem } from "@/game/emblem";
import { STAT_TH, unit } from "@/game/gear";
import { must } from "@/game/must";
import type { Save } from "@/game/save";
import { HeroChip, MetaTabs, type SetSave } from "./meta-frame";
import { skinRef, Sprite } from "./sprite";

type Filter = "all" | "team" | "none";

const tierOf = (e: Emblem) => must(EMBLEM_TIERS[e.tier]);
const label = (e: Emblem) =>
  `${tierOf(e).name} · ${STAT_TH[e.stat]} +${emblemValue(e)}${unit(e.stat)}`;

/** one emblem per hero, rolled with tokens; auto rolls until a rarity */
export function EmblemPanel({ save, setSave }: { save: Save; setSave: SetSave }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [pick, setPick] = useState<string>(() => save.team.find(Boolean) ?? "kai");
  const [min, setMin] = useState(-1);
  const [note, setNote] = useState("");
  const owned = HEROES.filter((h) => save.roster[h.id]);
  const list = owned.filter((h) =>
    filter === "team"
      ? save.team.includes(h.id)
      : filter === "none"
        ? !save.roster[h.id]?.emblem
        : true,
  );
  const withEmblem = owned.filter((h) => save.roster[h.id]?.emblem).length;
  const o = save.roster[pick];
  const now = o?.emblem ?? null;

  const roll = () => {
    if (!o || save.tokens < 1) return;
    const r = rerollEmblem(save.tokens, Math.random, min < 0 ? undefined : min);
    const got = r.emblem;
    if (!got) return;
    setSave((s) => {
      const h = s.roster[pick];
      return h
        ? {
            ...s,
            tokens: s.tokens - r.used,
            roster: { ...s.roster, [pick]: { ...h, emblem: got } },
          }
        : s;
    });
    setNote(`ใช้ ${r.used} เหรียญ ได้ ${label(got)}`);
  };

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_18rem]">
      <section>
        <MetaTabs
          tabs={[
            { id: "all", label: "ทั้งหมด" },
            { id: "team", label: "ทีม" },
            { id: "none", label: "ไม่มี" },
          ]}
          value={filter}
          onChange={setFilter}
        />
        <p className="mb-2 text-sm text-white/70">
          มีเหรียญตรา {withEmblem}/{owned.length} ตัว
        </p>
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
          {list.map((h) => {
            const e = save.roster[h.id]?.emblem;
            return (
              <HeroChip
                key={h.id}
                hero={h}
                save={save}
                selected={pick === h.id}
                note={e ? must(EMBLEM_TIERS[e.tier]).name : undefined}
                onClick={() => {
                  setPick(h.id);
                  setNote("");
                }}
              />
            );
          })}
          {list.length === 0 && (
            <p className="col-span-full text-sm text-white/70">ไม่มีฮีโร่ในกลุ่มนี้</p>
          )}
        </div>
      </section>

      <aside className="px-panel h-fit p-3">
        <div className="flex items-center gap-3">
          <Sprite id={skinRef(pick, o?.skin ?? 0)} className="h-20 w-16" />
          <div className="min-w-0">
            <p className="text-xs text-white/70">เหรียญตราตอนนี้</p>
            {now ? (
              <p className="font-heading font-black" style={{ color: tierOf(now).color }}>
                {label(now)}
              </p>
            ) : (
              <p className="text-sm">ยังไม่มี</p>
            )}
          </div>
        </div>
        <p className="mt-3 text-sm">
          เหรียญสุ่ม{" "}
          <span className="font-bold tabular-nums text-(--em-gold-300)">{save.tokens}</span> ·
          ได้จากบอส
        </p>
        <label className="mt-2 block text-sm">
          สุ่มจนได้อย่างน้อย
          <select
            className="mt-1 block w-full bg-(--em-ink-900) p-2"
            value={min}
            onChange={(e) => setMin(Number(e.target.value))}
          >
            <option value={-1}>สุ่มครั้งเดียว</option>
            {EMBLEM_TIERS.slice(1).map((t, i) => (
              <option key={t.name} value={i + 1}>
                {t.name} (อัตโนมัติ)
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="px-key mt-3 w-full"
          disabled={save.tokens < 1}
          onClick={roll}
        >
          สุ่มเหรียญตรา · 1 เหรียญต่อครั้ง
        </button>
        {note && (
          <p className="mt-2 text-sm text-(--em-gold-300)" aria-live="polite">
            {note}
          </p>
        )}
        <h3 className="mt-4 text-xs text-white/70">โอกาสออก</h3>
        <ul className="mt-1 space-y-0.5 text-sm tabular-nums">
          {EMBLEM_TIERS.map((t) => (
            <li key={t.name} className="flex justify-between">
              <span style={{ color: t.color }}>{t.name}</span>
              {t.odds}%
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-white/70">สุ่มใหม่ทับของเดิมเสมอ</p>
      </aside>
    </div>
  );
}
