import { expect, test } from "vitest";
import type { Build } from "./build";
import { bench, newSnake, run, step } from "./os";
import starters from "./starters.json";

const build = starters[0]?.build as unknown as Build;

test("the terminal writes, reads and removes files", () => {
  const written = run("echo สวัสดี ครับ > a.txt", build, {}).files ?? {};
  expect(run("cat a.txt", build, written).out).toEqual(["สวัสดี ครับ"]);
  expect(run("rm a.txt", build, written).files).toEqual({});
  expect(run("cat toString", build, written).out[0]).toContain("ไม่พบไฟล์");
});

test("a part without figures scores nothing, not zero", () => {
  expect(bench({}).every((b) => b.score === null)).toBe(true);
  expect(bench(build).some((b) => (b.score ?? 0) > 0)).toBe(true);
});

test("the snake moves, eats and dies on the wall", () => {
  let s = newSnake();
  for (let i = 0; i < 6; i++) s = step(s, [1, 0], () => 0);
  expect(s.body).toHaveLength(4);
  for (let i = 0; i < 20; i++) s = step(s, [1, 0]);
  expect(s.dead).toBe(true);
});
