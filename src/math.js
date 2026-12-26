export const TAU=2*Math.PI, DEG=Math.PI/180;
export const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(x,max));
export const lerp=(a,b,f)=>a+f*(b-a);
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export function smooth(a,b,x){ const t=clamp((x-a)/(b-a));return t*t*(3-2*t); }
export const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function random(seed) {
  return function(){
    seed|=0; seed=seed+0x6D2B79F5|0;
    let t=Math.imul(seed^seed>>>15,1|seed);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}
export function hash(x) {
  x = Math.imul(x^(x>>>16),0x7feb352d);
  x = Math.imul(x^(x>>>15),0x846ca68b);
  return ((x^(x>>>16))>>>0)/4294967296;
}
export function noise(x){
  const j=Math.floor(x);
  return lerp(hash(j),hash(j+1),smooth(0,1,x-j));
}
export function fractal(x,n=5){
  let y=0,a=.5;
  for(let i=0;i<n;i++){y+=a*noise(x); a*=.5; x=2.01*x+523.39;}
  return y;
}
export function curve(knots,x){
  if(x<=knots[0][0])return knots[0][1];
  for(let i=1;i<knots.length;i++)if(knots[i][0]>x){
    const [x0,y0]=knots[i-1],[x1,y1]=knots[i];return lerp(y0,y1,smooth(x0,x1,x));
  }
  return knots.at(-1)[1];
}
