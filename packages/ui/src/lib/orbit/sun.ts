const RAD = Math.PI / 180;

/**
 * The point on Earth that has the sun straight overhead, in degrees, north and east positive. Good to a hundredth of a
 * degree in this century (the low precision formula of the Astronomical Almanac), so the edge of the night is, too.
 */
export function sunPoint(date: Date): { lat: number; lon: number } {
  const days = date.getTime() / 864e5 - 10957.5; // since noon UTC on 1 January 2000
  const g = (357.528 + 0.9856003 * days) * RAD;
  const along = (280.46 + 0.9856474 * days + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = (23.439 - 4e-7 * days) * RAD;
  const right = Math.atan2(Math.cos(tilt) * Math.sin(along), Math.cos(along)) / RAD;
  const lon = right - (280.46062 + 360.98564737 * days);
  return {
    lat: Math.asin(Math.sin(tilt) * Math.sin(along)) / RAD,
    lon: lon - 360 * Math.round(lon / 360),
  };
}
