import { seat } from "./camera";
import type { Pose } from "./scene-gl";

export type PoseFor = (w: number, h: number) => Pose;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Sitting at the table: the moon and the water ahead, the cloth running on as the page. */
export const homePose: PoseFor = (w, h) => {
  if (w < 768)
    return { camera: seat(w / 2, 152, 238, 400, 330), moon: { x: w * 0.8, y: 100, r: 23 } };
  const u = clamp(Math.min(h, w), 620, 1100);
  return {
    camera: seat(w / 2, u * 0.25, u * 0.4, u * 0.66, w),
    moon: { x: w * 0.82, y: Math.max(112, u * 0.14), r: clamp(w * 0.028, 30, 48) },
  };
};

/** Leaning in to the star wheel, which stands a little left of the middle. */
export const wheelPose: PoseFor = (w, h) => {
  if (w < 768)
    return { camera: seat(w * 0.42, 146, 236, 410, 340), moon: { x: w * 0.84, y: 92, r: 18 } };
  const u = clamp(Math.min(h, w), 620, 1100);
  return {
    camera: seat(w * 0.42, u * 0.24, u * 0.42, u * 0.7, w * 1.1),
    moon: { x: w * 0.86, y: Math.max(116, u * 0.15), r: clamp(w * 0.024, 26, 42) },
  };
};

/** The journal and the profile: the same place, further back, so the page gets the room. */
export const quietPose: PoseFor = (w) =>
  w < 768
    ? { camera: seat(w / 2, 96, 148, 300, 330), moon: { x: w * 0.82, y: 72, r: 13 } }
    : { camera: seat(w / 2, 128, 204, 420, w), moon: { x: w * 0.84, y: 92, r: 20 } };
