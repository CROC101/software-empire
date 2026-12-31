/* What the night looks like, in GLSL. Screen units: x from -aspect to aspect, y from -1 to 1. */
const HEAD = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uR; // aspect, height of the horizon
uniform float uT;
uniform vec4 uL[6]; // bursts that light the scene: x, y, strength, falloff
uniform vec3 uLC[6];
`;

export const QUAD = `#version 300 es
out vec2 q;
void main(){ q=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(q*2.-1.,0,1); }`;

/** What a foil balloon sees around it: afterglow at the horizon, the river, two lamps, every burst. */
const ENV = `
float lamp(vec3 r,vec3 d,vec3 u,vec2 s,float e){
  vec3 v=cross(d,u); float z=dot(r,d); vec2 p=vec2(dot(r,v),dot(r,u))/max(z,.001);
  vec2 k=smoothstep(s+e,s-e,abs(p)); return z>0.?k.x*k.y:0.;
}
vec3 env(vec3 r){
  vec3 c=mix(vec3(.30,.02,.11),vec3(.022,.002,.016),smoothstep(-.05,.75,r.y));
  c+=vec3(1.5,.22,.26)*exp(-pow((r.y-.03)*8.,2.));
  c=mix(c,vec3(.030,.003,.018)+vec3(.35,.03,.10)*smoothstep(-.9,-.1,r.y)*.35,smoothstep(.0,-.07,r.y));
  c+=vec3(2.4,.26,.98)*lamp(r,normalize(vec3(-.80,.42,.42)),normalize(vec3(.35,.9,-.22)),vec2(.34,.95),.10);
  c+=vec3(2.6,2.1,2.0)*lamp(r,normalize(vec3(.72,.34,.60)),normalize(vec3(-.28,.94,-.18)),vec2(.10,.80),.05);
  c+=vec3(1.1,.28,.42)*lamp(r,normalize(vec3(.05,-.62,.78)),normalize(vec3(0.,.78,.62)),vec2(.9,.16),.12);
  for(int i=0;i<6;i++){ vec3 d=normalize(vec3(uL[i].xy*vec2(1.,1.),.35)); c+=uLC[i]*uL[i].z*(.9*pow(max(dot(r,d),0.),60.)+.12*pow(max(dot(r,d),0.),4.)); }
  return c;
}`;

export const SKY = `${HEAD}
in vec2 q; out vec4 o; uniform sampler2D uN;
float n(vec2 p){ return texture(uN,p).r; }
float hash(float x){ return fract(sin(x*127.1)*43758.5453); }
void main(){
  vec2 p=(q*2.-1.)*vec2(uR.x,1.); float h=(p.y-uR.y)/(1.-uR.y);
  vec3 c=mix(vec3(.27,.014,.095),vec3(.034,.003,.024),smoothstep(-.08,.95,h));
  float sun=.62+.38*cos((p.x-.12)*1.0);
  c+=vec3(.95,.13,.15)*exp(-max(h,0.)*8.5)*.62*sun+vec3(1.,.42,.12)*exp(-max(h,0.)*24.)*.42*sun;
  vec2 g=p*31.,i=floor(g); float r=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453);
  vec2 e=fract(g)-.5-(vec2(fract(r*91.7),fract(r*53.3))-.5)*.7;
  c+=vec3(1.,.84,.88)*step(.89,r)*smoothstep(.05+.05*fract(r*17.),.0,length(e))*(.55+.45*sin(uT*(1.+fract(r*7.)*2.)+r*60.))*smoothstep(.12,.5,h);
  vec2 d=vec2(uT*.0045,0.); float f=n(p*vec2(.13,.21)+d)*.60+n(p*vec2(.33,.52)-d*1.7+.3)*.30+n(p*vec2(.9,1.3)+d*2.+.6)*.13;
  f=smoothstep(.40,.80,f);
  c+=vec3(.20,.013,.065)*f*(.42+.58*exp(-max(h,0.)*2.2));
  for(int k=0;k<6;k++){ vec2 v=p-uL[k].xy; c+=uLC[k]*uL[k].z*exp(-dot(v,v)*uL[k].w)*(.030+.24*f); }
  // Doi Suthep, with the temple lamp near its summit; then the near hills and the lights of the town
  float x=p.x, a=uR.x, top=-.30*a;
  float far=uR.y+.075+.20*exp(-pow((x-top)*1.45,2.))+.10*exp(-pow((x-.75*a)*1.3,2.))+(n(vec2(x*.16,.13))-.5)*.10+(n(vec2(x*.9,.47))-.5)*.035+(n(vec2(x*4.,.71))-.5)*.008;
  vec3 lit=vec3(0.); for(int k=0;k<6;k++) lit+=uLC[k]*uL[k].z*.035;
  float m=smoothstep(.0022,-.0022,p.y-far); float dep=clamp((far-p.y)*5.,0.,1.);
  c=mix(c,mix(vec3(.115,.007,.045),vec3(.26,.022,.075),dep*dep*.8)+lit*(1.-dep),m);
  vec2 w=p-vec2(top+.05,uR.y+.225); float wat=exp(-dot(w,w)*5200.)*3.+exp(-dot(w,w)*420.)*.30; c+=vec3(1.,.55,.16)*wat;
  float near=uR.y+.028+(n(vec2(x*.42,.83))-.36)*.10+(n(vec2(x*3.1,.21))-.5)*.022+(n(vec2(x*17.,.37))-.5)*.011;
  c=mix(c,vec3(.020,.0022,.011)+lit*.35,smoothstep(.0018,-.0018,p.y-near));
  float b=x*62.+50.; float id=floor(b); float q1=hash(id),q2=hash(id+91.); vec2 z=vec2((fract(b)-.5)/62.,p.y-uR.y-.006-.030*q2*q2);
  c+=mix(vec3(1.,.50,.15),vec3(1.,.80,.62),step(.72,hash(id+7.)))*step(.34,q1)*exp(-dot(z,z)*95000.)*(1.5+1.5*q1)*(.85+.15*sin(uT*3.*q1+id));
  o=vec4(c,1.);
}`;

/** One ribbon per spark. kind 0 burst, 1 picture made of sparks, 2 rocket, 3 balloon string. */
export const SPARK = `${HEAD}
layout(location=0) in vec4 aS;
uniform vec3 uO; uniform vec4 uP; // speed, drag, gravity, life
uniform vec4 uQ; // tail (s), width, twinkle, flat ring
uniform vec3 uA,uB; uniform int uKind; uniform int uSeg; uniform vec3 uFrom;
out vec3 vC; out float vX;
float h1(float x){ return fract(sin(x*91.17)*47453.5453); }
vec3 at(float t){
  t=max(t,0.); float r=aS.w;
  if(uKind==1){ float e=1.-exp(-t*3.4); float f=max(t-uP.w*(.55+.25*r),0.); return uO+vec3(aS.xy*uP.x*e+vec2(sin(t*2.1+r*40.),cos(t*1.7+r*70.))*.0035*e,aS.z*.12)+vec3((h1(r*9.)-.5)*.10*f,-uP.z*f*f,0.); }
  if(uKind==2){ float u=max(t-r*r*.55,0.); float k=min(u/uP.w,1.); float g=t-u; k=1.-(1.-k)*(1.-k);
    return mix(uFrom,uO,vec3(k*k*.4+k*.6,k,k))+vec3((h1(r*31.)-.5)*.10*g,-.10*g*g-(h1(r*57.)*.05)*g,0.)+vec3(sin(u*21.)*.0022,0.,0.); }
  vec3 v=aS.xyz; if(uQ.w>0.){ float a=atan(v.y,v.x); v=vec3(cos(a),sin(a)*.42,sin(a)*.8)*1.; v.xy=mat2(cos(uQ.w),-sin(uQ.w),sin(uQ.w),cos(uQ.w))*v.xy; }
  float e=(1.-exp(-uP.y*t))/uP.y; return uO+v*uP.x*(uQ.w>0.?1.:.86+.22*r)*e-vec3(0.,uP.z*(t-e)/uP.y,0.);
}
vec2 pj(vec3 p){ return p.xy*(4./(4.+p.z)); }
void main(){
  float k=float(gl_VertexID>>1)/float(uSeg), side=float(gl_VertexID&1)*2.-1.;
  if(uKind==3){ vec2 s=uO.xy+vec2(sin(k*4.2+uT*1.1+uO.x*3.)*.030*k+sin(uT*.7+uO.y)*.02*k,-k*uP.x); vX=side; vC=uA*(1.-k*.75); gl_Position=vec4((s+vec2(side*uQ.y,0.))/vec2(uR.x,1.),0.,1.); return; }
  float t=uP.w<0.?0.:uFrom.z+0.; t=uT; float r=aS.w, life=uP.w*(.72+.5*r);
  float tk=t-k*uQ.x; vec2 p=pj(at(tk)), b=pj(at(tk-.012)); vec2 d=p-b; float L=length(d); d=L>1e-6?d/L:vec2(0.,1.);
  float w=uQ.y*(1.-.62*k); p-=d*k*uQ.y*1.6; p+=vec2(-d.y,d.x)*side*w;
  float f=uKind==2?0.:clamp(t/(uKind==1?uP.w*1.45:life),0.,1.);
  float br=uKind==2?(1.-r)*(t<uP.w?1.:max(0.,1.-(t-uP.w)*4.)):1.-smoothstep(.50,1.,f);
  br*=pow(1.-k,1.35); float tw=h1(floor(t*(17.+9.*r))+r*77.);
  br*=mix(1.,step(.52,tw)*2.4,uQ.z*smoothstep(.30,.55,f));
  if(uKind==1) br*=.62+.55*sin(t*7.+r*80.)*step(.2,f)+.3;
  vec3 c=mix(uA,uB,smoothstep(.18,.75,f)); c=mix(c,vec3(1.6,1.25,1.1),exp(-t*7.)*.9*float(uKind!=2));
  if(tk<=0.&&uKind==0) br*=.0; vC=c*br; vX=side; gl_Position=vec4(p/vec2(uR.x,1.),0.,1.);
}`;
export const SPARK_F = `#version 300 es
precision highp float; in vec3 vC; in float vX; out vec4 o;
void main(){ float a=1.-abs(vX); o=vec4(vC*a*a*(3.-2.*a)*1.7,0.); }`;

export const FOIL = `${HEAD}
layout(location=0) in vec3 aP; layout(location=1) in vec2 aU; layout(location=2) in vec3 aN; layout(location=3) in float aA;
uniform mat3 uM; uniform vec3 uO; uniform float uS;
out vec3 vN; out vec2 vU; out float vA; out vec2 vP;
void main(){ vec3 w=uM*aP*uS; vN=uM*aN; vU=aU; vA=aA; w.xy+=uO.xy; float z=uO.z-w.z; vec2 p=w.xy*(4./(4.+z)); vP=p; gl_Position=vec4(p/vec2(uR.x,1.),z*.25,1.); }`;
export const FOIL_F = `${HEAD}
in vec3 vN; in vec2 vU; in float vA; in vec2 vP; out vec4 o; uniform int uSkin; uniform float uFlash; uniform sampler2D uN;
${ENV}
vec2 h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
vec2 leopard(vec2 p){ p+=(vec2(texture(uN,p*.06).r,texture(uN,p*.06+.4).r)-.5)*.9; vec2 i=floor(p),f=fract(p); float s=0.,m=0.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),h=h2(i+g),d=g+.15+h*.7-f; float a=atan(d.y,d.x),k=h.x*6.28;
    float r=length(d)*(1.+.20*sin(a*2.+k)+.11*sin(a*5.+k*3.)); float gap=smoothstep(-.62,-.30,sin(a*(h.y>.5?2.:3.)+k*5.));
    s=max(s,smoothstep(.135,.095,abs(r-.255))*gap); s=max(s,step(.80,h.y)*smoothstep(.17,.13,r)); m=max(m,smoothstep(.27,.20,r)); }
  return vec2(s,m); }
void main(){
  vec3 nr=normalize(vN); vec3 r=reflect(vec3(0.,0.,-1.),nr); float fr=pow(1.-max(nr.z,0.),4.); vec3 e=env(r);
  vec3 c; if(uSkin==1){ vec2 l=leopard(vU*8.2); vec3 base=mix(vec3(1.,.62,.24),vec3(.86,.32,.07),l.y); c=e*base*1.05+base*(.10+.20*max(nr.y*.6+nr.z*.5,0.)); c=mix(c,vec3(.014,.006,.006)+e*.13,l.x); }
  else { vec3 t=uSkin==2?vec3(1.,.09,.40):vec3(1.,.83,.88); c=e*mix(t,vec3(1.),fr)*1.08+t*(uSkin==2?vec3(.12,.02,.05):vec3(.035,.012,.022)); }
  c*=mix(.32,1.,vA*vA); c+=uFlash*vec3(1.4,1.,.9); o=vec4(c,1.);
}`;

/** Foil shards of the balloon that just burst. */
export const SHARD = `${HEAD}
layout(location=0) in vec4 aS; uniform vec3 uO; uniform float uS; out vec3 vN;
vec3 rot(vec3 v,vec3 a,float t){ return v*cos(t)+cross(a,v)*sin(t)+a*dot(a,v)*(1.-cos(t)); }
void main(){ float r=aS.w,i=float(gl_InstanceID); vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)-.5; vec3 ax=normalize(aS.zxy+.01); float s=(.028+.05*fract(r*17.))*uS*max(1.-uT*.16,0.);
  vec3 v=rot(vec3(q*vec2(1.,.6+fract(r*31.))*s,q.x*q.y*s*.9),ax,uT*(3.+7.*r)+i); vN=rot(normalize(vec3(q.y*.7,q.x*.7,1.)),ax,uT*(3.+7.*r)+i);
  vec2 h=vec2(fract(r*7.)-.5,fract(r*13.)-.5)*vec2(.55,.9)*uS; float e=(1.-exp(-2.6*uT))/2.6; vec3 p=uO+vec3(h,0.)+vec3(h*3.2/uS+aS.xy*1.3,aS.z)*e*uS*1.5-vec3(0.,.55*(uT-e),0.)+v;
  p.x+=sin(uT*3.+i)*.02*uT; gl_Position=vec4(p.xy*(4./(4.+p.z))/vec2(uR.x,1.),0.,1.); }`;
export const SHARD_F = `${HEAD}
in vec3 vN; out vec4 o; uniform int uSkin; ${ENV}
void main(){ vec3 n=normalize(vN); if(n.z<0.) n=-n; vec3 t=uSkin==2?vec3(1.,.12,.42):vec3(1.,.83,.88); o=vec4(env(reflect(vec3(0.,0.,-1.),n))*t*1.25+t*.05,1.); }`;

/** Khom loi: paper lanterns with a flame at the bottom. uOne.w > 0 draws only hers, with her words on it. */
export const LANTERN = `${HEAD}
layout(location=0) in vec4 aS; uniform float uUp; uniform vec4 uOne; out vec2 v; out float vF; out float vD;
void main(){ v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; float s=mix(.045,1.,pow(aS.z,3.2)); float z=.062*s*1.0; vec2 c;
  float y=fract(aS.y+uT*.0085*(.35+s)); c=vec2((aS.x*2.-1.)*uR.x*1.08+sin(uT*.23+aS.w*40.)*.020*s,uR.y+.02+y*(1.10-uR.y)*mix(.72,1.,s)); float on=smoothstep(0.,.05,uUp*1.15-y);
  vF=.86+.14*sin(uT*(5.+4.*aS.w)+aS.w*90.); vD=mix(.55,1.,s); if(uOne.w>0.){ c=uOne.xy; z=uOne.z; on=1.; vD=1.; } z*=on;
  float a=sin(uT*.6+aS.w*30.)*.07; vec2 p=mat2(cos(a),sin(a),-sin(a),cos(a))*(v*vec2(.80,1.)*z); gl_Position=vec4((c+p)/vec2(uR.x,1.),0.,1.); }`;
export const LANTERN_F = `${HEAD}
in vec2 v; in float vF; in float vD; out vec4 o; uniform vec4 uOne; uniform sampler2D uInk;
void main(){ float y=v.y,w=y>.42?.92*sqrt(max(1.-pow((y-.42)/.56,2.),0.)):mix(.66,.92,smoothstep(-.92,.42,y)); float e=max(fwidth(v.x)*1.2,.001);
  float a=smoothstep(w+e,w-e,abs(v.x))*smoothstep(-.94-e,-.94+e,y); float x=v.x/max(w,.01);
  float g=exp(-(y+.94)*1.25)*1.5+.34; vec3 c=mix(vec3(.95,.20,.03),vec3(1.,.66,.25),clamp(g*(1.-.45*x*x),0.,1.))*(g*1.25+.22)*(1.-.40*x*x); c*=1.-.10*smoothstep(.75,1.,abs(sin(asin(clamp(x,-1.,1.))*3.)));
  c+=vec3(1.6,1.1,.6)*exp(-(x*x*22.+pow((y+.80)*7.,2.))); c*=mix(1.,.30,smoothstep(-.86,-.92,y));
  if(uOne.w>0.){ float k=texture(uInk,vec2(asin(clamp(x,-1.,1.))/3.1416*1.25+.5,.5-(y-.02)*.62)).a; c=mix(c,vec3(.10,.008,.012),k*.92); }
  a*=vD; o=vec4(c*vF*a,a*.94); }`;

export const BRIGHT = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform sampler2D uS; uniform vec2 uD; uniform int uMode;
void main(){ vec3 c=vec3(0.);
  if(uMode==0){ for(int i=0;i<4;i++){ vec3 s=texture(uS,q+(vec2(i&1,i>>1)-.5)*uD*2.).rgb; s=min(s,vec3(6.)); c+=s*smoothstep(.55,1.5,max(s.r,max(s.g,s.b))); } c*=.25; }
  else { float w[5]=float[5](.227,.1945,.1216,.054,.0162); c=texture(uS,q).rgb*w[0]; for(int i=1;i<5;i++){ c+=(texture(uS,q+uD*float(i)*1.35).rgb+texture(uS,q-uD*float(i)*1.35).rgb)*w[i]; } }
  o=vec4(c,1.); }`;

/** Puts the picture together: sky above, the river that mirrors it below, film curve, a little grain. */
export const FINAL = `${HEAD}
in vec2 q; out vec4 o; uniform sampler2D uS,uB1,uB2,uN; uniform float uFlash,uDim;
vec3 sc(vec2 p){ vec2 u=p/vec2(uR.x,1.)*.5+.5; return texture(uS,u).rgb+texture(uB1,u).rgb*.30+texture(uB2,u).rgb*.36; }
void main(){ vec2 p=(q*2.-1.)*vec2(uR.x,1.); vec3 c;
  if(p.y>=uR.y) c=sc(p); else { float d=uR.y-p.y,z=.055/(d+.010);
    vec2 a=vec2(texture(uN,vec2(p.x*z*.55+uT*.006,z*1.7-uT*.020)).r,texture(uN,vec2(p.x*z*1.7-uT*.011,z*4.6+uT*.030)).r)-.5; float w=a.x*.65+a.y*.45;
    vec3 s=vec3(0.); for(int i=0;i<5;i++){ float k=float(i)*.25; s+=sc(vec2(p.x+w*(.018+d*.26)*(1.+k*.4),uR.y+d*(.86+.42*k)+w*d*.55+.002)); }
    c=s*.2*vec3(.74,.60,.68)*mix(.98,.60,smoothstep(0.,.6,d))+vec3(.012,.0012,.007); c+=vec3(.9,.18,.28)*pow(max(a.y+.5,0.),9.)*.55*smoothstep(.0,.05,d);
    c*=1.-.55*exp(-d*260.); }
  c+=uFlash*vec3(.55,.20,.26); c*=uDim; vec2 u=q-.5; c*=1.-.42*dot(u,u)*1.3; c=1.-exp(-c*1.45); c=pow(c,vec3(.94));
  c+=(fract(sin(dot(gl_FragCoord.xy+fract(uT)*97.,vec2(12.9898,78.233)))*43758.5453)-.5)*.014; o=vec4(c,1.); }`;
