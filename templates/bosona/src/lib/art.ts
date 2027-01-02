import { base } from "./base.ts";
const vector = new Set([110, 113, 192, 234, 235]);
const png = new Set([71, 72, 73, 74, 138, 139]);
export function art(id: number) {
  return base + "/art/" + id + "." + (vector.has(id) ? "svg" : png.has(id) ? "png" : "webp");
}
