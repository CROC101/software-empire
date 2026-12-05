import { describe, expect, it, vi } from "vitest";
import { answerFromSite } from "@empire/ui";

vi.mock("@/lib/env", () => ({ env: { hubUrl: "https://hub.test" } }));
const { CROC_FACTS } = await import("./croc-facts");
const ask = (q: string) => answerFromSite(CROC_FACTS, q)?.href;

describe("croc assistant in community", () => {
  it("points everyday questions at the right page", () => {
    expect(ask("อยากโพสต์รูปครับ")).toBe("/feed?create=post");
    expect(ask("ส่งข้อความหาเพื่อน")).toBe("/messages");
    expect(ask("ห้องเสียงอยู่ไหน")).toBe("/chat");
    expect(ask("นัดประชุม")).toBe("/meetings");
    expect(ask("บล็อกคน")).toBe("/settings/blocked");
    expect(ask("แก้โปรไฟล์")).toBe("/settings/edit");
  });

  it("sends sign-in and contact to the hub, and admits what it does not know", () => {
    expect(ask("ล็อกอินที่ไหน")).toBe("https://hub.test/login");
    expect(ask("ติดต่อยังไง")).toBe("https://hub.test/#contact");
    expect(ask("พยากรณ์อากาศพรุ่งนี้")).toBeUndefined();
  });

  it("every link is a page in routes.tsx or the hub", () => {
    const pages =
      /^\/(feed|reels|messages|chat|meetings|search|explore|notifications|saved|archive|activity|settings)\b/;
    for (const f of CROC_FACTS)
      expect(f.href, f.q).toMatch(f.href?.startsWith("https://hub.test/") ? /./ : pages);
  });
});
