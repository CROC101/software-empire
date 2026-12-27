/* eslint-disable @typescript-eslint/no-non-null-assertion -- number arrays with a fixed layout: every index is in range by construction */
import { GEO, R, toMap } from "./geo";
import { SCREEN_VS, type Gl, type Texture } from "./gl";
import { AIR, MAP, NOISE } from "./glsl";

/** Weather for the globe: a map of cloud (red) and high ice (green) on the flat map, made once. */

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
in vec2 uv; out vec4 o; uniform vec3 uRect, uStorm; uniform mat3 uGeo; uniform sampler2D uFlow; uniform float uFlowHalf;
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
  cloud=max(cloud,deck*smoothstep(16.,26.,a)*smoothstep(58.,44.,a)*.6);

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
  // A soft shoulder instead of a flat top: the thickest decks keep their relief.
  cloud=1.-exp(-1.5*cloud*(1.+.55*fine.x+.4*mid.y+.25*fine.y));

  // High ice cloud, combed by the wind.
  vec2 comb=fbm(l/vec2(520.)+big*.5,3,.5), hair=fbm(s/70.+comb*2.6,5,.62);
  float ice=smoothstep(.02,.75,comb.x*1.1+want*.45+hair.x*.55)*(.55+.45*hair.y);
  // The towers of the tropics flow out into wide, soft anvils.
  ice=max(ice,max(cloud*.35,tropic*smoothstep(.05,.85,heap+hair.x*.55)*(.75+.35*hair.y)));
  o=vec4(clamp(cloud,0.,1.),clamp(ice*.8,0.,1.),0,1);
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

const KM = 111.2;

export interface Weather {
  air: Texture;
  glow: Texture;
  far: Texture;
  near: Texture;
  /** Middle and half width of the two cloud maps in map kilometres. */
  farAt: number[];
  nearAt: number[];
}

export function createWeather(g: Gl, noise: Texture): Weather {
  const { gl } = g;
  const air = g.texture("rgba16f", 256, 64);
  g.bind(g.target(air));
  g.program(SCREEN_VS, AIR_FS)();
  g.screen();

  const half = 9010;
  const flow = g.texture("rgba16f", 2048, 2048);
  const wind = g.program(SCREEN_VS, FLOW_FS);
  g.tiles(g.target(flow), () => {
    wind({
      uRnd: noise,
      uGeo: GEO,
      uRect: [0, 0, half],
      uLow: LOWS.flatMap(([lon, lat, r, turns]) => [
        ...toMap(lon!, lat!),
        r!,
        turns! * Math.sign(lat!),
      ]),
    });
  });

  const sky = g.program(SCREEN_VS, SKY_FS);
  const patch = (rect: number[]) => {
    const map = g.texture("rg8", 8192, 8192, { mips: true });
    g.tiles(g.target(map), () => {
      sky({
        uRnd: noise,
        uGeo: GEO,
        uRect: rect,
        uFlow: flow,
        uFlowHalf: half,
        uStorm: [...toMap(STORM.lon, STORM.lat), STORM.radius],
        uCover: COVER.flatMap(([lon, lat, w, h]) => [...toMap(lon!, lat!), w! * KM, h! * KM]),
        uCoverK: COVER.map((d) => d[4]!),
      });
    });
    g.mips(map);
    return map;
  };
  const [farAt, nearAt] = [
    [0, 0, half],
    [130, -700, 1500],
  ];
  const [far, near] = [patch(farAt), patch(nearAt)];
  gl.deleteTexture(flow.tex);
  const glow = g.texture("rgba16f", 256, 1, { data: airglow() });
  return { air, glow, far, near, farAt, nearAt };
}

/** Light of the air itself at night, by height above ground in 2 km steps: the green line and a paler veil below it. */
function airglow(): Float32Array {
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
