// Players reach each bridge position via the production keyboard handler.
// Only the initial post-turn station is a fixture. Read the arrow from the
// production overlay and independently check its deck contact and facing.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {install,load,ready,resize,emit,compose} from './runtime.mjs'
install()
const {ui}=await load('interface.js'),overlay=await load('overlay.js')
const {g}=ui,{ren,v}=await load('world.js'),{journeyStart,initial,names}=await load('instrument.js')
const old=process.env.EXPECT_OLD==='1',out=process.env.SHOTS
await ready();ui.start(true);if(out)mkdirSync(out,{recursive:true})
const walk=(key,frames)=>{emit('keydown','Key'+key);for(let n=0;n<frames;n++)g.step(.04);emit('keyup','Key'+key)}
const result=[]
for(const [w,h] of [[320,568],[844,390]]){
 resize(w,h);ren.setPixelRatio(1);ren.setSize(w,h,false)
 for(const k of names.echoGauge?['incoming','outgoing','stone-stairs']:['incoming','outgoing']){
  const stair=k==='stone-stairs',at=stair?'echoFork':'o',want=stair?'echoGauge':'c',mode=k==='incoming'?'junction':'continue'
  g.resetTo({at,s:stair?{...journeyStart,water:2}:{...initial,roll:1},count:2});g.visited=[at];g.time=5;g.intro=0;g.manual=true;g.prefs.track=false;g.prefs.mode=2;g.prefs.reduce=true;g.survey=false;g.cy=g.yaw=0;g.fieldMark=null;ui.say('',0)
  if(stair)walk('W',34)
  else{walk('W',k==='incoming'?52:79);if(k==='outgoing')walk('D',24);assert.equal(g.at,'w')}
  const pos=g.pos.clone();assert.equal(g.route.length,0)
  const f=g.ground[g.at],to=g.p[want]
  const lane=overlay.fieldLane?.(g,want,false)
  if(!old){assert(lane);assert.equal(lane.mode,mode);assert.equal(lane.to,k==='incoming'?'w':want)}
  ui.openMap(0);ui.mapCommand('nearby');ui.mapCommand('near:'+want);ui.mapCommand('focus');ui.mapCommand('field-mark')
  assert.equal(g.fieldMark.id,want);assert.equal(ui.sheet,null)
  for(let i=0;i<20;i++)g.step(.04);g.photo(true);ui.refresh();ui.pins()
  const rendered=ui.paint().svg
  assert.equal(g.pos.distanceTo(pos),0);assert.equal(g.route.length,0)
  const dim=[w,h],distance=at=>Math.hypot(pos.x-at.x,pos.y-at.y,pos.z-at.z)
  let marker
  if(old){const dx=(to.x-f.p.x)*f.co+(to.y-f.p.y)*f.si,dz=to.z-f.p.z,r=Math.sqrt(f.rr)*.88/Math.hypot(dx,dz);marker=v(f.p.x+r*dx*f.co,f.p.y+r*dx*f.si,f.p.z+r*dz)}
  else{assert(rendered.includes('data-approach="'+mode+'"'));marker=v(...lane.sample(0,0,0))}
  const step=marker.clone().sub(pos),aim=g.p[k==='incoming'?'w':want],advance=step.dot(v(aim.x,aim.y,aim.z).sub(pos).normalize())
  const ok=g.locate(marker.clone());if(!old){assert(ok);assert(advance>1.3);if(stair)assert(marker.y>pos.y)}
  const mark=g.fieldMark;g.fieldMark=null;const without=ui.paint().svg;g.fieldMark=mark
  const A=await(await compose(rendered,w,h)).removeAlpha().raw().toBuffer(),B=await(await compose(without,w,h)).removeAlpha().raw().toBuffer()
  let visiblePixels=0
  for(let n=0;n<A.length;n+=3)if(Math.max(Math.abs(A[n]-B[n]),Math.abs(A[n+1]-B[n+1]),Math.abs(A[n+2]-B[n+2]))>35)visiblePixels++
  if(!old)assert(visiblePixels>60,'marker disappeared behind traveller: '+k+' '+w+'px: '+visiblePixels)
  if(out)await(await compose(rendered,w,h)).jpeg({quality:88}).toFile(out+'/'+w+'x'+h+'-'+k+'.jpg')
  result.push({dim,scenario:k,at:g.at,selected:want,position:pos.toArray(),arrow:marker.toArray(),supported:!!ok,alongForwardM:+advance.toFixed(3),cameraYaw:+g.yaw.toFixed(3),distanceToCentreM:+distance(f.p).toFixed(3),visiblePixels,mode:lane?.mode||'station-rim'})
 }
}
console.log(JSON.stringify({method:'Post-turn fixture + real keyboard walk in CPU game runtime; no teleport to bridge, no physical phone or blind participant',result},null,2))
