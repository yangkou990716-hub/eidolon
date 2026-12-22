// Exercise the real input handlers and independently raycast the baked meshes.
// No route injection here. Fixtures only choose a starting mechanism state.
import assert from 'node:assert/strict'
import {install,load,ready,emit,$} from './runtime.mjs'
import {initial,workshop,search,options,bridges} from '../src/instrument.js'
import {locate} from '../src/support.js'
install()
const {ui}=await load('interface.js'),{T,v}=await load('world.js'),{g}=ui
await ready()
ui.start(true)
const wall={...initial,roll:1},hooked={...wall,claw:1}
const atPoint=p=>v(p.x,p.y,p.z)
const up=p=>v(0,1,0).applyAxisAngle(v(0,0,1),p.r*Math.PI/2)
function place(s,at){
 g.keys={};g.stick=[0,0];g.resetTo({s,at,count:1})
 g.intro=0;g.manual=true;g.step(.02)
}
function tick(seconds,hz=24){
 for(let i=0;i<Math.round(seconds*hz);i++)g.step(1/hz)
}
const key=(k,down)=>emit(down?'keydown':'keyup','Key'+k)
const stick=(x,y)=>$('stick').onpointerdown({pointerId:5,clientX:54+x*34,clientY:innerHeight-64+y*34})
const stop=()=>$('stick').onlostpointercapture()
const deck=()=>g.city.links.get('w-c-span')
let frames=0,samples=0
function supported(){
 const normal=up(g.p[g.at]),obj=g.city.nodes[g.at]
 const ray=new T.Raycaster(g.pos.clone().addScaledVector(normal,.35),normal.negate(),0,.56)
 const hits=ray.intersectObjects([obj.children[0],...[...g.city.links.values()].filter(m=>m.visible)],true)
 assert(hits.length,'unsupported '+g.at+' '+g.pos.toArray())
 frames++
}
function hook(hz,held){
 const before=g.s.claw
 key('Q',true);key('Q',false)
 assert(g.anim)
 if(held)stick(-1,0)
 while(g.anim){
  g.step(1/hz)
  assert(g.pos.distanceTo(atPoint(g.p.c))<1e-6)
  supported()
  if(g.anim){
   assert(!g.locate(g.pos.clone()))
   if(g.anim.fraction>.16&&g.anim.fraction<.8)assert(!deck().visible)
  }
 }
 stop()
 assert.equal(g.s.claw,1-before)
 assert(deck().visible)
 assert.equal(deck().children.length,1)
 assert.equal(deck().children[0].scale.z,1)
}
for(const hz of [12,30,60]){
 place(wall,'c')
 const short=deck().children[0].geometry
 hook(hz,true)
 const long=deck().children[0].geometry
 assert.notEqual(long,short)
 hook(hz,false);assert.equal(deck().children[0].geometry,short)
 g.undo();g.step(1/hz);assert.equal(deck().children[0].geometry,long)
 g.saved=JSON.parse(localStorage.getItem('eidolon.infinite.3'));ui.start()
 assert.equal(g.s.claw,1);assert.equal(g.at,'c')
 g.cy=g.yaw=0;g.manual=true
 key('A',true)
 for(let i=0;i<hz*4;i++){g.step(1/hz);supported()}
 key('A',false);assert.equal(g.at,'w')
 const anchor=g.pos.clone()
 emit('keydown','Space');tick(.5,hz);assert(g.survey)
 emit('keydown','Space');tick(.5,hz);assert(!g.survey)
 assert(g.pos.equals(anchor))
 stick(1,0);tick(4,hz);stop();assert.equal(g.at,'c')
 // The former 19-m endpoint must cease to support walking when unhooked.
 g.command(0)
 for(let n=0;g.anim||g.pending;n++){assert(n<hz*4);g.step(1/hz)}
 assert.equal(g.s.claw,0)
 assert(!g.locate(v(0,19,-14)))
 place(initial,'a')
 key('D',true);tick(1,hz);key('D',false)
 assert(g.pos.x>1.5&&g.pos.x<=1.711,'pier lantern')
 stick(1,1);tick(2,hz);stop()
 assert(g.pos.distanceTo(atPoint(g.p.a))<=2.601)
 assert(!g.locate(v(0,.3,15)),'a point above the floor')
 assert(!g.locate(v(.9,-.25,15)),'a point beneath the floor')
 place(wall,'w')
 stick(1,1);tick(1,hz);stop()
 assert(Math.hypot(g.pos.y-2.13,g.pos.z+14-2.13)>=.63,'corner post')
 place(initial,'o')
 key('W',true);tick(2,hz);key('W',false)
 assert(g.pos.z>=-2.95,'undocked side')
 place(hooked,'o')
 g.command(1)
 while(g.anim){g.step(1/hz);supported()}
 assert.equal(g.s.roll,2)
 g.yaw=g.cy=0;key('W',true);tick(3,hz);key('W',false)
 assert.equal(g.at,'b');supported()
 place({...initial,water:2,lift:2},'t')
 assert(!g.locate(v(0,0,-74)),'old lift height')
 assert(!g.locate(v(0,10,-74)),'other landing')
}
console.log('12/30/60 Hz, hook/undo/reload/flip, supported frame checks',frames)

// Cast from the traveller's head towards the ground. The ray does not use the
// collision profile, so a stale short render mesh is detected even when the
// logical graph still says that the route is walkable.
// A detached short span used to enter the distant LOD cache while walking
// back to the long bridge. That cache later overwrote the extended deck.
for(const hz of [12,30,60]){
 ui.start(true)
 const advance=(seconds,button)=>{
  if(button)key(button,true)
  for(let i=0;i<Math.round(seconds*hz);i++){
   g.step(1/hz)
   if(i%5===0)g.city.detail(true,g.foot)
  }
  if(button)key(button,false)
 }
 advance(3.4,'W');advance(.3)
 const act=k=>{key(k,true);key(k,false);for(let i=0;g.anim||g.pending;i++){assert(i<9*hz);advance(1/hz)}}
 act('E');assert.equal(g.at,'o')
 g.undo();advance(3.4,'S');assert.equal(g.at,'a');assert(!deck().visible)
 advance(3.5,'W');act('E')
 advance(3.2,'W');advance(2.7,'D');assert.equal(g.at,'c')
 act('E')
 for(const low of [true,false,true]){
  g.city.detail(low,g.foot)
  const geometry=deck().children[0].geometry
  geometry.computeBoundingBox()
  assert(Math.abs(geometry.boundingBox.max.z-13.72)<.001,'stale LOD span after hook')
 }
 key('A',true)
 for(let i=0;i<4*hz;i++){g.step(1/hz);supported()}
 key('A',false);assert.equal(g.at,'w')
}
console.log('Hidden deck after undo, return, hook and walk under changing detail levels passed')
g.city.detail(false,g.foot)
const seen=new Set(),normals=new Map(),stairSamples=new Map()
let wrongEchoMeshRejected=false
function inspect(s){
 place(s,'a')
 const meshes=[]
 g.city.root.traverseVisible(m=>{
  // These rays certify static structure and fixtures. The worker is a
  // dynamic traveller, not a railing or deck; echo-well separately replays
  // her actual crossing past the player, including a reload before arrival.
  for(let a=m;a;a=a.parent)if(a===g.city.echoVigil?.parts.person)return
  if(!m.isMesh||!m.geometry.attributes.tint||!m.layers.mask)return
  if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
  const box=m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)
  meshes.push([m,box])
 })
 for(const [a,b,kind] of bridges(s)){
  const A=g.p[a],B=g.p[b]
  const sig=JSON.stringify([A,B,kind,kind==='duet'?[s.orbit,s.flip,s.roll,s.final]:s.lens?[s.lens,s.valve,s.slide]:null])
  if(seen.has(sig))continue
  seen.add(sig)
  const p=atPoint(A),q=atPoint(B),normal=up(A),d=p.distanceTo(q)
  const line=new T.Box3().setFromPoints([p,q]).expandByScalar(2.5)
  const nearby=meshes.filter(([,box])=>line.intersectsBox(box)).map(([m])=>m)
  const lateral=normal.clone().cross(q.clone().sub(p)).normalize()
  for(const offset of [0,-1.09,1.09])for(let j=.04;j<d;j+=.25){
   const foot=p.clone().lerp(q,j/d).addScaledVector(lateral,offset)
   let stairRise=0
   if(kind==='stair'){
    // Independently derive the expected ramp from the real sockets. The
    // old fixed 6m/dawn slope incorrectly shot rays at y~16 for the well.
    const delta=q.clone().sub(p), rise=delta.dot(normal)
    stairRise=rise
    const base=delta.addScaledVector(normal,-rise),width=base.length()
    const inA=a==='o'?6.98:2.64,inB=b==='o'?6.98:2.64
    const fromA=foot.clone().sub(p).dot(base.normalize())
    const f=Math.max(0,Math.min(1,(fromA-inA)/(width-inA-inB)))
    const currently=foot.clone().sub(p).dot(normal)
    foot.addScaledVector(normal,rise*f-currently)
   }
   // Fixed beacons and lamps block a few samples at the very ends.
   if(offset&&!locate(g.ground,j<d/2?a:b,foot.clone()))continue
   const hit=new T.Raycaster(foot.clone().addScaledVector(normal,2.25),normal.clone().negate(),0,2.47)
   const matches=hit.intersectObjects(nearby,false)
   const label=a+'-'+b+' @ '+j.toFixed(2)
   assert(matches.length>0,'missing deck '+label)
   assert(matches[0].distance>=1.91,'body obstruction '+label+' ('+matches[0].object.name+':'+matches[0].object.parent?.name+', ray '+matches[0].distance.toFixed(3)+')')
   assert(locate(g.ground,j<d/2?a:b,foot),'unwalkable '+label)
   const axis=((Math.round(A.r)%4)+4)%4
   normals.set(axis,(normals.get(axis)||0)+1)
   if(kind==='stair'){
    const row=stairSamples.get(a+'-'+b)||{count:0,rise:stairRise,worldRise:B.y-A.y}
    assert.equal(row.rise,stairRise);row.count++
    stairSamples.set(a+'-'+b,row)
   }
   if(!wrongEchoMeshRejected&&a==='echoFork'&&b==='echoGauge'&&offset===0&&j>d*.45){
    const visible=g.city.links.get('echoFork-echoGauge-stair').children[0]
    assert(hit.intersectObject(visible,false).length,'need a real positive deck sample first')
    const y=visible.position.y
    visible.position.y=y-1.4;visible.updateMatrixWorld(true)
    assert.equal(hit.intersectObject(visible,false).length,0,'ray must reject a real displaced stair')
    visible.position.y=y;visible.updateMatrixWorld(true)
    assert(hit.intersectObject(visible,false).length,'same ray should pass after restoring the real mesh')
    wrongEchoMeshRejected=true
   }
   samples++
  }
 }
}
let s=initial
inspect(s)
for(const [i,k] of search(s,'a').list){
 s=options(s,i)[k].next;inspect(s)
 // Check the deck while every endgame alignment along the solution changes.
 if(s.link)inspect({...s,duet:1})
}
inspect({...initial,gate:1,valve:1,reverse:1,water:2,wheel:2,v8:4,v5:4})
// Independently sample both new, non-axis-aligned footbridges.
for(const lens of [1,2])for(const valve of [0,1])for(const slide of [0,1]){
 inspect({...initial,...workshop,tank:1,water:2,lens,slide,valve})
}
assert(normals.get(1)>0&&normals.get(2)>0&&normals.get(3)>0,'cover left, inverted, and right instances')
assert(stairSamples.get('w-c')?.count>40&&stairSamples.get('w-c').rise===6&&stairSamples.get('w-c').worldRise===-6)
assert(stairSamples.get('echoFork-echoGauge')?.count>180&&stairSamples.get('echoFork-echoGauge').rise===12)
assert(wrongEchoMeshRejected)
console.log('Distinct spans and mesh ray samples',seen.size,samples,
 Object.fromEntries(normals),Object.fromEntries(stairSamples),{wrongEchoMeshRejected})
