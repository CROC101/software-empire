// Generated from @empire/core/theme — keep identical in every app (theme-boot test).
// Runs before first paint: applies the shared em-theme cookie so no app flashes the wrong theme.
/* eslint-disable -- generated asset, linted as part of @empire/core/theme */
try {
  var k = document.cookie;
  var m = /(?:^|;\s*)em-theme=(light|dark|system)(?:;|$)/.exec(k);
  var c = m ? m[1] : "sun";
  var d = c === "dark" || (c === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  // sunHeight() of @empire/core/sky, at the place in em-place or the clock's longitude
  var p = /(?:^|;\s*)em-place=(-?\d+)_(-?\d+)_/.exec(k);
  var q = Math.PI / 180;
  var n = Date.now() / 864e5 - 10957.5;
  var a = (p ? +p[1] : 14) * q;
  var o = p ? +p[2] : -new Date().getTimezoneOffset() / 4;
  var g = (357.528 + 0.9856003 * n) * q;
  var l = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * q;
  var e = Math.asin(Math.sin(23.439 * q) * Math.sin(l));
  var h = (280.46062 + 360.98564737 * n + o) * q;
  h -= Math.atan2(Math.cos(23.439 * q) * Math.sin(l), Math.cos(l));
  var s = Math.asin(Math.sin(a) * Math.sin(e) + Math.cos(a) * Math.cos(e) * Math.cos(h)) / q;
  if (c === "sun") d = s < -0.833;
  var r = document.documentElement;
  r.classList.toggle("dark", d);
  r.classList.toggle("light", !d);
  r.dataset.theme = c === "sun" ? (d ? "dark" : "light") : c;
  // skyPhase(): the real sun over the visitor, whatever theme was chosen
  r.dataset.sun = s > 6 ? "day" : s < -9 ? "night" : Math.sin(h) < 0 ? "dawn" : "dusk";
  r.style.colorScheme = d ? "dark" : "light";
} catch {
  // cookies blocked: keep the light theme of the page
}
