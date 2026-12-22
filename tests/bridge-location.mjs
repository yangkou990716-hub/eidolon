// Verify the live atlas tells the difference between a registered station
// (the nearest end changes halfway over the bridge) and an actual landing.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {install,load,ready,resize,emit,$,sharp} from './runtime.mjs'
install();const {ui}=await load('interface.js'),{g}=ui,{plan}=await load('navigation.js'),{initial,journeyStart,names}=await load('instrument.js')
const old=process.env.EXPECT_OLD==='1',out=process.env.SHOTS,rows=[]
await ready();ui.start(true);if(out)mkdirSync(out,{recursive:true})
for(const [w,h] of [[320,568],[844,390]]){
 resize(w,h)
 for(const [scene,start,key,frames,reg,state] of [
  ['wall-departure','o','W',25,'o',{...initial,roll:1}],
  ['wall-approach','o','W',51,'w',{...initial,roll:1}],
  ['landed','w','W',0,'w',{...initial,roll:1}],
  ...(names.echoGauge?[['well-ramp','echoFork','W',34,'echoFork',{...journeyStart,water:2,echoDeck:1}]]:[])
 ]){
  g.resetTo({at:start,s:state,count:6});g.visited=[start];g.prefs.mode=2;g.prefs.track=false;g.prefs.reduce=true;g.intro=0;g.yaw=g.cy=0;g.manual=true;g.survey=false;g.route=[];g.keys={};g.stick=[0,0]
  if(frames){emit('keydown','Key'+key);for(let i=0;i<frames;i++)g.step(.04);emit('keyup','Key'+key)}
  assert.equal(g.at,reg);const p=g.pos.clone(),expected=Math.round(plan(g,reg).meters)
  ui.openMap(0);const face=$('paper').innerHTML;const isSpan=scene!=='landed'
  if(!old)assert.equal(face.includes('你在橋上'),isSpan)
  ui.mapCommand('nearby');const leaf=$('paper').innerHTML
  assert(leaf.includes((!old&&isSpan?'橋上 · 近側：':'所在：')+names[reg]));ui.mapCommand('near-back')
  ui.mapCommand('pin:'+reg);const chosen=$('paper').innerHTML
  assert(chosen.includes(!old&&isSpan?'近側平台':'所在平台'))
  if(!old&&isSpan){assert(chosen.includes(expected+' m 沿路'));assert(!chosen.includes('此處 ｜'))}
  if(out)await sharp(Buffer.from(chosen)).png().toFile(out+'/'+w+'x'+h+'-'+scene+'.png')
  ui.closeMap();assert(g.pos.equals(p));assert.equal(g.route.length,0)
  rows.push({size:[w,h],scene,registered:reg,feet:p.toArray(),remainingToLandingM:expected,atlas:!old&&isSpan?'近側平台':'所在平台'})
 }
}
console.log(JSON.stringify({method:'production keyboard walk and map handlers from fixed post-turn checkpoint; collision footprint is not the halfway station registration',rows},null,2))
