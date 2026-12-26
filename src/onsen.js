import {steam} from './mist.js';
import {roadside,terrace,vendingMachine,cableLine} from './architecture.js';
import {Site,asphalt,steel,dull,sides} from './site.js';
import {add,mul,sub,mix3} from './geometry.js';
import {at} from './track.js';
import {TAU,random,lerp} from './math.js';

const timber=0x432b20,cedar=0x82563b,slate=0x44494a,clay=0xc9b39a,ecru=0xdeccac;
function pitchedRoof(g,x,y,z,w,d,rise){
 const length=w*.5+.73,over=d*.5+1.06;
 const near=z-over,far=z+over;
 const left=x-length,right=x+length;
 for(const side of sides){
   const z1=z+side*over;
   const slope=Math.hypot(over,rise);
   g.quad([left,y,z1],[right,y,z1],[right,y+rise,z],[left,y+rise,z],slate,18,length*2,slope);
   g.box(x,y-.06,z1,length*2+.13,.19,.10,slate,2);
   g.box(x,y-.18,z1-side*.14,length*2,.103,.22,timber);
   g.rod([left,y+.022,z1],[right,y+.022,z1],.075,0x76726b,2);
   for(const edge of [left,right])g.rod([edge,y+.065,z1],[edge,y+rise+.107,z],.101,0x737275,2,7);
   for(let i=left+.23;i<right;i+=.493){
     g.rod([i,y-.02,z1],[i,y+.41*rise,z1-.46*side*over],.049,timber);
   }
 }
 g.rod([left-.25,y+rise+.132,z],[right+.25,y+rise+.132,z],.19,0x62676a,3,7,.19,true);
 for(const side of sides){
   const x0=x+side*w*.5;
   g.g.tri(g.point(x0,y,z-d*.5),g.point(x0,y,z+d*.5),g.point(x0,y+rise,z),clay,4);
   g.box(x0,y+rise*.46,z,.187,rise,.201,timber);
 }
}
function shoji(g,x,y,z,w,h,tint,balcony){
 g.box(x,y,z,w+.165,h+.156,.087,timber);
 g.face(x,y,z-.057,w,h,tint,16,1,1);
 for(let k=-1;k<2;k++)g.box(x+k*w*.25,y,z-.091,.037,h,.032,timber);
 for(let k of [-1,1])g.box(x,y+k*h*.235,z-.093,w,.023,.04,cedar);
 if(balcony){
   g.box(x,y-h*.51,z-.297,w+.24,.127,.818,timber);
   g.box(x,y-.113,z-.689,w+.24,.071,.076,cedar);
   for(let i=0;i<11;i++)g.box(x+(i-5)*w/10,y-.468,z-.684,.042,.694,.044,timber);
 }
}
function lantern(g,x,y,z,scale=1){
 const red=[2.19,.141,.035],hot=[3.46,.51,.098];
 const ring=[[-.37,.113],[-.31,.171],[-.234,.214],[0,.239],[.234,.214],[.31,.171],[.37,.113]];
 for(let i=1;i<ring.length;i++){
    const [lo,l]=ring[i-1],[hi,h]=ring[i];
    g.rod([x,y+lo*scale,z],[x,y+hi*scale,z],l*scale,i===3||i===4?hot:red,7,9,h*scale);
 }
 for(const side of sides)g.box(x,y+side*.379*scale,z,.235*scale,.062*scale,.224*scale,asphalt);
 for(let j=-3;j<=3;j++)g.rod([x,y+j*.083*scale,z],[x,y+(j*.083+.012)*scale,z],(.243-.004*Math.abs(j))*scale,0x73231d,0,10);
 g.rod([x,y+.37*scale,z],[x,y+.77*scale,z],.018,timber);
 g.halo(x,y,z-.251*scale,2.67*scale,[1.21,.179,.026]);
}
function lodge(site,s,side,front,w,d,levels,variant){
 const g=roadside(site,s,side,front,.12,variant===1?.15:.03);
 const rng=random(s*31+variant);
 const h=2.97*levels;
 g.box(0,-1.08,d*.5,w+.42,2.43,d+.48,0x60635f,4);
 g.box(0,h*.53,d*.5,w,h*1.05,d,variant===1?timber:clay,4);
 g.face(0,h*.50,-.009,w-.037,h,variant===1?0x835636:0xad8f74,17,w,h);
 pitchedRoof(g,0,h+.126,d*.5,w,d,levels===1?1.41:2.31);
 const bays=Math.max(3,Math.round(w/3.5)),step=w/bays;
 for(let i=0;i<=bays;i++){
   const x=-.5*w+i*step;
   g.box(x,h*.5,-.05,.172,h,.138,timber);
   if(i===bays)continue;
   const middle=x+step*.5;
   for(let j=0;j<levels;j++){
     const y=j*2.97;
     const open=j===0||rng()>.24;
     const warm=mul([1.13,.533,.15],.5+.66*rng());
     if(open)shoji(g,middle,y+1.574,-.093,step*.794,1.62,warm,j>0&&variant!==2);
     else g.box(middle,y+1.53,-.126,step*.78,1.73,.115,0x352c29,2);
   }
   if(variant===1 || variant===3){
     lantern(g,middle,2.10,-1.03,.856);
   }
 }
 for(let level=0;level<levels;level++){
   const h0=level*2.97+2.77;
   g.box(0,h0,-.03,w+.39,.225,.17,timber);
   if(level===0){
      g.quad([-w*.5-.25,h0-.19,-1.45],[w*.5+.25,h0-.19,-1.45],[w*.5+.25,h0+.31,0],[-w*.5-.25,h0+.31,0],slate,18,w+.5,1.48);
      g.box(0,h0-.223,-1.432,w+.64,.114,.148,cedar);
      for(let i of [-1,1])g.box(i*(w*.5-.22),1.25,-1.241,.146,2.52,.131,timber);
   }
   for(const sign of sides){
     for(let x=0;x<3;x++){
       const mid=d*(.18+x*.313),cx=sign*(w*.5+.069);
       g.box(cx,h0-1.237,mid,.156,1.67,d*.209,timber,0);
       const tint=rng()>.31?mul([1.06,.48,.14],.57+rng()*.73):0x2a3742;
       g.box(cx+sign*.092,h0-1.237,mid,.035,1.49,d*.187,tint,7);
       for(let k of [-1,0,1])g.box(cx+sign*.12,h0-1.237,mid+k*d*.05,.056,1.52,.036,timber);
     }
     g.box(sign*w*.5,h0,d*.5,.177,.18,d+.13,timber);
   }
 }
 // Air handling unit and rooftop handrail.
 if(levels>1){
    const end=w*.5-.96;
    g.box(end,h+.51,d*.711,1.95,1.27,1.17,0x85817b,2);
    g.rod([end-.48,h+.93,d*.73],[end-.48,h+3.2,d*.73],.19,dull,2,8,.19,true);
    g.box(end-.48,h+3.24,d*.73,.61,.075,.62,steel,2);
    site.exhaust.push({p:g.point(end-.48,h+3.18,d*.73),color:[.23,.311,.41],n:19});
 }
 if(variant===1){
   g.board(.068,2.189,-1.51,2.129,.862,38);
   for(let j=0;j<8;j++)g.box((j-3.5)*.384,1.637,-1.019,.364,.688,.021,0x8b2820,12);
 }
 if(variant===0){
   g.board(-side*(w*.5-.91),5.13,-1.16,1.35,4.07,44);
   g.halo(-side*(w*.5-.91),5.13,-1.247,5.3,[.92,.041,.019]);
 }
 g.lamp(s,0,2.69,-1.54,.482);
 g.halo(0,1.64,-1.352,6.2,[.443,.176,.051]);
 return g;
}
export function onsen(ctx,lights){
 const site=new Site(ctx,1172,1373);
 site.exhaust=[];
 terrace(site,1173,1267,1,28,.062);
 terrace(site,1205,1249,-1,23,.054);
 terrace(site,1283,1367,1,23,.064);
 lodge(site,1186,1,13.81,15.7,9.97,2,2);
 lodge(site,1207,1,11.11,18.42,10.13,3,0);
 lodge(site,1231,1,9.91,11.07,7.64,1,1);
 lodge(site,1251,1,12.34,16.68,10.21,2,3);
 lodge(site,1222,-1,11.63,12.33,8.14,2,3);
 lodge(site,1238,-1,10.51,9.38,7.43,1,2);
 for(const s of [1292,1310,1332,1352]){
   lodge(site,s,1,s===1332?14.4:12.2,12.55,8.4,s===1332?3:2,s===1292?1:s===1332?0:3);
 }
 const vend=roadside(site,1215,-1,8.32,.01,.65);
 vendingMachine(vend,-.67,0);vendingMachine(vend,.67,0,0x295884);
 vend.lamp(1215,0,1.71,-.62,-.24);
 for(let i=0;i<7;i++){
   const s=1298+i*8.31;
   const pole=roadside(site,s,1,6.63,.13,.581);
   pole.rod([0,0,0],[0,3.43,0],.052,timber);
   pole.rod([0,3.31,.26],[0,3.31,-.71],.043,timber);
   lantern(pole,0,2.68,-.49,.946);
 }
 site.pole(1189,6.603,7.24,.128,timber,0,-.12,.115);
 site.board(1188.81,6.61,5.07,1.49,4.52,44,true,-.35);
 site.halo(at(1188.41,6.6,5.22),5.4,[.869,.052,.027]);
 site.light(1188.3,6.42,3.04,.57,0);
 cableLine(site,1178,1272,-1,6.39,5);
 cableLine(site,1287,1371,1,7.72,7);
 steam(site,site.exhaust,{drift:[-2.86,5.24,.51],size:5.34});
 steam(site,[1195,1218,1239,1256,1293,1310,1336].map((s,i)=>({
   p:at(s,i===1||i===2?-7.11:7.47,.045),color:i%2?[.29,.39,.46]:[.514,.341,.202],
   radius:.42,n:23,
 })),{drift:[-.63,2.85,.22],size:2.42});
 return site.end(lights);
}
