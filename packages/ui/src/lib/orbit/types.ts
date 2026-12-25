/** West, south, east, north in degrees. */
export type Bounds = readonly [west: number, south: number, east: number, north: number];

/**
 * Picture files that replace the drawn Earth. Plate carree, north up. The flight starts on the drawn Earth and
 * cross-fades when all of them are decoded, so a missing or slow file never holds a frame. Clouds are always drawn.
 */
export interface EarthMaps {
  /** Whole world, longitude -180..180, latitude 90..-90, 2:1. */
  day: string;
  /** Same frame as `day`: the lights at night. */
  night: string;
  /** A sharper crop that carries the descent until the drawn city takes over; its edges fade into the world map. */
  region?: { day: string; night: string; bounds: Bounds };
}
