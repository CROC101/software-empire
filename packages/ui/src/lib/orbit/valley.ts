/* eslint-disable @typescript-eslint/no-non-null-assertion -- number arrays with a fixed layout: every index is in range by construction */
import { clamp, normalize, type Vec3 } from "./geo";
import { SCREEN_VS, type Gl, type Target, type Texture, type Uniform } from "./gl";
import { AIR, CITY, LIGHT, MAP, NOISE, PLACE, SCATTER, VIEW } from "./glsl";
import { bank, RIVER, TOWN, type Plan } from "./plan";
import type { Weather } from "./weather";

/** The ground from 60 km down: mountains, fields, streets, water, and the light and air around them. */

/** Heights over the town: the plain by hand, the ranges by rule, Doi Suthep and Doi Pui where they are. Then water cuts gullies. */
const HILLS_FS = `${MAP}${NOISE}
in vec2 uv; out vec4 o;
float edge(float y,float a,float b,float c,float d,float e,float f,float g,float h){
  float v[8]=float[](a,b,c,d,e,f,g,h); float k=clamp((y+60.)/18.,0.,6.99); int i=int(k); return mix(v[i],v[i+1],smoothstep(0.,1.,k-float(i)));
}
float ridge(vec2 q,vec2 a,float ha,vec2 b,float hb,float w){
  vec2 d=b-a; float s=clamp(dot(q-a,d)/dot(d,d),0.,1.); vec2 r=(q-a-d*s)/w; return mix(ha,hb,s)*exp(-dot(r,r));
}
float rise(vec2 q){
  vec2 p=q+fbm(q/9.,4,.5)*1.9, m=q+fbm(q/3.,3,.5)*.35;
  float d=max(edge(q.y,-30.,-26.,-15.,-8.5,-8.5,-9.,-7.,-4.)-p.x,p.x-edge(q.y,-2.,2.,12.,22.,17.,6.,2.,0.));
  float a=smoothstep(-.5,11.,d)*(.62+.5*noise(q/13.).x)+smoothstep(14.,40.,d)*.35;
  float b=max(ridge(m,vec2(-11.5,2.6),1.3,vec2(-12.,5.),1.38,2.7),ridge(m,vec2(-12.,5.),1.38,vec2(-12.3,10.),.95,2.6));
  b=max(b,max(ridge(m,vec2(-12.3,10.),.95,vec2(-11.6,15.5),.55,2.4),ridge(m,vec2(-11.5,2.6),1.3,vec2(-12.8,-2.),.95,2.6)));
  b=max(b,max(ridge(m,vec2(-12.8,-2.),.95,vec2(-13.8,-8.),.5,2.5),ridge(m,vec2(-11.5,2.6),1.25,vec2(-8.6,1.85),.76,1.15)));
  b*=smoothstep(-5.6,-7.6,q.x); return .11*log(exp(max(a,0.)/.11)+exp(b/.11)-1.)*smoothstep(-5.8,-6.6,min(q.x,-6.6+max(d,0.)*-9.));
}
vec3 gully(vec2 p,vec2 dir){
  vec2 c=floor(p), f=p-c; vec4 s=vec4(0);
  for(int i=0;i<16;i++){ ivec2 g=ivec2(i%4-1,i/4-1); vec2 v=f-vec2(g)-dice(ivec2(c)+g,9).xy*.6-.2; float k=exp(-2.*dot(v,v)), a=6.28318*dot(v,dir); s+=vec4(cos(a),-sin(a)*6.28318*dir,1)*k; }
  return s.xyz/s.w;
}
void main(){
  vec2 q=(uv*2.-1.)*64., e=vec2(.08,0); float h=rise(q); vec2 g=vec2(rise(q+e)-rise(q-e),rise(q+e.yx)-rise(q-e.yx))/(2.*e.x);
  float amp=.105*smoothstep(.02,.4,h), f=.5; vec3 s=vec3(0);
  for(int i=0;i<6;i++){
    vec2 m=g+s.yz; float l=length(m); vec3 k=gully(q*f+float(i)*7.3,vec2(-m.y,m.x)/max(l,.01)*min(1.,l*5.)); float a=amp*min(1.,l*4.);
    s+=vec3(k.x,k.yz*f)*a; amp*=.46; f*=2.07;
  }
  h=max(h+s.x,0.); o=vec4(h,(g+s.yz)*smoothstep(0.,.02,h),s.x*9.);
}`;

/** Light of the whole sky over the town, one point for each direction. */
const DOME_FS = `${MAP}${AIR}${VIEW}${SCATTER}
in vec2 uv; out vec4 o;
void main(){
  float a=(uv.x-.5)*6.28318, e=uv.y*1.5708; vec3 D=vec3(cos(a)*cos(e),sin(a)*cos(e),max(sin(e),.03)), T;
  float b=(R+uH)*D.z, c0=uH*(2.*R+uH), t1=-b+sqrt(b*b-(uH-TOP)*(2.*R+uH+TOP));
  o=vec4(painted(air(D,b,c0,0.,t1,false,48,T)+vec3(.0035,.004,.006),D),1);
}`;

const GROUND_VS = `${MAP}${VIEW}${PLACE}
const float N=1536.; out vec3 P;
float bend(float u){ return 64.*u*(.3+.7*u*u); }
void main(){
  vec2 u=vec2(gl_VertexID>>1,gl_InstanceID+(gl_VertexID&1))/N*2.-1.; P=vec3(bend(u.x),bend(u.y),0); P.z=ground(P.xy); gl_Position=place(P);
}`;

const GROUND_FS = `${MAP}${NOISE}${CITY}${AIR}${VIEW}${SCATTER}${PLACE}${LIGHT}
in vec3 P; out vec4 o; uniform sampler2D uHome; uniform vec4 uHomeR; uniform vec2 uHomeAt;
const vec3 ROOFS[6]=vec3[](vec3(.33,.17,.11),vec3(.25,.17,.13),vec3(.36,.365,.35),vec3(.5,.5,.48),vec3(.2,.27,.36),vec3(.42,.4,.35));
void main(){
  if(uFlat) return; if(uFlip&&P.z<.004) discard;
  vec2 q=P.xy; float far=max(abs(q.x),abs(q.y)); vec3 j=dice(ivec2(gl_FragCoord.xy),int(uJit*4096.)); if(j.x<smoothstep(50.,63.,far)) discard;
  float lat=uHomeAt.y+q.y/111.195, lon=uHomeAt.x+q.x/(111.195*cos(radians(lat))), foot=distance(P,uCam)*uPx;
  vec4 ph=texture(uHome,vec2(lon-uHomeR.x,uHomeR.y-lat)/uHomeR.zw), H=texture(uHills,q/128.+.5);
  vec3 col=pow(ph.rgb,vec3(.92))*1.55; float grey=dot(col,vec3(.3,.5,.2)); col=max(mix(vec3(grey),col,1.05),0.);
  float wood=smoothstep(.02,.12,H.r), built=smoothstep(.3,.9,ph.a)*(1.-wood); vec3 n=normalize(vec3(-H.gb,1)), a=col;
  // Forest: crowns of trees, dry ridges and dark wet gullies.
  if(wood>0.){
    vec2 c=noise(q/.021)*smoothstep(.02,.006,foot)+.7*noise(q/.0085)*smoothstep(.008,.002,foot), d=fbm(q/.42,5,.62), k=noise(q/.055)*smoothstep(.04,.012,foot);
    // In the cool season the trees on the dry ridges stand brown, the wet gullies stay green.
    vec3 w=mix(vec3(.026,.05,.014),vec3(.095,.082,.042),smoothstep(-.1,1.1,.45+.8*d.x+.45*H.a+.5*k.x)); w*=1.+.5*c.x+.35*d.y+.5*k.y;
    a=mix(w,col*vec3(.72,.8,.6),.2); n=normalize(n+vec3(c,0)*.35*wood);
  }
  // Fields after the harvest: blocks of strips, each block with its own direction, trees along some of the edges.
  if(wood<1.){
    vec2 b=q/.52+.4*noise(q/1.1), c=floor(b), f=b-c; ivec2 id; float near=9., next=9.;
    for(int i=0;i<9;i++){ ivec2 g=ivec2(i%3-1,i/3-1); vec2 v=vec2(g)+dice(ivec2(c)+g,21).xy-f; float d=dot(v,v); if(d<near){ next=near; near=d; id=ivec2(c)+g; } else next=min(next,d); }
    vec3 r=dice(id,22); float t=r.x*3.14159; vec2 size=vec2(.03+.05*r.y,.08+.13*r.z), m=mat2(cos(t),sin(t),-sin(t),cos(t))*q, s=m/size;
    s.x+=dice(ivec2(floor(s.y),7)+id*31,23).x; vec2 k=floor(s); vec3 u=dice(ivec2(k)+id*97,24); s-=k;
    // Most strips of a block carry the same crop: stubble, green, turned earth, dry grass.
    float crop=u.z<.7?r.y:u.x; vec3 tint=crop<.42?vec3(.175,.152,.098):crop<.68?vec3(.066,.094,.034):crop<.84?vec3(.125,.098,.07):vec3(.21,.19,.145); tint*=.8+.4*u.y;
    float line=min(min(s.x,1.-s.x)*size.x,min(s.y,1.-s.y)*size.y), seen=smoothstep(.09,.025,foot);
    float row=step(u.z,.45)*smoothstep(.0055,.003,line+.002*noise(q/.006).x)+smoothstep(.09,.03,sqrt(next)-sqrt(near))*smoothstep(-.3,.3,noise(q/.05).x);
    vec3 land=col*vec3(.7,.83,.7); land=mix(land,tint*(.55+.45*clamp(dot(land,vec3(.3,.6,.1))/.1,.4,1.7)),seen*.85); land=mix(land,vec3(.035,.055,.02),clamp(row,0.,1.)*smoothstep(.03,.008,foot)*.9);
    land*=1.+.2*noise(q/.19).x; vec2 g=fbm(q/2.6,4,.6); land*=mix(vec3(1),vec3(.72,.88,.62),smoothstep(.0,.5,g.x));
    // Villages: roofs under trees, one dot for each. Around home only where the plan has lamps.
    float lamps=textureLod(uLampFar,q/18.+.5,5.5).g, inner=smoothstep(8.8,7.2,far+1.1*noise(q/1.9).x), lived=mix(1.,smoothstep(.002,.012,lamps),inner);
    vec2 h=m/vec2(.0135,.0165); vec3 v=dice(ivec2(floor(h)),25); h=fract(h)-.5; float spot=smoothstep(.45,.33,max(abs(h.x),abs(h.y))+.1*v.y);
    vec3 roof=ROOFS[int(v.x*5.99)]*(.8+.4*v.y), wild=mix(vec3(.042,.065,.022),vec3(.16,.14,.1),step(.78,v.y));
    float town=smoothstep(.0,.3,built+1.1*g.y-1.05+.95*inner)*built*lived, home=step(v.z,.12+.3*built);
    vec3 dots=mix(mix(wild,roof,home*spot),mix(vec3(.068,.082,.039),vec3(.36,.33,.29),.05+.22*built),smoothstep(.01,.03,foot)); land=mix(land,dots,town*.9);
    // Between the real houses: yards, gravel, grass, and from high up the small roofs that are not drawn one by one.
    float yard=inner*lived, dense=smoothstep(.01,.11,lamps)*yard*smoothstep(.0012,.0045,foot); vec2 e=noise(q/.011)+.6*noise(q/.004)*smoothstep(.003,.001,foot), turf=noise(q/.0011)*smoothstep(.0009,.0003,foot)+.8*noise(q/.0004)*smoothstep(.0004,.00015,foot);
    land=mix(land,mix(mix(vec3(.16,.14,.1),vec3(.2,.205,.195),dense),vec3(.05,.075,.025),smoothstep(-.35,.25,e.x+.5*turf.x+.6*noise(q/.09).x-.4*dense))*(1.+.2*e.y+.35*turf.y),yard);
    land=mix(land,roof,step(v.z,.62*dense)*spot);
    // Small trees and bushes, which are not drawn one by one: seen from high up they close to a dark green cover, out in the fields to groves.
    float grove=smoothstep(.08,.3,.7*noise(q/.9+3.).x+.5*noise(q/.21).y+.3*noise(q/.06).x+.2*(r.z-.5));
    land=mix(land,vec3(.034,.055,.017),clamp(mix(grove,.42+.55*noise(q/.37+3.).x+.45*noise(q/.06).y-.12*dense,yard),0.,.85)*smoothstep(.0012,.005,foot));
    a=mix(land,a,wood);
  }
  vec3 c=shade(P,0.,n,a);
  // Seen from high up the lamps of the drawn town and villages are not all: the rest is in the photograph.
  if(uLamp>0.){ vec2 at=vec2(lon-uHomeR.x,uHomeR.y-lat)/uHomeR.zw; c+=city(q,ph.a,textureLod(uHome,at,4.3).a,textureLod(uHome,at,6.3).a,foot,vec3(0,0,1))*uLamp*.03*smoothstep(14.,50.,uH); }
  o=vec4(c,1);
}`;

const ROAD_VS = `${MAP}${VIEW}${PLACE}
layout(location=0) in vec4 ends; layout(location=1) in vec4 look; out vec3 P; out vec2 at; flat out float kind,wide;
void main(){
  float s=float(gl_VertexID&1), k=float(gl_VertexID>>1)*2.-1.; vec2 d=ends.zw-ends.xy; float l=length(d); d/=max(l,1e-6); kind=look.w; wide=look.z;
  float more=kind>2.5?0.:wide*.45; vec2 q=mix(ends.xy-d*more,ends.zw+d*more,s)+vec2(-d.y,d.x)*k*wide*.5;
  float lift=kind>2.5?.00012:kind>1.5?.00016:kind>.5?.0002:.00026; P=vec3(q,mix(look.x,look.y,s)+ground(q)+lift); at=vec2(s*l,k*wide*.5); vec4 e=abs(ends); gl_Position=max(max(e.x,e.y),max(e.z,e.w))>60.?vec4(2):place(P);
}`;
const ROAD_FS = `${MAP}${NOISE}${AIR}${VIEW}${SCATTER}${PLACE}${LIGHT}
in vec3 P; in vec2 at; flat in float kind,wide; out vec4 o; uniform sampler2D uMirror; uniform vec2 uRes; uniform float uMirrorOn;
WATER
void main(){
  if(uFlat) return;
  float foot=distance(P,uCam)*uPx; vec2 e=noise(P.xy/.013)+.5*noise(P.xy/.0031);
  if(kind>2.5&&kind<3.5){
    // The lamps along the moat lie on it as short broken streaks.
    vec3 w=water(P,.35); if(uLamp>0.){ float s=noise(P.xy/vec2(.021,.013)).x+.6*noise(P.xy/.0047).y; w=w*.25+uLamp*lampMap(P.xy)*.12*smoothstep(.12,.6,s); }
    o=vec4(w,1); return;
  }
  vec3 a=(kind<.5?vec3(.19,.185,.18):kind<1.5?vec3(.24,.235,.22):kind<2.5?mix(vec3(.36,.34,.3),vec3(.22,.21,.2),step(.4,fract(wide*7e4))):vec3(.2,.2,.19))*(1.+.13*e.x);
  // Seen from high up tar is darker than the roofs next to it.
  if(uNight<.5) a*=mix(1.,.5,smoothstep(.0015,.005,foot)); float side=wide*.5-abs(at.y);
  if(kind<1.5) a=mix(vec3(.32,.3,.27),a,smoothstep(.0012,.0015,side));
  if(kind<.5&&foot<.001){ float dash=step(fract(at.x/.012),.35), mid=smoothstep(.0002,.0001,abs(abs(at.y)-wide*.17))*dash+smoothstep(.0002,.0001,abs(abs(at.y)-.0004)); a=mix(a,vec3(.5),mid*.7*smoothstep(.001,.0004,foot)); }
  o=vec4(shade(P,0.,vec3(0,0,1),a),1);
}`;

/** The river: brown water that mirrors the sky and, seen flat, everything along its banks. */
const WATER = `
vec3 water(vec3 P,float calm){
  // The throws of all pictures of one frame are spread evenly over the waves: no grain is left.
  vec3 D=normalize(P-uCam), luck=dice(ivec2(gl_FragCoord.xy),5); vec2 j=fract(luck.xy+uJit*vec2(1,7)); float d=distance(P,uCam), foot=d*uPx;
  vec2 q=P.xy, w=noise(q/.0021+vec2(uTime*.5,0))*smoothstep(.002,.0004,foot)+.8*noise(q/.0068-vec2(0,uTime*.25))*smoothstep(.006,.001,foot);
  w=w*.02+sqrt(-2.*log(j.x+1e-4))*vec2(cos(j.y*6.283),sin(j.y*6.283))*.017; w*=calm*(1.+.7*noise(q/.09).x);
  vec3 n=normalize(vec3(w,1)), S=reflect(D,n); S.z=abs(S.z); // Seen flat, waves turn their sides to the eye: rough water never becomes a mirror.
  float f=.02+.6*pow(1.-max(-dot(D,n),0.),5.);
  S=normalize(S+vec3(0,0,.12)); vec3 sky=skyFrom(S); if(uNight>.5) sky+=vec3(.002);
  if(uMirrorOn>.5){
    // Small waves draw every light out into a long streak towards the eye.
    vec2 uv=gl_FragCoord.xy/uRes, side=normalize(vec2(-D.y,D.x)), e=normalize(D.xy); vec4 m=vec4(0);
    for(int i=0;i<8;i++){
      vec2 r=fract(luck.yz+(uJit+float(i))*vec2(.125,2.125)), g=w+sqrt(-2.*log(r.x+1e-4))*vec2(cos(r.y*6.283),sin(r.y*6.283))*.014*calm;
      vec2 s=vec2(dot(g,side)*max(-D.z,.04),dot(g,e))*2./uLens.xy*.5; m+=textureLod(uMirror,clamp(uv+clamp(s,-.25,.25),.002,.998),1.6);
    }
    m*=.125; sky=sky*(1.-m.a)+m.rgb;
  }
  vec3 body=shade(P,0.,vec3(0,0,1),vec3(.085,.078,.048));
  float g=max(dot(S,uKey),0.); vec3 key=uKey.z>0.?(uNight>.5?lightAt(.02,uKey.z)*MOON*uMoonK:sunAt(.02,uKey.z)):vec3(0);
  return mix(body,sky,f)+key*f*min(pow(g,900.)*260.,60.);
}`;
const RIVER_VS = `${MAP}${VIEW}${PLACE}
layout(location=0) in vec2 at; out vec3 P; out float edge; void main(){ edge=float(gl_VertexID&1)*2.-1.; P=vec3(at,.0001); gl_Position=place(P); }`;
const RIVER_FS = `${MAP}${NOISE}${AIR}${VIEW}${SCATTER}${PLACE}${LIGHT}
in vec3 P; in float edge; out vec4 o; uniform sampler2D uMirror; uniform vec2 uRes; uniform float uMirrorOn; ${WATER}
void main(){ if(uFlat) return; o=vec4(water(P,1.)*mix(.3,1.,smoothstep(0.,.2,1.-abs(edge)+.12*noise(P.xy/.011).x)),1); }`;

const SPLAT_VS = `layout(location=0) in vec4 at; layout(location=1) in vec3 tint; uniform vec3 uSheet; out vec2 k; flat out vec3 c;
void main(){ k=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*5.5; c=tint*at.w*2.5*step(.001,at.z); gl_Position=vec4((at.xy+k*.0085-uSheet.xy)/uSheet.z,0,1); }`;
const SPLAT_FS = `in vec2 k; flat in vec3 c; out vec4 o; void main(){ float r=dot(k,k); o=vec4(c*max(pow(1.+r,-1.5)-.0057,0.),1); }`;

/** Adds one picture to the frame. On the way the air between eye and ground gets its light. */
export const VALLEY_AIR = `
uniform sampler2D uDepth,uLampWide,uDome; uniform float uNear,uTownK,uNight;
// By day the haze of the dry season makes the horizon pale and the far hills soft.
vec3 pale(vec3 c,vec3 D,float t){
  float k=uNight>.5?0.:smoothstep(3.,.6,uH); if(k<=0.) return c;
  float up=t>1e3?sqrt(D.z*D.z+.0006):D.z, way=abs(up)<1e-4?t:(1.-exp(-clamp(up*t/1.2,-9.,9.)))/up*1.2, T=exp(-.045*k*way*exp(-uH/1.2));
  return mix(textureLod(uDome,vec2(.5),9.).rgb*1.15+sunAt(.5,uSun.z)*(hg(dot(D,uSun),.6)+.1),c,T);
}
vec3 through(vec3 c,vec2 uv){
  float z=texture(uDepth,uv).r; vec3 D=viewRay(uv), T, sum; if(z>=1.) return pale(c,D,1e4);
  float t=uNear/(1.-z)/max(-dot(D,uView[2]),.01), b=(R+uH)*dot(uUp,D), c0=uH*(2.*R+uH);
  sum=air(D,b,c0,0.,t,uH>3.,14,T);
  // From high up a camera with a filter against haze.
  float clear=mix(1.,.2,smoothstep(1.5,8.,uH)); sum*=clear; T=mix(vec3(1),T,clear);
  // Smoke of the cool season lies low; the town lights it from below.
  float top=uCam.z>.5?clamp((uCam.z-.5)/max(-D.z,.02),0.,t):0.; vec3 glow=vec3(0); float deep=0.;
  for(int i=0;i<8;i++){
    float s=(float(i)+dither(gl_FragCoord.yx))/8., x=mix(top,t,s), w=(t-top)/8.; vec3 P=uCam+D*x; P.z+=.5*dot(P.xy,P.xy)/R;
    float k=.055*exp(-max(P.z,0.)/.16)*w; deep+=k; glow+=k*exp(-deep)*textureLod(uLampWide,P.xy/18.+.5,5.+P.z*3.).rgb*step(max(abs(P.x),abs(P.y)),9.);
  }
  // Far hills and lamps sink into the low sky.
  float far=uPaint*smoothstep(6.,1.5,uH)*(1.-exp(-t/16.)); c=mix(c,uLow*.55,far);
  return pale(c*T*exp(-deep*.6)+sum+glow*uTownK*mix(1.,2.2,smoothstep(1.5,8.,uH)),D,t);
}`;

/** Middle of the sky dome at the ground: what the camera of the light sees. */
const flat = (dir: Vec3): number[] => {
  const right = normalize([dir[1] + 1e-4, -dir[0], 0]);
  const up: Vec3 = [
    dir[1] * right[2] - dir[2] * right[1],
    dir[2] * right[0] - dir[0] * right[2],
    dir[0] * right[1] - dir[1] * right[0],
  ];
  return [...right, ...up, ...dir];
};

/** Draws what stands on the ground. */
type Pass = (uniforms: Record<string, Uniform>) => void;

export function createValley(
  g: Gl,
  noise: Texture,
  weather: Weather,
  plan: Plan,
  home: Texture,
  homeBox: readonly number[],
) {
  const { gl } = g;
  const hills = g.texture("rgba16f", 4096, 4096, { mips: true });
  const bake = g.program(SCREEN_VS, HILLS_FS);
  g.tiles(g.target(hills), () => {
    bake({ uRnd: noise });
  });
  g.mips(hills);

  const splat = g.program(SPLAT_VS, SPLAT_FS);
  const spots = g.buffer(plan.lamps, [4, 3], 1);
  const count = plan.lamps.length / 7;
  const lit = (sheet: number[]) => {
    const t = g.texture("r11g11b10f", 4096, 4096, { mips: true });
    g.bind(g.target(t));
    splat({ uSheet: sheet });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindVertexArray(spots);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    gl.disable(gl.BLEND);
    g.mips(t);
    g.wait();
    return t;
  };
  const lampFar = lit([0, 0, TOWN]);
  const lampNear = lit([-0.35, 0, 1.2]);
  const dome = g.texture("rgba16f", 16, 8, { mips: true });
  const domeTarget = g.target(dome);
  const doming = g.program(SCREEN_VS, DOME_FS);
  let domed = false;

  const shadow = () => {
    const t = g.texture("depth", 4096, 4096, { compare: true });
    return { t, at: g.target(null, t) };
  };
  const [key, sky] = [shadow(), shadow()];
  // A map must not be read while it is drawn.
  const blank = g.texture("depth", 1, 1, { compare: true });

  const ground = g.program(GROUND_VS, GROUND_FS);
  const road = g.program(ROAD_VS, ROAD_FS.replace("WATER", WATER));
  const river = g.program(RIVER_VS, RIVER_FS);
  const roadVao = g.buffer(plan.roads, [4, 4], 1);
  const strip = RIVER.flatMap(([x, y], i) => {
    const [a, b] = [RIVER[Math.max(0, i - 1)]!, RIVER[Math.min(RIVER.length - 1, i + 1)]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, ny] = [(-(b[1] - a[1]) / l) * bank(y), ((b[0] - a[0]) / l) * bank(y)];
    return [x + nx, y + ny, x - nx, y - ny];
  });
  const riverVao = g.buffer(new Float32Array(strip), [2]);

  /** All light maps for one picture; returns what every shader of the valley needs to know. */
  function light(
    view: Record<string, Uniform>,
    sunUp: boolean,
    keyDir: Vec3,
    skyDir: Vec3,
    focus: Vec3,
    warp: number,
    casts: Pass,
  ) {
    if (!domed) {
      g.bind(domeTarget);
      doming({
        ...view,
        uAir: weather.air,
        uH: 0.05,
        uCam: [0, 0, 0.05],
        uUp: [0, 0, 1],
        uJit: 0.5,
      });
      g.screen();
      g.mips(dome);
      domed = true;
    }
    const common: Record<string, Uniform> = {
      ...view,
      uRnd: noise,
      uAir: weather.air,
      uHills: hills,
      uDome: dome,
      uLampFar: lampFar,
      uLampNear: lampNear,
      uFocus: focus,
      uWarp: warp,
      uKey: keyDir,
      uKeyAim: flat(keyDir),
      uSkyDir: skyDir,
      uSkyAim: flat(skyDir),
      uNight: sunUp ? 0 : 1,
    };
    gl.enable(gl.DEPTH_TEST);
    for (const [map, dir] of [
      [key, keyDir],
      [sky, skyDir],
    ] as const) {
      g.bind(map.at);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      if (dir[2] <= 0) continue;
      const pass = {
        ...common,
        uFlat: 1,
        uFlip: 0,
        uAim: flat(dir),
        uKeyMap: blank,
        uSkyMap: blank,
      };
      hillsOnly(pass);
      casts(pass);
    }
    gl.disable(gl.DEPTH_TEST);
    return { ...common, uFlat: 0, uFlip: 0, uAim: flat(skyDir), uKeyMap: key.t, uSkyMap: sky.t };
  }
  const hillsOnly = (u: Record<string, Uniform>) => {
    ground({ ...u, uHome: home, uHomeR: homeBox, uHomeAt: [99.0045, 18.788] });
    gl.bindVertexArray(spots);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * 1537, 1536);
  };

  /** Land, streets and water into the bound target. */
  function draw(u: Record<string, Uniform>, mirror: Target | null) {
    hillsOnly(u);
    const more = { ...u, uMirrorOn: mirror ? 1 : 0, uMirror: mirror?.tex ?? dome };
    road(more);
    gl.bindVertexArray(roadVao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, plan.roads.length / 8);
    river(more);
    gl.bindVertexArray(riverVao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, strip.length / 2);
  }
  return { light, land: hillsOnly, draw, lampFar };
}

/** The place on the ground that the light maps draw finest: where the camera looks, but never too far away. */
export function focusOf(pos: Vec3, view: number[]): { focus: Vec3; warp: number } {
  const [x, y, z] = [-view[6]!, -view[7]!, -view[8]!];
  const way = Math.min(pos[2] / Math.max(-z, 0.02), pos[2] * 1.6 + 0.35);
  return {
    focus: [pos[0] + x * way, pos[1] + y * way, 0],
    warp: clamp(pos[2] * 1.1 + 0.3, 0.3, 60),
  };
}
