import {relayCommands,relayPorts,floors} from './guituTakes.js'
// A take records two real pressure contacts, never a duration. Each row
// lists the possible walks between contacts. The recorder never moves you.
export const takes=[null,
 [['out','turn']],
 [['part','inlet'],['part','sill']],
 [['sill','beam']],
 [['catcher','low'],['catcher','high']],
 [['heel','axis']],
 [['axis','brake']],
 [['raft','relay'],['relay','shoe']]
]
export const homeStart=(home=1)=>({home,writing:0,tapes:0,sounding:0,pawl:0})
export const homeKey=s=>s.home?'/'+[s.home,s.writing,s.tapes,s.sounding,s.pawl].join('.'):''
export const homeNames={
 tab:'留步臺',cove:'讓石',stall:'支架',knock:'懸槌',part:'分岔臺',inlet:'近岔',sill:'遠岔',beam:'承石',catcher:'接索臺',
 low:'低聲臺',high:'高聲臺',heel:'背軸',axis:'倒懸橋',brake:'牽索岸',
 tooth:'逆齒座',peg:'側栓',raft:'引渡臺',relay:'前栓',shoe:'後栓',blade:'合流橋'
}
export function homePoses(s,put){
 const h=s.home||0,stage=h===6?s.sounding:h>6?3:0
 const y=32
 if(h)put('turn',-40,y*s.return,-62-7*s.return,3-s.return)
 put('tab',-40,16,-62,3)
 put('cove',-60,y,-69,2);put('stall',-50,y,-89,2)
 put('knock',-79,y,-80,2)
 put('part',-40,y,-79,2);put('inlet',-30,y,-79,2);put('sill',-50,y,-79,2)
 put('beam',-60,y,-79,2);put('catcher',-70,y,-79,2)
 put('low',-77,y,-70,2);put('high',-63,y,-70,2)
 put('heel',-70,y,-60,2)
 put('tooth',-61,y,-55,2);put('peg',-40,-19,-62,3)
 put('axis',-70,y,-50,2+Math.min(1,Math.max(0,h-5)))
 put('brake',-70,y-10,-50,3)
 // The carriage travels under the inbound span, then across the gap.
 put('raft',-70+30*Math.max(0,stage-2),y-10-y*Math.min(1,Math.max(0,stage-1)),-60-19*Math.min(1,Math.max(0,stage-1)),3)
 put('relay',-40,-10,-68,3);put('shoe',-40,-10,-56,3)
 put('blade',-40,0,-56,3-Math.min(1,Math.max(0,h-7)))
}
export function homePorts(s,port,catalog){
 const h=s.home
 if(!h){port('turn','hub',s.return);return}
 if(s.link)return
 const span=(a,b,on)=>{if(on||catalog)port(a,b,on)}
 if(h<=4)return relayPorts(s,span)

 span('heel','tooth',h===5&&!s.tapes);span('axis','tooth',h===5&&s.tapes)
 span('heel','axis',h===5)
 span('axis','brake',h===6&&s.sounding<2)
 span('brake','raft',h===6&&s.sounding<2)
 span('raft','relay',h===7)
 span('relay','shoe',h===7)
 span('relay','peg',h===7&&s.tapes===3);span('peg','shoe',h===7&&s.tapes===3)
 span('shoe','blade',h===7&&s.sounding===3)
 span('blade','hub',h===8)
}
export function homeCommands(s,id,cmd){
 const {home:h,writing,tapes:t,sounding:p,pawl:q}=s
 if(h<=4)return relayCommands(s,id,cmd,homeStart(h+1))
 const routes=takes[h]
 if(!routes)return
 const end=homeStart(h+1)
 const action=(label,change,kind='switch')=>cmd(label,change,kind)
 const play=(change,kind,label='回放殘影')=>action(label,change,kind)
 const latch=()=>action(q?'鬆開棘爪':'扣上棘爪',{pawl:1-q},'screw')
 // A second take may share its start with the first, but cannot replace it.
 if(writing){
  routes.forEach(([a,b],i)=>{
   if(id===b&&(writing&1<<i))action('收錄腳步',{writing:0,tapes:t|1<<i})
  })
  if(routes.some(([a],i)=>id===a&&(writing&1<<i)))action('取消錄製',{writing:0})
  return
 }
 const available=routes.reduce((mask,[a],i)=>id===a?mask|1<<i:mask,0)&~t
 if(!p&&available&&!(h===2&&t))action('錄製殘影',{writing:available})
 if(!t)return
 switch(h){
 case 5:
  if(id==='tooth')latch()
  if(id==='axis')play(q?end:{sounding:1},q?'hinge':'switch')
  break
 case 6:
  if(id==='brake'&&p<2)play({sounding:1})
  if(id==='raft'){
   if(p<2)latch()
   if(p===1&&q)action('放索',{sounding:2,pawl:0},'lift')
   if(p===2)action('拉回配重',end,'slide')
  }
  break
 case 7:
  if(id==='peg'&&t===3&&p!==3){
   if(!p)play({sounding:1},'switch','回放前段')
   else action('收回殘影',{sounding:0,pawl:0})
  }
  if(id==='shoe'&&t===3&&p!==3){
   if(p===1)latch()
   play({sounding:p===1&&q?3:2},'slide','回放後段')
  }
  if(id==='blade'&&p===3)action('翻橋',end,'hinge')
 }
}

export const homeNotes=['','東壁的雙環還空著。','近岔與遠岔共用一根軸。','橋的兩頭都能托住橫梁。',
 '低聲臺的索穿過高聲臺。','橋背的逆齒朝外。','配重懸在移臺下方。','前栓扣住時，後栓才有支點。','燈還暗著。迴流臺就在前面。']
export function homeResult(s,n,result){
 if(n.home>s.home)return result('接橋',homeNotes[n.home])
 if(n.writing)return result('錄製中','腳步從這裡開始。沿金線走到另一道雙環。')
 if(s.writing)return n.tapes===s.tapes?result('取消錄製',homeNotes[s.home]):result('收錄腳步','腳步停在這裡。殘影會等你。')
 if(n.pawl!==s.pawl)return result(n.pawl?'扣住':'鬆開',s.home===6&&n.sounding===2?'配重沿導軌沉下去了。':n.pawl?'棘爪咬住了。':'軸又能轉了。')
 if(!n.sounding)return result('收回殘影',homeNotes[s.home])
 return result('回放',[null,'殘影踩住了壓板。','兩道腳步沒有在近岔相遇。','殘影托住了橋的這一頭。',
  n.sounding===1?'低聲還沒散。高聲臺的閘門開了。':'高聲撞上了閘門。','軸從逆齒上滑開了。',
  '牽索岸有人拉住了繩子。',n.sounding===3?'兩道腳步沿著軸接上了。':n.sounding===2?'後栓底下沒有支點。':'殘影在前栓等你。'][s.home])
}

const legal=new Set()
function indexTakes(){
 const queue=[homeStart()]
 for(const s of queue){
  const key=homeKey(s)
  if(legal.has(key))continue
  legal.add(key)
  for(const id of ['out','turn',...Object.keys(homeNames)])
   homeCommands(s,id,(_,change)=>queue.push({...s,...change}))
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
 const live=new Set()
 homePorts(s,(a,b,on)=>{if(on){live.add(a);live.add(b)}})
 if(s.home===6&&s.sounding===2)live.add('raft')
 if(s.home===1)live.add('out')
 if((homeNames[id]||!s.link&&(s.home>1||s.writing||s.tapes))&&!live.has(id))
  throw Error('踏點已經離開')
 return keys
}
