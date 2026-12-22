import {relayCommands,relayPorts} from './guituTakes.js'
// A take records two real pressure contacts, never a duration. Each row
// lists the possible walks between contacts. The recorder never moves you.
export const homeStart=(home=1)=>({home,writing:0,tapes:0,sounding:0,pawl:0})
export const homeKey=s=>s.home?'/'+[s.home,s.writing,s.tapes,s.sounding,s.pawl].join('.'):''
export const homeNames={
 eye:'中銷臺',westPin:'左索臺',eastPin:'右索臺',spur:'外臂',weight:'懸錘',tab:'留步臺',sideTab:'側環臺',cove:'讓石',stall:'支架',knock:'懸槌',part:'分岔臺',inlet:'近岔',sill:'遠岔',beam:'承石',catcher:'接索臺',
 low:'低聲臺',high:'高聲臺',heel:'背軸',axis:'倒懸橋',brake:'牽索岸',
 tooth:'逆齒座',peg:'側栓',raft:'引渡臺',relay:'前栓',shoe:'後栓',blade:'合流橋'
}
export function homePoses(s,put){
 const h=s.home||0,stage=h===6?s.pawl:h>6?3:0
 const y=42
 if(h)put('turn',-40,y*s.return,-62-7*s.return,3-s.return)
 put('tab',-40,16,-62,3);put('sideTab',-40,6,-48,3)
 put('cove',-60,y,-69,2);put('stall',-50,y,-89,2)
 put('knock',-79,y,-80,2)
 put('part',-40,y,-79,2);put('inlet',-30,y,-79,2);put('sill',-50,y,-79,2)
 put('beam',-60,y,-79,2);put('catcher',-70,y,-79,2)
 put('low',-77,y,-70,2);put('high',-63,y,-70,2)
 put('heel',-70,y,-60,2)
 put('tooth',-61,y,-55,2);put('peg',-40,-19,-62,3)
 put('axis',-70,y,-50,2+Math.min(1,Math.max(0,h-5)))
 put('spur',-80,y,-60,2);put('weight',-70,y,-60,3)
 put('brake',-70,y-10,-50,3)
 // The carriage travels under the inbound span, then across the gap.
 put('raft',-70+30*Math.max(0,stage-2),y-10-y*Math.min(1,Math.max(0,stage-1)),-60-19*Math.min(1,Math.max(0,stage-1)),3)
 put('relay',-40,-10,-68,3);put('shoe',-40,-10,-56,3)
 const face=Math.min(1,Math.max(0,h-7))
 const down=h===8?Math.max(0,s.pawl-4):0
 put('blade',-40,y*(face-down),-56,3-face)
 put('eye',-40,y,-46,2);put('westPin',-50,y,-46,2);put('eastPin',-30,y,-46,2)
}
export function homePorts(s,port,catalog){
 const h=s.home
 if(!h){port('turn','hub',s.return);return}
 if(s.link)return
 const span=(a,b,on)=>{if(on||catalog)port(a,b,on)}
 relayPorts(s,span)
}
export function homeCommands(s,id,cmd){
 relayCommands(s,id,cmd,homeStart(s.home+1))
}
// Validate actual landings, including a stranded side after a bad replay.
// An isolated floor can still be a valid place to re-record.
const legal=new Map()
function indexTakes(){
 const queue=[[homeStart(),'out']]
 for(const [s,id] of queue){
  const key=homeKey(s)
  if(!legal.has(key))legal.set(key,new Set())
  const found=legal.get(key)
  if(found.has(id))continue
  const reach=new Set([id])
  for(const at of reach)homePorts(s,(a,b,on)=>{
   if(on&&a===at)reach.add(b)
   if(on&&b===at)reach.add(a)
  })
  for(const at of reach){
   found.add(at)
   homeCommands(s,at,(_,change)=>queue.push([{...s,...change},at]))
  }
 }
}
export function homeFields(s,id){
 const keys=Object.keys(homeStart())
 if(!Object.hasOwn(s,'home')){
  if(homeNames[id]||keys.some(k=>Object.hasOwn(s,k)))throw Error('舊旅程沒有這段錄製')
  return []
 }
 if(!legal.size)indexTakes()
 if(!s.study||!keys.every(k=>Number.isInteger(s[k])&&s[k]>=0&&s[k]<(k==="tapes"?200:10))||
    !legal.has(homeKey(s))||s.return!==+(s.home>1)||s.link&&s.home!==8)
  throw Error('殘影紀錄錯位')
 const live=legal.get(homeKey(s))
 if((homeNames[id]||!s.link&&(s.home>1||s.writing||s.tapes))&&!live.has(id)||
    s.link&&(s.pawl!==5||homeNames[id]))throw Error('踏點已經離開')
 return keys
}
