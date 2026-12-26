import {road} from './track.js';
import {smooth} from './math.js';

// Shallow standing water. Each lens is defined in road coordinates, in
// metres from the timing line and the road centre, with two half-extents.
// The wider bridge expansion joints drain towards alternating shoulders.
export const pools=[
  [24,1.97,7.2,1.04],[93,-2.38,9.4,1.32],[176,2.82,7.82,1.14],
  [308,-1.78,5.75,.96],[370.8,.83,6.28,.944],[446,1.53,8.4,1.23],
  [511,-1.94,6.21,1.36],[593,2.68,9.35,.914],[673,-2.44,5.76,1.23],
  [743,-1.23,7.97,1.18],[812,-1.27,7.42,.92],[903,-2.25,8.72,1.13],
  [1182,1.81,12.52,1.43],[1253,2.57,8.1,1.16],[1327,-1.75,6.23,1.22],
  [1404,2.17,7.73,.947],[1474,-1.82,7.51,1.27],[1563,.62,6.32,1.06],
  [1630,-2.06,9.61,1.39],[1706,1.72,8.2,1.08],[1810,2.54,7.8,1.37],
  [1905,-2.39,7.28,1.21],[1981,-1.1,12.04,1.06],[2077,2.49,9.36,1.27],
  [2168,.86,6.83,.91],[2256,-2.84,9.25,1.09],[2343,1.47,7.24,1.14],
  [2474,-1.01,11.4,1.12],
];
// Include the last 27 metres so airborne droplets can be traced back to
// their point of ejection. No two pools can fall under the same axle.
export function poolIndex(s){
  let lo=0,hi=pools.length;
  while(lo<hi){
    const m=(lo+hi)>>1,p=pools[m];
    if(p[0]+p[2]<s-27)lo=m+1;
    else hi=m;
  }
  return lo;
}
export function film(p,s,u){
  if(!p)return 0;
  const dz=(s-p[0])/p[2],dx=(u-p[1])/p[3];
  return 1-smooth(.075,1,dx*dx+dz*dz);
}
// Approximate the four tyre contact points on the banked surface by rotating
// the two axles into the road frame. Positive offset is the driver's right.
export function footprints(a,t=road(a.s)){
  const d=a.yaw-t.h,x=Math.sin(d),z=Math.cos(d);
  const project=1/(1.-t.k*a.u);
  const l=.842*x,r=.842*z;
  const backS=a.s-1.348*z*project,backU=a.u-1.348*x;
  const frontS=a.s+1.371*z*project,frontU=a.u+1.371*x;
  return {
    rear:[backS+l*project,backU-r,backS-l*project,backU+r],
    front:[frontS+l*project,frontU-r,frontS-l*project,frontU+r],
  };
}
const dry={left:0,right:0,depth:0};
export function wheelWater(a,t=road(a.s)){
  const p=pools[poolIndex(a.s)];
  if(!p||Math.abs(p[0]-a.s)>p[2]+2.12)return dry;
  const {rear:r,front:f}=footprints(a,t);
  const left=.5*(film(p,r[0],r[1])+film(p,f[0],f[1]));
  const right=.5*(film(p,r[2],r[3])+film(p,f[2],f[3]));
  return {left,right,depth:.5*(left+right)};
}
