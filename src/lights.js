import * as T from 'three';
import {Batch} from './geometry.js';
const glintVS=`
attribute float kind;
attribute vec3 tone;
varying vec3 vC;
varying vec2 vUv;
varying float vType;
void main(){
 vec3 world=(modelMatrix*vec4(position,1.)).xyz;
 vec4 center=viewMatrix*vec4(world,1.);
 vC=tone*exp(-max(0.,-center.z-20.)*.0095)*(1.-smoothstep(314.,420.,-center.z));vType=kind;
 float radius=abs(kind);
 vec2 offset=(uv-.5)*radius;
 center.xy+=offset;
 center.z+=min(.22,.005*abs(center.z)+.035);
 gl_Position=projectionMatrix*center;
 vUv=uv*2.-1.;
}`;
const glintFS=`
varying vec3 vC;
varying vec2 vUv;
varying float vType;
void main(){
 float r=length(vUv);
 float falloff=exp(-r*4.1)*(1.-smoothstep(.65,1.,r));
 float spark=exp(-r*17.);
 float streak=exp(-abs(vUv.y)*155.)*exp(-abs(vUv.x)*6.);
 gl_FragColor=vec4(vC*(falloff*.34+spark*.92+streak*.26),1.);
}`;
export function glints(data,parent){
 const g=new Batch();
 for(const [p,r,c] of data)g.quad(p,p,p,p,c,r);
 const mat=new T.ShaderMaterial({vertexShader:glintVS,fragmentShader:glintFS,transparent:true,depthWrite:false,
  side:T.DoubleSide,blending:T.AdditiveBlending,forceSinglePass:true});
 const m=g.mesh(mat,parent,false);m.frustumCulled=false;
 return m;
}
