import { describe, expect, it } from "vitest";
import { MAX_PAGES, newDoc, toDoc } from "./doc";
import { LOOK, PAGE, pageOf } from "./ink";
import { foldersOf, moveDocs } from "./docs";
import { changes, record, toVersions } from "./versions";
import { liftLine } from "./compose";
import { write } from "./ink";
import { addHeard } from "./speech";
import { voicesFor } from "./learn";
import { toLook } from "./link";

describe("added pages", () => {
  it("keeps a sane page count from stored data", () => {
    const doc = newDoc();
    const pages = (raw: unknown) => toDoc({ ...doc, pages: raw }).pages;
    expect(pages(3)).toBe(3);
    expect(pages(undefined)).toBe(1);
    expect(pages(-2)).toBe(1);
    expect(pages(2.5)).toBe(1);
    expect(pages(1e9)).toBe(MAX_PAGES);
  });
});

describe("paper sizes", () => {
  it("measures each paper in real units", () => {
    expect(pageOf(LOOK)).toEqual(PAGE);
    expect(pageOf({ stock: "a5", landscape: true })).toEqual({ width: 794, height: 559 });
    expect(pageOf({ stock: "letter", landscape: false })).toEqual({ width: 816, height: 1056 });
  });

  it("turns an unknown paper into A4", () => {
    expect(toLook({ stock: "toString" }).stock).toBe("a4");
    expect(toLook({ stock: "a3" }).stock).toBe("a3");
  });
});

describe("voices", () => {
  it("matches the whole language code", () => {
    const voices = [{ lang: "fil-PH" }, { lang: "fi_FI" }, { lang: "FI-fi" }];
    expect(voicesFor(voices, "fi")).toEqual(voices.slice(1));
  });
});

describe("folders", () => {
  it("files a document and keeps the folder on reload", () => {
    const shelf = { active: "a", docs: [newDoc({ id: "a" }), newDoc({ id: "b" })] };
    const next = moveDocs(shelf, (doc) => doc.id === "a", "Math");
    expect(next.docs.map((doc) => toDoc(doc).folder)).toEqual(["Math", ""]);
    expect(foldersOf(next, ["Art"])).toEqual(["Art", "Math"]);
  });
});

describe("versions", () => {
  it("keeps one per change and says what changed", () => {
    const doc = newDoc({ id: "a", text: "ab" });
    const one = record([], doc, 1);
    expect(record(one, doc, 2)).toBe(one);
    const two = record(one, { ...doc, text: "abcd", pages: 2 }, 3);
    expect(toVersions(JSON.parse(JSON.stringify(two)))).toHaveLength(2);
    expect(changes(two[0]?.data, two[1]?.data ?? doc)).toMatch(/\+2.*\+1/);
  });
});

describe("speech", () => {
  it("highlights what the browser was unsure of", () => {
    const said = [
      { text: " สวัสดี ", confidence: 0.9 },
      { text: "ครับ", confidence: 0.4 },
      { text: "นะ", confidence: 0 },
    ];
    expect(addHeard("ก่อน", said)).toBe("ก่อน สวัสดี ==ครับ== นะ");
    expect(addHeard("ก่อน", [])).toBe("ก่อน");
  });
});

describe("lifting a typed line", () => {
  it("takes it into a box and leaves the other lines where they were", () => {
    const text = "one\ntwo\nthree";
    const before = write(text, LOOK).spots;
    const second = before[1];
    if (!second) throw new Error("no spot");
    const made = liftLine(text, second, LOOK, "b");
    expect(made?.box.text).toBe("two");
    expect(made?.text).toBe("one\n\nthree");
    expect(write(made?.text ?? "", LOOK).spots).toEqual([before[0], before[2]]);
  });
});
