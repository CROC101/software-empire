import { expect, test } from "vitest";
import type { Build } from "./build";
import { buildHash, compareHash, parse, STARTERS } from "./route";

test("links survive the round trip", () => {
  const build = STARTERS[0]?.build as Required<Build>;
  const route = parse(buildHash(build));
  expect(route.view === "build" && route.picks).toMatchObject({
    case: build.case.id,
    gpu: build.gpu.id,
  });
  expect(parse(compareHash("cpu", ["a", "b"]))).toEqual({
    view: "compare",
    kind: "cpu",
    ids: ["a", "b"],
  });
});

test("junk in the address falls back", () => {
  expect(parse("")).toEqual({ view: "build", picks: null });
  expect(parse("#v=compare&kind=__proto__&ids=a.a.b.c.d.e")).toEqual({
    view: "compare",
    kind: "gpu",
    ids: ["a", "b", "c", "d"],
  });
  expect(parse("#v=build&nope=1")).toEqual({ view: "build", picks: null });
});
