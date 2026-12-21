import {mod} from './instrument.js'

// From above, +X is east and +Z is south. Only the gate has a radial span.
const loop=['ringGate','ringFirst','ringFar','ringLast']
const shores=['ringSouth','ringWest','ringNorth','ringEast']
const H=Math.PI/2
export const ringStart=Object.freeze({ringTurn:0,ringSteps:0})

// Exact quarter turns keep the sockets on their axes after repeated laps.
function rotate({x,y,z},turn){
 const q=mod(turn)
 if(q===0)return {x,y,z}
 if(q===1)return {x:-z,y,z:x}
 if(q===2)return {x:-x,y,z:-z}
 if(q===3)return {x:z,y,z:-x}
 const c=Math.cos(turn*H),s=Math.sin(turn*H)
 return {x:c*x-s*z,y,z:s*x+c*z}
}

// Same pose and edge format as instrument.js for rendering, ground and map.
// The outer shores stay put. During a turn neither radial span is walkable.
export function ringLayout(turn){
 const p={},edges=[]
 for(const [i,id] of loop.entries()){
  p[id]={id,...rotate({x:0,y:0,z:8},i+turn),r:0,a:-turn}
  const shore=shores[i]
  p[shore]={id:shore,...rotate({x:0,y:0,z:18},i),r:0,a:0}
  edges.push([id,loop[mod(i+1)],'span'])
 }
 if(Number.isInteger(turn))edges.push([loop[0],shores[mod(turn)],'span'])
 return {p,edges}
}

// Call after locate accepts a step. It switches floors at the bridge midpoint,
// but only a landing inside the next pier counts. Backtracking unwinds the lap.
export function ringLanding(s,floor,pos){
 const {p,rr}=floor
 if((pos.x-p.x)**2+(pos.z-p.z)**2>rr)return
 const i=loop.indexOf(p.id)
 if(i<0)return
 const delta=mod(i-s.ringSteps)
 if(delta!==1&&delta!==3)return
 const steps=s.ringSteps+(delta===1?1:-1)
 const dir=Math.abs(steps)===4?Math.sign(steps):0
 const next={...s,ringSteps:dir?0:steps,ringTurn:mod(s.ringTurn+dir)}
 return {next,dir}
}

// Sample from the original foot position, never from the preceding frame.
// Keep the signed direction across 0 ↔ 3 and carry the off-centre landing.
export function ringFrame(s,dir,start,fraction){
 const delta=dir*fraction
 const turn=s.ringTurn+delta
 const layout=ringLayout(Number.isInteger(turn)?mod(turn):turn)
 return {...layout,pos:rotate(start,delta),yawDelta:-delta*H}
}
