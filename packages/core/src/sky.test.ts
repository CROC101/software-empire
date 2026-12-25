import { describe, expect, it } from "vitest";
import {
  HORIZON,
  loyKrathong,
  moonLight,
  moonPhase,
  skyPhase,
  sunHeight,
  sunTimes,
  tideLevel,
} from "./sky";

const HOUR = 3_600_000;
// distance between two phases on the circle (0.99 and 0.01 are close)
const gap = (a: number, b: number) => Math.min(Math.abs(a - b), 1 - Math.abs(a - b));

describe("moonPhase", () => {
  it("finds known full and new moons within a few hours", () => {
    // full moon 2024-11-15 21:28 UTC, new moon 2026-01-18 19:52 UTC, full moon 2026-11-24 14:53 UTC
    expect(gap(moonPhase(Date.UTC(2024, 10, 15, 21, 28)), 0.5)).toBeLessThan(0.01);
    expect(gap(moonPhase(Date.UTC(2026, 0, 18, 19, 52)), 0)).toBeLessThan(0.01);
    expect(gap(moonPhase(Date.UTC(2026, 10, 24, 14, 53)), 0.5)).toBeLessThan(0.01);
  });
  it("lights the whole face at full moon and none at new moon", () => {
    expect(moonLight(0.5)).toBeCloseTo(1);
    expect(moonLight(0)).toBeCloseTo(0);
    expect(moonLight(0.25)).toBeCloseTo(0.5);
  });
});

describe("loyKrathong", () => {
  // official dates; the Thai calendar's 15th day can fall a day before the astronomical full moon
  it.each([
    [2019, 10, 11],
    [2020, 9, 31],
    [2022, 10, 8],
    [2023, 10, 27],
    [2024, 10, 15],
    [2025, 10, 5],
    [2026, 10, 24],
  ])("%i is within a day of the official date", (year, month, day) => {
    const [m, d] = loyKrathong(year);
    const days = (Date.UTC(year, m, d) - Date.UTC(year, month, day)) / (24 * HOUR);
    expect(Math.abs(days)).toBeLessThanOrEqual(1);
  });
});

describe("sunTimes", () => {
  it("gives Chiang Mai's sunrise and sunset in Thai time", () => {
    const thai = (t: number) =>
      new Date(t + 7 * HOUR).getUTCHours() + new Date(t).getUTCMinutes() / 60;
    const dec = sunTimes(Date.UTC(2026, 11, 4, 5));
    expect(thai(dec.rise)).toBeGreaterThan(6.4);
    expect(thai(dec.rise)).toBeLessThan(6.85);
    expect(thai(dec.set)).toBeGreaterThan(17.6);
    expect(thai(dec.set)).toBeLessThan(18);
    const jun = sunTimes(Date.UTC(2026, 5, 21, 5));
    expect(thai(jun.set) - thai(jun.rise)).toBeGreaterThan(12.9); // longer days in June
  });
});

describe("tideLevel", () => {
  it("stays in range and swings wider at full moon than at a quarter", () => {
    const swing = (from: number) => {
      let hi = -2;
      let lo = 2;
      for (let h = 0; h < 25; h += 0.25) {
        const v = tideLevel(from + h * HOUR);
        hi = Math.max(hi, v);
        lo = Math.min(lo, v);
      }
      expect(hi).toBeLessThanOrEqual(1);
      expect(lo).toBeGreaterThanOrEqual(-1);
      return hi - lo;
    };
    const full = swing(Date.UTC(2026, 10, 24));
    const quarter = swing(Date.UTC(2026, 10, 17)); // first quarter 2026-11-17
    expect(full).toBeGreaterThan(quarter);
  });
});

describe("skyFacts", () => {
  it("names the next sunrise or sunset and the moon", async () => {
    const { skyFacts } = await import("./sky");
    const noon = skyFacts(Date.UTC(2026, 11, 4, 5)); // 12:00 Thai
    expect(noon.sun.rise).toBe(false);
    expect(noon.golden).toBe(false);
    const night = skyFacts(Date.UTC(2026, 11, 4, 16)); // 23:00 Thai: tomorrow's sunrise
    expect(night.sun.rise).toBe(true);
    expect(night.sun.at).toBeGreaterThan(Date.UTC(2026, 11, 4, 16));
    expect(night.sun.at - Date.UTC(2026, 11, 4, 16)).toBeLessThan(9 * HOUR);
    const dusk = skyFacts(sunTimes(Date.UTC(2026, 11, 4, 5)).set - 10 * 60_000);
    expect(dusk.golden).toBe(true);
    const full = skyFacts(Date.UTC(2026, 10, 24, 14, 53));
    expect(full.light).toBeGreaterThan(98);
  });

  it("puts the sun on the horizon at sunrise and sunset, and overhead at an equinox noon", () => {
    for (const [lat, lon] of [
      [18.79, 98.98],
      [51.5, -0.1],
      [-33.9, 151.2],
      [40.7, -74],
    ] as const)
      for (let month = 0; month < 12; month++) {
        const { rise, set } = sunTimes(Date.UTC(2026, month, 15, 12), lat, lon);
        expect(Math.abs(sunHeight(rise, lat, lon) - HORIZON)).toBeLessThan(0.3);
        expect(Math.abs(sunHeight(set, lat, lon) - HORIZON)).toBeLessThan(0.3);
        expect(skyPhase(rise, lat, lon)).toBe("dawn");
        expect(skyPhase(set, lat, lon)).toBe("dusk");
        expect(skyPhase((rise + set) / 2, lat, lon)).toBe("day");
        expect(skyPhase((rise + set) / 2 + 43_200_000, lat, lon)).toBe("night");
      }
    expect(sunHeight(Date.UTC(2026, 2, 20, 12, 7), 0, 0)).toBeGreaterThan(89);
  });
});
