import * as T from 'three';
import mesh from './glsl/mesh.glsl';
import {smooth} from './math.js';

// Drawing every interior triangle with alpha blending makes a transparent
// vehicle look like a luminous solid. A depth-only pass isolates the shell
// before tinting it, keeping the road legible through the silhouette.
const ghostFragment=`
 uniform float opacity,brake;
 uniform vec3 center;
 varying vec3 vP,vC,vN;
 varying float vKind;
 void main(){
   clipReflected(vP);
   float range=length(cameraPosition-center);
   float fade=smoothstep(2.75,6.09,range)*(1.-smoothstep(79.,139.,range));
   float a=opacity*fade;
   if(a<.014)discard;
   vec3 eye=normalize(cameraPosition-vP);
   vec3 N=normalize(vN);
   float rim=1.-abs(dot(N,eye));
   float line=rim*rim;
   float glow=smoothstep(.55,.96,rim);
   float kind=mod(floor(vKind+.5),16.);
   vec3 dye=vec3(.021,.228,.332)*(.56+abs(N.y)*.39+max(vC.b,vC.g)*.51);
   dye+=vec3(.117,.782,1.22)*line;
   if(kind==9.||kind==12.)dye*=.5;
   if(kind==4.)dye=dye*.47+vec3(.052,.086,.156)*glow;
   a*=.42+.45*line;
   if(kind==5.||kind==6.||kind==7.){
      float power=kind==6.?.06+brake*1.78:1.+brake*.43;
      dye=vec3(.39,2.33,3.48)*power;
      a=opacity*fade*.86;
   }
   gl_FragColor=vec4(haze(dye,vP),a);
 }`;
export function makeGhost(ctx,car){
 const group=new T.Group();
 const opacity={value:0},brake={value:0};
 const common={uniforms:{...ctx.U,opacity,brake,center:{value:group.position}},
    transparent:true,forceSinglePass:true};
 const mask=ctx.materials.shader(mesh,ghostFragment,{...common,colorWrite:false,depthWrite:true});
 const surface=ctx.materials.shader(mesh,ghostFragment,{...common,depthWrite:false,depthFunc:T.EqualDepth});
 function reuse(source){
    const group=new T.Group();
    group.position.copy(source.position);
    for(const [i,material]of [mask,surface].entries()){
       const mesh=new T.Mesh(source.userData.compact,material);
       mesh.layers.set(5);
       mesh.renderOrder=1+i;
       group.add(mesh);
    }
    return group;
 }
 const shell=reuse(car.userData.shell);
 const wheels=car.userData.wheels.map(reuse);
 group.add(shell,...wheels);
 group.userData={shell,wheels};
 ctx.scene.add(group);
 group.visible=false;
 function update(a,g,pose){
   group.visible=!!g&&Math.abs(a.s-g.s)<139;
   if(!group.visible)return;
   const separation=Math.hypot(a.s-g.s,(a.u-g.u)*1.68);
   opacity.value=.92*smooth(.85,4.08,separation);
   brake.value=Math.max(g.brake,g.hand);
   group.visible=opacity.value>.023;
   if(group.visible)pose(group,g);
 }
 return {group,update};
}
