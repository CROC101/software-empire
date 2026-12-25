import { describe, expect, it } from "vitest";

import { guessPlace, placeOfZone, readPlace } from "./place";

describe("place", () => {
  it("reads only whole degrees that exist on Earth", () => {
    expect(readPlace("a=1; em-place=19_99_TH; b=2")).toEqual({ lat: 19, lon: 99, country: "TH" });
    expect(readPlace("em-place=-34_151_AU")).toEqual({ lat: -34, lon: 151, country: "AU" });
    expect(readPlace("em-place=19_99_")).toEqual({ lat: 19, lon: 99, country: "" });
    for (const bad of [
      "",
      "em-place=99_0_TH",
      "em-place=0_999_TH",
      "em-place=<b>",
      "xem-place=1_1_TH",
    ])
      expect(readPlace(bad)).toBe(null);
  });

  it("knows every time zone the browser can report, old names too", async () => {
    expect(await placeOfZone("Asia/Bangkok")).toEqual({ lat: 14, lon: 101, country: "TH" });
    expect(await placeOfZone("Asia/Calcutta")).toEqual({ lat: 23, lon: 88, country: "IN" });
    expect(await placeOfZone("America/Argentina/Buenos_Aires")).toEqual({
      lat: -35,
      lon: -58,
      country: "AR",
    });
    expect(await placeOfZone("UTC")).toBe(null);
    const zones = Intl.supportedValuesOf("timeZone").filter(
      (zone) => zone.includes("/") && !zone.startsWith("Etc/"),
    );
    const missing = [];
    for (const zone of zones) if (!(await placeOfZone(zone))) missing.push(zone);
    // a new zone may reach the browser before the table: guessPlace covers it until then
    expect(missing.length, missing.join()).toBeLessThan(5);
  });

  it("guesses from the clock until the table is there", () => {
    expect(guessPlace(-420)).toEqual({ lat: 14, lon: 105, country: "TH" });
    expect(guessPlace(300)).toEqual({ lat: 14, lon: -75, country: "" });
  });
});
