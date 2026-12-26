import atlas from './maps/signs.json' with {type:'json'};
export function sign(g,fn,i,emissive=false){
 const [l,b,r,t]=atlas[i];
 g.quad(fn(-.5,-.5),fn(.5,-.5),fn(.5,.5),fn(-.5,.5),0xffffff,emissive?11:9,l,b,r,t);
}
