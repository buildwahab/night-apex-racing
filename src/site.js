import * as T from 'three';
import {road,point,at} from './track.js';
import {Batch,add,mul,mix3,unit,sub,cross,Y} from './geometry.js';
import {glints} from './lights.js';
import {sign} from './signs.js';
import {lerp,TAU,smooth} from './math.js';
export const dull=0x4e565d,steel=0x99a5ad,concrete=0x939288,asphalt=0x23282d,fire=0xf15323;
export const sodium=[9.4,3.65,.70],led=[4.2,8.4,9.8],ruby=[3.54,.044,.016],sides=[-1,1];
export function frame(s){
 const t=road(s),R=unit([t.cos,t.bank,t.sin]),F=unit([t.sin,t.g,-t.cos]),U=unit(cross(R,F));
 return {p:(x=0,y=0,d=0)=>point(t,x,y,d),t,R,F,U};
}
export class Site{
  constructor(ctx,s0,s1){
    this.range=[s0,s1];this.g=new Batch();this.contact=new Batch();this.lights=[];this.halos=[];
    this.root=new T.Group();ctx.scene.add(this.root);this.ctx=ctx;
  }
  box(s,x,y,w,h,depth,c,k=0){
    const {p,R,F,U}=frame(s);
    this.g.box(p(x,y),w,h,depth,c,k,R,U,F);
  }
  pole(s,x,y,r,c=steel,k=2,start=0,end=r){
    this.g.tube(at(s,x,start),at(s,x,y),r,c,k,9,end,true);
  }
  run(s0,s1,x,y,r,c=steel,k=2,step=3){
    const n=Math.ceil((s1-s0)/step);
    const points=Array.from({length:n+1},(_,i)=>at(lerp(s0,s1,i/n),x,y));
    this.g.pipe(points,r,c,k,7);
  }
  // A strip profile in the road's moving frame. UVs are in metres.
  ribbon(s0,s1,p0,p1,color,k=10,step=2){
    const len=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);
    this.g.grid(1,Math.ceil((s1-s0)/step),(u,v)=>{
       const s=lerp(s0,s1,v);
       const a=lerp(p0[0],p1[0],u),b=lerp(p0[1],p1[1],u);
       return {p:at(s,a,b),u:s,v:b+u*(len-Math.abs(p1[1]-p0[1]))};
    },color,k);
  }
  board(s,x,y,w,h,id,emissive=false,angle=0){
     const {p,R,U,F}=frame(s);
     const width=add(mul(R,Math.cos(angle)),mul(F,Math.sin(angle)));
     const depth=unit(cross(width,U));
     const center=p(x,y);
     this.g.box(add(center,mul(depth,-.054)),w+.022,h+.023,.087,dull,2,width,U,depth);
     sign(this.g,(u,v)=>add(add(center,mul(width,u*w)),mul(U,v*h)),id,emissive);
  }
  light(s,x,y,amount,radius=3.5,strength=1){
    const p=at(s,x,y);
    this.lights.push({s,p,k:amount});
    if(radius>0)this.halos.push([p,radius,mul(amount>0?[1,.35,.076]:[.326,.65,.91],strength)]);
  }
  halo(p,r,c){this.halos.push([p,r,c]);}
  end(lights){
    this.g.mesh(this.ctx.materials.scenery,this.root).name="site "+this.range[0];
    if(this.contact.index.length){
      const shade=this.ctx.materials.shader(
       `attribute float kind;
        varying vec2 coord;
        varying vec3 world;
        varying float amount;
        void main(){
           coord=uv*2.-1.;
           world=(modelMatrix*vec4(position,1.)).xyz;
           amount=kind;
           gl_Position=projectionMatrix*(viewMatrix*vec4(world,1.));
        }`,
       `varying vec2 coord;
        varying vec3 world;
        varying float amount;
        void main(){
           clipReflected(world);
           vec2 d=abs(coord);
           float radius=sqrt(dot(d*d,d*d));
           float a=(1.-smoothstep(.18,.967,radius))*(1.-mist(world));
           gl_FragColor=vec4(.001,.003,.005,amount*a);
        }`,{transparent:true,depthWrite:false,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
      this.contact.mesh(shade,this.root,false).renderOrder=-4;
    }
    this.contact=null;
    if(this.halos.length)glints(this.halos,this.root);
    lights.push(...this.lights);
    this.g=null;return this;
  }
  update(s,detail){
    this.root.visible=s>this.range[0]-(detail?394:236)&&s<this.range[1]+(detail?135:88);
  }
}
export const covers=[{start:202,end:300,open:true},{start:926,end:1166,open:false}];
export function shelter(s,pad=0){
 for(const {start,end} of covers)if(s>=start-pad&&s<=end+pad)return true;
 return false;
}
export const shelterFactor=s=>covers.reduce((total,{start,end,open})=>total+
 smooth(start-3,start+6,s)*smooth(end+3,end-6,s)*(open?.70:1),0);
