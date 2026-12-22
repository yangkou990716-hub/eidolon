// Compare the reading with independent sampled player movement. No debug
// traversal, injected route, or sorting by intended distance.
import assert from 'node:assert/strict'
import {install,load,ready,resize,emit} from './runtime.mjs'
install();const {ui}=await load('interface.js'),{g}=ui,{plan}=await load('navigation.js'),{initial,journeyStart,names}=await load('instrument.js'),{v}=await load('world.js')
const old=process.env.EXPECT_OLD==='1'
await ready();ui.start(true);resize(390,844)
const samples=[]
function setup(at,s){
 g.resetTo({at,s,count:2});g.time=5;g.intro=0;g.visited=[at];g.route=[];g.prefs.mode=2;g.manual=true;g.cy=g.yaw=0;g.stick=[0,0];g.keys={};g.survey=false
}
function read(tag,key,target,axis,sign){
 const dest=g.p[target][axis],start=g.pos.clone(),startMeters=plan(g,target).meters,rows=[]
 emit('keydown','Key'+key);let travelled=0,n=0,peakUp=0,last=startMeters
 for(;n<1500;n++){
  const pos=g.pos.clone(),a=pos[axis];g.step(.01);assert.equal(g.route.length,0)
  const b=g.pos[axis],step=pos.distanceTo(g.pos)
  if((b-dest)*sign>=0){travelled+=step*(dest-a)/(b-a);break}
  travelled+=step;const reading=plan(g,target).meters
  peakUp=Math.max(peakUp,reading-last);last=reading;rows.push([travelled,reading])
 }
 emit('keyup','Key'+key);assert(n<1500&&start.distanceTo(g.pos)>10)
 const largestError=Math.max(...rows.map(([d,reading])=>Math.abs(travelled-d-reading)))
 if(!old){assert(Math.abs(startMeters-travelled)<.025);assert(peakUp<.04);assert(largestError<.03)}
 samples.push({tag,from:start.toArray(),toStation:target,frames:n,walkedM:travelled,firstReadM:startMeters,maxSingleTickIncreaseM:peakUp,maxErrorM:largestError})
}
setup('w',{...initial,roll:1});read('left-wall-flat','D','c','y',1)
if(names.echoGauge){
 setup('echoFork',{...journeyStart,water:2,echoDeck:1})
 const detour=plan(g,'echoLift');assert.deepEqual(detour.route,['echoFork','echoGauge','echoBank','echoLift'])
 read('ascending-with-landings','W','echoGauge','z',-1)
 setup('echoGauge',{...journeyStart,water:2,echoDeck:1});read('descending-with-landings','S','echoFork','z',1)
 const P=g.p,pt=k=>v(P[k].x,P[k].y,P[k].z)
 const via=samples[1].walkedM+pt('echoGauge').distanceTo(pt('echoBank'))+pt('echoBank').distanceTo(pt('echoLift'))
 if(!old)assert(Math.abs(via-detour.meters)<.03)
 samples.push({tag:'raised-well-detour',route:detour.route,readingM:detour.meters,stairWalkPlusTwoFlatSpansM:via})
}
console.log(JSON.stringify({method:'Normal key input, original game simulation sampled at 100 Hz from known post-turn fixtures. Last substep interpolated to station centre; not human walking time.',samples},null,2))
