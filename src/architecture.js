// Upright local frames for buildings. Positive z goes into the building.
// Their foundations cut into the sloping lots instead of following road camber.
import {X,Y,Z,add,sub,mul,unit,cross} from './geometry.js';
import {road,at} from './track.js';
import {sign} from './signs.js';
import {dull,steel,asphalt} from './site.js';
export class Building {
 constructor(site,origin,heading){
   this.g=site.g;
   this.site=site;
   this.O=origin;this.heading=heading;
   this.X=[Math.cos(heading),0,Math.sin(heading)];
   this.Z=[Math.sin(heading),0,-Math.cos(heading)];
 }
 child(x,y,z,angle=0){
    return new Building(this.site,this.point(x,y,z),this.heading+angle);
 }

 // Project each small fixture onto the actual banked terrace. Its local axes
 // use the grade measured under the footprint, independent of the level garage.
 fitGround(station,height=.06){
    const survey=p=>{
      let s=station,x=0,t;
      for(let i=0;i<5;i++){
         t=road(s);
         const dx=p[0]-t.x,dz=p[2]-t.z;
         x=dx*t.cos+dz*t.sin;
         const offset=(dx*t.sin-dz*t.cos)/Math.max(.29,1.-t.k*x);
         if(Math.abs(offset)<.0001)break;
         s+=offset;
      }
      return t.y+t.bank*x+height;
    };
    this.O[1]=survey(this.O);
    for(const axis of [this.X,this.Z]){
       axis[1]=(survey(add(this.O,axis))-survey(sub(this.O,axis)))*.5;
    }
    return this;
 }
 shade(x,z,w,d,intensity=.75,y=.023){
    const pt=(u,v)=>this.point(x+u*w*.5,y,z+v*d*.5);
    this.site.contact.quad(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),0xffffff,intensity);
 }
 point(x=0,y=0,z=0){
   return add(this.O,add(add(mul(this.X,x),mul(this.Z,z)),[0,y,0]));
 }
 box(x,y,z,w,h,d,c,k=0){
   this.g.box(this.point(x,y,z),w,h,d,c,k,this.X,Y,this.Z);
 }
 quad(a,b,c,d,color,k=0,u=1,v=1){
   this.g.quad(...[a,b,c,d].map(p=>this.point(...p)),color,k,0,0,u,v);
 }
 face(x,y,z,w,h,c,k=0,u=w,v=h){
   this.quad([x-w*.5,y-h*.5,z],[x+w*.5,y-h*.5,z],[x+w*.5,y+h*.5,z],[x-w*.5,y+h*.5,z],c,k,u,v);
 }
 rod(a,b,r,c=steel,k=2,n=7,r2=r,caps=false){
    this.g.tube(this.point(...a),this.point(...b),r,c,k,n,r2,caps);
 }
 board(x,y,z,w,h,id,lit=true){
   this.box(x,y,z+.054,w+.079,h+.081,.1,dull,2);
   sign(this.g,(u,v)=>this.point(x+u*w,y+v*h,z-.006),id,lit);
 }
 halo(x,y,z,radius,color){
   this.site.halo(this.point(x,y,z),radius,color);
 }
 lamp(s,x,y,z,k){
   this.site.lights.push({s,p:this.point(x,y,z),k});
 }
}
export function roadside(site,s,side,offset=10,height=.12,tilt=0){
 const t=road(s);
 const origin=at(s,offset*side,height);
 return new Building(site,origin,t.h+side*(Math.PI*.5-tilt));
}
export function terrace(site,a,b,side,depth=18,height=.06){
 const near=5.49*side,far=depth*side;
 site.ribbon(a,b,[near,-.3],[near,height],0x858989,10,1.5);
 site.ribbon(a,b,[near,height],[far,height],0x40474b,19,1.5);
 site.ribbon(a,b,[far,height],[far,-17],0x545958,10,1.5);
 site.ribbon(a,b,[near+.07*side,height+.01],[near+.34*side,height+.01],0x9e9c92,10,1.5);
 for(const s of [a,b]){
   const nearFoot=at(s,near,-13),farFoot=at(s,far,-13);
   site.g.quad(nearFoot,farFoot,at(s,far,height),at(s,near,height),0x555c5e,10,0,0,depth-5.49,13);
 }
}
export function vendingMachine(g,x,z,tint=0xd63628){
 g.box(x,.105,z,1.18,.13,.77,asphalt);
 g.box(x,1.008,z,1.13,1.76,.707,tint,2);
 g.box(x,1.46,z-.362,1.021,.75,.044,[1.02,1.29,1.42],7);
 const cans=[0x287cbb,0xe53418,0x5ca57b,0xe1a541,0x384864,0xc94e26];
 for(let j=0;j<3;j++){
    g.box(x,1.14+j*.244,z-.402,1.014,.048,.047,0x676d72,2);
    for(let i=0;i<7;i++){
       const px=x-.421+i*.14;
       g.face(px,1.256+j*.244,z-.391,.074,.142,cans[(i+j*3)%6],7);
       g.face(px,1.134+j*.244,z-.428,.048,.02,[.2,.71,1.36],7);
    }
 }
 g.box(x+.307,.843,z-.378,.31,.36,.054,0x303639);
 g.box(x+.308,.91,z-.414,.249,.057,.038,[.33,1.97,.82],7);
 g.box(x,.413,z-.38,.783,.194,.05,0x151c20);
 g.halo(x,1.402,z-.449,1.87,[.345,.58,.81]);
}
export function cableLine(site,s0,s1,side,offset=6.428,count=6){
 const posts=[];
 for(let i=0;i<count;i++){
   const s=s0+(s1-s0)*i/(count-1),x=side*offset;
   const top=9.27+.13*Math.sin(i*5);
   site.pole(s,x,top,.149,0x4a4441,4,-.8,.086);
   site.box(s,x,top-.31,2.2,.115,.127,0x473d31,2);
   site.box(s,x,top-1.47,1.2,.087,.176,dull,2);
   site.box(s,x,5.16,.37,.58,.36,steel,2);
   if(i%3===1){
     site.pole(s,x-.42*side,top-1.34,.31,0x86949e,3,top-2.42,.31);
     site.box(s,x-.42*side,top-1.34,.66,.08,.65,steel);
   }
   const row=[];
   for(const r of [-.91,-.47,.47,.91]){
     site.pole(s,x+r,top-.05,.063,0xaaa99a,3,top-.292);
     row.push(at(s,x+r,top-.034));
   }
   for(const r of [-.19,.19])row.push(at(s,x+r,top-1.51));
   if(posts.length){
     const last=posts.at(-1);
     for(let k=0;k<row.length;k++){
       const path=Array.from({length:11},(_,j)=>{
          const f=j/10;
          return add(add(mul(last[k],1-f),mul(row[k],f)),[.14*Math.sin(f*Math.PI),-(k<4?.548:1.343)*Math.sin(f*Math.PI),0]);
       });
       site.g.pipe(path,k<4?.015:.027,0x181b1c,0,4);
     }
   }
   posts.push(row);
 }
}
