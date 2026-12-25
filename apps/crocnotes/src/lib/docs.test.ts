import { beforeEach, expect, test } from "vitest";
import { newDoc, titleOf } from "./doc";
import { addDoc, liveDocs, openDoc, toShelf, trashDoc } from "./docs";

beforeEach(() => {
  localStorage.clear();
});

test("the single old note becomes the first document and stays stored", () => {
  const old = JSON.stringify({ text: "# งานเดิม\nบรรทัดสอง", strokes: [] });
  localStorage.setItem("goodnotes", old);
  const shelf = toShelf(null);
  expect(shelf.docs).toHaveLength(1);
  expect(titleOf(openDoc(shelf))).toBe("งานเดิม");
  expect(localStorage.getItem("goodnotes")).toBe(old);
});

test("the trash keeps the document, and one is always left to write in", () => {
  const first = toShelf({ docs: [newDoc({ text: "หนึ่ง" })] });
  const both = addDoc(first, newDoc({ text: "สอง" }));
  const gone = trashDoc(both, both.active);
  expect(gone.docs).toHaveLength(2);
  expect(openDoc(gone).text).toBe("หนึ่ง");
  const empty = trashDoc(gone, gone.active);
  expect(liveDocs(empty)).toHaveLength(1);
  expect(openDoc(empty).text).toBe("");
});

test("stored boxes that make no sense are dropped", () => {
  const good = { id: "a", page: 0, x: 10, y: 20, text: "ดี" };
  const shelf = toShelf({ docs: [{ text: "", boxes: [good, { id: "b", page: -1 }, null] }] });
  expect(openDoc(shelf).boxes).toEqual([good]);
});
