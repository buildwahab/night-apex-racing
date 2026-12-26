import {test}from 'node:test';
import {strict as assert}from 'node:assert';
import {AutoQuality,budgets}from '../src/quality.js';
const play=(a,count,d)=>{for(let n=0;n<count;n++)a.observe(d);};
test('automatic graphics adapts after persistent stalls and recovers in steps',()=>{
 const q=new AutoQuality(false),normal=q.index;
 play(q,60,1/60);q.observe(.62);
 assert.equal(q.index,normal);
 play(q,350,1/60);assert.ok(q.index>=normal);
 play(q,3,.48);assert.equal(q.detail,0);
 const least=q.budget;play(q,150,1/60);
 assert.equal(q.budget,least,'cannot immediately oscillate');
 play(q,9000,1/60);
 assert.equal(q.detail,2);assert.equal(q.budget,budgets[2]);
});
test('a sustained 23 fps lowers both light and pixel budgets',()=>{
 const q=new AutoQuality(false);
 play(q,250,1/23);assert.equal(q.detail,0);
 assert.ok(q.budget<=budgets[0]);
 const mobile=new AutoQuality(true);
 assert.equal(mobile.detail,1);
 play(mobile,450,1/55);
 assert.ok(mobile.detail>=1);
});
