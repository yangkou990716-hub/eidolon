import {Batch,group,brass,gold,ivory,ink,teal,light,H,PI,TAU} from './world.js'
import {gear,ticks,pillar} from './works.js'
import {stage,stations} from './xingshi.js'

// Mark the rotating tooth with turquoise and its fixed socket with brass.
// Each moving train is one batch. Nothing sits in the walking cylinder.
export function starRoom(root,nodes){
 const hall=group(root),stone=new Batch(),signs=[-1,1]
 const inlay=new Batch().rim(teal,0,.122,0,1.82,.12,.025,32).box(brass,0,.132,1.95,.18,.025,.67)
 const mark=inlay.bake(nodes.rim)
 for(const id in stations)if(id!=="rim")nodes[id].add(mark.clone())
 const ring=(parent,x,y,z,r,n)=>{
  const b=new Batch()
  gear(b,r,0,.34,4*n)
  ticks(b,r-.41,.22,n,ivory,.17,.41,.09)
  b.cyl(ink,0,0,0,.74,.58,16).cyl(brass,0,.3,0,.48,.26,12)
  b.box(teal,0,.26,r*.56,.52,.13,r*.86).cyl(light,0,.37,r-.45,.15,.12,8)
  return b.bake(parent,x,y,z)
 }
 const discs=group(hall,18.5,11,-79.6)
 discs.rotation.x=H
 const inner=ring(discs,0,.45,0,2.33,8),outer=ring(discs,0,0,0,4.08,8)
 new Batch().box(gold,0,.84,-2.14,.41,.12,.48).box(gold,-4.16,.44,0,.39,.14,.6)
  .rim(ivory,0,-.39,0,4.49,.22,.43,48).bake(discs)
 const selector=ring(hall,25,8.31,-74,3.6,3)
 const pin=ring(nodes.jack,0,-.7,0,3.4,4)
 // Twin ropes carry the platform and its transverse locking bar.
 const carrier=new Batch()
 for(const side of signs){
  const z=-74+side*3.65
  pillar(stone,37,-8,z,.43,23)
  stone.box(brass,37,15,z,.96,1,1.1)
  carrier.box(teal,0,0,side*3.65,.75,.95,.98)
 }
 stone.box(ivory,37,15,-74,.83,.62,7.4)
 const bar=carrier.box(brass,0,0,0,.58,.46,7.42).box(teal,0,.26,0,.44,.12,4).bake(hall,37,0,-74)
 const arm=group(hall,49,7.82,-83)
 const crank=ring(arm,0,0,0,4.2,7)
 new Batch().box(ink,0,0,3.6,1.87,.58,12)
  .box(brass,0,.32,3.6,.53,.17,12).cyl(ivory,0,.24,-3,1.8,1,20).bake(arm)
 stone.rim(brass,49,7,-83,9,.49,.57,64)
 pillar(stone,49,-10,-83,.97,17)
 const pawl=new Batch().box(teal,0,0,0,.68,.7,5).ball(gold,0,0,-2.5,.45).bake(hall,67,9,-86)
 const tub=new Batch().rim(brass,0,-1,0,3.3,.23,2,32).rim(teal,0,-2,0,3.29,.32,.27,32)
 for(const sign of signs){
  stone.box(brass,37,5,-104+sign*3.52,.21,25,.24)
  tub.box(ivory,0,-1,sign*3.34,.6,2.25,.62)
 }
 tub.bake(nodes.pan)
 const water=new Batch().rim(0x84c8c2,0,0,0,3.15,.52,.15,32).bake(nodes.pan)
 const weight=ring(nodes.pan,0,-2.55,0,3.72,4)
 const bevel=ring(hall,18.5,-1,-107,4.44,5)
 const dial=group(hall,18,2.2,-113)
 dial.rotation.x=H
 const bucket=ring(dial,0,0,0,3.55,4)
 new Batch().box(gold,-3.45,.55,0,.55,.18,.53).rim(ivory,0,-.3,0,3.95,.26,.33,36).bake(dial)
 const dog=new Batch().box(teal,0,0,0,4,.38,.57).box(gold,1.8,.24,0,.55,.18,.56).bake(hall,16,.6,-111)
 const cut=new Batch().rim(ivory,0,-.52,0,4.46,1.34,.56,40,.49,TAU-.98)
 cut.rim(brass,0,-.19,0,4.5,.19,.13,40,.49,TAU-.98)
 for(const k of signs)cut.box(gold,k*1.53,-.13,3.46,.19,.12,1.75,k*.43)
 cut.bake(nodes.iris)
 const nut=ring(hall,44,3.67,-88,3.49,4)
 const shaft=new Batch().cyl(ink,0,-9,0,1.04,17,16)
 for(let i=0;i<64;i++)shaft.save(0,-.6-i*.25,0,0,i*PI/8)
  .box(brass,0,0,1.04,.66,.17,.41,0,0,.5).restore()
 shaft.bake(nodes.iris)
 stone.bake(hall)
 return (s,display)=>{
  hall.visible=!!stage(display)
  for(const id in stations)nodes[id].visible=hall.visible
  if(!hall.visible)return
  inner.rotation.y=s.driver*H/2;outer.rotation.y=s.ring*H/2
  selector.rotation.y=s.clutch*TAU/3+s.ratio*H
  pin.rotation.y=s.pin*H;bar.position.y=9+4*s.beam
  arm.rotation.y=s.arm*H;crank.rotation.y=s.camber*TAU/7
  pawl.rotation.y=H*s.pawl
  water.visible=s.load>0;water.position.y=-1.87+s.load*.44
  weight.rotation.y=s.ballast*H
  bevel.rotation.y=s.drum*TAU/5
  bucket.rotation.y=s.wheel*H;dog.rotation.y=s.reverse*H
  nut.rotation.y=PI*s.nut+H*s.pitch
 }
}
