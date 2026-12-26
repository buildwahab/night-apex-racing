import {road,point,at} from './track.js';
import {Batch,add,mul,sub,unit,mix3,Y} from './geometry.js';
import {glints} from './lights.js';
import {smooth,lerp} from './math.js';
export const bridgeFactor=s=>smooth(496,519,s)*smooth(691,667,s);
const sides=[-1,1],oxide=0xc5351a,fire=0xf95e27,rust=0x922718;
const iron=0x3a4247,cast=0x6d7479,alloy=0xd2d5ce;
const profile=[[-.81,-1],[.81,-1],[1,-.81],[1,.81],[.81,1],[-.81,1],[-1,.81],[-1,-.81],[-.81,-1]];
export function makeBridge(scene,materials,lanterns){
  const g=new Batch(),d=new Batch(),lights=[];
  // Towers stay plumb even though the deck is banked and descends at 9%.
  function beam(s,x,y,w,h,depth,c,k=2,along=0,batch=g){
    const t=road(s),p=point(t,x,y,along);
    p[1]-=t.g*along;
    batch.box(p,w,h,depth,c,k,[t.cos,0,t.sin],Y,[-t.sin,0,t.cos]);
  }
  function tower(s,side){
    const t=road(s),u=6.63*side,root=point(t,u);
    const center=h=>side*lerp(6.63,4.25,h/43.4);
    const width=h=>lerp(1.094,.695,h/43.4);
    const depth=h=>lerp(1.39,.868,h/43.4);
    const node=(x,h,w)=>{
       const p=point(t,center(h)+x,h,w);
       p[1]=root[1]+h;
       return p;
    };
    const skin=(x,h,w,r=0)=>node(x*(width(h)+r),h,w*(depth(h)+r));
    function sleeve(lo,hi,r,c,k=2,batch=g){
      for(let i=0;i<8;i++){
        const [x,y]=profile[i],[X,Y]=profile[i+1];
        batch.quad(skin(x,lo,y,r),skin(X,lo,Y,r),skin(X,hi,Y,r),skin(x,hi,y,r),
          i%2&&k===21?oxide:c,k,0,lo,Math.hypot(x-X,y-Y),hi);
      }
    }
    g.tube(node(0,-79,0),node(0,-.6,0),2.53,0x828481,4,8,1.60);
    beam(s,u,.19,2.45,1.74,3.76,0x898d89,4);
    sleeve(.88,43.4,0,fire,21);
    sleeve(1.0,1.23,.149,iron);
    sleeve(1.23,1.57,.121,alloy);
    sleeve(1.57,1.68,.124,iron);
    sleeve(1.69,2.47,.061,oxide);
    for(const h of [2.47,6.95,11.43,14.61,19.8,25.0,30.2,35.4,40.6,43.28]){
       sleeve(h-.072,h+.072,.044,rust,2,d);
       sleeve(h-.031,h+.039,.066,fire,2,d);
    }
    // Gusset plates at the four corners, with round-head bolts on their flanges.
    for(const i of sides)for(const sign of sides){
       const fin=(h,x)=>skin(i*x,h,sign,.064);
       d.quad(fin(1.01,1),fin(1.01,.446),fin(3.62,.645),fin(3.62,.852),rust,2);
       for(let n=0;n<7;n++){
          const p=fin(1.28+n*.346,.737);
          d.tube(p,add(p,mul([t.sin,0,-t.cos],sign*.064)),.049,0xc96447,2,6,.042,true);
       }
       d.tube(fin(2.48,.83),fin(43.4,.83),.067,oxide,2,5,.036);
    }
    for(const sign of sides){
       // Duplicate the fixtures on the reverse face for mirrors and replays.
       const h=2.024,x=center(h),front=depth(h)+.135;
       beam(s,x,h,.843,.568,.167,iron,2,sign*front,d);
       for(let i=-1;i<=1;i++){
          beam(s,x+i*.245,h,.175,.372,.071,[3.6,.937,.092],7,sign*(front+.119),d);
       }
       lights.push([node(0,h,sign*(front+.223)),3.9,[1.884,.529,.084]]);
       const target=node(-side*.46,10.97,sign*(depth(11)+.267));
       lights.push([target,6.9,[1.79,.27,.043]]);
       const fixture=skin(-.4*side,10.89,sign, .131);
       d.tube(fixture,add(fixture,[0,.186,0]),.247,cast,2,7,.303,true);
    }
    beam(s,center(43.41),43.53,1.52,.24,1.96,oxide);
    beam(s,center(43.41),43.83,.57,.351,.593,[6.,.026,.013],7);
    lights.push([node(0,44.11,0),10.81,[5.4,.025,.01]]);
  }
  function portal(s,h,w){
    beam(s,0,h,w,1.37,1.69,oxide,21);
    for(const sign of sides){
       beam(s,0,h+sign*.665,w+.15,.139,1.991,fire);
       beam(s,0,h+sign*.426,w,.082,1.758,0xa63421);
       for(const j of sides){
          const base=at(s,sign*(w*.48),h-3.21,j*.597);
          const tip=at(s,sign*(w*.236),h-.59,j*.597);
          g.tube(base,tip,.345,oxide,2,4,.29);
       }
       if(h<20){
         const p=at(s,sign*3.274,h-.903,-.16);
         beam(s,sign*3.274,h-.811,.921,.184,.595,iron);
         beam(s,sign*3.274,h-.923,.711,.079,.452,[4.94,8.72,10.82],7);
         lights.push([p,6.07,[.412,.673,.74]]);
         lanterns.push({s,p,k:-.65});
       }
    }
    for(let i=-4;i<=4;i++){
       beam(s,i*w/10,h,.094,1.36,1.867,rust,2,0,d);
    }
  }
  function stay(s,towerIndex,side,sign,k){
    const station=s+4.57*k*sign;
    // The outside stays clear the apex of the second bend on cantilevers.
    const outset=towerIndex===1&&side===1&&sign===1?Math.max(0,k-6)*.264:0;
    const x=6.20+outset;
    const src=at(station,x*side,.08),dst=at(s,side*(4.25+.084*(10-k)),29+k*1.35);
    const along=unit(sub(dst,src)),p=m=>add(src,mul(along,m));
    beam(station,(x+5.74)*side*.5,-.243,x-5.74+.523,.58,.862,iron);
    beam(station,x*side,.056,.577,.18,.627,oxide);
    g.tube(at(station,5.53*side,-1.039),at(station,x*side,-.242),.107,iron,2,5);
    // Parallel-strand stay, ferrule, damper and splayed anchorage.
    g.tube(p(3.72),dst,.077,alloy,2,6);
    g.tube(src,p(3.89),.143,fire,2,7,.109);
    d.tube(p(.087),p(.407),.255,iron,2,8,.197);
    d.tube(p(.384),p(.549),.223,cast,3,8,.211);
    d.tube(p(.491),p(1.31),.186,rust,2,7,.15);
    for(const [a,b,r,c] of [[1.28,1.40,.181,cast],[1.41,1.51,.156,iron],[3.71,3.84,.143,iron],[3.84,3.98,.151,alloy]]){
       d.tube(p(a),p(b),r,c,2,7);
    }
    const base=p(1.62);
    d.tube(base,p(1.765),.136,[2.82,.888,.204],7,7);
    lights.push([add(base,[-.15*side*road(station).cos,.076,-.15*side*road(station).sin]),1.62,[.854,.23,.052]]);
    d.tube(mix3(src,dst,.936),dst,.155,oxide,2,6,.234);
  }
  for(const [i,s] of [543,642].entries()){
    for(const side of sides){
       tower(s,side);
       for(const sign of sides)for(let k=1;k<=10;k++)stay(s,i,side,sign,k);
    }
    portal(s,13,12.06);
    portal(s,39,8.92);
    beam(s,0,-2.8,16,3.5,3.8,iron);
  }
  for(const j of sides){
    g.grid(1,98,(u,v)=>at(495+197*v,j*6.06,-1.55+u*1.56),cast);
    g.grid(1,98,(u,v)=>at(495+197*v,j*6.073,-.46+u*.22),fire);
    g.grid(1,98,(u,v)=>at(495+197*v,j*(5.16+u*.9),-.02),iron);
    g.grid(1,98,(u,v)=>at(495+197*v,j*(4.61+u*1.45),-1.55),iron);
    for(let i=500;i<690;i+=9){
       const p=at(i,j*6.12,-.33);
       lights.push([p,1.74,[.95,.57,.16]]);beam(i,j*6.12,-.33,.25,.23,.6,[3.3,1.6,.36],7);
    }
  }
  g.mesh(materials.scenery,scene).name='Kurose Bridge';
  const detail=d.mesh(materials.scenery,scene);
  detail.name='Stay hardware';
  glints(lights,scene);
  return {update(s,quality){detail.visible=s>(quality?323:425)&&s<791;}};
}
