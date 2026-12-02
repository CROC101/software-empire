import { describe, expect, it } from "vitest";
import { readFlags } from "./flags";

const client = (data: unknown, error: unknown = null) => ({
  schema: () => ({ rpc: () => Promise.resolve({ data, error }) }),
});

describe("readFlags", () => {
  it("returns the keys that are on", async () => {
    const flags = await readFlags(client(["beta", "live"]));
    expect(flags.has("beta")).toBe(true);
    expect(flags.has("off-one")).toBe(false);
  });

  it("keeps every flag dark when the call fails or answers garbage", async () => {
    expect((await readFlags(client(null, { message: "down" }))).size).toBe(0);
    expect((await readFlags(client([1, 2]))).size).toBe(0);
    expect((await readFlags(client(["beta"], { message: "down" }))).size).toBe(0);
  });
});
