/** Shared shader pieces: the map projection, noise and the thin air around the planet. */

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
}`;

/** Thin air, thicker than nature by `THICK` so that the rim reads on a screen. Heights in kilometres. */
export const AIR = `
const float TOP=130., THICK=1.4;
const vec3 RAY=vec3(5.8,13.5,33.1)*1e-3/THICK, OZONE=vec3(.65,1.88,.085)*.45e-3/THICK;
const float HAZE=.9e-3;
vec3 density(float h){ return vec3(exp(-h/(8.*THICK)),exp(-h/(1.6*THICK)),max(0.,1.-abs(h-26.*THICK)/(15.*THICK))); }
vec3 extinct(vec3 d){ return RAY*d.x+HAZE*1.1*d.y+OZONE*d.z; }
vec2 airUv(float h,float mu){ return vec2(clamp((mu+.35)/.85,0.,1.),sqrt(clamp(h/TOP,0.,1.))); }`;

/**
 * Colours of the painting are given as they look on screen; `ink` finds the scene light that the film curve turns into
 * them.
 */
export const INK = `
vec3 ink(vec3 c){ c=pow(clamp(c,0.,.97),vec3(2.2)); vec3 a=2.51-2.43*c, b=.03-.59*c; return (sqrt(b*b+.56*a*c)-b)/(2.*a)/.62; }
vec3 hazy(float d){ return mix(vec3(.255,.41,.565),vec3(.195,.33,.465),smoothstep(.9,2.2,d)); }`;
