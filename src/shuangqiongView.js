import {names,search,options,flow,modelAligned} from './instrument.js'
import {halls,activeHall} from './shuangqiong.js'

const clues=['',
 '中格通往石楔。梁頭要落在中座。',
 '牆背朝上，取走楔，再反轉梁座。',
 '從背面數三道痕，正面要反過來。',
 '滿索越過滑輪。半索才搆得到。',
 '借小盞托橋，截住回水再換盞。',
 '偏軸牽著長臂。橋頭能翻到背面。',
 '上葉一齒，下葉兩齒。扣住再轉。']
export function reading(s){
 const a=s.lever,b=s.catch,c=s.mark
 const side=['左','中','右']
 return ['',
  ['短枕','中格','長枕'][a]+'　楔'+side[c]+'　座'+side[b],
  ['牆立','牆平','牆倒'][a]+'　'+['無楔','墊高','過高'][c]+'　座'+side[b],
  (b?'屏向'+side[b]:['銅片遮光','透一線光','背面三痕'][c])+'　照窗'+side[c]+'　拱'+(a+1),
  ['鬆索','半索','滿索'][a]+'　輪'+side[b]+'　'+['直索','回索','空鉤'][c],
  ['兩盞空','小盞','大盞'][a]+'　閥'+side[b]+'　'+['洩水','回流','截流'][c],
  (c===3?'短臂反面':'短臂'+(c+1))+'　軸'+side[b]+'　長臂'+(c===3?['向左','向前','向右']:['向右','向後','向左'])[a],
  ['雙翼平','左翼','右翼'][a]+'　止齒'+c+'　'+['未扣','上葉扣','下葉扣','雙葉扣'][b]][s.hall]
}
export const hallTitle=s=>halls[s.hall]+'　'+(s.small?'模型內':'原屋')
export function feedback(s,n){
 if(!activeHall(n))return n.hall?'側廊已合。東窗仍通往東壁。':'側廊收回。再展開時從枕梁開始。'
 return s.hall!==n.hall?clues[n.hall]:reading(n)
}
export function hintHall(s,at){
 const [id,index]=search(s,at,u=>u.hall===s.hall+1).list[0]
 const action=options(s,id)[index]
 return {id,index,lines:[clues[s.hall],reading(s),
  at===id?'機關就在腳下。':'沿金線走到'+names[id]+'。','按「'+action.label+'」。']}
}
export function hallCue(g,leg,near){
 if(leg&&(leg.next||!near))return {kind:'walk',target:leg.target,label:'沿金線走到'+names[leg.target]}
 return {kind:'use',label:clues[g.s.hall]}
}

// 從房屋本身的操作讀下一格，預演和翻面也用同一個方向。
export function railPull(s){
 const turn=options(s,'room').find(a=>a.kind==='house')
 if(!turn?.next)return flow(s).power?'已到軌端':'水車停了'
 if(!s.hook)return '原地轉動'
 return '拉向第'+(turn.next.rail+1)+'格'
}

// 只標出機關固定的位置。能走到機關時，導航仍優先指向實橋。
export function roomCue(s){
 if(!s.shutter)return s.hook?'配重在地底外側，第2格':'曲柄在西牆外側，第1格'
 if(!modelAligned(s))return '東窗在東牆外側，第3格'
 return s.latch?'東窗已開':'窗榫在模型裡的東窗背面'
}
