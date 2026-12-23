import { expect, test } from "vitest";
import { LOOK, VARY, vary, VARY_KEYS, write, type Hand } from "./ink";

type Mark = { char: string; variant: string; x: number; y: number };

/** What was drawn, in order. Jitter is a few px, so positions are compared with room to spare. */
function drawn(text: string, own?: Hand): Mark[] {
  const page = write(text, { ...LOOK, size: 40 }, own).pages[0] ?? "";
  return [
    ...page.matchAll(/#h([0-9a-f]+)v(\d+)" transform="translate\(([\d.-]+) ([\d.-]+)\)/g),
  ].map(([, code = "", variant = "", x, y]) => ({
    char: String.fromCharCode(parseInt(code.slice(0, 3), 16)),
    variant,
    x: Number(x),
    y: Number(y),
  }));
}
const find = (marks: Mark[], char: string) => {
  const mark = marks.find((m) => m.char === char);
  if (!mark) throw new Error(`${char} was not drawn`);
  return mark;
};

test("a tone sits on the letter alone, and higher over a vowel", () => {
  const alone = find(drawn("ก่"), "\u0E48");
  const stacked = find(drawn("ที่"), "\u0E48");
  expect(stacked.y).toBeLessThan(alone.y - 5);
});

test("น้ำ is drawn as น ํ ้ า with the tone over the circle", () => {
  const marks = drawn("น้ำ");
  expect(marks.map((m) => m.char)).toEqual(["น", "\u0E4D", "\u0E49", "า"]);
  expect(find(marks, "\u0E49").y).toBeLessThan(find(marks, "\u0E4D").y - 5);
});

test("ปู่ keeps its tone at normal height and away from the tail of ป", () => {
  const marks = drawn("ปู่กู่");
  const [first, second] = marks.filter((m) => m.char === "\u0E48");
  const [tall, plain] = [find(marks, "ป"), find(marks, "ก")];
  if (!first || !second) throw new Error("two tones expected");
  expect(Math.abs(first.y - second.y)).toBeLessThan(5);
  // ป is wider than ก, yet its tone starts no further right
  expect(first.x - tall.x).toBeLessThan(second.x - plain.x);
});

test("the same seed writes the same page, another seed does not", () => {
  const text = "สวัสดี hello";
  expect(write(text, LOOK)).toEqual(write(text, LOOK));
  expect(write(text, { ...LOOK, seed: 2 }).pages).not.toEqual(write(text, LOOK).pages);
});

test("neighbours of the same letter never use the same shape", () => {
  const variants = drawn("กกกกกกกกกกกกกกก aaaaaaaaaaaa").map((m) => m.char + m.variant);
  for (let i = 1; i < variants.length; i++) expect(variants[i]).not.toBe(variants[i - 1]);
});

test("long text runs on to more pages and stays inside the paper", () => {
  const { pages } = write("ทดสอบการเขียนข้อความยาวๆ ".repeat(120) + "ก".repeat(200), LOOK);
  expect(pages.length).toBeGreaterThan(1);
  for (const page of pages) {
    for (const [, x, y] of page.matchAll(/translate\(([\d.-]+) ([\d.-]+)\)/g)) {
      expect(Number(x)).toBeLessThan(780);
      expect(Number(y)).toBeLessThan(1123);
    }
  }
});

test("letters it cannot write are reported, and markup in the text never reaches the SVG", () => {
  expect(write("ดี 😀 漢", LOOK).missing).toEqual(["😀", "漢"]);
  expect(write("<script>alert(1)</script>", LOOK).pages[0]).not.toContain("<script");
});

test("recorded letters replace the built-in ones, sample by sample", () => {
  const line = { d: "M0 0L300 -500", w: 400, box: [0, -500, 300, 0], line: 40 };
  const page = write("กก ข", { ...LOOK, press: 0 }, { ก: [line] }).pages[0];
  expect(page?.match(/stroke-width="40"/g)).toHaveLength(2);
});

const still = { ...LOOK, ...vary(() => 0) };

test("with every setting at zero, letters share a baseline, a size and a weight", () => {
  const page = write("กานา กานา", still).pages[0] ?? "";
  const uses = [
    ...page.matchAll(/translate\([\d.-]+ ([\d.-]+)\) (rotate.*?scale\(.*?\)).*?width="(\d+)"/g),
  ].map(([, ...rest]) => rest.join(" ").replace("-0.0", "0.0"));
  expect(uses).toHaveLength(8);
  expect(new Set(uses).size).toBe(1);
});

test.each(VARY_KEYS)("%s changes the page on its own", (key) => {
  const text = "กานา กานา";
  expect(write(text, { ...still, [key]: VARY[key].max }).pages).not.toEqual(
    write(text, still).pages,
  );
});

test("a slant moves a high mark over with its letter", () => {
  const x = (slant: number) => {
    const [, , tone] = [
      ...(write("ที่", { ...still, slant }).pages[0] ?? "").matchAll(/translate\(([\d.]+)/g),
    ];
    return Number(tone?.[1]);
  };
  expect(x(20)).toBeGreaterThan(x(0));
  expect(x(-20)).toBeLessThan(x(0));
});

test.each([1, 2, 3, 4, 5])("the untidiest hand still stays on the paper (seed %i)", (seed) => {
  const text = "วันนี้คุยเรื่องงานกลุ่มกับเพื่อนๆ please bring your own notes ".repeat(20);
  for (const slant of [VARY.slant.min, VARY.slant.max]) {
    const look = { ...LOOK, ...vary((key) => VARY[key].max), slant, seed };
    const xs = write(text, look)
      .pages.flatMap((page) => [...page.matchAll(/translate\((-?[\d.]+)/g)])
      .map(([, x]) => Number(x));
    expect(xs.length).toBeGreaterThan(500);
    expect(Math.min(...xs)).toBeGreaterThan(70);
    expect(Math.max(...xs)).toBeLessThan(784);
  }
});
