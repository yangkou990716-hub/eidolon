// SHOT=before or after to capture the same three views on either revision.
import {install,load,ready,compose} from './runtime.mjs'
import {journeyStart,options,search} from '../src/instrument.js'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
install(844,390)
const {ui}=await load('interface.js'),{g}=ui,{T,v,cam}=await load('world.js')
await ready()
ui.start(true)
let s=journeyStart,failed=[]
function ray(id,from,to,root=g.city.root){
 const dir=v(...to).sub(v(...from)),len=dir.length()
 const probe=new T.Raycaster(v(...from),dir.normalize(),0,len),meshes=[]
 probe.layers.enableAll()
 root.traverseVisible(m=>{if(m.isMesh&&m.geometry.attributes.tint)meshes.push(m)})
 const hit=probe.intersectObjects(meshes,false)[0]
 if(hit)failed.push([id,hit.point.toArray(),hit.object.position.toArray(),hit.object.name])
}
async function place(at,offset,eye,target){
 g.resetTo({s,at,count:24})
 g.manual=true;g.intro=0;g.step(.025)
 g.pos.add(v(...offset))
 assert(g.locate(g.pos.clone()),at)
 g.step(.025);g.city.root.updateMatrixWorld(true)
 if(!process.env.SHOT)return
 cam.position.set(...eye);cam.up.set(0,-1,0);cam.lookAt(...target);cam.updateMatrixWorld()
 g.photo(true)
 const dir='docs/clipping/'+at
 mkdirSync(dir,{recursive:true})
 await (await compose('')).jpeg({quality:91}).toFile(dir+'/'+process.env.SHOT+'.jpg')
}
for(const [id,k] of search(s,'a').list){
 if(id==='bolt'){
  await place(id,[-.31,0,0],[-60.5,-2.8,-82.5],[-60.53,-2.59,-86])
  ray(id,[-61,-2.35,-86],[-60,-2.35,-86])
 }
 s=options(s,id)[k].next
 if(id==='h'){
  await place(id,[-2.4,0,-.8],[-22,10,-105],[-26,13,-111])
  for(const x of [-26.6,-27])ray(id,[x,12,-110.8],[x,13.85,-110.8])
 }
}
await place('c',[0,0,2.55],[4,13,-19],[0,15,-23.2])
for(const x of [-1,0,1])ray('c',[x,15.75,-23.12],[x,16.29,-23.12],g.city.nodes.c.children[0])
assert.deepEqual(failed,[])
console.log('配重、翻橋外緣與初日階梯入口淨空通過')
