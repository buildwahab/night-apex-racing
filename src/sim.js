import {wheelWater} from './runoff.js';
import {road,END,RADIUS,TURNS} from './track.js';
import {clamp,lerp,damp,smooth,wrapAngle} from './math.js';
export const HZ=120;
export const DT=1/HZ;
export const FRAMES=15;
export const SPLITS=[766,1578,END];
const ratios=[0,15.8,24.4,33.3,42.1,50.9,59.5];
export const zero={steer:0,gas:0,brake:0,slide:false};
// Horizontal projection of the corner, rear wheel lip and bumper at the
// current yaw angle. Keep an allowance for the curvature under the body.
export function carRadius(yaw,curvature){
 const s=Math.abs(Math.sin(yaw)),c=Math.abs(Math.cos(yaw));
 return Math.max(1.047*c+1.419*s,1.007*c+1.995*s,.936*c+2.253*s)+2.25*Math.abs(curvature);
}
export function state(){
 return {s:0,u:0,dir:0,yaw:0,v:0,rate:0,slip:0,steer:0,gas:0,brake:0,hand:0,
  time:0,tick:0,accel:0,lat:0,hit:0,hitSide:0,impactS:0,contacts:0,top:0,gear:1,rpm:1080,shift:0,
  travel:0,splits:[],finished:false,slide:0,lock:0};
}
// A distance-based moving frame, tyre force budget and two distinct headings.
// The tyres steer the velocity. The sprung body also yaws into slip, then recovers.
export function step(a,input,assist=true){
 if(a.finished)return;
 const t=road(a.s),v=a.v,prev=a.s;
 const requested=clamp(input.steer,-1,1);
 const release=Math.abs(requested)<Math.abs(a.steer);
 const power=clamp(input.gas),stop=clamp(input.brake);
 a.steer=damp(a.steer,requested,release?14:7.5,DT);
 a.gas=damp(a.gas,power,11,DT);
 a.brake=damp(a.brake,stop,19,DT);
 a.hand=damp(a.hand,input.slide?1:0,input.slide?8:4,DT);
 a.shift=Math.max(0,a.shift-DT);
 if(v>ratios[a.gear]*.965 && a.gear<6 && !a.shift){a.gear++;a.shift=.122;}
 if(v<ratios[a.gear-1]*.723 && a.gear>1 && !a.shift){a.gear--;a.shift=.091;}
 a.rpm=damp(a.rpm,clamp(v/ratios[a.gear]*8320+((a.gear===1)?1400*a.gas*smooth(14,2,v):0)+a.hand*972,1060,8580),15,DT);
 const rpmFactor=1.-.14*Math.pow((a.rpm-5700)/4000,2);
 const engine=a.gas*(a.shift?.38:1)*(8.12-.063*v)*rpmFactor;
 const drag=.00179*v*v+.282+(1.-a.gas)*.88;
 const scrape=smooth(3.77,4.08,Math.abs(a.u));
 const rollingLoss=.015*Math.abs(a.lat)+.0087*Math.abs(a.slip*v*v)+scrape*(1.8+.42*v);
 // Water displaced by the contact patches adds drag and slightly narrows
 // the lateral grip budget. The wet deck remains predictable at low speed.
 const wet=wheelWater(a,t);
 const water=wet.depth*smooth(7,28,v);
 const long=engine-12.25*a.brake-6.5*a.hand-drag-9.81*t.g-rollingLoss-1.24*water;
 a.v=clamp(v+long*DT,0,58.1);
 a.accel=damp(a.accel,v<=0&&long<0?0:long,8,DT);
 const headingError=wrapAngle(a.dir-t.h);
 const near=road(a.s+clamp(1.5+v*.146,2,8.65));
 const blend=Math.abs(a.steer);
 const feedback=assist?.27:0;
 const grip=14.3+.0021*v*v-.89*a.hand-2.2*a.brake-.91*water;
 const maxRate=Math.min(v*.109,grip/Math.max(1,v));
 const center=assist?(-headingError*(1.49-.95*blend)-.0068*a.u)*smooth(.5,7,v):0;
 const steer=a.steer*(.68+.32*blend);
 const desired=clamp(steer*maxRate*1.092+feedback*near.k*v+center,-maxRate,maxRate);
 a.rate=damp(a.rate,desired,10.4-4.2*a.hand,DT);
 const angVel=a.rate*smooth(.1,3.6,v);
 a.dir=wrapAngle(a.dir+angVel*DT);
 const load=clamp(Math.abs(angVel*v)/grip);
 const slipTarget=angVel*(.074+.104*load+.512*a.hand)*smooth(3.5,12,v);
 a.slip=damp(a.slip,clamp(slipTarget,-.46,.46),8.-4.7*a.hand,DT);
 a.lat=damp(a.lat,angVel*a.v,12,DT);
 a.slide=clamp(load*.38+a.hand*.84)*smooth(3,15,v);
 a.yaw=wrapAngle(a.dir+a.slip);
 const e=wrapAngle(a.dir-t.h);
 const ds=Math.max(0,Math.cos(e)*a.v*DT/(1.-t.k*a.u));
 a.u+=Math.sin(e)*a.v*DT;
 a.s+=ds;
 a.travel+=a.v*DT;
 a.top=Math.max(a.v,a.top);
 a.hit=Math.max(0,a.hit-DT*2.6);
 a.lock=Math.max(0,a.lock-DT);
 const side=Math.sign(a.u);
 const margin=RADIUS-carRadius(a.yaw-t.h,t.k);
 if(Math.abs(a.u)>margin){
   const shock=Math.max(0,Math.sin(e)*side*a.v);
   a.u=side*(margin-.01);
   if(shock>1.1 && !a.lock){
      a.hit=clamp(.12+shock*.082);
      a.hitSide=side;
      // Locate the struck bumper corner on the rail before redirecting the
      // velocity. Spray and incandescent flecks stay at this world position.
      const relative=a.yaw-t.h;
      const lead=Math.sign(side*Math.sin(relative))*1.994;
      a.impactS=a.s+(lead*Math.cos(relative)-side*.994*Math.sin(relative))/(1.-t.k*a.u);
      a.contacts++;
      a.lock=.38;
      a.v*=clamp(.765-shock*.036,.33,.84);
      a.dir=t.h-side*clamp(.024+shock*.011,.045,.17);
      a.rate=-side*.106;
      a.slip=clamp(wrapAngle(a.yaw-a.dir)*.73,-.46,.46);
   }else{
      a.v=Math.max(0,a.v-DT*(32.+v*.7));
      if(side*e>0)a.dir=t.h-side*.014;
   }
   a.yaw=a.dir+a.slip;
 }
 a.tick++;
 a.time=a.tick*DT;
 const next=SPLITS[a.splits.length];
 if(a.s>=next){
   const crossing=a.time-DT*(a.s-next)/Math.max(ds,1e-6);
   a.splits.push(crossing);
   if(next===END){a.time=crossing;a.s=END;a.finished=true;}
 }
}
export function pace(s){
 for(let i=0;i<TURNS.length;i++){
    const [d,l,degrees,r]=TURNS[i];
    if(s>d+l*.76)continue;
    const speed=Math.round(Math.sqrt(12.2*(l-r)/(Math.PI*Math.abs(degrees)/180))*3.6/5)*5;
    return {i,d,l,degrees,distance:d-s,speed,side:Math.sign(degrees),hairpin:Math.abs(degrees)>110};
 }
 return {i:TURNS.length,distance:END-s,finish:true};
}
export function clock(seconds){
 if(seconds==null||!Number.isFinite(seconds))return '––:––.–––';
 const ms=Math.floor(seconds*1000+.0001);
 const pad=(n,k=2)=>String(n).padStart(k,'0');
 return pad(Math.floor(ms/60000))+':'+pad(Math.floor(ms/1000)%60)+'.'+pad(ms%1000,3);
}
export function delta(value){return (value<0?'−':'+')+Math.abs(value).toFixed(3);}
export function record(tape,a){
 if((a.tick%(HZ/FRAMES)===0 && !a.finished)||a.finished)tape.push([
   Math.round(a.time*1000),Math.round(a.s*100),Math.round(a.u*100),Math.round(wrapAngle(a.yaw)*10000),Math.round(a.v*100),
   Math.round(a.travel*100),Math.round(a.steer*100),Math.round(a.brake*100),
   Math.round(a.hand*100),Math.round(a.slip*1000),a.gear,Math.round(a.rpm/10),
   Math.round(a.gas*100),a.hitSide*Math.round(a.hit*100)
 ]);
}
export function sample(tape,at,channel=0){
 if(!tape||tape.length<2)return null;
 const q=at*(channel===0?1000:100);
 let lo=0,hi=tape.length-1;
 while(hi>lo+1){const mid=(hi+lo)>>1;if(tape[mid][channel]<q)lo=mid;else hi=mid;}
 const a=tape[lo],b=tape[hi],f=clamp((q-a[channel])/Math.max(1,b[channel]-a[channel]));
 const mix=(i,k=.01)=>lerp(a[i],b[i],f)*k;
 const time=mix(0,.001),s=mix(1),u=mix(2),v=mix(4);
 const dt=Math.max(.01,(b[0]-a[0])*.001);
 const angle=wrapAngle((b[3]-a[3])*.0001);
 const yaw=a[3]*.0001+angle*f;
 const rate=clamp(angle/dt,-1.84,1.84);
 const accel=clamp((b[4]-a[4])*.01/dt,-21,10),lat=clamp(rate*v,-18,18);
 const modern=a.length>=12&&b.length>=12;
 const travel=modern?mix(5):s,steer=modern?mix(6):clamp(lat/14,-1,1);
 const brake=modern?mix(7):smooth(3,8,-accel),hand=modern?mix(8):0;
 const slip=modern?mix(9,.001):rate*.139;
 let gear=1;
 while(gear<6&&v>ratios[gear]*.955)gear++;
 const rpm=modern?mix(11,10):clamp(v/ratios[gear]*8320,1060,8580);
 if(modern)gear=f<.5?a[10]:b[10];
 const extra=a.length>=14&&b.length>=14;
 const gas=extra?mix(12):smooth(-1.3,4.2,accel);
 const impact=extra?mix(13):0;
 let impactS=s,lock=0;
 if(impact){
    // Reconstruct a stable contact station for old and new compact replays.
    let j=a[13]?lo:hi;
    while(j>0&&tape[j-1][13]&&tape[j-1][13]*impact>0&&tape[j][0]-tape[j-1][0]<96)j--;
    const event=tape[j];
    impactS=.01*event[1]+1.35;
    lock=clamp(.38-(time-event[0]*.001)-.031,0,.38);
 }
 return {time,s,u,yaw,v,travel,steer,brake,hand,slip,dir:wrapAngle(yaw-slip),gas,hit:Math.abs(impact),hitSide:Math.sign(impact),
    impactS,lock,rate,accel,lat,gear,rpm};
}
