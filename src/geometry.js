// Small mesh writer for surveyed strips, lofted parts and repeated road furniture.
// Parametric surfaces share vertices to preserve smooth normals. Units are metres.
import * as T from 'three';
import {TAU} from './math.js';
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit=a=>mul(a,1/(Math.hypot(...a)||1));
export const mix3=(a,b,k)=>add(a,mul(sub(b,a),k));
export const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
const colors=new Map();
export function rgb(c) {
  if(typeof c!=='number')return c;
  if(!colors.has(c)) colors.set(c,new T.Color(c).toArray());
  return colors.get(c);
}
export class Batch{
  constructor(){
    this.p=[];this.uv=[];this.c=[];this.kind=[];this.index=[];
  }
  vertex(p,c=0xffffff,k=0,u=0,v=0){
    const i=this.kind.length;
    this.p.push(...p);this.uv.push(u,v);this.c.push(...rgb(c));this.kind.push(k);
    return i;
  }
  face(i0,i1,i2,i3){
    this.index.push(i0,i1,i2,i0,i2,i3);
  }
  quad(a,b,c,d,color,kind=0,u0=0,v0=0,u1=1,v1=1){
    const i=this.vertex(a,color,kind,u0,v0);
    this.vertex(b,color,kind,u1,v0);this.vertex(c,color,kind,u1,v1);this.vertex(d,color,kind,u0,v1);
    this.face(i,i+1,i+2,i+3);
  }
  tri(a,b,c,color,kind=0){
    const i=this.vertex(a,color,kind);
    this.vertex(b,color,kind,1,0);this.vertex(c,color,kind,0,1);
    this.index.push(i,i+1,i+2);
  }
  grid(nx,ny,fn,color,kind=0){
    const n=nx+1;
    for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/ny;
      const r=fn(u,v,i,j);
      const p=r.p || r;
      const ix=this.vertex(p,r.c??color,r.k??kind,r.u??u,r.v??v);
      if(i&&j)this.face(ix-n-1,ix-n,ix,ix-1);
    }
  }
  box(center,w,h,d,color,kind=0,axis=X,up=Y,back=Z) {
    let a=mul(axis,w/2),b=mul(up,h/2),c=mul(back,d/2);
    for(let j=0;j<3;j++){
      for(let i of [-1,1]){
        const o=add(center,mul(c,i)), left=sub(o,a),right=add(o,a);
        this.quad(sub(left,b),sub(right,b),add(right,b),add(left,b),color,kind);
      }
      [a,b,c]=[b,c,a];
    }
  }
  tube(a,b,r,c,k=0,n=6,end=r,caps=false){
    const dir=unit(sub(b,a));
    const e=unit(cross(dir,Math.abs(dir[1])>.95?X:Y)),f=cross(dir,e);
    let prev;
    for(let i=0;i<=n;i++){
      const t=i*TAU/n,z=add(mul(e,Math.cos(t)),mul(f,Math.sin(t)));
      const pa=add(a,mul(z,r)),pb=add(b,mul(z,end));
      const ix=this.vertex(pa,c,k,i/n,0);this.vertex(pb,c,k,i/n,1);
      if(i){
        this.face(prev,ix,ix+1,prev+1);
        if(caps){this.index.push(prev,ix,this.vertex(a,c,k),prev+1,ix+1,this.vertex(b,c,k));}
      }
      prev=ix;
    }
  }
  pipe(points,r,c,k=0,n=6){
    for(let i=1;i<points.length;i++)this.tube(points[i-1],points[i],r,c,k,n);
  }
  geometry(normals=true) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    g.setAttribute('tone',new T.Float32BufferAttribute(this.c,3));
    g.setAttribute('kind',new T.Float32BufferAttribute(this.kind,1));
    g.setIndex(this.index);
    if(normals)g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
  mesh(material,parent,normals=true){
    const m=new T.Mesh(this.geometry(normals),material);parent?.add(m);return m;
  }
}
