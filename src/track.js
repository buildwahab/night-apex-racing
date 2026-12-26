// Each turn specifies entry distance in metres, length, total sweep in degrees
// and the length of each eased transition. Positive is a right hand turn.
import {clamp,lerp,smooth,curve,DEG} from './math.js';
export const TURNS=[
  [31,105,-43,28], [153,120,68,32],
  [348,103,-161,20],
  [513,97,35,28],[622,101,-55,28],
  [794,107,163,23],
  [968,86,-29,27],[1074,130,69,31],
  [1270,99,-149,21],[1410,96,-45,24],
  [1540,96,56,30],[1657,104,152,21],
  [1830,136,-79,37],[1990,101,42,26],
  [2153,108,-115,25],[2315,108,41,33],
];
export const END = 2520;
export const RADIUS = 5.15;
export const START = -95;
export const LAST = END+155;
const grades=[[-100,-.026],[40,-.019],[120,-.052],[215,-.034],[306,.005],[362,-.047],[456,-.043],[530,-.09],[670,-.025],[777,.01],[824,-.015],[910,-.06],[1035,-.036],[1100,.034],[1200,-.02],[1280,-.07],[1400,-.043],[1520,-.03],[1640,-.06],[1780,-.025],[1940,.022],[2050,-.025],[2180,-.088],[2275,-.03],[2400,-.015],[2540,.03]];
const step=.5, samples=[];
function curvature(s){
 for(const [d,l,degrees,r] of TURNS){
   if(s<d) break;
   if(s<d+l)return degrees*DEG/(l-r)*smooth(0,r,s-d)*smooth(0,r,d+l-s);
 }
 return 0;
}
let x=0,y=0,z=-START,h=0;
for(let s=START;s<=LAST;s+=step){
  const k=curvature(s),g=curve(grades,s);
  const bank=-clamp(.9*curvature(s)+.3*curvature(s+9)+.3*curvature(s-9),-.055,.055);
  samples.push({x,y,z,h,k,g,bank});
  const dh=curvature(s+.5*step)*step;
  x+=Math.sin(h+.5*dh)*step; z-=Math.cos(h+.5*dh)*step;
  h+=dh; y+=curve(grades,s+.5*step)*step;
}
export function road(s){
  const t=clamp((s-START)/step,0,samples.length-1.0000001);
  const a=samples[Math.floor(t)],b=samples[Math.floor(t)+1],f=t-Math.floor(t);
  const h=lerp(a.h,b.h,f);
  return {s,x:lerp(a.x,b.x,f),y:lerp(a.y,b.y,f),z:lerp(a.z,b.z,f),h,
    k:lerp(a.k,b.k,f),g:lerp(a.g,b.g,f),bank:lerp(a.bank,b.bank,f),sin:Math.sin(h),cos:Math.cos(h)};
}
export function point(t,u=0,v=0,w=0){
  return [t.x+t.cos*u+t.sin*w,t.y+v+t.bank*u+t.g*w,t.z+t.sin*u-t.cos*w];
}
export function at(s,u,v,w){return point(road(s),u,v,w);}
