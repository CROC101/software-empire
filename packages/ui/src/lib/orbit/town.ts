/* eslint-disable @typescript-eslint/no-non-null-assertion -- number arrays with a fixed layout: every index is in range by construction */
import { gauss, random, type Vec3 } from "./geo";
import type { Gl, Texture, Uniform } from "./gl";
import { AIR, LIGHT, MAP, NOISE, PLACE, SCATTER, SPOT_FS, VIEW } from "./glsl";
import type { Camera } from "./path";
import { bank, riverAt, type Plan } from "./plan";

/** What stands on the ground of the valley and flies over it: houses, temples, trees, cars, lamps, lanterns. */

const BASE = `${MAP}${VIEW}${PLACE}`;
const LOOK = `${MAP}${NOISE}${AIR}${VIEW}${SCATTER}${PLACE}${LIGHT}`;
const CORNER = `vec2 corner(int i){ i=i%6; return vec2(i==1||i==2||i==4,i==2||i==4||i==5)*2.-1.; }`;

/** One house: four walls, two slopes, two ends. sx sy level(0 ground 1 eaves 2 ridge) face(0 end 1 side 2 slope 3 roof end). */
const HOUSE = (() => {
  const out: number[] = [];
  const quad = (face: number, a: number[], b: number[], c: number[], d: number[]) => {
    for (const p of [a, b, c, a, c, d]) out.push(...p, face);
  };
  for (const s of [-1, 1]) {
    quad(0, [s, -1, 0], [s, 1, 0], [s, 1, 1], [s, -1, 1]);
    quad(1, [-1, s, 0], [1, s, 0], [1, s, 1], [-1, s, 1]);
    quad(2, [-1, s, 1], [1, s, 1], [1, s, 2], [-1, s, 2]);
    for (const p of [
      [s, -1, 1],
      [s, 1, 1],
      [s, 0, 2],
    ])
      out.push(...p, 3);
  }
  return new Float32Array(out);
})();

const HOUSE_VS = `${NOISE}${BASE}
layout(location=0) in vec4 v; layout(location=1) in vec4 at; layout(location=2) in vec4 size; layout(location=3) in float kind;
out vec3 P; out vec3 on; flat out vec3 N,luck; flat out vec4 what;
void main(){
  float k=floor(kind), chance=fract(kind), rise=size.w, turn=at.w; vec2 half_=size.xy*.5, seat=at.xy, way=vec2(cos(turn),sin(turn));
  if(k>5.5){ seat+=way*rise*uTime; rise=.0005; }
  bool hip=k>5.5||(k<.5&&chance<.62); float in_=hip?min(half_.y*.92,half_.x*.8):0., over=rise>0.&&k<3.5?.0006:0.;
  vec3 p=vec3(v.xy*(half_+(v.w>1.5?over:0.)),v.z<.5?0.:size.z-(v.w>1.5?over*rise/half_.y:0.));
  if(v.z>1.5) p=vec3(v.x*(half_.x-in_+(hip?0.:over)),0,size.z+rise);
  N=v.w<.5?vec3(v.x,0,0):v.w<1.5?vec3(0,v.y,0):v.w<2.5?normalize(vec3(0,v.y*rise,half_.y)):hip?normalize(vec3(v.x*rise,0,in_)):vec3(v.x,0,0);
  on=v.w<.5?vec3(p.y,p.z,half_.y):v.w<1.5?vec3(p.x,p.z,half_.x):rise>0.?vec3(v.w<2.5?p.x:p.y,size.z+rise-p.z,half_.x):vec3(p.xy,half_.x);
  what=vec4(k,v.w,p.z,k>5.5?1.:v.w<1.5||rise>0.?size.z:-half_.y); luck=dice(ivec2(at.xy*2e5),31);
  // Neighbours built in the same years have the same roofs.
  if(k<1.5&&luck.z>.4) luck.x=clamp(.5+.75*noise(at.xy/.28+7.).x+.25*luck.y-.12,0.,.99);
  // Wide halls carry sheet metal, never tiles.
  if(k<1.5&&max(size.x,size.y)>.028) luck.x=.43+.56*luck.x;
  mat2 r=mat2(way,-way.y,way.x); N.xy=r*N.xy; P=vec3(seat+r*p.xy,at.z+p.z+ground(seat)-(v.z<.5&&k<3.5?.0004:0.)); gl_Position=place(P);
}`;
const HOUSE_FS = `${LOOK}
in vec3 P,on; flat in vec3 N,luck; flat in vec4 what; out vec4 o; uniform float uOpen;
vec3 pick(float r){ return r<.27?vec3(.4,.15,.075):r<.42?vec3(.23,.115,.07):r<.68?vec3(.24,.225,.205):r<.76?vec3(.36,.35,.33):r<.83?vec3(.17,.24,.33):r<.89?vec3(.15,.25,.19):vec3(.13,.12,.11); }
void main(){
  if(uFlat) return;
  float foot=distance(P,uCam)*uPx, up=what.z, night=uLamp>0.?1.:0.; vec3 a, own=vec3(0), D=normalize(P-uCam), n=N;
  bool wall=abs(N.z)<.2;
  if(what.x>5.5){
    a=luck.x<.4?vec3(.55):luck.x<.62?vec3(.05):luck.x<.78?vec3(.22,.23,.25):luck.x<.88?vec3(.4,.03,.02):vec3(.03,.08,.22);
    if(what.y>1.5&&N.z<.97) a=vec3(.02);
  } else if(what.x>3.5){ a=vec3(.36,.34,.3)*(1.+.2*noise(P.xy/.01+P.z/.002).x); }
  else if(!wall){
    a=what.x>2.5?mix(vec3(.42,.12,.03),vec3(.36,.16,.05),luck.y):what.w<0.?mix(vec3(.19,.18,.165),vec3(.36,.35,.32),luck.y*luck.y):pick(luck.x)*(.8+.7*luck.y);
    vec2 s=on.xy; float d=noise(P.xy/.0075).x+.6*noise(P.xy/.0021).y; a*=1.+.35*d;
    if(what.w<0.){
      vec2 e=vec2(on.z-abs(s.x),-what.w-abs(s.y)); float rim=min(e.x,e.y); a=mix(a*1.45,a,smoothstep(.0002,.0004,rim));
      vec2 c=s/.0042+luck.xy*9., i=floor(c); c=fract(c)-.5; vec3 r=dice(ivec2(i)+ivec2(luck*999.),33);
      if(r.x<.22&&rim>.001&&max(abs(c.x),abs(c.y)*(1.+r.y))<.28) a=mix(vec3(.5),vec3(.12,.15,.2),step(.6,r.z))*(.7+.5*r.y);
    } else {
      a*=1.-.3*smoothstep(.0006,.0002,foot)*smoothstep(.25,.0,abs(fract(s.y/.00042)-.5)); a*=mix(.72,1.,smoothstep(.0,.0004,s.y));
      if(what.x>2.5){ float e=on.z+.0006-abs(s.x); vec3 gold=vec3(.62,.36,.08); a=mix(gold,mix(vec3(.05,.14,.06),a,smoothstep(.0013,.0015,min(e,s.y*2.))),smoothstep(.0004,.0006,min(e,s.y*2.))); }
    }
  } else {
    vec3 paint=luck.z<.34?vec3(.6,.58,.54):luck.z<.55?vec3(.56,.49,.36):luck.z<.7?vec3(.37,.36,.34):luck.z<.82?vec3(.45,.35,.25):luck.z<.9?vec3(.36,.46,.42):vec3(.55,.37,.3);
    a=paint*(.8+.25*noise(vec2(on.x/.004,on.y/.012)+luck.xy*50.).x)*mix(.7,1.,smoothstep(0.,.0012,on.y));
    float room=what.x>1.5?.0036:.0031, flats=what.x>1.5?.0032:.0032; vec2 w=vec2(on.x/room+luck.x,on.y/flats), id=floor(w), f=w-id;
    vec3 r=dice(ivec2(id)+ivec2(luck.xy*4096.)+ivec2(N.xy*77.),35); bool shop=what.x>.5&&what.x<1.5&&id.y<.5, gable=what.y>2.5;
    float edge=step(abs(on.x),on.z-.0007), pane=edge*(shop?step(.05,f.x)*step(f.x,.95)*step(.04,f.y)*step(f.y,.8):step(.24,f.x)*step(f.x,.76)*step(.3,f.y)*step(f.y,.76));
    if(on.y>abs(what.w)-.0005||gable||what.x>2.5) pane=0.;
    float much=shop?.68:.24, soft=smoothstep(.0012,.005,foot); pane=mix(pane,much*edge,soft);
    float lit=step(r.x,shop?.42*uOpen:what.x>1.5?.34*uOpen:.27*uOpen); lit=mix(lit,.3*uOpen,smoothstep(.003,.01,foot));
    vec3 glass=vec3(.02)+skyFrom(reflect(D,N))*.3*(.06+.94*pow(1.-abs(dot(D,N)),5.));
    vec3 lamp=r.y<.55?vec3(1.,.6,.27):r.y<.85?vec3(.9,.9,.8):vec3(.65,.85,1.); if(shop) lamp=mix(vec3(1.,.8,.55),vec3(.8,.95,1.),step(.6,r.y));
    float mess=.55+.6*noise(on.xy/.0009+r.xy*40.).x+.3*f.y; own=pane*lit*lamp*mess*(shop?1.15:.5+.6*r.z)*uLamp*.55;
    a=mix(a,shop?mix(vec3(.3,.31,.32),vec3(.07),step(r.z,.4)):vec3(.03),pane*(1.-lit*.5)); own+=glass*pane*(1.-lit)*(shop?.2:1.);
    if(what.x<2.5&&foot<.002){ float sill=smoothstep(.06,.02,abs(f.y-.97)); a*=1.+.25*sill; }
    // Signs over the shops.
    if(shop&&night>.5&&f.y>.83&&edge>.5&&r.z<.5) own+=(r.x<.4?vec3(1.,.16,.08):r.x<.6?vec3(.1,.45,1.):r.x<.8?vec3(.2,1.,.4):vec3(1.,.7,.3))*uLamp*.8*(.4+.6*step(.35,fract(on.x/.0006+r.y)));
    if(what.x>2.5){
      float door=smoothstep(.0011,.0008,abs(mod(on.x+.0018,.0036)-.0018))*step(on.y,abs(what.w)*.72); a=mix(vec3(.66,.62,.54),vec3(.45,.2,.06),door);
      if(gable) a=mix(vec3(.62,.36,.08),vec3(.3,.04,.02),step(.1,noise(on.xy/.0011+luck.xy*9.).x));
    }
  }
  vec3 c=shade(P,up,n,a)+own;
  // Temples stand in floodlight.
  if(what.x>2.5&&what.x<3.5) c+=a*uLamp*vec3(1.,.66,.3)*(wall?1.1*exp(-up/.013)+.25:.22*exp(-up/.02));
  if(what.x>5.5) c+=skyFrom(reflect(D,N))*.05;
  o=vec4(c,1);
}`;

/** Round crowns for the distance: a ball of 80 triangles with a rough skin. */
const BALL = (() => {
  const f = (1 + Math.sqrt(5)) / 2;
  // prettier-ignore
  const v: Vec3[] = [
    [-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f],
    [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1],
  ];
  // prettier-ignore
  const faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  const norm = (p: Vec3): Vec3 => {
    const l = Math.hypot(...p);
    return [p[0] / l, p[1] / l, p[2] / l];
  };
  return new Float32Array(faces.flatMap((t) => t.flatMap((i) => norm(v[i]!))));
})();

const TREE_VS = `${NOISE}${BASE}
layout(location=0) in vec3 v; layout(location=1) in vec4 at; layout(location=2) in float chance; out vec3 P,N; flat out float luck; out float up;
void main(){
  vec3 r=dice(ivec2(int(dot(v,vec3(91.,57.,23.))*99.),int(chance*1e6)),43); vec3 p=v*(.78+.4*r.x); float tall=min(at.z*.95,at.w*.44);
  vec3 q=vec3(p.xy*at.z,at.w-tall+p.z*tall); luck=chance; up=q.z; N=normalize(v+vec3(0,0,.35)); P=vec3(at.xy+q.xy,q.z+ground(at.xy)); gl_Position=place(P);
}`;
/** Near trees: cards with a ragged edge around the crown, lit as if they were a ball. */
const LEAF_VS = `${NOISE}${BASE}${CORNER}
layout(location=0) in vec4 at; layout(location=1) in float chance; out vec3 P,N; flat out float luck; out float up; out vec2 k; flat out vec3 r;
void main(){
  int card=gl_VertexID/6; vec2 c=corner(gl_VertexID); r=dice(ivec2(card,int(chance*1e6)),41); vec3 s=dice(ivec2(card,int(chance*1e6)),42);
  float tall=min(at.z*.95,at.w*.44), z=mix(-.45,1.,r.x), a=6.28318*r.y; luck=chance; k=c;
  vec3 d=vec3(sqrt(max(1.-z*z,0.))*vec2(cos(a),sin(a)),z), n=normalize(d+(s-.5)*1.3), u=normalize(cross(n,s-vec3(.5,.5,-.4))), w=cross(n,u);
  vec3 p=d*(.45+.42*sqrt(r.z))*(1.+.18*sin(a*3.+chance*40.))+(u*c.x+w*c.y)*(.3+.16*s.x), q=vec3(p.xy*at.z,at.w-tall+p.z*tall); N=normalize(d+.3*n);
  if(card<2){ float w2=.018+.012*s.x, a2=float(card)*1.57; q=vec3(vec2(cos(a2),sin(a2))*c.x*w2*at.w*.7,(c.y*.5+.5)*(at.w-tall)); N=vec3(vec2(-sin(a2),cos(a2)),0); luck=-1.; }
  up=q.z; P=vec3(at.xy+q.xy,q.z+ground(at.xy)); gl_Position=place(P);
}`;
const TREE_FS = `${LOOK}
in vec3 P,N; flat in float luck; in float up; out vec4 o; LEAFIN
vec2 leaves(float s){ vec3 w=N*N, q=P/s; return w.z*noise(q.xy)+w.x*noise(q.yz+7.)+w.y*noise(q.xz+13.); }
void main(){
  float dark=1.;
  LEAF
  if(uFlat) return;
  float foot=distance(P,uCam)*uPx; vec3 a=mix(vec3(.028,.05,.014),vec3(.085,.105,.028),fract(luck*7.3)); if(fract(luck*31.7)<.025) a=vec3(.13,.11,.035);
  vec2 e=leaves(.0017)*smoothstep(.003,.0008,foot)+.8*leaves(.0006)*smoothstep(.0006,.0002,foot); a*=1.+.7*e.x; if(luck<0.) a=vec3(.09,.07,.05);
  vec3 n=normalize(N+vec3(e,0)*.5), c=shade(P,up,n,a*dark);
  if(uKey.z>0.){ float back=max(-dot(n,uKey),0.); c+=a*dark*back*.25*(uNight>.5?vec3(0):sunAt(P.z+.02,uKey.z)); }
  o=vec4(c,1);
}`;

/** Bell-shaped pagoda: radius over height, turned; the lower steps are square. */
// prettier-ignore
const CHEDI: readonly (readonly [number, number])[] = [
  [0.44, 0], [0.44, 0.07], [0.39, 0.07], [0.39, 0.14], [0.34, 0.14], [0.34, 0.21], [0.29, 0.21], [0.29, 0.25], [0.25, 0.27], [0.245, 0.31],
  [0.215, 0.32], [0.2, 0.38], [0.17, 0.46], [0.12, 0.53], [0.085, 0.56], [0.1, 0.565], [0.1, 0.6], [0.06, 0.61], [0.062, 0.65], [0.04, 0.74], [0.02, 0.86], [0.006, 1],
];
const CHEDI_MESH = (() => {
  const out: number[] = [];
  const point = (i: number, a: number) => {
    const [r, z] = CHEDI[i]!;
    const angle = (a / 24) * 2 * Math.PI;
    const square =
      z < 0.26 ? 1 / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle))) : 1;
    return [Math.cos(angle) * r * square * 0.9, Math.sin(angle) * r * square * 0.9, z];
  };
  for (let i = 0; i + 1 < CHEDI.length; i++)
    for (let a = 0; a < 24; a++) {
      const [p, q, s, t] = [point(i, a), point(i, a + 1), point(i + 1, a + 1), point(i + 1, a)];
      out.push(...p, ...q, ...s, ...p, ...s, ...t);
    }
  return new Float32Array(out);
})();
const CHEDI_VS = `${BASE}
layout(location=0) in vec3 v; layout(location=1) in vec4 at; layout(location=2) in float turn; out vec3 P; out float up; flat out float gold;
void main(){ vec3 p=v*at.z; p.xy=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p.xy; up=p.z; gold=at.w; P=vec3(at.xy+p.xy,p.z+ground(at.xy)); gl_Position=place(P); }`;
const CHEDI_FS = `${LOOK}
in vec3 P; in float up; flat in float gold; out vec4 o;
void main(){
  if(uFlat) return; vec3 n=normalize(cross(dFdx(P),dFdy(P))), D=normalize(P-uCam); if(dot(n,D)>0.) n=-n;
  vec3 a=mix(vec3(.27,.17,.11)*(1.+.5*noise(P.xy/.002+P.z/.0015).x),vec3(.72,.42,.09),gold); vec3 c=shade(P,up,n,a);
  c+=a*uLamp*vec3(1.,.72,.36)*(1.7*exp(-up/.03)+.45)*(.55+.45*max(dot(n,-D),0.)); c+=gold*vec3(1.,.7,.3)*skyFrom(reflect(D,n))*.5; o=vec4(c,1);
}`;

/** Lamps as spots which keep their energy, however far away they are. */
const LAMP_VS = `${BASE}${CORNER}
layout(location=0) in vec4 at; layout(location=1) in vec3 tint0; uniform vec2 uRes; uniform float uFocal,uGain; out vec2 k; flat out vec3 tint;
void main(){
  vec2 c=corner(gl_VertexID); vec3 P=at.xyz; P.z+=ground(at.xy); vec4 g=place(P); float px=uFocal/distance(P,uCam), s=.52, e=at.w*uGain*px*px; e*=exp(-distance(P,uCam)*.16*smoothstep(4.,.6,uH)); s*=pow(max(e/9.,1.),.17); e=min(e,s*s*500.);
  k=c*3.5; tint=tint0*e/(6.283*s*s); g.xy+=c*s*7./uRes*g.w; gl_Position=g.w<uNear?vec4(2):g;
}`;
const CAR_VS = `${BASE}${CORNER}
layout(location=0) in vec3 at; layout(location=1) in vec3 go; uniform vec2 uRes; uniform float uFocal,uGain; out vec2 k; flat out vec3 tint;
void main(){
  vec2 c=corner(gl_VertexID), way=normalize(go.xy+1e-9); bool tail=gl_VertexID>5; vec3 P=vec3(at.xy+go.xy*uTime,at.z+.0008); P.xy+=way*(tail?-.0023:.0023); P.z+=ground(P.xy);
  vec3 D=uCam-P; float d=length(D), f=dot(way,D.xy)/d; if(tail) f=-f; f=smoothstep(-.35,1.,f); f=f*f*(tail?.35:3.)+(tail?.12:.3);
  vec4 g=place(P); float px=uFocal/d, s=.52, e=f*uGain*px*px*exp(-d*.16*smoothstep(4.,.6,uH)); s*=pow(max(e/9.,1.),.17); e=min(e,s*s*500.);
  k=c*3.5; tint=(tail?vec3(1.,.05,.02):mix(vec3(1.,.82,.6),vec3(.8,.92,1.),step(.4,go.z)))*e/(6.283*s*s); g.xy+=c*s*7./uRes*g.w; gl_Position=g.w<uNear?vec4(2):g;
}`;

/** Paper lanterns 1.2 m high, open below, a flame inside. */
const [RINGS, SIDES] = [12, 24];
const LANTERN_VS = `${BASE}${CORNER}
layout(location=0) in vec4 at; layout(location=1) in vec4 look; out vec3 P,N; out vec2 on; flat out vec4 mood;
float girth(float h){ return mix(.29,.47,smoothstep(0.,.62,h))*sqrt(max(1.-pow(max(h-.72,0.)/.28,2.6),0.)); }
void main(){
  int i=gl_VertexID/6; vec2 c=corner(gl_VertexID)*.5+.5; float h=(float(i/${String(SIDES)})+c.y)/${RINGS.toFixed(1)}, a=(float(i%${String(SIDES)})+c.x)*${((2 * Math.PI) / SIDES).toFixed(5)};
  float r=girth(h), e=.01, s=(girth(min(h+e,1.))-girth(max(h-e,0.)))/(2.*e*1.2); vec2 d=vec2(cos(a),sin(a)); r*=1.+.035*cos(a*8.)*(1.-h)*h*4.;
  vec3 p=vec3(d*r,h*1.2)*1e-3*at.w; N=normalize(vec3(d,-s)); vec2 lean=look.xy*(.24+.04*sin(uTime*1.7+look.z*40.)); p.xy+=lean*p.z; N=normalize(N-vec3(0,0,dot(lean,N.xy)));
  on=vec2(a,h); mood=look; P=at.xyz+p; P.z+=GO; P.xy+=DRIFT; gl_Position=place(P);
}`;
const LANTERN_FS = `${LOOK}
in vec3 P,N; in vec2 on; flat in vec4 mood; out vec4 o; uniform float uGlow,uThin;
void main(){
  // By day light comes through the thin paper: every picture of a frame leaves out other points of it.
  if(dice(ivec2(gl_FragCoord.xy),int(uJit*4096.)).x<uThin) discard;
  vec3 D=normalize(P-uCam); float inside=smoothstep(.1,.45,dot(N,D)), h=on.y, face=abs(dot(N,D)); vec2 w=noise(vec2(on.x*3.+mood.z*50.,h*7.))+.5*noise(vec2(on.x*9.,h*19.+mood.z*30.));
  float seam=smoothstep(.09,.0,abs(fract(on.x*${(8 / (2 * Math.PI)).toFixed(5)}+.5)-.5)), rim=smoothstep(.035,.02,h);
  float flame=exp(-h*3.1)*2.6+.42+.25*exp(-pow((h-.6)/.3,2.)); flame*=(.72+.28*face)*(1.+.22*w.x)*(1.-.3*seam)*(.93+.07*sin(mood.z*200.+on.y))*mood.w;
  vec3 c=mix(vec3(1.,.19,.032),vec3(1.,.46,.13),clamp(exp(-h*2.6)*1.15+.1*w.y,0.,1.))*flame; c=mix(c,vec3(1.,.5,.17)*(2.2+2.*exp(-h*4.))*mood.w,inside); c=mix(c,vec3(.16,.05,.015),rim*.8);
  // By daylight the paper itself is seen: cream, and brighter where light comes through.
  c=c*uGlow+shade(P,1.,N,vec3(.8,.56,.34))+.5*shade(P,1.,-N,vec3(.8,.46,.2)); o=vec4(c,1);
}`;
const GLOW_VS = `${BASE}${CORNER}
layout(location=0) in vec4 at; layout(location=1) in vec4 look; uniform vec2 uRes; uniform float uFocal,uGlow; out vec2 k; flat out vec3 tint;
void main(){
  vec2 c=corner(gl_VertexID); bool halo=gl_VertexID>5; vec3 P=at.xyz+vec3(DRIFT,GO+(halo?.0006:.0002)*at.w); vec4 g=place(P); float d=distance(P,uCam), px=uFocal/d;
  // The paper body itself is drawn near by; far away this spot stands for all of its light.
  float body=1.1e-6*at.w*at.w*px*px*uGlow*look.w, s=.52, e; vec3 t=vec3(1.,.27,.06);
  if(halo){ s=max(2.6e-3*at.w*px,1.2); e=body*.35; } else { float near=smoothstep(.5,.25,d); e=mix(body,body*.1,near); s=mix(.52,max(1.1e-4*px,.52),near); if(near>0.) t=mix(t,vec3(1.,.6,.25),near); }
  k=c*3.5; tint=t*e/(6.283*s*s); g.xy+=c*s*7./uRes*g.w; gl_Position=g.w<uNear?vec4(2):g;
}`;
const FLY = (s: string) =>
  s
    .replaceAll("DRIFT", "vec2(-.0009,-.0005)*(uTime-8.)")
    .replaceAll("GO", "(.0014+.0006*look.z)*(uTime-8.)");

export function createTown(
  g: Gl,
  noise: Texture,
  plan: Plan,
  { pos: last, view, tan }: Camera,
  day: boolean,
) {
  const { gl } = g;
  const house = g.program(HOUSE_VS, HOUSE_FS);
  const tree = g.program(
    TREE_VS,
    TREE_FS.replace("LEAFIN", "").replace("LEAF", "dark=.45+.55*smoothstep(-.6,.5,N.z);"),
  );
  const leaf = g.program(
    LEAF_VS,
    TREE_FS.replace("LEAFIN", "in vec2 k; flat in vec3 r;").replace(
      "LEAF",
      `if(luck>=0.){ vec2 w=noise(k*2.3+r.xy*60.)+.6*noise(k*6.1+r.yz*60.); if(length(k)+.55*w.x+.25*w.y>.74) discard; dark=.35+.65*smoothstep(.0,1.,r.z*.6+.4*r.x)*(1.+.3*w.y); }`,
    ),
  );
  const chedi = g.program(CHEDI_VS, CHEDI_FS);
  const lamp = g.program(LAMP_VS, SPOT_FS);
  const car = g.program(CAR_VS, SPOT_FS);
  const lantern = g.program(FLY(LANTERN_VS), LANTERN_FS);
  const glow = g.program(FLY(GLOW_VS), SPOT_FS);

  // Cars are small houses that drive: the place of the roof height holds their speed.
  const cars: number[] = [];
  for (let i = 0; i < plan.cars.length; i += 6) {
    const [x, y, z, vx, vy, chance] = plan.cars.subarray(i, i + 6) as unknown as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    cars.push(
      x,
      y,
      z + 0.0003,
      Math.atan2(vy, vx),
      0.0044,
      0.0018,
      0.001,
      Math.hypot(vx, vy),
      6 + chance,
    );
  }
  const build = (rows: Float32Array) => {
    const vao = g.buffer(HOUSE, [4]);
    g.attach(rows, [4, 4, 1], 1, 1);
    return { vao, count: rows.length / 9 };
  };
  const houses = build(plan.houses);
  const traffic = build(new Float32Array(cars));

  const rows = (list: Float32Array, size: number) =>
    Array.from({ length: list.length / size }, (_, i) => list.subarray(i * size, i * size + size));
  const near = rows(plan.trees, 5).filter(
    (t) => Math.hypot(t[0]! - last[0], t[1]! - last[1]) < 1.1,
  );
  const ball = (list: Float32Array) => {
    const vao = g.buffer(BALL, [3]);
    g.attach(list, [4, 1], 1, 1);
    return { vao, count: list.length / 5 };
  };
  const [allTrees, farTrees] = [
    ball(plan.trees),
    ball(
      new Float32Array(
        rows(plan.trees, 5)
          .filter((t) => !near.includes(t))
          .flatMap((t) => [...t]),
      ),
    ),
  ];
  const leaves = g.buffer(new Float32Array(near.flatMap((t) => [...t])), [4, 1], 1);

  const chedis = g.buffer(CHEDI_MESH, [3]);
  g.attach(plan.chedis, [4, 1], 1, 1);
  const lamps = g.buffer(plan.lamps, [4, 3], 1);
  const lights = g.buffer(plan.cars, [3, 3], 1);

  // Lanterns rise from both banks near the bridge and all along the river; the wind takes them to the south-west.
  const rnd = random(77);
  const flock: number[][] = [];
  const START = [0.12, 0.05, -0.1, -0.22, -0.42, -0.6, 0.35, 0.62];
  for (let i = 0; i < 7600; i++) {
    const main = rnd() < 0.6;
    const y0 = main
      ? START[Math.floor(rnd() ** 1.4 * START.length)]! + gauss(rnd) * 0.03
      : -2.6 + rnd() * 5.6;
    const [x, half] = [riverAt(y0), bank(y0)];
    const side = rnd() < 0.62 ? -1 : 1;
    const z = 0.004 + (main ? 0.62 : 0.5) * rnd() ** 1.55;
    const wide = 0.008 + z * 0.24;
    flock.push([
      x + side * (half + 0.012) - z * 0.38 + gauss(rnd) * wide,
      y0 - z * 0.2 + gauss(rnd) * wide,
      z,
      0.72 + 0.55 * rnd(),
      rnd() - 0.5,
      rnd() - 0.5,
      rnd(),
      0.7 + 0.5 * rnd(),
    ]);
  }
  // Some near the eye, spread over the last picture: they give it its depth.
  for (let i = 0; i < 130; i++) {
    const d = 0.022 + 0.17 * rnd() ** 1.3;
    const [u, v] = [(rnd() * 2 - 1) * tan * 1.9 * d, (rnd() * 1.9 - 1.05) * tan * d];
    const at = [0, 1, 2].map((k) => last[k]! + view[k]! * u + view[k + 3]! * v - view[k + 6]! * d);
    if (at[2]! > 0.006)
      flock.push([...at, 0.72 + 0.55 * rnd(), rnd() - 0.5, rnd() - 0.5, rnd(), 0.7 + 0.5 * rnd()]);
  }
  const away = (l: number[]) => Math.hypot(l[0]! - last[0], l[1]! - last[1], l[2]! - last[2]);
  // Hardly anybody lets one rise at noon.
  const flying = flock
    .filter((l) => away(l) > 0.012 && (!day || l[6]! < 0.09))
    .sort((a, b) => away(a) - away(b));
  const paper = g.buffer(new Float32Array(flying.flat()), [4, 4], 1);

  const many = (vertices: number, count: number) => {
    gl.drawArraysInstanced(gl.TRIANGLES, 0, vertices, count);
  };

  /** Everything solid. `low`: into a light map or a mirror. */
  function solid(u: Record<string, Uniform>, h: number) {
    house(u);
    gl.bindVertexArray(houses.vao);
    many(HOUSE.length / 4, houses.count);
    gl.bindVertexArray(traffic.vao);
    many(HOUSE.length / 4, traffic.count);
    tree(u);
    const close = h < 1.6;
    const t = close ? farTrees : allTrees;
    gl.bindVertexArray(t.vao);
    many(BALL.length / 3, t.count);
    if (close) {
      leaf(u);
      gl.bindVertexArray(leaves);
      many(6 * 90, near.length);
    }
    chedi(u);
    gl.bindVertexArray(chedis);
    many(CHEDI_MESH.length / 3, plan.chedis.length / 5);
  }

  /** Lanterns and all points of light; they add up. `glowing`: strength of the lanterns, `fires`: of the lamps. */
  function shine(u: Record<string, Uniform>, h: number, glowing: number, fires: number) {
    const w = { ...u, uGlow: glowing, uRnd: noise, uThin: day ? 0.42 : 0 };
    if (h < 1.6) {
      lantern(w);
      gl.bindVertexArray(paper);
      many(6 * RINGS * SIDES, Math.min(900, flying.length));
    }
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    if (fires > 0) {
      lamp({ ...w, uGain: 3e-4 * fires });
      gl.bindVertexArray(lamps);
      many(6, plan.lamps.length / 7);
      car({ ...w, uGain: 1.1e-4 * fires });
      gl.bindVertexArray(lights);
      many(12, plan.cars.length / 6);
    }
    glow(w);
    gl.bindVertexArray(paper);
    many(12, flying.length);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
  }
  return { solid, shine };
}
