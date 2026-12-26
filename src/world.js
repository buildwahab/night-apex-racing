import {pools,poolIndex} from './runoff.js';
import {serviceRoad} from './service.js';
import {reservoirSite} from './reservoir.js';
import {onsen} from './onsen.js';
import {w,terrain,trees,understory} from './land.js';
import {courseEquipment} from './equipment.js';
import {shelter,shelterFactor,covers} from './site.js';
import {gallery} from './galleries.js';
import {makeBridge} from './bridge.js';
import * as T from 'three';
import {Batch,add,mix3,Y} from './geometry.js';
import {road,point,at,TURNS,LAST} from './track.js';
import {smooth,random,hash} from './math.js';
import {glints} from './lights.js';
import {sign} from './signs.js';

const axis=t=>[t.cos,0,t.sin];
const back=t=>[-t.sin,0,t.cos];
const boxAt=(g,t,u,v,d,W,H,D,c,k=0)=>g.box(point(t,u,v,d),W,H,D,c,k,axis(t),Y,back(t));
const rail=0x939ea7, darkSteel=0x4a5357,concrete=0x7a7d76;
function paving(g,rows){
 g.grid(6,rows.length-1,(u,v,i,j)=>{
   const t=rows[j],x=[-5.53,-5.2,-4.6,0,4.6,5.2,5.53][i];
   return {p:point(t,x,-Math.max(0,Math.abs(x)-5.12)*.14),u:x,v:t.s};
 },0xffffff,0);
}
function ribbon(g,rows,side,profile,c,k=0){
 g.grid(profile.length-1,rows.length-1,(u,v,i,j)=>{
   const t=rows[j],p=profile[i];
   return {p:point(t,p[0]*side,p[1]),u:t.s,v:u,c:p[2]??c};
 },c,k);
}
function furniture(g,rows,side){
 const start=rows[0].s,end=rows.at(-1).s;
 ribbon(g,rows,side,[[5.13,-.012],[5.14,.11],[5.25,.15],[5.59,.15],[5.61,-.04]],concrete,8);
 ribbon(g,rows,side,[[5.25,.48],[5.15,.55],[5.16,.615],[5.24,.667],[5.15,.73],[5.15,.81],[5.26,.866],[5.31,.868]],
   rail,14);
 for(let d=Math.ceil(start/3)*3;d<end;d+=3){
   const t=road(d);
   boxAt(g,t,side*5.32,.488,0,.143,.85,.157,darkSteel,2);
   boxAt(g,t,side*5.25,.65,0,.09,.36,.32,0x566066,2);
   if(d%12===0){
     boxAt(g,t,side*5.27,.98,0,.09,.29,.072,0xc1cbc6,2);
     boxAt(g,t,side*5.27,1.045,0,.17,.15,.09,0x222831);
     boxAt(g,t,side*5.27,1.045,-.054,.138,.106,.028,side===1?0xff9045:0xe8f7fc,6);
   }
   if(d%6===0)boxAt(g,t,side*5.111,.69,0,.027,.057,.196,0xffbb63,6);
 }
 for(const [idx,[s,l,degrees]] of TURNS.entries()){
   const dir=Math.sign(degrees);
   const spacing=Math.abs(degrees)>100?9:18;
   if(side!==-dir)continue;
   for(let n=s+14;n<s+l-3;n+=spacing){
     if(n<start||n>=end||shelter(n,6))continue;
     const t=road(n),height=Math.abs(degrees)>100?1.87:1.59,size=Math.abs(degrees)>100?1.06:.81;
     boxAt(g,t,side*5.7,height*.5,0,.077,height,.08,0x899899,2);
     const fn=(x,y)=>point(t,side*5.7+x*size,height+y*size,-.055+dir*x*.258);
     sign(g,fn,dir>0?0:1);
   }
 }
}
function lamp(g,s,side,warm,data,billboards){
 const t=road(s),height=7.08;
 const pt=(u,v,d)=>point(t,u*side,v,d);
 const shaft=pt(5.86,0),top=pt(5.86,height-.86),bend=pt(5.67,height-.49),elbow=pt(5.29,height-.23),end=pt(3.16,height);
 g.tube(shaft,top,.113,0x747e83,2,8,.073);
 g.tube(shaft,pt(5.86,1.07),.16,darkSteel,2,8,.137);
 g.tube(top,bend,.073,0x889398,2,7);
 g.tube(bend,elbow,.073,0x889398,2,7);
 g.tube(elbow,end,.073,0x889398,2,7,.055);
 boxAt(g,t,side*3.2,height,0,1.09,.17,.43,0x3d4449,2);
 boxAt(g,t,side*3.2,height-.087,0,.89,.08,.332,warm?[11,5.17,1.58]:[5.2,9.3,11],7);
 const center=pt(3.2,height-.158);
 data.push({s,p:center,k:warm?1:-.75});
 billboards.push([center,8.5,warm?[1.52,.56,.12]:[.43,.74,.93]]);
}
function overhead(g,rows){
 const a=rows[0].s,b=rows.at(-1).s;
 const step=36;
 for(let s=Math.ceil(a/step)*step;s<b;s+=step){
   if(s>146)continue;
   const pole=t=>at(t,7.26,10.06);
   g.tube(at(s,7.26,0),pole(s),.17,0x46433e,0,7,.109);
   for(let y of [8.7,9.23])boxAt(g,road(s),7.26,y,0,2.45,.113,.12,darkSteel);
   for(let x of [6.23,6.77,7.69,8.14]){
     const pt=t=>mix3(at(s,x,9.39),at(s+step,x,9.39),t);
     const points=Array.from({length:10},(_,i)=>add(pt(i/9),[0,-Math.sin(i*Math.PI/9)*.72,0]));
     g.pipe(points,.017,0x1b2024,0,3);
   }
 }
}
export function makeWorld(ctx){
 const {scene,materials,U}=ctx;
 const chunks=[],lights=[],billboards=[];
 const step=48;
 for(let d=-90;d<LAST-1;d+=step){
   const end=Math.min(LAST,d+step);
   const root=new T.Group();
   scene.add(root);
   const g=new Batch(),p=new Batch(),f=new Batch(),shrubs=new Batch(),rocks=new Batch();
   const rows=Array.from({length:end-d+1},(_,i)=>road(d+i));
   paving(p,rows);
   for(let side of [-1,1]){
     terrain(g,rows.filter((t,i)=>i%2===0||i===rows.length-1),side);
     trees(f,rows,side,random(d*17*side+340));
     understory(rocks,shrubs,rows,side);
     furniture(g,rows,side);
   }
   overhead(g,rows);
   for(let s=Math.ceil((d-11)/32)*32+11;s<end;s+=32){
     if(shelter(s,3))continue;
     const side=s<128?1:(w(s,-1)>.45?-1:w(s,1)>.45?1:hash(s)>.5?1:-1);
     lamp(g,s,side,s<170||hash(s-1)>.28,lights,billboards);
   }
   const surf=p.mesh(materials.road,root);
   surf.layers.set(1);surf.renderOrder=-5;
   g.mesh(materials.scenery,root).name="road "+d;
   const leaves=f.mesh(materials.foliage,root,false);
   leaves.renderOrder=3;
   const near=new T.Group();root.add(near);
   if(shrubs.index.length)shrubs.mesh(materials.foliage,near,false).renderOrder=2;
   if(rocks.index.length)rocks.mesh(materials.scenery,near);
   chunks.push({root,near,center:d+step*.5});
 }
 const sites=[makeBridge(scene,materials,lights),...covers.map(c=>gallery(ctx,lights,c)),...courseEquipment(ctx,lights),onsen(ctx,lights),reservoirSite(ctx,lights),serviceRoad(ctx,lights)];
 glints(billboards,scene);
 return function update(s,detail){
   U.uCover.value=shelterFactor(s); U.uStation.value=s;
   const first=poolIndex(s);
   U.uPools.value.forEach((v,i)=>{
      const basin=pools[first+i];
      if(basin)v.fromArray(basin);
      else v.set(-950,0,1,1);
   });
   for(const site of sites)site.update(s,detail);
   for(const {root,near,center} of chunks){
     const delta=center-s;
     near.visible=delta<(detail?156:87)&&delta>-(detail?91:60);
     root.visible=delta<(detail?356:218)&&delta>-(detail?136:78);
   }
   const focus=s+(detail?21:10);
   lights.sort((a,b)=>Math.abs(a.s-focus)-Math.abs(b.s-focus));
   const budget=detail?U.uLights.value.length:4;
   const edge=Math.abs(lights[budget].s-focus);
   U.uLights.value.forEach((v,i)=>{
      const {p,k}=lights[i];
      const weight=smooth(0,detail?12:5,edge-Math.abs(lights[i].s-focus));
      v.set(p[0],p[1],p[2],k*weight);
   });
 };
}
