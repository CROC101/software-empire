import { describe, expect, it } from "vitest";
import { answerFromSite } from "@empire/ui";
import { TOOLS } from "@/components/shell";
import { crocFacts } from "./croc-facts";

const FACTS = crocFacts("https://hub.test", TOOLS);
const ask = (q: string) => answerFromSite(FACTS, q);

describe("croc assistant in stream", () => {
  it("points everyday questions at the right tool", () => {
    expect(ask("อยากดูหนัง")?.href).toBe("/movies");
    expect(ask("ฟังเพลง")?.href).toBe("/music");
    expect(ask("คลิปสั้น")?.href).toBe("/shorts");
    expect(ask("ดูคลิป")?.href).toBe("/videos");
    expect(ask("ดูต่อจากที่ค้าง")?.href).toBe("/tube");
    expect(ask("ดูพร้อมเพื่อนยังไง")?.q).toBe("ดูพร้อมเพื่อนยังไง");
    expect(ask("ค้นหาเพลง")?.q).toBe("ค้นหาคลิปยังไง");
    expect(ask("ล็อกอินที่ไหน")?.href).toBe("https://hub.test/login");
    expect(ask("ติดต่อยังไง")?.href).toBe("https://hub.test/#contact");
    expect(ask("พยากรณ์อากาศพรุ่งนี้")).toBeNull();
  });

  it("every tool has a fact and every link is a real page", () => {
    const local = new Set(["/", ...TOOLS.map((t) => t.to)]);
    for (const t of TOOLS)
      expect(
        FACTS.some((f) => f.href === t.to),
        t.to,
      ).toBe(true);
    for (const f of FACTS) {
      expect(f.a, f.q).not.toBe("");
      if (f.href)
        expect(f.href.startsWith("https://hub.test/") || local.has(f.href), f.q).toBe(true);
    }
  });
});
