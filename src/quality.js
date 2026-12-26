// Pixel budgets are resolution-independent. A portrait presentation can spend
// the same fill rate as landscape. Manual levels never change during a trial.
export const budgets=[672*378,1120*630,1920*1080,2560*1440];
const steps=[
  [0,448*252],[0,budgets[0]],
  [1,864*486],[1,budgets[1]],
  [2,1344*756],[2,1568*882],[2,budgets[2]],
];
export class AutoQuality{
 constructor(touch){
    this.index=touch?2:5;
    this.recoverAt=0;this.age=0;this.slowCount=0;this.resets=0;
    this.reset();
 }
 get detail(){return steps[this.index][0];}
 get budget(){return steps[this.index][1];}
 reset(){
    this.average=1/60;this.valid=0;this.steady=0;
    this.slowCount=0;this.fast=0;
 }
 change(next){
    if(next===this.index)return false;
    // If a recent upgrade failed, wait longer before trying it again.
    if(this.age<this.recoverAt+3&&next<this.index)this.resets=Math.min(4,this.resets+1);
    this.recoverAt=this.age+(next<this.index?8+4*this.resets:3.5);
    this.index=next;this.reset();return true;
 }
 observe(dt){
   if(!Number.isFinite(dt)||dt<=0)return false;
   const elapsed=Math.min(.16,dt);
   this.age+=elapsed;this.steady+=elapsed;
   this.slowCount=dt>.079?this.slowCount+1:0;
   // A single shader compilation, resize, or tab switch is not a reliable
   // measure of the device. Sustained severe stalls get a rapid fallback.
   if(this.slowCount>=3&&this.index>0){
     return this.change(dt>.18?0:Math.max(0,this.index-2));
   }
   if(this.steady<.63||dt>.23)return false;
   this.average+=(Math.min(dt,.08)-this.average)*.082;
   this.valid++;
   if(this.index>0&&this.valid>=24&&this.average>.028){
     return this.change(this.index-1);
   }
   this.fast=this.average<.019?this.fast+elapsed:0;
   if(this.index<steps.length-1&&this.fast>4.2&&this.age>=this.recoverAt){
      return this.change(this.index+1);
   }
   return false;
 }
}
