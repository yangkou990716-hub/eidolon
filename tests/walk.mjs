// Offline portrait touch-input audit. Setup may place the player; measurement never sets g.pos or g.route.
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {install,load,ready,$,compose} from './runtime.mjs'
import {eyeInside} from './walk-camera.mjs'
import {routes} from './walk-seeds.mjs'
import {names} from '../src/instrument.js'
install(390,844)
const {ui}=await load('interface.js'),{g}=ui,{T,v,cam}=await load('world.js')
await ready();ui.start(true)
const output=resolve(process.env.WALK_OUT||'../qa/walk'),rows=[],findings=[]
await mkdir(output,{recursive:true})
const pt=p=>v(p.x,p.y,p.z),xyz=p=>p.toArray().map(n=>+n.toFixed(3))
const stick=$('stick'),b=stick.getBoundingClientRect()
const event=(x=0,y=0)=>({pointerId:1,clientX:b.x+b.width/2+34*x,clientY:b.y+b.height/2+34*y})
async function record(row,kind,frame,detail={}){
 const sample=[frame,xyz(g.foot),xyz(cam.position)]
 const prev=row.latest?.[kind]
 if(prev&&prev.lastFrame===frame-1&&prev.detail.meshId===detail.meshId){
  prev.lastFrame=frame;prev.samples.push(sample);return
 }
 row.observations.push(kind)
 const file=[row.seed,row.from,row.to,row.profile,kind,frame].join('-')+'.jpg'
 const finding={file,kind,frame,lastFrame:frame,samples:[sample],seed:row.seed,from:row.from,to:row.to,profile:row.profile,
  detail,state:row.state,station:g.at,feet:xyz(g.foot),position:xyz(g.pos),camera:xyz(cam.position)}
 ;(row.latest??={})[kind]=finding;findings.push(finding)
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
 if(ray.intersectObjects(deck,false).length)return null
 // Hinge decks can be nested elsewhere; a single ray through a decorative seam is not an empty footprint.
 const nearby=[],box=new T.Box3()
 g.city.root.traverseVisible(m=>{
  if(!m.isMesh||!m.layers.mask||!m.geometry.attributes.tint)return
  if(!m.geometry.boundingBox)m.geometry.computeBoundingBox()
  if(box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).distanceToPoint(g.foot)<.65)nearby.push(m)
 })
 const y=up.clone().negate(),x=v(1,0,0).applyQuaternion(g.frame()),z=v(0,0,1).applyQuaternion(g.frame())
 for(const [h,k] of [[0,0],[-.12,0],[.12,0],[0,-.12],[0,.12]]){
  ray.ray.origin.copy(g.foot).addScaledVector(y,.24).addScaledVector(x,h).addScaledVector(z,k)
  if(ray.intersectObjects(nearby,false).length)return null
 }
 return 'rendered-floor'
}
async function traverse({s,a,b:other,id},reverse,profile){
 const [from,to]=reverse?[other,a]:[a,other]
 g.won=(from==='end');g.visited=['a',from];g.signals=[];g.stack=[];g.marks={}
 g.resetTo({s,at:from,count:20});g.intro=0;g.manual=true;g.keys={};g.stick=[0,0]
 g.time=0;g.yaw=g.cy=0;g.pitch=g.cp=.52;g.zoom=g.cz=17;g.step(.025)
 const start=pt(g.p[from]),end=pt(g.p[to]),up=v(0,1,0).applyQuaternion(g.frame())
 const flat=d=>d.addScaledVector(up,-d.dot(up))
 const delta=flat(end.clone().sub(start)),len=delta.length(),axis=delta.normalize()
 const side=up.clone().cross(axis),lane=g.ground[from].lanes.find(l=>[l.a.id,l.b.id].includes(to))
 assert(lane,'fixture requires a legally open physical lane')
 const offset=lane.width/2-.53
 const row={seed:id,from,to,profile,state:s,reached:false,observations:[],frames:0}
 const near=from===a?lane.start:lane.stop,far=len-(from===a?lane.stop:lane.start),span=far-near
 const l=profile==='centre'?0:profile==='right'?offset:-offset,r=profile==='diagonal'?offset:l
 const checkpoints=profile==='centre'?[]:[[near+.03*span,0],[near+.12*span,l],[far-.12*span,r],[far-.03*span,0]]
 row.checkpoints=[];rows.push(row)
 stick.onpointerdown(event())
 // Use feedback steering from the current pose; do not teleport or inject a graph route.
 for(let i=0;i<Math.ceil(len*14+75);i++){
  const local=g.pos.clone().sub(start),along=local.dot(axis)
  const c=checkpoints[0]||[len,0],across=local.dot(side)
  if(checkpoints.length&&Math.hypot(c[0]-along,c[1]-across)<.135){
   row.checkpoints.push({target:c,actual:[+along.toFixed(3),+across.toFixed(3)]});checkpoints.shift();continue
  }
  const dir=axis.clone().multiplyScalar(c[0]-along).addScaledVector(side,c[1]-across).multiplyScalar(1/.22).clampLength(0,1)
  dir.applyQuaternion(g.frame().invert()).applyAxisAngle(v(0,1,0),-g.cy)
  stick.onpointermove(event(dir.x,dir.z));g.step(.05);row.frames++
  if(along>=near&&along<=far){const d=+across.toFixed(3);row.minSide=Math.min(row.minSide??d,d);row.maxSide=Math.max(row.maxSide??d,d)}
  const inside=eyeInside(g.city.root,cam.position)
  if(inside)await record(row,inside.cut?'camera-cutaway':'camera-solid',row.frames,inside)
  const type=supported()
  if(type)await record(row,type,row.frames)
  if(!checkpoints.length&&g.at===to&&(flat(end.clone().sub(g.pos)).length()<.5||(to==='end'&&g.ending))){
   row.reached=true;break
  }
 }
 stick.onlostpointercapture()
 if(lane.kind==='oneway'&&reverse){
  // 仍實走四個反向剖面，確認只能退到棘齒，沒有穿越或提早卡住。
  const distance=g.pos.clone().sub(start).dot(axis)
  assert(!row.reached&&g.at===from&&distance<len/2&&distance>=len/2-.12,
   '單向橋逆走應停在棘齒前 '+profile+' '+distance)
  row.ratchet=true
 }else if(!row.reached)await record(row,'stalled',row.frames)
 delete row.latest
}
const seeds=routes().filter(x=>!process.env.WALK_SEED||process.env.WALK_SEED.split(',').includes(x.id))
assert(seeds.length,'no requested route fixtures')
for(const seed of seeds)for(const reverse of [false,true])for(const profile of ['centre','left','right','diagonal'])
 await traverse(seed,reverse,profile)
const report={renderer:'Node/WASM 390x844 synthetic touch; not Safari',rows,findings}
await writeFile(join(output,'report.json'),JSON.stringify(report)+'\n')
console.log('已抵達 / 嘗試',rows.filter(r=>r.reached).length,'/',rows.filter(r=>!r.ratchet).length,'｜逆向止退',rows.filter(r=>r.ratchet).length,'｜觀測',findings.length,'｜',output)
for(const f of findings)console.log(f.kind,names[f.from]+'→'+names[f.to],f.profile,'腳',f.feet,'鏡頭',f.camera,f.file)
if(findings.some(f=>f.kind!=='camera-cutaway')&&!process.argv.includes('--report-only'))process.exitCode=1
