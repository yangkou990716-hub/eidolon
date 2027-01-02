import {modelAligned} from './instrument.js'

const seats=['左緣','左內','右內','右緣']
const sides=['天窗','西牆','地底','東窗']
const notches=['一格','二格','三格','四格']
const faces=['朝內','朝外']

export const fittings={
 i:{
  title:'橋影支架',
  axes:[['水下導槽',seats],['支臂伸出',notches]],
  clue:'找實橋缺口的菱紋，再從水下找能托住它的導槽。',
  rule:'試件在水下向右，水面上的影子向左。支臂的刻數不變。',
  direction:'實橋缺口和承口各有刻線。比對位置與伸出的長度。',
  answer:'水下導槽選「右緣」，支臂伸出「三格」，再按「試托實橋」。',
  test:'試托實橋',
  target:[0,2],
  trial:['水下試件在左緣','水下試件在右緣'],
  trialResult:['水面左緣空著，倒影在右緣。','倒影移到水面左緣，刻數維持一格。']
 },
 room:{
  title:'縮尺橋座',
  axes:[['模型橋口',sides],['模型軌道',notches.slice(0,3)],['橋面',faces]],
  clue:'對照實橋窗記與軌道，想想翻面後哪一端會變成起點。',
  rule:'翻到外側時，模型的軌道從另一端起算。窗記仍是同一個。',
  direction:'讓窗記、長短與橋面都能接上窗榫。',
  answer:'模型橋口選「東窗」，模型軌道選「一格」，橋面選「朝外」，再按「試接窗榫」。',
  test:'試接窗榫',
  target:[3,2,1],
  trial:['朝內 · 模型從天窗端數第一格','朝外 · 模型從東窗端數第一格'],
  trialResult:['實橋停在天窗端的第一格。','同一格移到了實橋第三格，窗記沒有換。']
 }
}

export function fittingFor(s,at,index){
 if(!s.study)return
 if(at==='i'&&s.mirror&&!s.brace&&index===1)return 'i'
 if(at==='room'&&!s.small&&!s.latch&&modelAligned(s)&&index===2)return 'room'
}

export function projectFitting(kind,setting){
 const [side,depth,face]=setting
 return kind==='i'?[3-side,depth]:[side,face?2-depth:depth,face]
}

export function fittingResult(kind,setting){
 const {target,axes}=fittings[kind]
 const projected=projectFitting(kind,setting)
 const matches=projected.every((value,i)=>value===target[i])
 const seen=projected.map((value,i)=>axes[i][1][value]).join('、')
 return {projected,matches,text:matches?
  kind==='i'?'支臂咬住承口，實橋升起。':'縮尺橋咬住窗榫。':
  (kind==='i'?'支臂碰到':'模型對到')+seen+'，承口仍有缺口。'}
}
