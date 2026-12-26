// Standard Gamepad mapping. The stick dead zone is rescaled, then a mild
// curve leaves room for small corrections without sacrificing full lock.
import {clamp} from './math.js';
export function padInput(pad){
 const raw=Number.isFinite(pad.axes?.[0])?pad.axes[0]:0;
 const throwAmount=clamp((Math.abs(raw)-.125)/.875);
 const stick=Math.sign(raw)*throwAmount*(.6+.4*throwAmount);
 const value=i=>{
    const button=pad.buttons?.[i];
    return Number.isFinite(button?.value)?clamp(button.value):button?.pressed?1:0;
 };
 const held=i=>value(i)>.5;
 const trigger=i=>clamp((value(i)-.045)/.955);
 const dpad=+held(15)- +held(14);
 return {
    steer:dpad||stick,
    gas:trigger(7),brake:trigger(6),slide:held(2),
    buttons:{confirm:held(0),back:held(1),clean:held(2),camera:held(3),retry:held(8),pause:held(9),
             up:held(12),down:held(13),left:held(14),right:held(15)},
 };
}
export function controller(get){
 let present=false,last={},index=null;
 const empty={gas:0,brake:0,steer:0,slide:false};
 return ()=>{
    let pads;
    // Some embed contexts do not grant the gamepad feature. Ignore it.
    try{pads=Array.from(get?.()||[]).filter(p=>p?.connected&&p.mapping==='standard');}
    catch{pads=[];}
    const pad=pads.find(p=>p.index===index)||pads[0];
    if(!pad){
       const lost=present;
       present=false;last={};index=null;
       return {...empty,available:false,lost,press:{}};
    }
    const changed=present&&index!==pad.index;
    present=true;index=pad.index;
    const sample=padInput(pad);
    const press={};
    let active=!!(sample.gas||sample.brake||sample.steer||sample.slide);
    for(const [key,down]of Object.entries(sample.buttons)){
       if(down&&!last[key]){press[key]=true;active=true;}
    }
    last=sample.buttons;
    return {...sample,active,available:true,lost:changed,press};
 };
}
