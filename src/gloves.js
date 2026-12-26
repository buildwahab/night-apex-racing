// The driving gloves are built in the steering hub's local frame. Crosswise
// lofts form the padded back and cuff. Each finger curls around the wheel's
// circular section. The thumb lies diagonally over the inner seam.
import {TAU,lerp,clamp} from './math.js';
import {add,sub,mul,cross,unit} from './geometry.js';
const suede=0x363b43,edge=0x171c24,pad=0x242833,stitch=0xaab1ad,flame=0xea5128;
function between(rows,u){
  const p=clamp(u)*(rows.length-1);
  const index=Math.min(rows.length-2,Math.floor(p)),k=p-index;
  return rows[index].map((x,i)=>lerp(x,rows[index+1][i],k));
}
const back=[
  [.049,.174,-.004,.007,.009],
  [.044,.178,.006,.018,.021],
  [.039,.177,.014,.023,.025],
  [.028,.179,.023,.028,.025],
  [.010,.181,.027,.032,.024],
  [-.012,.185,.031,.033,.024],
  [-.032,.189,.039,.03,.021],
  [-.052,.195,.052,.027,.019],
  [-.073,.201,.069,.028,.022],
  [-.10,.206,.09,.034,.023],
  [-.19,.22,.15,.043,.034],
];
function glove(g,side){
 const palm=(u,v,extra=0)=>{
   const [y,x,z,w,h]=between(back,v);
   const angle=(u-.5)*TAU;
   return [side*(x+Math.sin(angle)*(w+extra)),y,z+(h+extra)*Math.cos(angle)];
 };
 const band=(a,b,lift,c,k=6)=>g.grid(24,3,(u,v)=>palm(u,lerp(a,b,v),lift),c,k);
 g.grid(26,back.length-1,(u,v)=>palm(u,v),suede,6);
 band(.65,1,.004,pad);
 band(.67,.81,.006,edge);
 band(.675,.706,.0068,flame);
 band(.798,.81,.0066,stitch);
 // Four individual fingers and a reinforced row of knuckle panels.
 for(let i=0;i<4;i++){
   const at=(a,r,z)=>[side*r*Math.cos(a),r*Math.sin(a),z];
   const angle=.187-.121*i,thickness=.01185-i*.00056;
   g.grid(10,14,(u,v)=>{
      const w=(v*1.50-.26)*Math.PI;
      const fade=Math.min(1,(1.-v)*6.4+.12);
      const r=.171+(.031+thickness*Math.sin(u*TAU)*fade)*Math.cos(w);
      const angleNow=angle+.064*Math.cos(u*TAU)*fade+.012*side*v;
      return at(angleNow,r,-(.028+thickness*Math.sin(u*TAU)*fade)*Math.sin(w));
   },suede,6);
   const a=.204+i*.095;
   g.grid(16,4,(u,v)=>palm(.49+.302*u,a+.076*v,.0017+.0015*Math.sin(v*Math.PI)),pad,6);
   g.grid(12,1,(u,v)=>palm(.58+.166*u,a+.009*v+.055,.0035),i?edge:flame,6);
 }
 // Outer orange welt, a reflective binding and double stitch.
 for(const [x,r,c]of [[.708,.0026,flame],[.68,.00087,stitch],[.329,.0015,edge]]){
    const p=v=>palm(x-.063*v,.13+.54*v,.0027);
    g.pipe(Array.from({length:18},(_,i)=>p(i/17)),r,c,6,5);
 }
 for(let i=0;i<22;i++){
   const a=i/22;
   const p=v=>palm(.489-.059*v,.176+.482*v,.0023);
   g.tube(p(a),p(a+.021),.00046,stitch,6,3);
 }
 // Machined diamond emblem set into the cuff.
 const mark=[[.45,.718],[.591,.741],[.50,.793],[.41,.741],[.45,.718]];
 g.pipe(mark.map(([u,v])=>palm(u,v,.0075)),.00097,stitch,6,4);
 const thumb=[
   [.174,-.015,.045,.008],[.166,.002,.041,.015],
   [.15,.019,.033,.017],[.143,.034,.025,.015],
   [.141,.048,.016,.013],[.14,.054,.007,.011],[.139,.055,.0001,.003],
 ];
 const pt=t=>between(thumb,t).slice(0,3);
 const thumbSurface=(u,v,lift=0)=>{
    const pos=pt(v),r=between(thumb,v)[3]+lift;
    const tangent=unit(sub(pt(v+.053),pt(v-.053)));
    const lateral=unit(cross(tangent,[1,0,0])),up=cross(lateral,tangent);
    const p=add(pos,add(mul(lateral,r*Math.sin(u*TAU)),mul(up,r*Math.cos(u*TAU))));
    p[0]*=side;return p;
 };
 g.grid(14,12,(u,v)=>thumbSurface(u,v),suede,6);
 g.grid(10,6,(u,v)=>thumbSurface(.11+.307*u,.4+.268*v,.0012),pad,6);
 g.grid(5,1,(u,v)=>thumbSurface(.17+.149*u,.49+.037*v,.0016),flame,6);
}
export function drivingGloves(g){
 glove(g,-1);glove(g,1);
}
