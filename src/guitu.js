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
export const homeKey=s=>s.home?'/'+[s.home,s.writing,s.tapes,s.sounding,s.pawl].join(''):''
export const homeNames={
 part:'分岔臺',inlet:'近岔',sill:'遠岔',beam:'承石',catcher:'接索臺',
 low:'低聲臺',high:'高聲臺',heel:'背軸',axis:'倒懸橋',brake:'牽索岸',
 tooth:'逆齒座',peg:'側栓',raft:'引渡臺',relay:'前栓',shoe:'後栓',blade:'合流橋'
}
export function homePoses(s,put){
 const h=s.home||0,stage=h===6?s.sounding:h>6?3:0
 put('part',-40,0,-79,2);put('inlet',-31,0,-77,2);put('sill',-50,0,-79,2)
 put('beam',-60,0,-79,2);put('catcher',-70,0,-79,2)
 put('low',-77,0,-70,2);put('high',-63,0,-70,2)
 put('heel',-70,0,-60,2)
 put('tooth',-61,0,-55,2);put('peg',-40,-19,-62,3)
 put('axis',-70,0,-50,2+Math.min(1,Math.max(0,h-5)))
 put('brake',-70,-10,-50,3)
 // The carriage travels under the inbound span, then across the gap.
 put('raft',-70+30*Math.max(0,stage-2),-10,-60-19*Math.min(1,Math.max(0,stage-1)),3)
 put('relay',-40,-10,-68,3);put('shoe',-40,-10,-56,3)
 put('blade',-40,0,-56,3-Math.min(1,Math.max(0,h-7)))
}
export function homePorts(s,port,catalog){
 const h=s.home
 if(!h){port('turn','hub',s.return);return}
 if(s.link)return
 const span=(a,b,on)=>{if(on||catalog)port(a,b,on)}
 span('turn','part',h===2)
 span('part','inlet',h===2||h===3&&!s.writing&&!s.tapes)
 span('part','sill',h===2||h===3&&!s.writing&&!s.tapes)
 span('sill','beam',h===3)
 span('beam','catcher',h===3&&s.sounding)
 span('catcher','low',h===4);span('catcher','high',h===4)
 span('low','high',h===4&&s.tapes===3)
 span('high','heel',h===5)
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
 case 1:
  if(id==='turn'){
   if(!p)play({sounding:1})
   else action('折回',{...end,return:1},'hinge')
  }
  break
 case 2: {
  // Blocking the recorded branch sends the echo down the other arm.
  const foot=id==='inlet'?1:id==='sill'?2:0
  if(!foot)break
  const destination=t===foot?3-t:t
  play(foot===t&&destination===2?end:{sounding:destination})
  if(p)action('重錄腳步',homeStart(h))
  break
 }
 case 3:
  if(id==='beam'&&!p)play({sounding:1},'slide')
  if(id==='catcher'&&p){
   latch()
   if(q)action('放行殘影',end,'slide')
  }
  break
 case 4:
  if(t===3&&(id==='low'||id==='high')){
   if(!p)play({sounding:id==='low'?1:2},'slide',id==='low'?'回放低聲':'回放高聲')
   else if(p===1&&id==='high')play(end,'link','回放高聲')
   else action('收回殘影',{sounding:0})
  }
  break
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
