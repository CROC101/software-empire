import { describe, expect, it } from "vitest";
import { paintFoe, paintHero, runs, H, W } from "../art/paint";
import {
  fireUlt,
  GAUGE_FULL,
  makeAlly,
  makeFoe,
  newBattle,
  pickTarget,
  roundOrder,
  step,
} from "./battle";
import { BOSSES, FOES, HEROES, matchup, STARTERS } from "./data";
import { must } from "./must";
import { seeded } from "./rng";
import { accountLevel, addHeroes, addXp, loadSave, newSave, writeSave } from "./save";
import { PITY, summon } from "./summon";
import { reward, STORY_WAVES, waveFoes, waveInfo } from "./waves";

const team = () => STARTERS.map((id, slot) => makeAlly(id, 10, 0, slot));

describe("data", () => {
  it("has 12 original heroes with unique ids and every star tier", () => {
    expect(new Set(HEROES.map((h) => h.id)).size).toBe(12);
    for (const s of [3, 4, 5]) expect(HEROES.some((h) => h.stars === s)).toBe(true);
  });
  it("element wheel: fire beats wind, water beats fire, light and dark beat each other", () => {
    expect(matchup("fire", "wind")).toBe(1);
    expect(matchup("wind", "fire")).toBe(-1);
    expect(matchup("water", "fire")).toBe(1);
    expect(matchup("light", "dark")).toBe(1);
    expect(matchup("dark", "light")).toBe(1);
    expect(matchup("fire", "light")).toBe(0);
  });
});

describe("battle", () => {
  it("front row guards the back row from front attackers", () => {
    const b = newBattle(team(), [makeFoe("golem-e", 5, 0), makeFoe("wisp-l", 5, 2)]);
    const tok = must(b.units.find((u) => u.ref === "kai"));
    expect(pickTarget(b, tok)?.ref).toBe("golem-e");
  });
  it("orders a round by speed", () => {
    const b = newBattle(team(), [makeFoe("bat-w", 1, 2)]);
    const order = roundOrder(b).map((uid) => must(b.units.find((u) => u.uid === uid)).spd);
    expect(order).toEqual([...order].sort((a, c) => c - a));
  });
  it("a level 10 starter team clears wave 1 and the fight ends", () => {
    const b = newBattle(team(), waveFoes(waveInfo("story", 1)));
    const rng = seeded(7);
    for (let i = 0; i < 500 && !b.winner; i++) {
      for (const u of b.units)
        if (u.side === "ally" && u.gauge >= GAUGE_FULL) fireUlt(b, u.uid, rng);
      step(b, rng);
    }
    expect(b.winner).toBe("ally");
    expect(step(b, rng)).toEqual([]);
  });
  it("an ultimate needs a full gauge and empties it", () => {
    const b = newBattle(team(), [makeFoe("slime-w", 1, 0)]);
    const rng = seeded(1);
    expect(fireUlt(b, "a0", rng)).toEqual([]);
    must(b.units[0]).gauge = GAUGE_FULL;
    const events = fireUlt(b, "a0", rng);
    expect(events[0]).toMatchObject({ kind: "ult", from: "a0" });
    expect(must(b.units[0]).gauge).toBe(0);
  });
  it("heal never goes over max HP", () => {
    const mina = makeAlly("mina", 5, 0, 2);
    const kai = makeAlly("kai", 5, 0, 0);
    kai.hp = kai.maxHp - 3;
    const b = newBattle([kai, mina], [makeFoe("slime-w", 1, 0)]);
    mina.gauge = GAUGE_FULL;
    fireUlt(b, mina.uid, seeded(2));
    expect(kai.hp).toBe(kai.maxHp);
  });
});

describe("waves", () => {
  it("every 10th wave is a boss and story has 40", () => {
    expect(STORY_WAVES).toBe(40);
    expect(waveInfo("story", 10).boss).toBe(true);
    expect(waveInfo("story", 11).boss).toBe(false);
    expect(waveInfo("infinite", 20).boss).toBe(true);
    expect(waveFoes(waveInfo("story", 10)).some((u) => u.boss)).toBe(true);
  });
  it("foes take distinct slots and grow with the wave", () => {
    for (let n = 1; n <= 40; n++) {
      const foes = waveFoes(waveInfo("story", n));
      expect(new Set(foes.map((f) => f.slot)).size).toBe(foes.length);
    }
    expect(waveInfo("infinite", 30).level).toBeGreaterThan(waveInfo("infinite", 5).level);
  });
  it("story replays pay less than a first clear", () => {
    const w = waveInfo("story", 3);
    expect(reward(w, true).gems).toBeGreaterThan(reward(w, false).gems);
    expect(reward(waveInfo("story", 10), true).scrolls).toBe(3);
  });
});

describe("summon", () => {
  it("pity gives a 5-star by pull 60", () => {
    const always3 = () => 0.99;
    const { ids, pity } = summon(1, PITY - 1, always3);
    expect(must(HEROES.find((h) => h.id === ids[0])).stars).toBe(5);
    expect(pity).toBe(0);
  });
  it("a ten-pull has at least one 4-star", () => {
    for (let seed = 0; seed < 50; seed++) {
      const { ids } = summon(10, 0, seeded(seed));
      expect(ids).toHaveLength(10);
      expect(ids.some((id) => must(HEROES.find((h) => h.id === id)).stars >= 4)).toBe(true);
    }
  });
});

describe("save", () => {
  it("round-trips and rejects junk", () => {
    const mem = new Map<string, string>();
    const store = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
    };
    const s = { ...newSave(), gems: 42 };
    writeSave(s, store);
    expect(loadSave(store).gems).toBe(42);
    mem.set("crocwork-pixel-save", '{"v":1,"gems":-5}');
    expect(loadSave(store)).toEqual(newSave());
    mem.set("crocwork-pixel-save", "not json");
    expect(loadSave(store)).toEqual(newSave());
    // a save from before account XP still loads
    const { xp: _xp, ...old } = { ...newSave(), gems: 7 };
    mem.set("crocwork-pixel-save", JSON.stringify(old));
    expect(loadSave(store)).toMatchObject({ gems: 7, xp: 0 });
  });

  it("turns account XP into a level", () => {
    expect(accountLevel(0)).toEqual({ level: 1, xp: 0, need: 100 });
    expect(accountLevel(100 + 200 + 50)).toEqual({ level: 3, xp: 50, need: 300 });
  });
  it("XP rolls over levels and dupes cap at 5", () => {
    expect(addXp({ level: 1, xp: 0, dupes: 0 }, 75 + 100 + 10)).toEqual({
      level: 3,
      xp: 10,
      dupes: 0,
    });
    let s = newSave();
    for (let i = 0; i < 7; i++) s = addHeroes(s, ["kai"]);
    expect(s.roster.kai?.dupes).toBe(5);
    s = addHeroes(s, ["kuro"]);
    expect(s.roster.kuro).toEqual({ level: 1, xp: 0, dupes: 0 });
  });
});

describe("pixel painter", () => {
  it("paints every hero and foe on the 32x40 grid with an outline", () => {
    for (const g of [
      ...HEROES.map((h) => paintHero(h.look)),
      ...[...FOES, ...BOSSES].map(paintFoe),
    ]) {
      expect(g).toHaveLength(H);
      expect(g[0]).toHaveLength(W);
      expect(g.flat().filter(Boolean).length).toBeGreaterThan(200);
      expect(runs(g).length).toBeLessThan(700);
    }
  });
});
