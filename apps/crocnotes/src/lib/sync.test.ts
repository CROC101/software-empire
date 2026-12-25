import { expect, test } from "vitest";
import { combine } from "./sync";

type Note = { id: string; updatedAt: number; deletedAt: null; text: string };
const note = (id: string, text: string, updatedAt = 1): Note => ({
  id,
  text,
  updatedAt,
  deletedAt: null,
});
const blank = (item: Note) => !item.text;
const run = (local: Note[], remote: Note[]) => combine(local, remote, {}, (x) => x, blank);

test("an untouched item is never uploaded and gives way to the account", () => {
  expect(run([note("new", "")], []).push).toEqual([]);
  expect(run([note("new", "")], []).items.map((i) => i.id)).toEqual(["new"]);
  expect(run([note("new", "")], [note("old", "งาน")]).items.map((i) => i.id)).toEqual(["old"]);
});

test("written work goes up beside what the account has", () => {
  const result = run([note("a", "ก")], [note("b", "ข")]);
  expect(result.items.map((i) => i.id)).toEqual(["a", "b"]);
  expect(result.push.map((i) => i.id)).toEqual(["a"]);
});
