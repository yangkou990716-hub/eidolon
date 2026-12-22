import {T,v} from './world.js'
import {rig,transfer} from './truss-optical-coupler.js'
const Y=v(0,1,0),bronze=0xad8155,slab=0x463931,white=0xf1e1c5,copper=0xc99168
const dark=0x252b2c,lit=0xffdf86,ceramic=0xffe4b8
const optical=m=>{m.userData.instrument=true;return m}
const own=(x,y,z)=>v(x,y,z)
const blend=(a,b,u)=>a.map((q,i)=>q+(b[i]-q)*u)
export function buildOpticalModel({Batch,group,nodes}){
 // Rigid seat of the whole instrument. Its invariant local ray length /
 // incidence / apertures stay exact. The old seat put the low receiver
 // beyond the natural north portrait view and moving only left hid it
 // behind the lintel; the lowered mount sits below that real sightline.
 const base=group(nodes.trussSaddle,1.85,2.44,-5.70)
 base.rotation.y=2.00;base.scale.setScalar(.78)
 new Batch().box(slab,2,-.14,1.3,5.9,.36,2.97)
  .box(slab,1.82,-.59,1.3,5.29,.64,2.70)
  .box(bronze,1.88,.053,2.66,5.4,.062,.066)
  .box(bronze,.64,-.33,2.76,.23,.98,.168).bake(base)
 const emitter=group(base)
 new Batch().box(copper,-.12,0,0,.38,.34,.34).cyl(white,.12,0,0,.143,.077,24).bake(emitter).rotation.z=-Math.PI/2
 new Batch().box(slab,-.32,.79,.12,.38,2.28,.44)
  .box(bronze,-.07,1.3,.13,.081,1.04,.04).bake(base)
 const mirror=group(base,...rig.mirrorCentre)
 new Batch().cyl(slab,0,-.052,0,.59,.084,34)
  .cyl(white,0,0,0,rig.mirrorRadius,.012,34).cyl(copper,0,.008,0,.024,.015,10).bake(mirror)
 // Lead-free frosted ceramic backs: only the real entrance face will light,
 // but a silhouette can also be recognized from the other work station.
 function link(b,colour,x,y,z,X,Y,Z,w,d=w){
  const a=own(x,y,z),c=own(X,Y,Z),j=c.clone().sub(a),mid=a.lerp(c,.5)
  const q=new T.Quaternion().setFromUnitVectors(own(1,0,0),j.clone().normalize())
  const rot=new T.Euler().setFromQuaternion(q,'YXZ')
  return b.box(colour,mid.x,mid.y,mid.z,j.length(),w,d,rot.y,rot.z,rot.x)
 }
 new Batch().box(slab,4,-.16,.54,.54,2.82,.53).bake(base)
 const c=rig.stump.max.map((x,i)=>(x+rig.stump.min[i])/2),w=rig.stump.max.map((x,i)=>x-rig.stump.min[i])
 new Batch().box(slab,...c,...w).bake(base)
 const receivers=rig.targets.map((r,i)=>{
  const root=group(base,...r.centre);root.quaternion.setFromUnitVectors(Y,own(...r.normal))
  // Ground receiver: square socket, split into two ivory jaws.
  // Northern receiver: three distinct arched braces around its round input.
  // The rim is beyond the true r.radius aperture; backing starts behind it.
  const shell=new Batch().cyl(dark,0,.094,0,.31,.10,24).cyl(bronze,0,.18,0,.19,.092,16)
  if(i){
   shell.hoop(white,0,.047,0,.39,.075,Math.PI/2,0,24)
   for(let k=0;k<3;k++){
    const a=k*Math.PI*2/3-.43,x=Math.cos(a),z=Math.sin(a)
    link(shell,ceramic,.34*x,-.013,.34*z,.63*x,.28,.63*z,.139,.153)
    link(shell,copper,.63*x,.28,.63*z,.35*x,.38,.35*z,.109,.137)
   }
  }else{
   for(const j of [-1,1]){
    shell.box(ceramic,j*.35,.073,0,.143,.206,.78)
     .box(copper,j*.35,.246,0,.16,.152,.73)
     .box(white,j*.213,.073,.34,.27,.206,.128)
     .box(white,j*.213,.073,-.34,.27,.206,.128)
   }
  }
  shell.bake(root)
  const pin=group(root,0,.154,0)
  new Batch().cyl(i?white:bronze,0,0,0,.089,.215,14).bake(pin)
  // Calm, non-flashing surface contrast restricted to the hit receiver.
  // Centre remains open; the true spot below locates incidence within it.
  const response=new Batch()
  if(i){
   for(let k=0;k<3;k++){
    const a=k*Math.PI*2/3-.43
    response.save(0,.006,0,0,a).box(lit,.365,0,0,.285,.042,.139).restore()
   }
  }else{
   for(const j of [-1,1])response.box(lit,j*.35,-.035,0,.104,.054,.63)
  }
  return {pin,response:optical(response.bake(root))}
 })
 // Each stroke remains on the true source/reflect/hit segments, is depth
 // tested, and casts no shadow. A broader broken-light read is not a second
 // ray or a change to the radius of the actual aperture.
 const rays=[.047,.063].map((w,i)=>{
  const mesh=optical(new Batch().cyl(i?lit:0xffefd0,0,0,0,w,1,10).bake(base))
  mesh.layers.set(1);mesh.name='optical-noncollision-ray'
  return mesh
 })
 function makeSpot(r,pigment){
  const obj=optical(new Batch().cyl(pigment,0,0,0,r,.012,18).bake(base))
  obj.layers.set(1)
  obj.name='optical-true-hit'
  return obj
 }
 const impactMirror=makeSpot(.15,lit),impactStone=makeSpot(.24,0xffc666),impactReceiver=makeSpot(.175,lit)
 impactStone.geometry.userData.livePosition=true
 const stoneCoordinates=new Float32Array(impactStone.geometry.attributes.position.array)
 const vertex=v(),relative=v(),inverse=new T.Quaternion()
 let lastPose=-1,settled=null
 function clipStoneSpot(point,n){
  const position=impactStone.geometry.attributes.position
  inverse.copy(impactStone.quaternion).invert()
  for(let i=0;i<position.count;i++){
   vertex.fromArray(stoneCoordinates,3*i).applyQuaternion(impactStone.quaternion)
   relative.copy(vertex)
   for(let j=0;j<3;j++)if(!n.getComponent(j)){
    const x=point[j]+vertex.getComponent(j),q=Math.max(rig.stump.min[j]+.005,Math.min(rig.stump.max[j]-.005,x))
    relative.setComponent(j,q-point[j])
   }
   relative.applyQuaternion(inverse);position.setXYZ(i,relative.x,relative.y,relative.z)
  }
  position.needsUpdate=true
 }
 function shortenToSurface(spot,centre,radius,point,spotRadius){
  const margin=point?radius-Math.hypot(...point.map((x,i)=>x-centre[i]))-.004:0
  const factor=Math.max(0,Math.min(1,margin/spotRadius))
  spot.visible=spot.visible&&factor>.04;spot.scale.set(factor,1,factor)
 }
 const front=(norm,back=false)=>own(...norm).multiplyScalar(back?-1:1)
 function mark(o,point,n){
  o.visible=!!point
  if(!point)return
  o.position.set(...point).addScaledVector(n,.012)
  o.quaternion.setFromUnitVectors(Y,n)
 }
 function stoneNormal(p){
  let best=Infinity,N
  for(let i=0;i<3;i++)for(const side of [0,1]){
   const d=Math.abs(p[i]-(side?rig.stump.max:rig.stump.min)[i])
   if(d<best){best=d;N=own(i===0?2*side-1:0,i===1?2*side-1:0,i===2?2*side-1:0)}
  }
  return N
 }
  function update(stable,anim){
  const {trussRayHeight:height=0,trussRayTilt:tilt=0}=stable
  const e=anim?.kind?.startsWith('truss-ray-')?anim.ease??0:0
  const pose=height*3+tilt
  if(!e&&lastPose===pose)return settled
  const next=e>0?anim.next:stable
  const source=blend(rig.emitters[height],rig.emitters[next.trussRayHeight??height],e)
  const normal=blend(rig.normals[tilt],rig.normals[next.trussRayTilt??tilt],e)
  const check=transfer(height,tilt,normal,source)
  emitter.position.set(...source);mirror.quaternion.setFromUnitVectors(Y,own(...check.N))
  for(let i=0;i<rays.length;i++){
   const obj=rays[i],segment=check.segments[i]
   obj.visible=!!segment
   if(segment){
    const a=own(...segment[0]),b=own(...segment[1]),d=b.clone().sub(a)
    obj.position.copy(a).lerp(b,.5);obj.scale.y=d.length();obj.quaternion.setFromUnitVectors(Y,d.normalize())
   }
  }
  const end=check.segments[1]?.[1],receiverIndex=rig.targets.findIndex(r=>r.name===check.port)
  for(let i=0;i<receivers.length;i++){
   receivers[i].response.visible=i===receiverIndex
   receivers[i].pin.position.y=i===receiverIndex ? .106 : .185
  }
  const turn=check.segments[1]?.[0],nStone=check.reason==='stone'?stoneNormal(end):null
  mark(impactMirror,turn,front(check.N))
  shortenToSurface(impactMirror,rig.mirrorCentre,rig.mirrorRadius,turn,.15)
  mark(impactStone,nStone?end:null,nStone??Y)
  if(nStone)clipStoneSpot(end,nStone)
  const target=rig.targets[receiverIndex]
  mark(impactReceiver,target?end:null,target?front(target.normal,true):Y)
  if(target)shortenToSurface(impactReceiver,target.centre,target.radius,end,.175)
  lastPose=e?-1:pose;settled=check
  return check
 }
 return {base,mirror,rays,receivers,impactMirror,impactStone,impactReceiver,update}
}
