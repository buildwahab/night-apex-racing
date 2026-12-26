import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {pools,poolIndex,footprints,film,wheelWater} from '../src/runoff.js';
import {road,END} from '../src/track.js';
import {state,step,zero} from '../src/sim.js';

test('visible pools agree with the plumes and never enter either roofed zone',()=>{
  for(const [i,p] of pools.entries()){
    const [s,u,l,w]=p;
    assert.equal(film(p,s,u),1);
    assert.equal(film(p,s,u+w*1.001),0);
    assert.ok(film(p,s+.67*l,u)<1&&film(p,s+.67*l,u)>0);
    assert.ok(Math.abs(u)+w<4.65);
    assert.ok(s-l>0&&s+l<END);
    for(const [start,end]of [[202,300],[926,1166]])assert.ok(s+l<start||s-l>end);
    // Even the fastest, oldest particle must be able to look up this pool.
    for(const at of [s-l-2,s,s+l+26.95])assert.equal(poolIndex(at),i);
  }
});
test('loading one tyre pair adds drag and reduces lateral grip at speed',()=>{
  const [s,x]=pools[0],v=35;
  const wet={...state(),s,u:x-.842,gear:4,v,steer:1};
  const dry={...wet,u:-wet.u};
  const loads=wheelWater(wet);
  assert.equal(loads.left,0);assert.ok(loads.right>.98);
  assert.equal(wheelWater(dry).depth,0);
  const {front,rear}=footprints(wet);
  assert.ok(Math.abs(front[2]-rear[2]-2.719)<1e-6);
  assert.ok(Math.abs(front[3]-front[1]-1.684)<1e-6);
  step(wet,{...zero,steer:1},false);step(dry,{...zero,steer:1},false);
  assert.ok(wet.v<dry.v&&wet.rate<dry.rate);
  const low={...state(),s,u:x-.842,v:5},other={...low,u:-low.u};
  step(low,zero,false);step(other,zero,false);
  assert.equal(low.v,other.v);
});
test('wet contact remains continuous with a steep grade and large yaw',()=>{
  const [s,u]=pools[6],t=road(s);
  const a={...state(),s,u,yaw:t.h+.39};
  const before=wheelWater(a);
  a.s+=.001;a.u+=.001;
  const after=wheelWater(a);
  assert.ok(before.depth>0&&before.depth<=1);
  assert.ok(Math.abs(before.depth-after.depth)<.005);
});
