import { describe, expect, it } from "vitest";

import { FESTIVALS, festivalFor, nextFestival, type Festival } from "./festivals";

const of = (iso: string, country = "TH") => {
  const [y = 0, m = 0, d = 0] = iso.split("-").map(Number);
  return festivalFor(m - 1, d, y, country);
};

describe("festivals", () => {
  // published dates, not computed ones
  it.each<[Festival, string, string[]]>([
    ["makha", "TH", ["2024-02-24", "2025-02-12", "2026-03-03", "2027-02-21"]],
    ["visakha", "TH", ["2024-05-22", "2025-05-11", "2026-05-31", "2027-05-20"]],
    ["asanha", "TH", ["2024-07-20", "2025-07-10", "2026-07-29", "2027-07-18"]],
    ["okphansa", "TH", ["2024-10-17", "2025-10-07", "2026-10-26", "2027-10-15"]],
    ["loykrathong", "TH", ["2024-11-15", "2025-11-05", "2026-11-24"]],
    ["chinesenewyear", "TH", ["2024-02-10", "2025-01-29", "2026-02-17", "2027-02-06"]],
    ["midautumn", "TH", ["2024-09-17", "2025-10-06", "2026-09-25"]],
    ["dragonboat", "CN", ["2024-06-10", "2025-05-31", "2026-06-19"]],
    ["diwali", "IN", ["2023-11-12", "2024-10-31", "2025-10-20", "2026-11-08"]],
    ["holi", "IN", ["2023-03-08", "2024-03-25", "2025-03-14", "2026-03-04"]],
    ["easter", "GB", ["2024-03-31", "2025-04-20", "2026-04-05", "2027-03-28"]],
    ["eidfitr", "SA", ["2024-04-10", "2025-03-30", "2026-03-20"]],
    ["eidadha", "SA", ["2024-06-16", "2025-06-06", "2026-05-27"]],
    ["ramadan", "SA", ["2025-03-15", "2026-03-10"]],
    ["hanukkah", "IL", ["2024-12-26", "2025-12-15", "2026-12-05"]],
    ["thanksgiving", "US", ["2024-11-28", "2025-11-27", "2026-11-26"]],
    ["childrensday", "TH", ["2025-01-11", "2026-01-10", "2027-01-09"]],
    ["christmas", "TH", ["2026-12-25"]],
    ["newyear", "TH", ["2026-12-31", "2027-01-01", "2027-01-05"]],
    ["songkran", "TH", ["2026-04-13"]],
    ["halloween", "US", ["2026-10-31"]],
  ])("%s (%s) falls on its published days", (id, country, days) => {
    expect(days.map((day) => of(day, country))).toEqual(days.map(() => id));
  });

  it("puts the visitor's own festival first", () => {
    expect(of("2026-12-05", "TH")).toBe("fathersday");
    expect(of("2026-12-05", "IL")).toBe("hanukkah");
    expect(of("2026-12-05", "")).toBe("hanukkah");
  });

  it("gives every festival at least one day between 2026 and 2028, and leaves plain days", () => {
    const met = new Set<Festival>();
    let plain = 0;
    for (const country of ["TH", "US", "IN", "SA", "JP", "IL", "CN", "IE", "MX", "IR"])
      for (let k = 0; k < 365 * 3; k++) {
        const d = new Date(Date.UTC(2026, 0, 1 + k));
        const id = festivalFor(d.getUTCMonth(), d.getUTCDate(), d.getUTCFullYear(), country);
        if (id) met.add(id);
        else if (country === "TH") plain++;
      }
    expect(FESTIVALS.filter((id) => !met.has(id))).toEqual([]);
    expect(plain).toBeGreaterThan(365);
  });

  it("knows what comes next", () => {
    expect(nextFestival(new Date(2026, 11, 25))).toEqual({ id: "newyear", days: 3 });
  });
});
