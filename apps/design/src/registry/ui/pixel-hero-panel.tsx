"use client";

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";

// the game's gold double frame: gold rim, dark line, faint inner gold line
const FRAME =
  "border-2 border-(--em-gold-500) bg-(--em-ink-950) shadow-[inset_0_0_0_2px_var(--em-ink-975),inset_0_0_0_3px_color-mix(in_oklab,var(--em-gold-300)_50%,transparent),0_3px_0_rgb(0_0_0/0.55)]";

type Hero = {
  id: string;
  name: string;
  stars: number;
  color: string;
  hp: number;
  atk: number;
  spd: number;
};
const HEROES: Hero[] = [
  { id: "a", name: "ไค", stars: 3, color: "var(--em-coral-500)", hp: 160, atk: 52, spd: 14 },
  { id: "b", name: "นาวา", stars: 4, color: "var(--em-blue-500)", hp: 181, atk: 59, spd: 12 },
  { id: "c", name: "ไพร", stars: 3, color: "var(--em-croc-400)", hp: 150, atk: 48, spd: 16 },
  { id: "d", name: "มิว", stars: 4, color: "var(--em-violet-400)", hp: 170, atk: 63, spd: 15 },
];
const MENU = ["ฮีโร่", "กระเป๋า", "เหรียญตรา"];

/** A gold-framed game menu: side tabs, a hero grid, and a detail view with base or full stats. */
export default function PixelHeroPanel() {
  const still = useReducedMotion();
  const [menu, setMenu] = useState(0);
  const [pick, setPick] = useState<Hero | null>(null);
  const [full, setFull] = useState(false);
  const mult = full ? 1.15 : 1;

  return (
    <div className="flex w-full max-w-2xl gap-2 p-2">
      <nav className="flex flex-col gap-1.5" aria-label="เมนู">
        {MENU.map((m, i) => (
          <button
            key={m}
            type="button"
            aria-pressed={menu === i}
            onClick={() => {
              setMenu(i);
              setPick(null);
            }}
            className="w-16 border-2 border-(--em-ink-975) bg-(--em-blue-600) py-2 text-xs font-bold text-white aria-pressed:bg-(--em-violet-500)"
          >
            {m}
          </button>
        ))}
      </nav>
      <section className={`relative flex-1 p-4 pt-6 ${FRAME}`}>
        <h3 className="absolute -top-3 left-1/2 -translate-x-1/2 bg-(--em-gold-400) px-3 text-xs font-black text-(--em-ink-975)">
          {MENU[menu]}
        </h3>
        {pick && (
          <button
            type="button"
            onClick={() => setPick(null)}
            className="absolute top-2 left-2 size-6 bg-(--em-blue-600) text-sm font-bold text-white"
            aria-label="ย้อนกลับ"
          >
            {"<"}
          </button>
        )}
        {menu !== 0 ? (
          <p className="py-10 text-center text-sm text-white/70">หน้า{MENU[menu]}ในเกมจริง</p>
        ) : pick ? (
          <motion.div
            key={pick.id}
            initial={still ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid gap-3 sm:grid-cols-[8rem_1fr]"
          >
            <div className="grid place-items-center gap-1 bg-(--em-ink-900) p-3 text-white">
              <span className="size-14" style={{ background: pick.color }} aria-hidden />
              <b>{pick.name}</b>
              <span className="text-(--em-gold-300)">{"★".repeat(pick.stars)}</span>
            </div>
            <div>
              <button
                type="button"
                aria-pressed={full}
                onClick={() => setFull((f) => !f)}
                className="mb-2 bg-(--em-ink-800) px-2 py-1 text-xs text-white aria-pressed:bg-(--em-blue-600)"
              >
                {full ? "รวมอุปกรณ์และตื่นรู้" : "ค่าพื้นฐาน"}
              </button>
              <dl className="grid grid-cols-3 gap-1.5 text-white tabular-nums">
                {(
                  [
                    ["พลังชีวิต", pick.hp],
                    ["โจมตี", pick.atk],
                    ["ความเร็ว", pick.spd],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k} className="bg-(--em-ink-900) p-2">
                    <dt className="text-xs text-white/70">{k}</dt>
                    <dd className="font-bold">{Math.round(v * mult)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </motion.div>
        ) : (
          <ul className="grid grid-cols-4 gap-1.5">
            {HEROES.map((h) => (
              <li key={h.id}>
                <button
                  type="button"
                  onClick={() => setPick(h)}
                  className="grid w-full place-items-center gap-1 border border-white/10 bg-(--em-ink-900) p-2 text-xs text-white hover:border-(--em-gold-400)"
                >
                  <span className="size-8" style={{ background: h.color }} aria-hidden />
                  {h.name}
                  <span className="text-(--em-gold-300)">{"★".repeat(h.stars)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
