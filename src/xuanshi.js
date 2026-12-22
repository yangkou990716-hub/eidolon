// The rack stays in world XY. Cells run left to right, top to bottom.
// The local floor normal turns with the bridge, so gravity is ↓ → ↑ ←.
export const courts=[
 {id:'b',title:'折角',at:[0,0,-14],start:[2,0],target:[1,22],
  walls:[10,7,23,20,24],hint:'白石碰到牆才會停。'},
 {id:'ledge',title:'承閘',at:[0,-8,-14],start:[1,4],target:[0,17],
  walls:[7,1,18],shutter:[20,22],hint:'轉閘能托住白石。'},
 {id:'reed',title:'逆口',at:[-8,-8,-14],start:[0,8],target:[2,23],
  walls:[18,9,11,13],arrow:[22,0],hint:'順著箭頭才能進槽。'},
 {id:'rest',title:'借石',at:[-21,-8,-14],start:[2,2,13],target:[3,22],
  walls:[20,3,8],hint:'銅石也能擋住白石。'},
 {id:'fork',title:'分星',at:[-21,-8,-22],start:[3,20,2],target:[1,0,16],
  walls:[17,8,11,10,1],hint:'白石對菱，銅石對圓。'},
 {id:'well',title:'疊落',at:[-21,0,-22],start:[1,9,19],target:[0,5,10],
  walls:[15,14,16],shutter:[21,13],hint:'兩石疊起來，誰在下面？'},
 {id:'wick',title:'雙芯',at:[-8,0,-25],start:[0,24,23],target:[2,13,17],
  walls:[8,18,22,7],shutter:[6,12],arrow:[14,2],hint:'一石留閘後，一石穿箭槽。'},
]
export const arrows='↓→↑←'
const delta=[5,1,-5,-1]
export function courtStart(court=0){
 const [tilt,stone,copper=-1]=courts[court]?.start??[2,0]
 return {court,tilt,stone,copper,stop:0}
}
export const courtKey=s=>s.court==null?'':[s.court,s.tilt,s.stone,s.copper,s.stop].join('/')
export const lip={...courts[2],id:'lip',at:[-8,-8,-24],hint:'從這邊翻橋，對準菱座。'}
export const across=s=>s.court===2&&s.stop?lip:null
export const currentCourt=s=>s.claw&&s.channel&&s.roll===2?(across(s)||courts[s.court]):undefined

// Settle the leading weight first. A shutter cannot close through a weight.
// An arrow restricts entry only, so a weight can leave the slot sideways.
export function fall(board,{stone,copper},tilt,stop){
 const {walls,shutter,arrow}=board,d=delta[tilt]
 function slide(cell,other){
  if(cell<0)return cell
  while(true){
   const next=cell+d
   if(next<0||next>=25||Math.abs(cell%5-next%5)>1||next===other||
      walls.includes(next)||next===shutter?.[stop]||
      next===arrow?.[0]&&tilt!==arrow[1])return cell
   cell=next
  }
 }
 if(stone*d>=copper*d){
  stone=slide(stone,copper);copper=slide(copper,stone)
 }else{
  copper=slide(copper,stone);stone=slide(stone,copper)
 }
 return {tilt,stone,copper,stop}
}
// The final action installs the next puzzle. Keep the old rack's landing
// available for the last frame, long press and history.
export function landing(s,index){
 const dir=[1,-1,0][index]
 return {...s,...fall(currentCourt(s),s,(s.tilt+dir+4)%4,dir?s.stop:1-s.stop)}
}
export function courtCommands(s,board,cmd){
 const [face,white,bronze]=board.target
 function turn(label,dir,stop=s.stop){
  const landing=fall(board,s,(s.tilt+dir+4)%4,stop)
  if(s.court===2&&landing.stone===22)landing.stop=1
  const win=(s.court!==2||s.stop)&&landing.tilt===face&&landing.stone===white&&(bronze==null||landing.copper===bronze)
  const jam=!dir&&[s.stone,s.copper].includes(board.shutter[stop])
  cmd(label,win?courtStart(s.court+1):landing,dir?'hinge':'switch',jam?'閘位有配重。先翻橋。':'',dir)
 }
 turn('向左翻',1);turn('向右翻',-1)
 if(board.shutter)turn('轉閘',0,1-s.stop)
}

// Only the most recently released span is extended. The far deck remains
// fixed until the traveller stands on it and turns it. Completing the loop
// returns the original court to the inverted face for the trip home.
export function courtPoses(s,p,put){
 put('lip',...lip.at,s.court>2?2:across(s)===lip?s.tilt:0)
 if(currentCourt(s))p.b.r=s.court?courts[0].target[0]:s.tilt
 courts.forEach(({id,at,start,target},i)=>{
  if(i)put(id,...at,i===2&&across(s)===lip?0:i===s.court?s.tilt:i<s.court?target[0]:start[0])
 })
}
export function courtPorts(s,port){
 if(s.court==null||s.link)return
 courts.forEach(({id,target},i)=>{
  const next=courts[i+1]
  if(i===2){
   if(s.court<=2)port(id,'lip',across(s)===lip&&!s.tilt,'oneway')
   id='lip'
  }
  if(i+1>=s.court)port(id,next?.id??'v',s.court===i+1&&!across(s)&&s.tilt===target[0])
 })
}

// Validate portable snapshots, including undo and region marks. Checking
// membership excludes impossible overlaps and weights suspended in midair.
const legal=new Map()
function reachable(board,i){
 if(legal.has(board))return legal.get(board)
 const start=courtStart(i),states=new Map([[courtKey(start),start]])
 for(const s of states.values())courtCommands(s,board,(_,change,kind,blocked)=>{
  if(blocked||change.court!=null)return
  const next={...s,...change}
  states.set(courtKey(next),next)
 })
 legal.set(board,states)
 return states
}
export function courtFields(s,at){
 const dock=at==='lip'?2:courts.findIndex(b=>b.id===at)
 if(at==='lip'&&s.court!==3&&across(s)!==lip)throw Error('單向橋尚未展開')
 if(at==='reed'&&(s.court===3||across(s)===lip&&s.tilt))throw Error('逆口已轉開')
 if(!Object.hasOwn(s,'court')){
  if(dock>0)throw Error('舊旅程沒有這座橋')
  return []
 }
 const keys=Object.keys(courtStart())
 const i=s.court,board=courts[i]
 if(!s.study||!keys.every(k=>Number.isInteger(s[k])))throw Error('配重紀錄不完整')
 if(i===courts.length){
  if(courtKey(s)!==courtKey(courtStart(i))||dock>0&&(s.link||dock!==i-1))throw Error('無法停在這座橋')
 }else{
  if(!board||s.link||!reachable(board,i).has(courtKey(s)))throw Error('配重偏離石槽')
  if(!i&&(dock>0||!['a','o','w','c','b'].includes(at)||at==='b'&&!currentCourt(s)||
      at!=='b'&&s.tilt!==board.start[0]))throw Error('倒庭入口尚未接合')
  if(i>0&&(!currentCourt(s)||!(dock===i||dock===i-1&&!across(s)&&s.tilt===board.start[0])))throw Error('橋面已經轉開')
 }
 return keys
}

// A save from the first draft may already be past the new threshold.
export function restoreCourt(d){
 const s=d.s
 if(s.court===3&&d.at==='reed')d.at='lip'
 if(s.court===2&&d.at==='reed'&&!s.stop&&!reachable(courts[2],2).has(courtKey(s))){
  s.stop=1;d.at='lip'
 }
}
