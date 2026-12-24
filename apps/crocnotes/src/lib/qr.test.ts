import { describe, expect, it } from "vitest";
import { qr } from "./qr";

describe("the QR code", () => {
  it("draws a square and keeps the typed words out of the markup", () => {
    const svg = qr('"><script>x</script>', { w: 300, h: 200 });
    expect(svg).toContain('width="200"');
    expect(svg).toContain("<path");
    expect(svg).not.toContain("script");
  });

  it("holds the longest text a page item may have, and nothing for no text", () => {
    expect(qr("ก".repeat(600), { w: 100, h: 100 })).toContain("<path");
    expect(qr("  ", { w: 100, h: 100 })).toBe("");
  });
});
