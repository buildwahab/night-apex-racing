import {Building,roadside,terrace,cableLine,vendingMachine} from './architecture.js';
import {van,compact} from './parked.js';
import {Site,frame,concrete,dull,sodium,led,steel,asphalt,fire,sides} from './site.js';
import {at} from './track.js';
import {add,mul,rgb} from './geometry.js';
import {random} from './math.js';
const trim=0x993622,blue=0x395465,board=0x161f24;
function stack(g,x,z,n=4){
 for(let i=0;i<n;i++){
   const y=.012+i*.211;
   g.rod([x,y,z],[x,y+.201,z],.359,0x191d21,0,11,.359,true);
   for(let j of [.048,.162]){
     g.rod([x,y+j,z],[x,y+j+.022,z],.362,0x41444a,2,11);
   }
 }
}
function barrel(g,x,z,c=trim){
 g.rod([x,-.009,z],[x,.88,z],.29,c,2,10,.29,true);
 for(const y of [.103,.347,.61,.86])g.rod([x,y,z],[x,y+.029,z],.304,dull,2,10);
 g.rod([x,.374,z],[x,.566,z],.291,0xbcbcb2,2,10);
}
function lift(g,x,up){
 const top=up?1.21:.14;
 for(const side of sides){
   g.box(x+side*1.461,1.721,3.82,.29,3.432,.31,0x265a73,2);
   g.box(x+side*1.461,top*.5,3.808,.372,top,.472,0x817f7a,2);
   g.box(x+side*1.127,top-.087,3.831,.907,.175,3.793,0xb38f28,2);
 }
 g.box(x,3.427,3.84,3.21,.21,.21,blue,2);
 if(up)compact(g.child(x,top,3.68),0x8d2319);
}
function bay(g,x,s,index){
 const closed=index===2;
 // Roll-up steel shutter, rails and fluorescent strips under the front lintel.
 const opening=closed?.18:index===1?3.864:3.31;
 for(let i=0;i<(4.63-opening)/.173;i++){
   const h=opening+.173*i;
   g.box(x,h,.882,4.764,.163,.076,0x87939c,2);
 }
 for(const side of sides){
   g.box(x+side*2.466,2.27,.872,.29,4.717,.43,dull,2);
   g.box(x+side*2.469,1.197,.613,.188,2.19,.19,trim,2);
   g.box(x+side*2.461,.868,.511,.176,.102,.063,0xe7d783,6);
 }
 g.box(x,4.572,.465,5.142,.311,1.96,blue,2);
 g.box(x,4.39,-.365,3.32,.076,.19,led,7);
 g.halo(x,4.201,-.498,4.881,[.57,.942,1.133]);
 if(closed){
    g.board(x,2.274,.699,1.444,1.44,36,false);
    return;
 }
 g.box(x,4.14,4.328,1.282,.1,5.032,led,7);
 g.lamp(s,x,4.035,2.063,-.77);
 lift(g,x,index===0);
 for(let j=0;j<4;j++){
   const pos=x+(j-1.5)*1.051;
   g.box(pos,1.038,7.703,1.012,2.09,.723,index===1?dull:trim,2);
   for(let k=0;k<5;k++)g.box(pos,.293+k*.37,7.29,.831,.041,.106,steel,3);
 }
 stack(g,x-1.862,1.547,3+index);
}
function workshop(site){
 const base=2288;
 const g=roadside(site,base,1,14.247,.08,.051);
 g.box(0,-.84,4.118,33.43,1.813,12.67,0x737677,4);
 g.box(0,2.637,9.422,32.604,5.673,.67,0x505557,2);
 g.box(0,5.613,4.48,33.31,.514,11.415,0x42616b,2);
 g.box(0,5.507,-1.21,33.48,.783,.341,trim,2);
 g.box(0,5.203,-1.39,33.45,.065,.071,[2.731,.216,.049],7);
 for(let x of sides){
   g.box(16.07*x,2.626,4.946,.39,5.621,9.61,0x575e63,2);
   for(let j=0;j<21;j++)g.box(x*16.334,2.44,.221+j*.451,.103,4.82,.071,steel,2);
   g.box(x*15.693,3.783,0,.122,2.9,.122,steel,3);
 }
 for(let i=0;i<4;i++)bay(g,-12.812+5.316*i,base+12.81-i*5.316,i);
 g.box(10.62,2.186,1.18,10.941,5.52,1.08,blue,2);
 for(let i=0;i<4;i++){
    const x=6.714+i*2.476;
    g.box(x,2.084,.557,2.374,2.712,.171,dull);
    g.face(x,2.081,.453,2.247,2.526,[.78,.489,.262],16,1,1);
    g.box(x,2.241,.401,.054,2.54,.082,asphalt);
    g.box(x,2.881,.381,2.284,.068,.087,asphalt);
 }
 g.board(9.842,4.339,-.642,6.724,1.373,30);
 g.board(-1.603,6.831,-.854,10.319,2.529,30);
 for(let x of [-5.62,2.523]){
    g.box(x,6.871,-.572,.148,3.073,.294,steel,2);
    g.box(x,8.449,-.597,.49,.134,.14,[3.72,.051,.014],7);
    g.halo(x,8.51,-.768,3.77,[1.612,.083,.024]);
 }
 g.halo(-1.713,6.314,-1.13,10.2,[.421,.082,.018]);
 for(let i=0;i<5;i++)barrel(g,-14.292+i*.684,-2.066,i%2?dull:trim);
 stack(g,3.688,-.586,4);stack(g,4.541,-.677,3);
 vendingMachine(g,14.742,-1.06);
 for(let j=0;j<5;j++){
    g.child(-11.93+j*5.889,0,-4.662).fitGround(base).box(0,.013,0,.084,.018,5.324,0xc0bea6,0);
 }
 const vanSpot=g.child(8.02,0,-4.276,.427).fitGround(base);
 const blueSpot=g.child(-6.31,0,-4.114,-.067).fitGround(base);
 vanSpot.shade(0,0,2.73,5.02,.85);blueSpot.shade(0,0,2.89,5.81,.87);
 van(vanSpot,0x9b9c96);
 compact(blueSpot,0x36506d);
 for(let side of sides){
    const s=base+side*11.04;
    g.lamp(s,-side*11.04,4.63,-1.831,-.683);
 }
}
export function serviceRoad(ctx,lights){
 const site=new Site(ctx,2202,2373);
 terrace(site,2231,2343,1,31.32,.06);
 workshop(site);
 const sign=2259.6;
 for(const x of [7.14,10.66]){
   site.pole(sign,x,8.46,.127,steel,2,-.56);
   site.box(sign,x,1.462,.37,2.921,.43,dull);
 }
 site.board(sign-.164,8.919,7.28,6.24,1.574,30,true,-.24);
 site.board(sign-.221,8.021,5.391,1.31,1.33,34,true,-.24);
 site.halo(at(sign-.347,8.343,7.422),6.94,[.863,.118,.025]);
 site.box(sign-.309,8.84,6.32,5.961,.074,.118,[2.19,.423,.072],7);
 site.light(sign-.51,7.461,5.512,.666,0);
 const yard=roadside(site,2322,1,8.613,.01,.034).fitGround(2322);
 for(let i=0;i<7;i++){
   const group=yard.child(-4.12+i*.66,0,.316).fitGround(2322);
   group.shade(0,0,1.08,1.06,.71);
   barrel(group,0,0,i%2?0x50586c:0xbb4c23);
   if(i<5){
      const point=yard.child(3.64+i*.83,0,.53).fitGround(2322);
      point.shade(0,0,1.41,1.38,.79);
      stack(point,0,0,2+i%3);
   }
 }
 const shed=roadside(site,2324,1,12.114,.1,.061);
 shed.box(0,1.493,3.712,18.49,4.262,7.548,0x344453,2);
 for(let i=0;i<5;i++){
   const x=3.5*(i-2);
   shed.box(x,1.39,-.116,3.08,2.92,.236,0x313335);
   for(let j=0;j<13;j++)shed.box(x,.213+j*.211,-.284,3.023,.19,.121,dull,2);
 }
 shed.box(0,3.721,3.154,18.891,.244,9.08,0x6d7c81,2);
 for(const x of [-6,6]){
    shed.box(x,3.167,-.319,1.688,.143,.179,sodium,7);
    shed.lamp(2324-x,x,3.04,-.56,.312);
    shed.halo(x,3.051,-.441,5.891,[.731,.369,.081]);
 }
 for(let s=2240;s<2340;s+=12){
    const x=7.197;
    site.pole(s,x,.691,.077,0x37383b,2);
    site.box(s,x,.715,.154,.123,.156,[.683,.137,.018],7);
 }
 cableLine(site,2210,2370,1,7.131,8);
 return site.end(lights);
}
