import {bridgeFactor} from './bridge.js';
import {shelter} from './site.js';
import {add,sub,mul,rgb,Y} from './geometry.js';
import {road,point,at,START,LAST} from './track.js';
import {TAU,clamp,lerp,smooth,noise,fractal,random,hash,curve} from './math.js';

const rightRock=[[-95,1],[296,1],[330,0],[428,0],[510,.18],[654,0],[700,.85],[828,.85],[867,0],[944,0],[984,1],[1110,1],[1150,0],[1275,0],[1328,0],[1400,.75],[1525,.8],[1570,0],[1740,0],[1800,.45],[1980,.25],[2040,1],[2130,1],[2180,0],[2360,0],[2400,.7],[2660,.7]];
const leftRock=[[-95,0],[325,0],[382,.43],[494,.55],[580,1],[659,.4],[727,0],[924,0],[963,.16],[1008,0],[1238,0],[1283,.44],[1355,.42],[1418,0],[1518,0],[1573,.64],[1673,.63],[1730,.53],[1790,.08],[1960,0],[2020,.35],[2100,0],[2187,.65],[2312,1],[2379,.26],[2440,0],[2660,0]];
export const w=(s,side)=>curve(side===1?rightRock:leftRock,s);
// Intersect each survey normal with the perpendicular bisectors of the rest
// of the route. Interior slopes then stop at the valley line of each hairpin.
const spacing=4, posts=Array.from({length:1+Math.ceil((LAST-START)/spacing)},(_,i)=>road(START+spacing*i));
const limits=posts.map(t=>{
  const pair=[117,117];
  for(const b of posts){
    if(Math.abs(t.s-b.s)<10)continue;
    const x=b.x-t.x,z=b.z-t.z,dp=t.cos*x+t.sin*z;
    if(Math.abs(dp)<.01)continue;
    const j=dp>0?1:0;
    pair[j]=Math.min(pair[j],(x*x+z*z)/(2*Math.abs(dp)));
  }
  return pair;
});
export function reach(s,side){
  const d=clamp((s-START)/spacing,0,limits.length-1.00001);
  const i=Math.floor(d),j=side>0?1:0;
  return lerp(limits[i][j],limits[i+1][j],d-i);
}
function reserved(s,side,d){
  if(side>0) return (s>2229&&s<2347&&d<33)||(s>1938&&s<2016&&d<18)||(s>1170&&s<1274&&d<30)||(s>1277&&s<1374&&d<24);
  return s>1202&&s<1253&&d<24 || s>1768&&s<2088;
}
export function groundY(s,d,side){
 const a=w(s,side);
 const f=fractal(s*.038+side*233.1+d*.121);
 const high=(.78+f*.69)*Math.min(16+d*.17,Math.max(0,d-5.64)*1.49);
 const low=-Math.max(0,d-6.4)*(.57+f*.42);
 const bath=side===1?smooth(1166,1199,s)*smooth(1403,1366,s)*smooth(16,29,d):0;
 const lake=side===-1?smooth(1753,1776,s)*smooth(2109,2084,s):0;
 let height=lerp(low,high,a);
 height=lerp(height,.69*high,bath);
 height=lerp(height,-Math.max(0,d-6.)*1.97,lake);
 return lerp(height,-1.54-Math.max(0,d-6)*2.8,bridgeFactor(s));
}
export function terrain(g,rows,side){
 const rim=[];
 const distances=[5.23,5.52,5.97,6.36,6.8,7.3,7.92,8.83,10.5,12.3,14.4,17.3,21.7,27.1,34,44,57,76];
 g.grid(distances.length-1,rows.length-1,(u,v,i,j)=>{
    const t=rows[j],s=t.s,limit=reach(s,side)-1;
    const d=distances[i]<14?distances[i]:14+(limit-14)*Math.tanh((distances[i]-14)/(limit-14));
    const h=groundY(s,d,side);
    const sharp=smooth(6.1,10,d)*(1.-bridgeFactor(s)),r=fractal(s*.081+side*364.7+i*.67);
    const n=noise(s*.94+i*43.66)-.5;
    const k=sharp*((r-.5)*2.6+n*.55);
    const p=point(t,(d+k)*side,h-.042+k*.7);
    if(i===distances.length-1)rim.push(p);
    return {p,u:s+.11*k,v:d+h*.48,
      c:mul(rgb(0x737677),(.22+r*1.05)*(.6+.4*sharp))};
 },0x667373,5);
 g.grid(1,rim.length-1,(u,v,i,j)=>({p:add(rim[j],[0,-u*92,0]),u:j*2,v:u*92}),0x42484b,5);
}
export function trees(g,rows,side,rng){
 const start=rows[0].s,length=rows.at(-1).s-start;
 for(let i=0;i<Math.round(length*1.65);i++){
    const s=start+rng()*length,t=road(s);
    const d=7.85+rng()**1.6*45.5;
    if(reserved(s,side,d))continue;
    if(bridgeFactor(s)>.15||shelter(s,4)&&d<15)continue;
    if(d>reach(s,side)-2.5)continue;
    let h=groundY(s,d,side);
    const near=d<14;
    let height=lerp(6.3,24,rng())*(near?.73:1);
    if(w(s,side)<.18)height*=.83;
    if(side<0&&s<62&&s>-22)h-=height*.96;
    const lengthTree=Math.min((d-5.56)*2.44,height*(.36+rng()*.21));
    const bottom=point(t,d*side,h-1.2);
    const variety=hash(Math.round(s*4109)+side*71);
    const index=Math.floor(rng()*4)+(variety<.39?4:0);
    const pigment=index===7?0x687e76:index===5?0x849370:index===1?0x5f7c76:0x718e7c;
    const c=mul(rgb(pigment),.58+rng()*.85);
    const lean=height*(variety-.64)*(near?.024:.061);
    const drift=height*(hash(Math.round(s*8824))-.5)*.047;
    const angle=rng()*Math.PI;
    for(let k=0;k<(near?3:2);k++){
      const heading=angle+k*(near?Math.PI/3:Math.PI/2);
      const r=[Math.cos(heading)*lengthTree*.5,0,Math.sin(heading)*lengthTree*.5];
      const a=sub(bottom,r),b=add(bottom,r),up=[lean,height,drift];
      g.quad(a,b,add(b,up),add(a,up),c,0,index*.125+.001,0,index*.125+.124,1);
    }
 }
}

// Cards for small branches and reed plumes use a separate grayscale atlas,
// allowing the same species to follow the seasonal colour at each bend.
function thicket(g,bottom,height,width,colour,index,rng){
 const angle=TAU*rng();
 const texX=(index%4)*.25,texY=index<4?.5:0;
 const n=index<2?2:3;
 const top=[(rng()-.5)*height*.16,height,(rng()-.5)*height*.16];
 for(let i=0;i<n;i++){
   const theta=angle+i*Math.PI/n;
   const arm=[Math.cos(theta)*width*.5,0,Math.sin(theta)*width*.5];
   const a=sub(bottom,arm),b=add(bottom,arm);
   g.quad(a,b,add(b,top),add(a,top),colour,1,texX+.002,texY+.004,texX+.248,texY+.496);
 }
}
function boulder(g,t,d,side,rng){
 const h=groundY(t.s,d,side),radius=Math.min(.42+rng()**1.1*2.44,d-5.88);
 const tall=radius*(1.+rng()*1.42),width=radius*(.64+rng()*.72);
 const tilt=(rng()-.5)*.68;
 const n=Math.floor(6+rng()*3);
 const factors=Array.from({length:n},()=>.84+.32*rng());
 const shade=mul(rgb(0x727673),.44+.76*rng());
 const layers=[[-.92,.83],[-.03,1],[.61,.83],[1.,.46],[1.08,0.]];
 g.grid(n,4,(u,v,i,j)=>{
   const [height,widthFactor]=layers[j];
   const theta=u*TAU;
   const r=factors[i%n]*widthFactor;
   const x=d+Math.cos(theta)*r*radius+v*tilt;
   const z=Math.sin(theta)*width*r;
   const y=tall*(height+.099*r*Math.sin(theta*3.))-.40*radius;
   return {p:point(t,x*side,h+y,z),u:t.s+z+.11*y,v:d+y+.53*(x-d),c:mul(shade,.42+.63*v)};
 },shade,5);
}
function wall(s,side){
 if(side===-1)return s>2224&&s<2324;
 return s<111 || (s>699&&s<797) || (s>1407&&s<1495);
}
export function understory(rocks,leaves,rows,side){
 const base=rows[0].s,len=rows.at(-1).s-base;
 const rng=random(1774+side*base*41);
 const cluster=s=>fractal(s*.062+side*719.);
 for(let i=0;i<len*.83;i++){
   const s=base+len*rng();
   if(bridgeFactor(s)>.035||shelter(s,1.5)||w(s,side)<.33)continue;
   if(wall(s,side)||reserved(s,side,6.2))continue;
   boulder(rocks,road(s),6.64+7*rng()**1.7,side,rng);
 }
 for(let i=0;i<len*2.98;i++){
    const s=base+rng()*len;
    if(bridgeFactor(s)>.052||shelter(s,2.6)||side===-1&&s<48)continue;
    const t=road(s),group=cluster(s);
    const high=w(s,side)>.33;
    const d=6.01+rng()**1.45*(high?6.23:4.18);
    if(reserved(s,side,d))continue;
    if(wall(s,side)&&d<8.83)continue;
    if(group<.32 && rng()>.18)continue;
    const large=rng()>.60||d>10;
    const kind=(large?2:0)+(rng()>.51?1:0);
    const h=groundY(s,d,side);
    const height=(large?.927+rng()**1.7*2.15:.42+rng()*.94)*(.63+group*.78);
    const width=Math.min(height*(large?1.32:.927),2*(d-5.471));
    const position=point(t,d*side,h-.19-(high?.19:.08)*height);
    const tint=kind===0?0xd8b774:group>.62?0x87a368:0x658064;
    thicket(leaves,position,height,width,mul(rgb(tint),.52+rng()*.79),kind,rng);
 }
 for(let j=0;j<9;j++){
    const s=base+rng()*len;
    if(bridgeFactor(s)>.052||shelter(s,2.6)||side<0&&s<66)continue;
    const colorBand=fractal(57+s*.021+side*8.2);
    if(colorBand<.34)continue;
    const d=8.81+rng()*9.42;
    if(reserved(s,side,d))continue;
    if(wall(s,side)&&d<11.82)continue;
    const h=groundY(s,d,side);
    const height=3.8+rng()*5.5;
    const width=Math.min(height*1.14,2*(d-5.67));
    const color=colorBand>.66?0xe37934:colorBand>.53?0xbe5122:0x65905a;
    thicket(leaves,at(s,side*d,h-1.09),height,width,mul(rgb(color),.73+rng()*.79),4+Math.floor(4*rng()),rng);
 }
}
