import {road} from './track.js';
import {wrapAngle} from './math.js';

export function chaseHeading(a,t){
  // During a heavy impact the tyres change direction before the body has
  // caught up. Follow part of that residual slip to soften the camera jolt.
  const rebound=a.slip*Math.min(1,a.hit*3.6);
  return t.h+wrapAngle(a.dir-t.h)*.62+rebound*.54+wrapAngle(road(a.s+7).h-t.h)*.16;
}

// Project the desired chase position back onto the section of road behind
// the vehicle. A saturated spring avoids a hard stop on the outside of a
// tight switchback. Near the road centre the camera is completely untouched.
export function containChase(cam,aim,s){
  let t=road(s);
  for(let i=0;i<2;i++){
     const forward=(cam.x-t.x)*t.sin-(cam.z-t.z)*t.cos;
     t=road(t.s+forward);
  }
  const u=(cam.x-t.x)*t.cos+(cam.z-t.z)*t.sin;
  const excess=Math.abs(u)-3.18;
  if(excess<=0)return;
  const shift=Math.sign(u)*(1.035*Math.tanh(excess/1.035)-excess);
  cam.x+=shift*t.cos;cam.y+=shift*t.bank;cam.z+=shift*t.sin;
  aim.x+=shift*t.cos*.19;aim.z+=shift*t.sin*.19;
}
