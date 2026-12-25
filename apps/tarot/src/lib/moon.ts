import { moonLight, moonPhase } from "@empire/core/sky";

export interface Moon {
  /** 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter */
  phase: number;
  /** share of the face that is lit, in percent */
  percent: number;
  /** "จันทร์ค่อนดวงข้างแรม": the shape and the half of the month */
  name: string;
}

function nameOf(phase: number, light: number) {
  if (light < 0.015) return "จันทร์ดับ";
  if (light > 0.985) return "จันทร์เต็มดวง";
  const shape = light < 0.43 ? "จันทร์เสี้ยว" : light > 0.57 ? "จันทร์ค่อนดวง" : "จันทร์ครึ่งดวง";
  return shape + (phase < 0.5 ? "ข้างขึ้น" : "ข้างแรม");
}

/** The real moon at a moment (epoch ms). */
export function moonAt(at: number = Date.now()): Moon {
  const phase = moonPhase(at);
  const light = moonLight(phase);
  return { phase, percent: Math.round(light * 100), name: nameOf(phase, light) };
}

/**
 * The lit part of a moon of radius r centred on 0,0, as an SVG path: the lit limb from pole to
 * pole, then back along the terminator. Lit on the right while waxing, on the left while waning.
 */
export function moonPath(phase: number, r: number) {
  const k = Math.cos(2 * Math.PI * phase);
  const waxing = phase < 0.5;
  const rx = (r * Math.abs(k)).toFixed(3);
  const R = String(r);
  const back = k > 0 === waxing ? "0" : "1";
  return `M0 -${R}A${R} ${R} 0 0 ${waxing ? "1" : "0"} 0 ${R}A${rx} ${R} 0 0 ${back} 0 -${R}Z`;
}

/**
 * How far the moon leans, in degrees clockwise. Near the equator a young moon lies on its back in
 * the west and an old one in the east, which is how Thailand sees them.
 */
export const moonLean = (phase: number) => 65 * Math.cos(Math.PI * phase);
