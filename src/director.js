import {road,point,END} from './track.js';
import {clamp,lerp,smooth,DEG} from './math.js';

// Surveyed tracking shots for the optional third replay camera. Each key is
// [road distance, two ends of a camera move]. An end specifies longitudinal
// lead, lateral distance from the centreline, camera height and vertical span
// at the vehicle, all in metres. The controller only reads the recorded pose.
// Compose in distance rather than seconds so a slow or scrappy run still
// reaches each shot at the intended bend. Cuts are reversible on a scrub.
export const shots=[
  [   0,[  9.7,-3.6,1.16,4.51],[  5.7,-3.8, .84,4.31]],
  [  52,[ -5.6, 2.9,1.24,4.72],[ -8.1,  .7,2.67,7.86]],
  [ 151,[ 11.6, 3.1,1.68,5.46],[  7.4, 3.6,1.02,4.33]],
  [ 206,[ -7.9,-2.2,2.16,6.88],[ -5.3,-3.7, .97,4.26]],
  [ 285,[ 14.2,  .5,1.55,4.82],[  5.9,-3.3, .81,4.15]],
  [ 343,[ -6.3, 3.9,1.12,5.16],[ -4.1, 4.1,1.52,4.51]],
  [ 398,[  5.4, 3.9, .96,4.49],[  9.4, 2.7,1.66,5.11]],
  [ 454,[ -6.7,-1.2,2.09,6.73],[-10.9,-2.1,3.78,8.82]],
  [ 537,[ 12.3,-3.8,2.06,5.84],[  6.4,-3.9,1.01,4.48]],
  [ 626,[ -6.1,-3.3,1.11,4.29],[ -7.2, 1.4,1.91,6.46]],
  [ 724,[ 11.8, 3.6,1.67,5.68],[  5.4, 2.6, .97,3.91]],
  [ 794,[ -4.4,-4.1,1.26,4.66],[ -7.4,-2.9,1.64,6.21]],
  [ 854,[  6.5,-3.6,1.01,4.73],[  8.2, 1.8,1.34,5.25]],
  [ 915,[ -9.7, 3.1,2.51,7.15],[ -6.1, 3.7,1.19,4.46]],
  [1002,[  6.1,-2.9,1.01,4.13],[ 10.6,-3.6, .94,5.18]],
  [1113,[ -5.1, 3.4,1.04,4.56],[ -7.3,  .9,2.27,6.06]],
  [1205,[ 10.1,-3.9,1.28,5.02],[  6.4,-3.3,1.03,4.22]],
  [1267,[ -6.2, 3.4,1.74,5.64],[ -4.5, 4.0,1.04,4.45]],
  [1332,[  5.8, 3.9,1.02,4.65],[  9.3, 1.9,1.63,5.37]],
  [1408,[ -6.1,-2.7,1.28,4.61],[ -9.2, 1.1,2.94,7.91]],
  [1528,[ 12.6,-3.6,2.18,6.06],[  5.6,-3.9,1.07,4.29]],
  [1639,[ -7.1, 1.3,2.01,6.16],[ -4.8,-4.1, .91,4.37]],
  [1705,[  4.7,-4.0, .86,4.92],[  8.4,-1.3,1.81,5.25]],
  [1785,[ -9.5, 3.5,3.88,8.42],[ -6.1, 3.4,1.31,4.64]],
  [1889,[ 13.2,  .6,1.16,4.42],[  6.5, 3.7,1.09,4.06]],
  [1983,[ -5.7,-3.8,1.18,4.65],[ -8.5,-1.4,2.38,7.51]],
  [2101,[ 13.9,-3.5,1.32,5.45],[  5.5,  .7, .93,3.67]],
  [2169,[ -4.5, 4.0,1.06,4.35],[ -7.4, 2.4,2.19,6.53]],
  [2244,[  8.9,-3.0,1.01,4.74],[  6.5,-3.7,1.25,4.18]],
  [2320,[ -6.1, 2.6,1.44,4.88],[ -9.1,-1.8,3.01,7.43]],
  [2421,[ 12.4, 3.6,1.95,5.74],[  6.3, 2.4,1.14,4.03]],
  [2480,[ -5.2,-2.7,1.14,4.71],[ -8.4,-1.3,2.19,6.92]],
];

// Stationary long-lens positions at the gallery exit, dam descent and
// finish. Two short crane rises clear the signs and bridge portals.
const tripods={
  4:[349.71,-3.72,1.735],
  26:[2175.62,2.88,1.81],
  31:[2473.7,-3.51,2.216]
};
export function trackingShot(a,aspect){
  const i=Math.max(0,shots.findLastIndex(s=>s[0]<=a.s));
  const [start,from,to]=shots[i],end=shots[i+1]?.[0]||END;
  const progress=(a.s-start)/(end-start);
  const f=lerp(progress,smooth(0,1,progress),.69);
  const [lead,x,h,size]=from.map((n,j)=>lerp(n,to[j],f));
  const t=road(a.s);
  const tripod=tripods[i];
  const crane=i===7?smooth(501,533,a.s):i===29?smooth(2338,2410,a.s):0;
  const y=tripod?.[2]??(h+crane*(i===7?5.24:4.2));
  const offset=tripod?.[1]??lerp(clamp(x+.276*a.u,-4.14,4.14),-.37,crane);
  // For a line very close to the lens, fall back towards the next station.
  // The high and low bounds also clear the portals, deck lamps and rockfall nets.
  const extra=Math.max(0,5.76-Math.hypot(offset-a.u,lead));
  const narrow=1-smooth(.66,1.38,aspect);
  const station=tripod?.[0]??(a.s+lead+Math.sign(lead)*(extra+2.65*narrow));
  const sensor=road(station);
  const position=point(sensor,offset,y);
  const target=point(t,a.u,.873+.071*(y-1),.156);
  const distance=Math.hypot(...position.map((v,k)=>v-target[k]));
  const across=((position[0]-target[0])*Math.cos(a.yaw)+(position[2]-target[2])*Math.sin(a.yaw))/distance;
  const reach=tripod?Math.max(0,distance-7.)*.137:0;
  const span=Math.max(size,3.42+1.91*Math.abs(across))+reach+crane*1.776;
  const vertical=span*Math.max(1,1.14/Math.max(.36,aspect));
  const fov=clamp(2*Math.atan2(vertical*.5,distance)/DEG,tripod?7.2:19.,102.);
  const roll=(lead>0?1:-1)*sensor.bank*.399;
  return {position,target,roll,fov,station,offset,height:y,shot:i,fixed:!!tripod};
}
