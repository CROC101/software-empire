import { describe, expect, it } from "vitest";
import { BENCH, JOBS } from "./bench";
import {
  advice,
  commands,
  compare,
  count,
  guessModel,
  having,
  level,
  need,
  NEEDS,
} from "./compare";
import { readScanFile, scanSchema, type Scan } from "./scan";

const scan = (part: object = {}): Scan =>
  scanSchema.parse({ v: 1, plugins: [], mcp: [], skills: [], ...part });
const names = (rows: { item: { name: string } }[]) => rows.map((r) => r.item.name);

describe("scan", () => {
  it("drops unsafe names and never keeps the machine id", () => {
    const s = scan({
      id: "0123456789ab",
      plugins: [{ name: "x; rm -rf", on: true }, { name: "<img>", on: true }, { name: "ok" }],
    });
    expect(names(s.plugins.map((item) => ({ item })))).toEqual(["ok"]);
    expect(s).not.toHaveProperty("id");
  });

  it("refuses files that are not a scan", async () => {
    await expect(readScanFile(new File(["{"], "a.json"))).rejects.toThrow("JSON");
    await expect(readScanFile(new File(["{}"], "a.json"))).rejects.toThrow("scan-pc.mjs");
  });
});

describe("compare", () => {
  it("ignores case and splits three ways", () => {
    const a = scan({ mcp: [{ name: "A" }, { name: "b" }] });
    const b = scan({ mcp: [{ name: "a" }, { name: "c" }] });
    const d = compare(a.mcp, b.mcp);
    expect([names(d.a), names(d.b), names(d.both)]).toEqual([["b"], ["c"], ["A"]]);
  });

  it("counts a plugin installed from two marketplaces once", () => {
    const { plugins } = scan({
      plugins: [
        { name: "x", market: "m", on: true },
        { name: "X", market: "n", on: false },
      ],
    });
    expect(count(plugins)).toBe(1);
  });

  it("gives no command for an unsafe repo", () => {
    const { plugins } = scan({ plugins: [{ name: "x", market: "m", repo: "a/b & calc" }] });
    expect(commands("plugins", plugins)).toEqual({ run: [], manual: ["x"] });
  });

  it("adds a shared marketplace once", () => {
    const { plugins } = scan({
      plugins: ["x", "y"].map((name) => ({ name, market: "m", repo: "a/b" })),
    });
    expect(commands("plugins", plugins).run).toEqual([
      "claude plugin marketplace add a/b",
      "claude plugin install x@m",
      "claude plugin install y@m",
    ]);
  });
});

describe("levels", () => {
  it("does not call a server that waits for sign-in ready", () => {
    const s = scan({ mcp: [{ name: "Playwright", status: "auth" }] });
    expect(need(s, { label: "", names: ["playwright"], live: true })).toBe("half");
  });

  it("finds the rank, the closest rival and the fallback model", () => {
    expect(level("Sonnet 5.6", BENCH.term)).toMatchObject({
      rank: 3,
      near: { model: "GPT-6.3 Astra" },
    });
    expect(level("Opus 5.6", BENCH.web)?.model).toBe("Opus 5.5");
    expect(level("Opus 5.6", BENCH.cve)?.near).toBeUndefined();
    expect(level("", BENCH.web)).toBeNull();
  });

  it("reads the model from an alias or an id", () => {
    expect(["opusplan", "claude-opus-5-5", "opus[1m]", "haiku"].map(guessModel)).toEqual([
      "Sonnet 5.6",
      "Opus 5.5",
      "Opus 5.6",
      "",
    ]);
  });

  it("gives every field five needs", () => {
    expect(JOBS.filter((j) => j.needs.length !== 5)).toEqual([]);
  });
});

describe("advice", () => {
  it("fills every need once, biggest plugin first, and nothing it cannot source", () => {
    const { tips, rest } = advice(scan());
    const filled = tips.flatMap((t) => t.adds);
    expect(tips[0]?.name).toBe("ecc");
    expect(new Set([...filled, ...rest]).size).toBe(NEEDS.length);
    expect(filled.length + rest.length).toBe(NEEDS.length);
    expect(rest.map((n) => n.label)).toContain("Roblox");
  });

  it("turns on what is installed but off, and skips what is on", () => {
    const own = (on: boolean) =>
      advice(scan({ plugins: [{ name: "ecc", market: "ecc", on }] })).tips;
    expect(own(false)[0]?.run).toEqual(["claude plugin enable ecc@ecc"]);
    expect(own(true).map((t) => t.name)).not.toContain("ecc");
  });

  it("leaves a server that waits for sign-in out of the installs", () => {
    const s = scan({ mcp: [{ name: "playwright", status: "auth" }] });
    expect(advice(s).tips.map((t) => t.name)).not.toContain("playwright");
    expect(having(s, "half")).toHaveLength(1);
  });
});
