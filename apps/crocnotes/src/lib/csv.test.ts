import { describe, expect, it } from "vitest";
import { chartText, csv, decode, tableText } from "./csv";

describe("csv import", () => {
  const rows = csv(
    '\uFEFFname,sold,note\r\n"Tea, green","1,200",a|b\r\nCoffee,90,"say ""hi"""\r\n',
  );

  it("reads quoted cells and feeds tables and charts", () => {
    expect(rows[1]).toEqual(["Tea, green", "1,200", "a|b"]);
    expect(tableText(rows)).toBe('name|sold|note\nTea, green|1,200|a b\nCoffee|90|say "hi"');
    expect(chartText(rows)).toBe("Tea, green,1200\nCoffee,90");
    expect(csv("a;b\n1;2")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("reads Thai from a Windows file", () => {
    expect(decode(new Uint8Array([0xa1, 0xd2]).buffer)).toBe("กา");
  });
});
