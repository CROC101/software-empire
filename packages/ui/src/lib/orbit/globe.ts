/* eslint-disable @typescript-eslint/no-non-null-assertion -- number arrays with a fixed layout: every index is in range by construction */
import { GEO, R, gauss, random, toMap } from "./geo";
import { SCREEN_VS, type Gl, type Texture, type Uniform } from "./gl";
import { AIR, CITY, MAP, NOISE, SCATTER, SPOT_FS, VIEW } from "./glsl";
import type { Weather } from "./weather";

/** The planet from 9000 down to about 60 km: NASA's photographs, weather, air, and the lights of the night. */

/** Four cuts of the photographs: west, north, width, height in degrees, pixels per degree. */
const SHEETS = {
  world: { box: [-180, 90, 360, 180], size: [5400, 2700], format: "srgb8" },
  asia: { box: [40, 60, 110, 95], size: [4125, 3562], format: "r8" },
  east: { box: [90, 60, 60, 60], size: [3600, 3600], format: "srgb8" },
  home: { box: [90, 27, 22, 26], size: [5280, 6240], format: "srgb8" },
} as const;

/** The Chao Phraya from Pathum Thani to its mouth, a dark line through the lights of Bangkok. */
const CHAO = [
  [100.53, 14.02],
  [100.5, 13.915],
  [100.49, 13.845],
  [100.513, 13.812],
  [100.503, 13.781],
  [100.489, 13.744],
  [100.513, 13.73],
  [100.513, 13.718],
  [100.492, 13.701],
  [100.515, 13.681],
  [100.54, 13.685],
  [100.575, 13.7],
  [100.59, 13.672],
  [100.545, 13.655],
  [100.55, 13.63],
  [100.595, 13.595],
  [100.585, 13.52],
] as const;
/** The main roads of Bangkok and its coast: outer and middle ring, then the ways out of the town. */
const BANGKOK_ROADS = [
  "100.63,14.06 100.69,13.98 100.7,13.85 100.69,13.74 100.7,13.66 100.62,13.6 100.53,13.6 100.43,13.64 100.405,13.72 100.41,13.83 100.42,13.93 100.52,14.02 100.63,14.06",
  "100.54,13.83 100.575,13.8 100.565,13.75 100.56,13.72 100.52,13.69 100.485,13.7 100.475,13.73 100.48,13.77 100.505,13.805 100.54,13.83",
  "100.535,13.765 100.555,13.815 100.57,13.86 100.6,13.92 100.615,13.99 100.62,14.06 100.6,14.2 100.66,14.35 100.91,14.53",
  "100.54,13.745 100.565,13.735 100.585,13.715 100.605,13.68 100.605,13.65 100.595,13.6 100.64,13.55 100.75,13.52 100.9,13.5 100.97,13.4 100.985,13.36 100.93,13.28 100.92,13.17 100.88,12.93",
  "100.605,13.668 100.68,13.65 100.78,13.6 100.9,13.56 100.985,13.47 100.985,13.36",
  "100.6,13.745 100.7,13.735 100.8,13.72 100.9,13.65 101,13.5 101.03,13.35 101,13.1",
  "100.48,13.735 100.41,13.71 100.32,13.705 100.2,13.75 100.06,13.82 99.85,13.8 99.82,13.54",
  "100.475,13.69 100.42,13.65 100.28,13.55 100.1,13.43 100,13.4 99.94,13.25 99.95,13.1",
  "100.49,13.77 100.41,13.785 100.3,13.79 100.2,13.8 100.06,13.82",
  "100.595,13.875 100.65,13.86 100.73,13.815 100.85,13.8 101.07,13.69 100.99,13.55",
  "100.615,13.985 100.75,14 100.95,14.1 101.2,14.2",
  "100.36,13.875 100.47,13.86 100.52,13.87 100.57,13.885",
  "100.42,13.86 100.35,14 100.25,14.25 100.12,14.47",
  "100.565,13.81 100.61,13.79 100.645,13.765 100.64,13.72 100.64,13.66 100.6,13.62",
  "100.515,13.735 100.55,13.72 100.585,13.71",
].map((road) =>
  road.split(" ").map((p) => {
    const [lon, lat] = p.split(",").map(Number) as [number, number];
    return toMap(lon, lat);
  }),
);
/** Half width of the map of these roads in kilometres, and its pixels. */
const [REACH, DOTS] = [95, 2048];

/** Lamps along the main roads, and along the smaller ones that leave them left and right and branch again. */
function bangkok() {
  const [cx, cy] = toMap(100.52, 13.75);
  const rnd = random(23);
  const sum = new Float32Array(DOTS * DOTS);
  const dot = (x: number, y: number, k: number) => {
    const [u, v] = [x - cx, y - cy].map((d) => ((d / REACH + 1) / 2) * DOTS - 0.5) as [
      number,
      number,
    ];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    if (i < 0 || j < 0 || i > DOTS - 2 || j > DOTS - 2) return;
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ] as const)
      sum[(j + b) * DOTS + i + a]! += k * (a ? u - i : 1 - u + i) * (b ? v - j : 1 - v + j);
  };
  const walk = (x: number, y: number, turn: number, long: number, k: number, depth: number) => {
    let bright = k * (0.4 + 1.2 * rnd());
    for (let s = 0; s < long; s += 0.09) {
      turn += (rnd() - 0.5) * 0.09;
      x += Math.cos(turn) * 0.09;
      y += Math.sin(turn) * 0.09;
      if (rnd() < 0.05) bright = k * (0.4 + 1.2 * rnd());
      dot(x, y, bright);
      if (depth && rnd() < 0.09) sprout(x, y, turn, long * 0.45, k * 0.62, depth - 1);
    }
  };
  const sprout = (x: number, y: number, turn: number, long: number, k: number, depth: number) => {
    const side = rnd() < 0.5 ? -1 : 1;
    walk(x, y, turn + side * (Math.PI / 2 + (rnd() - 0.5) * 0.5), long * (0.4 + rnd()), k, depth);
  };
  for (const road of BANGKOK_ROADS)
    road.slice(1).forEach((b, i) => {
      const a = road[i]!;
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (let s = 0; s < long; s += 0.09) {
        const [x, y] = [a[0] + ((b[0] - a[0]) * s) / long, a[1] + ((b[1] - a[1]) * s) / long];
        const near = Math.exp(-Math.hypot(x - cx, y - cy) / 26);
        dot(x, y, (0.35 + 0.65 * near) * (0.6 + 0.8 * rnd()));
        if (rnd() < 0.03 + 0.09 * near) sprout(x, y, turn, 1.5 + 4 * near, 0.1 + 0.3 * near, 2);
      }
    });
  return Uint8Array.from(sum, (v) => Math.min(255, v * 110));
}
const glslMap = ([lon, lat]: readonly [number, number]) =>
  `vec2(${toMap(lon, lat)
    .map((v) => v.toFixed(2))
    .join()})`;

const PLANET_FS = `${MAP}${NOISE}${CITY}${AIR}${VIEW}${SCATTER}
in vec2 uv; out vec4 o;
uniform mat3 uGeo; uniform sampler2D uWorld,uAsia,uEast,uHome,uFar,uNear,uGlow,uBangkok; uniform vec4 uAsiaR,uEastR,uHomeR;
uniform vec3 uFarAt,uNearAt; uniform float uPx,uLamp,uHomeLon; const vec2 BANGKOK=${glslMap([100.52, 13.75])}, CHAO[17]=vec2[](${CHAO.map(glslMap).join()});
float river(vec2 q){
  float d=99.; if(length(q-BANGKOK)<40.) for(int i=0;i<16;i++){ vec2 a=CHAO[i], b=CHAO[i+1]-a, p=q-a; d=min(d,length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.))); }
  return d;
}
vec4 clouds(vec2 q){
  vec2 e=abs(q-uNearAt.xy)/uNearAt.z;
  vec4 s=mix(texture(uFar,(q-uFarAt.xy)/(2.*uFarAt.z)+.5),texture(uNear,(q-uNearAt.xy)/(2.*uNearAt.z)+.5),smoothstep(.99,.8,max(e.x,e.y)));
  if(uH>3500.) return s;
  // Heaps of a fair day, too small for the weather map. The places that the film looks at stay clear.
  vec2 k=noise(q/520.+3.), p=fbm(q/41.+.5*noise(q/130.),6,.55); float clear=smoothstep(45.,130.,length(q))*smoothstep(110.,260.,length(q-BANGKOK));
  s.r=max(s.r,smoothstep(.2,.75,p.x*1.25+1.1*k.x-.3)*.8*clear*smoothstep(3500.,1900.,uH)); return s;
}
vec2 seat(vec2 ll,vec4 r){ return vec2(ll.x-r.x,r.y-ll.y)/r.zw; }
float inside(vec2 a,float edge){ vec2 e=min(a,1.-a); return smoothstep(0.,edge,min(e.x,e.y)); }
float spark(vec3 n,vec3 D,vec3 L,float rough){
  vec3 h=normalize(L-D); float a=rough*rough, x=max(dot(n,h),0.), d=x*x*(a*a-1.)+1., f=.02+.98*pow(1.-max(dot(h,L),0.),5.);
  return f*a*a/(d*d)*.25*smoothstep(-.02,.06,dot(n,L));
}
void main(){
  vec3 D=viewRay(uv);
  float b=(R+uH)*dot(uUp,D), c0=uH*(2.*R+uH), cT=(uH-TOP)*(2.*R+uH+TOP), dT=b*b-cT, d0=b*b-c0;
  bool hit=d0>0.&&b<0.;
  float tangent=uH>TOP||b<0.?sqrt(max(0.,(R+uH)*(R+uH)-b*b))-R:uH, dusk=dot(normalize(uUp*(R+uH)-D*b),uSun);
  vec3 veil=texture(uGlow,vec2((max(tangent,0.)*.5+.5)/256.,.5)).rgb*(hit?.04:.2)*(1.-smoothstep(-.3,-.02,dusk));
  // The place on the ground first, for every pixel, so that the photographs know their size on the screen.
  float t1=hit?c0/(-b+sqrt(d0)):max(-b,0.); vec3 P=uCam+D*t1, n=normalize(P+vec3(0,0,R)), g=uGeo*n;
  vec2 q=P.xy*inversesqrt(max(1.+.5*P.z/R,.01)), ll=vec2(uHomeLon+degrees(atan(g.y,g.x)),degrees(asin(clamp(g.z,-1.,1.))));
  vec2 aw=seat(ll,vec4(-180,90,360,180)), aa=seat(ll,uAsiaR), ae=seat(ll,uEastR), ah=seat(ll,uHomeR);
  vec4 cw=texture(uWorld,aw), ce=texture(uEast,ae), ch=texture(uHome,ah); float la=texture(uAsia,aa).r;
  if(!hit){
    // The Milky Way, as faint as a camera set for city lights would catch it.
    const vec3 POLE=normalize(vec3(.35,.75,-.55)), AXIS=normalize(cross(POLE,vec3(0,0,1)));
    float off=dot(D,POLE), along=dot(D,AXIS), dust; vec2 m=fbm(vec2(off*7.,along*5.)+dot(D,cross(POLE,AXIS))*3.,6,.6);
    dust=smoothstep(-.1,.5,m.x+.35-abs(off+m.y*.05)*3.2); veil+=vec3(.0052,.0055,.0068)*exp(-off*off*26.)*(1.+1.3*m.y)*(1.-.75*dust);
  }
  if(!hit&&uH<6.) veil*=1.-uPaint;
  if(dT<0.||(b>0.&&uH>TOP)){ o=vec4(veil,1); return; }
  float sq=sqrt(dT), t0=uH>TOP?cT/(-b+sq):0.; if(!hit) t1=-b+sq;
  vec3 base=vec3(0);
  if(hit){
    float mv=max(-dot(n,D),.03), foot=t1*uPx/mv, mu=dot(n,uSun), mm=dot(n,uMoon);
    vec3 X=normalize(vec3(1,0,0)-n*n.x-vec3(0,0,1)*q.x*.25/R), Y=normalize(cross(n,X));
    vec2 lean=vec2(dot(D,X),dot(D,Y))/mv, qc=q-lean*6.*smoothstep(8.,20.,uH);
    float we=inside(ae,.03), wh=inside(ah,.05); vec4 c=mix(mix(cw,ce,we),ch,wh);
    c.a=mix(mix(mix(cw.a,la,inside(aa,.03)),ce.a,we),ch.a,wh);
    // The photograph of the ground is dark and a little grey: a camera above the haze sees more colour.
    vec3 col=pow(c.rgb,vec3(.92))*1.55; float grey=dot(col,vec3(.3,.5,.2)); col=max(mix(vec3(grey),col,1.1),0.);
    float water=max(smoothstep(.0,.012,c.b-c.r*1.15)*smoothstep(.16,.05,grey),smoothstep(1.45,2.,c.b/max(c.r,.004)));
    // Sea is darker and greyer than the photograph, dry land less orange; towns, which it hardly shows, are where the night is bright.
    col=mix(mix(vec3(grey),col,.72)*vec3(.93,1.03,.92),mix(vec3(grey),col,.5)*vec3(.5,.6,.62),water); float near1=textureLod(uAsia,aa,1.6).r, wide1=textureLod(uAsia,aa,3.6).r;
    float town=smoothstep(.45,1.,textureLod(uAsia,aa,.8).r)*(1.-water); col=mix(col,vec3(.21,.195,.18)*(1.+.5*noise(q/2.1).x*smoothstep(1.4,.5,foot)),town*.6);
    float fine=smoothstep(3.,.4,foot); vec2 k=vec2(0);
    if(fine>0.){ k=fbm(q/5.,7,.62)*fine; col*=1.+(1.-water)*(k.x*.6+.25*k.y); }

    vec3 sun=sunAt(.05,mu), dome=SUN*vec3(.03,.055,.1)*smoothstep(-.16,.22,mu)*mix(1.,uFill,smoothstep(3000.,1200.,uH)*smoothstep(.2,-.02,mu)), moon=lightAt(.05,mm)*MOON*uMoonK;
    // The camera is wide open at night, so bright and dark ground lie closer together than by day.
    base=col*(sun*max(mu,0.)+dome)+mix(sqrt(col)*.8,vec3(.05,.062,.075),water)*moon*(.86*max(mm,0.)+.14);
    vec2 wind=noise(q/310.); wind+=.5*noise(q/95.+wind); float rough=.38+.11*wind.x;
    base+=water*(sun*(.62+.3*wind.y)*spark(n,D,uSun,rough)+moon*(.2+.16*wind.y)*spark(n,D,uMoon,rough));

    if(uLamp>0.){
      float wet=river(q), thin1=max(.2,.45*foot); wet=1.-min(1.,.6/thin1)*exp(-.5*wet*wet/(thin1*thin1));
      vec2 k=q-BANGKOK; float r2=dot(k,k), here=smoothstep(92.,60.,length(k));
      vec3 net=vec3(texture(uBangkok,k/${String(2 * REACH)}.+.5).r,here,mix(1.,.16+.9*exp(-r2/160.)+.42*exp(-r2/1100.),here));
      // On the way down the photograph's light gives way to the lamps of the plan, without a flash.
      float down=mix(1.,.025+.975*smoothstep(60.,1500.,uH),smoothstep(70.,25.,length(q))); net.z*=down;
      base+=wet*city(q,c.a,near1,wide1,foot,net)*uLamp*smoothstep(.06,-.07,mu)*exp(-.12/max(mv,.06)+.12);
      // Light in the haze over the town.
      base+=vec3(1.,.6,.28)*uLamp*smoothstep(.06,-.07,mu)*(near1*near1*.05+wide1*wide1*.12)*mix(1.,.35,here)*down;
    }

    // Clouds: thickness gives the slope of their tops and their shadows on each other.
    vec4 s=clouds(qc); vec2 w=fbm(qc/9.+k*.4,6,.58)*fine; s.r=clamp(s.r+w.x*.6*smoothstep(.05,.35,s.r)*smoothstep(1.2,.6,s.r),0.,1.);
    float cl=s.r, ice=s.g;
    if(cl+ice>.004){
      float e=max(foot*1.4,uH<2600.?2.4:5.); vec2 dc=vec2(clouds(qc+vec2(e,0)).r,clouds(qc+vec2(0,e)).r)-clouds(qc).r; dc/=e;
      float f=e*6.; dc=dc*3.+(vec2(clouds(qc+vec2(f,0)).r-clouds(qc-vec2(f,0)).r,clouds(qc+vec2(0,f)).r-clouds(qc-vec2(0,f)).r)/f)*9.;
      // By day the light tells thick towers from thin sheets, so there the depth counts and not the cover.
      float day=smoothstep(-.02,.3,mu), depth=-log(max(1.-cl,.004))*(1.+day*(.45*noise(q/170.).x+.4*noise(q/61.+3.).y+.25*noise(q/23.+7.).x));
      dc*=mix(1.,.8/(1.12-cl),day);
      vec3 nc=normalize(n-(X*dc.x+Y*dc.y)); bool night=mu<-.12;
      vec2 to=night?vec2(dot(uMoon,X),dot(uMoon,Y)):vec2(dot(uSun,X),dot(uSun,Y));
      float len=length(to), reach=min(90.,6.*len/max((night?mm:mu)+.03,.05)); vec2 way=to/max(len,1e-4); float shade=0.;
      for(int i=1;i<=6;i++){ float x=(float(i)-.5+uJit*.5)/6.; shade+=.67*max(0.,clouds(qc+way*reach*x*x).r-cl*(night?1.:.55)-x*(night?.15:.35)); }
      float hush=night?exp(-3.*shade*smoothstep(-.12,-.2,mu)):1.; if(night) shade=0.;
      vec3 high=sunAt(9.,mu), up=lightAt(9.,mm)*MOON*uMoonK;
      vec3 cloud=high*(.1+.9*max(dot(nc,uSun),0.))*exp(-1.5*shade)+dome*1.5+up*(.07+1.05*pow(max(dot(nc,uMoon),0.),1.6)*hush);
      cloud+=vec3(1.,.62,.3)*uLamp*smoothstep(.06,-.07,mu)*(near1*near1*.05+wide1*wide1*.2);
      float a=1.-exp(-mix(cl*cl*6.5+cl*.7,depth*1.2,day)), thin=ice*.42*(1.-a);
      base=mix(base,cloud*mix(mix(.4,1.,cl),.16+1.5*depth/(depth+1.4),day),a);
      base=mix(base,(high*(.3+.5*max(mu,0.))+dome+up*.34*max(mm,0.))*.8,thin);
    }
  }
  // Like the grade of a real film: the lower the camera, the less of the blue veil stays.
  vec3 T, sum=air(D,b,c0,t0,t1,hit,24,T); float clear=max(mix(.2,1.,smoothstep(60.,700.,uH)),smoothstep(-.3,-.06,dot(uUp,D))); sum*=clear; T=mix(vec3(1),T,clear);
  o=vec4(painted(base*T+sum+veil,D),1);
}`;

const STAR_VS = `${VIEW}
layout(location=0) in vec3 dir; layout(location=1) in vec2 look; uniform vec2 uRes; out vec2 k; flat out vec3 tint;
void main(){
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vec3 v=dir*uView; float s=.5+.16*min(2.5,sqrt(look.x));
  gl_Position=v.z>-.05?vec4(2):vec4(v.xy/(uLens.xy*-v.z)+uLens.zw+c*s*7./uRes,0,1); k=c*3.5;
  float b=dot(uCam+vec3(0,0,${String(R)}.),dir), d=b*b-uH*(2.*${String(R)}.+uH); if(b<0.&&d>-9e5) gl_Position=vec4(2);
  tint=mix(vec3(1.,.8,.58),vec3(.72,.85,1.),look.y)*look.x/(s*s);
}`;

/** The green lamps of the squid boats; each keeps its energy, however far away it is. */
const BOAT_VS = `${MAP}${VIEW}
layout(location=0) in vec3 seat; uniform vec2 uRes; uniform float uFocal,uGain; out vec2 k; flat out vec3 tint;
void main(){
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; k=c*3.5; tint=vec3(0); gl_Position=vec4(2);
  float r2=dot(seat.xy,seat.xy)/(R*R); vec3 P=vec3(seat.xy*sqrt(1.-.25*r2),-.5*r2*R), n=vec3(P.xy/R,1.+P.z/R), V=P-uCam;
  float d=length(V), mv=-dot(n,V)/d; vec3 v=V*uView; if(mv<.02||v.z>0.||dot(n,uSun)>.012) return;
  float px=uFocal/d, s=.55, e=seat.z*uGain*px*px*smoothstep(.012,-.03,dot(n,uSun)); s*=pow(max(e/9.,1.),.36);
  gl_Position=vec4(v.xy/(uLens.xy*-v.z)+uLens.zw+c*s*7./uRes,0,1); tint=mix(vec3(.2,1.,.42),vec3(.6,1.,.8),step(.93,fract(seat.x*91.7)))*e/(6.283*s*s);
}`;

/** Fishing grounds: longitude, latitude, half width, half height in degrees, boats. */
const FLEETS = [
  [101.35, 10.6, 0.75, 1.15, 190],
  [101.9, 8.6, 0.8, 0.7, 100],
  [100.9, 12, 0.35, 0.4, 40],
  [103.2, 8.2, 0.9, 0.6, 80],
  [97.6, 13.6, 0.35, 0.9, 44],
  [97.4, 9.4, 0.45, 0.9, 40],
  [109.8, 11.2, 0.8, 1.2, 60],
];

/** Streams one raw file into a texture, row by row: the whole picture never lies in memory. */
async function load(g: Gl, url: string, w: number, h: number, format: "r8" | "srgb8") {
  const { gl } = g;
  const t = g.texture(format, w, h, { mips: true });
  const line = w * (format === "r8" ? 1 : 4);
  const body = (await fetch(url)).body;
  if (!body) throw new Error(`orbit: ${url} is missing`);
  const reader = body.getReader();
  const block = new Uint8Array(line * 64);
  let [filled, y] = [0, 0];
  const flush = () => {
    const rows = filled / line;
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.texSubImage2D(
      ...([gl.TEXTURE_2D, 0, 0, y, w, rows] as const),
      format === "r8" ? gl.RED : gl.RGBA,
      gl.UNSIGNED_BYTE,
      block,
    );
    y += rows;
    filled = 0;
  };
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    for (let i = 0; i < value.length;) {
      const n = Math.min(block.length - filled, value.length - i);
      block.set(value.subarray(i, i + n), filled);
      i += n;
      filled += n;
      if (filled === block.length) flush();
    }
  }
  if (filled) flush();
  if (y !== h) throw new Error(`orbit: ${url} has ${String(y)} rows, not ${String(h)}`);
  g.mips(t);
  return t;
}

export async function createGlobe(g: Gl, noise: Texture, weather: Weather, maps: string) {
  const { gl } = g;
  const sheet = (name: keyof typeof SHEETS) => {
    const { size, format } = SHEETS[name];
    return load(g, `${maps}/${name}.raw`, size[0], size[1], format);
  };
  const world = await sheet("world");
  const asia = await sheet("asia");
  const east = await sheet("east");
  const home = await sheet("home");

  const roads = g.texture("r8", DOTS, DOTS, { data: bangkok(), mips: true });
  g.mips(roads);

  const rnd = random(11);
  const stars = new Float32Array(
    Array.from({ length: 7000 }, () => {
      const z = rnd() * 2 - 1;
      const a = rnd() * 6.2831853;
      const r = Math.sqrt(1 - z * z);
      return [r * Math.cos(a), r * Math.sin(a), z, 0.02 * (rnd() + 0.004) ** -0.85, rnd()];
    }).flat(),
  );
  const boats = new Float32Array(
    FLEETS.flatMap(([lon, lat, w, h, n]) =>
      Array.from({ length: n! }, () => [
        ...toMap(lon! + gauss(rnd) * w! * 0.55, lat! + gauss(rnd) * h! * 0.55),
        0.5 + 1.2 * rnd() ** 3,
      ]),
    ).flat(),
  );
  const starVao = g.buffer(stars, [3, 2], 1);
  const boatVao = g.buffer(boats, [3], 1);
  const planet = g.program(SCREEN_VS, PLANET_FS);
  const star = g.program(STAR_VS, SPOT_FS);
  const boat = g.program(BOAT_VS, SPOT_FS);

  const draw = (view: Record<string, Uniform>, lamp: number, starlight: boolean) => {
    planet({
      ...view,
      uRnd: noise,
      uGeo: GEO,
      uHomeLon: 99.0045,
      uWorld: world,
      uAsia: asia,
      uEast: east,
      uHome: home,
      uAsiaR: SHEETS.asia.box,
      uEastR: SHEETS.east.box,
      uHomeR: SHEETS.home.box,
      uFar: weather.far,
      uNear: weather.near,
      uFarAt: weather.farAt,
      uNearAt: weather.nearAt,
      uGlow: weather.glow,
      uBangkok: roads,
      uAir: weather.air,
      uLamp: lamp,
    });
    g.screen();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    if (starlight) {
      star(view);
      gl.bindVertexArray(starVao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, stars.length / 5);
    }
    boat({ ...view, uGain: lamp * 2.2 });
    gl.bindVertexArray(boatVao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, boats.length / 3);
    gl.disable(gl.BLEND);
  };
  return { draw, home, homeBox: SHEETS.home.box };
}
