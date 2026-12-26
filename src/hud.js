import {road,point,END} from './track.js';
import {pace,clock,delta} from './sim.js';
import {clamp} from './math.js';
export const $=id=>document.getElementById(id);
// Keep the live instruments' text nodes and SVG elements attached. At 120 Hz
// most labels repeat for dozens of frames while the fraction of a second ticks.
const text=(el,value)=>{
  const node=el.firstChild;
  if(!node)el.textContent=value;
  else if(node.data!==value)node.data=value;
};
const put=(id,value)=>text($(id),value);
const attr=(el,name,value)=>{if(el.getAttribute(name)!==value)el.setAttribute(name,value);};
let mapS,mapU;
function ribbon(a,opponent){
 const t=road(a.s);
 const path=(from,to,step)=>{
   let d='';
   for(let i=from;i<=to;i+=step){
     const p=road(a.s+i),dx=p.x-t.x,dz=p.z-t.z;
     const x=95+(dx*t.cos+dz*t.sin-a.u)*.756;
     const y=130+(dz*t.cos-dx*t.sin)*.756;
     d+=(i===from?'M':'L')+x.toFixed(1)+' '+y.toFixed(1);
   }
   return d;
 };
 if(mapS!==a.s||mapU!==a.u){
   $('mapLine').setAttribute('d',path(0,Math.min(218,END-a.s),3));
   $('mapPast').setAttribute('d',path(Math.max(-44,-a.s),0,2));
   mapS=a.s;mapU=a.u;
 }
 const marker=$('mapRival');
 let shown=false;
 if(opponent&&opponent.s-a.s>-43&&opponent.s-a.s<218){
    const g=road(opponent.s);
    const [wx,,wz]=point(g,opponent.u);
    const dx=wx-t.x,dz=wz-t.z;
    const x=(dx*t.cos+dz*t.sin-a.u)*.756;
    const y=(dz*t.cos-dx*t.sin)*.756;
    shown=Math.hypot(x,y)>10&&Math.abs(x)<89&&y> -123&&y<31;
    if(shown)marker.setAttribute('transform','translate('+(95+x).toFixed(1)+' '+(130+y).toFixed(1)+') rotate('+((opponent.yaw-t.h)*180/Math.PI).toFixed(1)+')');
 }
 attr(marker,'visibility',shown?'visible':'hidden');
 attr($('mapCar'),'transform','rotate('+((a.yaw-t.h)*180/Math.PI).toFixed(1)+' 95 130)');
}
function corner(a){
 const p=pace(a.s);
 const on=p.distance<4;
 const sign=$('pace');sign.hidden=false;
 const bend=$('arrow');
 const dir=(p.side||1);
 const urgent=p.speed&&a.v*3.6>p.speed+6&&p.distance<Math.max(20,(a.v*a.v-Math.pow(p.speed/3.6,2))/20+a.v*.66);
 const color=urgent?'#ff6540':p.hairpin?'#ffb658':'#f5f6ef';
 sign.style.setProperty('--pace',color);
 $('corner').firstElementChild.style.transform='skewX(9deg) scaleX('+dir+')';
 const path=p.finish?'M8 43V4H39V26H8M18 5V26M29 5V26M8 15H38':
   p.hairpin?'M9 43V19A14 14 0 0 1 37 19V35M26 25L37 36L47 25':
   Math.abs(p.degrees)>55?'M10 43V25Q10 16 20 16H42M30 4L42 16L30 28':'M9 43V32L36 5M17 5H36V24';
 attr(bend,'d',path);
 const [title,info]=$('note').children;
 text(title,p.finish?'FINISH':on?(p.hairpin?'HAIRPIN':'TURN '+String(1+p.i).padStart(2,'0')):Math.round(p.distance/5)*5+' M');
 text(info,p.finish?Math.ceil(p.distance)+' M':(urgent?'BRAKE · ':'')+p.speed+' KM/H');
 info.style.color=urgent?'#ff946a':'';
}
export function updateHUD(a,best,compare,opponent=null){
 const time=clock(a.time);
 const dial=$('clock');
 text(dial,time.slice(0,-4));
 text(dial.firstElementChild,time.slice(-4));
 put('gear',String(a.gear));put('sector','0'+Math.min(3,a.splits.length+1)+' / 03');
 put('bestTime',best?'PB  '+clock(best.time):'TARGET  01:45.000');
 $('bestTime').classList.toggle('rival',!!opponent);
 $('delta').hidden=!compare;
 if(compare){
    const gap=a.time-compare.time;
    put('delta',delta(gap));
    $('delta').style.color=gap>0?'#ff9476':'#7ef3c6';
 }
 const fraction=a.s/END;
 put('fraction',Math.floor(fraction*100)+'%');
 $('progressFill').style.width=(fraction*100).toFixed(2)+'%';
 put('remaining',((END-a.s)*.001).toFixed(2)+' km');
 put('speed',String(Math.round(a.v*3.6)));
 $('rpm').firstElementChild.style.clipPath='inset(0 '+(100-100*clamp(a.rpm/8350)).toFixed(2)+'% 0 0)';
 corner(a);ribbon(a,opponent);
}
export function finishHUD(a,previous){
 const best=!previous||a.time<previous.time;
 put('subTitle',best?'New personal best':'Kurose Pass');
 put('panelTitle',a.time<92?'Gold run':a.time<105?'Silver run':a.time<123?'Bronze run':'Trial complete');
 const row=(key,value)=>'<p>'+key+'<b>'+value+'</b></p>';
 $('results').innerHTML='<h3>'+clock(a.time)+'</h3>'+
   a.splits.map((t,i)=>row('Sector 0'+(i+1),clock(t-(a.splits[i-1]||0)))).join('')+
   row('Top speed',Math.round(a.top*3.6)+' km/h')+row('Rail hits',a.contacts)+
   (previous?row('Previous best',clock(previous.time)):'');
}
