// Feedback steering for the silent example replay. These positions are only
// steering targets. The public steering, pedal and handbrake inputs go through
// the exact fixed-step dynamics used by a live player.
import {road} from '../src/track.js';
import {clamp,wrapAngle,curve,smooth,lerp} from '../src/math.js';
import {driver} from './driver.mjs';
const racingLine=[
 [-.01,0],[42,1.72],[90,-2.14],[145,.17],[173,-1.94],[221,1.95],[286,-1.18],
 [342,2.49],[396,-2.32],[464,2.19],[520,-1.95],[565,1.73],[631,1.48],[681,-2.01],
 [734,-.52],[785,-2.31],[848,2.36],[914,-1.91],[965,1.34],[1014,-1.77],[1067,-1.12],
 [1130,2.1],[1213,-.92],[1261,2.42],[1319,-2.08],[1388,1.66],[1454,-1.83],[1538,-1.22],
 [1591,1.73],[1650,-2.32],[1707,2.06],[1778,-1.62],[1837,2.25],[1909,-2.04],[1992,-1.53],
 [2048,1.73],[2149,2.13],[2206,-2.22],[2284,-.77],[2374,1.75],[2481,-.73],[2520,0],
];
const aim=s=>curve(racingLine,s);
export function showcase(a){
 const controls=driver(a);
 const t=road(a.s),v=Math.max(1,a.v);
 const lookAhead=2.1+.196*v;
 const s=a.s+lookAhead;
 const reference=road(s);
 const target=aim(s);
 const tangent=(aim(s+6)-aim(s-6))/12;
 const change=(aim(s+8)-2*target+aim(s-8))/64;
 const error=wrapAngle(a.dir-t.h);
 const grip=14.3+.0021*v*v-.89*a.hand-2.2*a.brake;
 const maxRate=Math.min(.109*v,grip/v);
 const turn=v*(reference.k*.73+change*.59);
 const heading=tangent-error;
 const offset=aim(a.s)-a.u;
 const adjust=turn+3.59*heading+.224*offset;
 const input=clamp(adjust/Math.max(.1,maxRate*1.092),-1,1);
 controls.steer=Math.sign(input)*(Math.sqrt(.68**2+1.28*Math.abs(input))-.68)/.64;
 // Finish braking before turn-in, trail the handbrake to rotate the coupe,
 // then roll onto the throttle at the apex. Pedals are mutually exclusive.
 const first=a.s<622;
 const d=a.s-(first?348:794);
 controls.slide=d>(first?11:12.5)&&d<(first?22.45:21.25)&&a.v>13.5;
 let request=controls.gas*6.7-controls.brake*12.25;
 if(d>6&&d<99){
    const speed=curve([[6,20.32],[16,18.93],[27,17.24],[56,18.39],[78,19.61],[103,23.1]],d);
    const target=2.2*(speed-v)+1.99+9.81*t.g;
    const blend=smooth(6,12,d)*smooth(99,81,d);
    request=lerp(request,target,blend);
    if(controls.slide)request=1.51;
 }
 controls.gas=clamp((request-.163)/6.537);
 controls.brake=clamp((-request-.19)/12.06);
 return controls;
}
