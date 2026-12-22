import {lanes as coupledLanes,safeToRetune,transfer as rayTransfer} from './truss-optical-coupler.js'
import {lane,transit} from './truss-crossed-leaves.js'
import {viewPose,viewRead} from './truss-vantage.js'
import {fit,belt} from './truss-relay-physics.js'
import {echoNotchLockValid} from './echo-notch-rules.js'
// Second district's first rule model; not bundled until the true floor and
// normally playable delivery test exist. Forces are in kN, lengths in metres.
export const trussFields={trussSocket:0,trussBrace:0,trussWedge:0,trussKeel:0,trussLoop:0,trussYoke:0,trussWarrant:0,trussStepBrace:0,trussKeyQuarter:1,trussKeyDone:0,trussReeve:0,trussTakeup:0,trussRelayLatch:0,trussRelayAnchored:0,trussRelayService:0,trussView:1,trussCrossLeaf:0,trussRayHeight:0,trussRayTilt:0,trussRayCoupled:0}
export const trussLimits={trussSocket:4,trussBrace:2,trussWedge:2,trussKeel:2,trussLoop:3,trussYoke:1,trussWarrant:226,trussStepBrace:1,trussKeyQuarter:3,trussKeyDone:1,trussReeve:1,trussTakeup:2,trussRelayLatch:2,trussRelayAnchored:1,trussRelayService:1,trussView:2,trussCrossLeaf:23,trussRayHeight:1,trussRayTilt:2,trussRayCoupled:1}
export const trussNames={
 trussSill:'楔岩地門',trussLoad:'承重庭',trussJaw:'落架低嘴',trussLower:'底榫落腳',
 trussWall:'張索外壁',trussAnchor:'雙支高錨',trussUpper:'上楔落腳',trussCurl:'回索鉸座',trussPocket:'穿榫架肩',trussSight:'繞肋觀臺',trussNorth:'北肩折廊',trussSaddle:'剪過石肋'
}
export const isTruss=id=>Object.hasOwn(trussNames,id)
export const trussRadii={trussLoad:6.8,trussAnchor:5.0,trussLower:4.4,trussUpper:4.1,trussCurl:3.6,trussPocket:3.81,trussSight:1.89,trussNorth:2.96,trussSaddle:2.51}
export function trussYokePose(s){
 const f=Math.max(0,Math.min(1,s.trussYoke||0)),m=Math.max(0,1-Math.abs((s.trussLoop||0)-2))
 const r=17+7*m,a=f*Math.PI/2
 return [128+r*Math.cos(a),22+r*Math.sin(a),-137,f]
}
export function trussPoses(s,put){
 put('trussSill',162,22,-119)
 put('trussLoad',181,22,-119)
 put('trussJaw',197,22,-132)
 put('trussLower',217,22,-146)
 put('trussWall',128,54,-124,1)
 put('trussAnchor',128,72,-139,1)
 put('trussUpper',128,72,-159,1)
 put('trussCurl',...trussYokePose(s))
 put('trussPocket',207,28,-116)
 put('trussNorth',178,26,-111)
 put('trussSaddle',184,22,-123)
 put('trussSight',...viewPose(s.trussView??1))
}
// This is the solid crown of the entering fork, not avatar head-height.
export const trussKeelFork={crown:2.58,parkZ:-.81,dockZ:-1.60,side:.89,span:.26,lipZ:-1.63,lipDepth:.51,nose:.145}
const clamp01=x=>Math.min(1,Math.max(0,x))
export function trussForkOffer(kind,age){
 const K=trussKeelFork,aperture=K.lipZ+K.lipDepth*.5+K.nose+.003
 const progress=clamp01((age-.13)/.108)*(1-clamp01((age-.98)/.38))
 return kind==='clearance'?(aperture-K.parkZ)*progress:kind==='loads'?-.115*progress:0
}
const middleFrame={origin:[181,22,-119],left:-5.4,right:5.4}
const load={deck:5.1,carriage:3.7,counterweight:1.58}
export function bearingForces(s){
 const slot=Math.min(4,Math.max(0,s.trussSocket||0)),beam=middleFrame,cargo=-3.6+1.8*slot
 const {left,right}=beam,width=right-left
 // Opposite sound routes leave different real feeder preload.
 const preload=s.echoShunt===2?.94:.71
 const weight=load.deck+load.carriage+load.counterweight
 const brace=Math.min(2,Math.max(0,s.trussBrace||0))
 const lowBrace=Math.max(0,1-Math.abs(brace-1)),highBrace=Math.max(0,brace-1)
 const counter=2.95*lowBrace+2.60*highBrace
 const torque=load.carriage*cargo+load.counterweight*counter
 const rightLoad=((0-left)*weight+torque)/width,leftLoad=weight-rightLoad
 // A wound spring moves only the lip; it neither reallocates the lever
 // reactions nor changes the wall shoe. Run this alongside the same loads.
 const springTravel=(s.trussStepBrace||0)*.094
 const clearance=2.81-.15*Math.abs(leftLoad-rightLoad)-.16*lowBrace+springTravel,clearanceMin=trussKeelFork.crown
 const wedgeAngle=12+15*Math.min(2,Math.max(0,s.trussWedge||0)),a=wedgeAngle*Math.PI/180
 const wallGap=2.46+.97*Math.sin(a)-.07*Math.max(0,leftLoad-5.19),wallGapMin=2.76
 const wallGrip=rightLoad*(.55+.25*preload)*Math.cos(a),wallGripMin=2.85
 const preloadOK=preload>=.80,loads=leftLoad>=4.4&&leftLoad<=5.55&&rightLoad<=5.65
 const lowIssue=!loads?'loads':clearance<clearanceMin?'clearance':null
 const highIssue=!preloadOK?'preload':brace!==2?'wedge':wallGap<wallGapMin?'gap':wallGrip<wallGripMin?'grip':null
 return {left:leftLoad,right:rightLoad,total:weight,torque,clearance,cargo,counter,springTravel,
  wallGap,wallGrip,wedgeAngle,clearanceMin,wallGapMin,wallGripMin,preloadOK,lowIssue,highIssue,
  flat:!lowIssue,wall:!highIssue}
}
// The bearing platen keeps the actual configuration at the instant of
// assembly; the player may later move the old freight again. Raw modes
// by themselves cannot attach an arm or impersonate a real landing.
// 1–90 retain the old unassisted imprint. 91–180 is reserved to the
// later mist tie-in. The two springs must never claim the same witness.
const footImprintStart=180
const storeBearing=(s,wall)=>(s.trussSocket||0)+5*(s.trussBrace||0)+15*(s.trussWedge||0)+(wall?46:1+footImprintStart*(s.trussStepBrace||0))
export function trussYokeValid(s){
 const m=s.trussLoop||0,y=s.trussYoke||0,proof=s.trussWarrant||0
 if(!proof)return !m&&!y
 // A different, physical attachment can come from the upper stone hook.
 // The inserted key remains bolted in. Re-reeving the service line later
 // does not pull the fixed yoke connection apart.
 if(proof===226)return m===1+(s.trussRelayService||0)&&s.trussRelayAnchored===1&&trussRelayCheck(s).entered
 if(!Number.isInteger(proof)||proof<1||proof>225||(proof>90&&proof<=footImprintStart))return false
 const pressure=+(proof>footImprintStart),n=proof-1-footImprintStart*pressure,side=+(n>=45),v=n%45,b=Math.floor(v/5)%3,w=Math.floor(v/15)
 const setup=bearingForces({trussSocket:v%5,trussBrace:b,trussWedge:w,echoShunt:side?2:1,trussStepBrace:pressure})
 return side?m===3&&setup.wall:m===(b===1?2:1)&&setup.flat
}

const relayKeys=Array.from({length:4},(_,q)=>fit('floor',q))
export function trussRelayCheck(s){
 const key=relayKeys[s.trussKeyQuarter??1],cord=belt(s.trussReeve?'wall':'apron',[.80,.90,.999][s.trussTakeup||0])
 const entered=!!s.trussKeyDone&&key?.fits
 const path=entered&&cord?.aligned&&s.trussRelayLatch===(s.trussReeve?2:1)?s.trussRelayLatch:0
 return {key,cord,entered,path,tension:path===1&&s.trussRelayAnchored===1&&s.trussWarrant===226&&!s.trussRelayService}
}
function optical(s){
 const selected=lane(s.trussCrossLeaf??0,{shoulderReady:!!s.trussKeyDone})
 return {leaf:selected==='低楔觀路'?'low':selected==='肩側導棧'?'high':null,
  keyDone:!!s.trussKeyDone,height:s.trussRayHeight??0,tilt:s.trussRayTilt??0,couple:!!s.trussRayCoupled}
}
export const trussCrossedSupport=s=>coupledLanes(optical(s))
export function trussEdges(s,port){
 if(!s.study)return
 const live=!!(s.study&&s.water===2&&s.echoLatch&&!s.final&&echoNotchLockValid(s))
 const floor=live&&s.echoShunt===1&&!s.echoFace,wall=live&&s.echoShunt===2&&s.echoFace===1
 port('echoFootSocket','trussSill',floor)
 port('trussSill','trussLoad',floor)
 const cross=trussCrossedSupport(s)
 port('trussSill','trussSaddle',floor&&cross.ground)
 port('trussSaddle','trussJaw',floor&&cross.ground)
 port('trussSill','trussNorth',floor&&cross.top,'stair')
 port('trussNorth','trussPocket',floor&&cross.top,'stair')
 port('trussLoad','trussJaw',floor)
 const relay=trussRelayCheck(s)
 // The new high stay carries the same old deck without sliding the low
 // fork. Re-reeving removes this separate support but not a fitted low fork.
 port('trussJaw','trussLower',floor&&(s.trussKeel===1&&bearingForces(s).flat||relay.tension))
 port('echoSideSocket','trussWall',wall)
 port('trussWall','trussAnchor',wall)
 port('trussAnchor','trussUpper',wall&&s.trussKeel===2&&bearingForces(s).wall)
 // Same foot planes only. In flight the boarding door does not exist.
 const y=s.trussYoke||0,brace=trussYokeValid(s)?(s.trussLoop||0):0
 port('trussSill','trussCurl',floor&&!!brace&&brace!==2&&y===0)
 port('trussLoad','trussCurl',floor&&brace===2&&y===0)
 port('trussWall','trussCurl',wall&&!!brace&&y===1)
 port('trussLoad','trussPocket',floor&&relay.entered,'stair')
 port('trussPocket','trussLower',floor&&relay.path===1,'stair')
 port('trussPocket','trussJaw',floor&&relay.path===2,'stair')
 const v=s.trussView??1
 port('trussLower','trussSight',floor&&relay.tension&&v===1)
 port('trussSight','trussJaw',floor&&relay.tension&&v===0&&viewRead(v).dockable,'stair')

}
export function trussSaveValid(s,id){
 const k=s.trussKeel??0
 if(k===1&&!bearingForces(s).flat||k===2&&!bearingForces({...s,echoShunt:2}).wall)return false
 if(!trussYokeValid(s))return false
 const relay=trussRelayCheck(s)
 if(s.trussKeyDone&&!relay.entered||s.trussRelayLatch&&!relay.path)return false
 if(!isTruss(id))return true
 if(!s.study||s.water!==2||!s.echoLatch||s.final||!echoNotchLockValid(s))return false
 if(id==='trussSaddle')return s.echoShunt===1&&!s.echoFace&&trussCrossedSupport(s).ground
 if(id==='trussNorth')return relay.entered&&s.echoShunt===1&&!s.echoFace&&trussCrossedSupport(s).top
 if(id==='trussPocket')return relay.entered&&s.echoShunt===1&&!s.echoFace
 if(id==='trussSight')return relay.tension&&s.echoShunt===1&&!s.echoFace
 if(id==='trussCurl')return !!s.trussLoop&&s.trussYoke===s.echoFace&&s.echoShunt===1+s.trussYoke
 const wall=['trussWall','trussAnchor','trussUpper'].includes(id)
 if(wall?s.echoShunt!==2||s.echoFace!==1:s.echoShunt!==1||s.echoFace!==0)return false
 return (id!=='trussLower'||k===1||relay.path===1)&&(id!=='trussUpper'||k===2)
}
export const trussFootZones=[{x:-2.83,z:-2.24,braced:1},{x:2.83,z:-2.24,braced:0}]
export function trussFootControl(s,local){
 if(!s.study||s.echoFace||s.echoShunt!==1||s.final)return null
 return trussFootZones.find(o=>o.braced!==(s.trussStepBrace||0)&&Math.hypot(local.x-o.x,local.z-o.z)<.68)||null
}
export const trussText={
 trussSill:'地基有兩柱。先看它們如何分配同一份貨重，較短的楔不等於可承載。',
 trussLoad:'先比較兩柱的反力。朝身重盤走去會抬一片簧舌，旁邊洩盤可卸力；太偏的貨即使加簧舌仍過不了。',
 trussJaw:'低嘴的黃銅叉必須整個滑進梁下，棧才會展開。叉頂是2.58m，先看它和梁底誰更高。',
 trussLower:'偏重與淨空同時合適，底榫落腳處可以真走回低嘴。',
 trussWall:'腳下的左壁方向保留到這裡。原壁面響管的預壓會影響獨立高錨。',
 trussAnchor:'壓楔、再變楔口角。窄時有握力但人過不去，寬時可能托不住。看兩種測值再試扣。',
 trussUpper:'上楔讓握持及穿行都成立；可將已承受的張索接回近端的短鉸座。',
 trussCurl:'兩端是不同的重力面。站在鉸座上扳回索，人在同一塊踏板上轉，不用把遠路重走一遍。',
 trussPocket:'直過一輪或折返兩輪會改變同一根繩分給吊臺的長度。先看吊舌是否和欲接的槽同高。',
 trussSight:'石肋比頭高；看不同面時留意是接座還是背面。觀臺是在軌道上真走，不是把相機切過去。',
 trussNorth:'沿途能看斷層落差，原棧仍能把你帶回地門。',
 trussSaddle:'綿延的岩層旁有能站的近路，只在銷真的落入近肩時才掛起。'
}
export function trussOps(s,id,cmd){
 if(!s.study||!s.echoLatch||s.final)return
 const x=s.trussSocket||0,b=s.trussBrace||0,w=s.trussWedge||0,check=bearingForces(s)
 const loop=trussYokeValid(s)?(s.trussLoop||0):0,y=s.trussYoke||0
 const relay=trussRelayCheck(s)
 if(id==='trussSill'){
  const leaf=s.trussCrossLeaf??0
  for(const [axis,desc] of [['A','轉直軸'],['B','扳橫軸']])for(const rev of [false,true])
   cmd(desc+(rev?'回一刻':'進一刻'),{trussCrossLeaf:transit(leaf,axis,rev?-1:1).index},'truss-leaf-'+axis+'-'+(rev?'minus':'plus'))
 }
 const present=optical(s)
 if(id==='trussSaddle'){
  const height=1-present.height
  const turn=d=>(present.tilt+d+3)%3
  const fit=(h,m)=>safeToRetune(id,{...present,height:h,tilt:m})?'':'你這一端只有光束托住。先沿真路退到門，再收掉抱閂。'
  cmd('切換入光高度',{trussRayHeight:height},'truss-ray-height',fit(height,present.tilt))
  cmd('鏡架向上行一格',{trussRayTilt:turn(1)},'truss-ray-tilt',fit(present.height,turn(1)))
  cmd('鏡架向下退一格',{trussRayTilt:turn(-1)},'truss-ray-tilt',fit(present.height,turn(-1)))
 }
 if(id==='trussNorth'){
  const couple=!present.couple,kept=safeToRetune(id,{...present,couple})
  const received=rayTransfer(present.height,present.tilt).port
  cmd(couple?'將收光端接入抱閂':'把收光抱閂退開',{trussRayCoupled:+couple},'truss-ray-couple',
   !kept?'先讓岩葉真正托住這一端，再退抱閂。':couple&&!received?'兩口都沒實收光。':'')
 }
 if(id==='trussPocket'&&relay.entered){
  cmd(s.trussReeve?'改回直走一輪':'繞兩輪折返',{trussReeve:1-(s.trussReeve||0),trussRelayLatch:0},'switch')
  cmd('放一格牽索',{trussTakeup:Math.min(2,(s.trussTakeup||0)+1),trussRelayLatch:0},'switch',s.trussTakeup===2?'牽索已到最長。':'')
  cmd('收一格牽索',{trussTakeup:Math.max(0,(s.trussTakeup||0)-1),trussRelayLatch:0},'switch',!s.trussTakeup?'牽索已到最短。':'')
  cmd('試交吊舌到回口',{trussRelayLatch:s.trussReeve?2:1},'switch',relay.path?'吊舌已接住。':relay.cord.aligned?'':'兩件實扣不在同一高度。')
 }
 if(id==='trussLower'&&relay.tension&&(s.trussView??1)!==1)
  cmd('把觀臺拉回肋根',{trussView:1},'truss-vantage')
 if(id==='trussSight'&&relay.tension){
  const q=s.trussView??1
  if(q===1){
   cmd('載臺繞石肋右邊',{trussView:2},'truss-vantage')
   cmd('載臺繞石肋左邊',{trussView:0},'truss-vantage')
  }else cmd('乘臺回到肋根',{trussView:1},'truss-vantage')
 }
 if(id==='trussLower'&&relay.path===1&&!s.echoFace&&s.echoShunt===1){
  cmd('把架肩斜索接到空承臂',{trussRelayAnchored:1,trussRelayService:0,trussLoop:1,trussYoke:0,trussWarrant:226},'truss-yoke-call',
      s.trussWarrant===226?'架肩斜索已栓住。':'')
 }
 if(id==='trussLower'&&s.trussKeel===1&&check.flat){
  const mode=b===1?2:1
  cmd(mode===2?'把底撐接到外鉸臂':'把空承臂接到地門',{trussLoop:mode,trussYoke:0,trussWarrant:storeBearing(s,false)},'truss-yoke-call',
      loop===mode&&y===0?'這一道短鉸路已經接好。':'')
 }
 if(id==='trussUpper'&&s.trussKeel===2&&check.wall)
  cmd('用上楔張索接回短鉸座',{trussLoop:3,trussYoke:1,trussWarrant:storeBearing(s,true)},'truss-yoke-call',loop===3&&y===1?'短鉸座已拉到外壁。':'')
 if(loop&&y&&id===(loop===2?'trussLoad':'trussSill')&&s.echoFace===0&&s.echoShunt===1)
  cmd('把空鉸座拉回這一端',{trussYoke:0},'truss-yoke-call')
 if(loop&&!y&&id==='trussWall'&&s.echoFace===1&&s.echoShunt===2)
  cmd('把空鉸座拉回這一端',{trussYoke:1},'truss-yoke-call')
 if(loop&&id==='trussCurl'){
  const face=1-y
  cmd(y?'扳短鉸座回地面':'扳短鉸座上壁面',{trussYoke:face,echoFace:face,echoLead:face?0:2,echoShunt:face?2:1},'truss-yoke')
 }

 if(id==='trussLoad'){
  cmd('移貨架向左',{trussSocket:Math.max(0,x-1),trussKeel:0},'truss-shift',x===0?'貨架已貼住左端實榫。':'',-1)
  cmd('移貨架向右',{trussSocket:Math.min(4,x+1),trussKeel:0},'truss-shift',x===4?'貨架已貼住右端實榫。':'')
  cmd(b===1?'收回底撐':'推入底撐',{trussBrace:b===1?0:1,trussKeel:0},'truss-jaw')
 }
 if(id==='trussLoad'){
  cmd('把穿榫轉一刻',{trussKeyQuarter:((s.trussKeyQuarter??1)+1)%4},'switch',relay.entered?'榫已扣在架肩，先保留回去的棧。':'')
  cmd('試送穿榫',{trussKeyDone:1},'switch',relay.entered?'榫已在喉底。':relay.key.fits?'':'榫肩碰到近槽；取向還沒對到實口。')
 }
 if(id==='trussJaw')cmd('試落低嘴',{trussKeel:1},'truss-lock',
  s.trussKeel===1?'低嘴已承住。':check.flat?'':check.lowIssue==='clearance'?'兩柱已穩，梁下仍太低，黃色叉扣進不去。':'兩柱還沒共同承重，回承重庭調貨。')
 if(id==='trussJaw'&&s.trussWarrant===226&&s.echoShunt===1&&!s.echoFace&&relay.entered&&y===0){
  const long=1-(s.trussRelayService||0)
  cmd(long?'改把架肩索接長臂':'讓架肩索接回短臂',{trussRelayService:long,trussLoop:1+long,trussView:1},'truss-yoke-call')
 }
 if(id==='trussAnchor'){
  cmd(b===2?'收回高楔':'壓入高楔',{trussBrace:b===2?0:2,trussKeel:0},'truss-jaw')
  cmd('收楔口一刻',{trussWedge:Math.max(0,w-1),trussKeel:0},'truss-angle',w===0?'楔口已在最小角。':'',-1)
  cmd('開楔口一刻',{trussWedge:Math.min(2,w+1),trussKeel:0},'truss-angle',w===2?'楔口已在最大角。':'')
  cmd('試落上楔',{trussKeel:2},'truss-lock',
   s.trussKeel===2?'上楔已承住。':check.wall?'':{preload:'高壓未到。這一道承口要由壁面響管的預壓推動。',wedge:'高楔未壓入。',gap:'握力足夠，但楔口不夠高。',grip:'已很寬，卻托不住。減一刻開口角。'}[check.highIssue])
 }
}
