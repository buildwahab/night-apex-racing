import {Batch,add,mul,mix3,sub,rgb} from './geometry.js';
import {Building,roadside,terrace} from './architecture.js';
import {Site,steel,sodium,led,dull,sides,concrete,fire,asphalt} from './site.js';
import {steam} from './mist.js';
import {fractal,random,smooth} from './math.js';
import {at} from './track.js';
import reservoir from './glsl/reservoir.glsl';
import mesh from './glsl/mesh.glsl';

const oxide=0xa15239, teal=0x316a75,stone=0x848785;
const level=-70.86;
function pylons(site){
 const spans=[];
 for(const [n,[x,z,h]] of [[-719,-609,56],[-598,-611,63],[-529,-658,55],[-455,-686,47]].entries()){
   const tower=new Building(site,[x,level,z],.24);
   const leg=(i,j,t)=>{
     const w=1.06+7.26*Math.pow(1.-t,2.51);
     return [i*w,h*t,j*w];
   };
   for(const i of sides)for(const j of sides){
     tower.rod([i*8.3,-13,j*8.3],leg(i,j,.185),.852,0x62696e,4,7,.54);
     for(let k=0;k<15;k++){
       const a=k/15,b=(k+1)/15;
       const c=k>8&&k%3?0xc1c5be:oxide;
       tower.rod(leg(i,j,a),leg(i,j,b),.226-.119*a,c,2,5);
       const x=leg(i,j,a),y=leg(-i,j,b),z=leg(i,-j,b);
       tower.rod(x,y,.074,c,2,4);tower.rod(x,z,.074,c,2,4);
       if(i===1)tower.rod(x,leg(-i,j,a),.089,c,2,5);
       if(j===1)tower.rod(x,leg(i,-j,a),.089,c,2,5);
     }
   }
   const wires=[];
   for(let k=0;k<3;k++){
     const ht=h-3.1-k*6.3,r=k===1?9.4:7.13;
     const c=k===1?0xc2b8a3:oxide;
     tower.box(0,ht,0,.991,.53,2*r,c,2);
     for(let j of sides){
       tower.rod([0,ht+2.9,0],[0,ht,j*r],.138,c);
       for(let idx=0;idx<6;idx++){
         const y=ht-.37-idx*.29;
         tower.rod([0,y, j*(r-.346)],[0,y-.26,j*(r-.346)],.246,0x93afae,3,6,.15,true);
       }
       wires.push(tower.point(0,ht-2.03,j*(r-.346)));
     }
   }
   tower.box(0,h+.61,0,.626,.91,.61,[3.92,.012,.002],7);
   tower.halo(0,h+1.12,0,12.5,[3.11,.036,.008]);
   tower.halo(0,h*.563,1.87,9.47,[1.03,.113,.013]);
   const last=spans.at(-1);
   if(last){
      for(let j=0;j<wires.length;j++){
         const curve=Array.from({length:18},(_,i)=>add(mix3(last[j],wires[j],i/17),[0,-7.78*Math.sin(i*Math.PI/17),0]));
         site.g.pipe(curve,.044,0x272c2f,2,4);
      }
   }
   spans.push(wires);
 }
}
function curtain(site,g){
 const sources=[];
 for(let i=0;i<9;i++){
   const x=72.-i*17.6,flow=i===2||i===5;
   g.box(x,6.1,1.2,17.51,26.42,7.36,stone,4);
   g.box(x,11.63,-2.746,14.6,9.76,1.02,0x243639,2);
   for(let j=0;j<6;j++){
      g.box(x,8.61+j*1.21,-3.37,13.81,1.10,.53,teal,2);
      g.box(x,9.2+j*1.21,-3.641,13.86,.124,.15,0x718686,3);
   }
   g.quad([x-7.,.08,-9.11],[x+7.,.08,-9.11],[x+7.,8.31,-3.29],[x-7.,8.31,-3.29],flow?0xabcce1:0x797873,flow?20:10,14,9.27);
   if(flow){
      for(let f=-1;f<=1;f++)sources.push({p:g.point(x+4.09*f,.25,-9.38),n:12,radius:4.75,color:[.247,.42,.51]});
   }
   for(const j of sides){
     const u=x+j*8.14;
     g.box(u,7.44,-2.99,2.34,23.28,4.44,concrete,4);
     g.quad([u-1.14,-2,-10.12],[u+1.14,-2,-10.12],[u+1.14,9.11,-4.3],[u-1.14,9.11,-4.3],stone,10,2.3,13.1);
     g.box(u,14.91,-5.21,.347,3.79,.49,steel,2);
     g.box(u,16.68,-5.82,1.01,.428,1.43,[1.27,3.28,4.2],7);
     g.halo(u,16.41,-6.302,10.7,[.234,.73,1.11]);
     g.box(u,11.51,-5.29,.298,6.81,.13,[.157,.324,.387],7);
   }
   g.box(x,19.28,-.56,17.64,.701,12.78,0x474b4d,4);
   g.box(x,19.74,-6.97,17.63,.61,.62,concrete,4);
   for(let j=0;j<6;j++){
     const u=x-8.8+j*17.6/6;
     g.box(u,20.51,-6.96,.082,1.407,.094,dull,2);
   }
   for(const h of [20.43,21.05])g.box(x,h,-6.96,17.68,.09,.09,steel,2);
   g.box(x,21.82,-5.71,.206,4.43,.17,steel,2);
   g.box(x,24.08,-5.74,1.317,.26,.49,sodium,7);
   g.halo(x,24.09,-5.98,9.3,[1.07,.428,.082]);
 }
 steam(site,sources,{size:13,drift:[-2.61,5.73,1.462]});
}
function machineHall(g){
 const x=71.3,offset=6;
 g.box(x,9.31,offset,29.7,27.53,23.24,0x868b8f,4);
 g.face(x,12.04,offset-11.637,28.9,19.47,0x717373,10);
 g.box(x,23.489,offset,31.4,1.08,24.28,0x464b4e,2);
 g.box(x,24.27,offset,32.41,.463,24.66,oxide,2);
 for(let j=0;j<2;j++){
   for(let i=0;i<7;i++){
     const u=x+(i-3)*3.81,y=11.21+8.64*j;
     const glow=i%3===2?[.193,.429,.61]:i%3===1?[.56,.326,.12]:[.164,.192,.203];
     g.box(u,y,offset-11.837,3.16,4.833,.484,dull,2);
     g.face(u,y,offset-12.101,2.765,4.31,glow,16,1,1);
     for(let k=-1;k<=1;k++)g.box(u,y+1.16*k,offset-12.16,2.831,.119,.137,0x34393a);
     g.box(u,y,offset-12.19,.095,4.42,.124,dull);
     g.box(u+1.82,y,offset-12.056,.396,8.893,.919,0x989689,4);
   }
 }
 g.board(x,15.63,offset-12.91,11.66,3.8,17);
 for(let n=0;n<3;n++){
   const u=x-13.4+13.4*n;
   g.box(u,24.61,offset-11.42,1.09,.317,.614,[3.49,.026,.012],7);
   g.halo(u,24.86,offset-11.48,8.48,[1.42,.064,.018]);
   const p=[u,5.65,offset-11.43],q=[u,2.65,offset-24.96];
   g.rod(p,q,2.26,0x6f929a,3,16,2.26);
   for(let j=0;j<=6;j++){
      g.rod(mix3(p,q,j/7),mix3(p,q,(j+.144)/7),2.42,steel,2,18,2.42);
   }
   g.rod(q,[u,-3.42,offset-34.03],2.26,0x70888d,3,16,2.26,true);
   g.box(u,7.692,offset-12.76,3.48,.286,.62,led,7);
   g.halo(u,7.432,offset-13.242,13.42,[.316,.841,1.243]);
 }
 const crane=0xd47a33;
 for(const u of [24,54]){
   g.box(u,26.54,1.61,.929,13.734,.962,crane,2);
   for(const side of sides)g.rod([u,19.64,1.61+side*3.43],[u,29.32,1.61],.29,crane);
   g.box(u,33.09,1.61,.73,.531,.784,[2.78,.041,.021],7);
   g.halo(u,33.4,1.61,7.3,[1.313,.021,.011]);
 }
 for(const h of [30.67,32.68])g.box(39,h,1.61,31.61,.321,1.306,crane,2);
 for(let i=0;i<16;i++)g.rod([24+i*1.88,30.71+i%2*1.93,1.61],[24+(i+1)*1.88,32.64-i%2*1.93,1.61],.14,crane);
 g.box(44,29.19,1.61,3.74,2.23,2.91,crane);
 g.box(44,29.44,.103,2.77,1.04,.232,[.27,.54,.64],7);
}
function foothills(site){
 const rng=random(427);
 for(const [ring,r] of [132,181].entries()){
   site.g.grid(94,8,(u,v,i)=>{
      const theta=u*2.37-1.38;
      const swell=fractal(i*.171+v*.48+ring*30)+.55*fractal(i*.41+v*.73);
      const rad=r+v*38-6*fractal(.61*i+3*v);
      const margin=smooth(.0,.165,u)*smooth(1,.84,u);
      const y=-72.36+v*margin*(26.71+swell*(ring?63.6:32.31));
      return {p:[-559.-rad*Math.cos(theta),y,-603.+rad*Math.sin(theta)],u:u*170.,v:v*44.,c:mul(rgb(0x46576a),.51+swell*.477)};
   },0x485364,5);
   for(let i=0;i<64;i++){
      const theta=rng()*1.63-1.03;
      const x=-559.-(r-11.4)*Math.cos(theta),z=-603.+(r-11.4)*Math.sin(theta);
      const y=level+3.1+8.21*fractal(theta*5.98);
      const c=rng()>.342?[1.93,.764,.166]:[.46,.84,1.171];
      site.g.box([x,y-6.02,z],3.48,13.7,3.04,0x263947,4);
      site.g.box([x,y,z],3.493,.521,3.08,c,7);
      site.halo([x,y+.03,z],3.91,mul(c,.57));
   }
 }
}
export function reservoirSite(ctx,lights){
 const site=new Site(ctx,1742,2115);
 const dam=new Building(site,[-613,level,-706],0);
 curtain(site,dam);
 machineHall(dam);
 pylons(site);
 foothills(site);
 const water=new Batch();
 water.quad([-762,level,-483],[-465,level,-483],[-465,level,-786],[-762,level,-786],0xffffff);
 const lake=water.mesh(ctx.materials.shader(mesh,reservoir),site.root);
 lake.layers.set(1);
 for(let j=0;j<3;j++){
   const s=1932+j*46;
   site.pole(s,-6.286,6.12,.091,dull);
   site.box(s,-6.27,5.91,1.10,.39,.49,dull,2);
   site.box(s-.29,-6.27,5.89,.98,.34,.123,led,7);
   site.light(s-.436,-6.26,5.79,-.586,6.94,.892);
 }
 terrace(site,1942,2013,1,14.63,.084);
 const office=roadside(site,1963,1,9.92,.01,.073);
 office.box(0,2.531,3.69,15.44,6.911,7.80,0x636565,4);
 office.box(0,6.13,3.59,16.02,.181,8.44,0x69a59f,2);
 office.board(2.33,4.789,-.32,5.97,1.95,17);
 for(let i=0;i<6;i++){
   const x=(i-2.5)*2.25;
   office.box(x,2.0,-.298,2.08,1.69,.182,dull,2);
   office.face(x,2.0,-.398,1.911,1.5,i===1?[.03,.055,.091]:[.23,.617,.743],16,1,1);
   office.box(x,2.0,-.428,.076,1.578,.084,dull);
   office.box(x,2.31,-.428,1.969,.058,.084,dull);
   office.box(x,3.22,-.581,2.12,.09,1.06,0x4c7678,2);
 }
 office.box(-4.81,4.61,-.34,3.693,1.86,.71,0x243439,2);
 for(let j=0;j<8;j++)office.box(-4.81,3.943+j*.194,-.748,3.67,.066,.204,0x61706f,3);
 const corners=[-8.04,8.04];
 for(const x of corners){
   office.rod([x,-.38,.013],[x,6.04,.013],.135,steel);
   office.box(x,3.34,3.94,.147,4.05,3.43,dull,2);
   for(let j=0;j<19;j++)office.box(x+.032,1.41+j*.213,3.94,.217,.18,3.31,steel,2);
 }
 office.lamp(1963,0,3.62,-.77,-.55);
 return site.end(lights);
}
