import { describe, expect, it } from "vitest";
import { eclipticOf, farOf, NORTH_FIGURES, onWheel, risingFigure, ZODIAC_FIGURES } from "./stars";
import { SIGNS } from "./zodiac";

describe("the star map on the wheel", () => {
  it("puts bright stars where the catalogues have them", () => {
    // ecliptic longitude (J2000) less the 23.9 degrees where เมษ begins, and latitude
    for (const [ra, dec, deg, lat] of [
      [13.4199, -11.161, 203.84 - 23.9, -2.05], // Spica
      [10.1395, 11.967, 149.83 - 23.9, 0.46], // Regulus
      [4.5987, 16.509, 69.79 - 23.9, -5.47], // Aldebaran
      [18.6156, 38.784, 285.32 - 23.9, 61.73], // Vega
    ] as const) {
      const place = eclipticOf(ra, dec);
      expect(place.deg).toBeCloseTo(deg, 1);
      expect(place.lat).toBeCloseTo(lat, 1);
    }
  });

  it("runs against the clock from เมษ at the top", () => {
    expect(onWheel(15, 1)[1]).toBeCloseTo(-1);
    expect(onWheel(105, 1)[0]).toBeCloseTo(-1); // three signs on: the left
    expect(farOf(90)).toBeCloseTo(0);
    expect(farOf(-23)).toBeCloseTo(1);
  });

  it("prints every sign's own stars in its own part of the wheel", () => {
    SIGNS.forEach((sign, i) => {
      const { stars = [] } = ZODIAC_FIGURES[sign.id] ?? {};
      expect(stars.length).toBeGreaterThan(3);
      const x = stars.reduce((sum, s) => sum + s[0], 0) / stars.length;
      const y = stars.reduce((sum, s) => sum + s[1], 0) / stars.length;
      const deg = (Math.atan2(-x, -y) * 180) / Math.PI + 15;
      const off = ((deg - (30 * i + 15) + 540) % 360) - 180;
      expect(Math.abs(off)).toBeLessThan(18);
    });
  });

  it("joins only stars that exist, and keeps them on the map", () => {
    for (const { stars, lines } of [...Object.values(ZODIAC_FIGURES), ...NORTH_FIGURES]) {
      for (const i of lines.flat()) expect(stars[i]).toBeDefined();
      for (const [x, y] of stars) expect(Math.hypot(x, y)).toBeLessThan(1);
    }
  });
});

describe("a sign as it rises over Bangkok", () => {
  it("fits its box, for every sign", () => {
    for (const { id } of SIGNS) {
      const stars = risingFigure(id, 1.3)?.stars ?? [];
      expect(stars.length).toBeGreaterThan(3);
      for (const [x, y] of stars) {
        expect(Math.abs(x)).toBeLessThanOrEqual(0.5001);
        expect(Math.abs(y)).toBeLessThanOrEqual(0.6501);
      }
    }
  });

  it("brings the lion up head first and the scorpion's claws before its sting", () => {
    const y = (id: string, star: number) => risingFigure(id, 1.3)?.stars[star]?.[1] ?? NaN;
    expect(y("leo", 0)).toBeLessThan(y("leo", 8)); // Regulus above Denebola
    expect(y("scorpio", 1)).toBeLessThan(y("scorpio", 11)); // Graffias above the sting
  });
});
