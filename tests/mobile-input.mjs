import assert from 'node:assert/strict'
import {bindStick,bindView,bindTouchKey} from '../src/touchInput.js'
const fake=()=>({firstChild:{style:{}},setPointerCapture(){},getBoundingClientRect(){return {x:0,y:0,left:0,right:100,top:0,bottom:100,width:100,height:100}}})
const event=(id,x,y,t=10)=>({pointerType:'touch',pointerId:id,clientX:x,clientY:y,button:0,timeStamp:t})
let tests=0
const ok=(name,f)=>{f();tests++;console.log('✓',name)}
{
 const v=fake(),orbits=[],ratios=[],taps=[];const field=bindView(v,{enabled:()=>true,orbit:(x,y)=>orbits.push([x,y]),pinch:r=>ratios.push(r),tap:e=>taps.push(e.pointerId)})
 ok('small tremor is still a tap; deliberate orbit is not',()=>{v.onpointerdown(event(1,30,30));v.onpointermove(event(1,33,29));v.onpointerup(event(1,32,29));v.onlostpointercapture(event(1,32,29));v.onpointerdown(event(2,30,30));v.onpointermove(event(2,44,24));v.onpointerup(event(2,47,23));assert.deepEqual(taps,[1]);assert.deepEqual(orbits,[[14,-6]])})
 ok('pinch suppresses walk; remaining finger resumes from its current coordinate',()=>{v.onpointerdown(event(3,20,30));v.onpointerdown(event(4,40,30));v.onpointermove(event(4,60,30));assert.equal(ratios.at(-1),.5);v.onpointerup(event(4,60,30));v.onlostpointercapture(event(4,60,30));v.onpointermove(event(3,22,30));assert.equal(orbits.length,1);v.onpointermove(event(3,32,32));assert.deepEqual(orbits.at(-1),[12,2]);v.onpointerup(event(3,32,32));assert.deepEqual(taps,[1])})
 ok('cancel, blur and a third contact cannot strand a gesture or trigger a tap',()=>{v.onpointerdown(event(5,30,20));v.onpointercancel(event(5,30,20));v.onpointerup(event(5,30,20));v.onpointerdown(event(6,10,10));v.onpointerdown(event(7,20,20));v.onpointerdown(event(8,40,40));v.onpointermove(event(8,90,90));field.reset();v.onpointerup(event(7,20,20));v.onpointerup(event(6,10,10));assert.deepEqual(taps,[1]);assert.equal(ratios.length,1)})
}
{
 const s=fake();let xy=[];let enabled=true;const controller=bindStick(s,()=>enabled,(...a)=>xy=a)
 ok('fixed owner even in the dead zone',()=>{s.onpointerdown(event(9,52,53));assert.deepEqual(xy,[0,0]);assert(controller.active);s.onpointerdown(event(10,80,50));s.onpointermove(event(10,95,50));s.onpointercancel(event(10,95,50));assert(controller.active);assert.deepEqual(xy,[0,0]);s.onpointermove(event(9,96,50));assert.deepEqual(xy,[1,0]);s.onpointerup(event(9,96,50));assert.deepEqual(xy,[0,0]);assert(!controller.active)})
 ok('screen turn reset cannot restart the thumb without a fresh down',()=>{s.onpointerdown(event(9,80,50));controller.reset();s.onpointermove(event(9,80,50));assert.deepEqual(xy,[0,0]);enabled=false;s.onpointerdown(event(10,0,50));assert(!controller.active)})
}
{
 const a=fake();let calls=0;let reset=bindTouchKey(a,()=>calls++,()=>true)
 ok('second-finger turn commits once without a synthetic click; keyboard still works',()=>{a.onpointerdown(event(7,20,20,20));a.onpointerup(event(7,20,20,80));a.onclick({detail:1,timeStamp:90});assert.equal(calls,1);a.onclick({detail:0,timeStamp:91});assert.equal(calls,2)})
 ok('sliding off, cancellation or screen turn never operates a legacy bridge',()=>{a.onpointerdown(event(5,20,20));a.onpointermove(event(5,199,20));a.onpointerup(event(5,20,20));a.onclick({detail:1,timeStamp:32});a.onpointerdown(event(6,20,20));reset();a.onpointerup(event(6,20,20));assert.equal(calls,2)})
}
console.log(tests,'mobile input groups passed')
