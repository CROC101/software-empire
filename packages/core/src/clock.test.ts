import { describe, expect, it } from "vitest";
import { dayPart } from "./clock";

/** What the clock on the wall says in a place `offset` hours ahead of UTC. */
const at = (day: string, time: string, offset: string, lat: number, lon: number) =>
  dayPart(Date.parse(`${day}T${time}:00${offset}`), { lat, lon }, Number(time.slice(0, 2)));

describe("dayPart", () => {
  it.each([
    ["00:00", "late"],
    ["03:59", "late"],
    ["04:00", "dawn"],
    ["06:30", "dawn"],
    ["07:00", "morning"],
    ["10:59", "morning"],
    ["11:00", "noon"],
    ["13:00", "afternoon"],
    ["15:59", "afternoon"],
    ["16:00", "evening"],
    ["17:30", "evening"],
    ["18:30", "night"],
    ["21:59", "night"],
    ["22:00", "late"],
    ["23:59", "late"],
  ])("Chiang Mai at the end of December, %s is %s", (time, part) => {
    expect(at("2026-12-26", time, "+07:00", 18.8, 99)).toBe(part);
  });

  it("waits for the sun where it rises late", () => {
    expect(at("2026-12-26", "08:00", "+01:00", 60, 11)).toBe("dawn");
    expect(at("2026-06-21", "05:00", "+02:00", 60, 11)).toBe("morning");
  });

  it("goes by the hour where the sun stays up or down all day", () => {
    expect(at("2026-12-26", "12:00", "+01:00", 70, 19)).toBe("noon");
    expect(at("2026-06-21", "00:30", "+02:00", 70, 19)).toBe("late");
  });
});
