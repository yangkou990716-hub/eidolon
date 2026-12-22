import {basis,geometry} from './wedge-crossed-leaves.js'
import {transfer} from './wedge-optical-coupler.js'
import {lowStop,vaneSeated} from './wedge.js'
import {bearingForces,wedgeRelayCheck,wedgeFields,optical} from './wedge-zone-rules.js'

const descriptions={
 wedgeSill:['比對岩葉上的白銷和兩道承口。','兩軸各自固定。先扳的那根軸，會帶走另一根軸眼前的銷。'],
 wedgeSaddle:['看反光落在石肋的哪一側。','光能托住一端。只靠光站著時，鏡面不能移開。'],
 wedgeLoad:['對照兩根銅柱的刻度。','貨架和底撐各壓住梁的一端。兩柱不一定要等高。'],
 wedgeNorth:['看看光束下方的抱閂。','抱閂扣上後，光和岩葉可以各托一條路。'],
 wedgePocket:['對照繩尾和吊舌的高度。','多繞一輪會吃掉一段繩，也會改變吊舌去的那一岸。'],
 wedgeJaw:['看叉尖和梁底的空隙。','簧舌能抬起叉尖，制輪則咬住另一端的牽索。'],
 wedgeLower:['從低處看兩股繩如何交疊。','牽索繞過底榫，能拉來沿肋移動的觀臺。'],
 wedgeSight:['看青銅擋門後的榫槽。','觀臺繞到肋的另一邊，才摸得到另一根軸。'],
 wedgeCurl:['站在鉸座上比對長短臂。','長臂送人貼壁。回索收短後，短臂落在地門旁。'],
 wedgeWall:['看牆上的繩痕。','這裡和低嘴共用一根索。貼壁之後，吃力的一側換了。'],
 wedgeAnchor:['比較壁楔兩側的空隙。','口太窄塞不進去，太寬就握不牢。'],
 wedgeUpper:['查看繩頭上的結。','上楔承住回索，鉸座才能沿短臂回去。']
}
const direction=v=>['西','東','上','下','南','北'][v.findIndex(x=>x!==0)*2+(v.includes(-1)?1:0)]
function axle(index){
 const m=basis[index],seat=geometry(m).engaged
 return seat||'銷尖朝'+direction(m[0])+'，白面朝'+direction(m[1])
}
const brake=s=>'制輪第'+(s.wedgeReins+1)+'刻'
const lever=s=>['收攏','半開','全開'][s.wedgeWedge]
export function wedgeRead(state,id){
 const s={...wedgeFields,...state},n=s.wedgeStage,r=wedgeRelayCheck(s),q=bearingForces(s)
 switch(id){
 case 'wedgeSill':
  if(n===10)return '回索繫好了。去長橋等日出。'
  return axle(s.wedgeCrossLeaf)+(n===4?'。抱閂已扣':'')
 case 'wedgeSaddle':{
  if(n===2)return (s.wedgeBrace?'底撐在槽內':'底撐還懸著')+'，'+(r.key.fits?'榫肩已正':'榫肩偏斜')
  const a=optical(s),ray=transfer(a.height,a.tilt)
  return (a.height?'高光':'低光')+'落在'+(ray.port|| (ray.reason==='stone'?'石肋上':'閂外'))
 }
 case 'wedgeNorth':return s.wedgeRayCoupled?'兩道抱閂共用一束光':'上路靠岩葉托著'
 case 'wedgeLoad':
  if(n===2)return ['軌尾','梁前','低橫梁','窄柱縫','承口'][s.wedgeSocket]+' · 榫肩朝'+['上','左','下','右'][s.wedgeKeyQuarter]
  if(n===8)return vaneSeated(s)?'觀臺的背榫已入槽':'長臂還沒吃力'
  return '左柱 '+q.left.toFixed(1)+'　右柱 '+q.right.toFixed(1)+(s.wedgeBrace?' · 有撐':' · 懸空')
 case 'wedgePocket':
  return (s.wedgeReeve?'雙股':'單股')+' · '+(r.path===2?'通往低嘴':r.path?'通往底榫':r.cord.aligned?'吊舌對口':s.wedgeTakeup>1?'吊舌過低':'吊舌過高')
 case 'wedgeJaw':return n===5?'兩股索搭在低嘴上':n>=7?brake(s)+(n===7?(s.wedgeReins===3?' · 咬住亮痕':s.wedgeReins<3?' · 未及亮痕':' · 超過亮痕'):''):lever(s)+' · '+(lowStop(s)||'叉扣已對正')
 case 'wedgeLower':return n===5?'繩尾到了底榫，低嘴還懸著':n>=8?'斜索繃緊，觀臺在肋旁':n===7?brake(s)+' · '+(r.path===1?'繩尾在底榫':'繩尾在低嘴'):'叉尖抵住梁底'
 case 'wedgeSight':return ['左側','肋根','右側'][s.wedgeView]+' · '+(vaneSeated(s)?'背榫對正':s.wedgeView===0?'榫背朝外，門仍關著':axle(s.wedgeVane))
 case 'wedgeCurl':return (s.wedgeYoke?'貼壁':'平放')+' · '+(s.wedgeLoop===3?'短臂受力':'長臂受力')
 case 'wedgeWall':return brake(s)+' · '+(q.preloadOK?'繩痕吻合':s.wedgeReins>1?'繩痕偏高':'繩痕偏低')
 case 'wedgeAnchor':return lever(s)+' · '+(s.wedgeKeel===2?'上楔已落':!q.preloadOK?'壁索未對正':s.wedgeBrace!==2?'高楔在槽外':q.wall?'握力足夠':q.highIssue==='gap'?'槽口太窄':'楔面打滑')
 case 'wedgeUpper':return n===10?'回索扣著短臂':'繩結上的燈油還沒乾'
 }
}
export const wedgeBook=Object.fromEntries(Object.entries(descriptions).map(([id,copy])=>[id,[...copy,s=>wedgeRead(s,id)]]))
export const wedgePurpose=Object.fromEntries(Object.entries(descriptions).map(([id,[use]])=>[id,use]))
export const wedgeStories={
 wedgeSill:'對岸的燈還暗著。索上沾著燈油。',
 wedgePocket:'斷過的繩，剛接好。',
 wedgeUpper:'是守燈人打的結。繩頭還留著兩個小圈。'
}
export function wedgeResult(s,id,n){
 if(s.wedgeStage===1&&n.wedgeStage===2)return '低處的抱閂接住了光。貨架動了。'
 if(s.wedgeStage===2&&n.wedgeStage===3)return '穿榫入槽。北肩的石銷鬆開了。'
 if(s.wedgeStage===8&&n.wedgeStage===9)return '長臂落在貨架旁。'
 if(n.wedgeStage!==s.wedgeStage&&n.wedgeStage===10)return '回索那頭，傳來兩下輕響。'
 if(n.wedgeStage===10&&!n.wedgeYoke)return '回到長橋。天快亮了。'
 return wedgeRead(n,id).replace(/。?$/,'。')
}

// Keep the keeper's answer at sunrise last, even when revisiting the notes.
export function wedgeJourney({s,at,visited=[]},trail){
 const id=s.wedgeStage===10?'wedgeUpper':visited.includes('wedgePocket')?'wedgePocket':'wedgeSill'
 if(!visited.includes(id)&&at!==id&&!(s.wedgeStage===10))return trail
 const end=trail[0].id==='end'?1:0
 trail.splice(end,0,{id,title:id==='wedgeUpper'?'兩個小圈':'石顎下的吊索',
  text:wedgeStories[id],reason:s.wedgeStage===10?'天快亮了。回長橋。':'順著索，看看另一頭。'})
 return trail
}
