import { afterEach, expect, it, vi } from "vitest";

import { rememberPlace } from "./place";
import { moonPath, skyNow } from "./sky";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("puts the sun high at noon and the moon high at midnight", () => {
  const noon = skyNow(Date.UTC(2026, 11, 25, 5, 16), 14, 101); // 12:16 in Bangkok
  expect(noon).toMatchObject({ phase: "day", up: true });
  expect(noon.across).toBeCloseTo(0.5, 1);
  expect(noon.lift).toBeGreaterThan(0.5);
  const midnight = skyNow(Date.UTC(2026, 11, 25, 17, 16), 14, 101);
  expect(midnight).toMatchObject({ phase: "night", up: false });
  expect(midnight.across).toBeCloseTo(0.5, 1);
});

it("stays on the page where the sun never sets or never rises", () => {
  for (const month of [5, 11])
    for (const lat of [-80, 80]) {
      const { across, lift } = skyNow(Date.UTC(2026, month, 21, 12), lat, 15);
      for (const n of [across, lift]) {
        expect(n).toBeGreaterThanOrEqual(0);
        expect(n).toBeLessThanOrEqual(1);
      }
    }
});

it("draws a moon for every phase", () => {
  for (const phase of [0, 0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 1])
    expect(moonPath(phase)).toMatch(/^M[\d\s.,AaMmLlZz-]+$/);
});

it("keeps the saved place until the clock moves to another part of the world", async () => {
  vi.stubGlobal("document", { cookie: "em-place=18_99_TH" });
  const offset = vi.spyOn(Date.prototype, "getTimezoneOffset").mockReturnValue(-420);
  await rememberPlace();
  expect(document.cookie).toBe("em-place=18_99_TH");
  offset.mockReturnValue(300);
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({
    timeZone: "America/New_York",
  } as Intl.ResolvedDateTimeFormatOptions);
  await rememberPlace();
  expect(document.cookie).toContain("em-place=41_-74_US");
});
