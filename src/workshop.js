import {rigging} from './shuangqiongRope.js'
import {buildHalls} from './shuangqiongScene.js'
import {Batch,group,halo,v,H,PI,brass,ink,ivory,gold,light,teal,smooth,clamp} from './world.js'
import {gardenWater,modelScale,modelAligned} from './instrument.js'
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
 // The hall is upside down. Local -X points east, along the real i–k
 // socket. The bright submerged inlay never supplies collision geometry.
 const river=group(nodes.i,-6,0,0)
 const basin=new Batch().box(teal,0,-1.58,0,6.72,.18,4.4)
 for(const d of [-1,1]){
  basin.box(brass,0,-1.43,d*2.15,6.72,.16,.11)
  basin.box(water,0,-1.41,d*1.25,6.72,.06,.09)
 }
 for(let j=-5;j<=5;j++){
  basin.box(water,j*.6,-1.45,0,.51,.08,2.28)
  basin.box(light,j*.6,-1.39,0,.44,.04,.07)
 }
 basin.bake(river)
 const ring=new Batch().hoop(water,0,.17,0,1.48,.056)
  .hoop(light,0,.18,0,1.22,.031).bake(nodes.i)
 // East is a diamond, west a circle. Keep the markings above the water
 // even when the deck drops and the two shores no longer meet.
 const ends=new Batch().hoop(gold,1.87,.03,1.72,.35,.065,0)
  .box(light,-1.87,.03,1.72,.51,.51,.09,0,PI/4)
 for(const d of [-1,1])ends.box(brass,1.87*d,-.83,1.72,.09,1.34,.09)
 ends.bake(river)
 const pier=new Batch().box(brass,0,-.87,0,.26,1.24,3.41)
  .box(light,0,-.21,0,.66,.15,3.54).hoop(water,0,.04,1.79,.55,.048,0).bake(river)
 const stones=new Batch()
 for(let j=0;j<6;j++)stones.box(ivory,(j-2.5)*.55,-.11,0,.53,.22,2.96)
 stones.box(gold,0,.01,0,3.32,.03,.1)
 const west=stones.bake(river,1.68),east=stones.bake(river,-1.68)
 const reply=new Batch().cyl(teal,0,.51,0,.37,1,12,.18)
  .ball(water,0,1.24,0,.24).hoop(light,0,1.24,0,.34,.03,0).bake(river,0,0,-1.81)
 const hand=new Batch().box(water,0,-.29,0,.13,.62,.14)
  .ball(light,0,-.65,0,.12).bake(reply,-.19,.91,0)
 for(const part of [river,ring])part.traverse(o=>{o.userData.instrument=true})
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
 const rope=rigging(nodes,drum,carriage)
 const observatory={rope,pivot,arm,outer,landmarks,drum,carriage}
 const pin=new Batch().box(brass,0,0,0,.07,.075,.44)
  .box(teal,0,.075,0,.065,.16,.09)
  .box(water,-.01,.17,0,.093,.113,.113,PI/4).bake(model)
 // 金線只鋪在模型橋可走的那一面，避免同步轉動的實橋被誤認成通路。
 const inlay=new Batch().box(ivory,.46,.487,0,.69,.021,.263)
  .box(gold,.41,.501,0,.81,.014,.073)
  .hoop(gold,0,.505,0,.124,.015).bake(model)
 const halls=buildHalls(nodes.room,model)
 function update(s,id,anim,display=s){
  const attaching=id==='c'&&anim?.kind==='slide'&&anim.next.claw
  relay.visible=!!(s.study&&s.roll===1&&!s.final&&['c','w','o'].includes(id)&&(attaching||s.claw))
  rack.visible=!!s.study&&!s.final&&(id==='o'||relay.visible)
  pulse.visible=!!attaching
  if(attaching){
   const t=smooth((anim.fraction-.18)/.36)
   pulse.position.copy(t<.35?joint:bend).lerp(t<.35?bend:socket,t<.35?t/.35:(t-.35)/.65)
   spark.material.opacity=.8*smooth(anim.fraction/.18)*smooth((1-anim.fraction)/.18)
  }
  const waterway=gardenWater(s)
  ring.visible=!!(s.mirror||waterway.inlet)
  river.visible=!!(s.study&&!s.gate&&waterway.aligned&&s.tank===1)
  model.visible=!!s.study&&(id==='room'||id==='pin')
  if(rack.visible){
   const p=weight(s.roll,s.channel)
   ball.position.set(p.x,p.y,.58)
  }
  if(river.visible){
   // Once the player is back, the ordinary locked span owns the deck.
   west.visible=east.visible=!waterway.crossing
   const handoff=anim?.kind==='reflection'&&waterway.raised
   if(handoff)west.visible=east.visible=true
   pier.position.x=1.87-3.74*s.brace
   west.position.y=-.68*Math.sin(PI*s.brace)
   east.position.y=-1.96*(1-smooth((s.brace-.38)/.62))
   if(handoff)west.position.y=east.position.y=-.045
   reply.visible=s.mirror>0
   reply.position.y=-1.41*(1-s.mirror)
   hand.rotation.z=-2.58*smooth((s.brace-.32)/.68)
  }
  hub.visible=landmarks.visible=!!s.study
  if(s.study){
   if(model.visible)model.traverse(o=>{o.userData.instrument=!!s.small})
   pivot.rotation.y=s.house*H
   pivot.position.y=.12+.16*s.rail
   arm.rotation.z=outer.rotation.z=PI*s.inside
   pin.position.set(.835,.51,.35*s.latch)
   inlay.visible=!!s.small&&modelAligned(s)
  }
  rope.update(s,id,anim,display)
  halls.update(s,anim,display)
 }
 // Move the figure and viewpoint into the physical miniature. The room's
 // centre remains the sole return anchor, even if its rail moves meanwhile.
 function focus(g,cam,s,up){
  if(halls.focus(g,cam,s,up))return
  const tiny=s.small||0,reflection=s.mirror||0
  g.pilot.root.scale.setScalar(1-.84*tiny)
  // Frame the gap on arrival without taking steering from a manual camera.
  // On a narrow screen the bridge runs almost entirely off the left edge.
  if(g.at==='i'&&!g.manual&&!g.survey&&!g.observe&&!s.brace&&gardenWater(s).inlet){
   const amount=smooth(1-g.pos.distanceTo(ring.getWorldPosition(v()))/4)
   const center=river.getWorldPosition(v()).lerp(g.pos,.42)
   const shift=center.sub(g.pos).multiplyScalar(amount)
   const aim=cam.getWorldDirection(v()).multiplyScalar(cam.position.distanceTo(g.pos)).add(cam.position).add(shift)
   cam.position.add(shift).addScaledVector(up,cam.aspect<1?6*amount:0)
   cam.lookAt(aim);cam.updateMatrixWorld()
  }
  if(!tiny&&!reflection)return
  const frame=g.frame()
  const target=tiny?model.getWorldPosition(v()).addScaledVector(up,.18+.16*s.rail):river.getWorldPosition(v())
  if(tiny){
   const {x,y,z}=g.p.room
   const offset=g.pos.clone().sub(v(x,y,z)).multiplyScalar(modelScale)
   g.pilot.root.position.lerp(target.clone().add(offset),tiny)
   target.add(v(.29,0,0).applyQuaternion(frame))
  }
  const delta=tiny?v(0,1.52,1.62):v(0,6.4,8.3)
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
 return {update,focus,halls,river,ring,pier,east,hand,model,observatory,ball,partner,rack,socket,relay,pulse}
}
