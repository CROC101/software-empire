import { describe, expect, it } from "vitest";
import { answerFromSite, nearestFacts } from "@empire/ui";
import { CROC_FACTS } from "./croc-facts";

const ask = (q: string) => answerFromSite(CROC_FACTS, q)?.href;

describe("croc assistant in Toolboxes", () => {
  it("points everyday questions at the right tool", () => {
    expect(ask("อยากลบพื้นหลังรูปครับ")).toBe("/tools/background-remover");
    expect(ask("บีบอัดรูป")).toBe("/tools/image-compressor");
    expect(ask("สร้าง qr code")).toBe("/tools/qr-code-generator");
    expect(ask("แปลง pdf เป็น word")).toBe("/tools/pdf-to-word");
  });

  it("a vague question still lists the right tool among the suggestions", () => {
    const near = nearestFacts(CROC_FACTS, "ย่อขนาดไฟล์รูป", 4).map((f) => f.href);
    expect(near).toContain("/tools/image-compressor");
  });

  it("knows what is here and where to ask", () => {
    expect(ask("มีเครื่องมืออะไรบ้าง")).toBe("/tools");
    expect(ask("ติดต่อยังไง")).toMatch(/#contact$/);
    expect(ask("พยากรณ์อากาศพรุ่งนี้")).toBeUndefined();
  });

  it("every answer has text and a link", () => {
    for (const f of CROC_FACTS) {
      expect(f.a, f.q).not.toBe("");
      expect(f.href, f.q).toBeTruthy();
    }
  });
});
