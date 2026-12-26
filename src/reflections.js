import * as T from 'three';
import {road,point} from './track.js';
import {smooth} from './math.js';

// Three rolling cubemaps serve the whole route, independent of lap length.
// Two probes are crossfaded in the paint shader. The spare captures a single
// face at a time on the approach. A jump in rendering time fills only the
// probes needed at that location, important for reproducible replay exports.
export function reflectionCache(renderer,scene,U,hdr){
 const span=20;
 const slots=Array.from({length:3},()=>({
    index:-1,filled:0,pose:new T.Vector4(),
    target:new T.WebGLCubeRenderTarget(192,{
      type:hdr?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,
      minFilter:T.LinearMipmapLinearFilter,stencilBuffer:false,
    }),
 }));
 const cube=new T.CubeCamera(.19,480,slots[0].target);
 cube.layers.enable(1);
 cube.coordinateSystem=renderer.coordinateSystem;
 cube.updateCoordinateSystem();
 function slot(index){
   const r=slots[index%slots.length];
   if(r.index!==index){
      r.index=index;r.filled=0;
      const t=road(index*span);
      r.pose.set(...point(t,0,1.073),t.h);
   }
   return r;
 }
 // Only scenery and road layers enter the capture. Lighting and visibility
 // are evaluated at the probe itself. The vehicle's light rig is moved out
 // of range to keep reflections independent of driver position and speed.
 const origin=new T.Vector3();
 function capture(r,count,place,detail){
   const {target,pose,index}=r;
   const old=renderer.getRenderTarget(),hit=U.hitLight.value.w;
   const s=U.uStation.value,time=U.uTime.value,gain=U.mirrorGain.value;
   origin.copy(U.uOrigin.value);
   try{
     place(index*span,detail);
     U.hitLight.value.w=0;
     U.uTime.value=0;
     U.mirrorGain.value=0;
     U.uOrigin.value.set(10000,10000,10000);
     cube.position.set(pose.x,pose.y,pose.z);
     cube.updateMatrixWorld(true);
     for(let i=0;i<count && r.filled<6;i++){
        const face=r.filled++;
        target.texture.mipmapsAutoUpdate=face===5;
        renderer.setRenderTarget(target,face,0);
        renderer.render(scene,cube.children[face]);
     }
   }finally{
     renderer.setRenderTarget(old);
     U.uOrigin.value.copy(origin);
     U.mirrorGain.value=gain;
     U.uTime.value=time;
     U.hitLight.value.w=hit;
     place(s,detail);
   }
 }
 renderer.domElement.addEventListener('webglcontextlost',()=>{
    for(const r of slots){r.filled=0;r.target.dispose();}
 });
 return (place,detail,prefetch=0)=>{
    U.probeWeight.value=detail>=2?1:0;
    if(detail<2)return;
    const distance=U.uStation.value/span;
    const index=Math.floor(distance),f=distance-index;
    const a=slot(index),b=slot(index+1),mix=smooth(.14,.86,f);
    if(a.filled<6)capture(a,6,place,detail);
    if(b.filled<6 && (prefetch||mix>0 || distance>.0001))capture(b,mix?6:prefetch||1,place,detail);
    else if(f>.23){
       const next=slot(index+2);
       if(next.filled<6)capture(next,1,place,detail);
    }
    const other=b.filled===6?b:a;
    U.probeMap.value=a.target.texture;
    U.probeNext.value=other.target.texture;
    U.probeA.value.copy(a.pose);
    U.probeB.value.copy(other.pose);
    U.probeBlend.value=mix;
 };
}
