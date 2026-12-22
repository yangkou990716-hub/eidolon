import {transit,lane} from './wedge-crossed-leaves.js'
import {transfer,safeToRetune} from './wedge-optical-coupler.js'
import {viewRead} from './wedge-vantage.js'
import {wedgeFields,wedgeNames,wedgeCrossedSupport,optical,bearingForces,wedgeRelayCheck} from './wedge-zone-rules.js'

// This branch leaves the return hub after the long bridge has locked.
// A latch holds the last solved assembly while the next one is adjusted.
export const wedgeOpen=s=>!!(s.study&&s.link&&!s.sun&&!s.final)
// A balanced beam alone leaves the fork under the lip. The counterweight
// must lift the right end while the spring holds the mouth half-open.
export function lowStop(s,q=bearingForces(s)){
 if(!q.flat)return q.lowIssue==='clearance'?'叉扣碰到梁底。':'兩柱受力不均。'
 if(!s.wedgeBrace||q.left<=q.right)return '梁身仍平，右端壓著叉尖。'
 if(!s.wedgeWedge)return '楔口還合著。'
 if(s.wedgeWedge===2)return '楔口太寬，叉尖滑脫。'
 return s.wedgeStepBrace?'':'叉尖對正，簧舌還沒托住。'
}
export const vaneSeated=s=>lane(s.wedgeVane||0,{shoulderReady:true})==='肩側導棧'
export function wedgeEdges(s,port){
 if(!wedgeOpen(s))return
 const n=s.wedgeStage||0,cross=wedgeCrossedSupport(s),relay=wedgeRelayCheck(s)
 const docked=s.wedgeView===0&&viewRead(0).dockable
 port('hub','wedgeSill',true,'wedge')
 port('wedgeSill','wedgeSaddle',cross.ground&&(n!==2||s.wedgeSocket===1))
 port('wedgeLoad','wedgeSaddle',n===2&&s.wedgeSocket>=3||n>=5)
 port('wedgeSill','wedgeLoad',n>=2)
 port('wedgeSill','wedgeNorth',cross.top,'stair')
 port('wedgeNorth','wedgePocket',cross.top&&cross.ground&&s.wedgeRayCoupled===1&&(n>5||n===5&&s.wedgeSocket===2),'stair')
 port('wedgePocket','wedgeJaw',relay.path===2,'stair')
 port('wedgePocket','wedgeLower',relay.path===1,'stair')
 port('wedgeJaw','wedgeLower',n===6&&!lowStop(s)||n===7&&s.wedgeKeel===1&&!!relay.path)
 port('wedgeLoad','wedgePocket',n>5||n===5&&s.wedgeSocket===2,'stair')
 port('wedgeLower','wedgeSight',relay.tension&&(s.wedgeView??1)===1)
 port('wedgeSight','wedgeJaw',relay.tension&&docked&&vaneSeated(s),'stair')
 port('wedgeJaw','wedgeLoad',n>=6&&(n!==8||docked&&vaneSeated(s)))
 port('wedgeLoad','wedgeCurl',s.wedgeLoop===2&&!s.wedgeYoke)
 port('wedgeSill','wedgeCurl',s.wedgeLoop===3&&!s.wedgeYoke)
 port('wedgeCurl','wedgeWall',!!s.wedgeYoke)
 port('wedgeWall','wedgeAnchor',!!s.wedgeYoke&&s.wedgeReins<=2)
 port('wedgeAnchor','wedgeUpper',s.wedgeKeel===2&&bearingForces(s).wall)
}

export function carriageStop(slot,quarter){
 if(slot===2&&quarter!==2)return '橫梁壓得低，榫肩要朝下。'
 if(slot===3&&quarter%2===0)return '柱縫太窄，只容得下榫的側邊。'
 return ''
}
export function wedgeOps(state,id,cmd){
 if(!wedgeOpen(state))return
 const s={...wedgeFields,...state},n=s.wedgeStage
 const check=bearingForces(s),relay=wedgeRelayCheck(s),ray=optical(s)
 const advance={wedgeStage:n+1}
 if(id==='wedgeSill'&&[0,3,4].includes(n)){
  for(const [axis,label] of [['A','轉直軸'],['B','扳橫軸']])for(const sign of [1,-1]){
   const change={...(!n?wedgeFields:{}),wedgeCrossLeaf:transit(s.wedgeCrossLeaf,axis,sign).index}
   if(!n&&wedgeCrossedSupport({...s,...change}).ground)Object.assign(change,advance)
   cmd(label+(sign>0?'進一刻':'回一刻'),change,'wedge-leaf-'+axis+(sign>0?'-plus':'-minus'))
  }
 }
 if(id==='wedgeSaddle'&&(n===1||n===4)){
  function adjust(label,height,tilt,kind){
   const tuned={...ray,height,tilt},change={wedgeRayHeight:height,wedgeRayTilt:tilt}
   const port=transfer(height,tilt).port
   if(n===1&&port==='低路抱閂')change.wedgeSocket=1
   if(n===1?port==='低路抱閂':port==='北肩抱閂'&&ray.leaf==='low')Object.assign(change,advance)
   cmd(label,change,'wedge-ray-'+kind,safeToRetune(id,tuned)?'':'這端靠光束托住。先回地門，讓岩葉承重。')
  }
  adjust('切換入光高度',1-ray.height,ray.tilt,'height')
  for(const d of [1,-1])adjust(d>0?'升鏡一格':'降鏡一格',ray.height,(ray.tilt+d+3)%3,'tilt')
 }
 if([2,5,6].includes(n)&&id==='wedgeLoad'){
  const x=s.wedgeSocket
  for(const d of [1,-1]){
   // The blade fits the final mouth upright, but must pass under
   // the low crossbar inverted and slide past the post edge-on.
   // Pulling back unloads the pawl and is always possible.
   const catchAt=n===2&&d>0?carriageStop(x,s.wedgeKeyQuarter):''
   cmd(d>0?'右移貨架':'左移貨架',{wedgeSocket:x+d},'wedge-shift',
    x+d<0||x+d>4?'貨架抵住端榫。':catchAt,d)
  }
 }
 if(n===2&&id==='wedgeLoad'){
  cmd('轉穿榫一刻',{wedgeKeyQuarter:(s.wedgeKeyQuarter+1)%4},'switch')
 }
 if(n===2&&id==='wedgeSaddle'){
  cmd(s.wedgeBrace?'收回底撐':'推入底撐',{wedgeBrace:1-s.wedgeBrace},'wedge-jaw')
  cmd('送入穿榫',{wedgeKeyDone:1,...advance},'switch',!relay.key.fits?'榫肩抵住槽邊。':
   s.wedgeSocket!==4?'貨架偏了一格，槽口仍懸著。':!s.wedgeBrace?'末端缺了底撐。':'')
 }
 if(n===3&&id==='wedgeNorth')
  cmd('扣上收光抱閂',{wedgeRayCoupled:1,...advance},'wedge-ray-couple')
 if((n===5||n===7)&&id==='wedgePocket'){
  const r=s.wedgeReeve,t=s.wedgeTakeup
  cmd(r?'改繞一輪':'繞兩輪折返',{wedgeReeve:1-r,wedgeRelayLatch:0},'switch')
  for(const d of [1,-1])cmd(d>0?'放一格牽索':'收一格牽索',{wedgeTakeup:t+d,wedgeRelayLatch:0},'switch',
   t+d<0?'牽索已收盡。':t+d>2?'索尾抵住輪緣。':'')
  const change={wedgeRelayLatch:r+1}

  cmd('扣入吊舌',change,'switch',relay.path?'吊舌已扣住。':relay.cord.aligned?'':'吊舌和回口不同高。')
 }
 if(n===5&&id==='wedgeJaw')
  cmd('栓緊雙股索',{...advance,wedgeReins:1},'switch',s.wedgeSocket===2?'':s.wedgeSocket>2?'右柱陷得太深。':'左柱陷得太深。')
 if(n===6&&id==='wedgeLoad'){
  cmd(s.wedgeBrace?'收回底撐':'推入底撐',{wedgeBrace:1-s.wedgeBrace},'wedge-jaw')
 }
 if(n===6&&id==='wedgeJaw'){
  const w=s.wedgeWedge
  for(const d of [1,-1])cmd(d>0?'開楔口一刻':'收楔口一刻',{wedgeWedge:w+d},'wedge-angle',
   w+d<0||w+d>2?'楔口抵住止銷。':'',d)
  cmd(s.wedgeStepBrace?'鬆開簧舌':'壓下簧舌',{wedgeStepBrace:1-s.wedgeStepBrace},'switch')
 }
 if(n===6&&id==='wedgeLower')cmd('落下低嘴',{wedgeKeel:1,...advance},'wedge-lock',lowStop(s,check))
 if(n===6&&id==='wedgeJaw'&&lowStop(s,check)){
  cmd('試推叉扣',{},'wedge-lock',lowStop(s,check))
 }
 // The brake and wall shoe share the same line. Turning the carrier
 // exchanges the loaded side. The tight ascent setting jams the wall.
 if(n===7&&id==='wedgeJaw'||n===9&&id==='wedgeWall'){
  for(const d of [1,-1]){
   const r=s.wedgeReins+d
   cmd(d>0?'勒緊制輪':'放鬆制輪',{wedgeReins:r},'switch',r<0||r>4?'制輪抵住止檔。':'')
  }
 }
 if(n===7&&id==='wedgeLower')
  cmd('繫上架肩斜索',{wedgeRelayAnchored:1,wedgeLoop:1,...advance},'wedge-yoke-call',relay.path!==1?'吊舌未扣到底榫。':
   s.wedgeReins<3?'制輪太鬆，繩尾往回滑。':s.wedgeReins>3?'制輪咬死，斜索拉不動。':'')
 if(n===8&&id==='wedgeSight'){
  // Each side of the rib exposes one axle. The left stop can only
  // receive the spindle. A failed docking still permits the return trip.
  if(s.wedgeView){
   const axis=s.wedgeView===2?'A':'B'
   for(const sign of [1,-1])cmd((axis==='A'?'轉直軸':'扳橫軸')+(sign>0?'進一刻':'回一刻'),
    {wedgeVane:transit(s.wedgeVane,axis,sign).index},'wedge-vane-'+axis+(sign>0?'-plus':'-minus'))
  }
  if(s.wedgeView===1){
   cmd('乘臺繞右側',{wedgeView:2},'wedge-vantage')
   cmd('乘臺繞左側',{wedgeView:0},'wedge-vantage')
  }else cmd('乘臺回肋根',{wedgeView:1},'wedge-vantage')
 }
 if(n===8&&id==='wedgeLoad')cmd('把斜索繫上長臂',{wedgeRelayService:1,wedgeLoop:2,wedgeKeel:0,wedgeWedge:0,...advance},'wedge-yoke-call',
  s.wedgeView===0&&vaneSeated(s)?'':'觀臺還沒靠上低嘴。')
 if(n>=9&&id==='wedgeCurl')
  cmd(s.wedgeYoke?'扳鉸座回地面':'扳鉸座上壁面',{wedgeYoke:1-s.wedgeYoke},'wedge-yoke')
 if(n===9&&id==='wedgeAnchor'){
  const b=s.wedgeBrace,w=s.wedgeWedge
  cmd(b===2?'收回高楔':'壓入高楔',{wedgeBrace:b===2?0:2,wedgeKeel:0},'wedge-jaw')
  for(const d of [1,-1])cmd(d>0?'開楔口一刻':'收楔口一刻',{wedgeWedge:w+d,wedgeKeel:0},'wedge-angle',
   w+d<0||w+d>2?'楔口抵住止銷。':'',d)
  cmd('落下上楔',{wedgeKeel:2},'wedge-lock',s.wedgeKeel===2?'上楔已承住。':check.wall?'':check.highIssue==='preload'?'壁索的拉力不對。':check.highIssue==='gap'?'楔口太窄。':b!==2?'高楔懸在槽外。':'握力不足。')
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
