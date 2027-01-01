import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cameraKeyframes, LEAVE, NEAR, RATIO, ROOMS, STEP } from "./house.ts";
import { subsystems } from "./subsystems.ts";

void test("the house has one room for every subsystem, behind the hall", () => {
  assert.equal(ROOMS[0]?.slug, "hall");
  assert.deepEqual(
    ROOMS.slice(1)
      .map((r) => r.slug)
      .sort(),
    subsystems.map((s) => s.slug).sort(),
  );
});

void test("the camera shows every room whole", () => {
  for (const { slug, opening, view } of ROOMS) {
    const [l, t, w, h] = opening;
    const [vl, vt, vw, vh] = view;
    assert.ok(l >= vl && l + w <= vl + vw && t >= vt && t + h <= vt + vh, slug);
  }
});

/** From the top of the page until the stage leaves the screen, in svh. */
const WAY = LEAVE + ROOMS.length * STEP + 50;

void test("the scroll takes the camera into every room's own view and out again", () => {
  const stops = [...cameraKeyframes().matchAll(/^([\d.]+)% \{ transform: (.+) \}$/gm)].map(
    ([, at, to = ""]) => ({ at: Number(at), to }),
  );
  assert.equal(stops[0]?.at, 0);
  assert.equal(stops.at(-1)?.at, 100);
  stops.slice(1).forEach(({ at }, i) => {
    assert.ok(at > (stops[i]?.at ?? 100), `${String(at)}% comes after the one before`);
  });
  assert.equal(stops.at(-2)?.to, stops[0].to);
  assert.equal(stops.at(-1)?.to, stops[0].to);

  const close = (a: number, b: number, what: string) => {
    assert.ok(Math.abs(a - b) < 1e-3, `${what}: ${String(a)} is not ${String(b)}`);
  };
  ROOMS.forEach(({ slug, view: [left, top, width, height] }, i) => {
    // it rests there for the middle half of the step, at both ends of the walk up to the border
    for (const [part, near] of [
      [i === 0 ? 0 : STEP / 4, 1],
      [i === ROOMS.length - 1 ? STEP : (STEP * 3) / 4, NEAR],
    ] as const) {
      const at = (100 * (LEAVE + i * STEP + part)) / WAY;
      const rest = stops.find((s) => Math.abs(s.at - at) < 1e-3)?.to ?? "";
      const [x = 0, y = 0, zoom = 0] = [...rest.matchAll(/([\d.]+) \* var\(--k\)/g)].map((m) =>
        Number(m[1]),
      );
      close((zoom * width) / 100, near, `${slug} fills the frame`);
      close(x / zoom, (left + width / 2) / 100, `${slug} from the left`);
      close(y / zoom, ((top + height / 2) / 100) * RATIO, `${slug} from the top`);
    }
  });
});

void test("house.css has the steps that the camera counts with", () => {
  const css = readFileSync(new URL("../app/house/house.css", import.meta.url), "utf8");
  assert.ok(css.includes(`.house-steps > * {\n  height: ${String(STEP)}svh;`));
  assert.ok(css.includes(`height: calc(var(--stage) - ${String(50 - LEAVE)}svh);`));
  assert.ok(css.includes(`animation-range: contain 0% contain ${String(WAY)}svh;`));
  assert.ok(css.includes(`animation-range: contain 0% contain ${String(LEAVE)}svh;`));
  const out = LEAVE + ROOMS.length * STEP;
  assert.ok(css.includes(`contain ${String(out)}svh contain ${String(out + LEAVE)}svh;`));
});
