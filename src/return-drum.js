// Isolated design rig; no production hooks and no new permanent state.
// The return cord is a physical helical sleeve, not a direction button.
export const drum=Object.freeze({
 centre:[.55,-1.15],spoolRadius:.21,walkMin:.73,walkMax:1.26,
 shoulderSafe:.42, start:Math.atan2(1.15,-.55),
 centreHeight:.8,halfTravel:.48,heightTolerance:.035,oppositeAngleTolerance:.14
})
const PI=Math.PI
const diff=a=>Math.atan2(Math.sin(a),Math.cos(a))
const add=(a,b)=>a.map((v,i)=>v+b[i])
const within=(x,min,max)=>x>=min&&x<=max
const pitch=drum.halfTravel/PI
const limit=v=>Math.max(-PI,Math.min(PI,v))
const sleeve=w=>drum.centreHeight+limit(w)*pitch
export const collarY=[drum.centreHeight-drum.halfTravel,drum.centreHeight+drum.halfTravel]
const neutral=(reason='unarmed')=>({armed:false,w:0,last:null,y:sleeve(0),reason,caught:null})
export const idle=()=>neutral()
export function canTake(s,at){
 // Match the genuine installed service-line contract in truss-zone-rules.
 // Other legal older warrants must not mysteriously give this old socket an arm.
 return at==='echoFootSocket'&&s.study===1&&s.water===2&&s.echoLatch===1&&
  s.echoShunt===1&&!s.echoFace&&!s.final&&s.trussWarrant===226&&s.trussRelayAnchored===1&&
  s.trussKeyDone===1&&s.trussKeyQuarter===0&&!s.trussYoke&&s.trussLoop===1+(s.trussRelayService??0)
}
export const take=(s,at)=>canTake(s,at)?{...neutral('slack'),armed:true}:idle()
export const release=()=>neutral('released')
function local(p){
 const d=p.map((q,i)=>q-drum.centre[i]);return {a:Math.atan2(d[1],d[0]),r:Math.hypot(...d)}
}
export function trace(prior,p,{at,contact=true,h=0,speed=4.5}){
 if(!prior.armed)return prior
 if(at!=='echoFootSocket'||!contact||Math.abs(h)>.10)return neutral('left-footing')
 const {a,r}=local(p)
 if(!within(r,drum.walkMin,drum.walkMax))return {...neutral(r<drum.walkMin?'slack-centre':'slack-edge'),armed:true}
 if(prior.last==null){
  if(Math.abs(diff(a-drum.start))>.18)return {...neutral('find-cable-lead'),armed:true}
  return {...neutral('engaged'),armed:true,last:a}
 }
 const da=diff(a-prior.last)
 // Each real physics sub-step has a continuous support sample. A huge
 // segment cannot jump across the drum and magically wind it.
 if(!Number.isFinite(da)||Math.abs(da)>.66||speed<0)return {...neutral('reverse-to-lead'),armed:true}
 const w=limit(prior.w+da),y=sleeve(w),sign=Math.sign(w),target=sign>0?1:0
 const nearFar=Math.abs(diff(a-(drum.start+PI)))<=drum.oppositeAngleTolerance
 const closeY=sign!==0&&Math.abs(y-collarY[target])<=drum.heightTolerance
 // A table winding animation is insufficient: there must still be planted
 // support, the real terminal direction, and the matching physical height.
 if(nearFar&&closeY)return {armed:false,w,last:a,y,reason:'caught',caught:target}
 return {armed:true,w,last:a,y,reason:Math.abs(w)<.025?'engaged':'tension',caught:null}
}
export function applyCatch(s,at,position){
 if(!canTake(s,at)||position.reason!=='caught'||![0,1].includes(position.caught))return null
 const mode=position.caught
 return {...s,trussRelayService:mode,trussLoop:1+mode,trussView:1}
}
export function point(theta,r=1.04){
 return add(drum.centre,[r*Math.cos(drum.start+theta),r*Math.sin(drum.start+theta)])
}
export function cordPolyline(w,samples=36){
 return Array.from({length:samples+1},(_,i)=>{
  const k=i/samples,a=drum.start+k*w
  return [drum.centre[0]+drum.spoolRadius*Math.cos(a),sleeve(k*w),drum.centre[1]+drum.spoolRadius*Math.sin(a)]
 })
}
