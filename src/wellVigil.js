// Story layer for the echo-well region. All geometry lives at existing game
// stations; no floor, puzzle flag, collision surface or voice-over is created.
// API: call update({s,t,g}) after the station transforms have been applied.
// A returned cue may be presented with the game's normal story caption.
import {bell} from './echo.js'
const C={tar:0x242f39,blue:0x14556e,hemp:0xd3ac77,paper:0xf6d999,oil:0xed9c36,
 brass:0xb17a3d,verd:0x458f8a,cer:0xc8d5cc,skin:0xa66e55,boot:0x353a38}
const RETURNED='echoCourierStamp'
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),stable=x=>x===1
export const wellNotes={
 entry:'尺下的空匣，油布遮過的地方還是淺色。簿上「昨夜收訊」欄空著。井那邊有人抱著一本黃皮冊。',
 gauge:'尺的下刻是一道深痕，上刻是兩道淺痕。阿禾把掌心貼在管壁上：低管也好、高管也好，她在等真的傳到上層的那一聲。',
 rest:'她把簿子包進油布，腳尖朝著缺橋。只要這段路真的接上，她就能自己去敲回報鐘。',
 clear:'阿禾走過新接的橋，把銅舌往下一拉。兩次。回報鐘把昨晚的時刻送回了原來的空心軸。',
 home:'空心軸的收訊針留下兩個凹點。井裡有人親手送回了昨夜的時刻。'
}
export function buildWellVigil({root,Batch,group,nodes}){
 const ids=['echoSill','echoGauge','echoRest','echoExit','j']
 if(!ids.every(id=>nodes[id]))return {parts:{},update:()=>null}
 const put=(b,p,x=0,y=0,z=0)=>b.bake(p,x,y,z)
 const marker=()=>new Batch()
 const person=group(root),body=group(person),head=group(body,0,1.38,0)
 person.name='井務校鐘員・阿禾'
 const shells=marker().cyl(C.blue,0,.81,0,.34,.83,12,.22)
  .cyl(C.hemp,0,.61,0,.346,.059,12,.337)
  .box(C.tar,0,.77,.2,.32,.61,.045).box(C.cer,-.079,.91,.239,.103,.083,.04)
  .box(C.paper,0,.88,-.202,.24,.14,.039).box(C.hemp,0,.80,-.195,.1,.07,.044)
  .box(C.hemp,.16,.71,.228,.04,.18,.069).box(C.brass,.16,.73,.255,.046,.072,.04)
 put(shells,body)
 const face=marker().ball(C.tar,0,0,0,.217,.25,.188,12)
  .ball(C.skin,0,.012,.067,.17,.207,.143,12)
  .ball(C.tar,0,.195,0,.235,.116,.207,12).cyl(C.oil,0,.192,.043,.269,.05,12)
  .box(C.blue,.125,.24,0,.09,.094,.16)
 for(const d of [-1,1])face.ball(C.tar,d*.069,.047,.196,.021,.017,.009,8)
 face.box(C.skin,0,.012,.205,.047,.058,.03)
 put(face,head)
 const limbs=[-1,1].map(d=>{
  const hip=group(body,d*.13,.54,0),shoulder=group(body,d*.236,1.1,0)
  if(d===1)shoulder.name='阿禾拉索手臂'
  put(marker().cyl(C.tar,0,-.157,0,.081,.341,8)
    .cyl(C.boot,0,-.372,0,.09,.22,8)
    .ball(C.boot,0,-.471,.054,.102,.071,.155,8),hip)
  put(marker().cyl(C.blue,0,-.177,0,.086,.34,8)
    .cyl(C.hemp,0,-.339,0,.089,.066,8)
    .ball(C.skin,0,-.418,0,.076,.105,.071,8),shoulder)
  return {hip,shoulder}
 })
 // Oilskin docket: boards fold around actual pages; strap and buckle can
 // be read from the ordinary camera. It stays in her hand during crossing.
 const docket=marker().box(C.oil,0,0,0,.31,.26,.073)
  .box(C.paper,0,.003,.04,.282,.235,.038)
  .box(C.oil,.006,.002,.07,.318,.261,.031)
  .box(C.blue,-.068,0,.091,.046,.268,.021)
  .box(C.brass,-.068,-.013,.105,.071,.059,.016)
 put(docket,limbs[0].shoulder,0,-.43,.118)
 // These bearing brackets grasp the old rim *below* the surface. Their
 // outboard support is not a new floor. The readout/rigid bell is beyond
 // the 2.60m foot radius plus the .42m body, even with a shoulder tangent.
 function cantilever(anchor,x,z,seat=-.01){
  const r=Math.hypot(x,z),angle=-Math.atan2(z,x),u=x/r,w=z/r
  const post=marker()
  for(const dz of [-.22,.22]){
   const start=2.68,end=r+.24,l=end-start,centre=(start+end)/2
   post.save(u*centre-w*dz,-.29,w*centre+u*dz,0,angle)
    .box(C.tar,0,0,0,l,.17,.15).box(C.brass,0,.092,0,l,.052,.11).restore()
   post.save(u*2.92-w*dz,-.51,w*2.92+u*dz,0,angle)
    .box(C.tar,0,0,0,.56,.57,.17,0,0,-.26).restore()
  }
  post.box(C.tar,x,-.118+seat,z,.52,.21,.49,0,angle)
   .box(C.brass,x,-.009+seat,z,.48,.036,.45,0,angle)
  put(post,anchor)
 }
 // A graduated ceramic sounding rule with a water stain, inset brass
 // studs and two notches distinguished by one/both pierced disks.
 function rule(anchor,x,z,rotate){
  const g=group(anchor,x,.105,z),b=marker()
  g.rotation.y=rotate
  const shelf=group(anchor)
  cantilever(shelf,x,z)
  b.box(C.tar,0,.07,0,.46,.14,.48).cyl(C.brass,0,.18,0,.162,.16,10)
   .box(C.hemp,0,1.17,0,.237,2.08,.113)
   .box(C.verd,0,.45,.061,.238,.55,.021)
  for(let i=0;i<18;i++)b.box(i%5===0?C.tar:C.brass,-(i%5===0?.011:.054),.235+i*.104,.07,i%5===0?.186:.09,.021,.017)
  for(const h of [.74,1.59]){
   b.box(C.cer,.107,h,0,.26,.064,.15)
   b.hoop(C.brass,.256,h,0,.079,.019,0,0,12)
   if(h>1)b.hoop(C.brass,.391,h,0,.058,.015,0,0,12)
  }
  put(b,g);return {g,shelf}
 }
 // Gauge has three corridors all on its east or south axis; the west
 // overhang opens the full walking disc. Sill straddles two x-axis spans.
 const gaugeRule=rule(nodes.echoGauge,-3.37,.38,Math.PI/2)
 const sillRule=rule(nodes.echoSill,-.78,3.43,0)
 const gauge=gaugeRule.g,sill=sillRule.g
 const caseB=marker().box(C.tar,0,.105,0,.83,.18,.57)
 .box(C.verd,0,.215,0,.77,.05,.52).box(C.hemp,.008,.247,.016,.36,.016,.32)
 .box(C.brass,-.37,.278,0,.042,.09,.55).box(C.brass,.37,.278,0,.042,.09,.55)
 .box(C.blue,-.26,.28,.17,.086,.052,.14)
 for(let k=0;k<3;k++)caseB.box(C.tar,.14-.09*k,.257,-.085,.054,.01,.021)
 put(caseB,nodes.echoSill,-1.16,.134,1.58)
 // Reciprocating recorder: a paper strip passes under two differently
 // spaced punches; a shutter reveals the new pair only after her crossing.
 const recorder=group(nodes.j,-.54,.15,-3.52),b=marker()
 const recorderShelf=group(nodes.j)
 cantilever(recorderShelf,-.54,-3.52)
 recorder.name='空心軸・回報收訊匣'
 b.box(C.tar,0,.12,0,.79,.24,.6).box(C.verd,0,.52,0,.58,.72,.49)
  .box(C.brass,0,.91,0,.74,.111,.59).box(C.paper,0,1.1,.13,.53,.33,.083)
  .save(0,1.31,.042,0,0,Math.PI/2).cyl(C.brass,0,0,0,.066,.57,10).restore()
 put(b,recorder)
 const dents=group(recorder);dents.name='回聲井・收訊孔'
 const punched=[-.123,.122].map(x=>put(marker().ball(C.tar,x,1.13,.176,.043,.043,.014,8),dents))
 const edge=1,side=edge-.236,berth=1.08
 const cordX=.575,reach=.61,guardRadius=.17
 // The extended working arm is physically .61m long. Its geometry and
 // the verified wrist anchor are both scaled together, never retargeted
 // to a disconnected ring.
 limbs[1].shoulder.scale.y=reach/.418
 const striker=group(nodes.echoExit,berth,0,side);striker.name='回報雙舌鐘'
 // The grip hangs from a real yoke within arm's reach on a separate lane;
 // the traveller never needs to stand on top of the moving calibrator.
 const casting=marker().box(C.tar,.91,1.18,0,.19,2.36,.25)
  .box(C.brass,.90,.15,0,.47,.13,.52).box(C.brass,.61,2.30,0,.82,.10,.19)
  .box(C.hemp,.80,2.10,0,.10,.58,.15,0,-.7).cyl(C.brass,.31,2.19,0,.14,.13,12,.089)
  .cyl(C.verd,.31,2.01,0,.31,.26,12,.13).cyl(C.brass,.31,1.86,0,.39,.09,14,.29)
  .cyl(C.hemp,.31,1.81,0,.36,.032,14).ball(C.tar,.31,1.79,0,.08,.10,.08,10)
 for(const d of [-1,1])casting.ball(C.brass,.91,2.26,d*.137,.061,.061,.03,8)
 // Keep the actor trajectory and hand anchor unchanged. Move only the
 // rigid striking frame beyond the rim; an overhead draw link transfers
 // the old hand rope to the new bell, clear of every supported head.
 const chassis=group(nodes.echoExit,1.48,0,-3.52)
 chassis.name='回報雙舌鐘・外側鑄架'
 put(casting,chassis)
 const sx=cordX,sz=0,ex=chassis.position.x+.31-berth,ez=chassis.position.z-side
 const l=Math.hypot(ex-sx,ez-sz),railY=2.51
 const tether=marker()
 tether.save((sx+ex)/2,railY,(sz+ez)/2,0,-Math.atan2(ez-sz,ex-sx))
  .box(C.tar,0,0,0,l,.081,.092)
  .box(C.hemp,0,-.07,0,l,.026,.04).restore()
 for(const [x,z] of [[sx,sz],[ex,ez]])
  tether.cyl(C.hemp,x,(railY+1.79)/2,z,.025,railY-1.79,9)
  .ball(C.brass,x,railY,z,.056,.066,.053,8)
 put(tether,striker)
 const chassisPad=group(nodes.echoExit)
 cantilever(chassisPad,1.48,-3.52)
 // A narrow open fork visibly keeps travellers outside the moving cord,
 // while the keeper can reach its open side from her original supported
 // stance. Rim stamp and collision share this .17m footprint.
 const cordGuard=group(striker,cordX,0,0)
 cordGuard.name='回報鐘・實護索叉'
 const cage=marker().cyl(C.tar,0,.091,0,guardRadius,.14,12)
  .cyl(C.brass,0,.172,0,.161,.046,12)
 for(const z of [-.113,.113]){
  cage.box(C.tar,.042,.92,z,.064,1.50,.047)
   .box(C.brass,.055,1.64,z,.069,.19,.056)
 }
 cage.box(C.brass,.067,1.755,0,.088,.095,.242)
  .cyl(C.verd,.066,1.795,0,.075,.055,10)
 put(cage,cordGuard)
 nodes.echoExit.userData.solids?.push({x:berth+cordX,z:side,r:guardRadius,
  active:s=>s.study&&s.water===2&&s.echoLatch===1&&!s.final})
 const lanyard=group(striker);put(marker().cyl(C.hemp,0,.5,0,.027,1,6),lanyard)
 const grip=group(striker);grip.name='回報鐘手環';put(marker().hoop(C.brass,0,0,0,.088,.026,0,Math.PI/2,12),grip)
 const witnesses=[-1,1].map((d,i)=>{const flag=group(chassis,.8,1.49-i*.27,.16)
  put(marker().cyl(C.brass,0,0,0,.055,.06,8).box(i?C.paper:C.hemp,d*.12,0,0,.24,.093,.063),flag);return flag})
 let walked=0,arrived=false,last=null,epoch=null,activeTime=0,startBell=-Infinity,strokes=0,seen=new Set(),queued=null
 function cue(id){if(!seen.has(id)){seen.add(id);queued={id,text:wellNotes[id]}}}
 function near(g,id,limit=3.0){
  const a=g?.pos,b=nodes[id].position
  return a&&Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<limit
 }
 function update({s,t,g}){
  if(!Number.isFinite(t)||!s)return null
  const A=nodes.echoRest.position,B=nodes.echoExit.position
  const span=Math.hypot(B.x-A.x,B.y-A.y,B.z-A.z),length=span+berth
  const reachable=!!s.study&&s.water===2&&!s.final
  const bridged=!Array.isArray(g?.edges)||g.edges.some(([a,b])=>
   (a==='echoRest'&&b==='echoExit')||(a==='echoExit'&&b==='echoRest'))
  const opened=reachable&&stable(s.echoLatch)&&bridged
  const delivered=g?.journalMarks?.includes(RETURNED)===true
  // No hidden progress in title previews or during paused sheets.
  const epochChanged=epoch!==g?.visited||last!=null&&t<last
  if(epochChanged){
   epoch=g?.visited;seen=new Set();queued=null;startBell=-Infinity
   // A player's visit is not evidence of a slower traveller's arrival.
   // Do not invent a saved return when loading an old or mid-crossing save.
   arrived=delivered;walked=delivered?length:0;strokes=delivered?2:0;activeTime=0
  }
  const dt=last==null||epochChanged||g?.live===false?0:clamp(t-last,0,.18)
  last=t;activeTime+=dt
  if(!opened&&!delivered){walked=0;arrived=false;startBell=-Infinity;strokes=0;seen.delete('clear');seen.delete('home')}
  const old=walked
  if(opened&&!arrived&&g?.live!==false&&length>.1){
   walked=Math.min(length,walked+dt*1.44)
   if(walked>=length){arrived=true;startBell=activeTime}
  }
  const u=span>0?walked/span:0,dx=B.x-A.x,dz=B.z-A.z
  // Keep to one side of the same open span that the player crosses.
  const across=Math.hypot(dx,dz)||1
  person.position.set(A.x+dx*u-edge*dz/across,A.y+(B.y-A.y)*u+.15,A.z+dz*u+edge*dx/across)
  person.rotation.y=Math.atan2(dx,dz)
  const walking=walked>old+1e-6&&!arrived,phase=walked*2*Math.PI/1.4
  const sway=walking?Math.sin(phase):0,ring=activeTime-startBell
  body.position.y=walking?.039*Math.abs(sway):0
  head.rotation.y=walking?0:arrived?-.41:.31
  limbs.forEach(({hip,shoulder},i)=>{
   hip.rotation.x=(i?1:-1)*.53*sway
   shoulder.rotation.x=(i?-1:1)*.39*sway-(i?0:.58)
  })
  const swing=ring>=0&&ring<2.22, attached=arrived&&swing
  const pull=g?.prefs?.reduce?0:Math.max(0,1-Math.abs(ring-.48)/.38,1-Math.abs(ring-1.68)/.38)
  const arm=attached?-1.27+.28*pull:0
  if(attached)limbs[1].shoulder.rotation.x=arm
  const gx=attached?-reach*Math.sin(arm):cordX,gy=attached?1.25-reach*Math.cos(arm):1.02
  grip.position.set(gx,gy,0);lanyard.position.copy(grip.position)
  const dxR=cordX-gx,dyR=1.79-gy
  lanyard.rotation.z=-Math.atan2(dxR,dyR);lanyard.scale.y=Math.hypot(dxR,dyR)
  gauge.visible=sill.visible=gaugeRule.shelf.visible=sillRule.shelf.visible=person.visible=striker.visible=chassis.visible=chassisPad.visible=reachable
  recorder.visible=recorderShelf.visible=!!s.study
  if(arrived&&Number.isFinite(startBell)){
   const allowSound=g?.at?.startsWith('echo')||g?.at==='j'
   for(let i=strokes;i<2;i++){
    if(ring<(i?1.68:.48))break
    strokes=i+1
    if(allowSound)bell(i?493.88:329.63,0,i?.042:.056)
   }
  }
  if(arrived&&strokes===2&&!delivered&&g?.live&&!g?.partner&&Array.isArray(g.journalMarks)){
   g.journalMarks.push(RETURNED);g.save?.()
  }
  witnesses.forEach((w,i)=>w.rotation.z=strokes>i?0:-Math.PI/2)
  dents.visible=arrived&&strokes>0
  punched.forEach((d,i)=>d.visible=strokes>i)
  if(near(g,'echoSill'))cue('entry')
  if(near(g,'echoGauge'))cue('gauge')
  if(!opened&&near(g,'echoRest'))cue('rest')
  if(arrived&&strokes===2&&near(g,'echoExit',4.1))cue('clear')
  if(arrived&&strokes===2&&near(g,'j'))cue('home')
  if(queued&&!g?.anim&&!g?.ending&&g?.live!==false){
   const result=queued;queued=null;return result
  }
  return null
 }
 return {update,parts:{person,gauge,sill,dents,striker,chassis,recorder,cordGuard,lanyard,grip,witnesses},status:()=>({walked,arrived,strokes})}
}
