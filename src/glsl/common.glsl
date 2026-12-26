uniform float uTime, uInside, uCover, uStation;
uniform vec3 uOrigin, uF, uR, uUp;
uniform vec4 uLights[12];
#ifdef LIGHTWEIGHT
 const int activeLights=4;
#else
 const int activeLights=12;
#endif
uniform float uBrake, uSpeed, uMirror;
uniform vec4 hitLight;
uniform vec4 uPlane;
uniform sampler2D weather;
const vec3 amber=vec3(1.00,.411,.107);
const vec3 xenon=vec3(.64,.834,1.0);
const vec3 stopRed=vec3(1.,.012,.004);
const vec3 moon=vec3(-.325,.29,-.9);
float sq(float x){ return x*x; }
float sat(float x){ return clamp(x,0.,1.); }
float pow5(float x){ return x*x*x*x*x; }
vec3 facing(vec3 n, vec3 v){return dot(n,v)<0.?-n:n;}
vec3 atmosphere(vec3 p){
  vec3 d=normalize(p-cameraPosition);
  float horizon=1.-smoothstep(-.06,.42,d.y);
  return mix(vec3(.023,.049,.092),vec3(.046,.10,.162),horizon)+vec3(.022,.027,.032)*pow(max(0.,dot(moon,d)),8.);
}
float mist(vec3 p){
  float d=length(p-cameraPosition);
  float density=mix(.0031,.006,(1.-smoothstep(-42.,12.,p.y-cameraPosition.y)));
  return 1.-exp(-max(0.,d-4.)*density);
}
vec3 haze(vec3 c,vec3 p){
  return mix(c,atmosphere(p),mist(p));
}
vec3 localPoint(vec3 p){vec3 r=p-uOrigin;return vec3(dot(r,uR),dot(r,uUp),dot(r,uF));}
// Near-field flood and two elliptical dipped beams with an asymmetric cutoff.
float beams(vec3 q){
  float z=q.z-1.93;
  float d=max(0.,z);
  vec2 spread=vec2(1.20+.285*d,.5+.075*d);
  vec2 a=vec2(abs(q.x)-.69-.059*d,q.y-.60+.046*d)/spread;
  float cutoff=1.-smoothstep(.22+d*.013,.52+d*.044,q.y-.62);
  float lobes=exp(-dot(a,a)*.96)+.28*exp(-2.*sq(q.x/(2.7+.62*d))-.3*sq(a.y));
  float hot=1.45*exp(-sq((abs(q.x)-.85-.046*d)/(.45+.112*d))-.53*sq(a.y));
  return smoothstep(-.13,1.4,z)*(lobes+hot)*cutoff*5.7/(1.+.0019*d*d)*(1.-smoothstep(45.,85.,d));
}
vec3 lampColor(float v){
  return v>0.?amber:vec3(.49,.84,1.);
}
vec3 street(vec3 p,vec3 n){
  vec3 a=vec3(0.);
  if(hitLight.w>.001){
    vec3 diff=hitLight.xyz-p;
    float d=dot(diff,diff);
    float facing=.36+.64*sat(dot(diff,n)*inversesqrt(d+.024));
    a=vec3(1.,.315,.049)*hitLight.w*facing*4.56/(d+.071);
  }
  for(int i=0;i<activeLights;i++){
    vec4 L=uLights[i];vec3 t=L.xyz-p;
    float d=dot(t,t);
    float k=abs(L.w)*max(0.,t.y+.35)*inversesqrt(d+.04);
    float f=.16+.84*max(0.,dot(n,t)*inversesqrt(d+.04));
    a+=lampColor(L.w)*k*f*(1.-smoothstep(64.,635.,d))*121./(d+2.);
  }
  return a;
}
vec3 ambient(vec3 n){
  return mix(vec3(.017,.024,.033),vec3(.20,.313,.47),.18+.82*max(0.,n.y));
}
vec3 tails(vec3 q){
  return stopRed*(.54+1.18*uBrake)*(1.-smoothstep(-2.6,-1.72,q.z))*exp(-.42*sq(q.z+2.4)-1.85*sq(abs(q.x)-.76)-2.*sq(q.y-.55));
}
void clipReflected(vec3 p){
 if(uMirror>.5 && dot(vec4(p,1.),uPlane)<-.045)discard;
}

float insideCover(float s){
  float vault=smoothstep(924.,933.,s)*(1.-smoothstep(1157.,1169.,s));
  float gallery=smoothstep(199.,209.,s)*(1.-smoothstep(294.,303.,s));
  return vault+.70*gallery;
}
