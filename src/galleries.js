import {Site,concrete,sides,steel,asphalt,dull,frame,fire,sodium,led,ruby} from './site.js';
import {at} from './track.js';
import {Batch,add,mul,sub,rgb} from './geometry.js';
import {lerp,hash,TAU,smooth,fractal,random} from './math.js';

function tunnelRidge(g,a,b){
 const rng=random(5161);
 const profile=(distance,x)=>{
    const end=Math.min(1,distance/32);
    const rim=smooth(10,21,Math.abs(x));
    const crown=8.74+Math.min(11,distance*1.13)+end*16;
    const variation=fractal(x*.146+distance*.085)+fractal(x*.23-distance*.131);
    return crown-rim*(8.1+end*1.75)-Math.max(0,Math.abs(x)-26)*.48+(variation-.77)*(1.1+11*end+rim*5.);
 };
 const leaves=new Batch();
 for(const start of [true,false]){
   const sign=start?1:-1;
   const origin=start?a:b;
   const span=(b-a)*.5-.16;
   const position=(depth,x,y)=>at(origin+sign*depth,x,y);
   g.g.grid(48,52,(u,v,i,j)=>{
      const x=(u-.5)*58,depth=.16+v*span;
      const n=fractal(x*.29+depth*.13);
      const h=profile(depth,x);
      return {p:position(depth,x,h),u:x,v:depth+h*.57,c:mul(rgb(0x868783),.26+n*.83)};
   },0x626466,5);
   for(const side of sides){
      g.g.grid(1,52,(u,v)=>{
         const depth=.16+v*span,x=side*29;
         return {p:position(depth,x,profile(depth,x)-u*75),u:depth,v:u*75};
      },0x41484b,5);
      g.g.grid(16,9,(u,v)=>{
         const x=side*(11.24+u*18.1);
         const h=lerp(-5,profile(.16,x),v);
         return {p:position(.16-3.37*(1-v)*u,x,h),u:x,v:h};
      },0x606567,5);
      const x=side*11.48;
      const wall=(d,k)=>position(-d,x+side*d*.93,k);
      g.g.quad(wall(0,-1.2),wall(6.4,-1.2),wall(6.4,1.67),wall(0,7.96),0x888b89,10,0,0,9.1,8.4);
      g.g.tube(wall(0,7.93),wall(6.4,1.73),.18,0x646a68,4,5);
      g.box(origin,side*9.1,7.34,5.2,1.82,1.88,0x898883,4);
   }
   for(let i=0;i<147;i++){
      const x=(rng()-.5)*53,d=2.9+rng()*(span-3.);
      const base=position(d,x,profile(d,x)-2.63);
      const y=6.8+rng()*14.21,r=y*(.13+.11*rng());
      const tex=Math.floor(4*rng())/4;
      for(let j=0;j<2;j++){
        const h=rng()*Math.PI;
        const q=[Math.sin(h)*r,0,Math.cos(h)*r],up=[0,y,0];
        const start=sub(base,q),end=add(base,q);
        leaves.quad(start,end,add(end,up),add(start,up),0x657d73,0,tex+.002,0,tex+.248,1);
      }
   }
 }
 leaves.mesh(g.ctx.materials.foliage,g.root,false);
}
function service(g,s,x,dir){
 g.box(s,x,1.63,.30,1.56,.91,0xbe3824,2);
 g.box(s,x-dir*.156,1.8,.03,.96,.77,0x821710,2);
 g.box(s,x-dir*.159,2.33,.034,.073,.68,[2.31,.097,.026],7);
 g.box(s,x-dir*.18,1.68,.03,.13,.46,steel,3);
 g.halo(at(s,x-dir*.21,2.32),1.7,[.42,.019,.008]);
 g.board(s-.2,x-dir*.24,2.89,.56,.56,11,true,-dir*.94);
}
function baffle(g,s,side,i){
 const x=side*5.89;
 g.box(s,x,1.5,.23,3.04,.31,concrete,4);
 g.box(s-.189,x,1.39,.249,2.36,.047,0x353839);
 for(let y=.62;y<2.45;y+=.42){
   g.box(s-.218,x,y,.26,.167,.024,0xffac27,6);
 }
 const p=at(s-.25,x,2.84);
 g.box(s-.25,x,2.84,.19,.24,.099,i%2?led:sodium,7);
 g.halo(p,1.38,i%2?[.22,.48,.70]:[.92,.37,.096]);
}
export function gallery(ctx,lights,{start:a,end:b,open}){
 const g=new Site(ctx,a,b);
 const ceiling=open?6.25:7.05;
 const width=6.28;
 for(let side of sides){
    const xp=side*width;
    g.ribbon(a,b,[5.49*side,.10],[xp,.14],0x7d766b);
    g.ribbon(a,b,[xp,.14],[xp,.92],0x565956);
    if(!open||side===1){
       g.ribbon(a,b,[xp,.92],[xp,open?ceiling:3.06],0xabaea4);
       g.ribbon(a,b,[xp-side*.017,1.23],[xp-side*.017,1.43],open?0x844131:0xc97438,12);
       g.ribbon(a,b,[xp-side*.019,1.49],[xp-side*.019,1.54],0xeee4c7,12);
       g.run(a,b,xp-side*.14,2.67,.075,0x616866);
       g.run(a,b,xp-side*.10,2.82,.024,0x2e3031);
       for(let s=a+2;s<b;s+=4)g.box(s,xp-side*.102,2.71,.24,.36,.05,steel,2);
    }
    g.run(a,b,xp-side*.12,.92,.055,steel);
 }
 if(open){
    g.ribbon(a,b,[-6.91,ceiling],[7.7,ceiling],0x656b68);
    g.ribbon(a,b,[-6.91,ceiling],[-6.91,ceiling+.82],concrete);
    g.ribbon(a,b,[-6.91,ceiling+.82],[9.15,ceiling+.82],0x727770);
    for(let x of [-5.67,-4.94,4.94,5.67])g.run(a,b,x,5.61,.087,steel);
    for(let i=0;i<=14;i++){
       const s=lerp(a,b,i/14);
       g.box(s,-6.16,3.12,.86,6.33,.92,concrete,4);
       g.box(s,-6.16,1.08,1.03,2.15,1.13,0x777e7e,4);
       g.box(s,-6.16,2.17,1.08,.14,1.16,0x4a5259);
       g.box(s,-6.16,5.91,1.36,.78,1.28,0x979c9d,4);
       g.box(s,0,6.06,12.84,.75,.76,concrete,4);
       g.box(s,6.16,3.12,.49,6.27,.82,0x737877,4);
       for(const d of sides){
         const {p}=frame(s);
         g.g.tube(p(5.96*d,4.41),p(3.99*d,5.99),.27,0x858e8f,4,4,.29);
         g.box(s-.49,d*5.81,1.22,.175,.095,.1,0xeab573,6);
       }
       if(i===0||i===14)continue;
       const x=i%2===0?3.53:-3.53;
       g.box(s,x,5.62,.52,.15,1.82,dull,2);
       g.box(s,x,5.532,.39,.055,1.58,i%2===0?sodium:led,7);
       g.light(s,x,5.425,i%2===0?.89:-.62,4.8,.72);
    }
    service(g,a+53,5.91,1);
    for(let s=a+8;s<b;s+=14)g.board(s,5.95,3.94,1.46,.76,20,false,-1.37);
 }else{
    tunnelRidge(g,a,b);
    // Elliptical vault, cast rings, mechanical conduits and continuous amber guide lights.
    const shell=(r,angle)=>[Math.cos(angle)*r,3.05+Math.sin(angle)*(r-.22)*.673];
    const ring=(s,r)=>Array.from({length:31},(_,i)=>at(s,...shell(r,i*Math.PI/30)));
    g.g.grid(32,132,(u,v)=>{
      const s=lerp(a,b,v);
      return {p:at(s,...shell(width,u*Math.PI)),u:s,v:15.91*u};
    },0x717577,10);
    for(let s=a;s<=b;s+=8){
       g.g.pipe(ring(s,width-.064),.074,0x535955,2,5);
       for(let side of sides){
          g.box(s,side*(width-.085),1.79,.13,2.59,.165,0x737777,2);
          g.box(s-.10,side*(width-.149),1.29,.11,.16,.091,0xffbc56,6);
       }
    }
    for(let side of sides){
      for(let y=0;y<3;y++)g.run(a,b,side*(5.57-y*.16),4.23+y*.158,.112,y===0?0x959999:0x414849,2,1.68);
      g.ribbon(a,b,[side*6.134,.963],[side*6.134,1.00],[1.2,.198,.044],7);
      g.ribbon(a,b,[side*6.127,.825],[side*6.127,.945],dull,2);
      for(let s=a+4;s<b;s+=8)g.box(s,side*5.63,4.52,.72,.09,.115,steel,2);
    }
    for(let s=a+4,j=0;s<b;s+=10,j++){
      const warm=j<10||j>=16;
      const x=j%2===0?2.47:-2.47;
      for(let side of sides){
        g.box(s,side*2.47,6.53,.64,.241,2.63,0x32393e,2);
        g.box(s,side*2.47,6.39,.41,.045,2.39,warm?sodium:led,7);
        g.halo(at(s,side*2.47,6.31),5.68,warm?[.82,.28,.049]:[.21,.57,.67]);
      }
      g.light(s,x,6.19,warm?.78:-.71,0);
    }
    for(let s=a+22;s<b;s+=58){
       service(g,s,-5.96,-1);
       g.board(s+4,5.93,3.24,2.91,.97,18,true,-1.16);
    }
    for(let s of [a+46,a+142,b-44]){
       const {p}=frame(s);
       for(let x of [-1.52,1.52]){
          g.g.tube(p(x,5.97,-2.11),p(x,5.97,2.11),.51,0x949999,3,20,.51,true);
          g.g.tube(p(x,5.97,-2.24),p(x,5.97,-2.09),.449,0x18191c,1,18,.44,true);
          for(let j=0;j<9;j++){
             const r=j*TAU/9;
             g.g.tube(p(x,5.97,-2.251),p(x+.428*Math.cos(r),5.97+.428*Math.sin(r),-2.25),.024,dull,2,4);
          }
          g.box(s-2.34,x,5.97,.49,.064,.04,[.16,2.3,.39],7);
       }
    }
    // Front retaining structure around each portal closes the silhouette.
    for(let s of [a,b]){
      for(let d of sides){
         g.box(s,d*9.0,3.1,5.2,8.92,1.44,concrete,4);
         g.box(s,d*11.6,1.91,1.07,8.1,5.4,dull,4);
         g.box(s,d*6.63,3.1,.86,7.58,1.76,0x777b79,4);
      }
      g.g.grid(32,1,(u,v)=>{
        const [x,h]=shell(width,u*Math.PI);
        return {p:at(s,x,lerp(h,8.7,v),s===a?-.19:.19),u:x,v:h};
      },0x7b8383,10);
      g.g.pipe(ring(s,width),.253,0xa7aeab,4,6);
      g.box(s,0,8.42,23.7,.88,1.826,0x8a9191,4);
      g.box(s,0,8.95,24.4,.18,2.06,steel,2);
    }
 }
 for(const s of [a,b]){
    for(const side of sides)baffle(g,s,side,open?0:1);
    if(open)g.box(s,0,6.56,14.7,1.37,1.11,0x777b7a,4);
 }
 g.board(a-1.08,0,open?6.51:7.95,open?3.53:4.37,open?1.14:1.32,open?15:16,true);
 for(const x of sides){
    g.box(a-1.13,x*3.8,open?6.27:6.58,1.42,.089,.106,open?led:sodium,7);
    g.halo(at(a-1.18,x*3.8,open?6.27:6.58),4.5,open?[.58,1.21,1.39]:[1.91,.48,.07]);
 }
 return g.end(lights);
}
