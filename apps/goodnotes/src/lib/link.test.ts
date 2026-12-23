// @vitest-environment node
import { expect, test } from "vitest";
import { LOOK } from "./ink";
import { fromHash, toHash, toLook } from "./link";

test("a note survives the trip through a link", async () => {
  const note = {
    text: "# ที่นี่มีน้ำ\n- 50% & <b> 😀",
    look: { paper: "grid", ink: "red", size: 40, seed: 7 },
  } as const;
  const hash = await toHash(note);
  expect(hash).toMatch(/^n=[\w-]+$/);
  expect(await fromHash(`#${hash}`)).toEqual(note);
});

test("broken links and unknown settings are harmless", async () => {
  expect(await fromHash("")).toBeNull();
  expect(await fromHash("#connect")).toBeNull();
  expect(await fromHash("#n=not-a-note")).toBeNull();
  expect(toLook({ paper: "x", ink: "constructor", size: 9999, seed: Infinity })).toEqual({
    ...LOOK,
    size: 64,
  });
});

test("a link that unpacks into something huge is refused", async () => {
  const bomb = await toHash({ text: "a".repeat(5_000_000), look: LOOK });
  expect(await fromHash(bomb)).toBeNull();
});
