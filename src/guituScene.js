import {contacts,floors} from './guituTakes.js'
import {Batch,H,PI,v,teal,light,brass,gold,ink,smooth,clamp} from './world.js'
import {homeNames} from './guitu.js'
import {options} from './instrument.js'

const cyan=0x60e7ed
const point=p=>v(p.x,p.y,p.z)
// The contacts in the save determine the result. Also keep the actual
// footfall curve in live snapshots, so off-centre walks replay off-centre.
// Keep the sampled path outside the solver key. Even the full undo stack
// must fit into a portable save (1 MiB).
const traces=new WeakMap()
const track=s=>s.home&&!s.link&&(s.writing?'pen':s.tapes?1:null)
export function saveFootsteps(s){
 const line=traces.get(s)?.[track(s)]
 if(!line?.length)return {}
 const count=Math.min(line.length,384),steps=[]
 for(let i=0;i<count;i++){
  const p=line[Math.round(i*(line.length-1)/Math.max(1,count-1))]
  steps.push(Math.round(p.x*100),Math.round(p.y*100),Math.round(p.z*100))
 }
 return {steps}
}
export function readFootsteps({s,steps}){
 if(!track(s)||steps==null)return {}
 if(!Array.isArray(steps)||steps.length>384*3||!steps.length||steps.length%3||
   !steps.every(n=>Number.isInteger(n)&&Math.abs(n)<15000))return {}
 return {steps}
}
export function restoreFootsteps(d){
 const {steps}=readFootsteps(d)
 if(!steps)return
 const line=[]
 for(let i=0;i<steps.length;i+=3)line.push(v(steps[i]/100,steps[i+1]/100,steps[i+2]/100))
 traces.set(d.s,{[track(d.s)]:line})
}
function sample(g){
 const {s,anim:a}=g
 let data=traces.get(s)
 if(!data)traces.set(s,data={})
 if(s.writing&&!data.pen)data.pen=[point(g.p[contacts(s).origin])]
 if(a){
  if(traces.has(a.next)||a.next.home!==s.home)return
  const next={...data}
  if(a.next.writing)next.pen=[g.pos.clone()]
  if(s.writing&&a.next.tapes&&data.pen)next[1]=[...data.pen,g.pos.clone()]
  if(s.home===7&&!s.pawl&&a.next.pawl)next.front=data[1]
  traces.set(a.next,next)
 }else if(s.writing&&data.pen){
  const line=data.pen
  if(line.at(-1).distanceToSquared(g.pos)>.04){
   if(line.length===512)data.pen=line.filter((_,i)=>i%2===0)
   data.pen.push(g.pos.clone())
  }
 }
}
function plate(node,i){
 const b=new Batch().hoop(teal,0,.15,0,1.18,.095).hoop(brass,0,.156,0,1.35,.047)
 // One or two notches copy the two contacts onto the physical ring.
 for(const d of i===2?[-1,1]:[0]){
  b.box(cyan,d*.19,.17,.84,.17,.048,.65)
  b.box(light,d*.19,.17,1.23,.17,.052,.08)
 }
 return b.bake(node)
}
export function buildHome(root,nodes,model){
 const figures=[model.clone(),model.clone()]
 for(const m of figures)m.visible=false
 root.add(...figures)
 const rings={},lights={}
 for(const id of [...Object.keys(homeNames),'out','turn']){
  rings[id]=plate(nodes[id],['high','shoe','sill'].includes(id)?2:1)
  lights[id]=new Batch().box(cyan,0,.19,0,.56,.04,.56,PI/4)
    .box(ink,0,.22,0,.31,.04,.31,PI/4).bake(nodes[id])
  rings[id].visible=lights[id].visible=false
 }
 // Teeth below the two pivots and suspension under the carriage.
 for(const id of ['axis','blade','raft']){
  const b=new Batch()
  for(const side of [-1,1]){
   b.box(teal,side*1.86,-1.03,0,.33,.54,4.2)
   for(let i=-3;i<=3;i++)b.box(brass,side*1.86,-1.4,.61*i,.48,.33,.24)
  }
  b.hoop(gold,0,-1.24,0,1.78,.09).bake(nodes[id])
 }
 // A brass tongue on the arrival bridge and twin teeth on the rotating
 // fork show which impression will be carried to the opposite bank.
 const foot=new Batch().hoop(brass,0,.19,0,1.73,.075)
 for(const d of [-1,1])foot.box(cyan,d*.24,.2,1.64,.21,.05,.74)
 const mark=foot.bake(nodes.turn),print=mark.clone()
 nodes.inlet.add(print)
 const arm=new Batch()
 for(const d of [-1,1]){
  arm.box(teal,-4.86,-.6,1.32*d,5.39,.48,.24)
  for(let j=0;j<5;j++)arm.box(brass,-3.2-j*.87,-.29,1.32*d,.24,.42,.32)
 }
 const tongue=arm.bake(nodes.part)
 const stop=new Batch()
 for(const d of [-1,1])stop.cyl(teal,-2.67,.56,1.39*d,.135,1.22,10)
 stop.box(brass,-2.67,.95,0,.18,.16,2.89)
 const gate=stop.bake(nodes.beam)
 for(const m of [mark,print,tongue,gate])m.visible=false
 let last
 return g=>{
  const {s,p,anim:a}=g,h=s.home,n=a?.next,u=a?.ease||0
  const active=h&&!s.link&&s.shutter
  if(!active&&!last)return
  last=active
  mark.visible=print.visible=tongue.visible=!!active&&h===2
  const swing=+(s.pawl>0)
  tongue.rotation.y=PI*(swing+(a?(+(n.pawl>0)-swing)*u:0))
  mark.position.y=s.pawl===2?-.045:0
  gate.visible=!!active&&h===3
  const rise=q=>q.sounding===2?0:-1.36
  gate.position.y=rise(s)+(a&&!a.delta.home?(rise(n)-rise(s))*u:0)
  const visible=active?(h===8&&s.pawl===5?['blade']:floors[h]):[]
  for(const id in rings){
   const shown=visible.includes(id)
   if(homeNames[id])nodes[id].visible=shown
   rings[id].visible=shown
   lights[id].visible=shown&&options(s,id).length>0
  }
  for(const m of figures)m.visible=false
  if(!active)return
  sample(g)
  const paths=traces.get(s),done=n&&n.home>h
  function show(i,from,to,f,replay=false){
   const m=figures[i],t=clamp(f),line=replay&&paths?.[replay===true?1:replay]
   m.visible=true
   if(line?.length>1&&t<1){
    const x=t*(line.length-1),j=Math.floor(x)
    m.position.copy(line[j]).lerp(line[j+1],x-j)
   }else m.position.copy(point(p[from])).lerp(point(p[to]),t)
   m.rotation.z=H*(p[from].r*(1-t)+p[to].r*t)
   // Offset the occupied contact so the traveller never hides both silhouettes.
   const side=(i?1:-1)*1.26*smooth(clamp((t-.75)*4))
   if(g.at===to){
    const across=v(side,0,0).applyAxisAngle(v(0,1,0),g.cy).applyQuaternion(g.frame())
    m.position.add(across)
    return
   }
   m.position.x+=Math.cos(m.rotation.z)*side
   m.position.y+=Math.sin(m.rotation.z)*side
  }
  const b=s.sounding,c=n?.sounding
  switch(h){
  case 7:
   if(s.pawl||n?.pawl&&!done)show(1,'raft','relay',s.pawl?1:u,s.pawl?'front':true)
   if(!s.pawl&&n?.pawl)break
   // Both voices use the same physical recording and playback code.
  case 1:case 2:case 3:case 4:case 5:case 6:case 8:{
   const {from,to,ghost}=contacts(s)
   const target=done?ghost:contacts(n||s).ghost||ghost
   if(!target||!from)break
   const launch=a&&(!b||a.label==='回放殘影')
   const x=(h===2||h===8)&&to!==target&&target!=='eye'
   if(h===8&&target==='eye'&&launch)show(0,from,target,u)
   else if(h===5&&launch&&target!==to){
    // Diverge at the heel, before reaching the occupied pivot.
    if(from==='spur'&&u<.5)show(0,from,'heel',u*2)
    else show(0,'heel',target,from==='spur'?u*2-1:u)
   }else show(0,from,target,launch?u:1,true)
   if(x&&launch&&paths?.[1]&&u<1)figures[0].position.x=2*p[h===2?'part':'eye'].x-figures[0].position.x
   break
  }
  }
 }
}
