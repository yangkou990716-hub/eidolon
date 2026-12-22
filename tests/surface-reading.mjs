// A world-high point need not be uphill for a traveller walking along a wall.
// Test chart and requested field subtitle through genuine gameplay handlers.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {install,load,ready,resize,emit,$,sharp,lib} from './runtime.mjs'
install();const {ui}=await load('interface.js'),{g}=ui,{initial,journeyStart,names}=await load('instrument.js'),{ren}=await load('world.js')
const old=process.env.EXPECT_OLD==='1',out=process.env.SHOTS,log=[]
if(out)mkdirSync(out,{recursive:true});await ready();ui.start(true)
for(const [w,h] of [[320,568],[390,844],[844,390]]){
 resize(w,h);ren.setPixelRatio(1);ren.setSize(w,h,false)
 for(const kind of names.echoGauge?['wall','wall-mid','well-mid']:['wall','wall-mid']){
  const well=kind==='well-mid',at=well?'echoFork':'w',next=well?'echoGauge':'c'
  g.resetTo({at,s:well?{...journeyStart,water:2}:{...initial,roll:1},count:3});g.visited=[at];g.intro=0;g.survey=false;g.prefs.mode=2;g.prefs.track=false;g.prefs.reduce=true;g.yaw=g.cy=0;g.manual=true;g.route=[];ui.say('',0)
  if(kind!=='wall'){let key=well?'KeyW':'KeyD';emit('keydown',key);for(let i=0;i<(well?34:24);i++)g.step(.04);emit('keyup',key)}
  const from=g.pos.clone(),remaining=g.p[next].y-from.y
  ui.openMap(0);ui.mapCommand('nearby')
  const svg=$('paper').innerHTML
  if(!well&&!old){
   assert(svg.includes('可平走 · 世界高 +12 m · 未踏足'))
   const measured='可平走 · 世界高 +12 m · 未踏足',ctx=lib.createCanvas(1,1).getContext('2d');ctx.font='13px sans-serif'
   const key=ui.sheet.buttons.find(([k])=>k==='near:'+next);assert(ctx.measureText(measured).width<key[3]-45-70,'row overlaps number')
   assert(!svg.includes('上坡 12 m'))
  }
  if(out)await sharp(Buffer.from(svg)).png().toFile(out+'/'+w+'x'+h+'-'+kind+'-leaf.png')
  ui.mapCommand('near:'+next);ui.mapCommand('focus');ui.mapCommand('field-mark');const caption=$('caption').textContent
  if(!old){
   assert(caption.includes(well?'上坡 '+Math.round(remaining)+' m':'平走；世界高 +'+Math.round(remaining)+' m'),caption)
   assert(!caption.includes('上行12 m'))
  }
  assert(g.pos.equals(from));assert.equal(g.route.length,0);log.push({size:[w,h],kind,fromWorldY:from.y,toWorldY:g.p[next].y,display:caption,remainingWorldM:+remaining.toFixed(2)})
 }
}
console.log(JSON.stringify({method:'same post-turn fixture; every mid-bridge location reached using actual keydown/up and collision in CPU runtime, not a blind player',cases:log},null,2))
