// Equipment is located by the survey distance printed on the course notes.
import {Site,steel,dull,sodium,led,concrete,asphalt,fire,ruby,sides,frame} from './site.js';
import {road,point,at,END} from './track.js';
import {TAU,hash,lerp,smooth} from './math.js';
import {mul,add,sub,mix3,unit,Y} from './geometry.js';
const white=0xdedfdc;

function cone(g,s,x){
 g.box(s,x,.042,.358,.084,.35,asphalt);
 const shape=[[.053,.142],[.294,.092],[.365,.075],[.469,.051],[.528,.036],[.634,.016]];
 for(let i=1;i<shape.length;i++){
   const [from,r1]=shape[i-1],[to,r2]=shape[i];
   g.g.tube(at(s,x,from),at(s,x,to),r1,i%2?0xf85c29:white,i%2?0:6,9,r2);
 }
}
function planter(g,s,x){
 const p=(h)=>at(s,x,h);
 for(let i=0;i<5;i++)g.g.tube(p(.08+i*.182),p(.08+(i+1)*.182),.362,i%2?white:0xef4b14,i%2?1:0,12,.36,true);
 g.g.tube(p(.989),p(1.035),.376,asphalt,0,12,.376,true);
 g.box(s,x,.056,.787,.112,.787,asphalt);
}
function flag(g,s,x,i){
 const dir=Math.sign(x);
 g.pole(s,x,4.42,.043,dull,2,-.1);
 const {p}=frame(s);
 g.box(s,x,.384,.47,.71,.47,0x60574f,4);
 const top=4.38;
 const face=(v,y)=>p(x+dir*(v*.48+.19*y),top-(1.-y)*3.28,-v*.6+.094*Math.sin(9*y+v));
 g.g.grid(5,16,(u,v)=>face(u,v),i%2?0xf54b1e:0x172632,2);
 for(let j=0;j<4;j++){
   const h=.07+j*.21;
   g.g.quad(face(.15,h),face(.86,h+.04),face(.86,h+.08),face(.15,h+.04),i%2?0xffeaaf:0xf84c1b,6);
 }
}
function splitGantry(g,s,index){
 const finish=!index,h=finish?6.65:5.91;
 for(const side of sides){
   const x=side*5.96;
   g.box(s,x,.42,.85,.88,1.4,dull,4);
   for(const offset of [-.204,.204]){
     g.pole(s+offset,x+.17*side,h+.63,.068,steel,3);
     g.pole(s+offset,x-.17*side,h+.63,.068,steel,3);
   }
   for(let i=0;i<14;i++){
     const pt=(j)=>at(s-.216,x+side*(j%2?.17:-.17),.11+(h+.52)*j/14);
     g.g.tube(pt(i),pt(i+1),.028,steel,2,5);
   }
   g.box(s-.29,x,2.12,.45,2.42,.06,0x161e22);
   g.box(s-.336,x,2.12,.091,2.13,.036,[2.3,.111,.05],7);
   g.halo(at(s-.384,x,2.2),3.4,[.94,.094,.028]);
   g.box(s,x,h+.61,.19,.26,.19,ruby,7);
   g.halo(at(s,x,h+.75),2.79,[1.07,.02,.011]);
 }
 for(const h0 of [h-.43,h+.49]){
   for(const z of [-.27,.22])g.g.tube(at(s+z,-6.14,h0),at(s+z,6.14,h0),.079,steel,3,8);
 }
 const {p}=frame(s);
 for(let i=0;i<21;i++){
   const point=j=>p(-6.05+j*12.10/21,h+(j%2?.41:-.41));
   g.g.tube(point(i),point(i+1),.046,steel,2,5);
 }
 const width=finish?10.33:7.09;
 g.board(s-.36,0,h,width,width/6,25+index,true);
 if(finish){
   g.board(s+.36,0,h,width,width/6,25,true,Math.PI);
   for(let x of [-4.8,4.8]){
      g.box(s-.39,x,h-1.09,.51,.19,.2,led,7);
      g.light(s-.4,x,h-1.23,-.76,6.2,1.2);
   }
   for(let x=-4.2;x<=4.2;x+=.39){
      g.box(s-.39,x,h-.921,.271,.081,.097,[2.4,.11,.031],7);
   }
   for(let side of sides){
     for(let i=0;i<8;i++)flag(g,s-5-i*7.8,side*6.18,i);
     for(let i=0;i<18;i++)cone(g,s+16-i*3.3,4.982*side);
     for(let i=0;i<9;i++){
       const t=s-4-i*8.2;
       g.board(t,side*5.10,.678,4.31,.69,28+i%2,true,-side*Math.PI/2);
     }
     for(let j=0;j<3;j++){
       const t=s-9-j*26,x=side*7.5;
       g.pole(t,x,5.15,.088,dull);
       g.box(t,x,5.04,2.33,.78,.33,dull,2);
       for(let i=0;i<4;i++){
         g.box(t-.19,x-.78+i*.52,5.03,.46,.56,.059,led,7);
       }
       g.light(t-.31,x,4.89,-.921,8.5,2.21);
     }
   }
 }else{
    g.light(s,0,h-.89,-.76,0);
    for(let i=0;i<5;i++)g.box(s,-.88+i*.44,h-.76,.19,.13,.279,[.1,1.5,1.91],7);
 }
}
function overheadSign(g,s,side,id){
 const signHeight=6.54,post=side*5.978;
 g.pole(s,post,7.68,.153,steel,2,-.5,.125);
 g.pole(s,post,1.097,.215,dull,2,-.1,.203);
 for(let i of [-.59,.59]){
   const {p}=frame(s);
   g.g.tube(p(post,signHeight+i),p(-side*.63,signHeight+i),.079,steel,2,7);
   g.g.tube(p(post,signHeight+i-.78),p(post-side*1.38,signHeight+i),.054,dull,2,6);
 }
 g.board(s-.174,side*2.36,signHeight,5.64,1.405,id,true);
 for(let i of [-1,1]){
   const x=side*2.36+i*1.77;
   g.box(s-.267,x,signHeight+.794,.947,.103,.336,dull,2);
   g.box(s-.347,x,signHeight+.731,.836,.046,.16,[1.12,1.41,1.66],7);
 }
}
function roadsideSign(g,s,side,w,h,id,base=1.24,angle=.14){
 const offset=side*5.85;
 g.pole(s,offset,base+h*.935,.061,steel,2);
 g.board(s-.086,offset,base+h*.5,w,h,id,false,-side*angle);
}
function rockTrap(g,a,b,side,level=4.1){
 // Soil-nail wall, cap, narrow drain and debris net.
 const x=side*5.82;
 g.ribbon(a,b,[x,-.11],[x+.52*side,level],0x969a92);
 g.ribbon(a,b,[x+.52*side,level],[x+side*1.46,level-.07],0x6b6f64);
 g.ribbon(a,b,[x+.43*side,level-.13],[x+.43*side,level+.115],0x6c746f);
 g.run(a,b,x-.068*side,.33,.075,0x48524d);
 g.run(a,b,x+.55*side,level+.71,.023,steel);
 g.run(a,b,x+.73*side,level+1.46,.028,steel);
 g.ribbon(a,b,[x+.58*side,level],[x+.74*side,level+1.43],0x5b6469,13);
 for(let s=a;s<=b;s+=4.2){
   g.pole(s,x+.66*side,level+1.51,.052,dull,2,level-.31);
   g.box(s,x+.13*side,level*.48,.29,.1,.54,0x5c6666);
   g.box(s,x-.069*side,.53,.332,.19,.18,dull);
   if(hash(Math.round(s))>.73)g.pole(s,x+.015*side,level+.12,.091,dull,3,-.4);
 }
}
function guidePosts(g,s,side,length,step=4.4){
 for(let x=s;x<s+length;x+=step){
   const lat=side*4.96;
   g.pole(x,lat,.774,.051,0xee661e,0,.015,.045);
   for(let i=0;i<2;i++)g.pole(x,lat,.588+i*.135,.052,0xe5dfc7,1,.517+i*.135,.051);
   g.pole(x,lat,.049,.136,asphalt,2,0,.122);
 }
}
export function courseEquipment(ctx,lights){
 const result=[];
 {
   const g=new Site(ctx,-6,192);
   rockTrap(g,-11,108,1,3.86);
   overheadSign(g,49,1,12);
   roadsideSign(g,23.4,-1,1.032,1.032,8,1.51);
   roadsideSign(g,119,1,1.76,.84,19,1.22,.36);
   for(let x of [-1,1]){
      for(let i=0;i<4;i++)cone(g,4.91+i*2.82,4.982*x);
      for(let i=0;i<3;i++)flag(g,-7.17-i*6.26,x*5.85,i+1);
   }
   guidePosts(g,91,-1,21);
   result.push(g.end(lights));
 }
 {
   const g=new Site(ctx,302,485);
   roadsideSign(g,317,1,.86,2.54,43,1.12,.45);
   roadsideSign(g,335,-1,1.23,1.23,2,1.36);
   guidePosts(g,369,-1,43);
   for(let i=0;i<4;i++)planter(g,359+i*.96,5.88);
   overheadSign(g,482,-1,13);
   result.push(g.end(lights));
 }
 {
   const g=new Site(ctx,685,924);
   rockTrap(g,702,794,1,4.33);
   splitGantry(g,766,1);
   roadsideSign(g,735,-1,1.33,1.33,3,1.36);
   guidePosts(g,806,1,59);
   roadsideSign(g,898,-1,1.62,.82,21);
   result.push(g.end(lights));
 }
 {
   const g=new Site(ctx,1175,1585);
   roadsideSign(g,1231,1,1.36,1.36,4,1.29);
   roadsideSign(g,1250,-1,.78,2.34,43,1.02);
   guidePosts(g,1282,-1,55);
   rockTrap(g,1410,1492,1,5.14);
   splitGantry(g,1578,2);
   result.push(g.end(lights));
 }
 {
   const g=new Site(ctx,1610,2077);
   roadsideSign(g,1628,-1,1.32,1.32,5,1.29);
   guidePosts(g,1672,1,62);
   overheadSign(g,1814,1,14);
   roadsideSign(g,1975,-1,1.82,.88,22,1.26);
   result.push(g.end(lights));
 }
 {
   const g=new Site(ctx,2088,2355);
   roadsideSign(g,2122,-1,1.32,1.32,6,1.31);
   roadsideSign(g,2143,1,.82,2.38,43,1.08);
   guidePosts(g,2164,-1,67);
   rockTrap(g,2227,2321,-1,3.19);
   result.push(g.end(lights));
 }
 const finish=new Site(ctx,2434,2577);
 splitGantry(finish,END,0);
 result.push(finish.end(lights));
 return result;
}
