// The sky windows are on the scenery layer. A centreline ground probe on
// the default layer can therefore pass while the cape goes through glass.
import assert from 'node:assert/strict'
import {install,load,ready,emit,$,resize} from './runtime.mjs'
import {journeyStart,options,search} from '../src/instrument.js'
install()
const {ui}=await load('interface.js'),{g}=ui
const {T,v,cam}=await load('world.js')
await ready()
ui.start(true)
let s=journeyStart
for(const [id,k] of search(s,'a').list){
 if(id==='room')break
 s=options(s,id)[k].next
}
const place=(at,state=s)=>{
 g.keys={};g.stick=[0,0];g.stack=[];g.resetTo({s:state,at,count:18})
 g.manual=true;g.intro=0;g.step(.025)
}
const tap=code=>{emit('keydown',code);emit('keyup',code)}
const hit=(a,b,meshes)=>{
 const dir=b.clone().sub(a),length=dir.length()
 const ray=new T.Raycaster(a,dir.normalize(),0,length)
 ray.layers.enableAll()
 return ray.intersectObjects(meshes,false)
}
const near=(p,d)=>{
 const meshes=[]
 g.city.root.traverseVisible(m=>{
  if(!m.isMesh||!m.layers.mask||!m.geometry.attributes.tint)return
  if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
  if(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld).distanceToPoint(p)<d)meshes.push(m)
 })
 return meshes
}
place('door')
const nearby=near(g.pos,14)
assert(nearby.some(m=>m.layers.mask===2))
let rays=0,frames=0,views=0
for(const x of [-24,-36])for(const z of [-1.51,-1.09,0,1.09,1.51]){
 for(const height of [.36,.83,1.39,1.92,2.18]){
  const a=v(x,14-height,-98+z),b=a.clone().add(v(-12,0,0))
  for(const [from,to] of [[a,b],[b,a]]){
   const block=hit(from,to,nearby)[0]
   assert(!block,'solid on bridge: '+block?.point.toArray());rays++
  }
 }
}
// The hall landing is wider than the bridge. A .42 m body turning toward
// the skylight can graze the east window even when its centre is clear.
place('i')
const rim=v(-25.2,14,-95.8)
assert(g.locate(rim.clone()))
for(const side of [-.4,.4]){
 const shoulder=rim.clone().add(v(0,-.3,side))
 const block=hit(shoulder,shoulder.clone().add(v(0,-1.9,0)),nearby)[0]
 assert(!block,'hall shoulder in window: '+block?.point.toArray());rays++
}
// At the outer rim the pier is wider than the bridge. Probe both shoulders.
for(const [x,z] of [[-37.4,-100.07],[-37.25,-95.85],[-26.15,-99.24]]){
 assert(g.ground[x<-30?'door':'i'].rr>(x+(x<-30?36:24))**2+(z+98)**2)
 assert(!hit(v(x,11.75,z),v(x,13.7,z),nearby).length);rays++
}
function supported(){
 assert.equal(g.p[g.at].r,2)
 assert(Math.abs(g.pos.y-14)<1e-6&&g.locate(g.pos.clone()))
 const deck=[g.city.nodes[g.at].children[0],...[...g.city.links.values()].filter(m=>m.visible)]
 const ray=new T.Raycaster(g.pos.clone().add(v(0,-.35,0)),v(0,1,0),0,.56)
 assert(ray.intersectObjects(deck,true).length,'missing deck at '+g.pos.toArray());frames++
}
function visible(){
 const subject=g.foot.clone().addScaledVector(cam.up,.93)
 const p=subject.clone().project(cam)
 assert(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<1)
 // The cutaway can clear distant architecture, but never the traveller's
 // own body. Check the near region even when the material has a fade flag.
 for(const h of hit(subject,cam.position,near(subject,subject.distanceTo(cam.position)))){
  assert(h.distance>1.43&&h.object.userData.cut,'opaque sightline: '+h.point.toArray())
 }
 views++
}
const stick=$('stick'),drag=(x,y)=>stick.onpointerdown({pointerId:3,clientX:54+34*x,clientY:innerHeight-64+34*y})
for(const [w,h,touch] of [[1366,768,false],[390,844,true],[844,390,true]]){
 resize(w,h)
 for(const direction of [1,-1])for(const offset of [0,1.08,-1.08,'diagonal']){
  place(direction===1?'i':'room')
  if(typeof offset==='number')g.pos.z+=offset
  const key=direction===1?'KeyD':'KeyA',slant=offset==='diagonal'
  if(touch)drag(direction,0)
  else emit('keydown',key)
  const stops=new Set()
  for(let i=0;i<190;i++){
   g.step(.05);supported();stops.add(g.at)
   if(slant&&[17,28,73,84].includes(i)){
    const side=i===17?-1:i===73?1:0
    if(touch)drag(direction,side)
    else emit(side?'keydown':'keyup',i<50?'KeyW':'KeyS')
   }
   if(Math.abs(g.pos.x-(direction===1?-48:-24))<.2)break
  }
  if(touch)stick.onlostpointercapture()
  else emit('keyup',key)
  assert.equal(stops.size,3,[w,direction,offset,g.pos.toArray(),[...stops]].join('/'))
  assert(Math.abs(g.pos.x-(direction===1?-48:-24))<.2,'traversal stalled: '+g.pos.toArray())
 }
 // Test the actual look, survey and return controls independently of support.
 for(const [at,x] of [['i',-27],['door',-38],['room',-43.5]]){
  place(at);g.pos.x=x;g.step(.6)
  const view=$('view'),send=(name,x,y)=>view['onpointer'+name]({pointerType:touch?'touch':'mouse',pointerId:5,clientX:x,clientY:y})
  for(const dx of [90,-170,290,-115]){
   send('down',100,170);send('move',100+dx,138);send('up',100+dx,138)
   for(let k=0;k<6;k++)g.step(.05)
   visible()
  }
  tap('Space');g.step(.65);assert(g.survey);visible()
  tap('KeyR');g.step(.65);assert(!g.survey);visible()
 }
}
function check(a,b,on){
 const lane=g.city.links.get(a+'-'+b+'-span')
 assert.equal(!!lane?.visible,on)
 assert.equal(!!g.locate(v(a==='i'?-30:-42,14,-98)),on)
}
for(const [patch,left,right] of [[{gate:0},false,true],[{mirror:1},false,true],
 [{small:1},true,false],[{house:1},true,false],[{rail:1},true,false],[{inside:1},true,false],[{},true,true]]){
 place('door',{...s,...patch});check('i','door',left);check('door','room',right)
 if(!left||!right){
  drag(left?1:-1,0)
  for(let k=0;k<24;k++)g.step(.05)
  stick.onlostpointercapture()
  assert.equal(g.at,'door');assert(Math.abs(g.pos.x+36)<2.61)
 }
}
function act(i){
 assert(g.command(i))
 for(let n=0;g.anim||g.pending;n++){assert(n<150);g.step(.05)}
 g.step(.04)
}
place('i',{...s,mirror:1});act(0);check('i','door',true)
place('room');act(0);check('door','room',false)
tap('KeyZ');g.step(.05);check('door','room',true)
act(2);check('door','room',false);act(2);check('door','room',true)
g.saved=JSON.parse(localStorage.getItem('eidolon.infinite.3'));ui.start();g.step(.05)
assert.equal(g.at,'room');check('door','room',true)
console.log('Skylight: all-layer rays, supported steps, camera views',rays,frames,views)
