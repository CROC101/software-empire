import type { SkyPhase } from "@empire/core/sky";
import { horizonOf, project, type Camera } from "./camera";

/** The lines (px) where text begins: left of one and below the other the cloth has no embroidery. */
type Plain = readonly [left: number, below: number];

/** What the scene looks like from one place: the camera and where the moon stands, in px. */
export interface Pose {
  camera: Camera;
  moon: { x: number; y: number; r: number };
  /** the view stays where it is while the page's text scrolls */
  pin?: boolean;
  plain?: Plain;
}

/** The table takes the theme: the cloth is the page itself, text and cards lie on it. */
export const CLOTH = {
  night: [
    "--em-ink-975", // cloth, the page itself
    "--em-ink-800", // cloth where the moon reaches it
    "--em-ink-300", // thread
  ],
  day: ["--em-ink-25", "--em-ink-0", "--em-ink-400"],
} as const;

/** What stands behind the table takes the real sun over the visitor, whatever theme was chosen. */
export const SKY = {
  night: [
    "--em-ink-975", // sky, high
    "--em-blue-900", // sky, low
    "--em-blue-950", // water, near
    "--em-blue-800", // water, far
    "--em-ink-700", // far ridge
    "--em-ink-950", // near ridge
    "--em-moon",
    "--em-gold-300", // lamps
  ],
  dawn: [
    "--em-blue-800",
    "--em-gold-300",
    "--em-blue-900",
    "--em-blue-400",
    "--em-blue-600",
    "--em-blue-950",
    "--em-ink-0",
    "--em-gold-300",
  ],
  day: [
    "--em-blue-300",
    "--em-blue-50",
    "--em-blue-600",
    "--em-sky-400",
    "--em-blue-200",
    "--em-ink-500",
    "--em-ink-0",
    "--em-ink-0",
  ],
  dusk: [
    "--em-violet-800",
    "--em-coral-500",
    "--em-violet-950",
    "--em-coral-500",
    "--em-violet-800",
    "--em-violet-950",
    "--em-gold-300",
    "--em-gold-300",
  ],
} as const satisfies Record<SkyPhase, readonly string[]>;

const VERT = `#version 300 es
in vec2 p;
void main(){ gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;    // canvas, css px
uniform float uDpr;
uniform vec4 uCam;    // cx, cy, f, pitch
uniform vec3 uEye;    // h, d, horizon line (px)
uniform vec2 uPlain;
uniform float uAside; // how far right of the table's middle the eye is
uniform vec3 uMoon;   // x, y, r (px)
uniform vec2 uPhase;  // 0..1, lean (radians)
uniform float uTime;
uniform float uNight;
uniform vec3 uC[11];
out vec4 o;

#define BG uC[0]
#define LIT uC[1]
#define THREAD uC[2]
#define SKY1 uC[3]
#define SKY0 uC[4]
#define DEEP uC[5]
#define WATER uC[6]
#define FAR uC[7]
#define NEAR uC[8]
#define MOON uC[9]
#define LAMP uC[10]
const float TAU = 6.2831853;
const float UNDER = 1.0; // the water lies this far under the tabletop

float h21(vec2 p){
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float vn(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3. - 2.*f);
  return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){ return vn(p)*.5 + vn(p*2.03 + 7.)*.28 + vn(p*4.1 + 3.)*.15 + vn(p*8.3)*.07; }

// ---- the moon's face, seen with north up: seas as soft discs at their true places ----
float sea(vec3 n, float lat, float lon, float r){
  float a = radians(lat), b = radians(lon);
  vec3 c = vec3(cos(a)*sin(b), sin(a), cos(a)*cos(b));
  float g = acos(clamp(dot(n, c), -1., 1.)) * 57.3;
  return smoothstep(r*1.15, r*.62, g);
}
float seas(vec3 n){
  float w = (vn(n.xy*9.) - .5) * .22;
  vec3 q = normalize(n + w*.35);
  float s = sea(q, 33., -16., 19.);              // Imbrium
  s = max(s, sea(q, 27., 18., 11.5));            // Serenitatis
  s = max(s, sea(q, 9., 30., 14.));              // Tranquillitatis
  s = max(s, sea(q, 17., 58., 8.));              // Crisium
  s = max(s, sea(q, -6., 50., 11.)*.9);          // Fecunditatis
  s = max(s, sea(q, -15., 35., 6.)*.8);          // Nectaris
  s = max(s, sea(q, -20., -15., 11.)*.85);       // Nubium
  s = max(s, sea(q, -24., -38., 7.)*.95);        // Humorum
  s = max(s, sea(q, 5., -48., 18.)*.9);          // Procellarum
  s = max(s, sea(q, 26., -58., 15.)*.85);
  s = max(s, sea(q, 57., -8., 6.)*.55);          // Frigoris
  s = max(s, sea(q, 57., 16., 6.)*.5);
  return s;
}
float spot(vec3 n, float lat, float lon, float r){ return sea(n, lat, lon, r); }

// ---- hills: heights in px over the horizon, x in px from the middle ----
float ridge(float x, float s, float seed){
  float k = x / s + seed;
  float m = vn(vec2(k*.42, seed))*.62 + vn(vec2(k*1.1, seed + 4.))*.26 + vn(vec2(k*2.9, seed + 9.))*.1;
  return m;
}
float farRidge(float x, float s){ return s * (.18 + .92 * ridge(x, s*1.6, 11.7)); }
float nearRidge(float x, float s){
  float m = s * (.05 + .5 * pow(ridge(x, s*2.2, 3.1), 1.7));
  // tree tops
  return m + (vn(vec2(x*.23, 2.)) * 2.6 + vn(vec2(x*.071, 8.)) * 3.2) * min(1., m*.12);
}

vec3 skyAt(vec2 g, float s){ // g: px right of the middle, px over the horizon
  float a = clamp(g.y / (s*6.5), 0., 1.);
  vec3 c = mix(SKY0, SKY1, pow(a, uNight > .5 ? .55 : .8));
  // thin bars of cloud low over the hills, lit from the moon's side
  float bar = fbm(vec2(g.x*.0032, g.y*.021 + 4.));
  float low = smoothstep(s*4.6, s*.9, g.y);
  float cl = smoothstep(.52, .78, bar) * low;
  vec3 lit = uNight > .5 ? mix(SKY0, THREAD, .22) : MOON;
  return mix(c, lit, cl * (uNight > .5 ? .5 : .75));
}

float starLayer(vec2 s, float cell, float keep, float size){
  vec2 id = floor(s / cell);
  float h = h21(id + 91.7);
  if (h > keep) return 0.;
  vec2 at = (id + .12 + .76*vec2(h21(id + 5.1), h21(id + 27.3))) * cell;
  float mag = pow(h21(id + 61.), 7.);
  float r = size * (.45 + .75*mag);
  float d = length(s - at);
  return smoothstep(r + .55, r - .35, d) * (.2 + .8*mag);
}

vec3 heavens(vec2 px, vec2 g, float s){
  vec3 c = skyAt(g, s);
  vec2 m = (px - uMoon.xy) / uMoon.z;
  float md = length(m);
  float light = .5 - .5*cos(TAU*uPhase.x);
  if (uNight > .5) {
    vec2 st = vec2(g.x, g.y);
    float star = starLayer(st, 26., .42, .75) * .55 + starLayer(st + 300., 74., .6, 1.25);
    star *= smoothstep(s*.4, s*2.4, g.y) * smoothstep(1.4, 5.5, md);
    c = mix(c, THREAD, clamp(star, 0., 1.));
    // moist air round the moon
    c = mix(c, THREAD, .16 * light * exp(-max(md - 1., 0.) * .55));
  } else {
    c = mix(c, MOON, .35 * exp(-max(md - 1., 0.) * .5));
  }
  float aa = 1.2 / uMoon.z;
  float disc = smoothstep(1. + aa*.5, 1. - aa*.5, md);
  if (disc > 0.) {
    float cs = cos(uPhase.y), sn = sin(uPhase.y);
    vec2 q = vec2(m.x, -m.y);
    q = vec2(q.x*cs - q.y*sn, q.x*sn + q.y*cs); // lean clockwise
    vec3 n = vec3(q, sqrt(max(0., 1. - dot(q, q))));
    float ph = TAU*uPhase.x;
    float sun = dot(n, vec3(sin(ph), 0., -cos(ph)));
    float day = smoothstep(-.02, .16, sun);
    float face = 1. - .3*seas(n) + .1*spot(n, -43., -11., 8.) + .07*spot(n, 9.6, -20., 4.) + .07*spot(n, 24., -47., 3.);
    face -= .05 * (vn(q*13.) - .5) + .1*(1. - n.z)*(1. - n.z);
    vec3 dark = uNight > .5 ? mix(c, FAR, .32) : c;
    vec3 lit = uNight > .5 ? MOON*face + .08 : mix(c, MOON, clamp(.92 - 2.1*(1. - face), .3, 1.));
    c = mix(c, mix(dark, lit, day), disc);
  }
  // hills
  float hx = g.x;
  float f = farRidge(hx, s), n = nearRidge(hx, s);
  float moonSide = smoothstep(-900., 500., hx);
  vec3 cf = mix(FAR, SKY0, uNight > .5 ? .62 : .5);
  cf = mix(SKY0, cf, .55 + .45*smoothstep(0., f*.9, g.y)); // mist at the foot
  c = mix(c, cf, smoothstep(.7, -.7, g.y - f));
  vec3 cn = uNight > .5 ? NEAR : mix(NEAR, SKY1, .45);
  c = mix(c, cn, smoothstep(.6, -.6, g.y - n));
  // moonlight along the crest of the near hills
  c = mix(c, mix(cn, THREAD, .4), smoothstep(1.6, .2, abs(g.y - n + .8)) * moonSide * (uNight > .5 ? .55 : .0));
  return c;
}

// lamps on the far shore, px from the middle
const float LAMPS[7] = float[7](-512., -470., -298., -118., 96., 131., 402.);

vec3 water(vec2 g, vec3 dir, float s){
  float H = uEye.x + UNDER;
  float t = H / max(-dir.y, 1e-4);
  vec2 w = vec2(dir.x, dir.z) * t;
  // the world size of a pixel along the view picks the ripples that read as a few px
  float foot = t*t / (uCam.z * H);
  float lod = log2(1. / (5.2 * foot));
  float i = floor(lod), e = fract(lod);
  float T = uTime;
  vec2 k = exp2(i) * vec2(1.35, 1.);
  vec2 dr = vec2(T*.10, T*.34);
  float a = vn(w*k + dr) * .6 + vn(w*k*1.93 - dr.yx*1.4 + 17.) * .4;
  k *= 2.;
  float b = vn(w*k + dr) * .6 + vn(w*k*1.93 - dr.yx*1.4 + 17.) * .4;
  float n = mix(a, b, e);                       // 0..1, ripples of a steady size on the screen
  float swell = vn(vec2(w.x*.35 + T*.05, w.y*.9 - T*.16));

  float down = max(g.y, 0.);                    // px under the horizon, level camera
  float near = clamp(down / (s*4.2), 0., 1.);
  vec3 c = mix(WATER, DEEP, pow(near, .62));
  c = mix(c, SKY0, exp(-down / (s*.55)) * (uNight > .5 ? .35 : .7)); // far water takes the sky's colour
  c = mix(c, uNight > .5 ? SKY1 : WATER, (n - .5) * .55 * smoothstep(0., s*.5, down) + (swell - .5)*.18);

  // the hills upside down, broken by the ripples
  float wob = (n - .5) * (3. + down*.42);
  float rn = nearRidge(g.x + wob*.8, s) * .85, rf = farRidge(g.x + wob, s) * .8;
  vec3 cn = uNight > .5 ? NEAR : mix(NEAR, WATER, .5);
  float r1 = smoothstep(2.5, -2.5, down + wob - rf) * (uNight > .5 ? .34 : .28);
  float r2 = smoothstep(2., -2., down + wob - rn) * (uNight > .5 ? .8 : .55);
  c = mix(c, uNight > .5 ? mix(SKY1, DEEP, .5) : mix(FAR, WATER, .4), r1);
  c = mix(c, cn, r2);

  if (uNight > .5) {
    for (int j = 0; j < 7; j++) {
      float lx = LAMPS[j] * (.7 + s*.0055);
      float d = abs(g.x + wob*.5 - lx);
      float len = 16. + 12.*h21(vec2(float(j), 3.));
      float v = smoothstep(2.4, .4, d) * smoothstep(len, 0., down) * smoothstep(.36, .62, n + .16);
      c = mix(c, LAMP, v * .6);
    }
  }

  // the moon's road: the share of ripples that catch it, by distance from the mirror line
  float light = .5 - .5*cos(TAU*uPhase.x);
  vec2 m = vec2(uMoon.x - uCam.x, uEye.z - uMoon.y);
  float wide = uMoon.z * (.55 + down * .011);
  float road = exp(-pow(abs(g.x - m.x) / wide, 1.6) * .8);
  road *= smoothstep(0., 5., down) * (.42 + .4*exp(-pow((down - m.y) / (m.y*.8), 2.)));
  float share = road * (uNight > .5 ? .25 + .75*light : .55*light);
  float th = 1. - share * 1.02;
  float glint = smoothstep(th, th + .1, n * .9 + swell * .12);
  c = mix(c, uNight > .5 ? MOON : MOON, glint * (uNight > .5 ? .95 : .8));
  c = mix(c, uNight > .5 ? WATER : MOON, share * .16);
  // morning light on the ripples, everywhere
  if (uNight < .5) c = mix(c, MOON, smoothstep(.72, .8, n) * .3 * smoothstep(s*.2, s*1.4, down));
  return c;
}

float line(float d, float w){ float a = fwidth(d); return smoothstep(w + a, w - a*.2, abs(d)); }

vec3 cloth(vec2 P, float r, vec2 px){
  float side = smoothstep(-1.1, 1., P.x - P.y*.6);
  float reach = smoothstep(uRes.y, uRes.y*.32, px.y);  // plain page colour by the end of the canvas
  vec3 c = mix(BG, LIT, reach * (uNight > .5 ? .35 + .55*side : 1.));
  // creases from the drawer: two folds each way
  float fine = smoothstep(uRes.y, uRes.y*.7, px.y) * smoothstep(uPlain.x, uPlain.x + 160., px.x)
    * smoothstep(uPlain.y + 10., uPlain.y - 50., px.y) * smoothstep(48., 120., px.y); // nor under the bar
  float close = smoothstep(.35, .8, uCam.w); // leaning over the table shows finer thread
  float cr = 0.;
  vec2 q = mat2(.985, -.174, .174, .985) * P;
  cr += line(q.x + .31, .0011) + line(q.x - .33, .0011) + line(q.y + .22, .0011) + line(q.y - .42, .0011);
  c = mix(c, THREAD, min(cr, 1.) * fine * (uNight > .5 ? .07 : .10));

  // the hem: thirty nights of this moon, sewn round the edge; tonight at the far side
  float an = atan(P.x, -P.y);
  float cell = TAU / 30.;
  float idx = floor(an / cell + .5);
  float R = .905;
  vec2 u = vec2((an - idx*cell) * R, r - R);
  float tonight = step(abs(idx), .5);
  float rad = tonight > .5 ? .037 : .029;
  vec2 uq = u / rad;
  float du = length(uq);
  float ph = fract(uPhase.x + idx / 29.530588);
  float ck = cos(TAU*ph);
  float sx = (ph < .5 ? uq.x : -uq.x) - ck*sqrt(max(0., 1. - uq.y*uq.y));
  float ad = fwidth(du), as = fwidth(sx) + .02;
  float disc = smoothstep(1. + ad, 1. - ad*.2, du);
  float lit = disc * smoothstep(-as, as, sx);
  float satin = sin(uq.x*mix(16., 74., close) + uq.y*mix(9., 41., close));
  float stitch = .8 + .2 * satin * smoothstep(.5, .16, fwidth(uq.x)*mix(2., 9., close));
  vec3 th = mix(THREAD, uNight > .5 ? MOON : DEEP, tonight);
  float strong = (uNight > .5 ? .5 : .55) + tonight*.45;
  c = mix(c, th, lit * stitch * strong * fine);
  c = mix(c, THREAD, line(du - 1., mix(.05, .018, close)) * .5 * fine);
  // two rows of running stitch
  float dash = mix(
    smoothstep(.16, .22, abs(fract(an * 150. / TAU) - .5)),
    smoothstep(.14, .24, abs(fract(an * 600. / TAU) - .5)),
    close);
  float thick = mix(.0016, .0006, close);
  float rows = line(r - .853, thick) + line(r - .957, thick);
  c = mix(c, THREAD, rows * dash * .62 * fine);
  return c;
}

void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y*uDpr - gl_FragCoord.y) / uDpr;
  float s = clamp(uRes.y*.052, 30., 54.);
  vec3 dc = normalize(vec3(px.x - uCam.x, uCam.y - px.y, -uCam.z));
  float cp = cos(uCam.w), sp = sin(uCam.w);
  vec3 dir = vec3(dc.x, dc.y*cp + dc.z*sp, dc.z*cp - dc.y*sp);

  vec3 c;
  if (dir.y > 0.) {
    c = heavens(px, vec2(px.x - uCam.x, uEye.z - px.y), s);
  } else {
    vec2 g = vec2(dir.x, -dir.y) / max(-dir.z, .06) * uCam.z;
    c = water(g, dir, s);
  }
  if (uNight > .5) {
    // the lamps themselves
    vec2 g = vec2(px.x - uCam.x, uEye.z - px.y);
    for (int j = 0; j < 7; j++) {
      vec2 at = vec2(LAMPS[j] * (.7 + s*.0055), 3. + 2.*h21(vec2(float(j), 9.)));
      c = mix(c, LAMP, smoothstep(1.7, .7, length(g - at)));
    }
  }

  float t = uEye.x / max(-dir.y, 1e-4);
  vec2 P = vec2(uAside + dir.x*t, uEye.y + dir.z*t);
  float r = dir.y < 0. ? length(P) : 1e3;
  float fr = max(fwidth(r), 1e-6);
  float in_ = clamp((1. - r)/fr + .5, 0., 1.);
  vec3 k = cloth(P, r, px); // outside the branch: it measures itself against the next pixel
  if (in_ > 0. && r < 1.5) {
    // the fold over the edge catches the light on the moon's side
    float side = smoothstep(-.9, .8, P.x);
    float lip = smoothstep(2.6*fr, .6*fr, abs(1. - r - 1.4*fr));
    k = mix(k, uNight > .5 ? THREAD : THREAD, lip * (uNight > .5 ? .25 + .6*side : .45));
    // its shadow on the water
    c = mix(c, k, in_);
  } else if (r < 1.2) {
    c = mix(c, uNight > .5 ? SKY1 : DEEP, .45 * smoothstep(1.05, 1., r));
  }
  // half a step of noise: no bands in the dark sky
  c += (h21(px*uDpr + .5) - .5) / 255.;
  o = vec4(c, 1.);
}`;

export interface SceneGl {
  /** Repaint everything: a new size, camera, theme or night. */
  paint: (pose: Pose) => void;
  /** Repaint only the strip of water that moves. False when there is none on screen. */
  ripple: (pose: Pose) => boolean;
  setColors: (hex: readonly string[], night: boolean) => void;
  setMoon: (phase: number, lean: number) => void;
  resize: (w: number, h: number, dpr: number) => void;
  dispose: () => void;
}

/** `plain` of a pose that is embroidered all over */
export const NOWHERE: Plain = [-240, 4000];

const rgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

/** The lowest line (px) where water can still be seen above the cloth. */
export function waterEnd({ camera: c }: Pose, w: number) {
  let low = 0;
  for (let a = -1.57; a <= 1.57; a += 0.02) {
    const p = project(c, Math.sin(a), -Math.cos(a));
    if (p.scale > 0 && p.x > -20 && p.x < w + 20) low = Math.max(low, p.y);
  }
  return low;
}

/** The scene on one WebGL quad, or null when the browser cannot do it (the drawn one stays). */
export function createScene(canvas: HTMLCanvasElement): SceneGl | null {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    alpha: false,
    depth: false,
    preserveDrawingBuffer: true,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (import.meta.env.DEV && !gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      console.error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = (name: string) => gl.getUniformLocation(program, name);
  const U = {
    res: u("uRes"),
    dpr: u("uDpr"),
    cam: u("uCam"),
    eye: u("uEye"),
    plain: u("uPlain"),
    aside: u("uAside"),
    moon: u("uMoon"),
    phase: u("uPhase"),
    time: u("uTime"),
    night: u("uNight"),
    colors: u("uC"),
  };
  let w = 1;
  let h = 1;
  let dpr = 1;
  const born = performance.now();

  const draw = ({ camera: c, moon, plain = NOWHERE }: Pose) => {
    gl.uniform4f(U.cam, c.cx, c.cy, c.f, c.pitch);
    gl.uniform3f(U.eye, c.h, c.d, horizonOf(c));
    gl.uniform1f(U.aside, c.x);
    gl.uniform2f(U.plain, ...plain);
    gl.uniform3f(U.moon, moon.x, moon.y, moon.r);
    // the clock starts away from zero so a still picture already has its ripples
    gl.uniform1f(U.time, 40 + (performance.now() - born) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return {
    paint(pose) {
      gl.disable(gl.SCISSOR_TEST);
      draw(pose);
    },
    ripple(pose) {
      const top = Math.max(0, horizonOf(pose.camera) - 1);
      const end = Math.min(h, waterEnd(pose, w) + 3);
      if (end <= top) return false;
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, Math.floor((h - end) * dpr), canvas.width, Math.ceil((end - top) * dpr));
      draw(pose);
      return true;
    },
    setColors(hex, night) {
      gl.uniform3fv(U.colors, hex.flatMap(rgb));
      gl.uniform1f(U.night, night ? 1 : 0);
    },
    setMoon(phase, lean) {
      gl.uniform2f(U.phase, phase, lean);
    },
    resize(nw, nh, nd) {
      w = nw;
      h = nh;
      dpr = nd;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.res, w, h);
      gl.uniform1f(U.dpr, dpr);
    },
    dispose() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
