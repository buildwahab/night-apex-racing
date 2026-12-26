import {test}from 'node:test';
import {strict as assert}from 'node:assert';
import {state,record,step}from '../src/sim.js';
import {Viewer}from '../src/replay.js';
import {showcase}from '../tools/showcase.mjs';
const a=state(),tape=[];
record(tape,a);
while(!a.finished&&a.time<170){
  step(a,showcase(a));record(tape,a);
}
const run={tape,time:a.time,splits:a.splits};
test('review timeline seeks, pauses and loops without mutating the personal best',()=>{
  const frozen=structuredClone(run);
  const viewer=new Viewer(run,0,'setup');
  assert.equal(viewer.pose().s,0);
  viewer.advance(2);assert.ok(viewer.pose().v>8);
  viewer.seek(16.55);const at=viewer.pose();
  assert.ok(at.s>365&&at.s<440);
  viewer.toggle();viewer.advance(2.1);
  assert.equal(viewer.position,16.55);
  viewer.changeCamera();assert.equal(viewer.summary().camera,1);
  viewer.seek(999);assert.equal(viewer.position,run.time);
  assert.ok(viewer.paused);viewer.toggle();
  assert.equal(viewer.position,0);assert.equal(viewer.paused,false);
  viewer.seek(-1);assert.equal(viewer.position,0);
  viewer.seek(NaN);assert.equal(viewer.position,0);
  assert.deepEqual(run,frozen);
});
test('every replay pose has finite instruments, wheel travel and orientation',()=>{
 const viewer=new Viewer(run,0,'finish');
 let last=-1;
 for(let t=0;t<run.time;t+=1/30){
   viewer.seek(t);
   const a=viewer.pose();
   for(const [key,value]of Object.entries(a)){
     if(typeof value==='number')assert.ok(Number.isFinite(value),key);
   }
   assert.ok(a.travel>=last);last=a.travel;
 }
});

import {trackingShot,shots} from '../src/director.js';
import {Vector3,PerspectiveCamera} from 'three';
import {road,point} from '../src/track.js';
test('replay cameras frame the coupe and remain within the surveyed clearances',()=>{
 const viewer=new Viewer(run,0,'finish');
 const eyes=new Set();
 const camera=new PerspectiveCamera();
 for(const aspect of [16/9,1,390/844,320/650]){
   for(let time=0;time<=run.time;time+=.03333){
     viewer.seek(time);
     const a=viewer.pose(),t=road(a.s);
     const shot=trackingShot(a,aspect);
     eyes.add(shot.shot);
     assert.ok(shot.height>.60&&shot.height<9.15);
     assert.ok(Math.abs(shot.offset)<4.2);
     camera.position.set(...shot.position);
     camera.aspect=aspect;camera.fov=shot.fov;camera.updateProjectionMatrix();
     camera.lookAt(...shot.target);camera.rotateZ(shot.roll);camera.updateMatrixWorld();
     for(const [x,y,z] of [[0,1.34,0],[0,.04,0],[-.94,.63,2.2],[.94,.63,2.2],[-.94,.69,-2.2],[.94,.69,-2.2]]){
        const center=point(t,a.u,y);
        const p=new Vector3(...center);
        p.x+=Math.cos(a.yaw)*x+Math.sin(a.yaw)*z;
        p.z+=Math.sin(a.yaw)*x-Math.cos(a.yaw)*z;
        p.y+=t.g*z+t.bank*x;
        p.project(camera);
        assert.ok(Math.abs(p.x)<.98&&Math.abs(p.y)<.82&&p.z>0&&p.z<1,'shot '+shot.shot+' at '+time+' on '+aspect+' canvas placed '+p.toArray());
     }
   }
 }
 assert.equal(eyes.size,shots.length);
});
