// Presentation-only bridge between the authored acoustic model and its
// instrument. No changes to camera, input, collision, route or save state.
const Ink=0x192534, Brass=0xc99450, Gold=0xeaca8c, Ivory=0xffdf86,
 Slate=0x556976, Blue=0x84c8c2, Copper=0xd49742, Shade=0x6c5140
const TAU=2*Math.PI,TAU_OVER_N=TAU/16
const clamp=(n,l,h)=>Math.max(l,Math.min(n,h))
const attached=(e,a,b)=>e.some(([x,y])=>x===a&&y===b||x===b&&y===a)
const sig={
 foot:['echoToe','echoFootSocket'],
 wall:['echoWall','echoSideSocket']
}
export const notchWords={
 observe:'圓孔、菱孔各傳一道波，合尺量的是它們總共推了多少。',
 moving:'合尺還越過刻痕。讓箍耳停穩，不用搶在某一聲時按扣。',
 quiet:'兩道波還在，合尺已留在兩刻之間。扣環還沒扣上。',
 opening:'箍扣正在落位。承重棧完全扣住前，對岸仍不能走。',
 attached:'承重栓已落定，近身棧面和對岸同向。現在可走。',
 probe:'兩個孔都會響；但哪一側能走，要看腳下承重栓，不看誰的聲音較大。'
}
// The fallback coefficients are the original echoNotchMeasure contract.
// Prefer explicit amplitudes and limit on the provider when available.
export function describeNotch(m,{face=0,edges=[],pending=false,
 amplitudes=m?.amplitudes??[1,.93],gateLimit=m?.gateLimit??.16}={}){
 if(!m||!Number.isFinite(m.phase)||!Number.isFinite(m.peak)||!Number.isFinite(gateLimit)||gateLimit<=0||
 !Array.isArray(amplitudes)||amplitudes.length!==2||!amplitudes.every(n=>Number.isFinite(n)&&n>=0))return null
 const pair=face===1?sig.wall:sig.foot,linked=attached(edges,...pair)
 const strength=m.peak,quiet=!!m.cancelled
 return {phase:m.phase,strength,amplitudes,gateLimit,linked,quiet,face:face===1?1:0,
  stage:linked?'attached':pending?'opening':quiet?'quiet':'moving'}
}
export function notchSamples(readout,offset=0,intervals=16){
 if(!readout||!Number.isInteger(intervals)||intervals<2)return []
 const {phase,amplitudes:[a,b]}=readout
 return Array.from({length:intervals+1},(_,n)=>{
  const t=offset+TAU*n/intervals,p=a*Math.cos(t),q=b*Math.cos(t+phase)
  return [p,q,p+q]
 })
}
export function notchCueMode(at,{inspect=false,committed=false}={},readout){
 if(!readout)return null
 const atLever=at==='echoToe'||at==='echoWall'
 if(inspect)return notchWords[atLever?readout.stage:at==='echoFootSocket'||at==='echoSideSocket'?'probe':'observe']
 if(!committed||!atLever)return null
 return notchWords[readout.stage]
}

export function buildNotchReadout({root,anchor,Batch,group,offset=0,
  mounts=[{side:1,x:1.97,y:.10,z:.16},{side:-1,x:-1.97,y:.10,z:-.16}]}){
 const housing=group(anchor||root)
 housing.name='雙支陷波・雙面合尺'
 const parts=[], rows=[.42,0,-.42],inks=[Blue,Copper,Ivory]
 const pitch=.14,amp=.12
 for(const mount of mounts){
  const {side=1,x=0,y=0,z=0,yaw=side===-1?Math.PI:0}=mount
  const frame=group(housing,x+offset,y,z)
  frame.rotation.y=yaw
  const bezel=new Batch().box(Ink,0,0,0,2.64,1.53,.112)
   .box(Brass,-1.25,0,.035,.076,1.45,.096).box(Brass,1.25,0,.035,.076,1.45,.096)
   .box(Brass,0,-.72,.035,2.46,.072,.096).box(Brass,0,.72,.035,2.46,.072,.096)
   .hoop(Blue,-1.087,rows[0],.075,.069,.025,0,0,12)
   .box(Copper,-1.087,rows[1],.09,.115,.115,.046,0,Math.PI/4)
   .box(Ivory,-1.087,rows[2]-.03,.09,.118,.025,.052)
   .box(Ivory,-1.087,rows[2]+.03,.09,.118,.025,.052)
  // Engraved zero lines and a fixed timing notch. Distinguishable without colour.
  for(const yy of rows)bezel.box(Slate,.096,yy,.071,2.104,.018,.012)
  for(const xx of [-1.16,1.16])for(const yy of [-.625,.625])
   bezel.hoop(Shade,xx,yy,.09,.035,.017,0,0,6)
  bezel.box(Gold,.088,.63,.087,.026,.11,.044)
  // Lock witness at the right margin: open two leaves vs a single through-pin.
  bezel.box(Slate,1.11,-.42,.074,.16,.104,.018)
  bezel.bake(frame)
  // Each complete row is one mesh, not one draw call per mark. A mark
  // translates rigidly, so update Y positions without rebuilding normals,
  // colours or index storage. Both renderers read normal buffer geometry.
  const pips=rows.map((yy,ri)=>{
   const pin=new Batch(),spans=[]
   for(let i=0;i<15;i++){
    const x=(i-7)*pitch+.084,start=pin.p.length
    if(ri===0)pin.ball(inks[ri],x,yy,.128,.062,.062,.025,8)
    if(ri===1)pin.box(inks[ri],x,yy,.128,.096,.096,.047,0,Math.PI/4)
    if(ri===2)pin.box(inks[ri],x,yy,.128,.125,.061,.055)
    spans.push([start,pin.p.length])
   }
   const mesh=pin.bake(frame)
   const positions=mesh.geometry.attributes.position
   mesh.geometry.userData.livePosition=true
   mesh.geometry.computeBoundingSphere()
   mesh.geometry.boundingSphere.radius+=.28
   return {mesh,positions,spans,base:positions.array.slice(),last:null}
  })
  const ranges=[-1,1].map(sign=>new Batch().box(Gold,0,0,0,.058,.021,.056).bake(frame,1.113,-.42+sign*.08,.102))
  const through=new Batch().cyl(Ivory,0,0,0,.036,.179,10).bake(frame,1.113,-.42,.132)
  const rim=new Batch().box(Blue,0,0,0,.083,.055,.070).bake(frame,1.113,-.42,.12)
  const gauge=new Batch().box(Copper,0,0,0,.057,1,.028).bake(frame,1.113,-.42,.125)
  for(const node of [frame,...frame.children]){node.userData.instrument=true;node.userData.notchReading=true}
  parts.push({frame,pips,ranges,through,rim,gauge})
 }
 let previous=null
 const motionPeriod=3.3
 function update({measure,face,edges,ready=true,reduce=false,t=0,pending=false,amplitudes,gateLimit}={}){
  const data=ready?describeNotch(measure,{face,edges,pending,amplitudes,gateLimit}):null
  housing.visible=!!data
  if(!data){previous=null;return null}
  const time=Number.isFinite(t)?t:0
  // Reduced motion leaves a full cycle visible simultaneously. The printed
  // zero tracks are fixed to the same instrument in either world orientation.
  const phase=reduce?0:TAU*(((time%motionPeriod)+motionPeriod)%motionPeriod)/motionPeriod-7*TAU_OVER_N
  const frame=notchSamples(data,phase,16)
  for(const p of parts){
   p.pips.forEach(({positions,spans,base},n)=>{
    const row=p.pips[n], offsets=frame.slice(1,-1).map(tuple=>amp*tuple[n])
    if(row.last&&offsets.every((k,i)=>k===row.last[i]))return
    const array=positions.array
    for(const [i,[start,end]] of spans.entries())
     for(let at=start+1;at<end;at+=3)array[at]=base[at]+offsets[i]
    positions.needsUpdate=true;row.last=offsets
   })
   const nearSpan=Math.min(.17,.072*data.strength/data.gateLimit)
   p.gauge.visible=!data.linked;p.gauge.scale.y=Math.max(.016,nearSpan*2)
   p.rim.visible=data.quiet&&!data.linked
   p.through.visible=data.linked
  }
  previous={...data,frame:frame.slice(1,-1)}
  return previous
 }
 return {update,status:()=>previous,parts:{housing,frames:parts}}
}

// Install at a single fixed witness and at its two mechanical repeaters. The
// fixed assembly does not inherit either gravity panel's ninety-degree roll.
export function buildNotchStory({root,index,nodes,Batch,group}){
 const wall=buildNotchReadout({root,anchor:index,Batch,group})
 const repeaters=['echoToe','echoWall'].map(id=>{
  if(!nodes[id])return null
  // The two control disks have an incoming lane on local -X and an
  // outgoing lane on -Z. Keep the whole two-sided readout on the idle +X
  // rim, not just the brass foot outside the walkable disk. Both boards
  // inherit their station gravity; this has no footprint/camera change.
  const post=group(nodes[id],4.20,1.42,.18)
  post.name='notch-repeater:'+id
  new Batch().box(Ink,0,-.80,0,.39,1.22,.30)
   .box(Brass,0,-1.35,0,.58,.12,.49)
   .cyl(Shade,-.14,-.74,-.06,.085,1.21,10)
   // A real underhung shelf: twin struts are seated below the disk's
   // original stone skirt. The distal brass shoe still bears on a solid plate.
   .box(Ink,-.92,-1.805,0,2.16,.18,.46)
   .box(Brass,.01,-1.485,0,.62,.20,.51)
   .box(Slate,.01,-1.65,0,.34,.23,.31)
   .box(Shade,-.91,-2.335,-.16,2.1,.12,.11,0,.575,0)
   .box(Shade,-.91,-2.335,.16,2.1,.12,.11,0,.575,0)
   .box(Brass,-1.82,-2.86,0,.24,.24,.48).bake(post)
  const tilted=group(post);tilted.rotation.y=-Math.PI/4
  const dial=buildNotchReadout({root,anchor:tilted,Batch,group,
   mounts:[{side:1,z:.058},{side:-1,z:-.058}]})
  dial.parts.housing.scale.setScalar(.82)
  return {id,post,dial}
 }).filter(Boolean)
 let reading=null,priorObserve=false,lastStation=null,epoch=null
 function update({s,t,g,measurement,ready=true}){
  const options={measure:measurement,t,ready,face:s.echoFace,reduce:g?.prefs?.reduce,
   edges:g?.edges,pending:g?.anim?.kind==='notch-lock'}
  reading=wall.update(options)
  for(const {id,post,dial} of repeaters){
   const active=ready&&(id==='echoWall')===(s.echoFace===1)
   dial.update({...options,ready:active});post.visible=active
  }
  if(epoch!==g?.visited){
   epoch=g?.visited;priorObserve=false;lastStation=null
  }
  const inspect=ready&&!!g?.observe&&!g?.anim
  const newView=inspect&&(!priorObserve||lastStation!==g.at)
  lastStation=g?.at;priorObserve=inspect
  if(newView&&g?.live&&!g.partner&&['echoPivot','echoToe','echoWall','echoFootSocket','echoSideSocket'].includes(g.at))
   return notchCueMode(g.at,{inspect:true},reading)
  return null
 }
 return {update,status:()=>reading,parts:{wall,repeaters}}
}
