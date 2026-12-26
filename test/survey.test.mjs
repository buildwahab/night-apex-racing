import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {TURNS,END,START,LAST,RADIUS,at,road} from '../src/track.js';
import {DEG} from '../src/math.js';
import {SPLITS,pace} from '../src/sim.js';

test('the survey is continuous with five descending switchbacks and no overlapping transitions',()=>{
  assert.equal(TURNS.length,16);
  assert.equal(TURNS.filter(([, ,d])=>Math.abs(d)>110).length,5);
  assert.equal(SPLITS.at(-1),END);
  assert.ok(road(0).y-road(END).y>70);
  for(const [i,[s,l,angle,ease]] of TURNS.entries()){
     assert.ok(s+l<=(TURNS[i+1]?.[0]||END));
     assert.ok(l>2*ease);
     assert.ok(Math.abs(road(s+l).h-road(s).h-angle*DEG)<.00001);
     assert.equal(pace(s).i,i);
     assert.equal(pace(s).side,Math.sign(angle));
  }
  assert.equal(pace(END-10).finish,true);
});

test('arc lengths, crossfall and shoulder spacing stay within tolerances',()=>{
  const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
  const difference=(a,b)=>a.map((v,i)=>v-b[i]);
  for(let s=START;s<LAST-1;s+=.5){
    const t=road(s),l=at(s,-RADIUS),r=at(s,RADIUS);
    const side=difference(r,l),forward=difference(at(s+.5),at(s));
    assert.ok(Math.abs(Math.hypot(side[0],side[2])-2*RADIUS)<.0001);
    assert.ok(Math.abs(Math.hypot(forward[0],forward[2])-.5)<.0001);
    assert.ok(Math.abs(dot(side,forward))<.1);
    assert.ok(Math.abs(t.k)<.036 && Math.abs(t.g)<.1 && Math.abs(t.bank)<=.055);
  }
});
