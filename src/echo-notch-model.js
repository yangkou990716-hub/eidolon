import {buildEchoWitnessArt} from './echoWitnessArt.js'
import {buildEchoNotchArt} from './echoNotchArt.js'
import {clamp,PI,brass,teal,light,ink,gold} from './world.js'
import {echoNotchMeasure} from './echo-notch-rules.js'
// A single fixed witness before and after the gravity turn. The copper
// channels are formed by the same authored centerline supplying the phase.
export function buildEchoNotchModel({root,Batch,group}){
 const g=group(root),index=group(g,126.2,27.2,-94.1)
 index.name='echo-notch-fixed-ring-and-diamond'
 const witness=buildEchoWitnessArt({index,Batch,group})
 const art=buildEchoNotchArt({root:g,Batch,group})
 function update(s,t,ready,reduce=false){
  g.visible=!!ready
  if(!ready)return
  const m=echoNotchMeasure(s)
  art.update({measurement:m,face:s.echoFace||0,latched:s.echoShunt||0,t,reduce})
  witness.update({peak:m.peak,t,reduce})
 }
 return {update,index,part:g}
}
