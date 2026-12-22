import assert from 'node:assert/strict'
import {install,load,ready,$} from './runtime.mjs'
install(390,844)
const {ui}=await load('interface.js'),{g}=ui
const {journeyStart,options,search,path}=await load('instrument.js')
const {wedgeGraph}=await load('wedge.js')
const {wedgeNames,wedgeFields}=await load('wedge-zone-rules.js')
const {locate,profile}=await load('support.js')
const {v}=await load('world.js')
await ready()
$('third').click()
let s={...journeyStart,...wedgeFields}
for(const [i,k] of search(journeyStart,'a',u=>u.link).list)s=options(s,i)[k].next
g.resetTo({s,at:'hub'})
const plan=search(s,'wedgeSill',(s,a)=>s.wedgeStage===10&&a.has('hub'),5000,wedgeGraph).list
const pos=i=>v(g.p[i].x,g.p[i].y,g.p[i].z)
const tested=new Set(),visited=new Set()
function probe(){
 for(const [i,j,kind] of g.edges){
  if(!wedgeNames[j])continue
  const {start,length,distance,rise,width,dx,dz,co,si}=profile(g.p[i],g.p[j],kind)
  const key=i+'-'+j+'-'+(g.s.wedgeSocket||0)
  if(tested.has(key))continue
  tested.add(key)
  const steps=Math.ceil(distance/.044)
  for(const reverse of [false,true])for(const lateral of [0,-1,1,2,-2]){
   let id=reverse?j:i
   for(let step=0;step<=steps;step++){
    const f=reverse?1-step/steps:step/steps,t=f*distance
    const offset=(width/2-.49)*Math.sign(lateral)*Math.min(1,t/start,(distance-t)/(distance-start-length))*
      (Math.abs(lateral)===2?1-2*f:1)
    const along=t*dx-offset*dz,h=rise*Math.max(0,Math.min(1,(t-start)/length))
    const q=pos(i).add(v(co*along-si*h,si*along+co*h,t*dz+offset*dx))
    const hit=locate(g.ground,id,q)
    if(!hit||![i,j].includes(hit[1])){
     assert.fail([i,j,lateral,reverse,id,t,hit?.[1]].join(' '))
    }
    id=hit[1]
   }
  }
 }
}
let elapsed=0,max=0
const tick=()=>{g.step(1/30);elapsed+=1/30}
function walk(id){
 const route=path(g.edges,g.at,id);assert(route,id)
 for(const stop of route.slice(1)){
  visited.add(stop)
  const target=pos(stop),stick=$('stick')
  function aim(){
   const d=target.clone().sub(g.pos).applyQuaternion(g.frame().invert()).applyAxisAngle(v(0,1,0),-g.cy)
   d.y=0;d.normalize()
   return {pointerId:1,clientX:54+d.x*38,clientY:780+d.z*38}
  }
  stick.onpointerdown(aim())
  for(let n=0;n<900&&g.pos.distanceTo(target)>.30;n++){stick.onpointermove(aim());tick()}
  stick.onlostpointercapture()
  assert(g.at===stop&&g.pos.distanceTo(target)<.36,JSON.stringify([g.at,stop,g.pos]))
 }
}
for(const [id,k] of plan){
 probe()
 elapsed=0;walk(id);ui.refresh()
 max=Math.max(max,elapsed)
 const label=options(g.s,id)[k].label
 const button=$('dock').children.find(x=>x.textContent.includes(label))
 assert(button,label);button.click()
 for(let i=0;i<450&&(g.anim||g.pending||g.route.length);i++)tick()
 assert(!g.anim&&!g.pending&&!g.route.length)
}
probe()
elapsed=0
walk('hub')
max=Math.max(max,elapsed)
assert.equal(g.s.wedgeStage,10)
assert.equal(g.at,'hub')
for(const id in wedgeNames)assert(visited.has(id),id)
assert(max<23)
console.log('十二站實走，最長步行',max.toFixed(2),'秒，雙向中央、左右與斜線取樣',tested.size*10,'次')
