import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {END,RADIUS} from '../src/track.js';
import {DT,HZ,zero,state,step,record,sample,clock,delta} from '../src/sim.js';
import {driver} from '../tools/driver.mjs';
import {wrapAngle} from '../src/math.js';

function run(policy,limit=180){
 const a=state(),tape=[];
 record(tape,a);
 while(a.time<limit&&!a.finished){
    const prev=a.s;
    step(a,policy(a));record(tape,a);
    assert.ok(a.s>=prev && a.v>=0 && a.v<59 && Math.abs(a.u)<RADIUS-.985);
 }
 return {a,tape};
}
const fast=run(driver);

test('the same pedal and steering input reaches all three timing gates deterministically',()=>{
 const {a,tape}=fast;
 assert.deepEqual(run(driver),fast);
 assert.equal(a.s,END);
 assert.equal(a.contacts,0);
 assert.equal(a.finished,true);
 assert.equal(a.splits.length,3);
 assert.equal(a.splits[2],a.time);
 assert.ok(a.splits[0]<a.splits[1]&&a.splits[1]<a.splits[2]);
 assert.ok(a.time>75&&a.time<100);
 assert.ok(a.time<=a.tick*DT&&a.time>=(a.tick-1)*DT);
 assert.equal(tape.at(-1)[1],END*100);
 const frozen=structuredClone(a);
 step(a,{...zero,gas:1});
 assert.deepEqual(a,frozen);
});
test('unsteered wall riding cannot beat a clean lap',()=>{
 const {a}=run(()=>({...zero,gas:1}));
 assert.ok(a.contacts>5);
 assert.ok(a.finished);
 assert.ok(a.time>fast.a.time*1.25);
});
test('handbrake initiates a recoverable slide and braking comes to rest',()=>{
 const {a}=run(()=>({...zero,gas:1}),2.81);
 const before=a.v;
 for(let i=0;i<.33*HZ;i++)step(a,{...zero,steer:.76,slide:true});
 assert.ok(a.slip>.045 && a.hand>.9 && a.v<before);
 for(let i=0;i<4*HZ;i++)step(a,{...zero,brake:1});
 assert.equal(a.v,0);assert.ok(Math.abs(a.slip)<.001);
 const atRest=a.s;
 for(let i=0;i<HZ;i++)step(a,zero);
 assert.equal(a.s,atRest);
});
test('ghost tape is compact, invertible by distance and interpolates wrap-around',()=>{
 const {tape,a}=fast;
 assert.ok(JSON.stringify(tape).length<80000);
 for(let t=0;t<a.time;t+=.101){
   const slip=sample(tape,t);
   assert.ok(Math.abs(sample(tape,slip.s,1).time-t)<.014);
 }
 const seam=sample([[0,0,0,31300,100],[1000,100,0,-31300,100]],.5);
 assert.ok(Math.abs(wrapAngle(seam.yaw-Math.PI))<1e-6);
 assert.equal(sample([],0),null);
});
test('timing and split displays retain milliseconds at minute boundaries',()=>{
 assert.equal(clock(59.99997),'00:59.999');
 assert.equal(clock(60),'01:00.000');
 assert.equal(clock(105.045),'01:45.045');
 assert.equal(delta(-.004),'−0.004');
 assert.equal(delta(1.37),'+1.370');
});
