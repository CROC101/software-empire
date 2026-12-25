/// <reference types="node" />
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { HORIZON, skyPhase, sunHeight } from "./sky";
import { readChoice, resolve, THEME_BOOT_SCRIPT, themeCookie } from "./theme";

const apps = join(import.meta.dirname, "../../../apps");

describe("shared theme cookie", () => {
  it("reads the choice among other cookies and falls back to the sun", () => {
    expect(readChoice("a=1; em-theme=dark; b=2")).toBe("dark");
    expect(readChoice("em-theme=system")).toBe("system");
    expect(readChoice("xem-theme=dark")).toBe("sun");
    expect(readChoice("em-theme=<script>")).toBe("sun");
    expect(readChoice("")).toBe("sun");
  });

  it("scopes the cookie to the parent domain only when one is configured", () => {
    expect(themeCookie("dark")).not.toContain("Domain");
    expect(themeCookie("dark", ".crocwork.studio")).toContain("Domain=.crocwork.studio");
    expect(themeCookie("dark")).toMatch(/^em-theme=dark; Path=\/; Max-Age=\d+; SameSite=Lax/);
  });

  it("resolves system from the OS setting", () => {
    expect(resolve("system", true, false)).toBe("dark");
    expect(resolve("system", false, true)).toBe("light");
    expect(resolve("light", true, true)).toBe("light");
  });

  it("follows the sun by default, and an explicit choice beats it", () => {
    expect(resolve("sun", false, true)).toBe("dark");
    expect(resolve("sun", true, false)).toBe("light");
    expect(resolve("dark", false, false)).toBe("dark");
  });

  it("the boot script sees the same sun as the app, all year and all over the world", () => {
    const boot = (cookie: string, now: number, offset: number) => {
      const root = {
        classList: { toggle: () => false },
        dataset: { theme: "", sun: "" },
        style: { colorScheme: "" },
      };
      class Clock extends Date {
        static override now = () => now;
        override getTimezoneOffset = () => offset;
      }
      runInNewContext(THEME_BOOT_SCRIPT, {
        document: { cookie, documentElement: root },
        matchMedia: () => ({ matches: false }),
        Date: Clock,
      });
      return [root.dataset.theme, root.style.colorScheme, root.dataset.sun];
    };
    for (const [lat, lon] of [
      [14, 101],
      [64, -22],
      [-34, 151],
      [41, -74],
      [-55, -67],
    ] as const)
      for (let k = 0; k < 400; k++) {
        const at = Date.UTC(2026, 0, 1) + k * 23.3 * 3_600_000;
        const theme = sunHeight(at, lat, lon) < HORIZON ? "dark" : "light";
        expect(boot(`a=1; em-place=${String(lat)}_${String(lon)}_TH`, at, 0)).toEqual([
          theme,
          theme,
          skyPhase(at, lat, lon),
        ]);
      }
    const midnightInBangkok = Date.UTC(2026, 11, 25, 17);
    expect(boot("", midnightInBangkok, -420)).toEqual(["dark", "dark", "night"]);
    expect(boot("", midnightInBangkok, 300)).toEqual(["light", "light", "day"]); // noon in New York
    // a chosen theme colours the page, never the sun outside
    expect(boot("em-theme=light", midnightInBangkok, -420)).toEqual(["light", "light", "night"]);
  });

  // every app — today 5, later 100+ — must run the same pre-paint script, or themes drift
  it("every app ships the identical theme-boot.js", () => {
    const missing: string[] = [];
    for (const app of readdirSync(apps)) {
      if (!existsSync(join(apps, app, "package.json"))) continue; // tool caches, not apps
      const file = join(apps, app, "public/theme-boot.js");
      if (process.env.WRITE_THEME_BOOT) writeFileSync(file, THEME_BOOT_SCRIPT);
      if (!existsSync(file) || readFileSync(file, "utf8") !== THEME_BOOT_SCRIPT) missing.push(app);
    }
    // fix: WRITE_THEME_BOOT=1 pnpm --filter @empire/core test
    expect(missing).toEqual([]);
  });
});

describe("shared ambience", () => {
  it("reads only known values, defaulting to auto", async () => {
    const { readAmbience } = await import("./theme");
    expect(readAmbience("em-ambience=rain")).toBe("rain");
    expect(readAmbience("em-theme=dark; em-ambience=snow")).toBe("snow");
    expect(readAmbience("em-ambience=<x>")).toBe("auto");
    expect(readAmbience("")).toBe("auto");
  });

  it("has three seasons in the tropics, four further out, and turns the year in the south", async () => {
    const { seasonFor } = await import("./theme");
    const year = (lat: number) => [0, 3, 6, 9].map((month) => seasonFor(month, lat));
    expect(year(14)).toEqual(["snow", "bloom", "rain", "rain"]); // Bangkok
    expect(year(51)).toEqual(["snow", "bloom", "summer", "leaves"]); // London
    expect(year(-34)).toEqual(["summer", "leaves", "snow", "bloom"]); // Sydney
    expect(year(-6)).toEqual(["rain", "rain", "snow", "bloom"]); // Jakarta
  });

  it("reads a festival or a season back from the cookie", async () => {
    const { readAmbience } = await import("./theme");
    expect(readAmbience("em-ambience=halloween")).toBe("halloween");
  });
});

describe("shared cookies on a parent domain", () => {
  it("expire the host-only twin left from before COOKIE_DOMAIN", async () => {
    const { setAmbience } = await import("./theme");
    const written: string[] = [];
    const g = globalThis as unknown as { document?: unknown; window?: unknown };
    g.document = {
      set cookie(v: string) {
        written.push(v);
      },
    };
    g.window = { dispatchEvent: () => true };
    setAmbience("rain", ".example.com");
    expect(written[0]).toBe("em-ambience=; Path=/; Max-Age=0; SameSite=Lax");
    expect(written[1]).toContain("Domain=.example.com");
    written.length = 0;
    setAmbience("rain"); // localhost: one host-only cookie, nothing to drop
    expect(written).toHaveLength(1);
    delete g.document;
    delete g.window;
  });
});
