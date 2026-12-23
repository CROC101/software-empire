import { expect, test } from "vitest";
import { shops } from "./shops";

test("a model name is safe inside every shop address", () => {
  for (const { href } of shops("RTX 5060 & 8GB?")) {
    const url = new URL(href);
    expect(url.protocol).toBe("https:");
    expect([...url.searchParams.values()].join(" ")).toContain("RTX 5060 & 8GB?");
  }
});
