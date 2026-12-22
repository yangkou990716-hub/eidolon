import assert from 'node:assert/strict'
import {install,ready,load} from './runtime.mjs'
import {sections,entry,crossings} from './guitu.mjs'
import {options,path} from '../src/instrument.js'
import {homeFields} from '../src/guitu.js'
install()
const {ui}=await load('interface.js'),{g}=ui
const {T,v}=await load('world.js')
await ready()
ui.start(true)
const point=({x,y,z})=>v(x,y,z)
const place=(s,at)=>{
 g.resetTo({s,at,count:0})
 g.intro=0;g.manual=true;g.step(.03)
 g.city.root.updateMatrixWorld(true)
}
let samples=0,walks=0
function cross(s,a,b,type){
 place(s,a)
 const start=point(g.p[a]),end=point(g.p[b])
 const up=v(0,1,0).applyQuaternion(g.frame())
 const side=up.clone().cross(end.clone().sub(start)).normalize()
 const length=start.distanceTo(end),edge=[a,b].sort().join('/')
 const deck=[g.city.nodes[a].children[0],g.city.nodes[b].children[0]]
 const span=g.city.links.get(a+'-'+b+'-span')||g.city.links.get(b+'-'+a+'-span')
 assert(span?.visible&&g.city.nodes[a].visible&&g.city.nodes[b].visible,edge)
 deck.push(span)
 // Centre, both margins and corner-to-opposite-corner, in both directions.
 const sign=type<0?-1:1
 const inset=2.4,n=Math.ceil(Math.hypot(length-inset*2,2.17)/.075)
 const offset=type===0?0:sign*1.085
 g.pos.copy(start).lerp(end,inset/length).addScaledVector(side,offset)
 assert(g.locate(g.pos.clone()),'start '+edge+' '+type)
 const dest=end.clone().lerp(start,inset/length).addScaledVector(side,Math.abs(type)===2?-offset:offset)
 const dist=g.pos.distanceTo(dest)
 const dir=dest.clone().sub(g.pos).normalize().applyQuaternion(g.frame().invert())
 g.stick=[dir.x,dir.z];g.speed=1;g.cy=0
 for(let j=0;j<n;j++){
  g.walk(dist/(n*4.56))
  const label=edge+' '+type+' '+j
  assert(g.locate(g.pos.clone()),label)
  const ray=new T.Raycaster(g.pos.clone().addScaledVector(up,.35),up.clone().negate(),0,.58)
  assert(ray.intersectObjects(deck,true).length,'missing surface '+label)
  samples++
 }
 g.stick=[0,0]
 assert(g.pos.distanceTo(dest)<.001,edge+' '+type+' drift '+g.pos.distanceTo(dest))
 assert.equal(g.at,b)
 walks++
}
// A valid deck can still run through the shaft of the return platform.
// Check body height from centre to centre, including the landing discs.
function clearFold(s,a,b){
 place(s,a)
 const x=point(g.p[a]),y=point(g.p[b]),d=x.distanceTo(y)
 const up=v(0,1,0).applyQuaternion(g.frame())
 const side=up.clone().cross(y.clone().sub(x)).normalize()
 const bounds=new T.Box3().setFromPoints([x,y]).expandByScalar(2.5)
 const solids=[]
 g.city.root.traverseVisible(m=>{
  if(!m.isMesh||!m.geometry.attributes.tint||!m.layers.mask)return
  if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
  if(bounds.intersectsBox(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)))solids.push(m)
 })
 const n=Math.ceil(d/.22)
 for(const i of [0,-1.085,1.085])for(let j=0;j<=n;j++){
  const p=x.clone().lerp(y,j/n).addScaledVector(side,i)
  const ray=new T.Raycaster(p.addScaledVector(up,2.2),up.clone().negate(),0,1.87)
  ray.layers.enableAll()
  assert.equal(ray.intersectObjects(solids,false).length,0,'折橋淨空 '+a+' '+b+' '+i+' '+j)
 }
}
for(const {a,b,s} of crossings.values())if(s.home===1)clearFold(s,a,b)
console.log('折橋兩條入口中央與左右側全程淨空')
for(const {a,b,s} of crossings.values()){
 for(const type of [0,-1,1,-2,2]){cross(s,a,b,type);cross(s,b,a,type)}
}
assert(crossings.has('out/turn')&&crossings.has('sideTab/turn'))
const counts=new Map()
let longest=0,operations=0
place(entry,'out')
for(const {list} of sections)for(const [id,k] of list){
 const route=path(g.edges,g.at,id)
 for(let i=1;i<route.length;i++){
  const edge=route.slice(i-1,i+1).sort().join('/')
  counts.set(edge,(counts.get(edge)||0)+1)
 }
 g.route=route.slice(1)
 let frames=0
 while(g.route.length){
  g.step(1/30)
  assert(++frames<900&&g.locate(g.pos.clone()))
 }
 longest=Math.max(longest,frames/30)
 assert.equal(g.at,id)
 const before=g.snapshot(),a=options(g.s,id)[k]
 if(g.s.writing||g.s.sounding){
  for(let j=0;j<12;j++)g.step(1)
  assert.deepEqual(g.snapshot(),before)
 }
 assert(g.command(k))
 for(let j=0;g.anim||g.pending;j++){assert(j<200);g.step(1/30)}
 assert.deepEqual(g.s,a.next)
 assert(g.locate(g.pos.clone()))
 homeFields(g.s,g.at)
 operations++
}
assert(g.s.link)
const visits=Math.max(...counts.values())
assert(visits<=2)
console.log({spans:crossings.size,walks,samples,operations,longest,visits})
