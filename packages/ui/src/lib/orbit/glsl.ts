/** Shared shader pieces: the map projection, noise, the camera and the thin air around the planet. */

export const MAP = `
const float R=6371.;
// Map kilometres to a unit vector in the home frame, and back.
vec3 fromMap(vec2 q){ q/=R; float r=dot(q,q); return vec3(q*sqrt(max(0.,1.-.25*r)),1.-.5*r); }
vec2 toMap(vec3 p){ return p.xy*R*inversesqrt(max(1e-4,.5*(1.+p.z))); }`;

/** Two independent gradient noises per call from one 256x256 table of random directions. */
export const NOISE = `
uniform sampler2D uRnd;
vec2 noise(vec2 x){
  ivec2 i=ivec2(floor(x)); vec2 f=x-floor(x), u=f*f*f*(f*(f*6.-15.)+10.);
  vec4 a=texelFetch(uRnd,i&255,0)*2.-1., b=texelFetch(uRnd,(i+ivec2(1,0))&255,0)*2.-1.;
  vec4 c=texelFetch(uRnd,(i+ivec2(0,1))&255,0)*2.-1., d=texelFetch(uRnd,(i+1)&255,0)*2.-1.;
  vec2 fb=f-vec2(1,0), fc=f-vec2(0,1), fd=f-1.;
  return mix(mix(vec2(dot(a.xy,f),dot(a.zw,f)),vec2(dot(b.xy,fb),dot(b.zw,fb)),u.x),
             mix(vec2(dot(c.xy,fc),dot(c.zw,fc)),vec2(dot(d.xy,fd),dot(d.zw,fd)),u.x),u.y);
}
const mat2 TURN=mat2(1.6,1.2,-1.2,1.6);
vec2 fbm(vec2 x,int n,float gain){
  vec2 s=vec2(0); float a=1.;
  for(int i=0;i<n;i++){ s+=a*noise(x); x=TURN*x+17.3; a*=gain; }
  return s;
}
// Sharp crests: mountains and wind-torn cloud.
float ridged(vec2 x,int n,float gain){
  float s=0., a=1., w=1.;
  for(int i=0;i<n;i++){ float r=1.-abs(noise(x).x)*2.2; r=max(r,0.); r*=r*w; w=clamp(r*1.6,0.,1.); s+=a*r; x=TURN*x+9.1; a*=gain; }
  return s;
}
// Distance to the nearest and second nearest random point: cells.
vec2 cells(vec2 x){
  ivec2 i=ivec2(floor(x)); vec2 f=x-floor(x), m=vec2(9);
  for(int k=0;k<9;k++){
    ivec2 g=ivec2(k%3-1,k/3-1);
    vec2 r=vec2(g)+texelFetch(uRnd,(i+g)&255,0).xy-f; float d=dot(r,r);
    m=d<m.x?vec2(d,m.x):vec2(m.x,min(m.y,d));
  }
  return sqrt(m);
}
// Three random numbers for a cell of any grid; unlike the table they never repeat.
vec3 dice(ivec2 c,int k){
  uvec3 v=uvec3(c,k)*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u;
  v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return vec3(v)*(1./4294967296.);
}`;

/** Needs NOISE. The light of a town as the satellite saw it, broken up into single lamps where it is seen closer than that. */
export const CITY = `
// Few strong lamps, many weak ones. Mean one.
float lamps(vec2 q,float cell,float foot,int seed){
  vec2 c=floor(q/cell), f=q/cell-c; float s=max(.5*foot/cell,.02), k=0.; if(s>.6) return 1.;
  for(int i=0;i<9;i++){
    ivec2 g=ivec2(i%3-1,i/3-1); vec3 r=dice(ivec2(c)+g,seed); vec2 d=vec2(g)+r.xy-f; float w=r.z*r.z; w*=w*w*7.;
    k+=w*exp(-.5*dot(d,d)/(s*s));
  }
  return mix(k/(6.283*s*s),1.,smoothstep(.3,.6,s));
}
// net: light along the real main roads, how much that map counts here, how far the heart of the town stands out.
// a: the photograph, near1 and wide1: the same more and more blurred. Its city hearts are burnt out; the blur gives them their height back.
vec3 city(vec2 q,float a,float near1,float wide1,float foot,vec3 net){
  float e=a*a*(1.+1.5*near1*near1+2.*wide1*wide1), point=1., r2=dot(q+vec2(.6,0),q+vec2(.6,0));
  // At home the photograph is white for twenty kilometres; the heart of the town is around the moat.
  e*=mix(1.,.3+1.5*exp(-r2/22.),smoothstep(1400.,150.,r2));
  e*=net.z;
  // Closer, a city is golden with white streets, not one white spot.
  e/=1.+1.5*e*smoothstep(4.,1.,foot)*smoothstep(150.,1400.,r2);
  if(foot<4.){
    // The closer, the smaller the parts: no lamp is as strong as a whole village.
    vec3 k=vec3(.14,.2,.26)*smoothstep(vec3(.02),vec3(.09),foot/vec3(3.1,1.13,.41));
    point=k.x*lamps(q,3.1,foot,1)+k.y*lamps(q+.7,1.13,foot,2)+k.z*lamps(q+.3,.41,foot,3)+(.84-k.x-k.y-k.z)*lamps(q,.157,foot,4)+.16*lamps(q,.061,foot,5);
    // Fields, parks and water leave gaps, markets and factories stand out.
    float gaps=smoothstep(.15,.6,a)*smoothstep(3.,1.,foot); if(gaps>0.) point*=mix(1.,clamp(.95+1.7*fbm(q/5.3,5,.62).x,.12,2.4),gaps);
    point=mix(point,point*.42+net.x*7.,net.y);
  }
  vec3 r=dice(ivec2(floor(q/.8)),7); float warm=clamp(.52+.5*noise(q/7.).x+.25*(r.x-.5)*smoothstep(1.5,.5,foot)-.35*wide1,0.,1.);
  return mix(vec3(1.,.8,.56),vec3(1.,.5,.16),warm)*e*point;
}`;

/** What every shader knows about the camera. `uLens` = half width, half height at distance one, then the lens shift. */
export const VIEW = `
uniform vec3 uCam,uUp,uSun,uMoon; uniform mat3 uView; uniform vec4 uLens; uniform float uH;
vec3 viewRay(vec2 uv){ return normalize(uView*vec3((uv*2.-1.-uLens.zw)*uLens.xy,-1.)); }`;

/**
 * Thin air, thicker than nature by `THICK` so that the rim reads on a screen. Heights in kilometres. `air` walks along
 * a ray and adds up the light of sun and moon that the air throws towards the eye; `uJit` moves the steps, so that many
 * pictures together show no bands.
 */
export const AIR = `
const float TOP=130., THICK=1.4;
const vec3 RAY=vec3(5.8,13.5,33.1)*1e-3/THICK, OZONE=vec3(.65,1.88,.085)*.45e-3/THICK;
const float HAZE=.9e-3;
const vec3 SUN=vec3(3.1,3.,2.9), MOON=vec3(.15,.2,.3);
vec3 density(float h){ return vec3(exp(-h/(8.*THICK)),exp(-h/(1.6*THICK)),max(0.,1.-abs(h-26.*THICK)/(15.*THICK))); }
vec3 extinct(vec3 d){ return RAY*d.x+HAZE*1.1*d.y+OZONE*d.z; }
vec2 airUv(float h,float mu){ return vec2(clamp((mu+.35)/.85,0.,1.),sqrt(clamp(h/TOP,0.,1.))); }`;

/** Needs MAP, VIEW and AIR. */
export const SCATTER = `
uniform sampler2D uAir; uniform float uJit,uMoonK;
vec3 lightAt(float h,float mu){ return texture(uAir,airUv(h,mu)).rgb; }
// A low sun, warmer than the thin table alone makes it: dust and smoke of the dry season.
// The last light is salmon, as on photographs: the thin model alone would let it sink to a dark red.
// The sky of the last seconds has the colours of the page that follows: near the horizon, a little higher, high up.
uniform vec3 uLow,uMid,uHigh; uniform float uPaint,uFill;
vec3 painted(vec3 c,vec3 D){ float s=max(D.z,0.); return mix(c,mix(mix(uLow,uMid,smoothstep(0.,.09,s)),uHigh,smoothstep(.05,.3,s)),uPaint*smoothstep(6.,1.5,uH)); }
vec3 sunAt(float h,float mu){ vec3 s=lightAt(h,mu)*SUN*mix(vec3(1.3,1.,.2),vec3(1.),smoothstep(-.03,.27,mu)); return max(s,s.r*vec3(1.,.46,.27)); }
float hg(float c,float g){ return .25*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5); }
float dither(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))+uJit); }
// Light that comes from the rest of the sky and from the ground: it keeps the air bright after sunset. Only near the
// ground, the rim of the earth is right without it.
vec3 again(float mu){ return SUN*mix(vec3(.14,.115,.2),vec3(.09,.13,.2),smoothstep(-.02,.2,mu))/(1.+exp((.06-mu)*22.))*smoothstep(700.,40.,uH); }
// Light from t0 to t1 along the ray; T: what is left of the light from behind. b, c0: the sphere of the ground.
vec3 air(vec3 D,float b,float c0,float t0,float t1,bool hit,int steps,out vec3 T){
  vec3 sum=vec3(0), deep=vec3(0); float mid=clamp(-b,t0,t1), cs=dot(D,uSun), cm=dot(D,uMoon), j=dither(gl_FragCoord.xy);
  float rs=.1875*(1.+cs*cs)+.05, ms=hg(cs,.72), rm=.1875*(1.+cm*cm)+.05, mm=hg(cm,.6);
  for(int i=0;i<steps;i++){
    float x=(float(i)+j)/float(steps), t, w;
    if(hit){ float y=1.-x; t=t1-(t1-t0)*y*y; w=2.*(t1-t0)*y/float(steps); }
    else { float y=2.*x-1., l=y<0.?mid-t0:t1-mid; t=mid+l*y*abs(y); w=4.*abs(y)*l/float(steps); }
    float r2=c0+t*(2.*b+t), h=max(0.,r2/(sqrt(r2+R*R)+R)); vec3 n=(uCam+D*t+vec3(0,0,R))/(R+h);
    vec3 d=density(h), e=extinct(d)*w; deep+=e*.5; vec3 L=exp(-deep); deep+=e*.5;
    sum+=L*w*(again(dot(n,uSun))*(RAY*d.x+HAZE*d.y)+lightAt(h,dot(n,uSun))*SUN*(RAY*d.x*rs+HAZE*d.y*ms)+lightAt(h,dot(n,uMoon))*uMoonK*vec3(.23,.27,.33)*1.3*(RAY*d.x*rm+HAZE*d.y*mm));
  }
  T=exp(-deep); return sum;
}`;

/** Points of light and stars: the middle of a small round spot, which keeps its energy whatever its size. */
export const SPOT_FS = `in vec2 k; flat in vec3 tint; out vec4 o; void main(){ o=vec4(tint*(exp(-.5*dot(k,k))-.002),0); }`;

/** Where a point of the valley lands: on the screen, or on a light map that is finer in the middle than at its edge. Needs MAP and VIEW. */
export const PLACE = `
uniform sampler2D uHills; uniform float uNear,uWarp,uTime,uPx; uniform bool uFlat,uFlip; uniform vec3 uFocus; uniform mat3 uAim;
float ground(vec2 q){ return textureLod(uHills,q/128.+.5,0.).r; }
vec4 place(vec3 P){
  P.z-=.5*dot(P.xy,P.xy)/R;
  if(uFlat){ vec3 l=(P-uFocus)*uAim; return vec4(l.xy/(uWarp+length(l.xy)),-l.z/80.,1); }
  if(uFlip) P.z=-P.z; vec3 v=(P-uCam)*uView; return vec4(v.xy/uLens.xy-uLens.zw*v.z,-v.z-2.*uNear,-v.z);
}`;

/**
 * Light in the valley: sun or moon with a shadow map, one direction of the sky with its own map (many pictures together
 * make the soft light of the whole sky), light that comes back from the ground, and the lamps. Needs MAP, VIEW, AIR,
 * SCATTER and PLACE.
 */
export const LIGHT = `
uniform sampler2DShadow uKeyMap,uSkyMap; uniform mat3 uKeyAim,uSkyAim; uniform vec3 uKey,uSkyDir; uniform float uNight,uLamp;
uniform sampler2D uDome,uLampFar,uLampNear; const vec3 NEAR=vec3(-.35,0,1.2);
float open(sampler2DShadow m,mat3 aim,vec3 P,vec3 n){
  P.z-=.5*dot(P.xy,P.xy)/R; vec3 l=(P-uFocus)*aim; float r=uWarp+length(l.xy), texel=r*r/uWarp/2048.;
  l=(P+n*texel*1.6-uFocus)*aim; return texture(m,vec3(l.xy/(uWarp+length(l.xy))*.5+.5,.5-.5*(l.z+texel)/80.));
}
vec3 lampMap(vec2 q){
  vec2 a=(q-NEAR.xy)/NEAR.z, f=abs(q)/9.; float e=max(abs(a.x),abs(a.y));
  vec3 c=texture(uLampFar,q/18.+.5).rgb*step(max(f.x,f.y),1.); return e<1.?mix(texture(uLampNear,a*.5+.5).rgb,c,smoothstep(.9,1.,e)):c;
}
// up: height over the ground; the lamps stand 8 m high and shine down.
vec3 lampLight(vec3 P,float up,vec3 n){
  // From high up the lit streets count for more than the lamps themselves.
  return uLamp*(1.+1.2*smoothstep(3.,9.,uH))*lampMap(P.xy+n.xy*.0022)*(n.z>.6?mix(1.,.07,smoothstep(.001,.0045,up)):.5*exp(-up/.007)+.03);
}
vec3 skyFrom(vec3 d){ return textureLod(uDome,vec2(atan(d.y,d.x)/6.28318+.5,asin(clamp(d.z,0.,1.))/1.5708),0.).rgb; }
vec3 shade(vec3 P,float up,vec3 n,vec3 a){
  float k=dot(n,uKey), s=dot(n,uSkyDir); vec3 key=vec3(0), all=textureLod(uDome,vec2(.5),9.).rgb;
  if(uKey.z>.0) key=uNight>.5?lightAt(P.z+.02,uKey.z)*MOON*uMoonK:sunAt(P.z+.02,uKey.z);
  vec3 dim=uNight>.5?sqrt(a)*.5:a, c=dim*all*.22*uFill;
  if(k>0.) c+=dim*key*k*open(uKeyMap,uKeyAim,P,n);
  if(s>0.) c+=dim*2.*uFill*s*skyFrom(uSkyDir)*open(uSkyMap,uSkyAim,P,n);
  return c+a*(key*max(uKey.z,0.)*.17*(.6-.4*n.z)+lampLight(P,up,n));
}`;
