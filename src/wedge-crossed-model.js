// Shared legal rotation drives both the real output and the observed load.
import {T,v} from './world.js'
import {basis,transit,shelves,geometry} from './wedge-crossed-leaves.js'
const oldStone=0x253646,dark=0x101b28,metal=0xd49742,ivory=0xe6d6b8,blue=0x296165
export function buildCrossedLeaves({Batch,group,nodes},vane=false){
 const actual=vane?group(nodes.wedgeSight,-1.2,.94,-1.09):group(nodes.wedgeSill,-1.13,1.86,-4.65)
 if(vane)actual.scale.setScalar(.43)
 const part=group(actual),stand=group(actual)
 // The whole moving envelope is outside both possible walking deck envelopes.
 // Deep basalt columns connect the assembly below the entry lip.
 new Batch().box(oldStone,0,-1.86,0,.56,3.22,.85)
  .box(dark,0,-1.47,.59,.44,.33,1.42).box(oldStone,0,-2.80,.98,1.25,.54,2.45)
  .hoop(metal,0,0,0,1.50,.075,Math.PI/2,0,32).box(metal,-1.52,0,0,.23,.12,.12)
  .box(metal,1.52,0,0,.23,.12,.12).bake(stand)
 new Batch().hoop(blue,0,0,0,1.66,.064,0,0,32)
  .box(blue,0,1.66,0,.12,.20,.12).box(blue,0,-1.66,0,.12,.20,.12)
  .box(blue,0,0,-1.66,.10,.10,.20).bake(stand)
 new Batch().box(ivory,.53,0,0,1.17,.213,.33)
  .box(dark,-.32,0,0,.60,.234,.44)
  .box(metal,1.09,.103,0,.25,.29,.32)
  .box(ivory,1.238,.11,0,.135,.071,.101)
  .box(blue,.53,.125,.031,.67,.034,.042)
  .box(blue,.27,.128,-.065,.22,.034,.062).bake(part)
 const guards=shelves.map((s,i)=>{
  const g=group(actual,...s.centre)
  // Each receiver exposes real cheek geometry around a recognisable aperture.
  g.rotation.y=i?0:Math.PI/2
  new Batch().box(oldStone,0,-.14,0,.48,.17,.20)
   .box(i?blue:metal,-.19,0,0,.091,.34,.23).box(i?blue:metal,.19,0,0,.091,.34,.23)
   .box(dark,0,.19,0,.51,.093,.18).bake(g)
  return group(g,0,-.135,.13)
 })
 const lockElbow=group(guards[0].parent,.15,.18,.09)
 new Batch().box(oldStone,-.15,0,0,.44,.085,.19).box(ivory,-.37,0,0,.13,.069,.16).bake(lockElbow)
 const pins=guards.map(g=>new Batch().box(ivory,0,0,0,.048,.097,.051).bake(g))
 // Observer can distinguish the two fulcrums without the near-body
 // atmospheric cutaway turning rings into unrelated silhouettes.
 part.traverse(o=>{if(o.isMesh)o.userData.instrument=true})
 for(const g of guards)g.parent.traverse(o=>{if(o.isMesh)o.userData.instrument=true})
 const M=new T.Matrix4()
 const assign=m=>part.quaternion.setFromRotationMatrix(M.makeBasis(...m.map(p=>v(...p))))
 function update(display,anim){
  const i=(vane?display.wedgeVane:display.wedgeCrossLeaf)??0
  let read=geometry(basis[i]),m=basis[i]
  if(anim?.kind?.startsWith(vane?'wedge-vane-':'wedge-leaf-')){
   const axis=anim.kind.split('-')[2],sign=anim.kind.endsWith('minus')?-1:1
   const blend=transit(i,axis,sign,anim.ease)
   read=blend;m=blend.visual
  }
  assign(m)
  lockElbow.rotation.z=display.wedgeKeyDone ? -.96 : 0
  for(let i=0;i<pins.length;i++)pins[i].position.y=read.engaged===shelves[i].name ? .15 : 0
  return read
 }
 const witnessPoints=()=>[part.localToWorld(v(.58,.15,.03)),...guards.map(g=>g.parent.getWorldPosition(v()))]
 return {root:actual,crossLeaf:part,guards,update,witnessPoints}
}
