/**
 * One camera for the drawn scene (scene-gl.ts) and for the CSS cards that lie on the table.
 * World: the tabletop is the plane y = 0, a disc of radius 1 round the origin; x right, y up,
 * z toward the reader.
 */
export interface Camera {
  /** where the optical axis meets the screen, px */
  cx: number;
  cy: number;
  /** focal length in px: what CSS calls `perspective` */
  f: number;
  /** pitch down in radians, 0 looks level at the horizon */
  pitch: number;
  /** the eye: height over the tabletop, how far back from the table's centre, and how far right */
  h: number;
  d: number;
  x: number;
}

/**
 * A seat at the table, given by what it must look like on the screen (px): the horizon, the far
 * edge of the cloth, the line where the table is widest, and half its width there. The camera is
 * level, so things that stand on the table stay upright.
 */
export function seat(cx: number, horizon: number, far: number, wide: number, half: number): Camera {
  const d = 1 / ((wide - horizon) / (far - horizon) - 1);
  return { cx, cy: horizon, f: half * d, pitch: 0, h: (wide - horizon) / half, d, x: 0 };
}

/** Leaning over the table: its point `at` lies in the middle of the view, `unit` px per radius. */
export function over(
  cx: number,
  cy: number,
  f: number,
  pitch: number,
  unit: number,
  at = { x: 0, z: 0 },
): Camera {
  const away = f / unit;
  return {
    cx,
    cy,
    f,
    pitch,
    h: away * Math.sin(pitch),
    d: at.z + away * Math.cos(pitch),
    x: at.x,
  };
}

/** Where a point of the world falls on the screen, and how many px one unit is there. */
export function project(c: Camera, x: number, z: number, y = 0) {
  const sin = Math.sin(c.pitch);
  const cos = Math.cos(c.pitch);
  const depth = (c.h - y) * sin + (c.d - z) * cos;
  const up = (y - c.h) * cos + (c.d - z) * sin;
  const scale = c.f / depth;
  return { x: c.cx + (x - c.x) * scale, y: c.cy - up * scale, scale };
}

/** The point of the tabletop under a point of the screen (which must lie below the horizon). */
export function unproject(c: Camera, sx: number, sy: number) {
  const sin = Math.sin(c.pitch);
  const cos = Math.cos(c.pitch);
  const v = (c.cy - sy) / c.f;
  const t = c.h / (sin - v * cos);
  return { x: c.x + (t * (sx - c.cx)) / c.f, z: c.d - t * (cos + v * sin) };
}

/** The horizon's line on the screen. */
export const horizonOf = (c: Camera) => c.cy - c.f * Math.tan(c.pitch);

/**
 * CSS transform that lays an element on the tabletop, for a child of a box that stands at cx, cy
 * with `perspective: f`. `unit` is how many of the element's own px make one table radius.
 */
export function tabletop(c: Camera, unit: number) {
  const sin = Math.sin(c.pitch);
  const cos = Math.cos(c.pitch);
  const depth = c.h * sin + c.d * cos;
  const up = c.d * sin - c.h * cos;
  return `translate3d(${(-c.x * unit).toFixed(2)}px,${(-up * unit).toFixed(2)}px,${(c.f - depth * unit).toFixed(2)}px) rotateX(${(90 - (c.pitch * 180) / Math.PI).toFixed(3)}deg)`;
}

/** Somewhere between two cameras. */
export function between(a: Camera, b: Camera, t: number): Camera {
  const mix = (k: keyof Camera) => a[k] + (b[k] - a[k]) * t;
  return {
    cx: mix("cx"),
    cy: mix("cy"),
    f: mix("f"),
    pitch: mix("pitch"),
    h: mix("h"),
    d: mix("d"),
    x: mix("x"),
  };
}
