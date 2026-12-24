import { describe, expect, it } from "vitest";
import { newItem, toItems, withItems } from "./items";
import { EFFECTS, title } from "./title";

const base = { id: "a", text: "<b>&", w: 400, h: 100, fill: "#000000", line: "", weight: 0 };

describe("title", () => {
  it("never lets typed words become markup, in any effect", () => {
    for (const style of EFFECTS) {
      const svg = title({ ...base, style, frame: "sans" });
      expect(svg).not.toContain("<b>");
      expect(svg).toContain("&#60;b&#62;&#38;");
    }
  });

  it("keeps its effect and font through storage, and drops unknown ones", () => {
    const item = newItem("title", 0, { width: 800, height: 600 }, { style: "arch", frame: "mono" });
    expect(toItems([item])[0]).toMatchObject({ style: "arch", frame: "mono" });
    const bad = toItems([{ ...item, style: '"><x', frame: "heart" }])[0];
    expect(bad).toMatchObject({ style: "plain", frame: "" });
    expect(withItems("<svg></svg>", [item], {} as never)).toContain("textPath");
  });
});
