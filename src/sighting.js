// A sight over the splitter. Each pair of sights lies on a ray from the
// balcony to an actual landing. The two aqueduct positions remain the only
// legal states and use the same command, restrictions and undo as the lever.
import {options,names} from './instrument.js'
import {v,clamp} from './world.js'
export const tolerance=.112
const holdTime=.46
// The middle and near rings are fixed in world space. A second balcony
// changes parallax without moving the target or the aqueduct.
export function beginSight(g,parallax=false){
 if(parallax&&(!g.s.study||g.s.tank!==1||!['g','f'].includes(g.at)))return
 if(!parallax&&g.at!=='g'||g.anim||g.route.length||g.ending||g.s.final)return
 const p=g.p[g.at]
 if(g.pos.distanceTo(v(p.x,p.y,p.z))>2.6){
  g.say('走到圓臺上，就能從這裡對景。',3)
  return
 }
 const eye=v(p.x,p.y+(g.at==='f'?8.6:5.6),p.z)
 const banks=['r','e'].map((id,index)=>{
  const {x,y,z}=g.p[id],far=v(x,y+1.4,z)
  const origin=parallax?(id==='e'?v(0,25.6,-86):v(0,28.6,-98)):eye
  const near=origin.clone().lerp(far,.43),middle=origin.clone().lerp(far,.68)
  const gap=near.clone().sub(eye).angleTo(far.clone().sub(eye))
  return {index,id,name:names[id],angle:Math.atan2(p.x-x,p.z-z),far,near,middle,gap}
 })
 const mid=(banks[0].angle+banks[1].angle)/2
 g.sight={eye,banks,angle:mid,mid,parallax,station:g.at,charge:0,held:false,selected:null,
  blocked:parallax?'':options(g.s,'g')[1].blocked}
 g.speed=0;g.offer=false;g.say('',0)
}
export function steerSight(s,delta){
 if(!s||!delta)return
 s.angle=clamp(s.angle+delta,s.banks[1].angle-.075,s.banks[0].angle+.075)
 s.charge=0
}
export function aimSight(g,dt){
 const s=g.sight,k=g.keys
 const turn=+(!!(k.KeyA||k.ArrowLeft))-(!!(k.KeyD||k.ArrowRight))-g.stick[0]
 if(Math.abs(turn)>.1)steerSight(s,turn*dt*.67)
 const bank=s.banks.find(b=>Math.abs(b.angle-s.angle)<=tolerance)
 s.selected=bank
 const connected=bank&&(s.parallax?g.s.lens===2-bank.index:bank.index===g.s.slide)
 if(s.held||Math.abs(turn)>.1||!bank||bank.gap>.035||connected||s.blocked){s.charge=0;return}
 s.angle+=(bank.angle-s.angle)*(1-Math.exp(-dt*16))
 s.charge=clamp(s.charge+dt/holdTime)
 if(s.charge>=1){
  g.sight=null
  if(g.command(s.parallax?options(g.s,g.at).length:1,s.parallax?'sight':undefined)){
   if(g.pending)g.pending.sight=s
   else g.anim.sight=s
  }
 }
}
export function sightCamera(s,cam){
 const pitch=s.parallax&&s.station==='f'?.275:.166
 cam.position.copy(s.eye)
 cam.up.set(0,1,0)
 cam.lookAt(s.eye.clone().add(v(-Math.sin(s.angle),-pitch,-Math.cos(s.angle))))
 // A short portrait viewport still shows both banks at the starting angle.
 cam.fov=clamp(2*Math.atan(.35/cam.aspect)*180/Math.PI,36,83)
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
