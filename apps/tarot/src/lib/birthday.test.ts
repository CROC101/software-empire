import { expect, it } from "vitest";
import { birthday } from "./birthday";

it("takes a whole date or none, and names what is wrong with the rest", () => {
  expect(birthday("2000", "02", "29")).toEqual({ date: "2000-02-29" });
  expect(birthday("", "", "")).toEqual({ date: null });
  // half a date, a day that month does not have, a day that has not come yet
  const refused: [string, string, string][] = [
    ["2001", "", "14"],
    ["2001", "02", "29"],
    ["2001", "04", "31"],
    ["2999", "01", "01"],
  ];
  for (const parts of refused) {
    const { date, wrong } = birthday(...parts);
    expect(date).toBeNull();
    expect(wrong).toBeTruthy();
  }
});
