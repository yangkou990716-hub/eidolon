import {isWedge} from './wedge-zone-rules.js'
import {wedgeOpen} from './wedge.js'

// Preserve the six original region indices, including saved checkpoints.
// Only expose the seventh chart while the west approach exists.
export const chartCount=s=>wedgeOpen(s)?7:6
export function filterQuarry(s,shown){
 if(!wedgeOpen(s))for(const id of shown)if(isWedge(id))shown.delete(id)
}
export function wedgeMark(a,lit,{line,poly,ring,gold,ice,dim,ink}){
 const rim=lit?gold:dim,stone=lit?ice:dim
 let svg='<g data-site="楔岩索廊">'
 const mid=a(0,3.6,0)
 for(const d of [-1,1]){
  const eye=a(3.2*d,6,0)
  svg+=poly([a(.52*d,.08,0),a(1.55*d,.08,0),a(3.92*d,6.45,0),a(2.69*d,6.45,0)],ink,stone,1.6)
  svg+=line(eye,mid,rim,1.4)+ring(eye[0],eye[1],2.5,rim,1.5,ink)
 }
 return svg+poly([a(0,4.6,0),a(.89,3.6,0),a(0,1.3,0),a(-.89,3.6,0)],rim,ink,1)+'</g>'
}
