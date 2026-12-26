// Static support vehicles are built at architectural scale, not simulated
// opponents. Their local z points towards the rear doors.
import {asphalt,steel,dull} from './site.js';
const rubber=0x171b21,glass=0x172a33;
const sides=[-1,1];
function wheel(g,x,y,z,r,side){
 const p=u=>[x+side*u,y,z];
 const tube=(l,d,w,c,k,n=14)=>g.rod(p(l),p(d),w,c,k,n,w,true);
 tube(-.127,.086,r,rubber,0);
 tube(.082,.109,r*.684,0x777d7f,3);
 tube(.092,.118,r*.39,0x36414a,2);
 tube(.11,.127,r*.21,steel,3,7);
}
export function van(g,paint=0xb3b9b8){
 g.box(0,.606,.047,1.533,.638,3.37,paint,2);
 g.box(0,.959,.491,1.542,1.41,2.452,paint,2);
 g.box(0,1.641,.041,1.546,.11,3.11,paint,2);
 g.box(0,1.241,-.85,1.501,.868,1.247,glass,3);
 g.quad([-.72,.92,-1.621],[.72,.92,-1.621],[.72,1.625,-1.49],[-.72,1.625,-1.49],glass,3);
 g.box(0,.58,-1.645,1.387,.231,.091,asphalt);
 g.box(0,.4,-1.651,1.537,.159,.174,dull,2);
 g.box(0,.426,-1.754,.437,.211,.023,0xedbb58);
 g.box(0,1.29,1.724,1.326,.551,.031,glass,3);
 g.box(0,.456,1.793,1.532,.183,.183,dull,2);
 g.box(0,.538,1.898,.462,.206,.042,0xe0b96e);
 for(const side of sides){
   g.rod([side*.731,.856,-1.649],[side*.742,1.653,-1.469],.043,paint,2);
   g.box(side*.771,1.217,-.591,.06,.802,.077,paint,2);
   g.box(side*.772,1.236,.764,.034,.532,1.607,glass,3);
   g.box(side*.77,.743,.323,.028,.074,2.883,0xb54b2c);
   g.box(side*.84,1.16,-1.22,.187,.158,.18,dull,2);
   g.box(side*.589,.715,-1.696,.26,.197,.047,0xdcdaca,3);
   g.box(side*.69,.814,1.743,.114,.315,.071,0xb42419,3);
   g.box(side*.51,1.742,.14,.066,.125,2.803,0x46484b,2);
   for(const z of [-1.09,1.144])wheel(g,.71*side,.323,z,.326,side);
 }
 for(const z of [-1.07,1.244])g.box(0,1.811,z,1.44,.081,.099,dull,2);
}
export function compact(g,paint=0xc05b36){
 g.box(0,.572,.03,1.754,.457,4.083,paint,2);
 g.box(0,.758,.089,1.81,.28,3.96,paint,2);
 g.box(0,.927,.341,1.481,.681,1.86,glass,3);
 g.box(0,1.295,.299,1.448,.138,1.792,paint,2);
 for(const side of sides){
   const z0=.306+side*.85,z1=.301+side*1.51;
   g.quad([-.72,1.31,z0],[.72,1.31,z0],[.834,.844,z1],[-.834,.844,z1],glass,3);
   for(const x of sides){
      g.rod([x*.72,1.311,z0],[x*.836,.84,z1],.054,paint,2);
   }
   g.box(side*.81,1.02,-.444,.224,.128,.218,paint,2);
   g.box(side*.709,.762,-1.919,.308,.157,.24,[.33,.524,.611],7);
   g.box(side*.561,.781,2.046,.496,.111,.125,0xda2c15,3);
   for(const z of [-1.302,1.277])wheel(g,.835*side,.341,z,.345,side);
 }
 g.box(0,.482,-2.017,1.661,.219,.069,asphalt);
 g.box(0,.335,-2.05,1.822,.068,.162,0x282a2d,2);
}
