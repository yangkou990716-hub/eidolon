import * as T from './three.module.min.js'
import {pierRadius,widthOf} from './support.js'
import {aligned,remembered} from './fog.js'

// The chapter palette without importing world.js (which loads textured assets).
const stone=0xffefd0,brass=0xd49742,gold=0xffc666,teal=0x296165,water=0x84c8c2
const slate=0x253646,red=0xd74a1d
const cube=new T.BoxGeometry(),disc=new T.CylinderGeometry(1,1,1,32)
const ring=new T.TorusGeometry(1,.12,6,24),cone=new T.ConeGeometry(1,1,8)

// Bake vertex colours and transforms once per layout. No groups or material array.
function geometry(build){
 const vertices=[],colors=[]
 function part(shape,tint,x,y,z,w,h,d,yaw=0,pitch=0){
  const color=new T.Color(tint),p=new T.Vector3(),rot=new T.Euler(pitch,yaw,0,'YXZ')
  for(const i of shape.index.array){
   p.fromBufferAttribute(shape.attributes.position,i)
   p.set(p.x*w,p.y*h,p.z*d).applyEuler(rot)
   vertices.push(x+p.x,y+p.y,z+p.z)
   colors.push(color.r,color.g,color.b)
  }
 }
 build(part)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 return geo
}
function platform(add,{x,z,id},control,s){
 const r=pierRadius(id)
 add(disc,stone,x,-.5,z,r,1,r)
 if(!control)return
 const turn=control==='r',a=turn?s.r*Math.PI/2:s.f*Math.PI
 if(turn)add(ring,teal,x,.07,z,2,2,1,a,Math.PI/2)
 else for(const dx of [-1,1])add(cube,teal,x+dx,.07,z,1.5,.12,3.1)
 add(cone,turn?teal:water,x+Math.sin(a)*1.45,.22,z+Math.cos(a)*1.45,.6,1.2,.3,a,Math.PI/2)
}
// The same number of rings appears on the bank and at the answering
// span. A filled centre records a heard span even while it is tilted.
function resonance(add,p,x,z,n,heard){
 for(let j=0;j<n;j++){
  const r=1.52+.65*j
  add(ring,heard?water:brass,p.x,.11,p.z,r,r,.6,0,Math.PI/2)
  const small=.62+.36*j
  add(ring,heard?water:brass,x,.18,z,small,small,.72,0,Math.PI/2)
 }
 if(heard)add(disc,teal,x,.17,z,.39,.13,.39)
}
function spans({poses,lanes,controls},s){
 return geometry(add=>{
  for(const p of Object.values(poses)){
   if(p.id!=='S'&&p.id!=='Z')platform(add,p,controls[p.id],s)
  }
  let voice=0
  for(const [i,lane] of lanes.entries()){
   const a=poses[lane.a],b=poses[lane.b],x=(a.x+b.x)/2,z=(a.z+b.z)/2
   const dx=(b.x-a.x)/8,dz=(b.z-a.z)/8,yaw=Math.atan2(dx,dz)
   if(lane.voice)resonance(add,poses[lane.voice],x,z,++voice,remembered(s,i))
   // Keep both the required orientation and the live mechanism visible
   // during one pulse, even with the sound turned off.
   if(lane.drive){
    const angle=lane.stop*Math.PI/(lane.drive==='r'?2:1)
    const u=x+dz*1.17,w=z-dx*1.17
    add(disc,slate,u,.11,w,.56,.14,.56)
    add(cone,lane.drive==='r'?teal:water,u,.27,w,.34,.86,.25,angle,Math.PI/2)
   }
   if(aligned(s,lane)){
    add(cube,stone,x,-.27,z,widthOf('span'),.52,3.2,yaw)
    if(remembered(s,i)){
     add(cube,slate,x,.025,z,.56,.05,5.6,yaw)
     add(cube,gold,x,.06,z,.33,.035,5.6,yaw)
    }
   }else for(let j=-2;j<=2;j++)add(cube,red,x+j*dx*.72,.06,z+j*dz*.72,.28,.1,.43,yaw)
  }
 })
}

export function fogView(canvas){
 const ren=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
 ren.toneMapping=T.AgXToneMapping
 ren.shadowMap.enabled=true
 ren.shadowMap.type=T.VSMShadowMap
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,110),mist=new T.Color(water)
 scene.background=new T.Color(slate)
 scene.fog=new T.Fog(slate,33,68)
 const sun=new T.DirectionalLight(stone,3.6),beacon=new T.PointLight(gold,55,12)
 sun.position.set(14,31,3)
 sun.target.position.set(0,0,-12)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,far:72})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.03
 scene.add(sun,sun.target,beacon)
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,emissive:slate,emissiveIntensity:.5})
 function mesh(geo){
  const m=new T.Mesh(geo,material)
  m.castShadow=m.receiveShadow=true
  scene.add(m)
  return m
 }
 const walker=mesh(geometry(add=>{
  add(disc,teal,0,.09,0,.93,.18,.93)
  add(cone,brass,0,.95,0,.74,2,.74)
  add(disc,stone,0,1.83,0,.46,.74,.46)
  add(cone,gold,0,.31,-.92,.41,.89,.22,0,-Math.PI/2)
 }))
 let basin,shore,deck,key,points
 const center=new T.Vector3()
 function layout(level){
  basin=level
  const {S,Z}=level.poses
  points=[...Object.values(level.poses),{x:Z.x,y:7,z:Z.z-4}]
  center.set(0,0,Z.z/2)
  beacon.position.set(Z.x,3,Z.z)
  if(shore){scene.remove(shore);shore.geometry.dispose()}
  shore=mesh(geometry(add=>{
   platform(add,S)
   platform(add,Z)
   // Landmark blockout. Three staggered stones around an open bell mouth.
   for(const [i,h] of [[-1,5],[0,8],[1,6]]){
    add(cube,stone,Z.x+i*2.1,h/2-1,Z.z-3.8-Math.abs(i),1.3,h,1.2)
   }
   add(ring,brass,Z.x,3,Z.z-2.4,1.9,2.25,1)
  }))
  key=null
 }
 const view={ren,yaw:0,zoom:1,overhead:false,resize(){
  ren.setPixelRatio(Math.min(devicePixelRatio,1.55,1640/Math.max(innerWidth,innerHeight)))
  ren.setSize(innerWidth,innerHeight,false)
 },draw(game,s=game.s){
  if(basin!==game.basin)layout(game.basin)
  const next=[s.r,s.f,s.heard].join('/')
  if(key!==next){
   if(deck){scene.remove(deck);deck.geometry.dispose()}
   deck=mesh(spans(basin,s))
   key=next
  }
  deck.visible=game.remaining>0
  const haze=1-Math.min(1,game.remaining/.8)
  scene.fog.near=33-13*haze
  scene.background.setHex(slate).lerp(mist,.085*haze)
  scene.fog.color.copy(scene.background)
  const {x,z}=game.pos
  walker.position.set(x,0,z)
  walker.rotation.y=game.facing??0
  const aspect=innerWidth/innerHeight,a=view.yaw,tilt=view.overhead?.32:.69
  const xs=points.map(p=>p.x*Math.cos(a)-(p.z-center.z)*Math.sin(a))
  const ys=points.map(p=>p.y*Math.sin(tilt)-(p.x*Math.sin(a)+(p.z-center.z)*Math.cos(a))*Math.cos(tilt))
  const cx=(Math.max(...xs)+Math.min(...xs))/2,cy=(Math.max(...ys)+Math.min(...ys))/2
  const height=Math.max((Math.max(...ys)-Math.min(...ys)+8)/.68,
   (Math.max(...xs)-Math.min(...xs)+8.5)/aspect)/(view.overhead?1:view.zoom)
  Object.assign(cam,{left:cx-height*aspect/2,right:cx+height*aspect/2,top:cy+height/2,bottom:cy-height/2})
  cam.updateProjectionMatrix()
  cam.position.set(Math.sin(a)*Math.sin(tilt),Math.cos(tilt),Math.cos(a)*Math.sin(tilt))
  cam.position.multiplyScalar(40).add(center)
  cam.lookAt(center)
  ren.render(scene,cam)
 }}
 view.resize()
 return view
}
