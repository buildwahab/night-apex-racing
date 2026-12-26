attribute vec3 tone;
attribute float kind;
#ifdef LEAVES
 uniform float uTime,uMotion;
 #ifdef LIGHTWEIGHT
  uniform vec3 uOrigin,uF,uR,uUp;
  uniform vec4 uLights[12];
  varying float veil;
 #endif
#endif
varying vec3 vP, vN, vC;
varying vec2 vUv;
varying float vKind;
void main(){
 vP=(modelMatrix*vec4(position,1.)).xyz;
 #ifdef LEAVES
  float wave=dot(vP.xz,vec2(.088,-.054))+.036*vP.y;
  float gust=.66*sin(uTime*1.027+wave)+.25*sin(2.49*uTime+wave*2.32)+.41;
  float envelope=kind>.5?fract(uv.y*2.)*.057:uv.y*.161;
  vP.xz+=vec2(-1.,.289)*gust*envelope*uMotion;
 #endif
 vN=mat3(modelMatrix)*normal;
 vUv=uv;vC=tone;vKind=kind;
 #if defined(LEAVES) && defined(LIGHTWEIGHT)
  // Fog and diffuse lighting vary slowly across a tree card. Calculate
  // them at the corners, before the overlapping branches are sampled.
  vec3 ray=cameraPosition-vP;
  float range=length(ray);
  vec3 norm=normalize(ray+vec3(.15,1.01,.2));
  float height=kind>.5?fract(uv.y*2.):uv.y;
  vec3 ambient=vec3(.074,.114,.20)*(.21+1.03*height)*(kind>.5?1.3:1.);
  vec3 lamps=vec3(0.);
  for(int i=0;i<4;i++){
     vec3 d=uLights[i].xyz-vP;
     float dist=dot(d,d);
     vec3 spectrum=uLights[i].w>0.?vec3(1.,.411,.107):vec3(.49,.84,1.);
     float fade=max(0.,d.y)*inversesqrt(dist+.04)*(1.-smoothstep(64.,635.,dist));
     lamps+=spectrum*fade*abs(uLights[i].w)*(.16+.84*max(0.,dot(norm,normalize(d))))*121./(dist+2.);
  }
  vec3 delta=vP-uOrigin;
  float z=dot(delta,uF),x=dot(delta,uR),y=dot(delta,uUp);
  float beam=smoothstep(1.,6.,z)*(1.-smoothstep(26.,64.,z));
  beam*=exp(-pow(abs(x)/(2.5+.39*max(0.,z)),2.))*(1.-smoothstep(.51,2.28,y));
  vC*=(ambient+lamps*(kind>.5?.76:.49)+vec3(.54,.76,1.)*beam);
  veil=1.-exp(-max(0.,range-4.)*.00334);
 #endif
 // Project only after camera translation. Combining these matrices first
 // loses clip-space depth precision on millimetre details near the finish.
 vec4 eye=viewMatrix*vec4(vP,1.);
 gl_Position=projectionMatrix*eye;
}
