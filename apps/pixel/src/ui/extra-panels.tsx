import { cn } from "@empire/ui";
import { useState } from "react";
import { HEROES, ELEMENT_INFO } from "@/game/data";
import { RARES, RARE_TH } from "@/game/drops";
import {
  CODEX_STEPS,
  DAILY_GEMS,
  EGG_COST,
  EGG_RATES,
  PETS,
  PET_TIER_TH,
  SHOP,
  petAtk,
  type Pet,
} from "@/game/pets";
import { seeded } from "@/game/rng";
import { buy, buyEgg, claimCodex, claimDaily, teamPower, type Save } from "@/game/save";
import type { SetSave } from "./meta-frame";
import { Sprite, Stars } from "./sprite";

const TIER_RING: Record<string, string> = {
  rare: "border-sky-400",
  epic: "border-violet-400",
  legend: "border-amber-300",
  mythic: "border-pink-400",
  secret: "border-white px-evo-glow",
};

/** hero index: every hero, owned or a silhouette, plus collection rewards */
export function CodexPanel({ save, setSave }: { save: Save; setSave: SetSave }) {
  const owned = Object.keys(save.roster).length;
  return (
    <div>
      <p className="mb-2 text-sm tabular-nums text-white/70">
        สะสมแล้ว {owned} / {HEROES.length} · ตื่นรู้{" "}
        {Object.values(save.roster).filter((o) => o?.awakened).length}
      </p>
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {CODEX_STEPS.map((st, i) => {
          const done = i < save.codex;
          const ready = i === save.codex && owned >= st.need;
          return (
            <button
              key={st.need}
              type="button"
              disabled={!ready}
              onClick={() => setSave(claimCodex)}
              className={cn("px-slot p-2 text-left text-xs", ready && "px-rare")}
            >
              <span className="block font-bold">เป็นเจ้าของ {st.need}</span>
              <span className="block tabular-nums">{st.gems.toLocaleString("th-TH")} อัญมณี</span>
              <span className="mt-1 block font-bold text-emerald-300">
                {done ? "รับแล้ว" : ready ? "กดรับ" : `${owned}/${st.need}`}
              </span>
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {HEROES.map((h) => {
          const o = save.roster[h.id];
          return (
            <div key={h.id} className="px-slot flex items-center gap-2 p-2">
              <div className="relative">
                <Sprite id={h.id} silhouette={!o} className="h-20 w-16" />
              </div>
              <div className="min-w-0 text-xs">
                <p className="truncate font-heading text-sm font-black">{o ? h.name : "???"}</p>
                <Stars n={h.stars} />
                <p style={{ color: ELEMENT_INFO[h.element].color }}>
                  {ELEMENT_INFO[h.element].th} · {h.role === "front" ? "แนวหน้า" : "แนวหลัง"}
                </p>
                <p className="text-white/60">
                  {o ? (o.awakened ? "ตื่นรู้แล้ว" : "เป็นเจ้าของแล้ว") : "ยังไม่มี"}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** eggs and pets: every distinct pet adds team attack */
export function PetsPanel({ save, setSave }: { save: Save; setSave: SetSave }) {
  const [got, setGot] = useState<Pet | null>(null);
  const hatchOne = () => {
    const r = buyEgg(save, seeded(Date.now()));
    if (!r.pet) return;
    setGot(r.pet);
    setSave(() => r.save);
  };
  const have = PETS.filter((p) => (save.pets[p.id] ?? 0) > 0).length;
  return (
    <div className="grid gap-4 md:grid-cols-[16rem_1fr]">
      <section className="px-panel h-fit p-4 text-center">
        <div className="mx-auto grid size-24 place-items-center rounded-full border-4 border-amber-300 text-5xl">
          {got ? got.glyph : "🥚"}
        </div>
        {got && (
          <p className="mt-2 font-heading font-black">
            ได้ {got.name} ({PET_TIER_TH[got.tier]})
          </p>
        )}
        <ul className="mt-3 space-y-0.5 text-left text-xs tabular-nums">
          <li>หายาก {(100 - Object.values(EGG_RATES).reduce((a, b) => a + b, 0)).toFixed(3)}%</li>
          {Object.entries(EGG_RATES).map(([k, v]) => (
            <li key={k}>
              {PET_TIER_TH[k as keyof typeof PET_TIER_TH]} {v}%
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="px-cta mt-3 w-full"
          disabled={save.gems < EGG_COST}
          onClick={hatchOne}
        >
          ฟักไข่ · {EGG_COST} อัญมณี
        </button>
      </section>
      <section>
        <p className="mb-2 text-sm tabular-nums text-white/70">
          สะสม {have} / {PETS.length} · โจมตีทีม +{petAtk(save.pets)}%
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PETS.map((p) => {
            const n = save.pets[p.id] ?? 0;
            return (
              <div
                key={p.id}
                className={cn(
                  "px-slot border-2 p-3 text-center",
                  TIER_RING[p.tier],
                  !n && "opacity-40",
                )}
              >
                <p className="text-4xl" aria-hidden>
                  {p.glyph}
                </p>
                <p className="text-sm font-bold">{n ? p.name : "???"}</p>
                <p className="text-xs text-white/70">
                  {PET_TIER_TH[p.tier]} · โจมตี +{p.atk}% · x{n}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

/** gem shop: free in-game currency only */
export function ShopPanel({ save, setSave }: { save: Save; setSave: SetSave }) {
  return (
    <div>
      <p className="mb-3 text-sm text-white/70">
        ใช้อัญมณีในเกมเท่านั้น ไม่มีการจ่ายเงินจริง · มี {save.gems.toLocaleString("th-TH")} อัญมณี
      </p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {SHOP.map((it) => (
          <div key={it.id} className="px-slot flex flex-col gap-2 p-4">
            <p className="font-heading text-lg font-black">{it.label}</p>
            <button
              type="button"
              className="px-cta mt-auto"
              disabled={save.gems < it.cost}
              onClick={() => setSave((s) => buy(s, it.id))}
            >
              {it.cost.toLocaleString("th-TH")} อัญมณี
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/** more: daily reward, settings, stats, help */
export function MorePanel({ save, setSave }: { save: Save; setSave: SetSave }) {
  const today = new Date().toISOString().slice(0, 10);
  const toggle = "px-slot flex items-center justify-between gap-2 p-3 text-sm";
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <section className="px-slot p-4">
        <h3 className="font-heading text-lg font-black">รางวัลรายวัน</h3>
        <button
          type="button"
          className="px-cta mt-3 w-full"
          disabled={save.daily === today}
          onClick={() => setSave((s) => claimDaily(s, today))}
        >
          {save.daily === today ? "รับแล้ววันนี้" : `รับ ${DAILY_GEMS} อัญมณี`}
        </button>
      </section>
      <section className="space-y-2">
        <h3 className="font-heading text-lg font-black">ตั้งค่า</h3>
        <label className={toggle}>
          สู้อัตโนมัติ
          <input
            type="checkbox"
            checked={save.auto}
            onChange={(e) => setSave((s) => ({ ...s, auto: e.target.checked }))}
          />
        </label>
        <label className={toggle}>
          ขายของธรรมดาอัตโนมัติ
          <input
            type="checkbox"
            checked={save.autoSell}
            onChange={(e) => setSave((s) => ({ ...s, autoSell: e.target.checked }))}
          />
        </label>
        <div className={toggle}>
          ความเร็ว
          <span className="flex gap-1">
            {([1, 2, 3] as const).map((v) => (
              <button
                key={v}
                type="button"
                className={cn("px-key h-8 px-2", save.speed === v && "px-key-gold")}
                onClick={() => setSave((s) => ({ ...s, speed: v }))}
              >
                {v}x
              </button>
            ))}
          </span>
        </div>
      </section>
      <section className="px-slot p-4 text-sm tabular-nums">
        <h3 className="font-heading text-lg font-black">สถิติ</h3>
        <p>พลังทีม {teamPower(save).toLocaleString("th-TH")}</p>
        <p>เนื้อเรื่องถึงด่าน {save.story}</p>
        <p>ไม่สิ้นสุดไกลสุด {save.best}</p>
        {RARES.map((k) => (
          <p key={k}>
            ของ{RARE_TH[k]} {save.relics[k]}
          </p>
        ))}
      </section>
      <section className="px-slot p-4 text-sm">
        <h3 className="font-heading text-lg font-black">ช่วยเหลือ</h3>
        <p className="text-white/70">
          ฮีโร่เลเวล 30 ตื่นรู้เป็นร่างสุดท้ายได้ (+20% พลังชีวิต โจมตี ป้องกัน) ·
          โหมดฟาร์มลุ้นของหายาก · สัตว์เลี้ยงทุกตัวที่มีเพิ่มโจมตีทั้งทีม
        </p>
      </section>
    </div>
  );
}
