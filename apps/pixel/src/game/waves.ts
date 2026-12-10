/// Stages. Story: 4 chapters of 10 waves, wave 10 of each is the boss. Infinite: the chapters loop
/// forever and the foes keep getting stronger. Foes are picked in a fixed order, so a wave is the
/// same every time you play it.
import { must } from "./must";
import { CHAPTERS, foeById, type Chapter } from "./data";
import { makeFoe, type Unit } from "./battle";

/** farm: replay a cleared story wave for relics; bossfarm: n = chapter, only its boss */
export type Mode = "story" | "infinite" | "farm" | "bossfarm";
export const STORY_WAVES = CHAPTERS.length * 10;

export type Wave = {
  mode: Mode;
  n: number;
  chapter: Chapter;
  /** 1..10 inside the chapter */
  step: number;
  boss: boolean;
  level: number;
};

export function waveInfo(mode: Mode, at: number): Wave {
  const n = mode === "bossfarm" ? at * 10 : at;
  const chapter = must(CHAPTERS[Math.floor((n - 1) / 10) % CHAPTERS.length]);
  const step = ((n - 1) % 10) + 1;
  const level = mode !== "infinite" ? 1 + Math.floor((n - 1) * 1.3) : 3 + Math.floor(n * 1.6);
  return { mode, n, chapter, step, boss: step === 10, level };
}

/** foes in slots: front foes take 0/1, back foes 2/3, the rest fill what is free */
export function waveFoes(w: Wave): Unit[] {
  const ids = w.boss
    ? [w.chapter.boss, must(w.chapter.foes[w.n % 4]), must(w.chapter.foes[(w.n + 1) % 4])]
    : Array.from({ length: w.step <= 3 ? 2 : w.step <= 7 ? 3 : 4 }, (_, i) =>
        must(w.chapter.foes[(w.n + i) % 4]),
      );
  const free = [0, 1, 2, 3];
  return ids.map((id, i) => {
    const wants = must(foeById(id), id).role === "front" ? [0, 1] : [2, 3];
    const slot = wants.find((s) => free.includes(s)) ?? must(free[0]);
    free.splice(free.indexOf(slot), 1);
    // minions beside a boss are a little weaker
    return makeFoe(id, w.boss && i > 0 ? Math.max(1, w.level - 2) : w.level, slot);
  });
}

/** gems and team XP for a clear; a story wave pays its full gems only the first time */
export function reward(w: Wave, firstClear: boolean) {
  const xp = (30 + w.n * 8) * (w.boss ? 2 : 1);
  const full = w.boss ? 120 : 15 + Math.floor(w.n / 5) * 5;
  const gems = w.mode === "infinite" ? Math.round(full * 0.6) : firstClear ? full : 5;
  // farm modes pay XP and loot, the relic roll is the prize
  return { gems, xp, scrolls: w.boss ? 3 : 0 };
}
