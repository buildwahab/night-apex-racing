import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {padInput,controller} from '../src/gamepad.js';
const mock=()=>({connected:true,mapping:'standard',index:0,axes:[.08],buttons:Array.from({length:17},()=>({pressed:false,value:0}))});
test('stick drift is suppressed, triggers are analog, pad buttons switch once',()=>{
 const p=mock();p.buttons[7].value=.62;
 assert.equal(padInput(p).steer,0);
 assert.ok(padInput(p).gas>.5&&padInput(p).gas<.62);
 p.axes[0]=-.57;assert.ok(padInput(p).steer<-.31&&padInput(p).steer>-.58);
 p.axes[0]=-1;assert.equal(padInput(p).steer,-1);
 p.buttons[15].value=1;assert.equal(padInput(p).steer,1);
 p.buttons[9].value=1;const poll=controller(()=>[null,p]);
 assert.equal(poll().press.pause,true);
 assert.equal(poll().press.pause,undefined);
 p.buttons[9].value=0;poll();p.buttons[9].value=1;
 assert.equal(poll().press.pause,true);
 p.connected=false;assert.equal(poll().lost,true);
 assert.equal(poll().lost,false);
 assert.equal(poll().gas,0);
});
test('the game remains usable when Gamepad access is unavailable',()=>{
 for(const get of [undefined,()=>{throw Error('Disabled by embed');},()=>[null],()=>[{...mock(),mapping:''}]]){
   const read=controller(get)();assert.equal(read.available,false);assert.equal(read.steer,0);
 }
});
