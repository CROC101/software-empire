import { test } from "node:test";
import assert from "node:assert/strict";
import { modelChoices, pickStill, shortTitle } from "../src/lib/studio.ts";

test("studio keeps the selected model first without redundant options", () => {
  const options = modelChoices("Video", "  Lyra 2 ");
  assert.equal(options[0], "Lyra 2");
  assert.equal(options.filter((option) => option === "Lyra 2").length, 1);
  assert.equal(modelChoices("Image", "")[0], "Tiny Mango 3");
  assert.equal(modelChoices("Studios", "Custom studio")[0], "Custom studio");
});

test("studio uses bundled samples and rotates past the previous result", () => {
  const samples = ["a", "a", "b", "c", ""];
  const first = pickStill(samples, "mock");
  assert.ok(first && samples.includes(first));
  assert.notEqual(pickStill(samples, "mock", first), first);
  assert.equal(pickStill(["a"], "mock", "a"), "a");
  assert.equal(pickStill([], "mock"), "");
});

test("asset names handle newlines and non-Latin prompts", () => {
  assert.equal(shortTitle("  Hello\n  ภาพ  "), "Hello ภาพ");
  assert.equal(shortTitle("🌊".repeat(60)), "🌊".repeat(53) + "…");
});
