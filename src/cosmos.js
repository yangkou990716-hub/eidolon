import {makeReturnDrum} from './return-drum-model.js'
import {drum as returnDrumDimensions,canTake as drumReady} from './return-drum.js'
import {buildOpticalModel} from './truss-optical-model.js'
import {buildCrossedLeaves} from './truss-crossed-model.js'
import {buildVantageModel} from './truss-vantage-model.js'
import {buildTrussRelay} from './truss-relay-model.js'
import {regionalStyle,regionalPier,regionalSpan} from './regional-deck-art.js'
import {buildTrussYokeModel} from './truss-yoke-model.js'
import {isTruss,bearingForces,trussCrossedSupport} from './truss-zone-rules.js'
import {buildTrussWitness} from './trussWitness.js'
import {buildTrussZoneModel} from './truss-zone-model.js'
import {buildNotchStory} from './notchReadout.js'
import {canVisitEchoNotch,echoNotchMeasure} from './echo-notch-rules.js'
import {buildEchoNotchModel} from './echo-notch-model.js'
import {isEchoWell,echoWellSignal} from './echo-well-rules.js'
import {buildEchoWellArt} from './echoWellArt.js'
import {buildWellVigil} from './wellVigil.js'
import {gaugeBody,gaugeWater,gaugeFloat} from './levelGaugeArt.js'
import {profile,widthOf,steps,pierRadius} from './support.js'
import {doorway,drumPortals} from './portals.js'
import {tools,intro} from './navigation.js'
import {area,options} from './instrument.js'
import {buildWorkshop} from './workshop.js'
import {living,lanterns} from './living.js'
// Sculpture and motion. Transformations are sampled from the same parametric
// model as the walk graph, including the nested moon, rail, cabin and hinge.
import {thirdLighting,mat,cutaway,T,scene,cam,ren,v,group,Batch,halo,PI,H,TAU,clamp,sin,cos,abs,smooth,mix,ivory,pearl,old,slate,ink,teal,brass,gold,light,red} from './world.js'
import {drift,gear,arch,pillar,spire,finial,ticks,orrery,pier,span,beam,hinge} from './works.js'
import {poses,regions,zones,names,initial,bridges,flow,mod} from './instrument.js'
const sides=[-1,1],blue=0x60e7ed,sea=0x84c8c2,bronze=0x996039,leaf=0x47794d,malachite=0x183e43
const polar=(n,fn)=>{for(let j=0;j<n;j++)fn(j*TAU/n,j)}
const mesh=(b,g,x,y,z)=>b.bake(g,x,y,z)
const bg=(o)=>{o.traverse(m=>{m.layers.set(1);m.userData.landmark=true});return o}
function band(b,r,n=64,w=.5,th=.43,c=ivory){
 b.rim(c,0,0,0,r,w,th,n,0,TAU,.004).rim(brass,0,0,0,r+.05,.12,th+.12,n)
 b.rim(ink,0,0,0,r-w,.14,th*.88,n)
 ticks(b,r,.51*th,n,brass,.068,w*.65,.055)
 polar(8,(a,j)=>b.save(0,0,0,0,a).box(slate,0,0,r-w*.5,.77,th+.24,w+.57).box(gold,0,0,r-w*.5,.42,th+.32,w+.71).cyl(teal,0,th*.5+.22,r-w*.5,.23,.16,8,.13).restore())
}
function pine(b,x,y,z,h){
 b.save(x,y,z).cyl(bronze,0,h*.22,0,.085,h*.45,7)
 for(let j=0;j<6;j++)b.cyl([0x154440,0x1c5846,0x2d6645,0x52804b,0x86a04c,0xb0b556][j],sin(j*3)*.06,h*(.34+j*.102),.05*cos(j),h*(.18-j*.022),h*.36,8,.018)
 b.restore()
}
// Wind-shaped cypresses on the opening parapet. Each branch is rooted
// in the trunk. A fixed phase per planter keeps silhouettes stable on reload.
function cypress(b,x,y,z,h,seed){
 const phase=seed*2.39996
 b.save(x,y,z,0,phase)
 b.cyl(0x624637,0,h*.36,0,.115,h*.74,8,.045)
 const tones=[0x154746,0x20614e,0x397958,0x679054,0x99ac5d]
 for(let i=0;i<9;i++){
  const k=i/9,a=i*2.4+.32*sin(seed+i),r=h*(.178-k*.091)*(.88+.12*cos(seed*4+i))
  const base=h*(.19+.065*i),tip=h*(.17+.055*cos(phase-i))
  b.save(0,base,0,0,a)
  b.save(0,0,0,.84).cyl(0x77513a,0,r*.48,0,.043,r,6,.017).restore()
  b.save(0,r*.53,.68*r,.25)
  b.cyl(tones[i>>1],0,tip*.34,0,r*.72,tip*1.52,7,.03)
  b.cyl(tones[Math.min(4,1+(i>>1))],0,tip*.84,0,r*.42,tip*.94,6,.008)
  b.restore().restore()
 }
 b.cyl(0x779b46,0,h*.84,0,h*.086,h*.37,7,.009)
 b.restore()
}
function plant(b,x,y,z,n=13){
 for(let j=0;j<n;j++)b.box(j%3?leaf:0x91ac69,x+.094*sin(j*2),y-.148*j,z+.08*cos(j),.19,.29,.06,j*1.4,j%2?.63:-.72)
}
function leaves(b,r,count,clearSockets=false,id){
 polar(count,(a,j)=>{
 if(clearSockets&&Math.min(Math.abs(r*cos(a)),Math.abs(r*sin(a)))<1.5)return
 // Leave open the quadrants where the diagonal spans pass over a rim.
 if(id==='g'&&sin(a)<0||id==='e'&&sin(a)>0&&cos(a)>0||
    id==='f'&&sin(a)<0&&cos(a)>0||id==='r'&&sin(a)>0&&cos(a)<0)return
 b.save(0,0,0,0,a)
 b.ball(j%2?leaf:0x75a054,0,.02,r,.62,.39,.46,7)
 if(!(j%3))b.ball(j%2?0xe88632:0xffbd53,.14,.3,r,.2,.22,.23,7)
 plant(b,0,.12,r+.28,8+(j%7)*2);b.restore()})
}
function engraved(b,r=3.06,kind=0){
 b.cyl(ink,0,-.72,0,r-.26,.49,32,r-.05).cyl(brass,0,-1.02,0,r-.39,.18,32)
 b.cyl(old,0,-1.24,0,r-.98,.31,16,r-.49).cyl(teal,0,-1.45,0,r-1.12,.21,16)
 pier(b,r)
 b.cyl(kind===2?malachite:kind?ink:teal,0,.071,0,1.66,.033,48)
 b.rim(gold,0,.096,0,1.64,.036,.018,48).rim(brass,0,.097,0,.98,.023,.018,48)
 polar(kind===2?6:8,(a,j)=>{
 b.save(0,0,0,0,a)
 b.box(j%2?brass:gold,0,.098,1.33,.113,.023,.11,PI/4)
 if(kind===1)b.box(gold,0,.098,.76,.076,.021,.84,PI/4)
 else if(kind===2)b.rim(brass,0,.1,.72,.54,.028,.02,20)
 else b.box(brass,0,.1,.716,.35,.02,.35,PI/4)
 b.restore()
 })
 b.cyl(light,0,.111,0,.185,.024,8)
}
function shaft(b,r,h){
 b.cyl(old,0,-h/2-.61,0,r*.71,h,12,r).cyl(ink,0,-1.8,0,r+.14,.32,12)
 b.cyl(brass,0,-2.09,0,r+.08,.21,12)
 polar(8,a=>b.save(0,0,0,0,a).box(ivory,0,-h*.48-1, r*.86,.49,h*.9,.46,0,0,.012,.54).restore())
}
function cap(b,r,y){
 b.cyl(slate,0,y,0,r+.32,.41,24).cyl(brass,0,y+.25,0,r+.39,.12,24)
 b.ball(teal,0,y+.27,0,r,r*.81,r,20)
 polar(6,a=>b.save(0,0,0,0,a).hoop(brass,0,y+.27,0,r+.019,.043,0,0,22,PI).restore())
 finial(b,0,y+r,0,1.8)
}
const templates={}
function solid(tile,x,z,r,active){
 ;(tile.userData.solids??=[]).push({x,z,r,active})
}
function tile(id,parent){
 let kind=['g','s','f','r','e','m','z','x','i','k'].includes(id)?2:['t','u','n','room','h','turn','l','key','c','bolt'].includes(id)?1:0
 let g=group(parent),b=new Batch()
 g.userData.solids=[]
 const sunMouth=id==='c',style=regionalStyle(id),template=style?style+'/'+pierRadius(id):sunMouth?'sun-mouth':kind
 if(!templates[template]){
  const r=pierRadius(id)
  if(style)regionalPier(b,r,style)
  else engraved(b,r,kind)
  if(sunMouth){
   // Cut the overhanging rim outside the 2.60m supporting disc.
   // The existing initial-sun stair still supplies the real walk surface.
   doorway(b,[-2.11,-.40,2.635],[2.11,.30,r+.14])
   // A single recessed metal edge locks the cut into the existing stone.
   // Extra ramp geometry here would fight the original visible treads.
   b.box(slate,0,-.37,2.652,3.09,.065,.056)
   b.box(brass,0,-.331,2.666,3.02,.018,.041)
  }
  templates[template]=mesh(b,g)
 }else g.add(templates[template].clone())
 b=new Batch()
 if(['v','a','p','j','l','hub','arc','s','f','r','e','d','out','c','bolt','end'].includes(id)){
 let length={v:25,a:47,p:27,j:36,l:16,hub:27,arc:20,s:48,f:22,r:18,e:10,d:27,out:13,c:6,bolt:11,end:6}[id]
 if(!['e','r','f','end','v'].includes(id))shaft(b,2.41,length)
 }
 if(['a','v','hub','p','j','c','key','s','d','z','out','end'].includes(id)){
 let a=id==='hub'?PI/6:id==='v'?-PI/4:['c','out'].includes(id)?PI/4:['p','j','d','s','z'].includes(id)?H:0
 b.save(0,0,0,0,a)
 for(let side of sides){
  solid(g,side*2.43*cos(a),-side*2.43*sin(a),.30)
  if(id==='end'&&side===-1)continue // same footprint as the keeper
  b.cyl(pearl,side*2.43,.48,0,.297,.86,8,.188)
  b.cyl(brass,side*2.43,.95,0,.245,.122,8)
  if((id==='a'||id==='end'||id==='out')&&side===1)continue
  b.ball(light,side*2.43,1.2,0,.116,.246,.116,8)
  halo(g,side*2.43*cos(a),1.24,-side*2.43*sin(a),2.36)
 }
 b.restore()
 }
 if(['m','g','s','r','f','e','z'].includes(id)){
 for(let k of sides){
  // Leave the diagonal landing clear on both orientations of the splitter.
  if((id==='g'||id==='f')&&k<0||id==='e'&&k>0)continue
  solid(g,k*1.97,1.63,.35)
  pine(b,k*1.97,.1,1.63,2.3+sin(id.charCodeAt(0)+k)*.86)
  plant(b,k*2.47,.16,1.76,15)
 }
 if(id!=='m')leaves(b,2.91,17,true,id)
 }
 if(['w','m','k','b','door','room','x'].includes(id)){
 for(let k of sides)for(let j of sides){
  solid(g,k*2.13,j*2.13,.21)
  b.cyl(slate,k*2.13,.68,j*2.13,.189,1.36,8,.134)
  b.cyl(brass,k*2.13,1.38,j*2.13,.21,.112,8)
  b.cyl(light,k*2.13,1.59,j*2.13,.156,.315,6,.02)
 }}
 if(id==='room'||id==='n'||id==='turn'||id==='h'){
 for(let d of sides)b.save(0,0,d*2.62,0,0,H).cyl(brass,0,-3.56,0,.224,1.21,12).restore()
 }
 if(id==='t'||id==='n'||id==='room'){
 b.save(0,-1.62,0)
 gear(b,2.61,0,.22,36)
 b.restore()
 }
 if(['g','m','r','f','e','s'].includes(id)){
 const dirs={g:[-H],m:[H,-H],r:[H],e:[H],s:[-H],f:[0,-H]}[id]
 for(let a of dirs)b.save(0,0,0,0,a).box(ink,0,.112,1.54,.87,.045,3.04).box(brass,.45,.148,1.54,.083,.067,3.08).box(brass,-.45,.148,1.54,.083,.067,3.08).restore()
 }
 if(b.p.length)mesh(b,g)
 return g
}
function deck(length,kind,rise=6,count=steps,style=''){
 let b=new Batch(),d=length,width=widthOf(kind)
 if(kind==='stair'){
 for(let j=0;j<count;j++){
  let w=d/count,y=rise*(j+.5)/count
  const stepTint=style==='wedge'?0x64645a:pearl,lip=style==='wedge'?0xad7750:brass
  b.box(stepTint,0,y-.24,w*(j+.5),width,.42,w+.018).box(lip,0,y-.122,w*j+.04,4.36,.175,.11)
  for(let k of sides)b.box(j%4?gold:light,1.89*k,y-.012,w*(j+.5),.083,.052,w+.02)
 }
 }else if(style){
 regionalSpan(b,width,d,style)
 }else{
 span(b,0,d,width)
 if(kind==='aqua'){
  b.box(teal,0,.036,d/2,.93,.08,d)
  for(let k of sides)b.box(brass,k*.46,.086,d/2,.092,.1,d)
 }else{
  beam(b,.05,d-.05)
  if(kind==='duet'){
   for(const k of sides)b.box(blue,k*.78,.055,d/2,.09,.07,d)
   for(let i=1;i<12;i++)b.box(gold,0,.067,d*i/12,.33,.06,.33,0,PI/4)
  }
 }
 }
 return b
}
export function build(){
 thirdLighting()
 let root=group(scene),nodes={},events=[],far=[],sight=[],structures=[],atmos=[],rail=[],dawn=group(root)
 let prev=scene.children.length,hg=hinge(0,0,true),hframe=group(root)
 for(let item of scene.children.slice(prev))hframe.add(item)
 nodes.o=hg.pivot;nodes.o.userData.solids=[]
 let sail=group(root,0,0,-50),socket=group(sail,0,0,12),wheel=group(root,24,10,-50),arm=group(wheel,0,-10,0)
 let drum=group(root,-48,6,-98),railcar=group(drum,0,8,0)
 for(let id of Object.keys(names))if(id!=='o')nodes[id]=tile(id,id==='n'?socket:id==='u'?arm:id==='room'?railcar:id==='end'?dawn:root)
 // Matching paired arcs hang above the two inverted docks. They are
 // completely outside the head clearance of every entrance.
 const resonators=['v','l'].map(id=>{
  const pivot=group(nodes[id],0,4.35,0)
  const f=new Batch()
  for(const side of sides){
   f.save(side*.65,0,0,0,0,side*.42)
   f.rim(brass,0,0,0,1.32,.12,.13,32).rim(blue,0,.085,0,1.26,.052,.052,32)
   f.restore()
  }
  f.ball(light,0,0,0,.22,.22,.22,10)
  mesh(f,pivot);halo(pivot,0,0,0,2.65,blue,.68)
  return pivot
 })
 events.push((s,t)=>{
  for(const [i,m] of resonators.entries()){
   m.visible=!!s.link&&s.duet>0
   if(!m.visible)continue
   m.scale.setScalar(s.duet)
   m.rotation.set(.86,(i?-1:1)*t*.23,0)
  }
 })
 let vp=new Batch();shaft(vp,2.41,25)
 let plunger=mesh(vp,nodes.v)
 events.push((s,t,end)=>plunger.scale.y=1-.96*smooth(end*2.31))
 // The three measuring jars are perched above the vertical wheel. Each pour
 // physically changes the height of a bell and the water level of its source.
 for(let [j,id] of ['y','cup5','cup3'].entries()){
  let cap=[8,5,3][j],x=24+12*j,station=nodes[id],tower=nodes['tower'+cap]
  let b=new Batch();b.cyl(slate,0,-.93,0,2.78,.43,24)
  for(let d of sides){
   solid(station,1.72*d,-1.65,.34)
  b.save(1.72*d,0,-1.65)
   gaugeBody(b,cap,d===1);b.restore()
  }
  mesh(b,station)
  let basin=mesh(new Batch().cyl(blue,0,.07,0,1.62,.134,32),station,0,.097,0)
  let b2=new Batch();shaft(b2,2.24,46)
  for(let i=0;i<cap;i++)b2.cyl(brass,0,-2.54-i*1.72,0,2.25,.22,12)
  mesh(b2,tower)
  let wetKit=new Batch();gaugeWater(wetKit);let water=mesh(wetKit,station,1.72,.469,-1.65);
  const floatKit=new Batch();gaugeFloat(floatKit);const float=mesh(floatKit,station,1.72,.469,-1.65);float.name='float:'+cap;
  events.push(s=>{
   let v=s['v'+cap];basin.visible=v>.001;basin.scale.setScalar(Math.sqrt(.23+.77*v/cap))
   water.scale.set(1,Math.max(.001,v/cap*1.77),1);float.position.y=.469+v/cap*1.77;
  })
  let rail=new Batch()
  for(let d of sides){
   pillar(rail,0,-21,d*3.59,.46,51)
   rail.cyl(light,0,20,d*3.59,.62,.21,12)
   for(let k=0;k<cap;k++)rail.cyl(brass,0,20+(k-(j===2?0:4))*1.72,d*3.59,.49,.16,12)
  }
  mesh(rail,root,x,0,-26)
 }
 let chapel=new Batch()
 for(let d of sides){
  chapel.save(0,0,d*4.33,0,H);arch(chapel,0,5.2,0,4.67,27,.92,1.42);chapel.restore()
  solid(nodes.chime,1.2,d*2.3,.47)
  pine(chapel,1.2,0,d*2.3,4.15)
 }
 cap(chapel,5.61,9.78);leaves(chapel,3.1,22,true)
 mesh(chapel,nodes.chime)
 let pair=bg(orrery(root,64,23,-26,3.14,true));pair.rotation.y=H
 const backdrop=(b,x=0,y=0,z=0,hide=true)=>{
  let o=bg(mesh(b,root,x,y,z));if(hide)sight.push(o);return o
 }
 // A continuous arcade and twin cliff cities, with the opening mechanism as keystone.
 let b=new Batch()
 for(let d of sides){
 for(let j=0;j<9;j++){
  let x=d*(j%2?85:94)-14,z=16-j*18,t=7+17*cos(j*2.48+d)
  // Only the fourth east backdrop spire occupied the surveyed echo-fork lens.
  // Set its foundation back along the existing cliff, not inside the new room.
  if(d===1&&j===4){x+=12.5;z+=14.2;}
  // Preserve shoulder room along the outer edge of the fixed rising stair.
  spire(b,x-(d===1&&j===5?3.25:0),t,z,3.6+1.23*sin(j*1.85+d),70,j%3!==0)
  if(j%2){
   // Re-found the inverted eastern spire outside both banks of the walking
   // diagonal (75,22,-78)->(91,22,-91). This is a real world translation,
   // retained when all camera cutaway is disabled.
   const sx=d===1?(j===3?10:j===5?15:0):0,sz=d===1?(j===3?8.7:j===5?5.5:0):0;
   b.save(x+d*14+sx,-10,z-9+sz,0,0,PI);spire(b,0,0,0,4.16,72,false);b.restore()
  }
 }
 for(let j=0;j<6;j++)spire(b,d*(16+18*j),10+24*sin(j*13+d),-141-14*sin(j*2),4+j%2,85)
 }
 backdrop(b,0,0,0,false)
 for(let d of sides){
  let b=new Batch()
  for(let j=0;j<6;j++){
   b.save(d*49,-10,-109+20*j,0,H);arch(b,0,0,0,10.05,29,1.52,3.2);b.restore()
  }
  backdrop(b,d<0?-24:7)
  for(let j=0;j<3;j++){
   let a=new Batch()
   let x=d*(17+j*5),y=6+11*j,z=6+j*7
   if(d<0&&j===0)y=-4
   spire(a,0,y,0,3.17+j*.52,74)
   if(j>0){a.save(0,y-13,0,0,0,PI);spire(a,0,0,0,3.41,64,false);a.restore()}
   backdrop(a,x,0,z)
  }
 }
 // The approach is an inhabited surveying court. Low blue-glazed parapet
 // panels set off the warm path; the shadow-line below each coping is real.
 // Open gallery on the starting bridge.
 for(let z of [35,42]){
 let b=new Batch();arch(b,0,5.6,0,4.18,26,.92,1.4)
 for(let d of sides){finial(b,d*3.72,5.6,0,2.35);b.cyl(brass,d*3.72,-1,0,1.08,.63,10)}
 backdrop(b,0,0,z)
 }
 const parapets=[]
 for(let d of sides){
  const b=new Batch()
  for(let j=0;j<4;j++){
   let z=10.4+j*2.08
   b.cyl(old,d*3.4,-.67,z,.69,1.55,8);cypress(b,d*3.4,.1,z,2.4+.83*cos(j+d*.61),j+5*d);plant(b,d*3.9,.08,z,18)
  }
  for(let i=0;i<7;i++){
   const stone=[ivory,0xd6c4a7,0xe3d0ad,pearl][(i+1+d)%4]
   b.box(stone,d*3.29,-1.3,8.4+i*1.4,1.48,1.85,1.37)
   b.box(0x35505b,d*3.29,-.57,8.4+i*1.4,1.51,.22,1.38)
   b.box(0xb29569,d*3.29,-.416,8.4+i*1.4,1.49,.078,1.38)
   b.box(0x536f72,d*2.537,-1.05,8.4+i*1.4,.053,.55,1.15)
   b.box(gold,d*2.506,-.797,8.4+i*1.4,.042,.036,1.18)
   b.cyl(gold,d*2.68,-.344,8.4+i*1.4,.068,.07,8)
  }
  parapets.push([d,backdrop(b)])
 }
 let walk=mesh(new Batch().box(ink,0,-.82,0,8,.42,9.5).box(old,0,-1.41,0,6.75,.83,8.7),root,0,0,12.95)
 // Rail car coupled to the original wall, sliding transversely.
 b=new Batch()
 for(let s of sides){
  b.box(slate,0,2.08,s*2.32,35,.39,.52).box(brass,0,1.87,s*2.32,35,.16,.32)
  for(let j=-18;j<=18;j++)b.box(brass,j*.914,2.3,s*2.32,.18,.38,.37)
 }
 mesh(b,root,0,0,-14)
 for(let [id,a] of [['c',1],['l',-1],['hub',1],['d',-1],['key',1],['bolt',-1],['x',1]]){
 let b=new Batch();gear(b,2.83,0,.39,34);let o=mesh(b,nodes[id],0,-1.71,0)
 events.push((s,t)=>o.rotation.y=(s.claw+s.gear+s.link+s.reverse+s.hook+s.shutter+s.gate)*H*a)
 }
 // Cast the engine's drums in gunmetal, brass and verdigris.
 // Horizontal orbit, gimballed roll cradle, vertical water wheel.
 for(let r of [9.06,14.87]){
  let b=new Batch();band(b,r,96,.62,.57,r>10?ivory:slate)
  polar(12,(a,j)=>{b.save(0,0,0,0,a);b.box(gold,0,-.19,r,.16,1.14,1.31);b.restore()})
  mesh(b,sail,0,3.62,0)
 }
 b=new Batch()
 b.save(0,0,0,H);band(b,4.68,52,.44,.54);b.restore()
 for(let d of sides)b.box(brass,d*3.7,0,0,1.9,.36,.38)
 let gimbal=mesh(b,socket);sight.push(gimbal)
 events.push(s=>gimbal.rotation.z=-s.flip*PI)
 b=new Batch()
 gear(b,6.91,2.2,1.17,56);shaft(b,3.38,46);cap(b,3.46,4.12)
 polar(4,a=>{
  b.save(0,0,0,0,a)
  b.box(brass,0,3.52,5.68,.29,.51,8.6).box(slate,0,3.56,7.33,.72,.27,5.01)
  b.restore()
 })
 mesh(b,sail)
 b=new Batch();band(b,17.51,96,.78,.74);b.rim(brass,0,0,0,18.59,.11,.22,104)
 let giant=mesh(b,root,0,-2.95,-50);events.push((s,t,end)=>giant.rotation.y=-s.orbit*H-t*.018+end*PI)
 for(let d of sides){
  let b=new Batch();b.save(0,0,0,0,0,H)
  band(b,10.93,80,1.04,.88,d>0?ivory:teal)
  b.rim(gold,0,0,0,9.34,.16,.52,80)
  ticks(b,11.41,0,64,brass,.39,.87,.67)
  polar(12,(a,j)=>{
   b.save(0,0,0,0,a)
   b.box(j%3?brass:ivory,0,0,5.66,j%3?.14:.61,.42,8.81)
   b.box(gold,.49,0,7.1,.13,.27,5.2,.17)
   b.restore()
  })
  b.cyl(teal,0,0,0,1.57,1.57,16).cyl(brass,0,0,0,1.67,.59,16);b.restore()
  // The moving bucket docks through the wheel along its local X axis.
  doorway(b,[-2,-12.7,-2.4],[2,-7.3,2.4])
  let o=mesh(b,wheel,d*3.73,0,0);sight.push(o)
 }
 b=new Batch().save(0,0,0,0,0,H).cyl(ink,0,0,0,1.08,14.2,16).restore()
 polar(24,a=>b.save(0,0,0,a).box(brass,0,10.94,0,7.28,.11,.16).restore())
 doorway(b,[-5,-12.7,-3],[5,-7.3,3])
 let spokes=mesh(b,wheel);sight.push(spokes)
 b=new Batch()
 b.cyl(brass,0,-2.24,0,1.68,.38,16).cyl(teal,0,-2.99,0,1.16,1.26,16,1.53)
 mesh(b,nodes.u)
 for(let d of sides){
 let bucket=mesh(new Batch().cyl(blue,0,.14,0,.47,.26,16).hoop(gold,0,.24,0,.48,.043),nodes.u,d*1.8,.1,-1.53)
 solid(nodes.u,d*1.8,-1.53,.5,s=>s.water===1)
 events.push(s=>bucket.visible=s.water>.5&&s.water<1.5)
 }
 let cistern=mesh(new Batch().cyl(blue,0,0,0,.63,8.41,14),root,33.4,5.52,-60)
 events.push(s=>cistern.scale.y=Math.max(.001,s.water-1))
 for(let [x,y,z,r] of [[0,14,-50,6.43],[22,31,-94,11.7],[-27,23,-10,7.65],[11,7,-121,23.2]]){
  let o=bg(orrery(root,x,y,z,r,true,r>7));sight.push(...o.children.filter(m=>m.isMesh))
  if(x===0)events.push(s=>{o.position.x=23*smooth(s.final);o.position.y=y-12*s.final})
 }
 // The tower's one protruding tongue follows its screw.
 b=new Batch();shaft(b,2.29,45)
 for(let i=0;i<74;i++){
  b.save(0,0,0,0,i*.22)
  b.box(brass,0,20-i*.348,2.38,1.13,.153,.38,0,.53);b.restore()
 }
 let screw=mesh(b,root,0,0,-74)
 events.push((s,t)=>{screw.rotation.y=s.lift*H;screw.position.y=s.lift*10-21.5})
 b=new Batch();b.box(ink,0,-.43,3.18,2.83,.65,1.56).box(gold,0,.02,3.17,2.89,.13,1.59)
 mesh(b,nodes.t)
 for(let d of sides){
 let b=new Batch()
 pillar(b,0,-23,0,.61,47);finial(b,0,24,0,1.9)
 for(let j=0;j<=2;j++)b.cyl(brass,0,j*10,0,.85,.48,10).cyl(light,0,j*10+.35,0,.86,.16,10)
 backdrop(b,d*4,0,-77.85)
 let weight=mesh(new Batch().cyl(ink,0,0,0,.99,6.2,12).cyl(brass,0,0,0,1.14,4.24,12).cyl(pearl,0,0,0,1.21,3.72,12),root,d*4,20,-70)
 events.push(s=>weight.position.y=18-s.lift*10)
 }
 // Hanging orchard. Water is a separate directed network from the walkways.
 for(let i=0;i<5;i++){
 let b=new Batch(),x=18-i*12,z=-119-(i%2)*6
 arch(b,0,24,0,6.21,52,1.16,2.56)
 for(let k of sides){pine(b,k*5.61,24,0,4.31);plant(b,5.24*k,24,1.55,31)}
 b.box(old,0,30.53,0,12.5,.97,2.63).box(brass,0,31,0,12.49,.17,2.72)
 for(let j=-2;j<=2;j++){pine(b,j*2.14,31,0,1.8+1.91*cos(j*4+i)**2);plant(b,j*2.11,31,1.4,17+j*4)}
 backdrop(b,x,0,z)
 }
 for(let [x,y,z] of [[22,23,-88],[-10,17,-111],[-32,11,-75],[-33,21,-112],[27,17,-69],[37,19,-76]]){
  let b=new Batch();shaft(b,3.7,52);b.cyl(pearl,0,-.44,0,4.29,.93,16)
  leaves(b,4.12,26)
  for(let j=-2;j<=2;j++)pine(b,sin(j*2.8)*2.24,0,cos(j*2.8)*2.24,4.3+2*sin(j*3.7))
  backdrop(b,x,y,z)
  for(let k of sides){
   let o=bg(mesh(new Batch().box(sea,0,-22,0,.58,44,.29).box(blue,k*.36,-20,0,.11,40,.19),root,x+k*1.4,y,z+4.25))
   events.push((s,t)=>o.scale.x=.88+.17*sin(t*1.67+z))
  }
 }
 for(let d of sides){
  let b=new Batch();b.box(slate,0,0,0,.46,.51,18).box(brass,0,.19,0,.56,.29,18.4)
  for(let j=-12;j<=12;j++)b.box(gold,0,.41,j*.73,.21,.11,.184)
  mesh(b,root,-12+2.11*d,17,-92)
  let col=mesh(new Batch().cyl(brass,0,0,0,.29,3.84,10).cyl(teal,0,0,0,.64,1.2,10),root,-12+d*1.63,17,-86)
  events.push(s=>col.position.z=-86-s.slide*12)
 }
 let water=(x,z,a,d,condition)=>{
  let b=new Batch()
  b.box(blue,0,0,d/2,.771,.045,d)
  let o=mesh(b,root,x,20.169,z);o.rotation.y=a
  let drops=new Batch()
  for(let j=0;j<7;j++)drops.box(0xc4feff,.257*sin(j*2),.031,.41+(d-1.62)*j/7,.041,.012,.32+j%3*.086)
  let rip=mesh(drops,o)
  events.push((s,t,end,mech)=>{o.visible=!!condition(s)&&!(mech>.01&&mech<.99&&d!==12.001);rip.position.z=t*1.73%1.2})
 }
 water(12,-86,-H,12.001,()=>true)
 const westOpen=s=>!s.valve&&!s.slide
 water(0,-86,-H,12,westOpen)
 water(-12,-86,Math.atan2(-9,-2),Math.hypot(9,2),westOpen)
 water(0,-86,PI,12,s=>s.valve)
 water(0,-98,-H,24,s=>s.slide&&s.valve)
 for(let id of ['s','r','e']){
 let pool=mesh(new Batch().cyl(blue,0,0,0,1.462,.048,40).rim(gold,0,.011,0,1.586,.093,.062,40),nodes[id],0,.181,0)
 events.push((s,t)=>{pool.visible=id==='s'||(id==='e'?s.slide&&s.valve:s.tank===1||!s.valve&&!s.slide);pool.position.y=.184+.012*sin(t*1.67)})
 }
 b=new Batch()
 for(let j=0;j<3;j++)b.box(j===1?blue:sea,(j-1)*.45,-15,0,.484,30,.24)
 let stream=mesh(b,root,-29.08,19.95,-104)
 let wheel2=group(root,-32.5,11.22,-104)
 for(let d of sides){
 let b=new Batch();b.save(0,0,0,H);band(b,6.74,52,.53,.38,teal);gear(b,4.97,.27,.39,32);b.restore()
 mesh(b,wheel2,0,0,d*1.53)
 }
 b=new Batch()
 polar(18,a=>b.save(0,0,0,0,0,a).box(brass,0,6.19,0,.13,1.62,3.67).box(ivory,0,6.74,0,.16,.62,3.55).restore())
 mesh(b,wheel2)
 let pressure=0
 events.push((s,t,end,mech,dt)=>{
  stream.visible=!!(s.slide&&s.valve&&s.gate);stream.scale.x=.96+.12*sin(t*4)
  if(stream.visible)pressure+=dt*.5
  wheel2.rotation.z=-pressure
 })
 b=new Batch()
 b.save(0,0,0,H);band(b,7.46,56,.59,.51,pearl);b.restore()
 let gardenDrum=mesh(b,root,-24,17,-110)
 sight.push(gardenDrum)
 events.push(s=>gardenDrum.rotation.z=-PI*s.garden)
 // Pearled cage with a moving roof, an internal axial rail and an independent gimbal.
 // Two radial doorways rotate with the cage. The other exits run axially.
 for(let j=0;j<=3;j++){
  let b=new Batch();b.save(0,0,0,H)
  band(b,12.19,72,.89,1.1,j%2?teal:ivory)
  b.rim(gold,0,0,0,10.88,.126,.56,72)
  polar(16,(a,k)=>b.save(0,0,0,0,a).box(k%4?brass:ink,0,0,10.99,k%4?.23:1.06,1.22,1.67).restore())
  b.restore()
  const z=9*j-1.5
  if(j<2)drumPortals(b,z)
  sight.push(mesh(b,drum,0,0,z))
 }
 polar(8,(a,j)=>{
 let b=new Batch()
 b.box(j%2?slate:ivory,0,0,12,1.3,1.03,30).box(gold,0,-.53,12,.24,.19,30)
 for(let k=0;k<=3;k++)b.box(brass,0,0,9*k-1.5,1.73,1.41,.92)
 if(j%2){
  for(let k=0;k<3;k++){
   b.save(0,0,k*9+3,0,H)
   arch(b,0,0,0,4.56,2.44,.45,.63);b.restore()
  }
 }
 if(j===7){
  doorway(b,[-4,-4,-3.1],[4,4,3.1])
  doorway(b,[-4,-4,10.15],[4,4,13.85])
 }
 let m=mesh(b,drum,-11.51*sin(a),11.51*cos(a),0)
 m.rotation.z=a;sight.push(m)
 })
 b=new Batch()
 for(let d of sides){
 b.box(brass,d*2.41,11.11,12,.34,.38,29)
 for(let j=0;j<42;j++)b.box(ink,d*2.41,11.02,j*.663-1.27,.47,.39,.23)
 }
 mesh(b,drum)
 b=new Batch();b.save(0,0,0,H);band(b,4.91,56,.42,.74,slate);b.restore()
 for(let d of sides)doorway(b,[d*4.7-1,-2.6,-2.65],[d*4.7+1,2.6,2.65])
 let rr=mesh(b,railcar);sight.push(rr)
 events.push(s=>rr.rotation.z=-s.inside*PI)
 b=new Batch()
 for(let d of sides){
 b.cyl(brass,d*2.41,0,0,.081,34,6)
 b.cyl(ink,d*2.41,0,0,.77,6.51,10).cyl(gold,d*2.41,0,0,.85,4.91,10).cyl(pearl,d*2.41,0,0,.89,4.16,10)
 }
 // Hang both counterweights outside the walking disc on the inverted
 // approach, so their upward cables and lowest rims clear its full width.
 let counter=mesh(b,root,-63,8,-90.21)
 counter.name='outboard-window-counterweights'
 events.push(s=>counter.position.y=13-s.shutter*13+s.rail*1.4)
 for(let d of sides){
 let shutter=mesh(new Batch().box(teal,0,0,0,1.61,6.07,.49).box(brass,0,0,0,.34,6.22,.54),root,-39,6,-69)
 events.push(s=>shutter.position.x=-39+d*(.84+3.11*s.shutter))
 }
 // Return viaduct and the great outer instrument.
 for(let j=0;j<3;j++){
 let b=new Batch()
 arch(b,0,.44,0,6.73,24,.89,1.92)
 for(let d of sides)finial(b,d*6.3,.6,0,2.36)
 let o=backdrop(b,-33.33+13.33*j,0,-26);o.rotation.z=PI
 events.push(s=>{o.position.y=mix(20.1,7.8,s.link)-s.final*7.2;o.scale.y=1-.96*smooth(s.final*1.8)})
 }
 for(let [x,z,r] of [[-40,-46.1,7.16],[-40,-58.5,5.49]]){
 let b=new Batch().save(0,0,0,H);band(b,r,64,.57,.72);b.restore()
 let m=mesh(b,root,x,0,z);sight.push(m);events.push(s=>m.rotation.z=s.return*H-s.link*PI)
 }
 for(let j=0;j<3;j++){
  let b=new Batch(),r=79+5*j
  if(j===1){
   // An open sighting truss, not a solid decorative wall revolving through the
   // new study. Keep its two lips, clamps and original slow clockwork motion.
   for(let side of [-1,1])b.rim(side<0?brass:old,0,side*.47,0,r+side*.68,.146,.17,144);
   for(let k=0;k<48;k++){let a=k*TAU/48;b.save(0,0,0,0,a)
    .box(teal,0,0,r-.01,.136,1.65,.17,0,0,.74)
    .box(brass,.02,.28,r+.36,.19,.13,.35).restore();}
  }else band(b,r,144,1.56,1.86,ivory)
  b.rim(gold,0,0,0,r+1.23,.14,.24,144)
  polar(24,(a,i)=>{
   if(j===1&&i%2)return;
   b.save(0,0,0,0,a).box(teal,0,0,r,j===1?.47:.79,j===1?1.77:3.16,j===1?1.69:3.7).box(gold,0,0,r-.14,j===1?.68:1.19,j===1?1.83:3.27,.43)
   if(!(i%3))b.ball(brass,0,0,r+1.72,1.37,1.37,1.37,12)
   b.restore()
  })
  // The second moving annulus belongs behind the northern district. Leave
  // every physical rib attached and keep its clockwork; put the entire
  // swept volume behind the last walkable level instead of hiding it on
  // selected camera views. The local radius is below 88 m.
  let ring=backdrop(b,-8,5,j===1?-217:-50)
  if(j===1)ring.name='sky:rear-clockwork-annulus'
  events.push((s,t,end)=>ring.rotation.set([.42,1.36,-.55][j]+.06*sin(.1*t)+end*(j-1)*.45,0,[.31,-.21,-.67][j],'ZXY'),)
  events.push((s,t,end)=>ring.rotateY((j%2?1:-1)*(.016*t+s.orbit*.14+s.house*.17+end*PI)))
 }
 let corona=bg(orrery(root,0,29,-69,17.5,true))
 events.push((s,t,end)=>{corona.position.y=37-end*27;corona.position.z=-69+end*12;corona.rotation.z=end*PI})
 // A second annulus of hanging arcades rises into view at the last turn.
 for(let side of sides){
  let b=new Batch()
  for(let j=0;j<4;j++){
   b.save(0,0,-16*j,0,H)
   arch(b,0,0,0,7.98,29,1.19,2.17)
   spire(b,7.3,1.74,0,2.18,36,j%2===0)
   b.restore()
  }
  let nave=backdrop(b,side*20,-38,-18);nave.rotation.z=PI
  events.push((s,t,end)=>{nave.visible=end>.001;nave.position.y=-42+48*smooth(end);nave.rotation.y=side*.18*(1-end)})
 }
 let sun=mesh(new Batch().ball(light,0,0,0,6.4,6.4,6.4,52),corona)
 halo(sun,0,0,6.46,31,0xffc65a,1.13)
 events.push((s,t,end)=>sun.scale.setScalar(.01+end*1.09))
// A real ribbed heliostat fans out over the last landing as the existing
 // solar staircase rises. Hinges, two skins, ribs and feet are independent
 // of walkable meshes; they remain away from the head-clearance envelope.
 const fanMetal=0x3d5258,blueGlass=[0x548e91,0x77b2ae,0xafc6a8,0xb7b99a,0xd4b37d],fanRoots=[];
 for(const side of sides){
  const carrier=group(nodes.end,side*4.42,1.44,-2.64),b=new Batch();
  // Twin cheek plates tie the axle back to the arch stanchion; it is not
  // a floating emblem. Pin axis runs through each plate and all five leaves.
  for(let cheek of [-1,1]){
   b.box(fanMetal,-side*.52,-.24,cheek*.22,1.22,.23,.14,0,side*.31);
   b.box(brass,-side*.93,-.31,cheek*.22,.25,.51,.20);
  }
  b.save(0,0,0,H);
  b.cyl(ink,0,0,0,.615,.54,20).cyl(brass,0,.320,0,.474,.128,20);
  b.cyl(fanMetal,0,.421,0,.336,.106,16).restore();
  mesh(b,carrier);
  for(let j=0;j<5;j++){
   const part=group(carrier),r=new Batch(),L=5.15+.57*(4-j),w=.32+.035*j;
   // Folded double-curvature blades: a bright leading arris, blue obverse,
   // shaded reverse. Three planar sections make the camber legible without glow.
   const A=[0,.22,.10],B=[side*w*1.45,L*.52,.21],C=[side*.45,L,-.14],D=[-side*w*.78,L*.56,-.26];
   const spine=[side*.12,L*.54,.32],P=c=>c.map((v,i)=>i===2?v-.10:v);
   for(let [aa,bb] of [[A,B],[B,C],[C,D],[D,A]]){
    if(side<0)[aa,bb]=[bb,aa];
    let B0=P(aa),B1=P(bb),S=P(spine);
    r.face(blueGlass[j],aa,bb,spine,spine);r.face(fanMetal,B1,B0,S,S);r.face(brass,aa,B0,B1,bb);
   }
   r.box(fanMetal,0,L*.49,.012,.10,L*.85,.114,0,-side*.035);
   r.box(0xdbbf87,side*.08,L*.48,.30,.035,L*.80,.064,0,-side*.035);
   r.cyl(brass,0,.28,.10,.18,.19,10,.12);mesh(r,part);fanRoots.push([side,j,part]);
  }
 }
 events.push((s,t,end)=>{let u=smooth(clamp((end-.43)/.57));for(let [k,i,m] of fanRoots){m.rotation.z=-k*(.085+i*.036+u*(.22+i*.181));m.rotation.y=k*(i-2)*.10;}});
 let stairsArch=new Batch()
 arch(stairsArch,0,5,0,3.95,5,.64,1.25)
 mesh(stairsArch,nodes.end,0,0,-1.3)
 // Reuse a single geometry for each bridge length. Only links touching a
 // moving part retract. None are walkable until their locking pins settle.
 let links=new Map(),segments=new Map()
 function bridge(i,j,kind,p,f){
  if(f<=.001)return
  const {a,start,length,yaw,rise,count}=profile(p[i],p[j],kind)
  if(length<.01)return
  const style=regionalStyle(i)===regionalStyle(j)?regionalStyle(i):''
  const key=i+'-'+j+'-'+kind,segkey=style+'/'+kind+length.toFixed(4)+'/'+(kind==='stair'?rise+'/'+count:'')
  let g=links.get(key)
  if(!g){g=group(root);links.set(key,g)}
  // The same sockets can have multiple lengths. Retain one mesh per link,
  // but choose the deck geometry from the current, locked endpoint poses.
  if(g.userData.deck!==segkey){
   let deckMesh=segments.get(segkey)
   if(!deckMesh){
    deckMesh=mesh(deck(length,kind,rise,count,style),g)
    g.remove(deckMesh)
    segments.set(segkey,deckMesh)
   }
   if(!g.children.length)g.add(deckMesh.clone())
   const surface=g.children[0]
   surface.geometry=deckMesh.geometry
   surface.position.z=start;surface.userData.landmark=true;surface.userData.lane=true
   g.userData.deck=segkey
  }
  g.visible=true;g.position.set(a.x,a.y,a.z)
  g.rotation.set(0,yaw,a.r*H,'ZYX')
  g.children[0].scale.z=f
 }
 let lamp=mesh(new Batch().rim(light,0,0,0,2.024,.042,.036,64).rim(gold,0,0,0,2.169,.021,.033,64),root)
 lamp.layers.set(1)
 let spark=mesh(new Batch().box(light,0,0,0,.061,.076,.057),root);spark.visible=false
 let grit=Array.from({length:28},()=>{let m=spark.clone();root.add(m);m.layers.set(1);return m})
 // Pressure and cable are physical indicators, shared by both faces.
 let boom=new Batch().box(slate,0,0,0,.62,1,.94).box(gold,0,0,.47,.18,1,.12)
 let struts=[-1,1].map(d=>boom.bake(sail,d*3.76,3.2,12))
 for(let d of sides){
 let sleeve=mesh(new Batch().cyl(teal,0,0,0,1.5,1,12).cyl(blue,0,0,0,1.52,.76,12),root)
 if(d===1)new Batch().box(ink,0,-.43,0,6.8,.68,4.8).box(brass,0,-.87,0,6.94,.24,4.92).bake(nodes.bolt)
 events.push(s=>{sleeve.scale.y=2.8+6*s.siphon;sleeve.position.set(-12+d*2.1,17-3*s.siphon,-86-s.slide*12);sleeve.scale.x=sleeve.scale.z=.255})
 }
 living({root,nodes,events,drum,sail,hframe})
 // 兩座懸鐘是橋心的方向標。藍銅方燈只出現在可以操作的基座上。
 const cyan=0x76e9dc,beacons=[],linksOn=[]
 let bell=new Batch()
 for(const d of [-1,1]){
  let x=3.64*d;solid(nodes.o,x,0,.47)
  bell.cyl(ink,x,.19,0,.47,.41,8).cyl(gold,x,.42,0,.43,.06,8)
  bell.cyl(teal,x,1.29,0,.17,1.72,8).cyl(brass,x,2.11,0,.32,.19,8)
  bell.hoop(gold,x,2.98,0,.8,.054,0,0,24)
  bell.cyl(brass,x,2.99,0,.41,.7,12,.22).cyl(light,x,2.63,0,.48,.085,12)
  bell.ball(gold,x,2.52,0,.13,.13,.13,9)
  halo(nodes.o,x,2.7,.15,2.9,0xffc971,.51)
 }
 bell.bake(nodes.o)
 // Two different inlays survive a camera reversal. Attach them to the
 // moving gallery, and remove them when the gallery becomes the sun stair.
 const fork=new Batch()
 for(const dx of [-.19,.19])fork.rim(light,dx,.074,2.24,.32,.078,.026,20)
 fork.box(teal,2.25,.08,0,.73,.04,.73,PI/4).box(blue,2.25,.112,0,.51,.029,.51,PI/4)
 const forkSign=fork.bake(nodes.w)
 const pointer=new Batch()
 for(const d of sides)pointer.box(blue,2.62,.14,d*.16,.4,.028,.082,d*.72)
 const chevron=pointer.bake(nodes.w)
 events.push(s=>{
  forkSign.visible=chevron.visible=s.roll===1&&!s.final
  chevron.rotation.y=s.claw?-H:0
 })
 let road=new Batch()
 for(let d of sides)for(let j=0;j<6;j++)road.box(light,d*.8,.119,3.4+j*1.42,.058,.025,.82)
 const paving=road.bake(root)
 let sign=new Batch().cyl(teal,0,.16,0,.31,.3,8).cyl(brass,0,.33,0,.29,.095,8)
 sign.box(teal,0,.66,0,.11,.74,.11).box(cyan,0,1.13,0,.41,.41,.15,0,PI/4)
 // Tall open diamond on a stepped base reads edge-on as well as head-on.
 sign.cyl(ink,0,.124,0,.38,.21,8).cyl(cyan,0,.264,0,.34,.046,8)
 for(const a of [0,H]){
  sign.save(0,1.13,0,0,a,PI/4)
  for(const d of sides)sign.box(gold,d*.35,0,0,.055,.73,.065).box(gold,0,d*.35,0,.73,.055,.065)
  sign.restore()
 }
 sign.box(cyan,0,1.13,0,.15,.41,.41,0,PI/4)
 sign.box(teal,0,.48,0,.16,.4,.16)
 const sample=sign.bake(nodes.c,1.99,0,1.3)
 for(let id of Object.keys(nodes)){
  if(!tools[id])continue
  // Leave clearance around the cypresses and the water gauge on the jars.
  const side=['g','m','r','e'].includes(id)?-1:1
  // Keep the waist of the two upper landings clear; the near edge of
  // the generic board overlapped the actual approach from Echo Bank.
  const echoBoard={echoGauge:[-2.16,-1.15],echoFork:[.25,2.18],echoLift:[2.13,1.09],echoPivot:[0,2.19],echoToe:[2.85,2.70],echoWall:[2.85,2.70],trussCurl:[-1.93,-1.48],trussSill:[-.63,2.18]}[id]
  const [x,z]=echoBoard??[id==='r'?-1.82:['g','m','e'].includes(id)?1.82:1.99,side*1.3]
  solid(nodes[id],x,z,.39,s=>!!options(s,id).length)
  const m=id==='c'?sample:sample.clone()
  if(id!=='c')nodes[id].add(m)
  m.position.set(x,0,z)
  if(id==='echoToe'||id==='echoWall'){
   // The local -X/-Z bridges stay clear. Seat the complete marker and
   // its registered base on the unused +X/+Z quarter, not inside the
   // free standing rim. This marker never spins independently of its node.
   const bracket=new Batch().save(0,0,0,0,-Math.atan2(z,x))
    .box(ink,-.82,-.39,0,2.12,.18,.46)
    .box(brass,0,-.145,0,.70,.32,.60)
    .box(slate,-.86,-.87,-.165,2.02,.13,.11,0,.51)
    .box(slate,-.86,-.87,.165,2.02,.13,.11,0,.51)
    .box(brass,-1.76,-1.34,0,.24,.23,.47).restore().bake(m)
   bracket.name='echo-bearing:underhung-action-marker'
  }
  let glow=halo(nodes[id],x,1.14,z+.08,2.4,cyan,.65)
  beacons.push({id,m,glow})
 }
 // 牽引時，鏈節沿著橋背向下亮起，直到軌道及配重。
 let link=new Batch().hoop(brass,0,0,0,.245,.068,0,0,12)
 const chain=group(root,0,0,-14)
 for(let i=0;i<34;i++){
  const m=link.bake(chain,.55,0,2.06)
  m.rotation.y=i%2?1.06:.12
  m.scale.y=1.43
  let glow=i%3===0?halo(chain,.55,0,2.14,1.67,0xffbb4a,.66):null
  linksOn.push({m,glow})
 }
 for(let k=0;k<=4;k++)solid(nodes.trussLoad,-3.6+k*1.8,3.78,.94,s=>(s.trussSocket??0)===k)
 const trussYokeModel=buildTrussYokeModel({root,Batch,group,nodes})
 const trussModel=buildTrussZoneModel({root,Batch,group,nodes})
 const trussRelay=buildTrussRelay({Batch,group,nodes})
 const trussVantage=buildVantageModel({Batch,group,root,nodes})
 const trussCrossed=buildCrossedLeaves({Batch,group,nodes})
 const trussOptical=buildOpticalModel({Batch,group,nodes})
 const returnDrum=makeReturnDrum({Batch,group,nodes})
 solid(nodes.echoFootSocket,...returnDrumDimensions.centre,.25,s=>drumReady(s,'echoFootSocket'))
 solid(nodes.trussLoad,.72,-7.05,1.01,s=>s.study&&s.echoLatch&&s.echoShunt===1&&!s.final)
 solid(nodes.trussPocket,-1.79,1.92,.69,s=>!!s.trussKeyDone)
 const trussWitness=buildTrussWitness({Batch,group,nodes})
 // A physical footprint for the existing lever bases and linked uprights.
 // Neither is in the crossing stripe; do not let free exploration enter one.
 for(const [id,x,side] of [['trussJaw',-1.93,1],['trussAnchor',1.93,2]])
  solid(nodes[id],x,-.83,.47,s=>s.study&&s.echoLatch&&s.water===2&&s.echoShunt===side&&!s.final)
 trussModel.linkWitness(trussWitness.parts)

 const workshop=buildWorkshop(root,nodes)
 const echoRoot=group(root),echoArt=buildEchoWellArt({root:echoRoot,Batch,group}),echoVigil=buildWellVigil({root:echoRoot,Batch,group,nodes}),notchModel=buildEchoNotchModel({root:echoRoot,Batch,group})
 const notchStory=buildNotchStory({root:echoRoot,index:notchModel.index,nodes,Batch,group})
 const replyLights=lanterns(nodes)
 let shown,priorAt,lit=0,notchReduced=false
 function guide(g,dt){
  notchReduced=!!g.prefs.reduce
  const notchReady=canVisitEchoNotch(g.s)
  const notchCaption=notchStory.update({s:g.s,t:g.time,g,measurement:notchReady?echoNotchMeasure(g.s):null,ready:notchReady})
  if(notchCaption&&g.live)g.say(notchCaption,4.8,'story')
  const trussReady=!!(g.s.study&&g.s.water===2&&g.s.echoLatch&&!g.s.final)
  const trussCue=trussWitness.update({s:g.s,g,bearing:trussReady?bearingForces(g.s):null,ready:trussReady})
  if(trussCue&&g.live)g.say(trussCue,4.8,'story')
  replyLights(g)
  const echoCue=echoVigil.update({s:g.s,t:g.time,g})
  if(echoCue&&g.live)g.say(echoCue.text,6,'story')
  paving.visible=!g.s.roll&&!g.s.final&&!g.anim
  if(!g.live)return
  for(const arch of resonators){
   if(arch.visible&&!g.anim&&g.memories.includes('duet')){
    arch.scale.setScalar(g.prefs.reduce?1.18:1.18+.06*sin(g.time*2.4))
   }
  }
  const observation=g.observe||g.preview
  const progress=intro(g)&&!g.visited.includes('b')
  let factor=observation?1:progress?g.s.roll===2&&g.s.claw?.05:.45:0
  lit=mix(lit,factor,1-Math.exp(-dt*4.3))
  if(cam.userData.light){
   const level=cam.userData.light
   g.baseFog=level[6];g.zoneFog=lit*.044;level[6]+=g.zoneFog
  }
  if(shown!==g.s||priorAt!==g.at){
   shown=g.s;priorAt=g.at
   const near=area(g.edges,g.at)
   for(let b of beacons){
    const o=options(g.s,b.id)
    b.available=o.some(a=>a.next)
    b.m.visible=!!o.length&&near.has(b.id)
   }
  }
  for(let b of beacons){
   b.glow.visible=b.available&&b.m.visible
   if(b.glow.visible)b.glow.material.opacity=g.prefs.reduce?.5:.56+.24*sin(g.time*3.12)
  }
  const u=g.anim?.kind==='slide'&&g.at==='c'?g.anim.ease:null
  if(g.prefs.reduce)workshop.pulse.position.copy(workshop.socket)
  const amount=u===null?g.s.claw:g.s.claw?1-u:u
  chain.visible=!g.s.final&&g.s.roll===1
  if(chain.visible)for(let [i,{m,glow}] of linksOn.entries()){
   let y=(i*.55+.5)*(12+amount*7)/19
   m.position.y=y
   if(glow){glow.position.y=y;glow.visible=amount>.94||u!==null&&abs(1-i/33-u)<.22}
  }
 }
 const casts=new Map()
 for(let g of [sail,wheel,giant,nodes.l,nodes.t,nodes.d,nodes.p,nodes.j])g.traverse(m=>{
  if(!m.isMesh)return
  let geo=m.geometry
  if(casts.has(geo)){m.geometry=casts.get(geo);return}
  let copy=geo.clone(),a=copy.attributes.tint.array
  for(let i=0;i<a.length;i+=4){
   if(a[i+3]===0&&a[i]>.44){a[i]*=.43;a[i+1]*=.32;a[i+2]*=.29}
   else if(a[i+3]===1&&a[i]<.9){a[i]*=.68;a[i+1]*=.68;a[i+2]*=.83}
  }
  casts.set(geo,copy);m.geometry=copy
 })
 let base=poses(initial),lastTime=0
 for(let [id,o] of Object.entries(nodes))o.traverse(m=>{if(m.isMesh)m.userData.landmark=true})
 function apply(s,t,id,anim,phase,display,dt,trussAttempt){
 
 let p=poses(s),u=anim?.fraction??0,f=anim?.ease??0
 for(let [key,g] of Object.entries(nodes)){
  let {x,y,z,r,a}=p[key]
  if(key==='trussCurl')g.visible=!!(display.trussLoop||s.trussLoop)
  else if(key==='trussSight')g.visible=!!display.trussRelayAnchored&&display.trussWarrant===226&&!display.echoFace&&display.echoShunt===1
  else if(key==='trussSaddle')g.visible=trussCrossedSupport(display).ground&&!display.echoFace&&!display.final
  else if(key==='trussNorth')g.visible=trussCrossedSupport(display).top&&!display.echoFace&&!display.final
  else if(isTruss(key))g.visible=!!display.study&&!!display.echoLatch&&!display.final
  if(isEchoWell(key))g.visible=!!display.study&&!display.final
  if(key==='o')continue
  if(key==='n'){g.rotation.z=r*H;continue}
  if(key==='u'){g.rotation.x=s.wheel*H;continue}
  if(key==='room'){g.rotation.z=PI+s.inside*PI;continue}
  g.position.set(x,y,z);g.rotation.set(0,(key==="g"?-a:a)*H,r*H,'ZYX')
 }
 workshop.update(s,id,anim)
 trussModel.update(s,id,anim,display,t,trussAttempt);trussYokeModel.update(s);trussRelay.update(s,display);trussVantage.update(display,anim);trussCrossed.update(display,anim);trussOptical.update(display,anim)
 echoRoot.visible=!!(display.study&&!display.final)
 echoArt.setVisible(echoRoot.visible)
 const fresh=anim?.kind==='echo-low'||anim?.kind==='echo-high'?Math.sin(PI*u)**2:0
 const received=echoWellSignal(display,s.echoDeck||0)
 echoArt.update({level:s.echoDeck||0,low:anim?.kind==='echo-low'?fresh:received.low*.64,
  high:anim?.kind==='echo-high'?fresh:received.high*.75,t})
 notchModel.update(s,t,canVisitEchoNotch(display),notchReduced)
 socket.position.y=s.vaultY||0
 for(let bar of struts){bar.position.y=(socket.position.y+3.6)/2;bar.scale.y=.5+abs(socket.position.y-3.6)}
 sail.rotation.y=s.orbit*H;wheel.rotation.x=-s.wheel*H
 drum.rotation.z=s.house*H;railcar.position.z=s.rail*12
 hframe.position.y=22*s.final
 hg.rotate(s.roll*H,s.roll*.5)
 dawn.visible=!!s.final
 dawn.scale.setScalar(Math.max(.001,smooth((s.final-.58)/.42)))
 for(let fn of events)fn(s,t,phase,anim?.kind==='leaf'||anim?.kind==='slide'?u:0,dt)
 for(let fn of drift)fn(t,s.house+s.orbit*.46+s.roll*1.2+phase*4)
 for(let g of links.values())g.visible=false
 if(!anim)for(let e of bridges(display,p))bridge(...e,p,1)
 else{
  let {old,newp,e0,e1}=anim
  for(let [a,b,k] of e0){
   let same=e1.some(([i,j])=>a===i&&b===j)&&[a,b].every(i=>!['x','y','z','r','a'].some(c=>old[i][c]!==newp[i][c]))
   bridge(a,b,k,old,same?1:1-smooth(u/.143))
  }
  for(let [a,b,k] of e1){
   if(links.get(a+'-'+b+'-'+k)?.visible)continue
   const extent=anim.kind==='duet'&&k==='duet'?smooth((u-.3)/.44):smooth((u-.81)/.19)
   if(extent>0)bridge(a,b,k,newp,extent)
  }
 }
 let pt=p[id]
 lamp.position.set(pt.x,pt.y,pt.z);lamp.rotation.z=pt.r*H
 lamp.translateY(.162);lamp.visible=!anim
 lamp.scale.setScalar(1+.016*sin(t*3.7))
 for(let [j,o] of grit.entries()){
  o.visible=u>.02&&u<.98
  if(o.visible){let a=j*2.4,r=2.61+u*1.4;o.position.set(r*cos(a),sin(PI*u)*(1+j%7*.26),r*sin(a)).applyAxisAngle(v(0,0,1),pt.r*H).add(v(pt.x,pt.y,pt.z));o.scale.setScalar(sin(u*PI));o.rotation.x=u*8}
 }
 return p
 }
 // Test the boom against small spatial cells of solid architecture.
 // Thin ornaments do not pump the camera. The fragment mask keeps the
 // approach visible even before the damped boom finishes its travel.
 let hit=v(),box=new T.Box3(),ray=new T.Ray(),inv=new T.Matrix4(),center=v(),dir=v(),cells=new WeakMap(),last=0,pull=0
 function trim(foot,id,wide,t,dest=null,steady=false,duet=false){
  let eye=cam.position,focus=foot.clone().addScaledVector(cam.up,.93)
  // On the wall, the near parapet of the disconnected starting
  // bridge sits between the lens and the hinge. Cull only that side,
  // including its planters. Keep the walkable surface and supports.
  for(const [side,rail] of parapets){
   rail.visible=!(id==='o'&&cam.up.x<-.99&&side*eye.x>2.6&&eye.z>7&&foot.z<5)
  }
  root.updateMatrixWorld()
  let along=eye.clone().sub(focus),length=along.length(),depth=-focus.clone().applyMatrix4(cam.matrixWorldInverse).z
  along.normalize()
  let limit=length,obstacles=0
  const protectedFloor=new Set()
  if(nodes[id].children[0])protectedFloor.add(nodes[id].children[0])
  if(duet)for(let dock of ['v','l'])nodes[dock].traverse(m=>protectedFloor.add(m))
  if(dawn.visible)for(let k of ['o','w','c','end'])protectedFloor.add(nodes[k].children[0])

  for(let [k,n] of Object.entries(nodes)){
   let q=n.getWorldPosition(center)
   if(q.distanceTo(foot)<4.5||dest&&q.distanceTo(dest)<1)protectedFloor.add(n.children[0])
  }
  root.traverseVisible(m=>{
   // Glows use additive sprites, outside the mesh cutaway shader. Fade
   // them before their projected radius can fill the frame at the eye.
   if(m.isSprite){
    const distance=center.setFromMatrixPosition(m.matrixWorld).distanceTo(eye)
    m.scale.setScalar((m.userData.diameter??=m.scale.x)*smooth((distance-.7)/2.4))
    return
   }
   if(!m.isMesh||!m.layers.mask||!m.geometry.attributes.tint)return
   let g=m.geometry
   if(!g.boundingSphere)g.computeBoundingSphere()
   let r=g.boundingSphere.radius*m.matrixWorld.getMaxScaleOnAxis()
   let p=center.copy(g.boundingSphere.center).applyMatrix4(m.matrixWorld).sub(focus),h=p.dot(along)
   // Only the occupied deck is protected from the near-camera cut.
   // A remote walkway can pass between the camera and an inverted dock.
   if(m.userData.lane&&!g.boundingBox)g.computeBoundingBox()
   const remoteLane=m.userData.lane&&box.copy(g.boundingBox).applyMatrix4(m.matrixWorld).distanceToPoint(foot)>2.4
   m.userData.cut=!m.userData.instrument&&!protectedFloor.has(m)&&(!m.userData.lane||remoteLane)&&h+r>1.47&&h-r<length+3&&p.lengthSq()-h*h<(r+length*.94)**2
   if(m.userData.cut&&r>5){
    if(!g.boundingBox)g.computeBoundingBox()
    box.copy(g.boundingBox).applyMatrix4(m.matrixWorld)
    let farthest=dir.set(along.x>0?box.max.x:box.min.x,along.y>0?box.max.y:box.min.y,along.z>0?box.max.z:box.min.z).sub(focus).dot(along)
    if(farthest<1.47)m.userData.cut=false
   }
   if(m.userData.cut&&h<.6&&r>15){
    if(!g.boundingBox)g.computeBoundingBox()
    box.copy(g.boundingBox).applyMatrix4(m.matrixWorld)
    if(box.distanceToPoint(eye)>length*1.36)m.userData.cut=false
   }
   if(cutaway&&(m.material===mat||m.material===cutaway)){
    m.material=m.userData.cut?cutaway:mat
    m.renderOrder=m.userData.cut?-1:0
   }
   if(steady||!m.userData.cut||r<1.85||h+r<length*.48)return
   if(p.lengthSq()-h*h>(r+1.2)**2)return
   inv.copy(m.matrixWorld).invert()
   ray.origin.copy(focus).applyMatrix4(inv)
   ray.direction.copy(eye).applyMatrix4(inv).sub(ray.origin)
   let size=ray.direction.length();ray.direction.normalize()
   if(!g.boundingBox)g.computeBoundingBox()
   if(!ray.intersectBox(box.copy(g.boundingBox).expandByScalar(.39),hit))return
   let hull=cells.get(g)
   if(!hull){
    hull=[];let pos=g.attributes.position
    for(let i=0;i<pos.count;i+=36){
     let b=new T.Box3()
     for(let j=i;j<Math.min(i+36,pos.count);j++)b.expandByPoint(hit.fromBufferAttribute(pos,j))
     b.getSize(dir)
     if(Math.min(dir.x,dir.y,dir.z)>.23)hull.push(b.expandByScalar(.31))
    }
    cells.set(g,hull)
   }
   for(let b of hull){
    if(!ray.intersectBox(b,hit))continue
    let d=hit.distanceTo(ray.origin)*length/size
    if(d>2.1&&d<length+.46){
     obstacles++
     if(d>length*.57)limit=Math.min(limit,d-.44)
    }
   }
  })
  let dt=Math.min(.09,t-last);last=t
  let need=steady?0:Math.min(length-limit,Math.max(0,length-8.3),length*.34)*(1-wide)
  if(steady)pull=0
  else pull=mix(pull,need,1-Math.exp(-Math.max(0,dt)*(pull<need?5.9:2.35)))
  if(pull>0){
   cam.getWorldDirection(dir)
   eye.addScaledVector(dir,Math.min(pull,Math.max(0,depth-6.1)));cam.updateMatrixWorld()
  }
  // Destination corridor is bounded to leave the surrounding monument intact.
  const target=dest?dest.clone().addScaledVector(cam.up,.5):focus.clone()
  if(target.distanceTo(focus)>14)target.lerp(focus,1-14/target.distanceTo(focus))
  let span=Math.max(5,focus.distanceTo(eye))
  cam.userData.corridor={focus,target,span,obstacles}
 }
 // Compact distant architectural batches on constrained devices. Near-field
 // walkways always retain their full sockets, silhouettes and inlay detail.
 const variants=new WeakMap(),rich=new WeakMap()
 let reduced=false
 function simplified(g){
  if(variants.has(g))return variants.get(g)
  let intervals=g.userData.ornaments,idx=g.index.array,lookup=new Int32Array(g.attributes.position.count)
  let next=0,remap=[],indices=[],marker=0
  for(let i=0;i<idx.length;){
   if(i===intervals[marker]){i=intervals[marker+1];marker+=2;continue}
   let index=idx[i++]
   if(!lookup[index]){lookup[index]=++next;remap.push(index)}
   indices.push(lookup[index]-1)
  }
  if(next<8||next>lookup.length*.86){variants.set(g,g);return g}
  let r=new T.BufferGeometry()
  for(let name of ['position','normal','tint']){
   let attr=g.attributes[name],n=attr.itemSize,b=new Float32Array(n*next)
   for(let j=0;j<next;j++)for(let k=0;k<n;k++)b[j*n+k]=attr.array[remap[j]*n+k]
   r.setAttribute(name,new T.BufferAttribute(b,n))
  }
  r.setIndex(indices);r.boundingSphere=g.boundingSphere.clone()
  variants.set(g,r);return r
 }
 function detail(low,foot){
  if(!low&&!reduced)return
  let changed=low!==reduced;reduced=low
  if(changed)ren.clearMeshes?.()
  root.traverse(o=>{
   // A socket can swap between two deck lengths while its mesh is hidden.
   // Only bridge() owns that geometry, even on automatic/low quality.
   if(!o.isMesh||o.userData.lane||o.userData.instrument)return
   let g=rich.get(o)||o.geometry
   if(!g.boundingSphere)g.computeBoundingSphere()
   let d=hit.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld).distanceTo(foot)
   let extent=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis()
   let gap=d-extent
   if(low&&(gap>100||gap>57&&extent<14||gap>32&&extent<2.41)){
    if(o.layers.mask)o.userData.savedMask=o.layers.mask
    o.layers.mask=0
   }else if(o.userData.savedMask)o.layers.mask=o.userData.savedMask
   if(!g.userData.ornaments||g.index.count<420)return
   if(low&&d>(o.geometry===g?23:19)){rich.set(o,g);o.geometry=simplified(g)}
   else o.geometry=g
  })
 }
 return {root,nodes,links,apply,trim,hg,detail,guide,workshop,echoVigil,notchModel,notchStory,trussModel,trussWitness,trussYokeModel,trussRelay,trussVantage,trussCrossed,trussOptical,returnDrum}
}
