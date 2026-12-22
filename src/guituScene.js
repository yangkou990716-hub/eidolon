import {contacts,floors} from './guituTakes.js'
import {Batch,H,PI,v,teal,light,brass,gold,ink,smooth,clamp} from './world.js'
import {homeNames,takes} from './guitu.js'
import {options} from './instrument.js'

const cyan=0x60e7ed
const stations=[[],['out','turn'],['turn','part','inlet','sill'],
 ['inlet','part','sill','beam','catcher'],['catcher','low','high'],
 ['heel','axis','tooth'],['axis','brake','raft'],
 ['raft','relay','shoe','peg','blade'],['blade','hub']]
const point=p=>v(p.x,p.y,p.z)
// The contacts in the save determine the result. Also keep the actual
// footfall curve in live snapshots, so off-centre walks replay off-centre.
// On reload the same two contacts are joined along the centre of the span.
const traces=new WeakMap()
function sample(g){
 const {s,anim:a}=g
 let data=traces.get(s)
 if(!data)traces.set(s,data={})
 if(a){
  if(traces.has(a.next)||a.next.home!==s.home)return
  const next={...data}
  if(a.next.writing)next.pen=[g.pos.clone()]
  const bit=a.next.tapes&~s.tapes
  if(bit&&data.pen)next[s.home<=4?1:bit]=[...data.pen,g.pos.clone()]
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
 let last
 return g=>{
  const {s,p,anim:a}=g,h=s.home,n=a?.next,u=a?.ease||0
  const active=h&&!s.link&&s.shutter
  if(!active&&!last)return
  last=active
  const visible=active?(floors[h]||stations[h]):[]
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
   const m=figures[i],t=clamp(f),line=replay&&paths?.[1<<i]
   m.visible=true
   if(line?.length>1&&t<1){
    const x=t*(line.length-1),j=Math.floor(x)
    m.position.copy(line[j]).lerp(line[j+1],x-j)
   }else m.position.copy(point(p[from])).lerp(point(p[to]),t)
   m.rotation.z=H*(p[from].r*(1-t)+p[to].r*t)
   // Offset the occupied contact so the traveller never hides both silhouettes.
   const side=(i?1:-1)*.98*smooth(clamp((t-.75)*4))
   m.position.x+=Math.cos(m.rotation.z)*side
   m.position.y+=Math.sin(m.rotation.z)*side
  }
  function run(i,launch,held){
   if(launch||held)show(i,...takes[h][i],held?1:u,true)
  }
  const b=s.sounding,c=n?.sounding
  switch(h){
  case 1:case 2:case 3:case 4:{
   const {from,to,ghost}=contacts(s)
   const target=done?ghost:contacts(n||s).ghost||ghost
   if(!target||!from)break
   const launch=a&&(!b||a.label==='回放殘影')
   const x=h===2&&to!==target
   show(0,from,target,launch?u:1,true)
   if(x&&launch&&paths?.[1]&&u<1)figures[0].position.x=2*p.part.x-figures[0].position.x
   break
  }
  case 5:run(0,done||c,b);break
  case 6:run(0,c,b);break
  case 7:run(0,c===1,b&1);run(1,c&2,b&2);break
  case 8:show(0,'blade','blade',1)
  }
 }
}
