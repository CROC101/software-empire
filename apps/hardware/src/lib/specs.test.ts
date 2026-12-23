import { expect, test } from "vitest";
import type { Kinds, Part } from "./data";
import { beats, best, linkSpeed, ramLatency, search, SPECS, teraflops } from "./specs";

const gpu = (over: Partial<Kinds["gpu"]>) =>
  ({
    id: "x",
    brand: "ASUS",
    name: "Dual RTX 4060 Ti",
    chip: null,
    cores: 10752,
    boost: 2670,
    ...over,
  }) as Kinds["gpu"];

test("worked-out numbers match the formula, and a gap stays a gap", () => {
  expect(teraflops(gpu({}))).toBeCloseTo(57.42, 2);
  expect(teraflops(gpu({ boost: null }))).toBeNull();
  expect(ramLatency({ cl: 30, speed: 6000 } as Kinds["ram"])).toBe(10);
  expect(linkSpeed("M.2 PCIe 4.0 x4")).toBe(7.9);
  expect(linkSpeed("SATA 6.0 Gb/s")).toBe(0.6);
  expect(linkSpeed("SATA 3.0 Gb/s")).toBeNull();
});

test("the winner follows the direction of the row", () => {
  const power = SPECS.gpu.find((s) => s.key === "กินไฟ") as (typeof SPECS)["gpu"][number];
  const list = [gpu({ tdp: 300 }), gpu({ tdp: 150 }), gpu({ tdp: null })] as Part[];
  expect(best(power, list)).toEqual([false, true, false]);
  expect(best(power, list.slice(0, 1))).toEqual([false]);
  expect(beats(power, list[1] as Part, list)).toBe(50);
});

test("search ignores spaces and dashes", () => {
  const list = [gpu({}), gpu({ name: "TUF RTX 5080" })];
  expect(search(list, "4060ti asus")).toHaveLength(1);
  expect(search(list, "rtx-5080")).toHaveLength(1);
  expect(search(list, "")).toHaveLength(2);
});
