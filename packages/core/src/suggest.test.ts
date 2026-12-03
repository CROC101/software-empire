import { describe, expect, it } from "vitest";
import {
  complete,
  emptyMemory,
  learn,
  parseMemory,
  predict,
  rank,
  textScore,
  words,
} from "./suggest";

const SERVICES = { id: "#services", text: ["รับทำอะไร", "ราคา price บริการ"] };
const COMMUNITY = { id: "/community", text: ["Community", "community"] };
const ITEMS = [
  SERVICES,
  { id: "#faq", text: ["คำถาม", "faq"] },
  COMMUNITY,
  { id: "/commerce", text: ["Commerce", "ตลาด"] },
  { id: "#how", text: ["ทำงานยังไง"] },
];
const T0 = Date.UTC(2026, 11, 3);
const DAY = 86_400_000;

describe("suggest", () => {
  it("cuts Thai into words", () => {
    expect(words("ทำงานยังไง").length).toBeGreaterThan(1);
    expect(words("  Hello   World ")).toEqual(["hello", "world"]);
  });

  it("prefers labels that start with the query", () => {
    const top = rank(ITEMS, "com", emptyMemory(), T0).map((r) => r.item.id);
    expect(top.slice(0, 2).sort()).toEqual(["/commerce", "/community"]);
    expect(textScore("ราคา", SERVICES)).toBeGreaterThan(0);
    expect(rank(ITEMS, "zzz", emptyMemory(), T0)).toEqual([]);
  });

  it("forgives one typo in a Latin word", () => {
    expect(textScore("comunity", COMMUNITY)).toBeGreaterThan(0);
  });

  it("learns which item a query leads to, even without a text match", () => {
    let m = emptyMemory();
    expect(rank(ITEMS, "price", m, T0)[0]?.item.id).toBe("#services");
    m = learn(m, "#how", "ขั้นตอน", T0);
    // "ขั้น" does not appear in "ทำงานยังไง", but last time "ขั้นตอน" ended there
    expect(rank(ITEMS, "ขั้น", m, T0 + DAY)[0]?.item.id).toBe("#how");
  });

  it("puts habits first when nothing is typed, and lets them fade", () => {
    let m = emptyMemory();
    for (let i = 0; i < 3; i++) m = learn(m, "/commerce", "", T0);
    m = learn(m, "#faq", "", T0 + 60 * DAY);
    const now = rank(ITEMS, "", m, T0 + 60 * DAY).map((r) => r.item.id);
    expect(now[0]).toBe("#faq"); // three picks two months ago weigh less than one today
    expect(rank(ITEMS, "", m, T0).length).toBe(2);
  });

  it("completes from past searches, then from labels", () => {
    let m = emptyMemory();
    expect(complete("ทำ", ITEMS, m, T0)).toBe("ทำงานยังไง");
    m = learn(m, "#services", "ทำเว็บราคาเท่าไร", T0);
    expect(complete("ทำ", ITEMS, m, T0)).toBe("ทำเว็บราคาเท่าไร");
    expect(complete("Comm", ITEMS, emptyMemory(), T0)).toBe("Community");
    expect(complete("Comme", ITEMS, emptyMemory(), T0)).toBe("Commerce");
    expect(complete("", ITEMS, m, T0)).toBe("");
  });

  it("keeps memory small", () => {
    let m = emptyMemory();
    for (let i = 0; i < 260; i++) m = learn(m, "#faq", `q${i}`, T0 + i);
    expect(Object.keys(m.queries).length).toBe(200);
    expect(Object.keys(m.assoc).length).toBe(200);
  });

  it("survives broken storage", () => {
    expect(parseMemory("{oops")).toEqual(emptyMemory());
    expect(parseMemory(null)).toEqual(emptyMemory());
    const m = learn(emptyMemory(), "#faq", "คำ", T0);
    expect(parseMemory(JSON.stringify(m))).toEqual(m);
    expect(parseMemory('{"picks":{"x":{"v":"no"}},"assoc":[]}')).toEqual(emptyMemory());
  });
  it("predicts the place opened right after the last one (Markov) over plain habit", () => {
    let m = emptyMemory();
    // habit: /commerce opened most
    for (let i = 0; i < 4; i++) m = learn(m, "/commerce", "", T0 + i);
    // but after #faq this person always goes to /community
    for (let i = 0; i < 3; i++) {
      m = learn(m, "#faq", "", T0 + 10 + i * 2);
      m = learn(m, "/community", "", T0 + 11 + i * 2);
    }
    m = learn(m, "#faq", "", T0 + 20);
    expect(predict(ITEMS, m, T0 + 21)[0]?.item.id).toBe("/community");
    // opening the same thing twice is not a step in the chain
    expect(learn(m, "#faq", "", T0 + 22).next["#faq"]?.["#faq"]).toBeUndefined();
    expect(predict(ITEMS, emptyMemory(), T0)).toEqual([]);
  });

  it("keeps the chain through storage and reads old memories without it", () => {
    const m = learn(learn(emptyMemory(), "#faq", "", T0), "/community", "", T0 + 1);
    const back = parseMemory(JSON.stringify(m));
    expect(back.last).toBe("/community");
    expect(back.next["#faq"]?.["/community"]?.v).toBe(1);
    const old = parseMemory(JSON.stringify({ picks: {}, assoc: {}, queries: {} }));
    expect(old.next).toEqual({});
    expect(old.last).toBeUndefined();
  });
});
