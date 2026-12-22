// A continuous title-to-sun, solver-assisted course using the real joystick
// and real dock controls. The solver chooses controls, never writes pose/save
// state. Reports repeatable virtual durations, not human exploration time.
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {install,load,ready,$} from './runtime.mjs'
import {extent,indexTriangles} from '../tools/r04-cylinder-mesh.mjs'
import {makePosedGeometry} from '../tools/r04-posed-geometry.mjs'
const MESH=process.env.R04_NATIVE_MESH==='1',CAD=process.env.R04_EXACT_POSE==='1',SHOTS=process.env.R04_POSE_SHOTS,FILES=process.env.R04_PRODUCTION_FILE_DIR
const [output,width='390',height='844']=process.argv.slice(2)
assert(output)
const W=+width,H=+height,dt=1/30
install(W,H)
const R=await load('instrument.js'),{v,T}=await load('world.js')
const {ui}=await load('interface.js'),{g}=ui
await ready()
const zones=R.regions.map((name,i)=>({zone:i,name,walkingM:0,walkingSec:0,mechanismSec:0,actions:[],visits:new Set()}))
const entries=[],pathTaken=[],headings=new Set(),Y=v(0,1,0),stick=$('stick')
let elapsed=0,floorChecks=0,segmentMetres=0,lastBody=null,cached=null
const bodyTrace={probedWalking:0,probedTransforming:0,byStation:{},byCommand:{},contacts:[],posedConfirmed:[]}
const {meshProof}=makePosedGeometry(T,v,g),previewed=new Set()
if(SHOTS)mkdirSync(SHOTS,{recursive:true})
const ancestry=(o,p)=>{for(let n=o;n;n=n.parent)if(n===p)return true;return false}
function testBody(phase){
 const at=g.at,kind=g.anim?.kind??null,roll=g.p[at].r*Math.PI/2,co=Math.cos(roll),si=Math.sin(roll)
 const foot=g.foot.toArray()
 if(lastBody&&lastBody.at===at&&lastBody.kind===kind&&Math.hypot(...foot.map((x,i)=>x-lastBody.foot[i]))<.24&&
    Math.abs(roll-lastBody.roll)<.060&&(!kind||elapsed-lastBody.elapsed<.12))return
 lastBody={at,kind,roll,foot,elapsed}
 const limits=extent(foot,co,si,.42,.45,1.98)
 if(!cached||cached.station!==at||cached.s!==g.s||kind||cached.kind||foot.some((x,i)=>Math.abs(x-cached.location[i])>2.7)){
  const margin=kind?.023:3.35, scope=limits.map((x,i)=>x+(i<3?-margin:margin))
  cached={station:at,location:foot,s:g.s,kind,
   index:indexTriangles(T,g.city.root,scope,{exclude:o=>ancestry(o,g.pilot.root)||ancestry(o,g.city.echoVigil?.parts.person),metadata:o=>{
    let a=o,indices=[]
    while(a&&a!==g.city.root){indices.push(a.parent?.children.indexOf(a));a=a.parent}
    return {treePath:indices.reverse()}
   }})}
 }
 const hits=cached.index.query(foot,co,si,.42,.45,1.98,true)
 const row=bodyTrace.byStation[at]??={steady:0,moving:0,candidates:0}
 if(kind){
  bodyTrace.probedTransforming++;row.moving++
  const k=at+'/'+kind, z=bodyTrace.byCommand[k]??={checked:0,candidates:0}
  z.checked++;if(hits.length)z.candidates++
 }else{bodyTrace.probedWalking++;row.steady++}
 if(hits.length){
  row.candidates++;bodyTrace.contacts.push({at,phase,kind,foot,roll,elapsed,state:g.s,hits})
  if(CAD)for(const hit of hits){
   const m=hit.mesh.treePath.reduce((a,i)=>a.children[i],g.city.root)
   if(!m?.isMesh)continue
   const proof=meshProof(m)
   if(!Object.values(proof.intersections).some(n=>n>0)&&!Object.values(proof.closedMeshVertices).some(n=>n>0))continue
   const item={at,zone:R.zones[at],phase,kind,foot,position:g.pos.toArray(),roll,elapsed,state:g.s,mesh:hit.mesh,proof}
   bodyTrace.posedConfirmed.push(item)
   const id=[at,kind||'steady',hit.mesh.treePath.join('-')].join('_')
   if(!SHOTS||previewed.has(id))continue
   previewed.add(id)
   g.photo(true);writeFileSync(SHOTS+'/'+id+'-normal.png',$('view').toBuffer('image/png'))
   const was=m.visible
   try{m.visible=false;g.photo(false);writeFileSync(SHOTS+'/'+id+'-without-fixture.png',$('view').toBuffer('image/png'))}
   finally{m.visible=was}
  }
 }
}
function tick(phase){
 const from=g.pos.clone(),zone=g.at
 g.step(dt);elapsed+=dt
 const r=zones[R.zones[g.at]]
 r.visits.add(g.at);if(!g.anim)headings.add(g.p[g.at].r)
 if(!g.anim){assert(g.locate(g.pos.clone()),'normal travel lost foot support '+g.at+' '+g.pos.toArray());floorChecks++}
 if(phase==='walk'){r.walkingSec+=dt;const d=g.pos.distanceTo(from);if(d<.61){r.walkingM+=d;segmentMetres+=d}}
 if(phase==='action')zones[R.zones[zone]].mechanismSec+=dt
 if(MESH)testBody(phase)
}
function board(id){
 const P=g.p[id],p=v(P.x,P.y,P.z),b=stick.getBoundingClientRect()
 let i=0
 for(;i<3700;i++){
  if(g.at===id&&g.pos.distanceTo(p)<.37||id==='end'&&g.ending)break
  const d=p.clone().sub(g.pos).applyQuaternion(g.frame().invert()).applyAxisAngle(Y,-g.cy)
  d.y=0;d.normalize()
  stick.onpointerdown({pointerId:1,clientX:b.x+b.width*.5+d.x*30,clientY:b.y+b.height*.5+d.z*30})
  tick('walk')
 }
 stick.onlostpointercapture();assert(i<3700,'not reached '+id+' from '+g.at+' '+g.pos.toArray())
 return g.pos.toArray()
}
function walk(target){
 const route=R.path(g.edges,g.at,target)
 assert(route,'no route '+g.at+' → '+target)
 for(let [i,id] of route.slice(1).entries()){
  segmentMetres=0
  const prior=route[i],begin=elapsed,coords=board(id)
  const from=R.zones[prior],to=R.zones[id],x={prior,id,from,to,walkSec:elapsed-begin,metres:segmentMetres,pose:coords}
  pathTaken.push(x)
  if(from!==to)entries.push(x)
 }
}
const fileFixture=[],children=o=>[o,...Array.from(o.children||[]).flatMap(children)]
async function download(label){
 if(!FILES)return
 const original=URL.createObjectURL,clock=globalThis.setTimeout
 let captured=null
 ui.menu('transfer')
 try{
  URL.createObjectURL=x=>{captured=x;return 'blob:r04-production-journey'}
  globalThis.setTimeout=()=>0
  const b=children($('menu')).find(x=>x.textContent==='下載存檔');assert(b);b.click()
 }finally{URL.createObjectURL=original;globalThis.setTimeout=clock}
 assert(captured instanceof Blob)
 const raw=await captured.text(),data=JSON.parse(raw)
 assert.equal(data.at,g.at);assert.deepEqual(data.s,g.s);assert.equal(data.count,g.count)
 writeFileSync(FILES+'/'+label+'.json',raw)
 ui.close();assert(!ui.paused)
 fileFixture.push({label,station:g.at,commands:g.count,state:g.s})
}
if(FILES)mkdirSync(FILES,{recursive:true})
$('third').click()
assert.equal(g.at,'a');assert.equal(g.count,0)
for(let n=0;n<60;n++)tick('intro')
const witness=(R.searchCore||R.search)(g.s,g.at,(s,area)=>s.final&&area.has('end')).list
assert(witness?.length)
for(const [at,k] of witness){
 walk(at)
 const op=R.options(g.s,at)[k],prev=g.count
 assert(op?.next,at+' action')
 if(FILES&&(['h','bolt','room'].includes(at)))await download('before-'+at+'-'+g.count+'-'+op.kind)
 ui.refresh();ui.pins();ui.paint()
 const btn=$('dock').children.find(x=>x.textContent.includes(op.label))
 assert(btn,op.label)
 btn.click();assert(g.anim||g.pending,op.label)
 for(let i=0;g.anim||g.pending;i++){assert(i<650,op.label);tick('action')}
 assert.equal(g.count,prev+1)
 assert.deepEqual(g.s,op.next)
 zones[R.zones[g.at]].actions.push({at,kind:op.kind,label:op.label,n:g.count})
}
assert(g.s.final)
await download('before-real-final-approach')
walk('end')
assert.equal(g.at,'end')
const out={scope:'normal title, actual joystick/dock callbacks, from empty progress, known solver-guided itinerary, not a human play duration or physical-device benchmark',
 viewport:[W,H],end:g.at,controls:g.count,elapsed,floorChecks,gravities:[...headings],entries,
 pathTaken,productionFileFixtures:fileFixture,bodyTrace:MESH?bodyTrace:undefined,zones:zones.map(({visits,...zone})=>({...zone,visits:[...visits]}))}
writeFileSync(output,JSON.stringify(out,null,2)+'\n')
console.log(JSON.stringify({controls:out.controls,elapsed,floorChecks,gravities:out.gravities,body:out.bodyTrace?{walk:out.bodyTrace.probedWalking,motion:out.bodyTrace.probedTransforming,candidates:out.bodyTrace.contacts.length,posedConfirmed:out.bodyTrace.posedConfirmed.length}:null,zones:out.zones.map(z=>({name:z.name,m:+z.walkingM.toFixed(2),time:+z.walkingSec.toFixed(2),act:+z.mechanismSec.toFixed(2),n:z.actions.length,nativeZoneCrossings:out.entries.filter(i=>i.to===z.zone).length}))},null,2))
