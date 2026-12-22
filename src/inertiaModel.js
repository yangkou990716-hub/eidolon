import * as T from './three.module.min.js'
import {inertiaStages} from './inertia.js'
import {radius,bank,pad,halfSpan,angle,orbitPoint,sample} from './inertiaWalk.js'

// Unlit blockout. Only the top and side colours differ. No maps or scene lights.
const white=0xffefd0,stone=0xb5a488,slate=0x253646,ink=0x101b28
const cyan=0x60e7ed,teal=0x296165,gold=0xffc666,red=0xd74a1d
const materials=new Map(),cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,32)
const hoop=new T.TorusGeometry(1,.013,5,72).rotateX(Math.PI/2)
function group(parent,x=0,y=0,z=0){
  const g=new T.Group()
  parent.add(g)
  g.position.set(x,y,z)
  return g
}
function solid(parent,shape,color,x,y,z,w,h,d){
  if(!materials.has(color))materials.set(color,new T.MeshBasicMaterial({color}))
  const m=new T.Mesh(shape,materials.get(color))
  m.position.set(x,y,z)
  m.scale.set(w,h,d)
  parent.add(m)
  return m
}
const box=(g,c,...args)=>solid(g,cube,c,...args)
const disc=(g,c,y,r,h)=>solid(g,cylinder,c,0,y,0,r,h,r)
function platform(g,c){
  disc(g,slate,-1.12,pad*.67,1.4)
  disc(g,stone,-.46,pad,.62)
  disc(g,white,-.08,pad,.16)
  disc(g,c,.012,1.37,.03)
}
function dial(root,x,goal){
  const g=group(root,x,.22,0)
  disc(g,white,0,1.12,.25)
  disc(g,ink,.14,1.01,.045)
  const target=group(g),needle=group(g)
  target.rotation.y=goal*Math.PI/2
  box(target,gold,0,.19,.9,.45,.1,.33)
  box(needle,cyan,0,.26,.28,.19,.17,1.06)
  return needle
}

export function inertiaModel(scene,stage){
  const board=inertiaStages[stage-1],root=group(scene)
  const discGroup=group(root),player=group(discGroup),gap=group(root),preview=group(root)
  platform(discGroup,teal)
  disc(player,0xe54916,.5,.37,1)
  disc(player,white,1.16,.32,.41)
  box(player,ink,0,1.15,.29,.38,.14,.12)
  solid(root,hoop,teal,0,-.55,0,radius,1,radius)
  disc(root,slate,-1.28,2.84,2.58)
  disc(root,stone,.025,2.86,.07)
  disc(root,ink,.08,2.71,.06)
  const wheels=[]
  if(board.teeth.length)wheels.push(dial(root,board.outer?-1.24:0,board.wheel))
  if(board.outer)wheels.push(dial(root,1.24,board.second))
  // A split crest with a suspended bar marks the far side of the basin.
  const crest=group(root,0,-1,-14)
  for(const side of [-1,1]){
    const h=side===1?4:6
    box(crest,stone,side*1.9,h/2,0,1.25,h,1.8).rotation.z=side*.23
    box(crest,white,side*1.9,h/2,1,1.25,h,.3).rotation.z=side*.23
  }
  box(crest,0xd49742,0,2.6,1, .4,6,.46).rotation.z=-.45
  const teeth=[],ports=[],anchors={}
  const flap=group(root)
  if(board.docks.h!==undefined){
    flap.rotation.y=angle(board.exit)
    const wing=group(flap,0,0,bank-pad)
    box(wing,white,0,0,-.68,1.6,.16,1.36)
    box(wing,gold,0,.1,-.68,.19,.08,1.36)
  }
  for(let i=0;i<12;i++){
    const axis=group(root)
    axis.rotation.y=angle(i)
    box(axis,white,0,-.36,radius,.23,.16,.72)
    for(const outer of [false,true]){
      if(!(outer?board.outer:board.teeth)?.includes(i))continue
      const tooth=group(axis,0,0,outer?8.25:3.67)
      teeth.push({tooth,outer,tick:i})
      box(tooth,teal,0,-.28,0,.9,1,.8)
      if(outer){
        for(const x of [-.31,.31])box(tooth,cyan,x,.34,0,.34,.39,1.07)
      }else box(tooth,cyan,0,.32,0,.84,.25,.84).rotation.y=Math.PI/4
    }
    const id=Object.keys(board.docks).find(k=>board.docks[k]===i)
    if(!id && board.exit!==i)continue
    const port=group(axis,0,0,bank)
    platform(port,id?teal:gold)
    if(!id)for(const x of [-1,1])box(port,white,x,1,.7,.34,2,.45)
    box(port,id?cyan:gold,0,id?.43:2,.7,id?.96:2.45,id?.86:.38,.48)
    anchors[id||'shore']=port
    const broken=group(axis)
    for(let j=0;j<4;j++)box(broken,red,0,.08,8.07+j*.48,.19,.12,.29)
    ports.push({broken,name:id?'dock-'+id:'shore'})
  }
  box(gap,stone,0,-.25,8.75,halfSpan*2,.48,3.2)
  box(gap,gold,0,.05,8.75,.23,.05,3.2)
  const dots=Array.from({length:6},()=>solid(preview,cylinder,cyan,0,0,0,.24,.1,.24))
  function draw(game,forecast){
    const {s,motion}=game,f=sample(s,motion?.action,motion?.time)
    const {x,z}=orbitPoint(f.orbit)
    discGroup.position.set(x,0,z)
    discGroup.rotation.y=f.orbit*Math.PI/2
    player.position.set(game.x,.05,game.r-radius)
    wheels.forEach((w,j)=>w.rotation.y=(j?f.second:f.wheel)*Math.PI/2)
    if(flap.children.length){
      const to=motion?.action.next.garden??s.garden
      const fold=forecast?.next.garden??(s.garden+(to-s.garden)*(motion?.time??0))
      flap.children[0].rotation.x=(1-fold)*1.48
      flap.children[0].visible=fold<1
    }
    const link=motion?.action.power?null:game.bridge
    gap.visible=!!link
    gap.rotation.y=discGroup.rotation.y
    for(const p of ports)p.broken.visible=p.name!==link
    for(const {tooth,outer,tick} of teeth){
      const state=forecast?.next??s
      const active=outer===!!state.garden?!!state.gear:!!board.outer
      // 外齒與岸橋共用一個刻度。接通時銅齒沉到橋板下方。
      tooth.position.y=link&&outer&&s.tick===tick?-1.16:active?0:-.88
      for(const tip of tooth.children.slice(1))tip.material=materials.get(active?cyan:slate)
    }
    const path=forecast?.trace??motion?.action.trace
    dots.forEach((dot,i)=>{
      const p=path?.[i+1]
      dot.visible=!!p
      if(!p)return
      const {x,z}=orbitPoint(p.orbit)
      dot.position.set(x,.31,z)
      const stop=i===path.length-2
      dot.material=materials.get(stop?gold:i<path.length-1&&p.time<=.34?cyan:white)
      dot.scale.setScalar(stop?.58:.32)
    })
    if(forecast?.trace)wheels.forEach((w,j)=>w.rotation.y=(j?forecast.next.second:forecast.next.wheel)*Math.PI/2)
  }
  return {root,draw,anchors,discGroup}
}
