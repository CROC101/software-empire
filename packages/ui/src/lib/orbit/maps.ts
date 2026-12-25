/* eslint-disable @typescript-eslint/no-non-null-assertion -- number arrays with a fixed layout: every index is in range by construction */
import { GEO, HOME, clamp, random, smooth, toMap } from "./geo";
import { MAP, NOISE } from "./glsl";
import { SCREEN_VS, type Gl, type Program, type Texture } from "./gl";
import type { Lights } from "./lights";
import type { Bounds, EarthMaps } from "./types";
import { SEA, type World } from "./world";

/** The whole world first, then the sharper region if there is one. */
type Sheet = { day: ImageBitmap; night: ImageBitmap; bounds: Bounds };

const WORLD: Bounds = [-180, -90, 180, 90];
/** The part of the world whose lights can come into view. */
const SEEN: Bounds = [20, -45, 165, 70];

/** Fetches the pictures and decodes them off the main thread. One that fails fails all: the drawn Earth stays. */
export function openMaps({ region, ...world }: EarthMaps): Promise<Sheet[]> {
  const open = async (url: string) => {
    const file = await fetch(url);
    if (!file.ok) throw new Error(`orbit: no map at ${url}`);
    return createImageBitmap(await file.blob(), { colorSpaceConversion: "none" });
  };
  return Promise.all(
    [{ ...world, bounds: WORLD }, ...(region ? [region] : [])].map(async (sheet) => {
      const [day, night] = await Promise.all([open(sheet.day), open(sheet.night)]);
      return { day, night, bounds: sheet.bounds };
    }),
  );
}

/** Splits a picture into land colour (weighted, so that no sea bleeds into the coast) and a land mask. */
const SORT_FS = `in vec2 uv; out vec4 o; uniform sampler2D uRaw;
void main(){ vec3 c=texture(uRaw,uv).rgb; float land=smoothstep(2.6,1.5,(c.b+.002)/(c.r+.002)); o=vec4(c*land,land); }`;

const LAY_FS = `${MAP}${NOISE}${SEA}
in vec2 uv; out vec4 o; uniform vec3 uRect; uniform mat3 uGeo; uniform sampler2D uWhole,uPart; uniform vec4 uBox; uniform float uPixel,uLod;
vec2 place(vec2 q){ vec3 g=uGeo*fromMap(q); return vec2(degrees(atan(g.y,g.x))+${String(HOME.lon)},degrees(asin(clamp(g.z,-1.,1.)))); }
// Cubic: the pixels of the picture are larger than those of the map.
vec4 soft(sampler2D s,vec2 p){
  vec2 z=vec2(textureSize(s,0)), x=p*z-.5, f=fract(x), e=1.-f; x-=f;
  vec2 a=e*e*e/6., d=f*f*f/6., b=2./3.-f*f+.5*f*f*f, g=a+b, h=1.-g, l=(x-.5+b/g)/z, r=(x+1.5+d/h)/z;
  return g.y*(g.x*textureLod(s,l,0.)+h.x*textureLod(s,vec2(r.x,l.y),0.))+h.y*(g.x*textureLod(s,vec2(l.x,r.y),0.)+h.x*textureLod(s,r,0.));
}
void main(){
  // Bays and capes finer than a pixel of the world picture come from noise.
  vec2 q=uRect.xy+(uv*2.-1.)*uRect.z, n=fbm(q/(uPixel*4.),6,.6), p=place(q+n*uPixel*.8), w=vec2(p.x/360.+.5,.5-p.y/180.);
  vec4 c=soft(uWhole,w); vec3 rgb=c.rgb/max(c.a,.02)*(1.+.5*n.y); float land=smoothstep(.36,.6,c.a+n.x*.25);
  float shore=textureLod(uWhole,w,2.5).a+textureLod(uWhole,w,4.).a*.7;
  p=(place(q)-uBox.xy)/(uBox.zw-uBox.xy); float k=smoothstep(0.,.07,min(min(p.x,p.y),min(1.-p.x,1.-p.y))+n.x*.04);
  if(k>0.){ c=textureLod(uPart,vec2(p.x,1.-p.y),uLod); rgb=mix(rgb,c.rgb/max(c.a,.02),k); land=mix(land,smoothstep(.3,.7,c.a),k); }
  o=vec4(mix(water(shore,p.y,n.x),rgb*.95+vec3(.006,.011,.007),land),land);
}`;

/** The day pictures on the two maps of the ground, in new textures: they fade in over the drawn ones. */
export function* realGround(
  g: Gl,
  world: World,
  sheets: Sheet[],
  wait: (p: Program) => Generator<void>,
): Generator<void, Texture[]> {
  const { gl } = g;
  const sort = g.program(SCREEN_VS, SORT_FS);
  const lay = g.program(SCREEN_VS, LAY_FS);
  yield* wait(sort);
  yield* wait(lay);
  const sorted: Texture[] = [];
  for (const { day } of sheets) {
    const raw = g.texture("srgb8", day.width, day.height);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, day.width, day.height, gl.RGBA, gl.UNSIGNED_BYTE, day);
    day.close();
    yield;
    const land = g.texture("srgb8", raw.w, raw.h, { mips: true, repeat: true });
    g.bind(g.target(land));
    sort.use({ uRaw: raw });
    g.screen();
    g.mips(land);
    gl.deleteTexture(raw.tex);
    sorted.push(land);
    yield;
  }
  const maps: Texture[] = [];
  for (const { at, half, ground } of [world.far, world.near]) {
    const map = g.texture("srgb8", ground.w, ground.h, { mips: true });
    const target = g.target(map);
    yield* g.tiles(ground.w, () => {
      g.bind(target);
      lay.use({
        uRnd: world.noise,
        uGeo: GEO,
        uRect: [...at, half],
        uWhole: sorted[0]!,
        uPart: sorted[1] ?? sorted[0]!,
        uBox: sheets[1]?.bounds ?? [999, 999, 1000, 1000],
        uPixel: 40030 / sorted[0]!.w,
        uLod: Math.max(0, Math.log2((2 * half) / ground.w / 1.09)),
      });
    });
    g.mips(map);
    maps.push(map);
    yield;
  }
  for (const { tex } of sorted) gl.deleteTexture(tex);
  return maps;
}

/**
 * Moves a place onto a web of roads with meshes about `mesh` wide: the bent lines half way between scattered points.
 * The third number is the rank of that road, 0 to 1.
 */
function toRoad(x: number, y: number, mesh: number): [number, number, number] {
  const bendX = (u: number, v: number) =>
    0.17 * mesh * Math.sin((2.3 * v) / mesh + Math.sin((1.3 * u) / mesh));
  const bendY = (u: number, v: number) =>
    0.17 * mesh * Math.sin((1.9 * u) / mesh + 2 * Math.sin((0.7 * v) / mesh));
  const fromX = x;
  const fromY = y;
  x += bendX(fromX, fromY);
  y += bendY(fromX, fromY);
  const cx = Math.floor(x / mesh);
  const cy = Math.floor(y / mesh);
  // The nearest and the second nearest point: distance squared, place, its own random number. Plain numbers and no
  // arrays, because this runs a few hundred thousand times while the film is already on.
  let [d1, x1, y1, h1] = [1e9, 0, 0, 0];
  let [d2, x2, y2, h2] = [1e9, 0, 0, 0];
  for (let k = 0; k < 9; k++) {
    const i = cx + (k % 3) - 1;
    const j = cy + Math.floor(k / 3) - 1;
    let h = Math.imul(i, 374761393) + Math.imul(j, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    // A few points are missing, so the meshes differ in size as they do in a grown city.
    if (((h >>> 20) & 7) < 3) continue;
    const px = (i + (h & 1023) / 1024) * mesh;
    const py = (j + ((h >>> 10) & 1023) / 1024) * mesh;
    const d = (px - x) ** 2 + (py - y) ** 2;
    if (d < d1) {
      d2 = d1;
      x2 = x1;
      y2 = y1;
      h2 = h1;
      d1 = d;
      x1 = px;
      y1 = py;
      h1 = h;
    } else if (d < d2) {
      d2 = d;
      x2 = px;
      y2 = py;
      h2 = h;
    }
  }
  if (d2 === 1e9) return [fromX, fromY, 0];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const k = (d2 - d1) / (2 * Math.max(dx * dx + dy * dy, 0.01 * mesh * mesh));
  x += dx * k;
  y += dy * k;
  // Undo the bend where the road is, not where the place was.
  let roadX = x;
  let roadY = y;
  for (let i = 0; i < 3; i++) {
    const ux = bendX(roadX, roadY);
    roadY = y - bendY(roadX, roadY);
    roadX = x - ux;
  }
  return [roadX, roadY, (((h1 ^ h2) >>> 6) & 255) / 255];
}

/** Between these distances from home, in kilometres, the photographed lights take over from the drawn ones. */
export const handOver = (sheets: Sheet[]): [number, number] => (sheets[1] ? [40, 70] : [700, 1100]);

/** Every lit pixel of the night pictures becomes a few points of light that share its energy. */
export function* realLights(set: Lights, sheets: Sheet[]): Generator<void> {
  const rnd = random(23);
  const [near, far] = handOver(sheets);
  const region = sheets[1]?.bounds;
  /** 0 outside the region, 1 a good way inside. */
  const inside = (lon: number, lat: number) =>
    region
      ? smooth(0, 1.4, Math.min(lon - region[0], lat - region[1], region[2] - lon, region[3] - lat))
      : 0;
  const rows = 16;
  for (const { night, bounds } of sheets) {
    const sharp = bounds === region;
    const [west, south, east, north] = sharp ? bounds : SEEN;
    const size = (bounds[2] - bounds[0]) / night.width;
    const km = size * 111.2;
    const left = Math.round((west - bounds[0]) / size);
    const w = Math.round((east - west) / size);
    const end = Math.round((bounds[3] - south) / size);
    const page = document.createElement("canvas");
    page.width = w;
    page.height = rows;
    const pen = page.getContext("2d", { willReadFrequently: true })!;
    let lit = 0;
    for (let top = Math.round((bounds[3] - north) / size); top < end; top += rows) {
      pen.clearRect(0, 0, w, rows);
      pen.drawImage(night, -left, -top);
      const { data } = pen.getImageData(0, 0, w, rows);
      for (let i = 0; i < data.length; i += 4) {
        // Lamps are yellower than moonlit snow and sea, and the brightest places burn out to white.
        const lamp = clamp((data[i]! - 0.62 * data[i + 2]! - 3) / 104);
        const v = lamp * (0.35 + (0.65 * data[i + 2]!) / 255);
        // A quarter of the lit pixels is so dim that together they carry less than a hundredth of the light.
        if (v < 0.05) continue;
        lit++;
        const px = (i >> 2) % w;
        const py = top + Math.floor((i >> 2) / w);
        const lat = bounds[3] - (py + 0.5) * size;
        const lon = bounds[0] + (left + px + 0.5) * size;
        if (rnd() < inside(lon, lat) !== sharp) continue;
        const middle = toMap(lon, lat);
        const flux =
          1.3 *
          (v ** 2 + v ** 6) *
          km ** 2 *
          Math.cos((lat * Math.PI) / 180) *
          smooth(near, far, Math.hypot(...middle));
        if (!flux) continue;
        // Half of it is the soft glow of small streets, the rest lies on a web of roads.
        set.add(...middle, flux * 0.5, 0.05 + 0.4 * v, km * 0.5);
        // Close to the way of the camera single lamps come apart, so there are more of them.
        const n = Math.ceil(
          v * (!sharp ? 5 : Math.hypot(middle[0] - 130, middle[1] + 250) < 520 ? 9 : 3),
        );
        for (let k = 0; k < n; k++) {
          let x = middle[0] + (rnd() + rnd() - 1) * km;
          let y = middle[1] + (rnd() + rnd() - 1) * km;
          let lamps = ((flux * 0.5) / n) * (0.5 + rnd());
          let colour = 0.1 + 0.3 * v + 0.2 * rnd();
          // Villages are too small for a web.
          if (rnd() < 0.15 + 1.6 * v) {
            let road = toRoad(x, y, km * 6);
            const main = rnd() < 0.1 + 0.35 * road[2];
            if (main) colour += 0.2;
            else road = toRoad(x, y, km * (rnd() < 0.4 ? 2.2 : 0.9));
            lamps *= main ? 1.1 : 0.4 + 1.1 * road[2];
            [x, y] = road;
          }
          if (rnd() < 0.03) set.add(x, y, lamps * 5, 0.9);
          else set.add(x, y, lamps, colour);
        }
      }
      yield;
    }
    night.close();
    // Some browsers hand out noise instead of a page's own picture, to protect against tracking.
    if (lit > (w * end) / 4) throw new Error("orbit: the night map cannot be read");
  }
}
