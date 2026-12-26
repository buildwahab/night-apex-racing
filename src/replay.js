import {state,sample} from './sim.js';
import {clamp} from './math.js';

// A viewer reads the same compact tape as the ghost, independently of the
// player's live state. No simulation or personal-best writes occur on seek.
export class Viewer{
 constructor(source,camera,from){
    this.source=source;
    this.camera=camera;
    this.from=from;
    this.duration=source.time;
    this.paused=false;
    this.position=0;
    this.dirty=true;
 }
 seek(at){
    if(!Number.isFinite(at))return;
    this.position=clamp(at,0,this.duration);
    if(this.position===this.duration)this.paused=true;
    this.dirty=true;
 }
 toggle(){
    if(this.position>=this.duration)this.position=0;
    this.paused=!this.paused;this.dirty=true;
 }
 advance(dt){
    if(!this.paused)this.seek(this.position+dt);
 }
 changeCamera(){this.camera=(this.camera+1)%3;this.dirty=true;}
 pose(){
    const p=sample(this.source.tape,this.position);
    const a={...state(),...p};
    a.time=this.position;
    const lateral=Math.min(1,Math.abs(a.lat)/14.3);
    a.slide=clamp(lateral*.38+a.hand*.84)*clamp((a.v-3)/12);
    this.dirty=false;
    return a;
 }
 summary(){
    return {time:this.position,duration:this.duration,paused:this.paused,camera:this.camera,from:this.from};
 }
}
