import {reflectionCache} from './reflections.js';
import beadsURL from './maps/beads.webp';
import bushesURL from './maps/understory.webp';
import signURL from './maps/signs.webp';
import * as T from 'three';
import common from './glsl/common.glsl';
import mesh from './glsl/mesh.glsl';
import sky from './glsl/sky.glsl';
import scenery from './glsl/scenery.glsl';
import simpleScenery from './glsl/scenery-low.glsl';
import foliage from './glsl/foliage.glsl';
import road from './glsl/road.glsl';
import vehicle from './glsl/vehicle.glsl';
import composite from './glsl/composite.glsl';
import edge from './glsl/edge.glsl';
import optics from './glsl/optics.glsl';
import water from './glsl/water.glsl';
import surfaceURL from './maps/pavement.webp';
import basaltURL from './maps/basalt.webp';
import weatherURL from './maps/weather.webp';
import foothillsURL from './maps/foothills.webp';
import lunaURL from './maps/luna.webp';
import rangesURL from './maps/ranges.webp';
import cedarURL from './maps/cedars.webp';
import {clamp} from './math.js';

const fullVertex=`varying vec2 coords;
void main(){ coords=uv;gl_Position=vec4(position.xy,0.,1.); }`;
function post(fragmentShader,uniforms) {
  return new T.ShaderMaterial({vertexShader:fullVertex,fragmentShader,uniforms,depthTest:false,depthWrite:false});
}
const uni=value=>({value});
const sizes=()=>new T.Vector2();
const sampleVS=`varying vec3 vDir;
void main(){
 vDir=position;
 vec4 p=projectionMatrix*(viewMatrix*vec4(position*900.+cameraPosition,1.));
 gl_Position=p.xyww;
}`;
const downFS=`uniform sampler2D inputImage;
uniform vec2 stepUV;
uniform float first;
varying vec2 coords;
void main(){
 vec2 d=stepUV*.82;
 vec3 s=texture2D(inputImage,coords+vec2(-d.x,-d.y)).rgb+texture2D(inputImage,coords+vec2(d.x,-d.y)).rgb+
        texture2D(inputImage,coords+vec2(-d.x,d.y)).rgb+texture2D(inputImage,coords+vec2(d.x,d.y)).rgb;
 vec3 c=s*.25;
 float v=max(max(c.x,c.y),c.z);
 float w=smoothstep(.22,1.1,v);
 gl_FragColor=vec4(c*mix(1.,w,first),1.);
}`;
const blurFS=`uniform sampler2D inputImage;
uniform vec2 stepUV;
varying vec2 coords;
void main(){
 vec3 c=texture2D(inputImage,coords).rgb*.227;
 c+=(texture2D(inputImage,coords+1.38461*stepUV).rgb+texture2D(inputImage,coords-1.38461*stepUV).rgb)*.316216;
 c+=(texture2D(inputImage,coords+3.23077*stepUV).rgb+texture2D(inputImage,coords-3.23077*stepUV).rgb)*.07027;
 gl_FragColor=vec4(c,1.);
}`;
export async function makeRenderer(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',stencil:false});
 renderer.info.autoReset=false;
 const hdr=renderer.extensions.has('EXT_color_buffer_float');
 const scene=new T.Scene();
 const camera=new T.PerspectiveCamera(57,1,.05,1600);
 const mirror=new T.PerspectiveCamera();
 const rear=new T.PerspectiveCamera(26,3.56,.14,700);
 rear.layers.enable(1);
 const loader=new T.TextureLoader();
 const maps=await Promise.all([surfaceURL,weatherURL,basaltURL,rangesURL,cedarURL,signURL,bushesURL,beadsURL,foothillsURL,lunaURL].map(async(url,i)=>{
   const map=await loader.loadAsync(url);
   if(i!==9)map.wrapS=T.RepeatWrapping;
   if(i<3||i===7)map.wrapT=T.RepeatWrapping;
   if(i===0||i===5) map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
   return map;
 }));
 const [pavement,weather,basalt,ranges,cedars,signs,bushes,beads,foothills,luna]=maps;
 const U={
   leafMSAA:uni(0),rigTravel:uni(1),uMotion:uni(1),uCover:uni(0),uStation:uni(0),uInside:uni(0),wiper:uni(0),rearGlass:uni(null),uTime:uni(0),uOrigin:uni(new T.Vector3()),uF:uni(new T.Vector3()),uR:uni(new T.Vector3()),uUp:uni(new T.Vector3()),
   uPools:uni(Array.from({length:4},()=>new T.Vector4())),
   uLights:uni(Array.from({length:12},()=>new T.Vector4(0,1000,0,0))),
   hitLight:uni(new T.Vector4()),uBrake:uni(0),uSpeed:uni(0),yawRate:uni(0),bodySlip:uni(0),uMirror:uni(0),uPlane:uni(new T.Vector4()),
   foothills:uni(foothills),luna:uni(luna),pavement:uni(pavement),basalt:uni(basalt),weather:uni(weather),ranges:uni(ranges),cedars:uni(cedars),bushes:uni(bushes),
   probeMap:uni(null),probeNext:uni(null),probeWeight:uni(0),probeBlend:uni(0),
   probeA:uni(new T.Vector4()),probeB:uni(new T.Vector4()),beads:uni(beads),
   signs:uni(signs),decals:uni(null),reflection:uni(null),mirrorProjection:uni(new T.Matrix4()),mirrorGain:uni(1),
 };
 const shader=(vs,fs,extra={})=>new T.ShaderMaterial({uniforms:U,vertexShader:vs,fragmentShader:common+'\n'+fs,side:T.DoubleSide,...extra});
 const materials={
   scenery:shader(mesh,'#ifdef LIGHTWEIGHT\n'+simpleScenery+'\n#else\n'+scenery+'\n#endif'),foliage:shader(mesh,foliage,{defines:{LEAVES:1},alphaToCoverage:true}),road:shader(mesh,road),
   vehicle:shader(mesh,vehicle),shader,
 };
 const skyMesh=new T.Mesh(new T.SphereGeometry(1,48,24),shader(sampleVS,sky,{side:T.BackSide,depthWrite:false}));
 skyMesh.frustumCulled=false;skyMesh.renderOrder=50;scene.add(skyMesh);
 const target=(depth=false)=>new T.WebGLRenderTarget(2,2,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:depth,stencilBuffer:false});
 const probes=reflectionCache(renderer,scene,U,hdr);
 const frame=target(true),mirrorFrame=target(true),rearFrame=target(true);
 frame.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType);
 rearFrame.setSize(384,108);
 const down=post(downFS,{inputImage:uni(null),stepUV:uni(sizes()),first:uni(1)});
 const blur=post(blurFS,{inputImage:uni(null),stepUV:uni(sizes())});
 const levels=Array.from({length:4},()=>[target(),target()]);
 const final=post(water+'\n'+composite.replace('/* CAMERA */',()=>optics),{
   invProjection:uni(camera.projectionMatrixInverse),viewToWorld:uni(camera.matrixWorld),eye:uni(camera.position),
   zBuffer:uni(frame.depthTexture),lens:uni(sizes()),detail:uni(2),
   uOrigin:U.uOrigin,uF:U.uF,uR:U.uR,uUp:U.uUp,uCover:U.uCover,uLights:U.uLights,
   uMotion:U.uMotion,rigTravel:U.rigTravel,yawRate:U.yawRate,bodySlip:U.bodySlip,
   uInside:U.uInside,wiper:U.wiper,uGlassCover:U.uCover,
   inputImage:uni(frame.texture),uTime:U.uTime,uSpeed:U.uSpeed,
   stepUV:uni(sizes()),weather:U.weather,gain:uni(1.0),
   ...Object.fromEntries(levels.map(([a],i)=>['bloom'+i,uni(a.texture)]))
 });
 // Light spatial reconstruction on single-sample modes. The Ultra target
 // resolves four independent samples directly, without an extra gamma pass.
 const display=new T.WebGLRenderTarget(2,2,{depthBuffer:false,stencilBuffer:false});
 const edges=post(edge,{colorBuffer:uni(display.texture),stepUV:final.uniforms.stepUV});
 // Release the old target listeners while the old context is still lost.
 // Otherwise a resize during restoration can try to free obsolete GL handles
 // against the new device. CPU-side mesh/texture data stays available.
 canvas.addEventListener('webglcontextlost',()=>{
   const targets=[frame,mirrorFrame,rearFrame,display,...levels.flat()];
   for(const t of targets)t.dispose();
   for(const m of [down,blur,final,edges])m.dispose();
   for(const t of maps)t.dispose();
   const seen=new Set();
   scene.traverse(obj=>{
     for(const value of [obj.material,obj.geometry])if(value?.dispose&&!seen.has(value)){
        value.dispose();seen.add(value);
     }
   });
   fullMesh.geometry.dispose();
 });
 const fullCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const fullMesh=new T.Mesh(new T.PlaneGeometry(2,2),final);
 fullMesh.frustumCulled=false;
 function pass(mat,dst) {
   fullMesh.material=mat;
   renderer.setRenderTarget(dst);renderer.render(fullMesh,fullCamera);
 }
 let res={w:0,h:0};
 function resize(width=innerWidth,height=innerHeight,scale=1,detail=2){
   const w=Math.max(8,Math.round(width*scale)),h=Math.max(8,Math.round(height*scale));
   // Compile short versions of the most expensive lighting paths when
   // entering the low tier. No extra per-fragment tier decisions are needed.
   if((detail===0)!==(res.detail===0)){
      for(const m of [materials.foliage,materials.road,materials.scenery,materials.vehicle]){
         if(detail===0)m.defines.LIGHTWEIGHT=1;
         else delete m.defines.LIGHTWEIGHT;
         m.needsUpdate=true;
      }
   }
   res={w,h,detail};
   const refl=detail>=2?.54:.37;
   U.mirrorGain.value=detail?1:0;
   camera.aspect=width/height;camera.updateProjectionMatrix();
   renderer.setSize(w,h,false);
   if(frame.samples!==(detail>2?4:0)){frame.samples=detail>2?4:0;frame.dispose();}
   frame.setSize(w,h);mirrorFrame.setSize(Math.max(1,Math.round(w*refl)),Math.max(1,Math.round(h*refl)));
   display.setSize(detail===3?2:w,detail===3?2:h);
   final.uniforms.stepUV.value.set(1/w,1/h);
   final.uniforms.detail.value=detail;
   levels.forEach((pair,i)=>pair.forEach(t=>t.setSize(Math.max(1,w>>(i+1)),Math.max(1,h>>(i+1)))));
 }
 camera.layers.enable(1);camera.layers.enable(2);camera.layers.enable(3);
 mirror.layers.enable(3);
 camera.layers.enable(4);camera.layers.enable(5);
 rear.layers.enable(4);rear.layers.enable(5);
 mirror.layers.enable(5);
 function render(place){
   renderer.info.reset();
   camera.updateMatrixWorld();
   const origin=U.uOrigin.value,normal=U.uUp.value;
   U.uPlane.value.set(normal.x,normal.y,normal.z,-normal.dot(origin));
   probes(place,res.detail);
   if(res.detail){
     mirror.position.copy(camera.position).sub(origin).reflect(normal).add(origin);
     const direction=camera.getWorldDirection(new T.Vector3()).reflect(normal);
     mirror.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(normal);
     mirror.lookAt(direction.add(mirror.position));
     mirror.projectionMatrix.copy(camera.projectionMatrix);
     mirror.updateMatrixWorld();
     U.mirrorProjection.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
     U.reflection.value=null;U.uMirror.value=1;
     renderer.setRenderTarget(mirrorFrame);
     renderer.render(scene,mirror);
   }
   U.reflection.value=mirrorFrame.texture;U.uMirror.value=0;
   if(U.uInside.value>.5&&camera.aspect>1.2){
     rear.position.copy(origin).addScaledVector(U.uF.value,-2.56).addScaledVector(normal,1.27);
     rear.up.copy(normal);
     rear.lookAt(rear.position.clone().addScaledVector(U.uF.value,-6.).addScaledVector(normal,-.41));
     U.rearGlass.value=null;U.mirrorGain.value=0;
     renderer.setRenderTarget(rearFrame);renderer.render(scene,rear);
     U.rearGlass.value=rearFrame.texture;U.mirrorGain.value=res.detail?1:0;
   }
   U.leafMSAA.value=res.detail===3?1:0;
   renderer.setRenderTarget(frame);renderer.render(scene,camera);
   U.leafMSAA.value=0;
   let input=frame;
   for(let i=0;i<levels.length;i++){
     const [t,s]=levels[i];
     down.uniforms.inputImage.value=input.texture;down.uniforms.first.value=i===0?1:0;
     down.uniforms.stepUV.value.set(1/input.width,1/input.height);
     pass(down,t);
     blur.uniforms.inputImage.value=t.texture;blur.uniforms.stepUV.value.set(1/t.width,0);pass(blur,s);
     blur.uniforms.inputImage.value=s.texture;blur.uniforms.stepUV.value.set(0,1/s.height);pass(blur,t);
     input=t;
   }
   const projection=camera.projectionMatrix.elements;
   final.uniforms.lens.value.set(.5*projection[0],.5*projection[5]);
   if(res.detail===3)pass(final,null);
   else{
      pass(final,display);
      pass(edges,null);
   }
 }
 if(__DEV__)window.probe=(x,y)=>{
    const r=new T.Raycaster();
    r.layers.enableAll();
    r.setFromCamera(new T.Vector2(2*x-1,1-2*y),camera);
    const meshes=[];
    scene.traverseVisible(a=>{if(a.isMesh&&!a.material.transparent&&a!==skyMesh)meshes.push(a);});
    return r.intersectObjects(meshes,false).slice(0,4).map(h=>({
      p:h.point.toArray().map(n=>Math.round(n*10)/10),d:Math.round(h.distance),asset:h.object.name,
      kind:h.object.geometry.attributes.kind?.getX(h.face.a),mat:Object.keys(materials).find(k=>materials[k]===h.object.material),
      uv:h.uv.toArray().map(n=>Math.round(n*10)/10)}));
 };
 // Prefetch the next reflection while the title is still visible. The cost
 // is independent of the window size and the result is used on launch.
 function prefetch(place){probes(place,res.detail,2);}
 return {renderer,scene,camera,U,materials,resize,render,final,hdr,prefetch,get res(){return res;}};
}
