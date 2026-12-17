// demands() alone decides whether a star is lit. Each reading describes
// the contributing parts, including the ones that are already in place.
import {demands,flow} from './instrument.js'
import {wheels,book} from './guide.js'
const stations=[['e','g','m','x'],['room','bolt'],['hub','turn'],['t','hub'],['n','l'],['u']]
const stars=['水車','東窗','迴廊','塔身','月舟與輪軸','水斗']
export function alignment(s){
 const {boat,bucket}=wheels(s)
 const parts=[
  [s.gate?'底閘開':'底閘關',s.valve?'水往北渠':'水往西渠',s.slide?'渡槽在北':'渡槽在南',flow(s).power?'運轉':'停轉'],
  [s.shutter?'東窗已開':'東窗關閉',book.room[2](s)],
  [s.link?'迴廊已架起':'迴廊未架起',book.turn[2](s)],
  [book.t[2](s)],
  [boat,s.gear?'輪軸咬合':'輪軸分離'],
  [bucket]
 ]
 const targets=['底閘開、水往北渠、渡槽在北','東窗開、東牆、朝外、軌道第 3 格','架起迴廊、歸途鉸橋接迴流臺','底層','南倒面、輪軸咬合','最高點']
 return demands(s).map(([label,ok],i)=>({
  label,ok:!!ok,star:stars[i],ids:stations[i],now:parts[i].join(' · '),target:targets[i]
 }))
}
export function shifts(before,after){
 if(!before.link&&!after.link)return []
 const prior=alignment(before)
 return alignment(after).flatMap((row,i)=>{
  const old=prior[i]
  if(row.now===old.now&&row.ok===old.ok)return []
  const lost=old.ok&&!row.ok
  const label=row.star+(lost?'失效':!old.ok&&row.ok?'達成':'變動')
  return [{label,lost,detail:label+'　'+old.now+' → '+row.now}]
 })
}
