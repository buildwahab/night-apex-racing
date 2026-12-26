import {END,RADIUS} from './track.js';
import {SPLITS} from './sim.js';
export const bestKey='night-apex.1.kurose';
export const settingsKey='night-apex.1.settings';
export const defaults=Object.freeze({quality:0,ghost:true,sound:true,camera:0,motion:true,assist:true});
export function read(key,storage){
  try{return JSON.parse((storage??localStorage).getItem(key));}catch{return null;}
}
export function persist(key,data,storage){
  try{(storage??localStorage).setItem(key,JSON.stringify(data));return true;}catch{return false;}
}
export function preferencesFrom(value){
  const prefs={...defaults};
  if(value&&typeof value==='object'){
     if(Number.isInteger(value.quality)&&value.quality>=0&&value.quality<=4)prefs.quality=value.quality;
     if(value.camera===0||value.camera===1)prefs.camera=value.camera;
     for(const name of ['ghost','sound','motion','assist'])if(typeof value[name]==='boolean')prefs[name]=value[name];
  }
  return prefs;
}
// The local ghost is user-owned and may come from an older session. Reject a
// broken record as a unit so a malformed sample cannot corrupt live matrices.
export function validatedRun(value){
  if(!value||typeof value!=='object')return null;
  const {time,splits,tape}=value;
  if(!Number.isFinite(time)||time<END/59||!Array.isArray(tape)||tape.length<3)return null;
  if(!Array.isArray(splits)||splits.length!==SPLITS.length||splits.at(-1)!==time)return null;
  if(!splits.every((s,i)=>Number.isFinite(s)&&s>(splits[i-1]||0)))return null;
  let t=0,s=0;
  for(const row of tape){
     if(!Array.isArray(row)||![5,12,14].includes(row.length)||!row.every(Number.isSafeInteger))return null;
     if(row.length!==tape[0].length)return null;
     if(row.length>=12){
        const [travel,steer,brake,hand,slip,gear,rpm,gas=0,impact=0]=row.slice(5);
        if(gas<0||gas>100||Math.abs(impact)>100)return null;
        if(travel<0||Math.abs(steer)>100||brake<0||brake>100||hand<0||hand>100
         ||Math.abs(slip)>461||gear<1||gear>6||rpm<100||rpm>860)return null;
     }
     const [ms,cm,x,angle,speed]=row;
     if(ms<t||cm<s||cm>END*100||Math.abs(x)>RADIUS*100||Math.abs(angle)>31417||speed<0||speed>5900)return null;
     t=ms;s=cm;
  }
  if(tape[0][0]!==0||tape[0][1]!==0||t!==Math.round(time*1000)||s!==END*100)return null;
  return {time,splits,tape};
}
