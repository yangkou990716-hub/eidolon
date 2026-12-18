// demands() alone decides whether a star is lit. Each reading describes
// the contributing parts, including the ones that are already in place.
import {demands,flow} from './instrument.js'
import {wheels,book,coupling} from './guide.js'
const stations=[['e','g','m','x'],['room','bolt'],['hub','turn'],['t','hub'],['n','l'],['u']]
const stars=['水車','東窗','迴廊','塔身','月舟與輪軸','水斗']
export function alignment(s){
 const {boat,bucket}=wheels(s)
 const parts=[
  [s.gate?'底閘開':'底閘關',s.valve?'水流向北渠':'水流向西渠',s.slide?'渡槽在北':'渡槽在南',flow(s).power?'水車運轉':'水車停止'],
  [s.shutter?'東窗已開':'東窗關閉',book.room[2](s)],
  [s.link?'迴廊已架起':'迴廊未架起',book.turn[2](s)],
  [book.t[2](s)],
  ['月舟 '+boat,coupling(s)],
  ['水斗在'+bucket]
 ]
 // Each target is split into the parts a player can change one at a time,
 // so a compound star names the half that is still missing (#26).
 const needs=[
  [['底閘開',s.gate],['水流向北渠',s.valve],['渡槽在北',s.slide]],
  [['東窗開',s.shutter],['東牆',s.house===3],['朝外',s.inside],['軌道第 3 格',s.rail===2]],
  [['架起迴廊',s.link],['歸途鉸橋接迴流臺',s.return]],
  [['底層',!s.lift]],
  [['月舟在南倒面',!s.orbit&&!s.flip],['輪軸咬合',s.gear]],
  [['最高點',s.wheel===2]]
 ]
 return demands(s).map(([label,ok],i)=>({
  label,ok:!!ok,star:stars[i],ids:stations[i],now:parts[i].join(' · '),
  target:needs[i].map(([t])=>t).join('、'),missing:needs[i].filter(([,on])=>!on).map(([t])=>t)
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
