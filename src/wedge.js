import {transit} from './wedge-crossed-leaves.js'
import {transfer,safeToRetune} from './wedge-optical-coupler.js'
import {viewRead} from './wedge-vantage.js'
import {wedgeFields,wedgeNames,wedgeCrossedSupport,optical,bearingForces,wedgeRelayCheck} from './wedge-zone-rules.js'

// This branch leaves the return hub after the long bridge has locked.
// A latch holds the last solved assembly while the next one is adjusted.
export const wedgeOpen=s=>!!(s.study&&s.link&&!s.sun&&!s.final)
export function wedgeEdges(s,port){
 if(!wedgeOpen(s))return
 const n=s.wedgeStage||0,cross=wedgeCrossedSupport(s),relay=wedgeRelayCheck(s)
 const docked=s.wedgeView===0&&viewRead(0).dockable
 port('hub','wedgeSill')
 port('wedgeSill','wedgeSaddle',cross.ground)
 port('wedgeSill','wedgeLoad',n>=2)
 port('wedgeSill','wedgeNorth',cross.top,'stair')
 port('wedgeNorth','wedgePocket',cross.top&&cross.ground&&s.wedgeRayCoupled===1&&n>=5,'stair')
 port('wedgePocket','wedgeJaw',relay.path===2,'stair')
 port('wedgePocket','wedgeLower',relay.path===1,'stair')
 port('wedgeJaw','wedgeLower',n>=7&&s.wedgeKeel===1)
 port('wedgeLoad','wedgePocket',n>=5,'stair')
 port('wedgeLower','wedgeSight',relay.tension&&(s.wedgeView??1)===1)
 port('wedgeSight','wedgeJaw',relay.tension&&docked,'stair')
 port('wedgeJaw','wedgeLoad',n>=9)
 port('wedgeLoad','wedgeCurl',s.wedgeLoop===2&&!s.wedgeYoke)
 port('wedgeSill','wedgeCurl',s.wedgeLoop===3&&!s.wedgeYoke)
 port('wedgeCurl','wedgeWall',!!s.wedgeYoke)
 port('wedgeWall','wedgeAnchor',!!s.wedgeYoke)
 port('wedgeAnchor','wedgeUpper',s.wedgeKeel===2&&bearingForces(s).wall)
}

export function wedgeOps(state,id,cmd){
 if(!wedgeOpen(state))return
 const s={...wedgeFields,...state},n=s.wedgeStage
 const check=bearingForces(s),relay=wedgeRelayCheck(s),ray=optical(s)
 const advance={wedgeStage:n+1}
 if(id==='wedgeSill'&&[0,3,4].includes(n)){
  for(const [axis,label] of [['A','轉直軸'],['B','扳橫軸']])for(const sign of [1,-1]){
   const change={wedgeCrossLeaf:transit(s.wedgeCrossLeaf,axis,sign).index}
   if(!n&&wedgeCrossedSupport({...s,...change}).ground)Object.assign(change,advance)
   cmd(label+(sign>0?'進一刻':'回一刻'),change,'wedge-leaf-'+axis+(sign>0?'-plus':'-minus'))
  }
 }
 if(id==='wedgeSaddle'&&(n===1||n===4)){
  function adjust(label,height,tilt,kind){
   const tuned={...ray,height,tilt},change={wedgeRayHeight:height,wedgeRayTilt:tilt}
   const port=transfer(height,tilt).port
   if(n===1?port==='低路抱閂':port==='北肩抱閂'&&ray.leaf==='low')Object.assign(change,advance)
   cmd(label,change,'wedge-ray-'+kind,safeToRetune(id,tuned)?'':'這端靠光束托住。先回地門，讓岩葉承重。')
  }
  adjust('切換入光高度',1-ray.height,ray.tilt,'height')
  for(const d of [1,-1])adjust(d>0?'升鏡一格':'降鏡一格',ray.height,(ray.tilt+d+3)%3,'tilt')
 }
 if(n===2&&id==='wedgeLoad'){
  cmd('轉穿榫一刻',{wedgeKeyQuarter:(s.wedgeKeyQuarter+1)%4},'switch')
  cmd('送入穿榫',{wedgeKeyDone:1,...advance},'switch',relay.key.fits?'':'榫肩抵住槽邊。')
 }
 if(n===3&&id==='wedgeNorth')
  cmd('扣上收光抱閂',{wedgeRayCoupled:1,...advance},'wedge-ray-couple')
 if((n===5||n===7)&&id==='wedgePocket'){
  const r=s.wedgeReeve,t=s.wedgeTakeup
  cmd(r?'改繞一輪':'繞兩輪折返',{wedgeReeve:1-r,wedgeRelayLatch:0},'switch')
  for(const d of [1,-1])cmd(d>0?'放一格牽索':'收一格牽索',{wedgeTakeup:t+d,wedgeRelayLatch:0},'switch',
   t+d<0?'牽索已收盡。':t+d>2?'索尾抵住輪緣。':'')
  const change={wedgeRelayLatch:r+1}
  if(n===5&&r)Object.assign(change,advance)
  cmd('扣入吊舌',change,'switch',relay.path?'吊舌已扣住。':relay.cord.aligned?'':'吊舌和回口不同高。')
 }
 if(n===6&&id==='wedgeLoad'){
  const x=s.wedgeSocket
  for(const d of [1,-1])cmd(d>0?'右移貨架':'左移貨架',{wedgeSocket:x+d},'wedge-shift',
   x+d<0||x+d>4?'貨架抵住端榫。':'',d)
  cmd(s.wedgeBrace?'收回底撐':'推入底撐',{wedgeBrace:1-s.wedgeBrace},'wedge-jaw')
  cmd(s.wedgeStepBrace?'鬆開簧舌':'壓下簧舌',{wedgeStepBrace:1-s.wedgeStepBrace},'switch')
 }
 if(n===6&&id==='wedgeJaw')
  cmd('落下低嘴',{wedgeKeel:1,...advance},'wedge-lock',check.flat?'':check.lowIssue==='clearance'?'兩柱已穩，叉扣碰到梁底。':'兩柱受力不均。')
 if(n===7&&id==='wedgeLower')
  cmd('繫上架肩斜索',{wedgeRelayAnchored:1,wedgeLoop:1,...advance},'wedge-yoke-call',relay.path===1?'':'吊舌還在低嘴一側。')
 if(n===8&&id==='wedgeSight'){
  if(s.wedgeView===1){
   cmd('乘臺繞右側',{wedgeView:2},'wedge-vantage')
   cmd('乘臺繞左側',{wedgeView:0},'wedge-vantage')
  }else cmd('乘臺回肋根',{wedgeView:1},'wedge-vantage')
 }
 if(n===8&&id==='wedgeJaw')cmd('把斜索繫上長臂',{wedgeRelayService:1,wedgeLoop:2,...advance},'wedge-yoke-call',
  s.wedgeView===0?'':'觀臺還沒靠上低嘴。')
 if(n>=9&&id==='wedgeCurl')
  cmd(s.wedgeYoke?'扳鉸座回地面':'扳鉸座上壁面',{wedgeYoke:1-s.wedgeYoke},'wedge-yoke')
 if(n===9&&id==='wedgeAnchor'){
  const b=s.wedgeBrace,w=s.wedgeWedge
  cmd(b===2?'收回高楔':'壓入高楔',{wedgeBrace:b===2?0:2,wedgeKeel:0},'wedge-jaw')
  for(const d of [1,-1])cmd(d>0?'開楔口一刻':'收楔口一刻',{wedgeWedge:w+d,wedgeKeel:0},'wedge-angle',
   w+d<0||w+d>2?'楔口抵住止銷。':'',d)
  cmd('落下上楔',{wedgeKeel:2},'wedge-lock',s.wedgeKeel===2?'上楔已承住。':check.wall?'':check.highIssue==='gap'?'楔口太窄。':b!==2?'高楔懸在槽外。':'握力不足。')
 }
 if(n===9&&id==='wedgeUpper')cmd('繫上回索',{wedgeLoop:3,...advance},'wedge-yoke-call')
}

// Only the local controls can change these sockets. Walking inside one
// connected component is free, as in instrument.search.
export const wedgeKey=(s,reach)=>Object.keys(wedgeFields).map(k=>s[k]??wedgeFields[k]).join(',')+
 '/'+Object.keys(wedgeNames).find(id=>reach.has(id))
export const wedgeGraph={
 code:wedgeKey,
 bridges(s){
  const edges=[]
  wedgeEdges(s,(i,j,on=true,kind='span')=>{if(on)edges.push([i,j,kind])})
  return edges
 },
 options(s,id){
  const out=[]
  wedgeOps(s,id,(label,change,kind,blocked='',dir=1)=>out.push({label,kind,blocked,dir,next:blocked?null:{...s,...change}}))
  return out
 }
}
