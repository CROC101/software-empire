import { describe, expect, it } from "vitest";
import { clock } from "./clock";

describe("the countdown", () => {
  it("shows minutes and seconds and reaches zero only at the end", () => {
    expect(clock(300_000)).toBe("5:00");
    expect(clock(61_000)).toBe("1:01");
    expect(clock(1)).toBe("0:01");
    expect(clock(0)).toBe("0:00");
  });
});
