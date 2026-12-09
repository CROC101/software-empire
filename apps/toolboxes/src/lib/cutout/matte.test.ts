import { describe, expect, it } from "vitest";
import {
  boundingBox,
  boxBlur,
  decontaminate,
  frame,
  guidedFilter,
  refine,
  resize,
  sigmoid,
  stretch,
  toTensor,
} from "./matte";

// a w×h alpha with a filled square [x0, x1) × [y0, y1)
const square = (w: number, h: number, x0: number, x1: number, y0: number, y1: number) => {
  const a = new Uint8ClampedArray(w * h);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) a[y * w + x] = 255;
  return a;
};
const count = (a: Uint8ClampedArray, min = 128) => a.filter((v) => v >= min).length;

describe("toTensor", () => {
  it("writes planar RGB with ImageNet normalisation", () => {
    const rgba = new Uint8ClampedArray([
      255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 0, 0, 0, 255,
    ]);
    const t = toTensor(rgba, 2);
    expect(t).toHaveLength(12);
    expect(t[0]).toBeCloseTo((1 - 0.485) / 0.229, 4); // R of pixel 0
    expect(t[4 + 1]).toBeCloseTo((1 - 0.456) / 0.224, 4); // G of pixel 1
    expect(t[8 + 3]).toBeCloseTo(-0.406 / 0.225, 4); // B of pixel 3
  });
});

describe("stretch", () => {
  it("maps the smallest value to 0 and the largest to 1", () => {
    expect(Array.from(stretch(new Float32Array([0.25, 0.5, 0.75])))).toEqual([0, 0.5, 1]);
  });

  it("keeps a flat map finite", () => {
    expect(Array.from(stretch(new Float32Array([0.3, 0.3])))).toEqual([0, 0]);
  });
});

describe("sigmoid", () => {
  it("maps logits to 0..1", () => {
    const p = sigmoid(new Float32Array([0, 20, -20]));
    expect(p[0]).toBeCloseTo(0.5);
    expect(p[1]).toBeGreaterThan(0.999);
    expect(p[2]).toBeLessThan(0.001);
  });
});

describe("resize", () => {
  it("keeps a flat image flat and the corners in place", () => {
    const flat = resize(new Float32Array(4).fill(0.7), 2, 2, 5, 3);
    expect(flat.every((v) => Math.abs(v - 0.7) < 1e-6)).toBe(true);
    const ramp = resize(new Float32Array([0, 1]), 2, 1, 4, 1);
    expect(ramp[0]).toBe(0);
    expect(ramp[3]).toBe(1);
    expect(ramp[1]).toBeGreaterThan(0);
    expect(ramp[1]).toBeLessThan(ramp[2]);
  });
});

describe("boxBlur", () => {
  it("averages without changing the total of a flat image", () => {
    const out = boxBlur(new Float32Array(25).fill(3), 5, 5, 2);
    expect(out.every((v) => Math.abs(v - 3) < 1e-6)).toBe(true);
  });
  it("spreads a point and keeps the array type", () => {
    const a = new Uint8ClampedArray(9);
    a[4] = 255;
    const out = boxBlur(a, 3, 3, 1);
    expect(out).toBeInstanceOf(Uint8ClampedArray);
    expect(out[4]).toBeLessThan(255);
    expect(out[0]).toBeGreaterThan(0);
  });
  it("returns a copy for radius 0", () => {
    const a = new Float32Array([1, 2]);
    const out = boxBlur(a, 2, 1, 0);
    expect(out).toEqual(a);
    expect(out).not.toBe(a);
  });
});

describe("guidedFilter", () => {
  it("snaps a blurry mask to the guide's edge", () => {
    const w = 40;
    const h = 8;
    // guide: dark left half, bright right half; mask: soft ramp across the middle
    const I = new Float32Array(w * h);
    const p = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        I[y * w + x] = x < 20 ? 0.1 : 0.9;
        p[y * w + x] = Math.min(1, Math.max(0, (x - 12) / 16));
      }
    }
    const q = guidedFilter(I, p, w, h, 4, 1e-4);
    const row = 4 * w;
    // the edge got sharper: just left of the edge is lower, just right is higher than the ramp
    expect(q[row + 17]).toBeLessThan(p[row + 17]);
    expect(q[row + 22]).toBeGreaterThan(p[row + 22]);
    expect(q.every((v) => v >= 0 && v <= 1)).toBe(true);
  });
});

describe("refine", () => {
  const w = 30;
  const h = 30;
  const base = square(w, h, 10, 20, 10, 20);

  it("returns an equal copy with no adjustments", () => {
    const out = refine(base, w, h, 0, 0);
    expect(out).toEqual(base);
    expect(out).not.toBe(base);
  });
  it("grows with a positive shift and shrinks with a negative one", () => {
    expect(count(refine(base, w, h, 4, 0))).toBeGreaterThan(count(base));
    expect(count(refine(base, w, h, -4, 0))).toBeLessThan(count(base));
  });
  it("feather makes soft edge pixels and keeps the core solid", () => {
    const out = refine(base, w, h, 0, 2);
    const soft = out.filter((v) => v > 0 && v < 255).length;
    expect(soft).toBeGreaterThan(0);
    expect(out[15 * w + 15]).toBe(255);
  });
});

describe("boundingBox", () => {
  it("finds the kept area and null when empty", () => {
    expect(boundingBox(square(20, 10, 3, 8, 2, 6), 20, 10)).toEqual({
      x: 3,
      y: 2,
      width: 5,
      height: 4,
    });
    expect(boundingBox(new Uint8ClampedArray(16), 4, 4)).toBeNull();
  });
});

describe("decontaminate", () => {
  it("pulls a green fringe on edge pixels towards the subject colour", () => {
    const w = 20;
    const h = 1;
    // red subject on the left, green background on the right, one half-transparent edge pixel
    const rgba = new Uint8ClampedArray(w * 4);
    const alpha = new Uint8ClampedArray(w);
    for (let x = 0; x < w; x++) {
      const fg = x < 10;
      rgba.set(fg ? [220, 30, 30, 255] : [20, 200, 20, 255], x * 4);
      alpha[x] = fg ? 255 : 0;
    }
    rgba.set([120, 115, 25, 255], 10 * 4); // mixed red + green
    alpha[10] = 128;
    const before = rgba[10 * 4 + 1];
    decontaminate(
      rgba,
      alpha,
      w,
      h,
      { rgba: rgba.slice(), alpha: alpha.slice(), width: w, height: h },
      3,
    );
    expect(rgba[10 * 4 + 1]).toBeLessThan(before); // less green
    expect(rgba[10 * 4]).toBeGreaterThan(120); // more red
    expect(Array.from(rgba.slice(0, 4))).toEqual([220, 30, 30, 255]); // solid pixels untouched
  });
});

describe("frame", () => {
  const box = { x: 100, y: 50, width: 200, height: 100 };
  it("keeps the photo for original or when nothing was found", () => {
    expect(frame("original", 800, 600, box, 0.1)).toEqual({
      width: 800,
      height: 600,
      dx: 0,
      dy: 0,
    });
    expect(frame("1:1", 800, 600, null, 0.1)).toEqual({ width: 800, height: 600, dx: 0, dy: 0 });
  });
  it("crops to the subject with padding", () => {
    expect(frame("subject", 800, 600, box, 0.1)).toEqual({
      width: 240,
      height: 140,
      dx: -80,
      dy: -30,
    });
  });
  it("stretches to the ratio and centres the subject", () => {
    const f = frame("9:16", 800, 600, box, 0);
    expect(f.width / f.height).toBeCloseTo(9 / 16, 2);
    expect(f.width).toBe(200);
    expect(f.dy + box.y + box.height / 2).toBeCloseTo(f.height / 2, 0);
    const sq = frame("1:1", 800, 600, box, 0);
    expect(sq).toEqual({ width: 200, height: 200, dx: -100, dy: 0 });
  });
});
