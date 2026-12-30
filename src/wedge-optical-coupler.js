// Ray mechanics of the Wedge Gallery's side coupler; camera never enters.
// Units are metres. A wet mirror sends the reflected beam through the water film.
const v=(x,y,z)=>[x,y,z],mul=(p,k)=>p.map(x=>x*k),add=(p,q)=>p.map((x,i)=>x+q[i])
const sub=(p,q)=>add(p,mul(q,-1)),length=p=>Math.hypot(...p),unit=p=>mul(p,1/length(p))
const dot=(p,q)=>p.reduce((r,x,i)=>r+x*q[i],0)
const rt=(o,d,t)=>add(o,mul(d,t))
const inward=unit(v(1,.02,.125))
const mirrorCentre=v(4,1.72,.54),mirrorRadius=.55
const emitters=[v(0,1.28,.04),v(0,1.89,.04)]
const reflected=[unit(v(-.73,-.17,.55)),unit(v(-.42,.06,.83)),unit(v(-.23,.66,.71))]
const normals=reflected.map(x=>unit(sub(inward,x)))
// Snell at the fixed exit face. The three detents all face the receiver bank.
const exitNormal=unit(v(-.49,.33,.81))
function refract(ray){
 const tangent=mul(sub(ray,mul(exitNormal,dot(ray,exitNormal))),1.333)
 const square=1-dot(tangent,tangent)
 return square<0?null:add(tangent,mul(exitNormal,Math.sqrt(square)))
}
const axes=reflected.map(refract)
function plane(o,d,p,n){
 const denom=dot(d,n)
 if(Math.abs(denom)<1e-9)return null
 const t=dot(sub(p,o),n)/denom
 return t>0?t:null
}
function slab(o,d,min,max){
 let t0=.0005,t1=Infinity
 for(let i=0;i<3;i++){
  if(Math.abs(d[i])<1e-8){if(o[i]<min[i]||o[i]>max[i])return null;continue}
  const ts=[(min[i]-o[i])/d[i],(max[i]-o[i])/d[i]].sort((a,b)=>a-b)
  t0=Math.max(t0,ts[0]);t1=Math.min(t1,ts[1])
  if(t0>t1)return null
 }
 return t0
}
// Low and high are fixed physical receivers, away from the player's disk.
// Place the opaque false-bay buttress where the neutral mirror sends its beam.
const reflectedAt=(e,n)=>{
 const o=emitters[e],N=normals[n],t=plane(o,inward,mirrorCentre,N)
 return rt(o,inward,t)
}
const stumpMid=rt(reflectedAt(0,0),axes[0],1.55)
const stump={min:sub(stumpMid,v(.39,.43,.34)),max:add(stumpMid,v(.39,.43,.34))}
export const rig=Object.freeze({
 emitters,mirrorCentre,mirrorRadius,axes,normals,stump,
 targets:[
  {name:'低路抱閂',centre:rt(reflectedAt(0,1),axes[1],4.05),normal:axes[1],radius:.19},
  {name:'北肩抱閂',centre:rt(reflectedAt(1,2),axes[2],3.7),normal:axes[2],radius:.19}
 ]
})
export function transfer(height,tilt,visualTilt=null,visualSource=null){
 if(![0,1].includes(height)||![0,1,2].includes(tilt))throw RangeError('wrong physical detent')
 const o=visualSource??emitters[height],N=visualTilt===null?normals[tilt]:unit(visualTilt)
 const t=plane(o,inward,mirrorCentre,N),point=t===null?null:rt(o,inward,t)
 if(!point||length(sub(point,mirrorCentre))>mirrorRadius){
  return {port:null,reason:'rim',segments:[[o,rt(o,inward,5)]],N}
 }
 const bounce=refract(unit(sub(inward,mul(N,2*dot(N,inward)))))
 if(!bounce)return {port:null,reason:'internal',segments:[[o,point]],N}
 const solid=slab(point,bounce,stump.min,stump.max)
 const probes=rig.targets.map(p=>{
  const t=plane(point,bounce,p.centre,p.normal)
  return {name:p.name,t,miss:t===null?null:length(sub(rt(point,bounce,t),p.centre)),radius:p.radius}
 }).sort((a,b)=>(a.t??Infinity)-(b.t??Infinity))
 const active=probes.find(q=>q.t!==null&&q.miss<q.radius&&q.t<(solid??Infinity))
 const end=rt(point,bounce,active?.t??(solid??5.1)),reason=active?'receiver':solid!==null?'stone':'miss'
 return {port:active?.name??null,reason,N,segments:[[o,point],[point,end]],probes,solid}
}
export function lanes({leaf,keyDone,height,tilt,couple}){
 const emitted=transfer(height,tilt).port
 return {
  ground:leaf==='low'||!!couple&&emitted==='低路抱閂',
  top:!!keyDone&&(leaf==='high'||!!couple&&emitted==='北肩抱閂')
 }
}
export function safeToRetune(place,next){
 const support=lanes(next)
 return place==='wedgeSaddle'?support.ground:place==='wedgeNorth'?support.top:true
}
