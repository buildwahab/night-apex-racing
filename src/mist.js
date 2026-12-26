import * as T from 'three';
import {Batch,add,mul} from './geometry.js';
import {random} from './math.js';
const vertex=`
uniform float uTime;
uniform vec3 drift;
uniform float spread;
attribute vec3 tone;
attribute float kind;
varying vec2 mask;
varying float life,seed;
varying vec3 dye,world;
void main(){
  float a=fract(kind*176.26),b=fract(kind*272.836);
  float t=fract(kind+uTime*(.127+.108*a));
  float diameter=spread*(.16+.64*t)*(.85+.61*b);
  vec3 p=position+t*drift+
   vec3(sin(kind*42.+3.1*t)*.23,.2*b,(a-.5)*.74)*t*spread;
  vec4 eye=viewMatrix*vec4(p,1.);
  eye.xy+=(uv-.5)*diameter;
  gl_Position=projectionMatrix*eye;
  mask=uv;life=t;seed=a;dye=tone;world=p;
}`;
const fragment=`
varying vec2 mask;
varying float life,seed;
varying vec3 dye,world;
void main(){
 vec2 center=mask-.5;
 float falloff=1.-smoothstep(.05,.487,length(center));
 vec3 vapor=texture2D(weather,center*.47+seed+vec2(life,0.)*.29).rgb;
 float billow=smoothstep(.28,.91,dot(vapor,vec3(.48,.38,.34)));
 float f=falloff*sin(life*3.141592)*billow*.153;
 gl_FragColor=vec4(haze(dye,world),f);
}`;
export function steam(site,sources,{drift=[-1.73,4.08,-.46],size=3.3,seed=7154}={}){
 if(!sources.length)return;
 const g=new Batch();
 const rng=random(seed);
 for(const {p,color=[.38,.42,.49],radius=.317,n=36} of sources){
    for(let i=0;i<n;i++){
       const center=add(p,[(rng()-.5)*radius,0,(rng()-.5)*radius]);
       g.quad(center,center,center,center,mul(color,.63+.48*rng()),rng()*194.);
    }
 }
 const material=site.ctx.materials.shader(vertex,fragment,{
   uniforms:{...site.ctx.U,drift:{value:new T.Vector3(...drift)},spread:{value:size}},
   depthWrite:false,transparent:true,forceSinglePass:true,
 });
 const m=g.mesh(material,site.root,false);
 m.layers.set(1);m.renderOrder=4;m.frustumCulled=false;
}
