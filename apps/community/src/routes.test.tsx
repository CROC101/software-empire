import { describe, expect, it } from "vitest";

describe("routes", () => {
  // every leaf resolves its lazy page module while the table is built — a glob that matches
  // nothing throws here instead of shipping a blank screen
  // importing every page module takes seconds alone and over 30 s on a loaded machine: only the
  // timeout is generous, a missing module still fails at once
  it("finds a page module for every route", { timeout: 120_000 }, async () => {
    const { router } = await import("./routes");
    expect(router.routes.length).toBeGreaterThan(0);
  });
});
