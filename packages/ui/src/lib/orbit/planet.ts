import { AIR, INK, MAP, NOISE } from "./glsl";

/**
 * What every shader knows about the camera. `uLens` = half width, half height at distance one, then the lens shift.
 * `haze`: how much the evening mist hides over a distance. It lies low in the valley, so from above there is little of it.
 */
export const VIEW = `
uniform vec3 uCam,uUp,uSun,uMoon; uniform mat3 uView; uniform vec4 uLens; uniform float uH;
vec3 viewRay(vec2 uv){ return normalize(uView*vec3((uv*2.-1.-uLens.zw)*uLens.xy,-1.)); }
float haze(float d){ float k=max(uH,.001)/.15; return 1.-exp(-d*.62*(1.-exp(-k))/k); }`;

/** Ground and cloud maps: the sharp square near home over the wide one. */
const PATCHES = `
uniform sampler2D uFarG,uFarS,uNearG,uNearS; uniform vec3 uFarR,uNearR;
float inNear(vec2 q){ vec2 e=abs(q-uNearR.xy)/uNearR.z; return smoothstep(.99,.84,max(e.x,e.y)); }
vec2 patchUv(vec2 q,vec3 r){ return (q-r.xy)/(2.*r.z)+.5; }`;

export const STAR_VS = `${VIEW}
layout(location=0) in vec3 dir; layout(location=1) in vec2 look; uniform vec2 uRes; uniform float uFocal; out vec2 k; flat out vec3 tint;
void main(){
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vec3 v=dir*uView; float s=.62+.16*min(2.5,sqrt(look.x));
  gl_Position=v.z>-.05?vec4(2):vec4(v.xy/(uLens.xy*-v.z)+uLens.zw+c*s*7./uRes,0,1); k=c*3.5;
  tint=mix(vec3(1.,.8,.58),vec3(.72,.85,1.),look.y)*look.x/(s*s);
}`;
export const GLOW_FS = `in vec2 k; flat in vec3 tint; out vec4 o; void main(){ o=vec4(tint*(exp(-.5*dot(k,k))-.002),0); }`;

/** Four layers of broken cloud that the camera falls through. They open along its line of sight, so the town stays clear. */
const DECK = `
const vec4 DECKS=vec4(3.4,6.,10.,16.);
float deck(vec2 p,float h,int n){
  float off=length((p-mix(vec2(-2.2,-.5),uCam.xy,h/uH))*vec2(.6,1.))*uH/(uH-h);
  return smoothstep(0.,.5,fbm(p/(5.+.4*h)+h*1.3+vec2(uTime*.01,3.),n,.56).x+.38*smoothstep(3.5,18.,off)-.36)*smoothstep(.1,.1+h*.35,uH-h)*smoothstep(140.,55.,uH)*(1.-h*.035);
}
`;

/**
 * The lights of the night. Each one keeps its energy: small and dim from far away, a disc with a white heart from near.
 * Water, thick cloud, daylight and the curve of the planet put it out.
 */
export const LIGHT_VS = `${MAP}${VIEW}${PATCHES}
layout(location=0) in vec2 seat; layout(location=1) in vec3 look;
#ifdef MOVE
layout(location=2) in vec4 trip;
#endif
uniform sampler2D uRelief; uniform vec2 uRes; uniform float uFocal,uGain,uDot,uRise,uCheck,uHole,uFlip,uTime,uStory; uniform vec3 uReal; out vec2 k; flat out vec3 tint;
${NOISE}${DECK}
void main(){
  vec2 at=seat;
#ifdef MOVE
  at=mix(seat,trip.xy,fract(trip.z+uTime*trip.w));
#endif
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; gl_Position=vec4(2); k=c*3.2; tint=vec3(0);
  float r2=dot(at,at)/(R*R); vec3 P=vec3(at*sqrt(max(0.,1.-.25*r2)),-.5*r2*R), n=vec3(P.xy/R,1.+P.z/R);
  if(uRise>0.) P.z=(P.z+uRise*textureLod(uRelief,at/90.+.5,0.).r+(look.z<0.?.0003:.0052))*uFlip;
  vec3 V=P-uCam; float d=length(V), mv=-dot(n,V)/d; vec3 v=V*uView;
  float day=dot(n,uSun);
  if(mv<.015||v.z>-1e-4||day>.06) return;
  // The photographed lights replace the drawn towns that are far from home; the boats stay.
  bool boat=look.y>1.5||look.y<0.; float own=boat?1.:1.-uReal.x*smoothstep(uReal.y,uReal.z,length(at)); if(own<=0.) return;
  vec2 q=at; float w=inNear(q);
  if(uCheck>0.){
    float land=mix(textureLod(uFarG,patchUv(q,uFarR),0.).a,textureLod(uNearG,patchUv(q,uNearR),0.).a,w);
    if((land<.45)!=boat) return;
  }
  // The cloud above it, where the line of sight goes through.
  vec2 lean=(V.xy/d)*(6./mv); float lod=1.5;
  float cloud=mix(textureLod(uFarS,patchUv(q-lean,uFarR),lod).r,textureLod(uNearS,patchUv(q-lean,uNearR),lod+1.).r,w)*smoothstep(3.,9.,uH);
  cloud=smoothstep(.04,.75,cloud);
  float px=uFocal/d, e=look.x*uGain*px*px*exp(-min(.17/max(mv,.04),d*.045))*smoothstep(.05,-.07,day)*(1.-.8*uStory*haze(d));
  vec3 hot=vec3(1.,.83,.56), gold=vec3(1.,.6,.235), deep=vec3(1.,.36,.075);
  vec3 col=look.y<0.?vec3(.72,.9,1.):look.y>2.5?vec3(1.,.09,.03):look.y>1.5?vec3(.27,1.,.47):look.y<.5?mix(deep,gold,look.y*2.):mix(gold,hot,look.y*2.-1.);
  col=mix(col,vec3(1.,.42,.13)*dot(col,vec3(.4)),smoothstep(.35,.04,mv)*.5);
  float s2=uDot*uDot+pow(look.z*px,2.)+pow(cloud*4.5*px,2.);
  e*=own*mix(1.,.1,cloud)*(dot(at,at)<150.?1.-uHole:1.);
  if(uH<140.) for(int i=0;i<4&&uH>DECKS[i];i++) e*=1.-deck(mix(at,uCam.xy,DECKS[i]/uH),DECKS[i],3);
  float peak=e/(6.283*s2); if(peak>7.){ s2*=pow(peak/7.,.72); peak=e/(6.283*s2); }
  if(peak<.0012) return;
  gl_Position=vec4(v.xy/(uLens.xy*-v.z)+uLens.zw+c*sqrt(s2)*6.4/uRes,1.-.003/max(-v.z-.003,.002),1); tint=col*peak;
}`;

/**
 * Planet, clouds, air and the glow line above it. `LOW` adds what only matters close to the ground: mountains, the city
 * and the painted night sky.
 */
export const PLANET_FS = `${MAP}${NOISE}${AIR}${INK}${VIEW}${PATCHES}
in vec2 uv; out vec4 o;
uniform sampler2D uAir,uGlow; uniform float uPx,uShow,uTime,uBump;
const vec3 SUN=vec3(3.1,3.,2.9), MOON=vec3(.15,.2,.3);
vec3 lightAt(float h,float mu){ return texture(uAir,airUv(h,mu)).rgb; }
// A low sun, warmer than the thin table alone makes it: dust and smoke of the dry season.
// The last light is salmon, as on photographs: the thin model alone would let it sink to a dark red.
vec3 sunAt(float h,float mu){ vec3 s=lightAt(h,mu)*SUN*mix(vec3(1.3,1.,.2),vec3(1.),smoothstep(-.03,.27,mu)); return max(s,s.r*vec3(1.,.46,.27)); }
#ifdef LOW
vec4 ground(vec2 q){ return mix(texture(uFarG,patchUv(q,uFarR)),texture(uNearG,patchUv(q,uNearR)),inNear(q)); }
#else
uniform sampler2D uFarN,uNearN; uniform float uNew;
vec4 ground(vec2 q){
  vec2 a=patchUv(q,uFarR), b=patchUv(q,uNearR); float w=inNear(q); vec4 c=mix(texture(uFarG,a),texture(uNearG,b),w);
  return uNew>0.?mix(c,mix(texture(uFarN,a),texture(uNearN,b),w),uNew):c;
}
#endif
vec4 sky(vec2 q){ return mix(texture(uFarS,patchUv(q,uFarR)),texture(uNearS,patchUv(q,uNearR)),inNear(q)); }
float hg(float c,float g){ return .25*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5); }
float dither(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float spark(vec3 n,vec3 D,vec3 L,float rough){
  vec3 h=normalize(L-D); float a=rough*rough, x=max(dot(n,h),0.), d=x*x*(a*a-1.)+1., f=.02+.98*pow(1.-max(dot(h,L),0.),5.);
  return f*a*a/(d*d)*.25*smoothstep(-.02,.06,dot(n,L));
}
#ifdef LOW
uniform sampler2D uRelief,uC0g,uC0l,uC1g,uC1l,uC2g,uC2l,uMirror; uniform vec3 uC0r,uC1r,uC2r; uniform float uMirrorK,uStory;
${DECK}
float relief(vec2 q){ return texture(uRelief,q/90.+.5).r; }
vec3 paintedSky(vec3 D){
  float e=max(D.z,0.), m=dot(D,uMoon);
  vec3 c=mix(mix(vec3(.263,.44,.59),vec3(.15,.245,.375),smoothstep(0.,.17,e)),vec3(.05,.085,.15),smoothstep(.14,.75,e));
  c+=vec3(.05,.075,.085)*pow(max(m,0.),60.)+vec3(.09,.12,.12)*pow(max(m,0.),900.);
  // Two banks of cloud with moonlit rims.
  vec2 p=D.xy/(e+.16)*1.5+vec2(uTime*.01,0); vec2 n=fbm(p*vec2(1.,1.35)+3.7,6,.54);
  float k=n.x+.16-abs(e-.17)*1.1, b=smoothstep(.02,.42,k), rim=smoothstep(.02,.2,k)-smoothstep(.12,.5,k);
  c=mix(c,vec3(.31,.42,.53)*(1.+.35*n.y),b*.85)+vec3(.1,.115,.12)*rim*(.35+1.4*pow(max(m,0.),6.));
  float disc=smoothstep(.99977,.99981,m); if(disc>0.){ vec2 f=vec2(dot(D,normalize(cross(vec3(0,0,1),uMoon))),D.z-uMoon.z)*46.; vec2 s=fbm(f*1.7+4.,4,.6); c=mix(c,vec3(.84,.87,.8)*(1.-.14*smoothstep(-.05,.35,s.x)),disc); }
  return ink(c);
}
#endif
void main(){
  vec3 D=viewRay(uv);
  float b=(R+uH)*dot(uUp,D), c0=uH*(2.*R+uH), cT=(uH-TOP)*(2.*R+uH+TOP), dT=b*b-cT, d0=b*b-c0;
  bool hit=d0>0.&&b<0.; o=vec4(0,0,0,1);
  float tangent=uH>TOP||b<0.?sqrt(max(0.,(R+uH)*(R+uH)-b*b))-R:uH;
  float dusk=dot(normalize(uUp*(R+uH)-D*b),uSun);
  vec3 veil=texture(uGlow,vec2((max(tangent,0.)*.5+.5)/256.,.5)).rgb*(hit?.04:.2)*(1.-smoothstep(-.3,-.02,dusk));
#ifndef LOW
  if(!hit){
    // The Milky Way, as faint as a camera set for city lights would catch it.
    const vec3 POLE=normalize(vec3(.35,.75,-.55)), AXIS=normalize(cross(POLE,vec3(0,0,1)));
    float off=dot(D,POLE), along=dot(D,AXIS), dust; vec2 n=fbm(vec2(off*7.,along*5.)+dot(D,cross(POLE,AXIS))*3.,6,.6);
    dust=smoothstep(-.1,.5,n.x+.35-abs(off+n.y*.05)*3.2); veil+=vec3(.0052,.0055,.0068)*exp(-off*off*26.)*(1.+1.3*n.y)*(1.-.75*dust);
  }
#endif
  if(dT<0.||(b>0.&&uH>TOP)){ o.rgb=veil*uShow; return; }
  float sq=sqrt(dT), t0=uH>TOP?cT/(-b+sq):0., t1=hit?c0/(-b+sqrt(d0)):-b+sq;

  vec3 base=vec3(0); float open=hit?0.:1.;
#ifdef LOW
  // Mountains: walk along the ray until it dips under the relief.
  float tm=hit?t1:55.; bool rock=false;
  if(uH<200.&&D.z<.35){
    float z0=max(0.,(uH-2.8)/max(-D.z,1e-4)), a=z0, s=max(0.,min(tm,z0+75.)-z0);
    for(int i=1;i<=34;i++){
      float x=float(i)/34., t=z0+s*mix(x,x*x,.6); vec3 p=uCam+D*t; float over=p.z+.5*dot(p.xy,p.xy)/R-relief(p.xy);
      if(over<0.&&t<tm-.002){ float lo=a, hi=t; for(int k=0;k<6;k++){ float m=.5*(lo+hi); p=uCam+D*m; if(p.z+.5*dot(p.xy,p.xy)/R<relief(p.xy)) hi=m; else lo=m; } t1=hi; rock=true; break; }
      a=t;
    }
  }
  if(rock){ hit=true; open=0.; }
#endif
  vec4 g=vec4(0);
  if(hit){
    vec3 P=uCam+D*t1, n=normalize(P+vec3(0,0,R)); vec2 q=P.xy*inversesqrt(1.+.5*P.z/R);
    float mv=max(-dot(n,D),.03), foot=t1*uPx/mv, mu=dot(n,uSun), mm=dot(n,uMoon);
    vec3 X=normalize(vec3(1,0,0)-n*n.x-vec3(0,0,1)*q.x*.25/R), Y=normalize(cross(n,X));
    vec2 lean=vec2(dot(D,X),dot(D,Y))/mv, qc=q-lean*6.*smoothstep(8.,20.,uH);
    g=ground(q); vec4 s=sky(qc); vec2 slope=s.ba*2.-1.; float land=g.a;

    // Closer than the maps can see: fields, woods and hills go on in finer grain.
    float fine=smoothstep(3.,.4,foot), mist=0.;
    if(fine>0.&&uH<3000.){
      vec2 k=fbm(q/5.,5,.58)*fine; g.rgb*=1.+land*(k.x*.55+.2*k.y);
      vec2 w=fbm(qc/9.+k*.4,5,.56)*fine; s.r=clamp(s.r+w.x*.5*smoothstep(0.,.25,s.r)*smoothstep(1.2,.6,s.r),0.,1.);
      // Upside down the crests of the noise are valleys that branch like rivers do. Mist lies in them.
      float hill=smoothstep(.04,.26,length(slope))*land*fine*(1.-smoothstep(130.,70.,uH)*smoothstep(45.,36.,max(abs(q.x),abs(q.y))));
      if(hill>0.){ vec2 d=vec2(.3+foot,0), v=q/vec2(13.,20.)+k*.1; float r=ridged(v,5,.55); slope-=hill*1.7*vec2(ridged(v+d.xy/13.,5,.55)-r,ridged(v+d.yx/20.,5,.55)-r)/d.x; mist=hill*smoothstep(.9,1.8,r+.35*k.y)*smoothstep(900.,200.,uH)*smoothstep(-.25,.3,noise(q/70.+4.).x); }
    }
    vec3 ng=normalize(n-(X*slope.x+Y*slope.y)*uBump*land);
    float cover=1.;
#ifdef LOW
    float near=smoothstep(120.,50.,uH)*smoothstep(45.,36.,max(abs(q.x),abs(q.y)));
    if(near>0.){
      vec2 e=vec2(.05+foot*.5,0); float h0=relief(q); vec2 dh=vec2(relief(q+e.xy)-h0,relief(q+e.yx)-h0)/e.x;
      vec2 k=fbm(q/.55,5,.6); dh+=k*.35*smoothstep(.02,.25,h0);
      ng=normalize(mix(ng,normalize(vec3(-dh,1.)),near));
      g.rgb=mix(g.rgb,mix(vec3(.05,.058,.03)*(1.+.9*k.x),vec3(.018,.032,.018)*(1.+.8*k.x),smoothstep(.02,.12,h0)),near*land);
    }
    vec2 u0=patchUv(q,uC0r), u1=patchUv(q,uC1r), u2=patchUv(q,uC2r); float w0=smoothstep(.5,.36,max(abs(u0.x-.5),abs(u0.y-.5)))*(rock?0.:near), w1=smoothstep(.5,.38,max(abs(u1.x-.5),abs(u1.y-.5)))*smoothstep(20.,12.,uH), w2=smoothstep(.5,.4,max(abs(u2.x-.5),abs(u2.y-.5)))*smoothstep(5.,2.,uH);
    vec4 g2=texture(uC2g,u2), l2=texture(uC2l,u2);
    if(w2>0.){
      // The quays: paving, a coping stone and a wall down to the water, which lies lower than the town.
      float e=(l2.a-.5)*16., a=fwidth(e)+.01, deep=(texture(uC2l,patchUv(q-D.xy/D.z*.0014,uC2r)).a-.5)*16., over=smoothstep(-a,a,e), low=smoothstep(-a,a,deep), y=q.y*1000.;
      vec2 n=fbm(q*520.,5,.6), m=fbm(q*vec2(110.),5,.6); float fall=clamp(e/max(e-deep,.001),0.,1.);
      float slab=smoothstep(.0,.06+a,abs(fract(y/1.3)-.5)*1.3), row=smoothstep(.0,.05+a*.5,abs(fract(fall*3.)-.5)*.46);
      vec3 stone=vec3(.17,.155,.135)*(1.+.5*n.x);
      g2.rgb*=1.+.75*m.x+.5*n.y; g2.rgb=mix(g2.rgb,g2.rgb*vec3(1.25,1.12,.7),smoothstep(.1,.6,m.y)*(1.-smoothstep(-7.,-5.,e)));
      g2=mix(g2,vec4(stone*(.8+.2*slab),1.),smoothstep(-4.6-a,-4.4+a,e+.25*n.x));
      g2=mix(g2,vec4(stone*1.45*(.75+.25*slab),1.),smoothstep(-.75-a,-.75+a,e));
      g2.rgb*=1.-.45*smoothstep(.12+a,.0,abs(e+.8));
      g2=mix(g2,vec4(stone*vec3(.8,.82,.85)*(.7+.3*row)*mix(.9,.35,fall),1.),over); l2.a=over*low;
    }
    vec4 cg=mix(mix(texture(uC0g,u0),texture(uC1g,u1),w1),g2,w2)*w0, cl=mix(mix(texture(uC0l,u0),texture(uC1l,u1),w1),l2,w2)*w0;
    // Beyond the last modelled house the roofs and trees are only colour, so their shadows are too.
    cg.rgb*=mix(1.,mix(.3,1.,w1),uStory);
    g.rgb=g.rgb*(1.-cg.a)+cg.rgb; land*=1.-cl.a;
#endif
    // Sunlight, twilight and moonlight on the ground.
    vec3 sun=sunAt(.05,mu), dome=SUN*vec3(.03,.055,.1)*smoothstep(-.16,.22,mu);
    float dim=1.; vec2 to=vec2(dot(uSun,X),dot(uSun,Y));
    // At the edge of the night no slope as large as a pixel faces the sun: without the limit it would glow red.
    vec3 lit=sun*max(min(dot(ng,uSun),mu*2.5+.05),0.), moon=lightAt(.05,mm)*MOON*(1.+1.2*smoothstep(700.,90.,uH));
    // The camera is wide open at night, so bright and dark ground lie closer together than by day.
    base=g.rgb*(lit+dome)+sqrt(g.rgb)*mix(.5,.8,land)*moon*(.86*max(dot(ng,uMoon),0.)+.14);
    vec2 wind=noise(q/310.); wind+=.5*noise(q/95.+wind); float rough=.38+.11*wind.x;
    base+=(1.-land)*(sun*(.62+.3*wind.y)*spark(n,D,uSun,rough)+moon*(.2+.16*wind.y)*spark(n,D,uMoon,rough));
#ifdef LOW
    base+=(g.rgb*1.1+.004)*cl.rgb*mix(9.,2.5,uStory);
    // The haze over the town takes on its light.
    base+=textureLod(uC0l,u0,6.).rgb*w0*mix(.16,.6,smoothstep(3.,30.,uH));
    if(cl.a>.01){
      vec2 rp=fbm(vec2(q.x*420.,q.y*160.)+uTime*.35,4,.6); float tilt=smoothstep(.0,.5,t1)*.6+.4;
      vec3 nn=normalize(vec3(rp*.028*tilt,1.)), M=reflect(D,nn); M.z=abs(M.z);
      vec3 mirror=mix(vec3(.01,.02,.045),paintedSky(normalize(M)),uStory);
      if(uMirrorK>0.){ vec4 r=vec4(0); for(int i=0;i<6;i++) r+=texture(uMirror,uv+(rp*vec2(.005,.022)+vec2(0,(float(i)-2.2)*.0065))*tilt)/6.; r.rgb*=vec3(1.5,1.12,.62); mirror=mix(mirror,mirror*(1.-r.a)+r.rgb,uMirrorK); }
      // Ripples keep far water from turning into a full mirror.
      float fr=.06+.6*pow(1.-mv,4.); base=mix(base,mirror*fr+vec3(.004,.012,.022),cl.a);
      base+=cl.a*vec3(1.,.96,.8)*pow(max(dot(normalize(M),uMoon),0.),900.)*mix(.8,.3,smoothstep(.3,1.2,t1));
    }
#endif

    // Fog lies in the valleys between the ranges.
    base=mix(base,lightAt(1.,mm)*MOON*(.75+.5*max(mm,0.)),mist*.42);

    // Clouds: thickness gives the slope of their tops and their shadows on each other.
    float c=s.r, ice=s.g;
#ifdef LOW
    float gone=smoothstep(45.,110.,uH); c*=gone; ice*=gone;
#endif
    if(c+ice>.004){
      float e=max(foot*1.4,uH<2600.?2.4:5.); vec2 dc=vec2(sky(qc+vec2(e,0)).r,sky(qc+vec2(0,e)).r)-s.r; dc/=e;
      float f=e*6.; dc=dc*3.+(vec2(sky(qc+vec2(f,0)).r-sky(qc-vec2(f,0)).r,sky(qc+vec2(0,f)).r-sky(qc-vec2(0,f)).r)/f)*9.;
      // By day the light tells thick towers from thin sheets, so there the depth counts and not the cover.
      float day=smoothstep(-.02,.3,mu), depth=-log(max(1.-c,.004))*(1.+day*(.45*noise(q/170.).x+.4*noise(q/61.+3.).y+.25*noise(q/23.+7.).x));
      dc*=mix(1.,.8/(1.12-c),day);
      vec3 nc=normalize(n-(X*dc.x+Y*dc.y));
      // Shadows fall away from the sun, and on the night side from the moon.
      bool night=mu<-.12; if(night) to=vec2(dot(uMoon,X),dot(uMoon,Y));
      float len=length(to), reach=min(90.,6.*len/max((night?mm:mu)+.03,.05)); vec2 way=to/max(len,1e-4); float shade=0.;
      for(int i=1;i<=4;i++){ float x=float(i)*.25; shade+=max(0.,sky(qc+way*reach*x*x).r-c*(night?1.:.55)-x*(night?.15:.35)); }
      float hush=night?exp(-3.*shade*smoothstep(-.12,-.2,mu)):1.; if(night) shade=0.;
      vec3 high=sunAt(9.,mu);
      vec3 cloud=high*(.1+.9*max(dot(nc,uSun),0.))*exp(-1.5*shade)+dome*1.5+lightAt(9.,mm)*MOON*(.07+1.05*pow(max(dot(nc,uMoon),0.),1.6)*hush);
      float a=1.-exp(-mix(c*c*6.5+c*.7,depth*1.2,day)), veil2=ice*.42*(1.-a);
      base=mix(base,cloud*mix(mix(.4,1.,c),.16+1.5*depth/(depth+1.4),day),a); base=mix(base,(high*(.3+.5*max(mu,0.))+dome+lightAt(9.,mm)*MOON*.34*max(mm,0.))*.8,veil2);
    }
#ifdef LOW
    if(uH<140.&&D.z<0.) for(int i=0;i<4&&uH>DECKS[i];i++){
      float h=DECKS[i]; vec2 p=uCam.xy+D.xy*(uH-h)/-D.z; float a=deck(p,h,6);
      if(a>0.){ float s=a-deck(p+uMoon.xy*.7,h,5); base=mix(base,lightAt(h,mm)*MOON*clamp(.62+.9*s,.12,1.5)+textureLod(uC0l,patchUv(p,uC0r),6.).rgb*smoothstep(8.4,5.,max(abs(p.x-uC0r.x),abs(p.y-uC0r.y)))*(1.3-a)*exp(-.12*h),a); }
    }
#endif
  }

  // Air between the eye and the ground, lit by sun and moon; most samples sit where it is dense.
  vec3 sum=vec3(0), deep=vec3(0); float mid=clamp(-b,t0,t1), cs=dot(D,uSun), cm=dot(D,uMoon), j=.5+(dither(gl_FragCoord.xy)-.5)*.9;
  float rs=.1875*(1.+cs*cs)+.05, ms=hg(cs,.72), rm=.1875*(1.+cm*cm)+.05, mm2=hg(cm,.6);
  for(int i=0;i<STEPS;i++){
    float x=(float(i)+j)/float(STEPS), t, w;
    if(hit){ float y=1.-x; t=t1-(t1-t0)*y*y; w=2.*(t1-t0)*y/float(STEPS); }
    else { float y=2.*x-1., l=y<0.?mid-t0:t1-mid; t=mid+l*y*abs(y); w=4.*abs(y)*l/float(STEPS); }
    float r2=c0+t*(2.*b+t), h=max(0.,r2/(sqrt(r2+R*R)+R)); vec3 n=(uCam+D*t+vec3(0,0,R))/(R+h);
    vec3 d=density(h), e=extinct(d)*w; deep+=e*.5; vec3 T=exp(-deep); deep+=e*.5;
    sum+=T*w*(lightAt(h,dot(n,uSun))*SUN*(RAY*d.x*rs+HAZE*d.y*ms)+lightAt(h,dot(n,uMoon))*MOON*1.7*(RAY*d.x*rm+HAZE*d.y*mm2));
  }
  vec3 T=exp(-deep), col=base*T+sum+veil;
#ifdef LOW
  if(uStory>0.){
    vec3 s=paintedSky(D);
    if(hit){
      // Beyond the last modelled house the crowns of the trees stay dark in the mist, else the plain would be a lake.
      vec2 q=uCam.xy+D.xy*t1; float far=smoothstep(.9,2.2,t1), crown=far*smoothstep(-.25,.45,noise(q*vec2(13.,4.)).x+.7*noise(q*vec2(41.,11.)).x);
      vec3 mist=ink(rock?vec3(.215,.355,.505):mix(vec3(.255,.425,.57),vec3(.195,.33,.465),far));
      col=mix(col,mix(base+g.rgb*vec3(.55,.9,1.35),mist,rock?1.-exp(-t1*.2):haze(t1)*(1.-.4*crown*exp(-.2*t1))),uStory);
    }
    else { col=mix(col,s,uStory); open*=1.-uStory*.4; }
  }
#endif
  o=vec4(col*uShow,open*mix(1.,dot(T,vec3(.333)),uShow));
}`;

export const DOWN_FS = `in vec2 uv; out vec4 o; uniform sampler2D uSrc; uniform float uFirst;
vec3 s(vec2 d){ vec3 c=min(max(texture(uSrc,uv+d/vec2(textureSize(uSrc,0))).rgb,0.),500.); return uFirst>0.?c/(1.+max(c.r,max(c.g,c.b))*.12):c; }
void main(){
  vec3 a=s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1));
  vec3 b=s(vec2(-2,-2))+s(vec2(2,-2))+s(vec2(-2,2))+s(vec2(2,2)), c=s(vec2(0,-2))+s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,2));
  o=vec4(a*.125+b*.03125+c*.0625+s(vec2(0))*.125,1);
}`;
export const UP_FS = `in vec2 uv; out vec4 o; uniform sampler2D uSrc; uniform float uK;
void main(){
  vec2 p=1./vec2(textureSize(uSrc,0)); vec3 c=texture(uSrc,uv).rgb*4.;
  for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.-1.; c+=texture(uSrc,uv+d*p).rgb; }
  c+=2.*(texture(uSrc,uv+vec2(p.x,0)).rgb+texture(uSrc,uv-vec2(p.x,0)).rgb+texture(uSrc,uv+vec2(0,p.y)).rgb+texture(uSrc,uv-vec2(0,p.y)).rgb);
  o=vec4(c/16.*uK,1);
}`;

/**
 * Film curve, grain and, at the end of the flight, the room around the view. The room is already a finished picture:
 * `uRoomAt` places it while it closes in, `uPaintAt` where it comes to rest, so the painted town can melt in on the spot.
 * `uWall`: colour above the picture where it does not reach, and how far down from its top it fades into that.
 */
export const FINAL_FS = `in vec2 uv; out vec4 o; uniform sampler2D uScene,uBloom,uRoom,uGlass; uniform vec4 uRoomAt,uPaintAt,uWall;
uniform float uSeed,uRoomK,uMelt,uSoft,uGrain,uOpen;
// Above its upper edge the picture would be repeated upside down: bare wall there, or its last colours out of focus.
#define ROOM(r,c) (uWall.a>0.?mix(uWall.rgb,c,clamp((1.-(r).y)/uWall.a,0.,1.)):mix(c,over,smoothstep(.985,1.05,(r).y)))
#define GLASS(s,r) ((s).a*step((r).y,1.))
vec3 film(vec3 x){ x*=.62; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031+uSeed); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
  vec2 e=uv-.5; vec3 c=texture(uScene,uv).rgb+texture(uBloom,uv).rgb*.05;
  c=film(c*uOpen*(1.-.42*dot(e,e)*uGrain)); c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
  c+=(hash(gl_FragCoord.xy)+hash(gl_FragCoord.xy+71.)-1.)*(.011*uGrain+1./255.);
  if(uRoomK>0.){
    // The painted town is far away and keeps its size, so it may only show through the panes.
    // Half a level sharper at rest: that is how Chrome draws the picture on the page.
    vec2 q=(uv-uPaintAt.xy)*uPaintAt.zw; c=mix(c,texture(uRoom,q,-.5*uMelt).rgb,uMelt*smoothstep(.2,.8,GLASS(texture(uGlass,q),q)));
    vec2 r=(uv-uRoomAt.xy)*uRoomAt.zw; vec4 m=vec4(0); vec3 over=textureLod(uRoom,vec2(r.x,.96),5.5).rgb*.85;
    if(uSoft>0.){
      // Close to the eye the frame is out of focus.
      float lod=max(0.,log2(uSoft*380.)), turn=6.283*hash(gl_FragCoord.xy+9.);
      for(int i=0;i<20;i++){ float a=float(i)*2.4+turn; vec2 p=r+vec2(cos(a)*.5625,sin(a))*sqrt((float(i)+.5)/20.)*uSoft; float wall=1.-GLASS(textureLod(uGlass,p,max(0.,lod-1.)),p); m+=vec4(ROOM(p,textureLod(uRoom,p,lod).rgb)*wall,wall)/20.; }
    } else { float wall=1.-GLASS(texture(uGlass,r),r); m=vec4(ROOM(r,texture(uRoom,r,-.5*uMelt).rgb)*wall,wall); }
    c=mix(c,c*(1.-m.a)+m.rgb,uRoomK);
  }
  o=vec4(c,1);
}`;
