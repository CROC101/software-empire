/* eslint-disable @typescript-eslint/no-non-null-assertion -- number arrays with a fixed layout: every index is in range by construction */
import { coastRings } from "./coast";
import { GEO, R, random, toMap, type Vec2 } from "./geo";
import { SCREEN_VS, type Gl, type Program, type Texture } from "./gl";
import { AIR, MAP, NOISE } from "./glsl";

/** A square of the map: centre and half size in kilometres. */
export interface Patch {
  at: Vec2;
  half: number;
  /** rgb = ground colour, a = land. */
  ground: Texture;
  /** r = cloud thickness, g = high thin cloud, b = ground slope to the east, a = ground slope to the north. */
  sky: Texture;
}

export interface World {
  noise: Texture;
  air: Texture;
  far: Patch;
  near: Patch;
}

/** Mountain ranges: from, to (longitude, latitude), half width in degrees, height in km. */
const RANGES = `
73.5,35.4,77,33.2,1.7,5.2 77,33.2,81,30.3,1.5,5.4 81,30.3,86,28.4,1.3,5.8 86,28.4,92,28.1,1.2,5.8 92,28.1,97,28.8,1.4,4.8 79.5,34.2,97,33.6,3.4,4.7 84,31,97.5,31.2,2.3,4.6 71,37.6,76,36,1.6,5
76,36.4,95,36,1.2,5 70,41.6,87,43.3,1.2,3.6 84,50,98,46.5,1.8,2.6 90,53,102,51.5,1.6,2.1 65,34.6,72,36,1.4,3.6 45,36,56,28,1.6,2.7 49,36.8,55,36.4,.7,2.9 40,43.5,48,41.5,.8,3
67,26,69.5,32,1.1,2.1 73.8,20,77,9.2,.45,1.3 79,14,84,19,.7,.8 92.8,24,94.4,18,.6,1.5 93.6,24,96.5,28,.8,2.1 97.5,24,98.5,19,1.3,1.6 98.5,29,100.5,24,1.6,3.3
102,27,104,23,2,2 102.5,20.2,107.6,15,.7,1.6 107.8,15,108.4,12,.7,1.5 98.1,19.6,98.7,16,.45,1.5 98.9,15.4,99.2,11.6,.3,1 100.9,5.8,102,3.2,.4,1.4 101.4,17.6,101.2,15.6,.35,1
100.4,19,103.5,20.8,.9,1.5 102,33,102.5,28,1.2,3.9 104,34,111,33.7,.6,2.3 113.5,40,113,35.6,.7,1.4 108,26,115.5,25,1.1,1 116.5,28,118.9,26,.8,1.1 121.4,24.6,120.8,22.8,.27,2.9
128.7,38.3,128.7,36.4,.45,1.2 126.5,41,128.5,41.2,1,1.7 119,47,122,52,1.2,1.2 137.3,37,138.1,35.4,.6,2.4 140.7,40.5,139.7,37,.35,1.3 142.7,43.7,143,42.8,.6,1.6 131.1,32.9,130.9,32.2,.4,1.1
133,33.8,134.1,33.9,.3,1.2 120.9,18,121,16.3,.35,1.9 124.6,8.2,125.4,7,.7,1.4 116.5,6,113,1.2,.8,1.7 120.3,1,120,-3.5,.45,1.9 95.6,5.2,98.8,2.5,.45,1.9 98.8,2.5,101,-1.5,.4,1.8
101,-1.5,104.3,-5.2,.4,1.8 106.7,-6.8,114.2,-8,.3,1.8 115.2,-8.4,122.5,-8.6,.18,1.4 132.5,-3.3,138,-4,.8,3.2 138,-4,144.5,-6,.9,3.4 144.5,-6,149,-9.4,.7,3 145.5,-17,152,-29,1.1,.9
152,-29,147,-37,1.1,1.2 38.5,13,39.5,7,2.2,2.6 36.5,1,35,-9,1.8,1.9 42,19,45,14,.7,2.2 56.5,24,58.5,22.8,.35,1.4 47.3,-15,46.7,-23,.8,1.3 158,53,161,57,.9,1.8 128,64,140,62,2.2,1.6
59,52,60,66,.9,.8 135,45,138,49,1.1,1.1 76,19,77,13,2.5,.6 52,33,60,30,3.6,1.2 98,47,115,46,3.6,1.3`;

/** Dry land: longitude, latitude, half width, half height in degrees, strength. */
const DRY = [
  [10, 23, 28, 8, 1],
  [47, 23, 11, 9, 1],
  [59, 31, 9, 6, 0.9],
  [71.5, 27, 4, 3.4, 0.8],
  [82.5, 39, 7, 2.6, 1],
  [104, 42.5, 10, 3.6, 0.9],
  [60, 41, 9, 5, 0.85],
  [68, 47.5, 14, 4, 0.5],
  [86, 34.5, 10, 3, 0.7],
  [76.5, 17.5, 3.6, 4, 0.4],
  [128, -24.5, 14, 8.5, 1],
  [45, 7, 6, 7, 0.75],
  [21, -23, 7, 7, 0.8],
  [108, 37.5, 5, 2.6, 0.5],
];

/** Low pressure systems that wind the clouds up: longitude, latitude, radius in km, turns. */
const LOWS = [
  [151, 46, 1000, 1.15],
  [121, 56, 800, 0.9],
  [84, 60, 900, 0.9],
  [176, 38, 900, 1],
  [138, 33, 420, 0.45],
  [63, -45, 1000, 1.15],
  [94, -51, 1100, 1.2],
  [124, -46, 900, 1],
  [152, -51, 1000, 1.1],
  [36, -50, 1000, 1],
  [88.5, 8.5, 380, 0.7],
  [69, -13.5, 430, 1.5],
  [160, 9, 420, 0.7],
  [112, -38, 600, 0.6],
];
/** The typhoon east of the Philippines, seen in moonlight. */
const STORM = { lon: 131.5, lat: 17.5, radius: 420 };

/** More or less cloud than the climate rule gives: longitude, latitude, half width, half height, amount. */
const COVER = [
  [101, 16.5, 7, 6, -0.75],
  [79, 21, 9, 8, -0.55],
  [106, 25, 7, 5, -0.12],
  [117, 34, 8, 6, -0.35],
  [139, 36, 5, 4, -0.35],
  [112, 0, 17, 7, 0.32],
  [128, 6, 9, 7, 0.22],
  [104, 6.5, 4, 3, -0.2],
  [98, -24, 13, 8, 0.4],
  [54, 22, 14, 9, -0.6],
  [130, -23, 14, 8, -0.5],
  [110, -6.8, 8, 2, -0.3],
  [62, -3, 10, 7, 0.25],
  [90, 33, 10, 4, -0.15],
  [121, 24, 4, 4, -0.2],
  [70, 8, 8, 6, 0.12],
];

const LAND_VS = `layout(location=0) in vec2 at; uniform vec3 uRect; uniform vec2 uShift;
void main(){ gl_Position=vec4((at-uRect.xy)/uRect.z+uShift,0,1); }`;

const RANGE_VS = `layout(location=0) in vec4 line; layout(location=1) in vec2 size; uniform vec3 uRect; out vec2 q; flat out vec4 seg; flat out vec2 dim;
void main(){ vec2 d=normalize(line.zw-line.xy+1e-3), n=vec2(-d.y,d.x), k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; float r=size.x*2.4;
  q=mix(line.xy,line.zw,k.x*.5+.5)+d*k.x*r+n*k.y*r; seg=line; dim=size; gl_Position=vec4((q-uRect.xy)/uRect.z,0,1); }`;
const RANGE_FS = `in vec2 q; flat in vec4 seg; flat in vec2 dim; out vec4 o;
void main(){ vec2 a=q-seg.xy, b=seg.zw-seg.xy; float d=length(a-b*clamp(dot(a,b)/dot(b,b),0.,1.))/dim.x; o=vec4(dim.y*exp(-d*d)); }`;

/** Open water: deep blue, turquoise over warm shallows. `shore` = how much land there is around it. */
export const SEA = `
vec3 water(float shore,float lat,float blot){
  vec3 c=mix(vec3(.0075,.019,.045),vec3(.012,.036,.055),smoothstep(0.,1.,shore));
  return mix(c,vec3(.02,.075,.082),smoothstep(38.,20.,abs(lat))*smoothstep(.35,1.3,shore+blot*.7)*.6);
}`;

const GROUND_FS = `${MAP}${NOISE}${SEA}
in vec2 uv; layout(location=0) out vec4 o; layout(location=1) out vec4 slope;
uniform vec3 uRect; uniform mat3 uGeo; uniform sampler2D uLand, uRange; uniform vec4 uDry[${DRY.length}]; uniform float uDryK[${DRY.length}], uTexel;
float height(vec2 q,float env,float land){
  float hills=.12+.1*noise(q/330.).x;
  float r=ridged(q/210.+noise(q/140.)*.35,OCT,.52);
  return land*(env*(.42+.62*r)+hills*(.3+.7*r));
}
void main(){
  vec2 q=uRect.xy+(uv*2.-1.)*uRect.z;
  vec3 g=uGeo*fromMap(q); float lat=degrees(asin(clamp(g.z,-1.,1.)));
  // The drawn outline has a corner every ten to fifty kilometres; bays and capes in between come from noise.
  float land=texture(uLand,uv+fbm(q/48.,6,.62)*11./(2.*uRect.z)).r;
  vec2 e=vec2(uTexel*1.5,0), t=e/(2.*uRect.z);
  float env=texture(uRange,uv).r, h=height(q,env,land);
  float hx=height(q+e.xy,texture(uRange,uv+t.xy).r,land)-h, hy=height(q+e.yx,texture(uRange,uv+t.yx).r,land)-h;
  float dry=0.;
  for(int i=0;i<${DRY.length};i++){ vec2 d=(q-uDry[i].xy)/uDry[i].zw; dry=max(dry,uDryK[i]*exp(-dot(d,d))); }
  vec2 n=fbm(q/420.,6,.6), m=fbm(q/60.,4,.6);
  dry=clamp(max(dry*1.25+n.x*.45-.06,.75*smoothstep(2.2,3.8,env)),0.,1.);
  float cold=smoothstep(42.,66.,abs(lat)+n.y*7.), wet=smoothstep(24.,8.,abs(lat));
  vec3 green=mix(vec3(.075,.083,.036),vec3(.022,.045,.017),clamp(wet+env*.35+m.x*.5,0.,1.));
  green=mix(green,vec3(.034,.045,.03),cold);
  vec3 sand=mix(vec3(.37,.275,.175),vec3(.29,.145,.075),smoothstep(-8.,-16.,lat));
  sand=mix(sand,vec3(.17,.125,.085),clamp(env*.3+m.y*.9,0.,.75));
  vec3 c=mix(green,vec3(.155,.13,.075),smoothstep(.12,.45,dry)); c=mix(c,sand,smoothstep(.4,.85,dry));
  c*=1.+.5*m.x+.25*n.y;
  // Snow line: high in the tropics, low in the north, broken by the slopes.
  float line=mix(5.6,.2,smoothstep(24.,63.,lat+n.x*5.)), snow=smoothstep(line-.35,line+.5,h+m.x*.4)*step(0.,lat);
  c=mix(c,vec3(.62,.66,.7),snow*.92);
  float shore=textureLod(uLand,uv,4.5).r+textureLod(uLand,uv,6.).r*.7;
  o=vec4(mix(water(shore,lat,n.x),c,land),land);
  slope=vec4(0,0,.5+.5*clamp(vec2(hx,hy)/(uTexel*1.5)*mix(26.,9.,smoothstep(1.5,5.,uTexel)),-1.,1.));
}`;

/** Where each parcel of air came from: short trip in xy, long trip in zw, kilometres. */
const FLOW_FS = `${MAP}${NOISE}
in vec2 uv; out vec4 o; uniform vec3 uRect; uniform mat3 uGeo; uniform vec4 uLow[${LOWS.length}];
vec2 wind(vec2 q){
  vec3 g=uGeo*fromMap(q); float lat=degrees(asin(clamp(g.z,-1.,1.)));
  vec3 east=normalize(vec3(-g.y,g.x,0))*uGeo; vec2 e=normalize(east.xy-q/R*.25*east.z);
  float a=abs(lat), jet=exp(-pow((a-41.)/9.,2.))*1.5+exp(-pow((a-58.)/8.,2.))*.7-exp(-pow((a-13.)/11.,2.))*.62;
  vec2 w=noise(q/900.+3.), n=noise(q/900.+vec2(3.01,3)), s=noise(q/900.+vec2(3,3.01));
  vec2 v=e*jet*30.+vec2(s.x-w.x,w.x-n.x)*100.*9.;
  for(int i=0;i<${LOWS.length};i++){
    vec2 d=q-uLow[i].xy; float r=length(d)/uLow[i].z;
    v+=vec2(-d.y,d.x)*uLow[i].w*exp(-r*1.35)*.115;
  }
  return v;
}
void main(){
  vec2 q=uRect.xy+(uv*2.-1.)*uRect.z, p=q; o=vec4(0);
  for(int i=0;i<56;i++){ vec2 k=wind(p); p-=wind(p-k*.5); if(i==13) o.xy=p-q; }
  o.zw=p-q;
}`;

const SKY_FS = `${MAP}${NOISE}
in vec2 uv; out vec4 o; uniform vec3 uRect, uStorm; uniform mat3 uGeo; uniform sampler2D uFlow, uSlope, uRange, uLand; uniform float uFlowHalf;
uniform vec4 uCover[${COVER.length}]; uniform float uCoverK[${COVER.length}];
vec4 flow(vec2 q){ return texture(uFlow,q/(2.*uFlowHalf)+.5); }
void main(){
  vec2 q=uRect.xy+(uv*2.-1.)*uRect.z;
  vec3 g=uGeo*fromMap(q); float lat=degrees(asin(clamp(g.z,-1.,1.))), a=abs(lat);
  vec4 d=flow(q); vec2 s=q+d.xy, l=q+d.zw;
  float slat=degrees(asin(clamp((uGeo*fromMap(l)).z,-1.,1.)));

  // How much cloud the climate allows here: the rain belt, clear subtropics, the stormy westerlies.
  float want=.2*exp(-pow((lat+1.)/9.,2.))-.3*exp(-pow((a-24.)/8.,2.))+.3*smoothstep(33.,50.,a+3.);
  want+=.55*(smoothstep(34.,56.,abs(slat))-smoothstep(36.,54.,a))*smoothstep(28.,40.,a);
  for(int i=0;i<${COVER.length};i++){ vec2 e=(q-uCover[i].xy)/uCover[i].zw; want+=uCoverK[i]*exp(-dot(e,e)); }

  vec2 big=fbm(l/1500.,4,.55), mid=fbm(s/360.+big*.6,6,.56), fine=fbm(q/46.+mid*.7,6,.58);
  float tropic=smoothstep(30.,14.,a);
  // Bands and shields of the higher latitudes: smooth on one side, torn on the other.
  float band=want+big.x*1.05+mid.x*.62+fine.x*.16-.1;
  // Rain clusters of the tropics: few, tall, with small ones around them.
  float puff=1.-cells(s/150.+mid*.45).x, pop=1.-cells(q/27.+fine*.35).x;
  float herd=want*1.1+big.y*.95+mid.y*.35;
  float heap=puff*.62+herd*.95+mid.x*.45, tower=smoothstep(.4,1.15,heap+fine.x*.42);
  float small=smoothstep(.52,.95,pop*.8+fine.y*.5)*smoothstep(-.12,.35,herd+mid.x*.25)*.55;
  float cloud=mix(smoothstep(.0,.85,band),max(tower,small),tropic);
  // Honeycomb decks over cool water and cold air behind the fronts.
  float cell=cells(q/34.+fine*.3+mid*.5).y-cells(q/34.+fine*.3+mid*.5).x;
  float deck=smoothstep(.1,.42,want+big.x*.7+mid.y*.3)*smoothstep(.02,.34,cell)*.62;
  cloud=max(cloud,deck*smoothstep(16.,26.,a)*smoothstep(58.,44.,a)*.8*(1.-textureLod(uLand,uv,3.).r));

  // The typhoon: rain bands on a logarithmic spiral, a clear eye, thin outflow.
  vec2 e=q-uStorm.xy; float r=length(e)/uStorm.z, th=atan(e.y,e.x);
  if(r<3.4){
    float lr=log(r+.02), sp=th-lr*1.75;
    vec2 k=vec2(cos(sp),sin(sp));
    vec2 n=fbm(k*(1.1+.5*r)+vec2(lr*2.2,5.),6,.6), f=fbm(q/60.+n*1.4,6,.6);
    float arms=.5+.5*cos(2.*sp+n.x*2.6);
    float wall=smoothstep(.05,.1,r+f.x*.012)*(1.-smoothstep(.55,1.15,r+n.y*.32));
    float rain=smoothstep(.42,1.,arms*.72+f.x*.62+.24-r*.13)*smoothstep(2.9,.7,r+n.x*.5);
    float body=max(wall*(.8+.35*f.x+.22*n.x),rain*.92);
    cloud=mix(cloud,body,smoothstep(3.2,1.7,r+n.y*.4));
    big.x=mix(big.x,.1,smoothstep(3.,1.5,r));
  }
  // Clouds lean on the windward slopes.
  float env=texture(uRange,uv).r; cloud=max(cloud,smoothstep(.62,1.2,env*.16+fine.x*.6+mid.x*.5+want*.7+.12)*.7);
  // A soft shoulder instead of a flat top: the thickest decks keep their relief.
  cloud=1.-exp(-1.5*cloud*(1.+.55*fine.x+.4*mid.y+.25*fine.y));

  // High ice cloud, combed by the wind.
  vec2 comb=fbm(l/vec2(520.)+big*.5,3,.5), hair=fbm(s/70.+comb*2.6,5,.62);
  float ice=smoothstep(.02,.75,comb.x*1.1+want*.45+hair.x*.55)*(.55+.45*hair.y);
  // The towers of the tropics flow out into wide, soft anvils.
  ice=max(ice,max(cloud*.35,tropic*smoothstep(.05,.85,heap+hair.x*.55)*(.75+.35*hair.y)));
  o=vec4(clamp(cloud,0.,1.),clamp(ice*.8,0.,1.),texture(uSlope,uv).ba);
}`;

/** Sunlight left after crossing the air: x = sine of the sun's height, y = root of the height above ground. */
const AIR_FS = `${MAP}${AIR}
in vec2 uv; out vec4 o;
void main(){
  float mu=uv.x*.85-.35, h=uv.y*uv.y*TOP, r=R+h, b=r*mu, c=(h-TOP)*(2.*R+h+TOP);
  float t=-b+sqrt(b*b-c), dt=t/48.; vec3 sum=vec3(0);
  for(int i=0;i<48;i++){ float s=(float(i)+.5)*dt; sum+=density(max(0.,sqrt(r*r+s*s+2.*b*s)-R))*dt; }
  // The ground hides the sun; its edge is soft because the sun is a disc and the air bends light.
  float low=b<0.?sqrt(max(0.,r*r-b*b))-R:TOP;
  o=vec4(exp(-extinct(sum))*smoothstep(-9.,9.,low),1);
}`;

const rows = (text: string) =>
  text
    .trim()
    .split(/\s+/)
    .map((r) => r.split(",").map(Number));
const KM = 111.2;

/** Coast polygons as one triangle list for the even-odd fill, roughened down to `detail` kilometres near home. */
function coastTriangles(detail: number): Float32Array {
  const rnd = random(3);
  const out: number[] = [];
  for (const ring of coastRings()) {
    const line: Vec2[] = [];
    const corners = ring.map(([lon, lat]) => toMap(lon, lat));
    const split = (a: Vec2, b: Vec2) => {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const far = Math.hypot(a[0], a[1]);
      if (far > 11000 || d < (far < 2600 ? detail : detail * 3)) return void line.push(a);
      const k = (rnd() + rnd() - 1) * 0.3;
      const m: Vec2 = [
        (a[0] + b[0]) / 2 - (b[1] - a[1]) * k,
        (a[1] + b[1]) / 2 + (b[0] - a[0]) * k,
      ];
      split(a, m);
      split(m, b);
    };
    corners.forEach((a, i) => split(a, corners[(i + 1) % corners.length]!));
    for (let i = 1; i < line.length - 1; i++) out.push(...line[0]!, ...line[i]!, ...line[i + 1]!);
  }
  return new Float32Array(out);
}

/**
 * Bakes the planet in small steps; every `yield` is a good place to let a frame through.
 * `size` is the edge of the largest map in pixels.
 */
export function* bakeWorld(
  g: Gl,
  size: number,
  wait: (p: Program) => Generator<void>,
): Generator<void, World> {
  const { gl } = g;
  const rnd = random(1);
  const noise = g.texture("rgba8", 256, 256, {
    data: Uint8Array.from({ length: 256 * 256 * 4 }, () => rnd() * 256),
    repeat: true,
    nearest: true,
  });
  const programs = {
    land: g.program(LAND_VS, `out vec4 o; void main(){ o=vec4(0); }`),
    fill: g.program(SCREEN_VS, `out vec4 o; void main(){ o=vec4(.25); }`),
    range: g.program(RANGE_VS, RANGE_FS),
    air: g.program(SCREEN_VS, AIR_FS),
    ground: g.program(SCREEN_VS, GROUND_FS.replace("OCT", "8")),
    flow: g.program(SCREEN_VS, FLOW_FS),
    sky: g.program(SCREEN_VS, SKY_FS),
  };

  const air = g.texture("rgba16f", 256, 64);
  yield* wait(programs.air);
  g.bind(g.target(air));
  programs.air.use();
  g.screen();
  yield;

  const triangles = coastTriangles(5200 / size);
  const coast = g.buffer(triangles, [2]);
  const ranges = rows(RANGES);
  const rangeData = new Float32Array(
    ranges.flatMap(([a, b, c, d, w, h]) => [...toMap(a!, b!), ...toMap(c!, d!), w! * KM, h!]),
  );
  const rangeVao = g.buffer(rangeData, [4, 2], 1);
  yield;

  const box = ([lon, lat, w, h]: number[]) => [...toMap(lon!, lat!), w! * KM, h! * KM];
  const flowHalf = 9010;
  const flow = g.texture("rgba16f", size / 4, size / 4);
  yield* wait(programs.flow);
  g.bind(g.target(flow));
  programs.flow.use({
    uRnd: noise,
    uGeo: GEO,
    uRect: [0, 0, flowHalf],
    uLow: LOWS.flatMap(([lon, lat, r, turns]) => [
      ...toMap(lon!, lat!),
      r!,
      turns! * Math.sign(lat!),
    ]),
  });
  g.screen();
  yield;

  function* patch(at: Vec2, half: number, edge: number): Generator<void, Patch> {
    const rect = [...at, half];
    // Land: flip the stencil under every fan of triangles; four shifted passes give a smooth edge.
    const land = g.texture("r8", edge, edge, { mips: true });
    const landTarget = g.target(land, true);
    yield* wait(programs.land);
    yield* wait(programs.fill);
    gl.clearColor(0, 0, 0, 0);
    gl.enable(gl.STENCIL_TEST);
    for (let i = 0; i < 4; i++) {
      g.bind(landTarget);
      gl.clear(i ? gl.STENCIL_BUFFER_BIT : gl.STENCIL_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
      gl.colorMask(false, false, false, false);
      gl.stencilFunc(gl.ALWAYS, 0, 1);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.INVERT);
      programs.land.use({ uRect: rect, uShift: [((i & 1) - 0.5) / edge, ((i >> 1) - 0.5) / edge] });
      gl.bindVertexArray(coast);
      gl.drawArrays(gl.TRIANGLES, 0, triangles.length / 2);
      gl.colorMask(true, true, true, true);
      gl.stencilFunc(gl.NOTEQUAL, 0, 1);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      programs.fill.use();
      g.screen();
      gl.disable(gl.BLEND);
    }
    gl.disable(gl.STENCIL_TEST);
    g.mips(land);
    yield;

    const range = g.texture("r16f", 1024, 1024);
    yield* wait(programs.range);
    g.bind(g.target(range));
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX);
    programs.range.use({ uRect: rect });
    gl.bindVertexArray(rangeVao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ranges.length);
    gl.blendEquation(gl.FUNC_ADD);
    gl.disable(gl.BLEND);

    const ground = g.texture("srgb8", edge, edge, { mips: true });
    const slope = g.texture("rgba8", edge, edge);
    const both = g.target(ground);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, slope.tex, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    yield* wait(programs.ground);
    const uniforms = { uRnd: noise, uGeo: GEO, uRect: rect };
    yield* g.tiles(edge, () => {
      g.bind(both);
      programs.ground.use({
        ...uniforms,
        uLand: land,
        uRange: range,
        uTexel: (2 * half) / edge,
        uDry: DRY.flatMap(box),
        uDryK: DRY.map((d) => d[4]!),
      });
    });
    g.mips(ground);
    yield;

    const sky = g.texture("rgba8", edge, edge, { mips: true });
    const skyTarget = g.target(sky);
    yield* wait(programs.sky);
    yield* g.tiles(edge, () => {
      g.bind(skyTarget);
      programs.sky.use({
        ...uniforms,
        uFlow: flow,
        uFlowHalf: flowHalf,
        uSlope: slope,
        uRange: range,
        uLand: land,
        uStorm: [...toMap(STORM.lon, STORM.lat), STORM.radius],
        uCover: COVER.flatMap(box),
        uCoverK: COVER.map((d) => d[4]!),
      });
    });
    g.mips(sky);
    gl.deleteTexture(slope.tex);
    gl.deleteTexture(range.tex);
    gl.deleteTexture(land.tex);
    if (landTarget.depth) gl.deleteRenderbuffer(landTarget.depth);
    return { at, half, ground, sky };
  }

  const far = yield* patch([0, 0], 9010, size);
  const near = yield* patch([60, -380], 2300, size);
  gl.deleteTexture(flow.tex);
  return { noise, air, far, near };
}

/** Light of the air itself at night, by height above ground in 2 km steps: the green line and a paler veil below it. */
export function airglow(): Float32Array {
  const layers: [height: number, width: number, rgb: [number, number, number]][] = [
    [96, 3, [0.42, 1, 0.5]],
    [88, 8, [0.16, 0.24, 0.16]],
  ];
  const out = new Float32Array(256 * 4);
  for (let i = 0; i < 256; i++) {
    const low = i * 2;
    for (let s = 0; s < 1600; s += 10) {
      const h = Math.hypot(R + low, s) - R;
      for (const [at, width, rgb] of layers) {
        const e = Math.exp(-(((h - at) / width) ** 2));
        rgb.forEach((c, k) => (out[i * 4 + k]! += (c * e) / 60));
      }
    }
  }
  return out;
}
