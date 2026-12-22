import {group,Batch,PI,TAU,pearl,ivory,brass,slate,teal,old,gold} from './world.js'
import {wedgeOpen,wedgeGraph} from './wedge.js'
import {wedgeNames,wedgeRadii,quarryOrigin,bearingForces,wedgeRelayCheck} from './wedge-zone-rules.js'
import {buildWedgeZoneModel} from './wedge-zone-model.js'
import {buildWedgeWitness} from './wedgeWitness.js'
import {buildWedgeYokeModel} from './wedge-yoke-model.js'
import {buildWedgeRelay} from './wedge-relay-model.js'
import {buildVantageModel} from './wedge-vantage-model.js'
import {buildCrossedLeaves} from './wedge-crossed-model.js'
import {buildOpticalModel} from './wedge-optical-model.js'

function landing(parent,id){
 const node=group(parent),r=wedgeRadii[id]||3.04,b=new Batch()
 node.userData.solids=[]
 b.cyl(old,0,-.64,0,r,.95,40,r-.14)
  .cyl(ivory,0,-.114,0,r,.23,48)
  .rim(brass,0,-.32,0,r+.02,.10,.072,48)
  .rim(slate,0,-.73,0,r+.05,.21,.31,48)
  .rim(brass,0,.012,0,r-.20,.07,.023,48)
  .rim(pearl,0,.035,0,1.52,.38,.07,32)
  .cyl(ivory,0,.056,0,1.18,.12,32)
  .rim(teal,0,.118,0,.88,.097,.014,32)
 for(let i=0;i<16;i++){
  const a=i*TAU/16,x=Math.sin(a),z=Math.cos(a)
  b.box(i%4?old:brass,x*(r-.46),.017,z*(r-.46),.09,.026,i%4?.15:.37,a)
  if(i%4===0)b.box(teal,x*.71,.124,z*.71,.11,.019,.11,a+PI/4)
 }
 for(const side of [-1,1])b.box(gold,side*.16,.125,0,.062,.017,.56,-side*.41)
 b.bake(node)
 return node
}

export function buildWedgeScene(parent,nodes){
 const region=group(parent),root=group(region,...quarryOrigin)
 root.rotation.z=PI
 for(const id in wedgeNames)nodes[id]=landing(region,id)
 const args={root,nodes,Batch,group},cut=buildWedgeZoneModel(args)
 const witness=buildWedgeWitness(args),yoke=buildWedgeYokeModel(args)
 const relay=buildWedgeRelay(args),sight=buildVantageModel(args)
 const leaves=buildCrossedLeaves(args),mirror=buildOpticalModel(args)
 cut.linkWitness(witness.parts)
 const solid=(id,x,z,r,active)=>nodes[id].userData.solids.push({x,z,r,active})
 for(let k=0;k<=4;k++)solid('wedgeLoad',-3.6+k*1.8,3.78,.94,s=>(s.wedgeSocket??0)===k)
 solid('wedgeLoad',-1.65,-7.05,1.01)
 solid('wedgePocket',-1.79,1.92,.69,s=>!!s.wedgeKeyDone)
 region.traverse(m=>{if(m.isMesh)m.userData.landmark=true})
 function update(s,t,id,anim,stable){
  region.visible=wedgeOpen(stable)||!!(anim&&wedgeOpen(anim.next))
  if(!region.visible)return
  nodes.wedgeSight.visible=wedgeRelayCheck(stable).tension
  nodes.wedgeCurl.visible=!!s.wedgeLoop
  cut.update(s,id,anim,stable,t)
  yoke.update(s);relay.update(s,stable);sight.update(stable,anim)
  leaves.update(stable,anim);mirror.update(stable,anim)
  witness.update({s:stable,g:{edges:wedgeGraph.bridges(stable)},bearing:bearingForces(s)})
 }
 region.visible=false
 return {update,region}
}
