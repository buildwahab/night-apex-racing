// Orihara R/7. Original coupe built from longitudinal station lines.
// Local +Z is the rear. Wheel arches are cut into the loft before trim is added.
import * as T from 'three';
import {Batch,add,mul,sub,mix3,unit,cross,X,Y,Z} from './geometry.js';
import {clamp,lerp,smooth,TAU} from './math.js';
import {glints} from './lights.js';
const pearl=0x8a98a9,carbon=0x20252b,plastic=0x191c20,dark=0x08090b,metal=0x9aa2a8,glass=0x142733;
const red=[5.8,.127,.073],white=[4.2,6.0,7.8];
const sgn=[-1,1];
function spline(rows,z,column){
 let j=1;
 while(j<rows.length-1&&z>rows[j][0])j++;
 const a=rows[j-1],b=rows[j],l=rows[Math.max(0,j-2)],r=rows[Math.min(rows.length-1,j+1)];
 const w=b[0]-a[0],t=clamp((z-a[0])/w);
 const m=(b[column]-l[column])*w/(b[0]-l[0]);
 const n=(r[column]-a[column])*w/(r[0]-a[0]);
 return lerp(a[column],b[column],t*t*(3-2*t))+t*(1-t)*(m*(1-t)-n*t);
}
// Longitudinal station, half width, crown, shoulder.
const sections=[
 [-2.21,.836,.504,.487],[-2.105,.881,.567,.565],[-1.88,.943,.626,.69],[-1.6,.975,.661,.806],
 [-1.36,.981,.693,.837],[-1.17,.971,.72,.819],[-.86,.928,.764,.765],[-.58,.913,.753,.739],
 [.06,.914,.731,.742],[.68,.956,.742,.805],[1.13,1.006,.775,.874],[1.39,1.014,.792,.883],
 [1.65,1.004,.806,.881],[1.97,.97,.842,.886],[2.12,.91,.868,.88]
];
const W=z=>spline(sections,z,1),crown=z=>spline(sections,z,2),ridge=z=>spline(sections,z,3);
const deck=(z,u)=>lerp(crown(z),ridge(z),smooth(.45,.90,u))+.013*(1-u*u)-.046*smooth(.87,1.,u);
const axle=[-1.371,1.348];
const flare=.395,wheelY=.343;
function sideX(z,y){
 const k=clamp((y-.115)/(ridge(z)-.115));
 const arch=Math.min(...axle.map(a=>Math.abs(z-a)));
 return W(z)-.049*(1.-k)+.026*Math.sin(k*Math.PI)-.017*smooth(.865,1,k)+.017*smooth(.60,.34,arch);
}
function bottom(z){
 const nearest=Math.min(...axle.map(a=>Math.abs(z-a)));
 return nearest<flare ? wheelY+Math.sqrt(flare*flare-nearest*nearest) : lerp(.134,wheelY,smooth(flare+.066,flare,nearest));
}
function bodywork(g){
 const z0=sections[0][0],z1=sections.at(-1)[0],nz=152;
 const zs=Array.from({length:nz+1},(_,i)=>lerp(z0,z1,i/nz));
 for(const z of axle)for(let i=0;i<=32;i++)zs.push(z+Math.cos(Math.PI*i/32)*flare);
 zs.sort((a,b)=>a-b);
 const sideRows=[...zs.filter(z=>z<2.052),2.052];
 for(const s of sgn){
   g.grid(22,zs.length-1,(u,v,i,j)=>{
     const z=zs[j];
     return [sideX(z,deck(z,1))*u*s,deck(z,u),z];
   },pearl,1);
   g.grid(12,sideRows.length-1,(u,v,i,j)=>{
     const z=sideRows[j],y=lerp(bottom(z),deck(z,1),1.-(1.-u)**1.4);
     return [sideX(z,y)*s,y,z];
   },pearl,1);
   // Split brake housings are part of the unsprung visual assembly and
   // stay upright while the rotor, wheel and tyre rotate around their hubs.
   for(const z of axle){
     const front=z<0;
     const axis=z+(front?.148:-.155);
     g.box([s*.955,.364,axis],.043,front?.228:.196,.082,0xe7491c,1);
     g.box([s*.957,.379,axis],.046,.122,.103,0xb92f14,1);
     for(let j=0;j<3;j++)g.box([s*.982,.336+.031*j,axis],.005,.009,.052,0xe7caae,1);
   }
   // Front and rear rolled wheel lips.
   for(const z of axle){
     g.grid(5,52,(u,v)=>{
       const a=-.149+v*(Math.PI+.298),r=flare+u*.036,d=z+r*Math.cos(a),y=wheelY+r*Math.sin(a);
       return [s*(sideX(d,y)+.005+.012*Math.sin(u*Math.PI)),y,d];
     },pearl,1);
     g.grid(1,48,(u,v)=>{
       const a=-.149+v*(Math.PI+.298),d=z+flare*Math.cos(a),y=wheelY+flare*Math.sin(a);
       return [s*(sideX(d,y)-u*.17),y,d];
     },plastic,0);
   }
   const pt=(z,y,dx=0)=>[s*(sideX(z,y)+dx+.006),y,z];
   const door=[[-.92,.75],[-.90,.59],[-.87,.37],[-.81,.23],[-.65,.197],[.45,.20],[.63,.244],[.73,.365],[.77,.55],[.78,.82]];
   g.pipe(door.map(([z,y])=>pt(z,y)),.004,0x222933,0,4);
   g.pipe([[.365,.692],[.54,.699]].map(([z,y])=>pt(z,y,.003)),.013,0x373c42,2,7);
   g.grid(1,16,(u,v)=>{
     const y=.235+v*.414,z=lerp(.344+v*.388,.704+v*.067,u);
     return pt(z,y,.005);
   },carbon,2);
   g.pipe([pt(.36,.24,.014),pt(.675,.563,.014),pt(.733,.66,.014)],.014,pearl,1,5);
   g.grid(4,12,(u,v)=>{
     const z=lerp(-.965,.957,v),p=[[.85,.10],[.986,.10],[.996,.13],[.925,.168],[.87,.188]][Math.round(u*4)];
     return [s*(p[0]+.034*Math.abs(v-.5)),p[1]+.04*Math.abs(v-.5),z];
   },carbon,2);
   g.tube([s*.989,.132,-.915],[s*.992,.122,.878],.008,0xff7853,1,5);
   for(let i=0;i<2;i++){
     const line=[];
     for(let j=0;j<=16;j++){
       const f=j/16,z=-2.10+1.27*f,u=.51+.114*f+i*.13;
       line.push([s*(W(z)-.017)*u,deck(z,u)+.003,z]);
     }
     g.pipe(line,.004,i===0?0x252a2d:pearl,i===0?0:1,4);
   }
 }
 g.box([0,.145,0],1.647,.053,4.31,plastic);
 g.box([0,.312,0],1.393,.296,4.19,dark);
}
const roofStations=[
 [-.94,.761,.753,.765],[-.66,.738,.90,.855],[-.32,.683,1.118,1.047],[-.105,.644,1.212,1.142],
 [.112,.638,1.256,1.199],[.46,.641,1.264,1.212],[.65,.65,1.24,1.17],[.91,.674,1.166,1.102],
 [1.25,.731,1.02,.952],[1.57,.774,.88,.843],[1.76,.76,.822,.807]
];
function canopy(z,u){
 const w=spline(roofStations,z,1),h=spline(roofStations,z,2),e=spline(roofStations,z,3);
 return [w*u,lerp(h,e,u*u*.795+u**8*.205),z];
}
function cabin(g){
 for(const s of sgn){
    const at=(z,u)=>canopy(z,s*u);
    for(const [z0,z1,front] of [[-.938,-.052,1],[-.052,.642,0],[.642,1.72,-1]]){
      g.grid(14,20,(u,v)=>at(lerp(z0,z1,v),u),front===0?carbon:glass,front===0?2:4);
      if(front!==0){
        const steps=Array.from({length:26},(_,i)=>at(lerp(z0,z1,i/25),.97));
        g.pipe(steps,.016,plastic,0,6);
      }
    }
    // A-pillar, roof rail, fastback and C-pillar.
    const side=(z,v)=>{
       const edge=at(z,.992);
       const low=[s*(W(z)-.054),deck(z,.96)+.004,z];
       return add(mix3(low,edge,v),[s*.022*Math.sin(Math.PI*v),0,0]);
    };
    for(const [z0,z1,c,k] of [[-.94,-.784,pearl,1],[-.784,.37,glass,4],[.37,.456,plastic,2],[.456,.962,glass,4],[.962,1.74,pearl,1]]){
       g.grid(6,19,(u,v)=>{
         let z=lerp(z0,z1,v);
         z-=u*(.145*smooth(.4,1,z)-.08*smooth(-.9,-.32,z)*smooth(.46,-.24,z));
         return side(z,u);
       },c,k);
    }
    const rim=Array.from({length:51},(_,i)=>at(lerp(-.93,1.732,i/50),1));
    g.pipe(rim,.023,pearl,1,8);
    g.pipe(Array.from({length:28},(_,i)=>side(lerp(-.784,.974,i/27),.035)),.022,plastic,0,6);
    g.pipe(Array.from({length:13},(_,i)=>side(.965-i/12*.14,i/12)),.017,0x22262b,0,6);
    g.tube(side(-.523,.084),[s*1.003,.894,-.572],.043,carbon,2,7,.026);
    g.grid(18,10,(u,v)=>{
      const a=u*TAU,b=v*Math.PI;
      return [s*(1.062+.143*Math.cos(a)*Math.sin(b)),.912+.057*Math.cos(b),-.548+.082*Math.sin(a)*Math.sin(b)];
    },carbon,2);
    g.quad([s*.959,.895,-.489],[s*1.166,.896,-.489],[s*1.164,.942,-.495],[s*.962,.944,-.495],0x879ba6,4);
 }

}
function rear(g,glow){
 // Horizontal contours [elevation, back plane, half width, radius allowance].
 const contours=[
   [.106,2.216,.93,.087],[.143,2.234,.95,.091],[.187,2.213,.942,.092],[.24,2.172,.923,.081],
   [.291,2.185,.939,.071],[.318,2.21,.956,.073],[.419,2.232,.967,.082],[.464,2.231,.966,.082],
   [.56,2.183,.941,.065],[.598,2.152,.927,.043],[.665,2.159,.918,.052],[.736,2.153,.929,.039],
   [.781,2.172,.946,.041],[.808,2.193,.941,.066],[.849,2.201,.924,.078],[.876,2.137,.908,.031]
 ];
 const zAt=(x,y)=>spline(contours,y,1)-spline(contours,y,3)*Math.pow(Math.abs(x)/spline(contours,y,2),3.25);
 const level=(start,row)=>{
   const from=start+Math.floor(row/4);
   return lerp(contours[from][0],contours[Math.min(contours.length-1,from+1)][0],(row%4)/4);
 };
 for(const [start,end,c,k] of [[0,3,carbon,2],[3,4,dark,0],[4,9,pearl,1],[9,12,plastic,4],[12,15,pearl,1]]){
   g.grid(54,(end-start)*4,(u,v,i,j)=>{
     const y=level(start,j),w=spline(contours,y,2),x=(2*u-1)*w;
     return [x,y,zAt(x,y)];
   },c,k);
 }
 for(const s of sgn){
   g.grid(10,1,(u,v)=>mix3([s*(W(2.12)-.017)*u,deck(2.12,u),2.12],[s*.908*u,.876,zAt(s*.908*u,.876)],v),pearl,1);
   for(const [start,end,c,k] of [[0,3,carbon,2],[3,9,pearl,1],[9,12,plastic,4],[12,15,pearl,1]]){
     g.grid(8,(end-start)*4,(u,v,i,j)=>{
       const y=level(start,j),w=spline(contours,y,2);
       const angle=u*Math.PI*.5;
       const shoulder=sideX(2.052,y);
       const round=lerp(shoulder,w,1.-Math.cos(angle))+.007*Math.sin(2*angle);
       return [s*round,y,lerp(2.052,zAt(w,y),Math.sin(angle))];
     },c,k);
   }
   const seam=[[1.741,.796],[1.813,.778],[1.871,.716],[1.911,.632],[1.953,.604],[2.052,.594]];
   g.pipe(seam.map(([z,y])=>[s*(sideX(z,y)+.001),y,z]),.0031,0x232d37,0,4);
   const repeater=[[1.824,.756],[1.899,.734],[2.033,.717]];
   g.pipe(repeater.map(([z,y])=>[s*(sideX(z,y)+.0041),y,z]),.0075,[1.461,.016,.012],5,6);
   // Recessed smoked rear lamp, articulated running blade and independent stop modules.
   const p=(x,y,d=0)=>[s*x,y,zAt(x,y)+d];
   g.grid(36,7,(u,v)=>{
     let x=lerp(.142,.949,u),y=lerp(.685-.078*smooth(.01,.57,u),.759,u*.015+v*.985);
     return p(x,y,.012);
   },0x180e13,4);
   const blade=u=>.721+.017*u-.085*smooth(.894,1.,u);
   for(let i=0;i<2;i++){
     g.grid(42,1,(u,v)=>{
       let x=lerp(.124,.929,u),y=blade(u)+(.008+.009*u)*v-i*.022;
       return p(x,y,.021);
     },i?[1.96,.001,.005]:red,5);
   }
   for(let i=0;i<11;i++){
     const x=.484+i*.036;
     g.grid(1,2,(u,v)=>p(x+u*.025+v*.024,.622+v*.065,.018),[3.9,.063,.034],6);
   }
   g.tube(p(.298,.635,.017),p(.428,.635,.017),.006,0xb0c3cc,3,5);
   glow.push([p(.744,.716,.058),1.07,[.57,.016,.005]]);
   glow.push([p(.353,.718,.058),.52,[.31,.008,.004]]);
   g.grid(8,13,(u,v)=>p(lerp(.742-.06*v,.893,u),lerp(.348,.568,v),.013),dark,2);
   for(let i=0;i<4;i++){
     let y=.381+i*.046;
     g.tube(p(.75-i*.014,y,.021),p(.877,y,.021),.009,0x414853,2,5);
   }
   g.grid(10,1,(u,v)=>p(lerp(.625,.861,u),.313+.02*v,.007),[.57,.015,.009],10);
   // Lower fascia, nested exhaust walls, and vertical aero strakes.
   g.grid(28,5,(u,v)=>p(lerp(.04,.874,u),.162+.189*v*(1.-.28*u),.039),carbon,12);
   g.pipe([p(.271,.344,.016),p(.461,.351,.017),p(.605,.381,.014),p(.71,.381,.018)],.004,0x34404a,2,5);
   for(let i=0;i<2;i++){
     const x=s*(.638+i*.147);
     g.tube([x,.218,2.034],[x,.218,2.263],.079,metal,3,32,.074);
     g.grid(32,2,(u,v)=>{
       const r=.073-v*.009;
       return [x+Math.cos(u*TAU)*r,.218+Math.sin(u*TAU)*r,2.264+.004*Math.sin(v*Math.PI)];
     },0xc1c0bc,3);
     g.tube([x,.218,2.131],[x,.218,2.267],.066,0x282427,0,32,.066,true);
     g.tube([x,.218,2.22],[x,.218,2.268],.060,0x030405,0,28,.060,true);
   }
   for(let i=0;i<4;i++){
     g.box([s*(.109+i*.128),.137,2.133],.018,.142,.338,carbon,2);
   }
   g.pipe([p(.034,.12,.048),p(.52,.137,.053),p(.59,.104,.055),p(.946,.105,.054),[s*.996,.127,1.81]],.013,carbon,2);
 }
 g.box([0,.463,2.227],.602,.242,.047,plastic,2);
 g.box([0,.463,2.257],.543,.187,.016,0x71787e,3);
 g.quad([-.258,.381,2.269],[.258,.381,2.269],[.258,.548,2.269],[-.258,.548,2.269],0xffffff,8);
 for(const s of sgn){
   g.tube([s*.236,.468,2.27],[s*.236,.468,2.279],.008,metal,3,6,.008,true);
   g.box([s*.211,.565,2.236],.058,.009,.023,[.45,.56,.63],10);
   g.pipe([[0,.654,2.197],[s*.055,.705,2.197],[s*.083,.715,2.197],[0,.748,2.197]],.008,0xc8d3d8,3,6);
   g.tube([s*.043,.70,2.2],[0,.73,2.2],.005,white,10,5);
 }
 // Cantilevered carbon aerofoil with twin swan-neck supports.
 for(const s of sgn){
   for(const dx of [-.02,.02]){
     g.quad([s*.497+dx,.848,1.814],[s*.497+dx,.854,2.031],[s*.497+dx,1.063,2.148],[s*.497+dx,1.05,2.066],carbon,2);
     g.quad([s*.497+dx,1.05,2.066],[s*.497+dx,1.063,2.148],[s*.497+dx,1.089,1.936],[s*.497+dx,1.036,1.87],carbon,2);
   }
   g.box([s*.497,.876,1.944],.075,.062,.235,carbon,2);
 }
 g.grid(44,14,(u,v)=>{
   const a=TAU*v,t=Math.abs(u*2.-1.);
   return [(u*2-1)*1.004,1.043+.024*Math.sin(a)+.034*t**3+.034*Math.cos(a),2.069+.17*Math.cos(a)-.051*t*t];
 },carbon,2);
 for(const s of sgn){
   g.quad([s*1.004,.981,1.821],[s*1.004,1.022,2.127],[s*1.004,1.164,2.161],[s*1.004,1.107,1.912],0x22292e,2);
   g.tube([s*1.004,1.164,2.161],[s*1.004,1.107,1.912],.006,0xff572d,1,4);
 }
 g.box([0,1.077,2.238],.425,.009,.019,[5.6,.036,.023],6);
}
function nose(g,glow){
 // Join the painted fascia to the same shoulder spline as the wings. The
 // grille, louvres and splitter then follow this curved surface in depth.
 const station=-2.21;
 const lower=.119,waist=.425;
 const profiles=[
   [.09,.122],[.143,.126],[.181,.119],[.252,.103],
   [.323,.111],[.364,.124],[.401,.118],[.425,.103],
 ];
 const cheek=(x,y,d=0)=>{
   const width=sideX(station,y);
   const r=Math.min(1,Math.abs(x)/width);
   return [x,y,station-spline(profiles,y,1)*(1.-r**4.17)-d];
 };
 const arc=(make,r,c,k=2,n=28,res=5)=>g.pipe(Array.from({length:n+1},(_,j)=>make(j/n)),r,c,k,res);
 g.grid(80,19,(u,v)=>{
   const y=lerp(lower,waist,v);
   return cheek((u*2-1)*sideX(station,y),y);
 },pearl,1);
 for(const side of sgn){
   const front=(x,y,d=0)=>cheek(side*x,y,d);
   const lip=(u,v)=>{
     const a=front(sideX(station,waist)*u,waist);
     const y=deck(station,u);
     const b=[side*sideX(station,deck(station,1))*u,y,station];
     const c=mix3(a,b,v);
     c[1]+=.018*Math.sin(Math.PI*v)*(1.-u**7);
     c[2]-=.017*Math.sin(Math.PI*v)*(1.-u**5);
     return c;
   };
   g.grid(48,10,lip,pearl,1);
   arc(t=>add(lip(t*.84,.941),[0,.002,-.001]),.0036,0x17232c,0,34);
   // Lower carbon lip and body-coloured sill with an outboard end plate.
   const splitter=(u,v)=>{
     let point=front(u*.871,.106+.033*v,.051);
     point[2]+=.128*u**10;
     return point;
   };
   g.grid(45,1,splitter,carbon,2);
   arc(t=>splitter(.99*t,.61),.004,0x929999,3);
   arc(t=>splitter(.688+.292*t,.73),.0053,0xff592d,1,15);
   g.grid(42,1,(u,v)=>mix3(splitter(u,.99),[side*u*.875,.129,-1.82],v),carbon,2);
   g.quad([side*.87,.114,-2.138],[side*.87,.127,-1.8],[side*.87,.163,-1.862],[side*.87,.183,-2.212],carbon,2);
   const inlet=(u,v,d=0)=>{
     const x=lerp(.554+.071*(1.-v),.789-.016*v,u);
     const y=lerp(.144+.013*u,.355-.042*u,v);
     return front(x,y,d);
   };
   g.grid(12,8,(u,v)=>inlet(u,v,.014),dark,12);
   for(let n=0;n<4;n++){
      const row=.117+.218*n;
      g.grid(8,1,(u,v)=>inlet(u,row+.072*v,.021+.019*(1.-v)),0x33373d,2);
      arc(t=>inlet(t,row,.041),.0029,0x747577,3,9);
   }
   arc(t=>inlet(0,t,.023),.011,plastic,2,10);
   arc(t=>inlet(t,1,.024),.007,metal,3,10);
   // Smoked, wraparound lamp unit, a continuous bent DRL and three optical
   // projectors set into a machined bezel. Upward faces continue onto the hood.
   const lampStart=g.kind.length;
   const head=(u,v,lift=0)=>{
      const x=.427+.349*u+.072*v;
      const z=-2.194+.125*u+.241*v;
      const y=deck(z,clamp(x/(W(z)-.017)))+.012;
      const start=front(.406+.343*u,.394+.011*u,.017);
      const outer=add([side*x,y,z],[0,lift,0]);
      const blend=smooth(.0,.387,v);
      const p=mix3(start,outer,blend);
      p[2]-=.042*Math.sin(blend*Math.PI)+lift*(1.-blend);
      p[1]+=.015*Math.sin(blend*Math.PI);
      return p;
   };
   g.grid(28,22,(u,v)=>head(u,v),0x15232e,4);
   arc(t=>head(t,0,.004),.0068,0x333d42,2);
   arc(t=>head(.998,t,.004),.0067,0x202429,2,21);
   arc(t=>head(t,.968,.008),.005,0x1f262b,2);
   g.grid(32,2,(u,v)=>head(u,.075+.021*u+.041*v+.142*u**4,.012),[2.72,4.16,5.69],7);
   g.grid(20,2,(u,v)=>head(u*.79,.035+.025*v,.014),[1.16,1.89,2.94],7);
   for(let j=0;j<3;j++){
      const c=head(.149+j*.29,.416,.008);
      const dir=unit([side*(.08+j*.128),.57,-1]);
      const at=(d)=>add(c,mul(dir,d));
      g.tube(at(-.023),at(.023),.048,plastic,2,16,.046,true);
      g.tube(at(.022),at(.028),.044,0xaab7c3,3,16,.042,true);
      g.tube(at(.026),at(.031),.037,0x192634,4,16,.036,true);
      g.tube(at(.031),at(.043),.032,white,7,18,.026,true);
   }
   arc(t=>head(.949,.327+t*.406,.011),.0076,[1.52,.443,.069],10,10);
   // Bit 4 tags forward-facing lenses. Keep the underlying bonnet in the
   // cockpit view so the backs of the projectors never show above its lip.
   for(let i=lampStart;i<g.kind.length;i++)g.kind[i]+=16;
   glow.push([head(.453,.394,.108),1.62,[.49,.825,1.097]]);
 }
 const mouth=(u,v,d=0)=>{
   const f=u*2.-1.;
   const w=.601-.103*v-.017*(1.-smooth(.0,.21,v))-.019*smooth(.87,1.,v);
   const y=lerp(.139+.01*f*f,.364-.013*f*f,v);
   return cheek(w*f,y,d);
 };
 g.grid(58,9,(u,v)=>mouth(u,v,.023),0x424850,12);
 for(let j=0;j<7;j++){
    const q=.083+.136*j;
    arc(t=>mouth(t,q,.028),.0074,0x222528,2);
    arc(t=>mouth(t,q+.024,.033),.002,0x697174,3);
 }
 for(let s=0;s<=1;s++){
    arc(t=>mouth(s,t,.034),.011,0x363b40,3,15);
    arc(t=>mouth(t,s,.034),.007,carbon);
 }
 // An inset plate, its two fixings and the diamond badge on the nose.
 g.box([0,.245,-2.373],.468,.168,.028,0x111518,2);
 g.quad([.216,.179,-2.389],[-.216,.179,-2.389],[-.216,.312,-2.389],[.216,.312,-2.389],0xffffff,8);
 for(const side of sgn){
   g.tube([.197*side,.249,-2.387],[.197*side,.249,-2.394],.006,metal,3,7,.006,true);
   g.pipe([[0,.38,.018],[.047,.422,.022],[.063,.43,.02],[0,.457,.014]].map(([x,y,d])=>cheek(x*side,y,d)),.006,0xbabfc4,3,6);
 }
}
// Both levels derive from the same splines. Sample the smaller body more
// sparsely while retaining trim endpoints, panel boundaries and material IDs.
// The ghost reuses this geometry for both its depth pass and its tinted shell.
class Compact extends Batch{
  grid(nx,ny,fn,c,k=0){
    const count=n=>n<=4?n:n<16?Math.ceil(n/2):Math.max(7,Math.ceil(n*.34));
    return super.grid(count(nx),count(ny),
      (u,v)=>fn(u,v,Math.round(nx*u),Math.round(ny*v)),c,k);
  }
  tube(a,b,r,c,k=0,n=6,end=r,caps=false){
    if(r<.0035)return;
    return super.tube(a,b,r,c,k,Math.max(3,Math.ceil(n*.45)),end,caps);
  }
  pipe(points,r,c,k=0,n=6){
    const stride=points.length>24?3:points.length>13?2:1;
    const short=points.filter((v,i)=>i%stride===0||i===points.length-1);
    super.pipe(short,r,c,k,n);
  }
}
function wheel(g,side){
  const ring=[[.041,-.152],[.306,-.15],[.326,-.142],[.337,-.12],[.343,-.085],[.345,.095],[.341,.127],[.334,.146],[.317,.156],[.286,.161],[.257,.155],[.248,.143]];
  const end=(r,x,theta)=>[x*side,Math.sin(theta)*r,Math.cos(theta)*r];
  g.grid(54,ring.length-1,(u,v,i,j)=>end(...ring[j],u*TAU),0x28282b,9);
  for(const [r,x0,x1,c,k] of [[.253,.118,.16,0x807b73,3],[.239,.113,.157,0x383c40,3],[.208,.086,.105,0x737980,3],[.064,.112,.178,0x3c3938,3],[.039,.147,.183,0x181c23,2]]){
    g.tube([side*x0,0,0],[side*x1,0,0],r,c,k,40,r,r<.226);
  }
  for(const r of [.239,.248,.307]){
    g.grid(64,1,(u,v)=>end(r+.003*v,r>.285?.160:.164,u*TAU),r>.285?0x464a4c:0xb7bec3,r>.285?2:3);
  }
  if(!(g instanceof Compact))for(let i=0;i<17;i++){
    const theta=TAU*i/17;
    for(const [r,k] of [[.168,theta],[.187,theta+.10]]){
       g.tube(end(r,.105,k),end(r,.107,k),.005,0x24262a,2,5,.005,true);
    }
  }
  for(let j=0;j<10;j++){
    const a=j*TAU/10;
    for(let delta of [-1,1]){
      const b=a+delta*.175;
      g.quad(end(.047,.178,a-.16),end(.049,.178,a+.16),end(.247,.153,b+.041),end(.247,.153,b-.041),0x989286,3);
      g.tube(end(.094,.151,a),end(.242,.136,b),.009,carbon,3,4);
    }
    if(j%2===0)g.tube(end(.048,.16,a),end(.048,.185,a),.008,metal,3,6,.008,true);
  }
  return g.geometry();
}
function plate(){
 const el=document.createElement('canvas');el.width=768;el.height=248;
 const d=el.getContext('2d');d.fillStyle='#10151a';d.fillRect(0,0,768,248);
 d.textAlign='center';d.fillStyle='#e5ebf0';d.font='bold 146px Arial';d.fillText('KA   7 1 8',384,200);
 d.font='bold 36px Arial';d.fillStyle='#f7a44a';d.fillText('K U R O S E    •    2 1',384,54);
 const m=new T.CanvasTexture(el);m.anisotropy=4;return m;
}
export function createCar(ctx){
 const root=new T.Group();
 ctx.scene.add(root);ctx.U.decals.value=plate();
 const lights=[],wheels=[],parts=[];
 function body(g,lampList=[]){
    bodywork(g);cabin(g);rear(g,lampList);nose(g,lampList);
    return g.geometry();
 }
 function part(full,compact){
   const m=new T.Mesh(full,ctx.materials.vehicle);
   m.userData={full,compact};
   root.add(m);parts.push(m);return m;
 }
 const shell=part(body(new Batch(),lights),body(new Compact()));
 for(const side of sgn){
   const full=wheel(new Batch(),side),compact=wheel(new Compact(),side);
   for(const z of axle){
     const m=part(full,compact);
     m.position.set(.842*side,wheelY,z);
     wheels.push(m);
   }
 }
 const halos=glints(lights,root);
 root.traverse(o=>o.layers.set(3));
 function detail(level){
   for(const m of parts)m.geometry=level<2?m.userData.compact:m.userData.full;
 }
 root.userData={shell,wheels,halos,detail};
 return root;
}
