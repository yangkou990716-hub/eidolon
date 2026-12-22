// Rock-carver's witness objects: not a second meter or a replacement for
// the structural model. The reachable wedge sample has its own fitted
// collision footprint; this layer never modifies a path, option or camera.
const C={rock:0xb5a488,dark:0x101b28,tan:0xd49742,silt:0x253646,
 brass:0xd49742,clay:0xd49742,paper:0xffefd0,waxed:0x296165,ivory:0xffdf86}
const bound=(v,l,h)=>Math.max(l,Math.min(v,h))
const linked=(edges,a,b)=>edges.some(([x,y])=>x===a&&y===b||x===b&&y===a)
export function wedgeWitnessStatus(q,edges=[]){
 if(!q||![q.left,q.right,q.total,q.clearance].every(Number.isFinite)||q.total<=0||!Array.isArray(edges))return null
 const asym=(q.left-q.right)/q.total
 const lowIssue={clearance:'lowRoom',loads:'lowLoad',load:'lowLoad'}[q.lowIssue]||'lowHold'
 const highIssue={gap:'highRoom',grip:'highGrip',wedge:'highNeedsWedge',preload:'highNeedsCable'}[q.highIssue]||'highHold'
 return {asym,contact:[q.left,q.right].map(n=>bound(n/q.total,0,1)),clearance:q.clearance,
  lowIssue:q.lowIssue,highIssue:q.highIssue,wedgeAngle:q.wedgeAngle,
  wallGap:q.wallGap,wallGrip:q.wallGrip,clearanceMin:q.clearanceMin,wallGapMin:q.wallGapMin,wallGripMin:q.wallGripMin,
  loadSide:Math.abs(asym)<.03?'even':asym>0?'loadedL':'loadedR',
  floor:linked(edges,'wedgeJaw','wedgeLower')?'lowOpen':q.flat?'lowReady':lowIssue,
  wall:linked(edges,'wedgeAnchor','wedgeUpper')?'highOpen':q.wall?'highReady':highIssue}
}
export function buildWedgeWitness({Batch,group,nodes}){
 const at=(id,...p)=>nodes[id]?group(nodes[id],...p):null
 const m=(b,o)=>b.bake(o)
 const saddles=[-5.4,5.4].map(x=>{
  const g=at('wedgeLoad',x,-.29,2.32);if(!g)return null
  g.name=x<0?'wedge-witness-left':'wedge-witness-right'
  m(new Batch().box(C.rock,0,-.36,0,.93,.47,.66)
   .box(C.dark,0,-.13,.08,.74,.14,.62)
   .box(C.brass,-.34,-.050,.37,.091,.64,.086)
   .box(C.brass,.34,-.050,.37,.091,.64,.086)
   .box(C.tan,-.24,-.20,.49,.22,.069,.15)
   .box(C.dark,.24,-.20,.49,.23,.078,.15),g)
  // One visible bevel changes depth as the same load model presses this bed.
  const wedge=group(g,0,.031,.38)
  m(new Batch().box(C.clay,0,0,0,.58,.235,.28)
   .box(C.ivory,0,-.061,.158,.49,.047,.042)
   .box(C.silt,0,-.115,.148,.51,.043,.051),wedge)
  return {g,wedge}
 })
 function pin(id,side){
  // Witness-tail on the shoulder of the pier; not an alternative walkway.
  const g=at(id,side*1.93,.83,-.83);if(!g)return null
  g.name='wedge-witness-footing:'+id
  m(new Batch().box(C.rock,0,-.38,0,.72,.81,.49,0,.08)
   .box(C.brass,0,.035,0,.82,.12,.51)
   .box(C.dark,0,.179,.031,.69,.196,.28)
   .box(C.waxed,-.25,.232,.103,.18,.057,.14)
   .box(C.waxed,.25,.232,.103,.18,.057,.14)
   .box(C.brass,-.31,.372,.14,.102,.33,.13)
   .box(C.brass,.31,.372,.14,.102,.33,.13),g)
  const loose=group(g,0,.425,.169)
  m(new Batch().box(C.silt,0,0,0,.51,.097,.14,0,.32)
   .box(C.paper,.196,.06,.074,.1,.053,.066),loose)
  const held=group(g,0,.33,.169)
  m(new Batch().save(0,0,0,0,0,Math.PI/2).cyl(C.ivory,0,0,0,.072,.69,12).restore()
   .box(C.tan,0,-.21,.047,.44,.044,.14),held)
  return {g,loose,held}
 }
 const low=pin('wedgeJaw',-1),high=pin('wedgeAnchor',1)
 // Across from the handle, a HALF-SCALE shop sample explains the clearance
 // physically. It never represents a hittable ceiling in the actual route.
 const sample=at('wedgeJaw',1.80,1.08,.48)
 const bar=sample?group(sample,0,0,.043):null, block=bar?group(bar):null
 if(sample){
  sample.name='wedge-witness-miniature-clearance'
  m(new Batch().box(C.rock,0,-.92,0,1.15,.63,.48)
   .box(C.dark,0,-.6,.08,1.12,.095,.34)
   .box(C.clay,-.417,.015,.05,.11,1.34,.18)
   .box(C.clay,.417,.015,.05,.11,1.34,.18)
   .box(C.brass,0,.695,.01,.91,.076,.16),sample)
  m(new Batch().box(C.rock,0,0,.11,.95,.165,.43)
   .box(C.brass,-.34,.07,.32,.09,.10,.03)
   .box(C.brass,.34,.07,.32,.09,.10,.03),bar)
  m(new Batch().box(C.ivory,0,-.38,.365,.22,.63,.043)
   .box(C.silt,0,-.087,.395,.31,.072,.061),block)
 }
 // Keep the grip sample on the rim opposite the incoming from-wall lane.
 // Local X+ is upward in world space on this dock. It also stays clear
 // of the high span down local -Z and of the traversed shoulder band.
 const cx=3.05,cz=-.32,corner=at('wedgeAnchor',cx,1.08,cz)
 // Ground uses local foot coordinates. Match the visible box (±.58m
 // in X with small projecting jaws), including a shoulder-safe .66m disk.
 if(corner&&Array.isArray(nodes.wedgeAnchor.userData.solids))
  nodes.wedgeAnchor.userData.solids.push({x:cx,z:cz,r:.66,active:s=>s.study&&s.link&&s.wedgeYoke===1&&!s.final})
 const wedgeArm=corner?group(corner,-.20,-.34,.22):null
 const tooth=corner?group(corner,.24,-.34,.16):null
 if(corner){
  corner.name='wedge-witness-miniature-grip'
  m(new Batch().box(C.rock,0,-.63,0,1.16,.69,.49)
   .box(C.dark,0,-.28,.08,1.03,.104,.32)
   .box(C.clay,.41,.22,.12,.23,1.00,.31)
   .box(C.waxed,.41,.22,.285,.064,.96,.043)
   .box(C.brass,.41,-.041,.313,.20,.046,.062),corner)
  m(new Batch().box(C.brass,.20,.061,0,.56,.135,.29)
   .box(C.paper,.36,.113,.154,.24,.067,.057),wedgeArm)
  m(new Batch().box(C.ivory,0,.04,.001,.16,.21,.21)
   .box(C.brass,.011,.141,.03,.165,.069,.22),tooth)
 }
 let status=null
 function update({g,s,bearing,ready=true}){
  status=ready?wedgeWitnessStatus(bearing,g?.edges):null
  const on=!!status&&!s.final
  saddles.forEach((x,i)=>{
   if(!x)return
   x.g.visible=on&&!s.wedgeYoke
   if(status)x.wedge.position.y=.169-.33*status.contact[i]
  })
  for(const [o,k,base,key] of [[low,1,'low','floor'],[high,2,'high','wall']]){
   if(!o)continue
   o.g.visible=on&&(s.wedgeYoke||0)===k-1
   const seated=o.g.visible&&status[key]===base+'Open'
   o.loose.visible=!seated;o.held.visible=seated
  }
  if(sample){
   sample.visible=on&&!s.wedgeYoke
   if(status){
    const delta=Number.isFinite(status.clearanceMin)?status.clearance-status.clearanceMin:null
    const touch=delta!=null?delta<0:status.lowIssue==='clearance'
    // Only the real solver declares contact. The wood itself then visibly
    // catches under the moving upper fragment; no alternate min is inferred.
    bar.position.y=.14+bound((delta??status.clearance-2.9)*.56,-.26,.25)
    block.position.y=.48+(touch?.162:.034)-bar.position.y
   }
  }
  if(corner){
   corner.visible=on&&s.wedgeYoke===1
   if(status){
    wedgeArm.rotation.z=(Number.isFinite(status.wedgeAngle)?status.wedgeAngle:27)*Math.PI/180
    const loss=Number.isFinite(status.wallGripMin)&&Number.isFinite(status.wallGrip)?status.wallGripMin-status.wallGrip:0
    tooth.position.x=.194-.23*bound(loss,-.28,.43)
    const opening=Number.isFinite(status.wallGapMin)&&Number.isFinite(status.wallGap)?status.wallGap-status.wallGapMin:0
    tooth.position.y=-.34+.21*bound(opening,-.25,.35)
   }
  }

 }
 return {update,status:()=>status,parts:{saddles,low,high,sample,bar,block,corner,wedgeArm,tooth}}
}
