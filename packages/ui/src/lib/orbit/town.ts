/* eslint-disable @typescript-eslint/no-non-null-assertion -- number arrays with a fixed layout: every index is in range by construction */
import { gauss, random } from "./geo";
import type { Gl, Program, Uniform } from "./gl";
import { INK, NOISE } from "./glsl";
import { VIEW } from "./planet";
import { EYE_BACK, EYE_HEIGHT, FOCAL, HORIZON, PAINTED, PAINTED_TREES } from "./room";
import { bank, riverAt, type City } from "./city";

/** The river town as real geometry: houses, trees, the bridge and the sky lanterns, drawn in the hand of the room picture. */

/** Nearest visible distance in km; the depth buffer has no far end. */
export const NEAR = 0.0015;
const PROJECT = `
vec4 project(vec3 v,vec2 shift){ return vec4((v.xy/uLens.xy+shift*-v.z*2./uRes)+uLens.zw*-v.z,-v.z-${(2 * NEAR).toFixed(4)},-v.z); }`;

const HOUSE_VS = `${VIEW}
layout(location=0) in vec4 corner; layout(location=1) in vec3 face; layout(location=2) in vec4 box; layout(location=3) in vec4 dim; layout(location=4) in float id;
uniform vec2 uRes; uniform float uFlip,uFade; out vec3 P; out vec2 m; flat out vec3 f; flat out vec2 size; flat out vec4 own; flat out float stall; ${PROJECT}
void main(){
  stall=step(.0015,dim.y)*step(dim.y,.003); float hip=dim.w, part=face.z; vec3 p=vec3(corner.xy*box.zw,0);
  if(part>.5&&part<1.5){ p.x=corner.z>1.5?sign(corner.x)*box.z*(hip>.99?1.07:hip):p.x*1.07; p.y*=1.16; }
  if(part>1.5&&part<2.5) p.x=corner.z>1.5?corner.x*hip*box.z:p.x;
  p.z=corner.z<.5?0.:corner.z<1.5?dim.y:dim.y+dim.z; if(part>.5&&part<1.5&&corner.z<1.5) p.z-=dim.z*.16;
  if(part>2.5){ p=vec3(box.z*.45+corner.x*.00042,box.w*.35+corner.y*.00042,dim.y+dim.z*mix(.4,1.28,corner.z)); }
  if(part>1.5&&part<2.5&&hip<.99) part=1.;
  float c=cos(dim.x), s=sin(dim.x); P=vec3(box.xy+vec2(p.x*c-p.y*s,p.x*s+p.y*c),p.z);
  size=face.x<.5?vec2(box.z*2.,dim.y):face.x<1.5?vec2(box.w*2.,dim.y):face.x<2.5?vec2(box.z*2.,length(vec2(box.w,dim.z))):vec2(box.w*2.,dim.z);
  if(part>2.5) size=vec2(.00084,dim.z*.8);
  m=vec2(corner.w,face.y)*size; f=vec3(part,face.x,hip); own=vec4(id,fract(id*17.13),fract(id*91.7),fract(id*7.77));
  gl_Position=own.z>uFade||part>2.5&&(dim.y<.003||box.z<.0002)?vec4(2):project((vec3(P.xy,P.z*uFlip)-uCam)*uView,vec2(0));
}`;

/** Moonlight and lamplight on a surface: photographic from far above, painted from near. */
const LIT = `${INK}
uniform sampler2D uC1l,uAir; uniform vec3 uC1r; uniform float uStory;
vec3 lamplight(vec2 p){ return texture(uC1l,(p-uC1r.xy)/(2.*uC1r.z)+.5).rgb; }
vec3 lit(vec3 real,vec3 paint,vec3 N,float d,float up,vec2 at){
  float moon=max(dot(N,uMoon),0.); vec3 lamp=lamplight(at+N.xy*.0035)*exp(-up*120.);
  vec3 a=real*(vec3(.09,.14,.22)*(.6+2.2*moon)+lamp*5.)+textureLod(uC1l,(at-uC1r.xy)/(2.*uC1r.z)+.5,8.).rgb*.18;
  vec3 b=ink(mix(paint*(.72+.5*moon+.1*N.z),hazy(d),haze(d)))+ink(paint)*lamp*6.;
  return mix(a,b,uStory);
}`;

const HOUSE_FS = `${NOISE}${VIEW}${LIT}
in vec3 P; in vec2 m; flat in vec3 f; flat in vec2 size; flat in vec4 own; flat in float stall; out vec4 o; uniform float uPx;
void main(){
  vec3 V=P-uCam; float d=length(V), px=d*uPx; vec3 N=normalize(cross(dFdx(P),dFdy(P))); if(dot(N,V)>0.) N=-N; if(!(dot(N,N)>.5)) N=vec3(0,0,1);
  bool roof=f.x>.5&&f.x<1.5, pipe=f.x>2.5, end=f.y>2.5;
  vec3 real, paint; vec3 glow=vec3(0);
  if(roof){
    paint=mix(vec3(.4,.3,.315),vec3(.32,.3,.35),own.y); real=mix(vec3(.13,.07,.055),vec3(.09,.085,.09),own.y);
    float row=fract(m.y/.00052), col=fract(m.x/.00062+.5*step(.5,fract(m.y/.00104))), near=smoothstep(.00016,.00005,px);
    paint*=1.-near*(.22*smoothstep(.75,1.,row)+.12*smoothstep(.86,1.,col)); paint*=.93+.14*fract(sin(dot(floor(vec2(m.x/.00062,m.y/.00052)),vec2(12.9,78.2)))*43758.5)*near;
  } else {
    paint=mix(vec3(.47,.47,.49),vec3(.52,.48,.45),own.z)*(.9+.2*own.w); real=vec3(.2,.19,.18);
    if(!pipe&&!end){
      // Windows: a grid that fits the wall, about a third of them lit.
      vec2 n=max(vec2(1),floor(size/vec2(.0024,.0027))), g=m/size*n, c=floor(g), w=(fract(g)-vec2(.5,.52))*size/n;
      float r=fract(sin(dot(c+own.xy*37.,vec2(127.1,311.7)))*43758.5), on=step(r,.4);
      vec2 e=vec2(.00046,.00068)-abs(w); float aa=px*.7, pane=smoothstep(-aa,aa,min(e.x,e.y)), frame=smoothstep(-aa,aa,min(e.x,e.y)+.00013)-pane;
      float bars=smoothstep(.00005+aa*.5,.00002,min(abs(w.x),abs(w.y-.0001)))*smoothstep(.0002,.00006,px);
      paint=mix(paint,vec3(.2,.17,.2),max(frame,bars*pane)*.8); paint=mix(paint,vec3(.2,.27,.36),pane*(1.-on)*(1.-bars));
      // Shutters on some houses, a ledge on every floor, a dark foot, weather on the plaster.
      float fold=smoothstep(-aa,aa,min(.00023-abs(abs(w.x)-.00079),.00071-abs(w.y)))*step(.4,own.y);
      paint=mix(paint,mix(vec3(.2,.29,.32),vec3(.34,.25,.22),own.w),fold*.8);
      paint*=(1.-.2*smoothstep(.00011+aa,.00003,abs(w.y+.00118))*(1.-pane))*(1.-.2*smoothstep(.0008,.0006,m.y))*(1.+.16*fbm(m*vec2(700.,340.)+own.xy*40.,4,.6).x*smoothstep(.0004,.0001,px));
      glow=vec3(1.,.6,.24)*(1.15+.5*own.w)*pane*on*(1.-bars*.75)*(.8+.5*smoothstep(.0008,-.0006,w.y));
    }
  }
  if(stall>.5){
    // A market stall: a cloth roof in broad stripes, a counter with goods, light under the cloth.
    vec3 cloth=own.y<.35?vec3(.6,.3,.25):own.y<.65?vec3(.62,.5,.3):vec3(.3,.44,.48);
    if(roof) paint=mix(cloth,vec3(.66,.62,.56),step(.5,fract(m.x/.0009)));
    else {
      float shelf=smoothstep(px,-px,m.y-.00095); vec2 n=fbm(m*4200.+own.xy*50.,3,.6); paint=mix(vec3(.4,.32,.26),cloth*.6,shelf);
      glow=end?vec3(0):vec3(1.,.6,.24)*(1.-shelf)*(.5+1.2*smoothstep(.0009,.0021,m.y))*(1.-.75*smoothstep(-.1,.25,n.x+.9-(m.y-.00095)/.0005));
    }
  }
  if(size.x<.0003&&!pipe){ paint=vec3(.12,.12,.14); glow=vec3(0); }
  vec3 col=lit(real,paint,N,d,P.z,P.xy);
  // Drawn edges.
  vec2 e2=min(m,size-m); float e=min(e2.x,e2.y); if(end) e=min(m.y,min(m.x-.5*m.y/size.y*size.x,size.x-m.x-.5*m.y/size.y*size.x)*.8);
  float ink1=smoothstep(max(.00009,px*1.1),max(.00004,px*.35),e)*smoothstep(1.4,.25,d)*uStory;
  col=mix(col,ink(mix(vec3(.12,.1,.13),hazy(d),haze(d*1.8))),ink1*.85);
  o=vec4(col+glow*mix(.5,1.,uStory)*exp(-d*.25),1);
}`;

const TREE_VS = `${VIEW}
layout(location=0) in vec4 tree; uniform vec2 uRes; uniform float uFlip,uGlowK; out vec2 k; out vec3 P; flat out vec2 own; ${PROJECT}
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vec3 at=vec3(tree.xy,tree.z*1.25*uFlip), v=(at-uCam)*uView; P=at; k=c*1.25; own=vec2(tree.w,tree.z);
  v.xy+=k*tree.z*vec2(1.,1.15); v.z+=tree.z*.6; gl_Position=own.x>uGlowK?vec4(2):project(v,vec2(0)); }`;
const TREE_FS = `${NOISE}${VIEW}${LIT}
in vec2 k; in vec3 P; flat in vec2 own; out vec4 o; uniform float uPx,uFlip;
void main(){
  float d=length(P-uCam), px=d*uPx/own.y; vec2 q=vec2(k.x,k.y*uFlip), n=fbm(q*1.9+own.x*90.,px>.12?2:5,.62); float r=length(q*vec2(1.,1.+.15*step(q.y,0.)))-n.x*mix(.75,.42,uStory); if(r>.92) discard;
  vec3 R3=uView[0], U=uView[1], N=normalize(R3*(k.x+n.x*.9)+U*(k.y+n.y*.9)+uView[2]*sqrt(max(.05,1.-min(1.,r*r))));
  float tuft=smoothstep(-.35,.4,n.y+.35*dot(N,uMoon)+.25*N.z);
  vec3 paint=mix(vec3(.115,.185,.225),vec3(.21,.31,.33),tuft*(.55+.45*own.x)); vec3 col=lit(vec3(.034,.052,.026)*(.6+.8*tuft),paint,N,d,P.z,P.xy);
  float rim=smoothstep(max(.07,px*1.2),0.,.92-r)*smoothstep(1.2,.2,d)*uStory; o=vec4(mix(col,ink(mix(vec3(.09,.12,.15),hazy(d),haze(d*1.8))),rim*.75),1);
}`;

/** People by the water, seen from behind: they look up at what they have just let go. */
const CROWD_VS = `${VIEW}
layout(location=0) in vec4 seat; uniform vec2 uRes; uniform float uFlip,uTime; out vec2 k; out vec3 P; flat out vec2 own; ${PROJECT}
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); own=seat.wz; k=vec2(c.x-.5,c.y*1.25);
  float sway=.03*sin(uTime*1.2+seat.w*60.)*k.y; P=vec3(seat.xy+normalize(uView[0].xy)*(k.x+sway)*seat.z,k.y*seat.z); gl_Position=project((vec3(P.xy,P.z*uFlip)-uCam)*uView,vec2(0)); }`;
const CROWD_FS = `${VIEW}${LIT}
in vec2 k; in vec3 P; flat in vec2 own; out vec4 o; uniform float uPx;
float limb(vec2 p,vec2 a,vec2 b,float r){ p-=a; b-=a; return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.))-r; }
void main(){
  float s=own.x, s1=fract(s*7.7), s2=fract(s*31.3), d=length(P-uCam), px=d*uPx/own.y; vec2 p=vec2(abs(k.x),k.y); bool up=s1>.6, skirt=s2>.5;
  float head=length(vec2(k.x,(k.y-.925)*.86))-.062, body=limb(k,vec2(0,.52),vec2(0,.75),.1);
  float legs=skirt?max(p.x-.1-(.5-k.y)*.12,max(k.y-.55,.1-k.y)):limb(p,vec2(.05,.04),vec2(.05,.5),.045);
  float arm=up?limb(p,vec2(.12,.79),vec2(.09,1.08),.03):limb(p,vec2(.12,.77),vec2(.15,.47),.03);
  float e=min(min(head,body),min(legs,arm)); if(e>px*.4) discard;
  vec3 shirt=s2<.25?vec3(.55,.5,.45):s2<.5?vec3(.33,.4,.47):s2<.6?vec3(.58,.34,.2):s2<.8?vec3(.36,.4,.42):vec3(.5,.42,.46);
  vec3 paint=head<px*.4?vec3(.15,.13,.15):up&&arm<0.&&k.y>.85?vec3(.55,.4,.33):legs<min(body,arm)?shirt*(skirt?.7:.42):shirt;
  vec3 N=normalize(vec3(uView[0].xy*k.x*6.,.35)+vec3(uView[2].xy,0));
  vec3 col=lit(paint*.2,paint,N,d,P.z,P.xy)+ink(paint)*vec3(1.,.55,.2)*(up?2.2:.7)*smoothstep(.35,1.,k.y);
  o=vec4(mix(col,ink(mix(vec3(.1,.1,.13),hazy(d),haze(d*1.8))),smoothstep(-.012-px,0.,e)*.7*smoothstep(.12,.05,px)*uStory),1);
}`;

const BRIDGE_VS = `${VIEW}
uniform vec2 uRes; uniform float uFlip; out vec3 P; ${PROJECT}
void main(){ int i=gl_VertexID/6, j=gl_VertexID%6; vec2 c=vec2(j==1||j==3||j==4,j==2||j==4||j==5); float x=mix(-.017,.017,c.x)+.0023;
  P=i<2?vec3(x,i==0?-.0026:.0026,c.y*.0062):vec3(x,mix(-.0026,.0026,c.y),.0046-.0016*pow((x-.0023)/.017,2.)); gl_Position=project((vec3(P.xy,P.z*uFlip)-uCam)*uView,vec2(0)); }`;
const BRIDGE_FS = `${NOISE}${VIEW}${LIT}
in vec3 P; out vec4 o; uniform float uPx;
void main(){
  float d=length(P-uCam), px=d*uPx*1e3, x=(P.x-.0023)*1e3, z=P.z*1e3, top=4.6-1.6*pow(x/17.,2.); bool side=abs(P.y)>.00255; float edge=1e3;
  if(side){
    float a=1.-length(vec2(x/3.5,z/3.7)), b=1.-length(vec2((abs(x)-7.1)/2.3,z/2.9)); float hole=max(a*3.5,b*2.4); if(hole>0.||z>top+1.) discard;
    edge=min(-hole,min(top+1.-z,abs(top-z)+.05));
  }
  vec3 N=side?vec3(0,sign(P.y),0):vec3(0,0,1); float row=floor(z/.55); vec2 brick=vec2(fract(x/1.1+.5*mod(row,2.)),fract(z/.55)); vec2 n=fbm(vec2(x,z)*.8,4,.6);
  vec3 paint=vec3(.36,.45,.53)*(1.+.35*n.x)*(side?1.-.16*step(.9,max(brick.x*.96,brick.y))*smoothstep(.25,.08,px):1.05);
  vec3 col=lit(vec3(.14,.135,.13),paint,N,d,.009,P.xy); col=mix(col,ink(mix(vec3(.13,.13,.17),hazy(d),haze(d*1.3))),smoothstep(max(.14,px*1.1),0.,edge)*.8*uStory);
  o=vec4(col,1);
}`;

const LANTERN_VS = `${VIEW}
layout(location=0) in vec4 seat; layout(location=1) in vec2 own; uniform vec2 uRes; uniform float uFlip,uFocal,uTime,uNear; out vec2 k; flat out vec4 look; ${PROJECT}
void main(){
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; float life=uTime-8.;
  vec3 p=seat.xyz; p.z+=life*mix(.0016,.0031,own.x); float lift=smoothstep(.0005,.002,p.z); p.xy+=vec2(.0009,.0005)*life+.0011*vec2(sin(uTime*.5+own.y*40.),cos(uTime*.43+own.y*70.)); p.z*=uFlip;
  vec3 v=(p-uCam)*uView; float d=max(-v.z,.001), size=seat.w, px=size*uFocal/d, soft=clamp(.009/d,0.,.55)+.8/max(px,.8);
  float grow=1.+soft*1.5; k=c*grow; look=vec4(soft,own,1./(1.+soft*soft*4.)*smoothstep(uNear,uNear*3.,d)*min(1.,px/.8)*lift); size=max(size,.8*d/uFocal);
  float tip=.09*sin(uTime*.9+own.y*50.); k.y*=1.; vec2 at=k*size*vec2(1.,1.25); v.xy+=vec2(at.x-at.y*tip,at.y+at.x*tip); gl_Position=v.z>-.0012||lift<=0.?vec4(2):project(v,vec2(0));
}`;
const LANTERN_FS = `uniform float uGlowK,uFlip; in vec2 k; flat in vec4 look; out vec4 o;
void main(){
  float y=k.y*uFlip, wide=mix(.62,.92,smoothstep(-1.,.35,y))*(1.-.35*smoothstep(.55,1.,y)*smoothstep(.55,1.,y)), s=max(look.x,.03);
  float e=min(wide-abs(k.x),1.-abs(y)), a=smoothstep(-s,s,e)*uGlowK; if(a<.003) discard;
  float heart=exp(-dot(vec2(k.x*1.5,(y+.72)*1.05),vec2(k.x*1.5,(y+.72)*1.05))); vec3 c=mix(vec3(1.,.33,.055)*.62,vec3(1.,.74,.32)*2.4,heart);
  c*=1.-.2*smoothstep(.5,1.,abs(k.x)/wide)*(1.-min(1.,s*3.)); c*=mix(vec3(.95,.72,.5),vec3(1.12,1.1,1.05),look.y);
  o=vec4(c*look.w*a,1.-a*mix(.92,.5,min(1.,s*2.)));
}`;

/** corner x y, level, u | face, v, part (0 wall, 1 roof, 2 gable, 3 chimney) */
function houseMesh(): Float32Array {
  const out: number[] = [];
  type V = [x: number, y: number, z: number, u: number, v: number];
  const add = (face: number, part: number, ...v: V[]) => {
    for (const i of v.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) {
      const [x, y, z, u, h] = v[i]!;
      out.push(x, y, z, u, face, h, part);
    }
  };
  for (const s of [-1, 1]) {
    add(0, 0, [-1, s, 0, 0, 0], [1, s, 0, 1, 0], [1, s, 1, 1, 1], [-1, s, 1, 0, 1]);
    add(1, 0, [s, -1, 0, 0, 0], [s, 1, 0, 1, 0], [s, 1, 1, 1, 1], [s, -1, 1, 0, 1]);
    add(2, 1, [-1, s, 1, 0, 0], [1, s, 1, 1, 0], [1, 0, 2, 1, 1], [-1, 0, 2, 0, 1]);
    add(3, 2, [s, -1, 1, 0, 0], [s, 1, 1, 1, 0], [s, 0, 2, 0.5, 1]);
    add(0, 3, [-1, s, 0, 0, 0], [1, s, 0, 1, 0], [1, s, 1, 1, 1], [-1, s, 1, 0, 1]);
    add(1, 3, [s, -1, 0, 0, 0], [s, 1, 0, 1, 0], [s, 1, 1, 1, 1], [s, -1, 1, 0, 1]);
  }
  add(0, 3, [-1, -1, 1, 0, 0], [1, -1, 1, 1, 0], [1, 1, 1, 1, 1], [-1, 1, 1, 0, 1]);
  return new Float32Array(out);
}

type View = Record<string, Uniform>;
export interface Town {
  solid(view: View): void;
  lanterns(view: View): void;
}

export function* buildTown(
  g: Gl,
  city: City,
  small: boolean,
  wait: (p: Program) => Generator<void>,
): Generator<void, Town> {
  const { gl } = g;
  const rnd = random(23);
  const houses = [...city.houses];
  const trees = [...city.trees];
  const across = (px: number, far: number) => ((px - HORIZON.x) * far) / FOCAL / 1000;
  const up = (py: number, far: number) => EYE_HEIGHT - ((py - HORIZON.y) * far) / FOCAL / 1000;
  for (const [x, far, w, d, ridge, eaves, turned, hip] of PAINTED) {
    const wide = (w * far) / FOCAL / 2000;
    const z = up(eaves, far - d / 2);
    houses.push(
      across(x, far),
      far / 1000 - EYE_BACK,
      turned ? d / 2000 : wide,
      turned ? wide : d / 2000,
      turned ? Math.PI / 2 : 0,
      z,
      up(ridge, far) - z,
      hip,
      0.13 + rnd() * 0.5,
    );
  }
  for (const [x, far, r] of PAINTED_TREES)
    trees.push(across(x, far), far / 1000 - EYE_BACK, r / 1000, rnd());

  const mesh = houseMesh();
  const houseVao = g.buffer(mesh, [4, 3]);
  g.attach(new Float32Array(houses), [4, 4, 1], 1, 2);
  yield;
  const treeVao = g.buffer(new Float32Array(trees), [4], 1);
  const count = small ? 2000 : 8000;
  // Where people meet to let them go: every spot sends up its own stream.
  const spots = Array.from(
    { length: 16 },
    () => [(rnd() * 2 - 1) * 1.5, -0.5 + 3 * rnd()] as const,
  );
  const lanterns: number[] = [];
  for (let i = 0; i < count; i++) {
    if (i % 5 > 1) {
      const [sx, sy] = spots[i % 16]!;
      const z = 0.55 * rnd() ** 1.4;
      const wide = 0.025 + z * 0.3;
      lanterns.push(
        sx + gauss(rnd) * wide + z * 0.35,
        sy + gauss(rnd) * wide,
        z,
        0.00062 * (0.85 + 0.3 * rnd()),
        rnd(),
        rnd(),
      );
      continue;
    }
    if (i % 5 === 1 && i % 2) {
      // Still in the hands of the people on the banks, let go one after the other.
      const y = -0.44 + 0.62 * rnd();
      const x = riverAt(y) + (rnd() < 0.6 ? -1 : 1) * (0.012 + 0.024 * rnd());
      lanterns.push(x, y, -0.014 + 0.02 * rnd(), 0.00062 * (0.85 + 0.3 * rnd()), rnd(), rnd());
      continue;
    }
    // By the river most of them stand over the far bank; a few pass close by the eye.
    const close = i % 40 === 0;
    const far = close ? 0.012 + 0.05 * rnd() : 0.06 + 1.5 * rnd() ** 1.3;
    const x = (close ? 0.7 : 0.85) * far * (rnd() * 2 - 1) + gauss(rnd) * 0.004;
    lanterns.push(
      x,
      far - EYE_BACK,
      close ? 0.002 + far * 0.7 * rnd() : 0.004 + (0.06 + far * 0.5) * rnd() ** 1.25,
      0.00062 * (0.85 + 0.3 * rnd()),
      rnd(),
      rnd(),
    );
  }
  const crowd: number[] = [];
  for (let i = 0; i < 110; i++) {
    const meadow = i % 5 === 0;
    const y = meadow ? -0.4 + 0.045 * rnd() : -0.41 + 0.7 * rnd();
    const side = meadow || rnd() < 0.45 ? 1 : -1;
    const edge = bank(y) + (meadow ? 0.014 + 0.034 * rnd() : 0.0012);
    for (let j = 2 + 8 * rnd(); j > 0; j--)
      crowd.push(
        riverAt(y) + side * (edge + 0.0028 * rnd()),
        y + 0.0022 * gauss(rnd),
        (rnd() < 0.2 ? 0.0012 : 0.00165) + 0.00015 * rnd(),
        rnd(),
      );
  }
  const crowdVao = g.buffer(new Float32Array(crowd), [4], 1);
  const lanternVao = g.buffer(new Float32Array(lanterns), [4, 2], 1);
  yield;

  const house = g.program(HOUSE_VS, HOUSE_FS);
  const tree = g.program(TREE_VS, TREE_FS);
  const bridge = g.program(BRIDGE_VS, BRIDGE_FS);
  const lantern = g.program(LANTERN_VS, LANTERN_FS);
  const people = g.program(CROWD_VS, CROWD_FS);
  for (const p of [house, tree, bridge, lantern, people]) yield* wait(p);

  return {
    solid(view) {
      const u = { ...view, ...city.maps };
      gl.disable(gl.BLEND);
      house.use(u);
      gl.bindVertexArray(houseVao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, mesh.length / 7, houses.length / 9);
      bridge.use(u);
      g.bare();
      gl.drawArrays(gl.TRIANGLES, 0, 18);
      tree.use(u);
      gl.bindVertexArray(treeVao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, trees.length / 4);
      people.use(u);
      gl.bindVertexArray(crowdVao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, crowd.length / 4);
    },
    lanterns(view) {
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.ONE, gl.SRC_ALPHA, gl.ZERO, gl.ONE);
      lantern.use({ ...view, uGlowK: view.uGlowK! });
      gl.bindVertexArray(lanternVao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      gl.disable(gl.BLEND);
    },
  };
}
