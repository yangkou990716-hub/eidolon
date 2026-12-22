import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {install,load,ready,$,compose} from './runtime.mjs'
import {liveBodyProbe} from '../tools/r04-live-body-probe.mjs'
const direct=process.argv.includes('--direct'),wide=process.argv.includes('--wide'),W=wide?960:390,H=wide?600:844
install(W,H)
const {ui}=await load('interface.js'),{g}=ui
const {journeyStart,search,options,path}=await load('instrument.js')
const {scene,T,v,ren,cam}=await load('world.js')
await ready()
const probe=liveBodyProbe(T,v,g,scene,{eligible:run=>run.at.startsWith('truss'),spacing:.29})
const Y=v(0,1,0),stick=$('stick'),out=process.env.OUTPUT??(wide?'results/optical-native-wide':process.argv.includes('--explore')?'results/optical-native-explore':'results/optical-native')
mkdirSync(out,{recursive:true})
let tm=0,feet=0
const changing=liveBodyProbe(T,v,g,scene,{eligible:q=>q.at.startsWith('truss')&&/^truss-(leaf|ray)-/.test(q.anim?.kind),spacing:.24,includeAnimation:()=>true})
const samples=[],legs=[],clips={},portable=[],decisions=[],orbits=[],rays=[]
let serial=0,clip=null
function beginClip(name){
 if(process.env.FILM!=='1')return
 const dir=out+'/'+name;mkdirSync(dir,{recursive:true});clip={name,dir};clips[name]=[]
}
function endClip(){clip=null}
const step=(sec=1/60)=>{
 for(let i=0;i<Math.ceil(sec*60);i++){
  g.step(1/60);tm+=1/60;serial++
  if(clip&&serial%5===0){
   g.photo(true)
   const frames=clips[clip.name];writeFileSync(clip.dir+'/'+String(frames.length).padStart(4,'0')+'.jpg',$('view').toBuffer('image/jpeg',83))
   frames.push({t:tm,at:g.at,pos:g.pos.toArray(),anim:g.anim?.kind??null,leaf:g.s.trussCrossLeaf})
  }
  if(!g.anim){
   assert(g.locate(g.pos.clone()),JSON.stringify([g.at,g.pos,'no support']))
   probe.take(tm);feet++
  }else if(serial%6===0)changing.take(tm,true)
 }
}
const pos=id=>v(g.p[id].x,g.p[id].y,g.p[id].z)
const open=(a,b)=>g.edges.some(([i,j])=>i===a&&j===b||i===b&&j===a)
function walk(id){
 const from=g.at,start=tm,d0=g.odometer
 const rt=path(g.edges,g.at,id);assert(rt,'no footway '+g.at+' → '+id)
 for(const stop of rt){
  const where=pos(stop)
  if(g.at===stop&&g.pos.distanceTo(where)<.40)continue
  const aim=()=>{
   const d=where.clone().sub(g.pos).applyQuaternion(g.frame().invert()).applyAxisAngle(Y,-g.cy)
   d.y=0;d.normalize()
   return {pointerId:1,clientX:54+d.x*38,clientY:H-64+d.z*38}
  }
  stick.onpointerdown(aim())
  for(let i=0;i<2400&&g.pos.distanceTo(where)>.32;i++){stick.onpointermove(aim());step()}
  stick.onlostpointercapture();step(.17)
  assert(g.at===stop&&g.pos.distanceTo(where)<.42,JSON.stringify([stop,g.at,g.pos]))
  if(stop.startsWith('truss'))samples.push({stop,position:g.pos.toArray()})
 }
 legs.push({from,to:id,start,end:tm,metres:g.odometer-d0,secs:tm-start})
}
function act(label,blocked=''){
 const first=tm,where=g.at
 ui.refresh()
 const b=$('dock').children.find(x=>x.textContent.includes(label));assert(b,[g.at,label])
 assert.equal(b['aria-disabled'],blocked?'true':'false',[g.at,label,b.title])
 if(blocked)assert.match(b.title,new RegExp(blocked))
 b.click()
 if(blocked){assert(!g.anim&&!g.pending);step(.30);return}
 assert(g.anim||g.pending)
 for(let i=0;i<1600&&(g.anim||g.pending||g.route.length);i++)step()
 assert(!g.anim&&!g.pending&&!g.route.length)
 step(.30)
 decisions.push({first,last:tm,where,label})
}
async function obtainFile(badQueries){
 const id=g.at,old=structuredClone(g.saved)
 ui.menu('transfer')
 const get=n=>[n,...(n.children||[]).flatMap(get)]
 const dom=get($('menu')),box=dom.find(n=>n.tagName==='TEXTAREA'),file=dom.find(n=>n.tagName==='INPUT')
 const apply=dom.find(n=>n.textContent==='讀入並取代進度'),down=dom.find(n=>n.textContent==='下載存檔')
 assert(box&&file&&apply&&down)
 const oldURL=URL.createObjectURL,nt=globalThis.setTimeout,blobs=[]
 URL.createObjectURL=b=>(blobs.push(b),oldURL(b))
 globalThis.setTimeout=(fn,ms)=>nt(fn,ms===30000?20:ms)
 try{down.click()}finally{URL.createObjectURL=oldURL;globalThis.setTimeout=nt}
 const raw=await blobs[0].text()
 writeFileSync(out+'/'+id+'-pose'+JSON.parse(raw).s.trussCrossLeaf+'-normal-download.json',raw)
 const real=JSON.parse(raw)
 assert.deepEqual(real,old)
 for(const [k,val] of badQueries){
  const altered=structuredClone(real)
  altered.s[k]=val;box.value=JSON.stringify(altered);apply.click()
  assert.match($('menu').textContent,/無法讀入/)
  assert.deepEqual(g.saved,real)
 }
 file.files=[new File([raw],'relay-vantage-normal-download.json',{type:'application/json'})]
 await file.onchange();apply.click()
 assert($('menu').hidden);assert.equal(g.at,id);assert.deepEqual(g.s,real.s)
 portable.push({id,pose:real.s.trussCrossLeaf,badQueries})
}
function explore(name,dx){
 if(!process.argv.includes('--explore'))return
 const el=$('view'),x=W/2,y=H/2,yaw=g.yaw,start=tm,d0=g.odometer
 const event=(u)=>({button:0,pointerType:'touch',pointerId:2,clientX:x+u*dx,clientY:y})
 el.onpointerdown(event(0))
 for(let i=1;i<=60;i++){el.onpointermove(event(i/60));step()}
 el.onpointerup(event(1));step(.45)
 assert(Math.abs(g.yaw-yaw)>.4,'the ordinary touch should freely orbit')
 assert.equal(g.odometer,d0)
 const rig=g.city.trussOptical.base.getWorldPosition(v())
 cam.updateMatrixWorld(true)
 orbits.push({name,start,end:tm,yaw:[yaw,g.yaw],labNDC:rig.project(cam).toArray()})
}
async function photo(name){
 if(process.argv.includes('--no-pictures'))return
 ui.refresh();ui.pins();ren.setSize(W,H,false);g.photo(true)
 await (await compose(ui.paint().svg,W,H)).png().toFile(out+'/'+name+'.png')
}
$('third').click();step(2)
const prep=search(journeyStart,'a',(s,a)=>s.water===2&&a.has('j')).list
for(const [id,k] of prep){walk(id);act(options(g.s,id)[k].label)}
walk('echoFork');act('敲高管');walk('echoGauge');act('讓真反響退開聲箍')
walk('echoExit');walk('echoPivot');walk('echoToe')
act('伸出一格管線');act('伸出一格管線');act('試扣兩支陷波')

const home=g.odometer,tForward=tm
for(const id of ['echoFootSocket','trussSill','trussLoad'])walk(id)
const forward={distance:g.odometer-home,time:tm-tForward}
const turn=g.odometer,tReverse=tm,reverse=[]
for(const id of ['trussSill','echoFootSocket','echoToe','echoPivot','echoExit']){
 const start=g.odometer,stamp=tm,from=g.at
 walk(id)
 reverse.push({from,id,distance:g.odometer-start,time:tm-stamp})
}
const backwards={distance:g.odometer-turn,time:tm-tReverse}
assert.equal(g.at,'echoExit')
const proof={forward,backwards,first:legs.filter(d=>['echoToe','echoFootSocket','trussSill'].includes(d.from)&&d.start>=tForward&&d.start<tReverse),reverse,feet,collision:probe.report.obstructions}
writeFileSync(out+'/old-return-pacing.json',JSON.stringify(proof,null,2));console.log(JSON.stringify(proof))
assert.equal(proof.collision.length,0)
