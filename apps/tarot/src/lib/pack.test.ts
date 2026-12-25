import { expect, test } from "vitest";
import { boardFor } from "./board";
import { createPack, DECK_SIZE, fanned } from "./pack";

const board = boardFor("three", "deal", 1440, 900);
const cards = (pack: ReturnType<typeof createPack>) =>
  pack.order.map((d) => `${d.card.id}${String(d.reversed)}`);

test("the pack stays one whole deck through washing, cutting and taking", () => {
  const pack = createPack();
  const run = (from: number, seconds: number) => {
    let time = from;
    for (; time < from + seconds * 1000; time += 16)
      pack.frame(time, 0.016, board, "three", { at: 30, pull: 0 }, false);
    return time;
  };
  pack.go("heap", 0);
  let time = run(0, 1.2);
  const spilled = cards(pack);
  pack.washAlone(time);
  time = run(time, 2.5);
  expect(pack.mixed).toBeGreaterThan(0.1);

  pack.go("cut", time);
  time = run(time, 1);
  const gathered = cards(pack);
  // the hand decides the order, but no card is lost or doubled
  expect(gathered).not.toEqual(spilled);
  expect([...gathered].sort()).toEqual([...spilled].sort());

  pack.go("fan", time, 30);
  time = run(time, 3);
  expect(cards(pack)).toEqual([...gathered.slice(48), ...gathered.slice(0, 48)]);

  // the third card of the fan, then the card that is now the third
  expect(pack.take(2, time)?.card).toBe(pack.order[2]);
  expect(pack.take(2, time)?.card).toBe(pack.order[3]);
  expect(pack.left).toBe(DECK_SIZE - 2);
  // the pack counts by itself, so two cards in the same moment are both kept
  expect(pack.chosen).toEqual(pack.order.slice(2, 4));

  pack.go("deck", time);
  time = run(time, 1);
  pack.turnTo(1, time);
  run(time, 1);
  expect(pack.bodies.map((b) => b.at.turn).filter(Boolean)).toEqual([180]);
});

test("the fan opens at the pointer and keeps its ends and its order", () => {
  const at = Array.from({ length: 78 }, (_, j) => fanned(j, 20, 78, 0.05));
  expect(at[0]).toBeCloseTo(0);
  expect(at[20]).toBeCloseTo(20 / 77);
  expect(at[77]).toBeCloseTo(1);
  expect(at.every((x, j) => j === 0 || x > (at[j - 1] ?? 1))).toBe(true);
  expect((at[21] ?? 0) - (at[20] ?? 0)).toBeGreaterThan(0.03);
});
