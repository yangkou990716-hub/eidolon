import {waterworks} from './gardenWorks.js'
import {westCanal} from './gardenCanal.js'
import {group,Batch,teal,brass,ivory,light,ink,red,H,PI} from './world.js'
import {shores,inPool,gates,targets} from './garden.js'

const cyan=0x76e9dc
export function buildGarden(root,nodes){
 const canal=westCanal(root)
 const water=group(root),ripples=group(water)
 const mechanisms=waterworks(water,nodes)
 // 水面留透空，兩面都看得到下層渡槽與刻度。
 const basin=new Batch()
 for(const d of [-1,1]){
  basin.rim(teal,0,d*.025,0,5.2,.48,.045,40)
  basin.rim(cyan,0,d*.06,0,4.82,.05,.04,40,0,2*PI,.025)
  for(let i=0;i<8;i++){
   basin.save(0,0,0,0,i*PI/4)
   basin.box(brass,0,d*.09,4.94,.18,.12,.54)
   basin.ball(teal,0,d*.16,4.46,.31,.13,.66,8)
   basin.restore()
  }
 }
 basin.bake(ripples)
 const posts=new Batch()
 for(let i=0;i<4;i++){
  posts.save(0,0,0,0,i*H+PI/4)
  posts.cyl(brass,0,0,4.97,.085,4.2,8)
  for(let j=0;j<4;j++)posts.cyl(light,0,(j-1.5)*.75,4.97,.22,.065,8)
  posts.restore()
 }
 const gauge=posts.bake(water)
 // 影輪的四瓣在上下岸成對出現。白石刻目標，青色指針標現況。
 function dial(parent){
  const b=new Batch().rim(teal,0,.13,0,2.44,.21,.1,32)
  for(let k=0;k<4;k++){
   b.save(0,0,0,0,k*H)
   for(let i=0;i<=k;i++)b.box(ivory,(i-k*.5)*.19,.2,2.3,.113,.08,.31)
   b.restore()
  }
  const face=b.bake(parent)
  const hand=new Batch().box(cyan,0,.24,1.55,.18,.11,1)
   .box(cyan,0,.24,2,.34,.1,.34,PI/4).bake(parent)
  const mark=new Batch().box(ivory,0,.16,2.71,.36,.1,.36,PI/4)
   .box(ink,0,.22,2.71,.19,.04,.19,PI/4).bake(parent)
  return (active,n,target)=>{
   face.visible=hand.visible=mark.visible=active
   hand.rotation.y=n*H;mark.rotation.y=target*H
  }
 }
 const sourceChildren=nodes.s.children.slice(1)
 for(const fixture of nodes.s.userData.solids)fixture.active=s=>!inPool(s)
 const upper=dial(nodes.s),lower=dial(nodes.shade),reflection=dial(nodes.lotus)
 const gate=new Batch().rim(brass,0,.16,0,2.41,.24,.12,16)
 for(const d of [-1,1])gate.box(cyan,d*1.04,.19,0,1.52,.08,.27)
 const leaves=gate.bake(nodes.bank)
 const dash=new Batch()
 for(let i=0;i<8;i++)dash.box(red,0,0,(i+.5)/8,.09,.045,.067)
 const breaks=[dash.bake(water),dash.bake(water)]
 function gap(m,a,b,open){
  m.visible=!open
  m.position.copy(a.position);m.position.y+=a===nodes.shade?-.16:.16
  const x=b.position.x-a.position.x,z=b.position.z-a.position.z
  m.rotation.y=Math.atan2(x,z);m.scale.z=Math.hypot(x,z)
 }
 return (s,display)=>{
  canal(display)
  const on=inPool(display)
  water.visible=on
  for(const id in shores)nodes[id].visible=on
  for(const child of sourceChildren)child.visible=!on
  const [x,y]=targets[display.pool]||[0,0]
  upper(on,s.rill||0,x)
  if(!on)return
  mechanisms(s,display)
  lower(on,s.eddy,y);reflection(on,-s.eddy,-y)
  leaves.rotation.y=s.bud*H
  const {lotus,shade,bank}=nodes
  gauge.position.copy(lotus.position);gauge.position.y=17
  ripples.position.copy(gauge.position);ripples.position.y+=(s.rill-1.5)*.75
  const {high,low}=gates(display)
  gap(breaks[0],bank,[2,3,5,8].includes(display.pool)?lotus:nodes.s,high||display.under)
  gap(breaks[1],shade,lotus,low||!display.under)
 }
}
