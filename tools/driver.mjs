// A preview-point test driver. Only pedals and steering go into the live game.
import {road} from '../src/track.js';
import {clamp,wrapAngle,smooth} from '../src/math.js';
export function driver(a){
 const t=road(a.s),v=Math.max(a.v,1);
 const look=road(a.s+2.7+v*.245);
 let limit=46.1;
 for(let i=0;i<176;i+=3){
   const k=Math.abs(road(a.s+i+3).k);
   const corner=Math.sqrt(11.65/Math.max(k,.0001));
   limit=Math.min(limit,Math.sqrt(corner*corner+2*9.8*Math.max(0,i-v*.21)));
 }
 const err=wrapAngle(a.dir-t.h);
 const maxRate=Math.min(v*.109,(14.3+.0021*v*v-.89*a.hand-2.2*a.brake)/v);
 const target=clamp((look.k*v*.73-.16*a.u-2.81*err)/Math.max(.1,maxRate*1.092),-1,1);
 const steer=Math.sign(target)*(Math.sqrt(.68**2+1.28*Math.abs(target))-.68)/.64;
 return {steer,gas:clamp((limit-v)*1.03+.54),brake:clamp((v-limit)*.86),slide:false};
}
