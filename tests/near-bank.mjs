// Requested field marker. Real navigation and production camera/HUD; synthetic
// fixture, no simulated first-time player or GPU claim. The map alone never moves a user.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {install,load,ready,resize,compose} from './runtime.mjs'
install();const {ui}=await load('interface.js'),{g}=ui,{ren}=await load('world.js'),{initial,journeyStart,names}=await load('instrument.js')
await ready();ui.start(true)
const out=process.env.SHOTS;if(out)mkdirSync(out,{recursive:true})
const results=[],well=!!names.echoFork
for(const [width,height] of [[390,844],[320,568],[844,390]]){
 resize(width,height);ren.setPixelRatio(1);ren.setSize(width,height,false)
 for(const [key,at,dest,state,kind,first] of well?[
  ['detour','echoFork','echoLift',{...journeyStart,water:2,echoDeck:1},'first-leg','echoGauge'],
  ['closed','echoRest','echoExit',{...journeyStart,water:2,echoLatch:0},'near-bank','echoExit']
 ]:[['vertical','w','c',{...initial,roll:1},'first-leg','c']]){
  g.resetTo({at,s:state,count:3});g.visited=[at];g.prefs.mode=2;g.prefs.track=false;g.prefs.reduce=true;g.fieldMark=null;g.manual=true;g.time=6;g.intro=0;g.survey=false;g.route=[];g.stick=[0,0];ui.say('',0);ui.refresh();ui.pins()
  const position=()=>JSON.stringify([g.pos.toArray(),g.s,g.stack,g.route])
  const saved=position(),angle=g.yaw
  ui.openMap(0);ui.mapCommand('nearby');ui.mapCommand('near:'+dest)
  if(kind==='first-leg'){
   assert(ui.sheet.buttons.some(([k])=>k==='focus'));ui.mapCommand('focus');assert.equal(g.yaw,angle)
  }
  assert(ui.sheet.buttons.some(([k])=>k==='field-mark'));assert(!g.fieldMark)
  ui.mapCommand('field-mark');assert.equal(ui.sheet,null);assert.equal(g.fieldMark.id,first);assert.equal(!!g.fieldMark.gap,kind==='near-bank');assert.equal(position(),saved)
  for(let i=0;i<25;i++)g.step(.04);g.photo(true);ui.refresh();ui.pins()
  const drawn=ui.paint().svg;
  assert(drawn.includes('data-field-witness="'+kind+'"'),key+' '+width)
  assert(drawn.includes('data-first-socket="'+first+'"'));assert.equal(g.route.length,0)
  if(kind==='near-bank')assert(!drawn.includes('data-field-witness="first-leg"'))
  if(out)await(await compose(drawn,width,height)).jpeg({quality:91}).toFile(out+'/'+width+'x'+height+'-'+key+'.jpg')
  const t=g.time;g.time=g.fieldMark.until+.02;assert(!ui.paint().svg.includes('data-field-witness'));g.time=t
  assert.equal(position(),saved);results.push({size:[width,height],requested:dest,first,kind,movement:0,autoWalk:false})
 }
}
console.log(JSON.stringify({method:'Production camera and overlay in CPU test runtime, fixture checkpoints; not a blind user',results},null,2))
