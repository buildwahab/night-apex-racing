import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {road,RADIUS,point} from '../src/track.js';
import {state,step,zero,carRadius} from '../src/sim.js';
import {chaseHeading,containChase} from '../src/follow.js';
import {random,smooth} from '../src/math.js';

test('the curved shoulder allows for the full width and wheel arches at any yaw',()=>{
  for(let q=0;q<360;q++){
    const angle=q*Math.PI/180;
    for(const [x,z]of [[.836,-2.21],[.981,-1.36],[1.014,1.39],[.97,1.97],[.91,2.12]]){
       const envelope=carRadius(angle,.0);
       assert.ok(envelope>Math.abs(x*Math.cos(angle))+Math.abs(z*Math.sin(angle)));
    }
  }
});

test('high-slip and rail impacts stay within camera clearance with assist on or off',()=>{
  const randomKey=random(34);
  for(const assist of [false,true]){
    const a=state();
    let steering=0,corrected=0;
    while(!a.finished&&a.time<380){
       if(a.tick%144===0)steering=[-1,0,1][Math.floor(randomKey()*3)];
       step(a,{...zero,gas:1,steer:steering},assist);
       const t=road(a.s),angle=chaseHeading(a,t);
       const gap=5.85+.62*smooth(0,46,a.v)+.58;
       const [x,y,z]=point(t,a.u,2);
       const cam={x:x-Math.sin(angle)*gap+Math.cos(angle)*a.lat*.019,y,z:z+Math.cos(angle)*gap+Math.sin(angle)*a.lat*.019};
       const before=cam.x;
       containChase(cam,{x,y,z},a.s-gap);
       if(cam.x!==before)corrected++;
       const r=road(t.s-gap);
       const lateral=(cam.x-r.x)*r.cos+(cam.z-r.z)*r.sin;
       assert.ok(Math.abs(lateral)<RADIUS-.77);
       assert.ok(Number.isFinite(a.yaw));
    }
    assert.ok(a.finished&&a.contacts>30&&corrected>300);
  }
});
