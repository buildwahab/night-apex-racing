import {footprints} from './runoff.js';
import * as T from 'three';
import {Batch} from './geometry.js';
import {random} from './math.js';
import {road,point} from './track.js';
const rainVS=`
 attribute vec3 tone;
 attribute float kind;
 uniform float uTime,uSpeed,rigTravel;
 uniform vec3 uOrigin,uR,uF,uUp;
 varying float alpha;
 varying vec2 vUv;
 varying vec3 vPoint;
 void main(){
  vec3 volume=vec3(42.,21.,42.);
  vec3 wind=vec3(-1.62,-14.-tone.x*7.,.46);
  vec3 origin=cameraPosition;
  vec3 p=mod(position*volume+wind*uTime-origin,volume)-volume*.5+origin;
  vec3 relative=wind-uF*uSpeed*.68*rigTravel;
  vec3 view=normalize(cameraPosition-p);
  vec3 across=normalize(cross(view,relative));
  float dist=length(p-cameraPosition);
  p+=relative*(uv.y-.5)*(.011+.013*tone.y)+across*(uv.x-.5)*(.009+dist*.0013);
  alpha=smoothstep(.42,3.,dist)*(1.-smoothstep(10.,22.,dist))*(.06+tone.z*.165);
  vPoint=p;
  gl_Position=projectionMatrix*(viewMatrix*vec4(p,1.));
  vUv=uv;
 }`;
const rainFS=`
 varying float alpha;
 varying vec2 vUv;
 varying vec3 vPoint;
 void main(){
   float fade=sin(vUv.y*3.141592)*sin(vUv.x*3.141592);
   vec3 q=localPoint(vPoint);
   vec3 c=vec3(.32,.51,.69)+xenon*beams(q)*.134;
   for(int i=0;i<5;i++){
     vec3 D=uLights[i].xyz-vPoint;
     c+=lampColor(uLights[i].w)*11./(dot(D,D)+1.);
   }
   gl_FragColor=vec4(c,alpha*fade*(1.-insideCover(uStation+q.z)));
 }`;
// Two strata behind the contact patches. The fine layer is made of ballistic
// droplets stretched over a short shutter interval. The broader mist is lit
// from the rear lamps and masked at the road plane.
const sprayVS=`
 attribute vec3 tone;
 attribute float kind;
 uniform vec3 uOrigin,uR,uF,uUp;
 uniform float uTime,uSpeed,uBrake,uSlip;
 uniform vec4 uPools[4],rearTyres,frontTyres;
 uniform vec2 roadVelocity;
 uniform vec4 uLights[12];
 varying vec2 vUv;
 varying float alpha,age,baseHeight;
 varying vec3 seed,lit;
 vec3 parcel(float t,float speed,float mist,float water){
   float fly=t*mix(.226,.408,mist);
   float front=1.-step(.292,position.z);
   float start=1.475-2.75*front;
   float tail=start+fly*(uSpeed*(.64+tone.z*.32)+.8);
   float sideLoad=clamp(kind*uSlip*2.,-.61,.61);
   float fan=(.83+4.09*pow(tone.x,1.61))*(1.+sideLoad*.22);
   float height=.019+fly*(fan*speed*(1.+.66*water)*(1.-.18*front)+.415-4.92*fly*(1.-mist*.86));
   float width=(.68+tone.y*5.65)*(1.+sideLoad*.289)*(1.+.83*water+.61*front);
   float x=kind*(.847+front*.095+(position.y-.5)*.209+width*fly*(.51+speed*.52));
   x+=uSlip*(tail-start)*.91;
   return uOrigin-uF*tail+uR*x+uUp*height;
 }
 void main(){
   float front=1.-step(.292,position.z);
   float mist=step(.828,position.z);
   float t=fract(position.x+uTime*mix(4.42,2.453,mist));
   float speed=clamp(uSpeed*.029,.0,1.32);
   // Trace this particle's age back to the left or right tread. The
   // plume travels out of the puddle instead of dimming all at once.
   vec4 tyres=mix(rearTyres,frontTyres,front);
   vec2 contact=kind<0.?tyres.xy:tyres.zw;
   vec2 ejected=contact-roadVelocity*t*mix(.226,.408,mist);
   vec2 loc=(ejected-uPools[0].xy)/uPools[0].zw;
   float water=1.-smoothstep(.075,1.,dot(loc,loc));
   vec3 p=parcel(t,speed,mist,water);
   vec4 v=viewMatrix*vec4(p,1.);
   vec2 offset;
   if(mist>.5){
     float rad=(.133+t*(1.043+tone.z*1.70))*(.51+speed*.61)*(1.+.226*water);
     offset=(uv-.5)*rad*vec2(1.32,.84);
   }else{
     vec3 b=parcel(t+.0071,speed,mist,water);
     vec2 trail=(mat3(viewMatrix)*(b-p)).xy+vec2(.0001);
     vec2 crossDir=normalize(vec2(-trail.y,trail.x));
     offset=trail*(uv.y-.5)*(.83+tone.z*1.82)+crossDir*(uv.x-.5)*(.0033+tone.y*.0071);
   }
   baseHeight=dot(p-uOrigin,uUp)+dot(offset,(mat3(viewMatrix)*uUp).xy);
   v.xy+=offset;
   float edge=(1.-smoothstep(.18,1.,t))*smoothstep(.41,1.21,-v.z);
   float churn=.97+.136*uBrake+min(.39,abs(uSlip)*1.39);
   alpha=smoothstep(1.4,13.,uSpeed)*mix(.234+.334*tone.y,.096+.081*speed,mist)*edge*churn;
   alpha*=(1.+water*mix(1.32,.68,mist))*mix(1.,.24+.81*water,front);
   vec3 cold=vec3(.174,.268,.401)*(.46+.69*tone.z);
   for(int i=0;i<4;i++){
     vec3 offset=uLights[i].xyz-p;
     vec3 spectral=uLights[i].w>0.?vec3(1.,.442,.117):vec3(.453,.839,1.);
     cold+=spectral*abs(uLights[i].w)*9.1/(5.+dot(offset,offset));
   }
   float spill=exp(-max(0.,(length(p-uOrigin)-2.1)*.69));
   lit=cold+vec3(.231,.012,.006)*spill*(.62+1.47*uBrake);
   lit*=mix(2.21,.69,mist)*(1.+.229*water);
   gl_Position=projectionMatrix*v;
   vUv=uv;seed=vec3(tone.xy,mist);age=t;
 }`;
const sprayFS=`
 varying vec2 vUv;
 varying float alpha,age,baseHeight;
 varying vec3 seed,lit;
 void main(){
   vec2 p=vUv-.5;
   float shape;
   if(seed.z>.5){
     vec3 billow=texture2D(weather,p*.51+seed.xy+vec2(.03,.13)*age).rgb;
     float density=smoothstep(.414,.83,dot(billow,vec3(.43,.23,.49)));
     shape=(1.-smoothstep(.03,.48,length(p)))*density;
   }else{
     float r=length(p*vec2(.88,.97));
     shape=1.-smoothstep(.038,.494,r);
   }
   float ground=smoothstep(-.015,.083,baseHeight);
   gl_FragColor=vec4(lit,alpha*shape*ground*(1.-.943*uCover));
 }`;
// Residual condensation at idle. The downwash clears it as the car moves.
const exhaustVS=`
 attribute vec3 tone;
 attribute float kind;
 uniform vec3 uOrigin,uR,uF,uUp;
 uniform float uTime,uSpeed;
 varying vec2 vUv;
 varying vec3 seed;
 varying float alpha,life;
 void main(){
   float t=fract(position.x+uTime*(.817+.57*tone.z));
   float lift=.215+t*(.037+tone.x*.19)+.34*t*t;
   float lateral=kind*(.714+t*(tone.y-.42)*.311)-t*t*.147+kind*(position.y-.5)*.18;
   vec3 p=uOrigin+uR*lateral+uUp*lift-uF*(2.257+t*(.554+tone.z*.871));
   vec4 v=viewMatrix*vec4(p,1.);
   float diameter=.092+t*(.451+position.z*.426);
   v.xy+=diameter*(uv-.5)*vec2(1.31,.879);
   alpha=.086*(1.-smoothstep(.42,11.6,uSpeed))*smoothstep(.0,.147,t)*(1.-smoothstep(.112,.91,t));
   vUv=uv;seed=tone;life=t;
   gl_Position=projectionMatrix*v;
 }`;
const exhaustFS=`
 varying vec2 vUv;
 varying vec3 seed;
 varying float alpha,life;
 void main(){
   vec2 p=vUv-.5;
   vec2 mist=texture2D(weather,p*.365+seed.xy+vec2(.073,.21)*life).rg;
   float shape=(1.-smoothstep(.0,.486,length(p)))*smoothstep(.66,1.52,mist.x+mist.y);
   vec3 c=mix(vec3(.22,.207,.22),vec3(.174,.207,.279),life);
   c+=stopRed*(.10+.17*uBrake)*(1.-life);
   gl_FragColor=vec4(c,alpha*shape);
 }`;
const sparksVS=`
 attribute vec3 tone;
 uniform vec3 impact,railF,railR,railUp;
 uniform vec4 hitLight;
 varying vec2 vUv;
 varying float alpha,yellow;
 vec3 where(float t){
   float age=max(0.,t)*.38;
   float dist=age*(tone.x*14.9-9.71)+.213*(position.x-.5);
   float offset=-impact.y*(.028+age*(.48+tone.z*6.49));
   float ballistic=.012+age*(tone.y-.448)*7.62-6.81*age*age;
   float y=max(ballistic,-.573-.38*(ballistic+.573));
   return hitLight.xyz+railR*offset+railUp*y+railF*dist;
 }
 void main(){
   float t=impact.z-position.z*.235;
   float age=clamp(t,0.,1.);
   vec3 p=where(age);
   vec4 v=viewMatrix*vec4(p,1.);
   vec2 tail=(mat3(viewMatrix)*(where(age+.039)-p)).xy+vec2(.0001);
   vec2 across=normalize(vec2(-tail.y,tail.x));
   v.xy+=tail*(uv.y-.5)+across*(uv.x-.5)*(.011+.023*position.y);
   alpha=impact.x*step(.0,t)*(1.-age);
   yellow=tone.x;vUv=uv;
   gl_Position=projectionMatrix*v;
 }`;
const sparksFS=`
 varying vec2 vUv;
 varying float alpha,yellow;
 void main(){
   float f=sin(vUv.x*3.141592)*sin(vUv.y*3.141592);
   gl_FragColor=vec4(vec3(8.,1.59+.941*yellow,.196),f*alpha);
 }`;
export function makeWeather(ctx){
 const rng=random(11239),R=()=>[rng(),rng(),rng()];
 ctx.U.uSlip={value:0};
 ctx.U.rearTyres={value:new T.Vector4()};
 ctx.U.frontTyres={value:new T.Vector4()};
 ctx.U.roadVelocity={value:new T.Vector2()};
 ctx.U.impact={value:new T.Vector3()};
 for(const axis of ['railF','railR','railUp'])ctx.U[axis]={value:new T.Vector3()};
 function particles(count,vs,fs,mode){
   const g=new Batch();
   for(let i=0;i<count;i++){
     const p=R();g.quad(p,p,p,p,R(),i%2===0?-1:1);
   }
   const material=ctx.materials.shader(vs,fs,{forceSinglePass:true,transparent:true,blending:mode,depthWrite:false});
   const m=g.mesh(material,ctx.scene,false);
   m.layers.set(4);m.frustumCulled=false;m.renderOrder=9;return m;
 }
 const rain=particles(5100,rainVS,rainFS,T.AdditiveBlending);
 const spray=particles(2720,sprayVS,sprayFS,T.NormalBlending);
 const exhaust=particles(158,exhaustVS,exhaustFS,T.NormalBlending);
 const sparks=particles(178,sparksVS,sparksFS,T.AdditiveBlending);
 return (state,detail=2)=>{
   rain.geometry.setDrawRange(0,(detail>1?5100:detail?2976:1460)*6);
   spray.geometry.setDrawRange(0,(detail>1?2720:detail?1380:636)*6);
   exhaust.visible=state.v<11.7;
   sparks.visible=state.hit>.017&&state.lock>0;
   if(sparks.visible){
      const t=road(state.impactS),p=point(t,state.hitSide*5.004,.667);
      const elapsed=.38-state.lock;
      const energy=state.hit*(.8+.54*Math.exp(-elapsed*11.2));
      ctx.U.impact.value.set(energy,state.hitSide,elapsed/.38);
      ctx.U.hitLight.value.set(...p,energy*Math.exp(-elapsed*15.5));
      ctx.U.railF.value.set(t.sin,t.g,-t.cos).normalize();
      ctx.U.railR.value.set(t.cos,t.bank,t.sin).normalize();
      ctx.U.railUp.value.crossVectors(ctx.U.railR.value,ctx.U.railF.value).normalize();
   }else ctx.U.hitLight.value.w=0;
   spray.visible=state.v>1.3;ctx.U.uSlip.value=state.slip||0;
   if(spray.visible){
      const t=road(state.s),a=state.dir-t.h;
      const contacts=footprints(state,t);
      ctx.U.rearTyres.value.fromArray(contacts.rear);
      ctx.U.frontTyres.value.fromArray(contacts.front);
      ctx.U.roadVelocity.value.set(Math.cos(a)*state.v/(1.-t.k*state.u),Math.sin(a)*state.v);
   }
 };
}
