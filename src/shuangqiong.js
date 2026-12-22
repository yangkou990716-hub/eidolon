import {drive as hallCommands} from './shuangqiongDrive.js'
export {hallCommands}
// 局部座標以原屋為原點。每間側廊只佔用一組插槽。縮小時換成桌上可走的那一面。
export const bays={leaf:'翼臺',spur:'折角',rim:'穹沿',seal:'浮臺'}
export const halls=['東窗內榫','枕梁','折壁','陰刻','懸索','雙盞','偏心軸','交疊穹']
export const hallStart=(hall=0)=>({hall,lever:0,catch:0,mark:0})
export const activeHall=s=>s.hall>0&&s.hall<halls.length
export const extension=s=>activeHall(s)?100:0
export const hallKey=s=>s.hall?'/'+[s.hall,s.lever,s.catch,s.mark].join('.'):''
export const room='room'
export function layout(s,tiny=s.small){
 const {hall:h,lever:a,catch:b,mark:c}=s
 const points={room:[0,0]},links=[]
 function span(to,x,z,on=true,from=room){
  points[to]=[x,z]
  links.push([from,to,!!on])
 }
 if(h===1){
  if(tiny){
   span('leaf',8,0)
   span('rim',8,-8,a===1,'leaf')
  }else span('leaf',9,0,a===2&&b===1&&c===1)
 }
 if(h===2){
  if(tiny){
   span('spur',-9,0,a===1)
   span('rim',-9,-8,b===2&&c===0,'spur')
  }else span('leaf',9,0)
 }
 if(h===3){
  if(tiny){
   span('leaf',8,0)
   span('spur',8,-8,true,'leaf')
   span('rim',-9,-8,true,'spur')
  }else{
   span('leaf',-9,-7,a===0)
   span('spur',-11,0,a===1)
   span('seal',-9,7,a===2)
  }
 }
 if(h===4){
  if(tiny){
   span('spur',-7,7,a===1)
   span('rim',4,7,b===2,'spur')
  }else span('leaf',-9,-7)
 }
 if(h===5){
  if(tiny){
   span('leaf',-8,-7,a===1)
   span('rim',-8,7,b===1,'leaf')
  }else span('seal',-12,0,a===2&&b===1&&c===2)
 }
 if(h===6){
  if(tiny){
   span('leaf',8,0)
   span('spur',-8,0)
  }else{
   span('seal',-12,0)
   span('rim',9,0,b===2&&(c===1||c===3))
   span('leaf',9,10,a===1&&c===3,'rim')
  }
 }
 if(h===7){
  if(tiny){
   span('spur',-8,-6,a===1||b&1)
   span('rim',8,6,a===2||b&2)
  }else{
   span('spur',-9,0)
   span('leaf',9,10)
  }
 }
 return {points,links}
}

// 匯入每一筆復原紀錄時只接受從這間側廊入口走得到的站位與機關組合。
const legal=new Map()
function hallStates(h){
 if(!legal.has(h)){
  const queue=new Map(),seen=new Set()
  const add=s=>queue.set(hallKey(s)+':'+s.small,s)
  add({...hallStart(h),small:0})
  for(const [key,s] of queue){
   const here=new Set([room])
   for(const [i,j,on] of layout(s).links)if(on&&here.has(i))here.add(j)
   for(const id of here){
    seen.add(key+':'+id)
    hallCommands(s,id,(_,patch,kind,blocked)=>{
     if(!blocked&&patch.hall==null)add({...s,...patch})
    })
   }
  }
  legal.set(h,seen)
 }
 return legal.get(h)
}
export function hallFields(s,id,aligned){
 const keys=Object.keys(hallStart())
 if(activeHall(s)){
  if(!aligned||!s.latch||s.link||s.final||!keys.every(k=>Number.isInteger(s[k]))||
    !hallStates(s.hall).has(hallKey(s)+':'+s.small+':'+id))throw Error('側廊與模型沒有相接。')
 }else{
  if(Object.hasOwn(bays,id))throw Error('側廊尚未展開。')
  if(!Object.hasOwn(s,'hall'))return []
  if(!s.study||![0,halls.length].includes(s.hall)||s.lever!==0||s.catch!==0||s.mark!==0||
    s.hall&&!s.latch)throw Error('側廊紀錄不完整。')
 }
 return keys
}
