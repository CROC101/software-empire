import { describe, expect, it } from "vitest";
import { answerFromSite } from "@empire/ui";
import { router } from "@/routes";
import { crocFacts } from "./croc-facts";
import { SPREADS } from "./reading";

const FACTS = crocFacts("https://hub.test");
const ask = (q: string) => answerFromSite(FACTS, q);

describe("croc assistant in tarot", () => {
  it("points everyday questions at the right page", () => {
    expect(ask("อยากดูดวงความรัก")?.href).toBe("/read?spread=love");
    expect(ask("ใช่หรือไม่")?.href).toBe("/read?spread=yesno");
    for (const q of ["เหรียญไม่พอ", "เหรียญหมด", "ซื้อเหรียญ"]) {
      expect(ask(q)?.q, q).toBe("ได้เหรียญยังไง");
    }
    expect(ask("ดวงราศี")?.href).toBe("/zodiac");
    expect(ask("ดูประวัติ")?.href).toBe("/history");
    expect(ask("เปิดแจ้งเตือน")?.href).toBe("/me");
    expect(ask("ไพ่วันนี้")?.href).toBe("/");
    expect(ask("ติดต่อยังไง")?.href).toBe("https://hub.test/#contact");
    expect(ask("กระดานไหนใช้กี่เหรียญ")?.a).toContain(SPREADS.celtic.label);
    expect(ask("พยากรณ์อากาศพรุ่งนี้")).toBeNull();
  });

  it("states each spread's real price", () => {
    for (const [id, s] of Object.entries(SPREADS)) {
      const f = FACTS.find((x) => x.href === `/read?spread=${id}`);
      expect(f?.a, id).toContain(s.cost > 0 ? `${String(s.cost)} เหรียญ` : "ฟรี");
    }
  });

  it("every link is a real page", () => {
    const paths = new Set(router.routes.flatMap((r) => (r.children ?? []).map((c) => c.path)));
    for (const f of FACTS) {
      if (!f.href) continue;
      const ok = f.href.startsWith("https://hub.test/") || paths.has(f.href.split("?")[0]);
      expect(ok, f.q).toBe(true);
    }
  });
});
