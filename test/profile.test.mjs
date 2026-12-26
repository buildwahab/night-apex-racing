import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {state,step,record} from '../src/sim.js';
import {preferencesFrom,validatedRun,defaults,read,persist} from '../src/profile.js';
import {showcase} from '../tools/showcase.mjs';

test('inaccessible storage and malformed settings have usable defaults',()=>{
 const storage={getItem(){throw Error('Storage unavailable.');},setItem(){throw Error('Storage unavailable.');}};
 assert.equal(read('unavailable',storage),null);assert.equal(persist('unavailable',{},storage),false);
 assert.deepEqual(preferencesFrom(null),defaults);
 assert.deepEqual(preferencesFrom({quality:88,ghost:1,camera:'cab'}),defaults);
 assert.deepEqual(preferencesFrom({sound:false,motion:false,quality:4,extra:'discard'}),{...defaults,sound:false,motion:false,quality:4});
});

test('the example lap is a valid ghost and corrupted data cannot reach interpolation',()=>{
 const a=state(),tape=[];
 record(tape,a);
 while(!a.finished&&a.time<150){
   const c=showcase(a);
   step(a,c);record(tape,a);
 }
 const valid={time:a.time,splits:a.splits,tape};
 assert.equal(a.contacts,0);assert.ok(a.finished);
 assert.deepEqual(validatedRun(valid),valid);
 assert.equal(validatedRun({...valid,tape:[null,...tape]}),null);
 assert.equal(validatedRun({...valid,splits:[22,33]}),null);
 assert.equal(validatedRun({...valid,time:NaN}),null);
 const changed=structuredClone(tape);changed[90][2]=Infinity;
 assert.equal(validatedRun({...valid,tape:changed}),null);
 changed[90]=tape[84];
 assert.equal(validatedRun({...valid,tape:changed}),null);
});
