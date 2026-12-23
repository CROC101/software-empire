import { expect, test } from "vitest";
import { check, fits, missing, power, type Build } from "./build";
import starters from "./starters.json";

type Full = Required<Build>;
const [black, , small] = starters.map((s) => s.build as unknown as Full) as [Full, Full, Full];
const level = (build: Build, id: string) => check(build).find((c) => c.id === id)?.level;

test("every starter can be switched on", () => {
  for (const { name, build } of starters) {
    const b = build as unknown as Build;
    expect(
      check(b).filter((c) => c.level === "bad"),
      name,
    ).toEqual([]);
    expect(missing(b), name).toEqual([]);
  }
});

test("wrong socket, board size and memory type are refused", () => {
  const intel = { ...black.cpu, socket: "LGA 1851" };
  expect(level({ ...black, cpu: intel }, "socket")).toBe("bad");
  expect(fits(black, "cpu", intel)).toBe(false);
  expect(level({ ...black, case: small.case }, "board")).toBe("bad");
  expect(level({ ...black, ram: { ...black.ram, type: "DDR4" } }, "ram")).toBe("bad");
  expect(level({ ...black, ram: { ...black.ram, so: true } }, "ram")).toBe("bad");
});

test("same socket, wrong Intel generation", () => {
  const board = { ...black.board, socket: "LGA 1151", chipset: "Intel Z370" };
  const cpu = { ...black.cpu, brand: "Intel", socket: "LGA 1151", name: "Intel Core i7-7700K" };
  expect(level({ board, cpu }, "generation")).toBe("bad");
  expect(
    level({ board, cpu: { ...cpu, name: "Intel Core i7-8700K" } }, "generation"),
  ).toBeUndefined();
  expect(level({ board: { ...board, chipset: null }, cpu }, "generation")).toBeUndefined();
});

test("a card longer than the case says by how much, without long decimals", () => {
  const gpu = { ...black.gpu, len: 450.3 };
  const found = check({ ...black, gpu }).find((c) => c.id === "gpu");
  expect(found).toMatchObject({ level: "bad" });
  expect(found?.text).toContain("20.3 มม.");
});

test("a missing number is reported as unknown, never as a pass", () => {
  expect(level({ ...black, gpu: { ...black.gpu, len: null } }, "gpu")).toBe("blank");
  expect(level({ ...black, cooler: { ...black.cooler, height: null } }, "height")).toBe("blank");
  expect(level({ ...black, psu: { ...black.psu, p16: null } }, "plug")).toBe("blank");
});

test("power adds up and a weak supply is refused", () => {
  const { rows, total, advise } = power(black);
  expect(rows.reduce((sum, r) => sum + r.watt, 0)).toBe(total);
  expect(total).toBeGreaterThan(Number(black.gpu.tdp) + Number(black.cpu.ppt));
  expect(advise).toBeGreaterThan(total);
  expect(level({ ...black, psu: { ...black.psu, watt: 400 } }, "watt")).toBe("bad");
});
