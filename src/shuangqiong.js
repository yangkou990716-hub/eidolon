// 局部座標以原屋為原點。每間側廊只佔用一組插槽。縮小時換成桌上可走的那一面。
export const bays={leaf:'翼臺',spur:'折角',rim:'穹沿',seal:'合印臺'}
export const halls=['東窗內榫','枕梁','折壁','陰刻','懸索','雙盞','偏心軸','交疊穹']
export const hallStart=(hall=0)=>({hall,lever:0,catch:0,mark:0})
export const activeHall=s=>s.hall>0&&s.hall<halls.length
export const extension=s=>activeHall(s)?100:0
export const hallKey=s=>s.hall?'/'+[s.hall,s.lever,s.catch,s.mark].join('.'):''
export const room='room'
export function layout(s,tiny=s.small){
 const {hall:h,lever:a,catch:b}=s
 const points={room:[0,0]},links=[]
 function span(to,x,z,on=true,from=room){
  points[to]=[x,z]
  links.push([from,to,!!on])
 }
 if(h===1){
  if(tiny)span('leaf',8,0)
  else span('seal',13,0,a===2)
 }
 if(h===2){
  if(tiny){
   span('spur',-9,0,a===1)
   span('rim',-9,-8,true,'spur')
  }else span('leaf',9,0)
 }
 if(h===3){
  if(tiny){
   span('leaf',0,-8)
   span('spur',8,-8,true,'leaf')
   span('rim',8,0,true,'spur')
  }else{
   span('leaf',-9,-7,b&&a===0)
   span('spur',-11,0,b&&a===1)
   span('seal',-9,7,b&&a===2)
  }
 }
 if(h===4){
  if(tiny)span('spur',-7,7)
  else{
   span('leaf',8,-6)
   span('seal',10,6,b===2)
  }
 }
 if(h===5){
  if(tiny){
   span('leaf',-8,-7,a===1)
   span('rim',-8,7,true,'leaf')
  }else span('seal',-12,0,a===2&&b)
 }
 if(h===6){
  if(tiny){
   span('leaf',8,0)
   span('spur',-8,0)
  }else{
   span('rim',9,0,b===1)
   span('seal',9,10,a===2,'rim')
  }
 }
 if(h===7){
  if(tiny){
   span('spur',-8,-6,a===1||b&1)
   span('rim',8,6,a===2||b&2)
  }else{
   span('leaf',-9,0)
   span('spur',9,0)
   span('seal',-7,10,b===3)
  }
 }
 return {points,links}
}

export function hallCommands(s,id,cmd){
 const {hall:h,lever:a,catch:b,small,mark}=s
 const act=(label,patch,blocked='')=>cmd(label,patch,'switch',blocked)
 const turn=label=>act(label,{lever:(a+1)%3})
 if(id===room){
  if(mark&&!small){
   act(h===7?'收起側廊':'轉到下一廊',hallStart(h+1))
   return
  }
  cmd(small?'回到房間':'進入模型',{small:1-small},'model')
  if(!small){
   if(h===3&&b)turn('轉動拱門')
   if(h===4&&a)act('放索',{lever:0,catch:b?2:0})
   if(h===5)turn('轉動分水口')
   act('收回並重置',hallStart())
  }
  return
 }
 if(mark)return
 if(!small&&id==='seal')return act('壓下合印',{mark:1})
 if(h===1&&small&&id==='leaf')turn('推動石枕')
 if(h===2){
  if(!small&&id==='leaf')turn('翻動側牆')
  if(small&&id==='rim')act('扣住鉸鏈',{mark:1})
 }
 if(h===3&&small&&id==='rim'&&!b)act('翻看陰刻',{catch:1})
 if(h===4){
  if(!small&&id==='leaf'&&!a&&b!==2)act('張索',{lever:1})
  if(small&&id==='spur'&&!b)
   act('掛上滑輪',{catch:1},a?'':'繩頭垂在井底。')
 }
 if(h===5&&small&&id==='rim'&&!b)act('截住回水',{catch:1})
 if(h===6&&small){
  if(id==='leaf')turn('轉長臂')
  if(id==='spur')act('移動偏軸',{catch:1-b,lever:(a+(b?2:1))%3})
 }
 if(h===7){
  const wing=id==='leaf'?1:2
  if(!small&&['leaf','spur'].includes(id)&&a!==wing&&!(b&wing))act(wing===1?'轉左翼':'轉右翼',{lever:wing})
  const bit=id==='spur'?1:2
  if(small&&!(b&bit))act(bit===1?'扣上葉':'扣下葉',{catch:b|bit})
 }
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
