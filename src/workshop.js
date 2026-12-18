import {Batch,group,halo,v,H,PI,brass,ink,ivory,gold,light,teal,smooth,clamp} from './world.js'
const water=0x60e7ed

// A channel constrains the ball perpendicular to the walking lane. The
// tilt sweeps gravity from -Y through +X to +Y in the stationary frame.
export function weight(roll,channel){
 const angle=roll*H
 return {x:(channel*2-1)*.93-1.25*(1-smooth(roll)),
  y:1.36*clamp(-Math.cos(angle))**2-1.36*clamp(Math.cos(angle))**2,
  gravity:[Math.sin(angle),-Math.cos(angle)]}
}

export function buildWorkshop(root,nodes){
 const rack=group(root,-3.2,2.62,-5.4)
 rack.scale.setScalar(.76)
 const bed=new Batch().box(ink,0,0,0,3.2,4,.22)
 for(const d of [-1,1]){
  for(const k of [-1,1])bed.box(brass,.93*d+.28*k,0,.18,.07,3.3,.09)
  bed.box(d>0?water:gold,d*.93,1.63,.25,.73,.14,.33)
 }
 bed.hoop(gold,-.93,1.22,.24,.33,.058,0)
 bed.box(water,.93,1.22,.24,.5,.5,.08,0,PI/4)
 bed.bake(rack)
 const ball=new Batch().ball(light,0,0,0,.31).hoop(brass,0,0,0,.315,.045,0).bake(rack)
 // Continue the chain beneath the gallery, around the outer edge
 // of the lane and into the diamond socket. These are world points,
 // shared by the copper links, the light and the camera.
 const socket=rack.localToWorld(v(.93,1.22,.34))
 const joint=v(.55,socket.y,-11.94),bend=v(socket.x,socket.y,joint.z)
 const relay=group(root)
 const cable=new Batch()
 for(const [a,b] of [[joint,bend],[bend,socket]]){
  const along=b.z===a.z
  const count=Math.ceil(a.distanceTo(b)/.31)
  for(let j=0;j<count;j++){
   const p=a.clone().lerp(b,(j+.5)/count)
   cable.save(p.x,p.y,p.z,0,along?0:H,j%2?.84:0)
    .hoop(brass,0,0,0,.171,.04,0,0,10).restore()
  }
 }
 for(const p of [joint,bend])cable.ball(gold,p.x,p.y,p.z,.24)
 cable.bake(relay)
 const pulse=new Batch().ball(light,0,0,0,.19).bake(relay)
 const spark=halo(pulse,0,0,0,2.5,0x76e9dc,.82)
 relay.traverse(o=>{o.userData.instrument=true})
 const bridge=group(nodes.i)
 // A broken upper deck, a continuous reflection below and one movable pier.
 // The small span is outside the footprint of the walkable socket.
 const pool=new Batch().box(teal,0,.1,0,4.5,.08,1.4)
 for(let j=0;j<9;j++)pool.box(water,0,.16,.14*(j-4),4.28-j%3*.24,.023,.024)
 for(const d of [-1,1]){
  pool.box(ivory,d*1.6,.84,0,1.15,.18,.75)
  pool.box(water,d*1.6,-.55,0,1.15,.12,.75)
  pool.box(gold,d*2,.5,0,.14,.91,.82)
 }
 pool.box(water,0,-.55,0,2.08,.12,.75).bake(bridge)
 const pier=new Batch().box(brass,0,0,0,.28,1.33,.48).box(light,0,.58,0,.6,.11,.68).bake(bridge)
 const span=new Batch().box(ivory,0,0,0,2.07,.2,.76).box(gold,0,.112,0,2.07,.04,.13).bake(bridge)
 bridge.position.set(0,1.1,3.7)
 // The model is one small assembly, never another copy of the world.
 const model=group(nodes.room,-2.85,1.13,-2.85)
 const base=new Batch().cyl(teal,0,-.22,0,1.06,.38).rim(gold,0,-.024,0,1.07,.042,.06)
 for(let j=0;j<4;j++){
  base.save(0,0,0,0,j*H)
  base.box(j===3?gold:ivory,0,.22,-.94,.53,.44,.1)
  base.box(ink,0,.16,-.87,.22,.33,.058)
  if(!j)base.ball(water,0,.5,-.94,.22,.18,.22)
  if(j===3)base.box(light,0,.54,-.94,.17,.17,.1,0,PI/4)
  base.restore()
 }
 base.bake(model)
 // The drum carries the full bridge. Its radial axis is +Y and its
 // track is +Z. On the tabletop the same axes are -Z and +Y.
 const carriage=nodes.room.parent,drum=carriage.parent
 const hub=group(carriage,0,-carriage.position.y,0)
 hub.rotation.x=H
 const pivot=group(model)
 const deck=new Batch().cyl(brass,0,0,0,.16,.115,16)
 for(let i=0;i<6;i++)deck.box(ivory,0,0,-.13-i*.124,.31,.07,.117)
 for(const d of [-1,1])deck.box(brass,d*.156,0,-.42,.026,.12,.81)
 deck.box(light,0,.044,-.43,.052,.018,.77).box(water,0,-.044,-.43,.052,.018,.77)
 const arm=deck.bake(pivot),outer=arm.clone()
 // Keep the moving span inside the hollow axis, clear of all walking
 // sockets. Only the room's existing locked exits provide footing.
 outer.scale.setScalar(4.8);hub.add(outer)
 const landmarks=group(root)
 landmarks.position.copy(drum.position)
 new Batch().hoop(water,0,4.6,0,.44,.09,0).ball(water,0,4.6,0,.21)
  .box(light,4.6,0,24,.64,.64,.23,0,PI/4).bake(landmarks)
 const observatory={pivot,arm,outer,landmarks,drum,carriage}
 const pin=new Batch().box(gold,0,0,0,.088,.09,.48).bake(model)
 const wheel=new Batch().hoop(gold,0,0,0,.56,.027,0)
 for(let i=0;i<6;i++)wheel.box(water,0,0,0,.04,1.09,.04,0,i*PI/6)
 wheel.bake(bridge,1.8,.84,-.35)
 function update(s,id,anim){
  const attaching=id==='c'&&anim?.kind==='slide'&&anim.next.claw
  relay.visible=!!(s.study&&s.roll===1&&!s.final&&['c','w','o'].includes(id)&&(attaching||s.claw))
  rack.visible=!!s.study&&!s.final&&(id==='o'||relay.visible)
  pulse.visible=!!attaching
  if(attaching){
   const t=smooth((anim.fraction-.18)/.36)
   pulse.position.copy(t<.35?joint:bend).lerp(t<.35?bend:socket,t<.35?t/.35:(t-.35)/.65)
   spark.material.opacity=.8*smooth(anim.fraction/.18)*smooth((1-anim.fraction)/.18)
  }
  bridge.visible=!!s.study&&id==='i'
  model.visible=!!s.study&&id==='room'
  if(rack.visible){
   const p=weight(s.roll,s.channel)
   ball.position.set(p.x,p.y,.58)
  }
  // In close-up the miniature is the subject. On foot the same model
  // can sit directly between the camera and the traveller. Let the usual
  // corridor cut clear it on approach, without hiding it from other angles.
  if(bridge.visible){
   bridge.traverse(o=>{o.userData.instrument=!!s.mirror})
   pier.position.set(1.12-1.8*s.brace,.14,-.05)
   span.position.y=.21+.63*s.brace
   bridge.rotation.z=s.mirror*PI
  }
  hub.visible=landmarks.visible=!!s.study
  if(s.study){
   if(model.visible)model.traverse(o=>{o.userData.instrument=!!s.small})
   pivot.rotation.y=s.house*H
   pivot.position.y=.12+.16*s.rail
   arm.rotation.z=outer.rotation.z=PI*s.inside
   pin.position.set(.82,.22,.44*s.latch)
  }
 }
 // Move the figure and viewpoint into the physical miniature. The room's
 // centre remains the sole return anchor, even if its rail moves meanwhile.
 function focus(g,cam,s,up){
  const tiny=s.small||0,reflection=s.mirror||0
  g.pilot.root.scale.setScalar(1-.84*tiny)
  if(!tiny&&!reflection)return
  const frame=g.frame(),point=(x,y,z)=>v(x,y,z).applyQuaternion(frame).add(g.pos)
  if(tiny)g.pilot.root.position.lerp(point(-2.85,1.17,-2.85),tiny)
  const target=tiny?point(-2.85,1.23,-2.85):point(0,1.15,3.7)
  const delta=tiny?v(1.22,1.85,1.81):v(0,4.5,6.3)
  if(cam.aspect<1)delta.multiplyScalar(Math.min(1.65,.69/cam.aspect))
  const amount=g.prefs.reduce?+(tiny+reflection>.5):smooth(tiny+reflection)
  const look=cam.getWorldDirection(v()).multiplyScalar(cam.position.distanceTo(target)).add(cam.position)
  cam.position.lerp(target.clone().add(delta.applyQuaternion(frame)),amount)
  cam.up.copy(up);cam.lookAt(look.lerp(target,amount));cam.updateMatrixWorld()
 }
 rack.traverse(o=>{o.userData.instrument=true})
 const ghost=new Batch().cyl(water,0,.69,0,.45,1,12,.21)
  .ball(water,0,1.42,0,.3).hoop(light,0,1.42,0,.4,.034,0)
  .hoop(ivory,0,.18,0,.47,.038).bake(root)
 const plate=new Batch().hoop(water,0,.14,0,1.07,.056)
  .hoop(light,0,.15,0,.73,.046).bake(nodes.turn,0,0,-1.42)
 const partner=g=>{
  const p=g.partner
  plate.visible=!!p
  ghost.visible=!!(p?.mode==='play'&&p.ghost)
  if(ghost.visible){ghost.position.copy(p.ghost);ghost.rotation.z=3*H}
 }
 return {update,focus,model,observatory,ball,partner,rack,socket,relay,pulse}
}
