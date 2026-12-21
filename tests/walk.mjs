// Offline portrait touch-input audit. Setup may place the player; measurement never sets g.pos or g.route.
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {install,load,ready,$,compose} from './runtime.mjs'
import {journeyStart,options,search,names} from '../src/instrument.js'
install(390,844)
const {ui}=await load('interface.js'),{g}=ui,{T,v,cam}=await load('world.js')
await ready();ui.start(true)
const output=resolve(process.env.WALK_OUT||'../qa/walk'),rows=[],findings=[]
await mkdir(output,{recursive:true})
const pt=p=>v(p.x,p.y,p.z),xyz=p=>p.toArray().map(n=>+n.toFixed(3))
const stick=$('stick'),b=stick.getBoundingClientRect()
const event=(x=0,y=0)=>({pointerId:1,clientX:b.x+b.width/2+34*x,clientY:b.y+b.height/2+34*y})
async function record(row,kind,frame){
 if(row.observations.includes(kind))return
 row.observations.push(kind)
 const file=[row.seed,row.from,row.to,row.profile,kind].join('-')+'.jpg'
 findings.push({file,kind,frame,seed:row.seed,from:row.from,to:row.to,profile:row.profile,
  state:row.state,station:g.at,feet:xyz(g.foot),position:xyz(g.pos),camera:xyz(cam.position)})
 g.photo(true);ui.refresh();ui.pins()
 await (await compose(ui.paint().svg)).jpeg({quality:82}).toFile(join(output,file))
}
function supported(){
 if(!g.locate(g.pos.clone()))return 'logical-floor'
 const up=v(0,1,0).applyQuaternion(g.frame())
 const ray=new T.Raycaster(g.foot.clone().addScaledVector(up,.24),up.negate(),0,.52)
 ray.layers.enableAll()
 const deck=[]
 for(const root of [g.city.nodes[g.at].children[0],...g.city.links.values()])
  root.traverseVisible(m=>{if(m.isMesh&&m.layers.mask)deck.push(m)})
 return ray.intersectObjects(deck,false).length?null:'rendered-floor'
}
async function traverse({s,a,b:other,id},reverse,profile){
 const [from,to]=reverse?[other,a]:[a,other]
 g.resetTo({s,at:from,count:20});g.intro=0;g.manual=true;g.keys={};g.stick=[0,0]
 g.time=0;g.yaw=g.cy=0;g.pitch=g.cp=.52;g.zoom=g.cz=17;g.step(.025)
 const start=pt(g.p[from]),end=pt(g.p[to]),up=v(0,1,0).applyQuaternion(g.frame())
 const flat=d=>d.addScaledVector(up,-d.dot(up))
 const delta=flat(end.clone().sub(start)),len=delta.length(),axis=delta.normalize()
 const side=up.clone().cross(axis),lane=g.ground[from].lanes.find(l=>[l.a.id,l.b.id].includes(to))
 assert(lane,'fixture requires a legally open physical lane')
 const offset=lane.width/2-.53
 const row={seed:id,from,to,profile,state:s,reached:false,observations:[],frames:0}
 rows.push(row)
 stick.onpointerdown(event())
 // Use feedback steering from the current pose; do not teleport or inject a graph route.
 for(let i=0;i<Math.ceil(len*14+75);i++){
  const local=g.pos.clone().sub(start),along=local.dot(axis),progress=along/len
  const sign=profile==='left'?-1:profile==='right'?1:profile==='diagonal'?Math.max(-1,Math.min(1,4*progress-2)):0
  const targetSide=sign*offset*Math.min(1,Math.max(0,along+1)/2,Math.max(0,len-along)/2)
  const dir=axis.clone().multiplyScalar(Math.min(1,Math.max(0,len-along)))
   .addScaledVector(side,Math.max(-1,Math.min(1,2*(targetSide-local.dot(side))))).normalize()
  dir.applyQuaternion(g.frame().invert()).applyAxisAngle(v(0,1,0),-g.cy)
  stick.onpointermove(event(dir.x,dir.z));g.step(.05);row.frames++
  const type=supported()
  if(type)await record(row,type,i)
  if(g.at===to&&(flat(end.clone().sub(g.pos)).length()<.5||(to==='end'&&g.ending))){
   row.reached=true;break
  }
 }
 stick.onlostpointercapture()
 if(!row.reached)await record(row,'stalled',row.frames)
}
let s=journeyStart
for(const [at,k] of search(s,'a').list){if(at==='room')break;s=options(s,at)[k].next}
const seeds=[{id:'sky',s,a:'i',b:'door'},{id:'window',s,a:'door',b:'room'}]
for(const seed of seeds)for(const reverse of [false,true])for(const profile of ['centre','left','right','diagonal'])
 await traverse(seed,reverse,profile)
const report={renderer:'Node/WASM 390x844 synthetic touch; not Safari',rows,findings}
await writeFile(join(output,'report.json'),JSON.stringify(report,null,2)+'\n')
console.log('已抵達 / 嘗試',rows.filter(r=>r.reached).length,'/',rows.length,'｜觀測',findings.length,'｜',output)
for(const f of findings)console.log(f.kind,names[f.from]+'→'+names[f.to],f.profile,f.position,f.file)

