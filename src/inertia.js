import {mod, options as instrumentOptions} from './instrument.js'

// 星汐臺。盤面一圈十二刻，朝向與第三章相同，四分之一圈為 1。
// 岸上的鉸橋、離合臺、逆齒廊沿用原有操作。這裡只指定停靠的刻度。
export const inertiaStages = [
  {exit:3,  maxPush:2, teeth:[],      wheel:0, docks:{}},
  {exit:9,  maxPush:3, teeth:[],      wheel:0, docks:{}},
  {exit:7,  maxPush:3, teeth:[],      wheel:0, docks:{h:1}},
  {exit:8,  maxPush:3, teeth:[1,7],   wheel:2, docks:{}},
  {exit:11, maxPush:3, teeth:[3,5,8], wheel:0, docks:{}},
  {exit:11, maxPush:3, teeth:[2,4,9], wheel:1, docks:{l:8}},
  {exit:9,  maxPush:3, teeth:[4,5],   wheel:3, docks:{d:3}},
  {exit:11, maxPush:3, teeth:[2,6,8], wheel:0, docks:{h:3,d:5}}
]

export function inertiaStart(stage){
  if(!Number.isInteger(stage) || stage<1 || stage>inertiaStages.length)
    throw new RangeError('星汐臺題號超出範圍')
  return {stage,tick:0,wheel:0,gear:1,reverse:0,garden:0}
}

const labels = ['推一段','推二段','推三段']

function push(s,board,power){
  // 每拍的速度少一刻。整次推動是一次操作，不讀取按住時間或畫面幀率。
  // 軌跡保留跨過整圈的角度，只有停穩後才把狀態折回一圈內。
  let tick=s.tick, wheel=s.wheel
  const trace=[{time:0,orbit:tick/3,wheel}]
  for(let speed=power;speed>0;speed--){
    for(let step=1;step<=speed;step++){
      tick++
      // 落在齒上時已經沒有餘勢。下次由這裡起步也不會撥動該齒。
      const moving=speed>1 || step<speed
      if(moving && s.gear && board.teeth.includes(tick%12))
        wheel+=s.reverse ? -1 : 1
      const time=(power-speed+step/speed)/power
      trace.push({time,orbit:tick/3,wheel})
    }
  }
  const next={...s,tick:tick%12,wheel:mod(wheel)}
  return {label:labels[power-1],kind:'orbit',dir:1,blocked:'',power,trace,next}
}

function solved(s){
  const board=inertiaStages[s.stage-1]
  return s.tick===board.exit && s.wheel===board.wheel &&
    (board.docks.h===undefined || s.garden===1)
}

function bridges(s){
  const edges=[]
  for(const [id,tick] of Object.entries(inertiaStages[s.stage-1].docks))
    if(s.tick===tick)edges.push(['disc','dock-'+id,'span'])
  if(solved(s))edges.push(['disc','shore','span'])
  return edges
}

function options(s,at){
  const board=inertiaStages[s.stage-1]
  if(at==='disc')
    return Array.from({length:board.maxPush},(_,i)=>push(s,board,i+1))
  for(const [id,tick] of Object.entries(board.docks)){
    if(at!=='dock-'+id || s.tick!==tick)continue
    const [action]=instrumentOptions(s,id)
    return [id==='d' ? {...action,label:'轉動逆齒'} : action]
  }
  return []
}

// 合法停靠點都和盤面相連，翻橋或轉齒不會把人留在斷開的岸上。
// 題號與狀態只在本區使用，無需擴充主線存檔或主圖的狀態鍵。
function code(s){
  return [s.stage,s.tick,s.wheel,s.gear,s.reverse,s.garden].join('/')
}

export const inertiaGraph={bridges,options,code,goal:solved}
