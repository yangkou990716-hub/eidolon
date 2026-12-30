import {engrave} from './wedgeDeck.js'
import {buildYard} from './wedgeYard.js'
import {group,Batch,PI,TAU,pearl,ivory,brass,slate,teal,old,gold,light,ink} from './world.js'
import {wedgeOpen,wedgeGraph} from './wedge.js'
import {wedgeNames,wedgeRadii,quarryOrigin,bearingForces,wedgeRelayCheck} from './wedge-zone-rules.js'
import {buildWedgeZoneModel} from './wedge-zone-model.js'
import {buildWedgeWitness} from './wedgeWitness.js'
import {buildWedgeYokeModel} from './wedge-yoke-model.js'
import {buildWedgeRelay} from './wedge-relay-model.js'
import {buildVantageModel} from './wedge-vantage-model.js'
import {buildCrossedLeaves} from './wedge-crossed-model.js'
import {buildOpticalModel} from './wedge-optical-model.js'

// Paired sloping cheeks carry a single hanging plumb. Its split V is also
// the district's chart mark. Keep the real crossed axle clear in front.
function stoneShears(sill){
 const b=new Batch()
 for(const side of [-1,1]){
  for(let j=0;j<10;j++){
   const x=side*(2.17+.44*j),y=j*1.5-2.8
   b.box(j%3?ivory:pearl,x,y,0,1.66,1.49,2.15,0,-side*.28)
    .box(slate,x+side*.66,y,.73,.52,1.51,1.24,0,-side*.28)
    .box(brass,x-side*.67,y,1.12,.13,1.52,.12,0,-side*.28)
   if(j%2===1)b.box(brass,x,y,1.12,.41,.41,.12,0,PI/4)
  }
  b.box(teal,side*6.42,11.73,.01,2.18,.91,2.58,0,-side*.28)
   .box(gold,side*6.6,12.22,0,2.26,.16,2.72,0,-side*.28)
   .hoop(brass,side*6,11.33,1.52,.79,.165,0)
   .hoop(light,side*6,11.33,1.56,.47,.041,0)
  for(const z of [-.38,.38]){
   b.box(brass,side*3.06,9.18,z,.095,7.29,.095,0,-side*.99)
    .box(brass,side*3.13,8.88,z,.046,7.36,.046,0,-side*.99)
  }
 }
 b.box(slate,0,-4.18,0,6.95,1.86,2.57)
  .box(brass,0,-3.54,0,7.12,.23,2.62)
  .hoop(gold,0,7.22,0,1.38,.13,0)
  .hoop(teal,0,7.22,0,1.13,.18,0)
  .box(light,0,7.22,0,.87,.87,.22,0,PI/4)
  .cyl(brass,0,4.77,0,.14,2.31,8,.65)
  .cyl(ivory,0,5.85,0,.65,.33,8)
 b.bake(sill,0,0,-11)
}

function landing(parent,id){
 const node=group(parent),r=wedgeRadii[id]||3.04,b=new Batch()
 node.userData.solids=[]
 b.cyl(old,0,-.64,0,r,.95,40,r-.14)
  .cyl(ivory,0,-.114,0,r,.23,48)
  .rim(brass,0,-.32,0,r+.02,.10,.072,48)
  .rim(slate,0,-.73,0,r+.05,.21,.31,48)
  .rim(brass,0,.012,0,r-.20,.07,.023,48)
  .rim(slate,0,.035,0,1.55,.43,.07,40)
  .rim(brass,0,.078,0,1.52,.055,.017,40)
  .rim(brass,0,.103,0,1.21,.05,.033,40)
  .cyl(ink,0,.056,0,1.18,.12,32)
  .rim(teal,0,.118,0,.97,.29,.014,32)
 for(let i=0;i<16;i++){
  const a=i*TAU/16,x=Math.sin(a),z=Math.cos(a)
  b.box(i%4?old:brass,x*(r-.56),.048,z*(r-.56),.09,.026,i%4?.15:.37,a)
  b.box(i%4?brass:light,x*1.35,.079,z*1.35,i%4?.04:.11,.019,.11,a+PI/4)
  if(!(i%2))b.box(light,x*.84,.133,z*.84,.07,.019,.07,a+PI/4)
 }
 for(const side of [-1,1])b.box(gold,side*.16,.125,0,.062,.017,.56,-side*.41)
 engrave(b,r)
 b.bake(node)
 return node
}

export function buildWedgeScene(parent,nodes){
 const region=group(parent),root=group(region,...quarryOrigin)
 root.rotation.z=PI
 for(const id in wedgeNames)nodes[id]=landing(region,id)
 stoneShears(nodes.wedgeSill)
 buildYard(nodes.wedgeSill)
 const args={root,nodes,Batch,group},cut=buildWedgeZoneModel(args)
 const witness=buildWedgeWitness(args),yoke=buildWedgeYokeModel(args)
 const relay=buildWedgeRelay(args),sight=buildVantageModel(args)
 const vane=buildCrossedLeaves(args,true)
 const leaves=buildCrossedLeaves(args),mirror=buildOpticalModel(args)
 cut.linkWitness(witness.parts)
 const solid=(id,x,z,r,active)=>nodes[id].userData.solids.push({x,z,r,active})
 for(let k=0;k<=4;k++)solid('wedgeLoad',-3.6+k*1.8,3.78,.94,s=>(s.wedgeSocket??0)===k)
 solid('wedgeLoad',-1.65,-7.05,1.01)
 solid('wedgePocket',1.78,1.84,.69,s=>!!s.wedgeKeyDone)
 region.traverse(m=>{if(m.isMesh)Object.assign(m.userData,{landmark:true,wedge:true})})
 // Keep the skyline and all long beams. In the opposite district, fittings
 // behind the existing haze need neither a colour pass nor a shadow pass.
 const hidden=[]
 let inside=false,bank
 function distant(mesh,r,d){
  if(!region.visible||inside===!!mesh.userData.wedge||r>22||d-r<82)return false
  hidden.push(mesh)
  mesh.visible=false
  return true
 }
 function update(s,t,id,anim,stable){
  for(const m of hidden)m.visible=true
  hidden.length=0
  inside=Object.hasOwn(wedgeNames,id)
  region.visible=wedgeOpen(stable)||!!(anim&&wedgeOpen(anim.next))
  if(bank)bank.position.x=region.visible?-118:0
  if(!region.visible)return
  nodes.wedgeSight.visible=wedgeRelayCheck(stable).tension
  nodes.wedgeCurl.visible=!!s.wedgeLoop
  cut.update(s,id,anim,stable,t)
  yoke.update(s);relay.update(s,stable);sight.update(stable,anim)
  vane.update(stable,anim)
  leaves.update(stable,anim);mirror.update(stable,anim)
  witness.update({s:stable,g:{edges:wedgeGraph.bridges(stable)},bearing:bearingForces(s)})
 }
 region.visible=false
 return {update,region,distant,gate:leaves,backdrop(o){bank=o}}
}
