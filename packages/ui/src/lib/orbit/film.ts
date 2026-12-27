/* eslint-disable @typescript-eslint/no-non-null-assertion -- number arrays with a fixed layout: every index is in range by construction */
import { HOME, clamp, random, smooth, unit, type Vec3 } from "./geo";
import { SCREEN_VS, createGl, type Target, type Uniform } from "./gl";
import { createGlobe } from "./globe";
import { AIR, MAP, SCATTER, VIEW } from "./glsl";
import { between, cameraAt, sky, speedAt, END, type Camera } from "./path";
import { createPlan } from "./plan";
import { sunPoint } from "./sun";
import { createTown } from "./town";
import { VALLEY_AIR, createValley, focusOf } from "./valley";
import { createWeather } from "./weather";

/**
 * The opening film: from the whole Earth down to the lanterns of Chiang Mai. Never runs on the page: `world-film.mjs` of
 * the hub draws it frame by frame. Each frame is the mean of many pictures with small shifts of place, time and light,
 * added up in linear light: smooth edges, motion blur and soft shadows come from that.
 */

export { END };

/** Thai time of each film, place and strength of the moon, then one value for each station: exposure, lamps. Then lit windows, lanterns. */
const MOODS = {
  night: {
    clock: "22:30",
    moon: [72, 40, 1],
    open: [1.05, 1.25, 1.5, 1.2],
    lamp: [2.2, 1.5, 1.5, 1.5],
    busy: 1,
    glow: 1,
    fill: 0.45,
  },
  dawn: {
    clock: "06:49",
    moon: [285, 42, 0.8],
    open: [0.75, 1.2, 4.5, 4.5],
    lamp: [2, 1.2, 0.3, 0.3],
    busy: 0.25,
    glow: 0.22,
    fill: 1.3,
  },
  day: {
    clock: "12:00",
    moon: [285, -30, 0],
    open: [0.42, 0.5, 0.75, 0.75],
    lamp: [0, 0, 0, 0],
    busy: 0,
    glow: 0.35,
    fill: 1,
  },
  dusk: {
    clock: "17:58",
    moon: [80, -20, 0],
    open: [0.75, 1.2, 4, 4],
    lamp: [2, 1.2, 0.25, 0.3],
    busy: 0.8,
    glow: 0.3,
    fill: 3,
  },
} as const;
export type Mood = keyof typeof MOODS;

export interface FilmOptions {
  width: number;
  height: number;
  tall: boolean;
  mood: Mood;
  /** Folder of the raw map files. */
  maps: string;
  /** Pictures that make up one frame; more where the flight is fast. */
  samples: number;
}

/** Colours of the last sky: at the horizon, a little higher, high up; those of the house page (house.css, --house-air). */
const SKIES = {
  night: ["#22304e", "#101a35", "#070c1e"],
  dawn: ["#eec6a2", "#dcc0ae", "#93a6c0"],
  day: ["#000000", "#000000", "#000000"],
  dusk: ["#bd7757", "#5f4354", "#24243a"],
} as const;
/** The light that the film curve turns into this colour. */
const light = (hex: string, open: number): Vec3 =>
  [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    const want = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    let [low, high] = [0, 8];
    for (let n = 0; n < 40; n++) {
      const x = (low + high) / 2;
      if ((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14) < want) low = x;
      else high = x;
    }
    return low / 0.62 / open;
  }) as unknown as Vec3;

const ADD_FS = `in vec2 uv; out vec4 o; uniform sampler2D uSrc; uniform float uK;
void main(){ o=vec4(clamp(texture(uSrc,uv).rgb,0.,6e4)*uK,1); }`;
const VALLEY_FS = `${MAP}${AIR}${VIEW}${SCATTER}${VALLEY_AIR}
in vec2 uv; out vec4 o; uniform sampler2D uSrc; uniform float uK;
void main(){ o=vec4(clamp(through(texture(uSrc,uv).rgb,uv),0.,6e4)*uK,1); }`;
const DOWN_FS = `in vec2 uv; out vec4 o; uniform sampler2D uSrc;
vec3 s(vec2 d){ return texture(uSrc,uv+d/vec2(textureSize(uSrc,0))).rgb; }
void main(){
  vec3 a=s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1));
  vec3 b=s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2)), c=s(vec2(0,-2))+s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,2));
  o=vec4(a*.125+b*.03125+c*.0625+s(vec2(0))*.125,1);
}`;
const UP_FS = `in vec2 uv; out vec4 o; uniform sampler2D uSrc; uniform float uK;
void main(){
  vec2 p=1./vec2(textureSize(uSrc,0)); vec3 c=texture(uSrc,uv).rgb*4.;
  for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.-1.; c+=texture(uSrc,uv+d*p).rgb; }
  c+=2.*(texture(uSrc,uv+vec2(p.x,0)).rgb+texture(uSrc,uv-vec2(p.x,0)).rgb+texture(uSrc,uv+vec2(0,p.y)).rgb+texture(uSrc,uv-vec2(0,p.y)).rgb);
  o=vec4(c/16.*uK,1);
}`;
/** Film curve and ten bits with a dither of one step against bands. Upside down, because the first row to be read is the top. */
const FINAL_FS = `in vec2 uv; out vec4 o; uniform sampler2D uScene,uBloom; uniform float uOpen,uSeed,uVivid;
vec3 film(vec3 x){ x*=.62; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
vec3 dots(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)+uSeed); q+=dot(q,q.yzx+33.33); return fract((q.xxy+q.yxx)*q.zyx); }
void main(){
  vec2 p=vec2(uv.x,1.-uv.y); vec3 c=film((texture(uScene,p).rgb*.94+texture(uBloom,p).rgb*.06)*uOpen); c=max(mix(vec3(dot(c,vec3(.22,.7,.08))),c,uVivid),0.);
  c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
  // The haze of the day takes contrast away: a little of it comes back.
  c=mix(c,c*c*(3.-2.*c),(uVivid-1.)*1.8);
  o=vec4(c+(dots(gl_FragCoord.xy)+dots(gl_FragCoord.xy+71.7)-1.)/1023.,1);
}`;

/** Even spread of numbers from 0 to 1 (additive recurrence): any few in a row cover the whole range. */
const spread = (i: number, step: number) => (0.5 + i * step) % 1;
/** The inverse of the bell curve, near enough for the shift inside a pixel. */
const bell = (u: number) => 5.55556 * (u ** 0.1349 - (1 - u) ** 0.1349);

/** Brightness of the night over the town, 0 to 1, from its cut of NASA's photograph (240 pixels a degree). */
async function townLamps(maps: string) {
  const [SIDE, WEST, NORTH, STEP] = [288, 98.4, 19.4, 240];
  const px = new Uint8Array(await (await fetch(`${maps}/town.raw`)).arrayBuffer());
  if (px.length !== SIDE * SIDE) throw new Error("orbit: town.raw has the wrong size");
  const scale = 111.2 * Math.cos((HOME.lat * Math.PI) / 180);
  return (x: number, y: number) => {
    const u = clamp((HOME.lon + x / scale - WEST) * STEP - 0.5, 0, SIDE - 1.001);
    const v = clamp((NORTH - HOME.lat - y / 111.2) * STEP - 0.5, 0, SIDE - 1.001);
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const row = (k: number) => px[k * SIDE + i]! * (1 - u + i) + px[k * SIDE + i + 1]! * (u - i);
    return (row(j) * (1 - v + j) + row(j + 1) * (v - j)) / 255;
  };
}

export async function createFilm(canvas: HTMLCanvasElement, options: FilmOptions) {
  const { width, height, tall, mood, maps, samples } = options;
  const context = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!context) throw new Error("orbit: no WebGL2");
  const g = createGl(context);
  const { gl } = g;
  const rnd = random(1);
  const noise = g.texture("rgba8", 256, 256, {
    data: Uint8Array.from({ length: 256 * 256 * 4 }, () => rnd() * 256),
    repeat: true,
    nearest: true,
  });
  const weather = createWeather(g, noise);
  const globe = await createGlobe(g, noise, weather, maps);
  const plan = createPlan(await townLamps(maps));
  const valley = createValley(g, noise, weather, plan, globe.home, globe.homeBox);
  const town = createTown(g, noise, plan, cameraAt(END, tall), mood === "day");

  const depth = g.texture("depth", width, height, { nearest: true });
  const scene = g.target(g.texture("rgba16f", width, height), depth);
  const mirror = g.target(
    g.texture("rgba16f", width >> 1, height >> 1, { mips: true }),
    g.texture("depth", width >> 1, height >> 1, { nearest: true }),
  );
  const sum = g.target(g.texture("rgba16f", width, height));
  const last = g.target(g.texture("rgb10a2", width, height));
  const chain: Target[] = [];
  for (let i = 1; i < 8; i++)
    chain.push(g.target(g.texture("rgba16f", Math.max(2, width >> i), Math.max(2, height >> i))));
  const add = g.program(SCREEN_VS, ADD_FS);
  const addValley = g.program(SCREEN_VS, VALLEY_FS);
  const down = g.program(SCREEN_VS, DOWN_FS);
  const up = g.program(SCREEN_VS, UP_FS);
  const final = g.program(SCREEN_VS, FINAL_FS);

  const look = MOODS[mood];
  const { lat, lon } = sunPoint(new Date(`2026-12-26T${look.clock}:00+07:00`));
  const sun = unit(lon, lat);
  const moon = sky(look.moon[0], look.moon[1]);
  const sunUp = sun[2] > 0.02;

  const [low, mid, high] = SKIES[mood].map((c) => light(c, look.open[3])) as [Vec3, Vec3, Vec3];

  const blend = (on: boolean) => {
    if (on) gl.enable(gl.BLEND);
    else gl.disable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
  };

  /** The ground from 260 km down. Between there and 32 km more and more of the pictures show the planet, some the valley. */
  function descend(
    view: Record<string, Uniform>,
    cam: Camera,
    s: number,
    at: number,
    count: number,
  ) {
    const lamp = between(at, look.lamp);
    const [z, a] = [spread(s, 0.8191725134), 2 * Math.PI * spread(s, 0.6710436067)];
    const dir: Vec3 = [Math.sqrt(1 - z * z) * Math.cos(a), Math.sqrt(1 - z * z) * Math.sin(a), z];
    const { focus, warp } = focusOf(cam.pos, cam.view);
    const near = cam.h * 0.06;
    const solid = (u: Record<string, Uniform>) => {
      town.solid(u, cam.h);
    };
    const u = valley.light(
      { ...view, uNear: near, uLamp: lamp, uOpen: look.busy },
      sunUp,
      sunUp ? sun : moon,
      dir,
      focus,
      warp,
      solid,
    );
    const glow = look.glow;
    gl.enable(gl.DEPTH_TEST);
    const water = cam.h < 3;
    if (water) {
      g.bind(mirror);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const flipped = { ...u, uFlip: 1 };
      valley.land(flipped);
      solid(flipped);
      town.shine(flipped, cam.h, glow, lamp);
      g.mips(mirror.tex);
    }
    g.bind(scene);
    valley.draw(u, water ? mirror : null);
    solid(u);
    town.shine(u, cam.h, glow, lamp);
    gl.disable(gl.DEPTH_TEST);
    g.bind(sum);
    blend(true);
    addValley({
      ...u,
      uSrc: scene.tex,
      uK: 1 / count,
      uDepth: depth,
      uLampWide: valley.lampFar,
      uTownK: lamp,
    });
  }

  /** One frame at film second `t`: ten bits a channel, red lowest, first row on top. */
  return (t: number): Uint32Array => {
    g.bind(sum);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // Part of the time between two frames in which the shutter is open. On the quick ways it never closes, so that a
    // streak goes on where the last one ended; the files with 30 frames take every second frame.
    const fall = Math.abs(Math.log(cameraAt(t + 1 / 60, tall).h / cameraAt(t, tall).h));
    const shutter = 0.5 + 0.5 * smooth(0.018, 0.05, fall);
    // Steps of less than a pixel: a lamp must become a line, not a row of dots.
    const count = Math.max(samples, Math.ceil(speedAt(t, tall, width, height) * shutter * 1.5));
    for (let s = 0; s < count; s++) {
      const at = clamp(t + (((s + 0.5) / count - 0.5) * shutter) / 60, 0, END);
      const cam = cameraAt(at, tall);
      const view: Record<string, Uniform> = {
        uCam: cam.pos,
        uUp: cam.up,
        uH: cam.h,
        uView: cam.view,
        uLens: [
          (cam.tan * width) / height,
          cam.tan,
          (bell(spread(s, 0.7548776662)) * 0.9) / width,
          (bell(spread(s, 0.5698402909)) * 0.9) / height,
        ],
        uSun: sun,
        uMoon: moon,
        uMoonK: look.moon[2],
        uRes: [width, height],
        uFocal: height / 2 / cam.tan,
        uPx: (2 * cam.tan) / height,
        uJit: spread(s, 0.6180339887),
        uTime: at,
        uLow: low,
        uMid: mid,
        uHigh: high,
        uPaint: mood === "day" ? 0 : 0.94,
        uFill: look.fill,
      };
      g.bind(scene);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      globe.draw(view, between(at, look.lamp), mood !== "day");
      if (spread(s, 0.5497004779) < smooth(260, 32, cam.h)) descend(view, cam, s, at, count);
      else {
        g.bind(sum);
        blend(true);
        add({ uSrc: scene.tex, uK: 1 / count });
      }
      g.screen();
      blend(false);
      g.wait();
    }
    let from = sum;
    for (const to of chain) {
      g.bind(to);
      down({ uSrc: from.tex });
      g.screen();
      from = to;
    }
    // Each wider blur is a little weaker; together they weigh one.
    blend(true);
    for (let i = chain.length - 2; i >= 0; i--) {
      g.bind(chain[i]!);
      up({ uSrc: chain[i + 1]!.tex, uK: 0.8 });
      g.screen();
    }
    blend(false);
    g.bind(last);
    final({
      uScene: sum.tex,
      uBloom: chain[0]!.tex,
      uOpen: Math.exp(between(t, look.open.map(Math.log))) * clamp(t / 0.3),
      uSeed: (t * 60 * 0.618) % 1,
      uVivid: mood === "day" ? 1.25 : 1,
    });
    g.screen();
    const pixels = new Uint32Array(width * height);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV, pixels);
    return pixels;
  };
}
