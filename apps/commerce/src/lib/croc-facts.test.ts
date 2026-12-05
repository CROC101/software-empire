import { describe, expect, it } from "vitest";
import { answerFromSite } from "@empire/ui";
import { crocFacts } from "./croc-facts";
import { CATEGORIES } from "./market";

const FACTS = crocFacts("https://hub.test");
const ask = (q: string) => answerFromSite(FACTS, q)?.href;

describe("croc assistant in commerce", () => {
  it("points everyday questions at the right page", () => {
    expect(ask("จ้างงานยังไง")).toBe("/services");
    expect(ask("อยากจ้างคนทำเว็บ")).toBe("/services?category=DEVELOPMENT");
    expect(ask("ทำโลโก้")).toBe("/services?category=DESIGN");
    expect(ask("จ่ายเงินยังไง")).toBe("/orders");
    expect(ask("อยากขายงาน")).toBe("/sell");
    expect(ask("ตั้งพร้อมเพย์")).toBe("/sell");
    expect(ask("งานที่ฉันรับ")).toBe("/orders?view=selling");
    expect(ask("ขอเงินคืน")).toBe("/orders");
    expect(ask("ล็อกอินที่ไหน")).toBe("https://hub.test/login");
    expect(ask("ติดต่อยังไง")).toBe("https://hub.test/#contact");
    expect(ask("พยากรณ์อากาศพรุ่งนี้")).toBeUndefined();
  });

  it("every link is a page that exists", () => {
    const pages = /^\/(services|orders|sell)?(\?(category=[A-Z]+|view=selling))?$/;
    for (const f of FACTS) {
      expect(f.a, f.q).not.toBe("");
      expect(f.href?.startsWith("https://hub.test/") || pages.test(f.href ?? ""), f.q).toBe(true);
      const cat = /category=([A-Z]+)/.exec(f.href ?? "")?.[1];
      if (cat) expect(Object.keys(CATEGORIES), f.q).toContain(cat);
    }
  });
});
