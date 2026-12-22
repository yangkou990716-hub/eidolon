// A recording stores contacts in order, not a destination chosen by the
// puzzle. Index zero always means no contact. The same codes drive replay,
// pressure plates, the compass, undo and portable saves.
export const floors=[[],
 ['out','tab','turn','sideTab'],
 ['turn','part','inlet','sill'],
 ['sill','beam','cove','stall','catcher'],
 ['catcher','low','high','knock','heel'],
 ['heel','axis','tooth','spur'],
 ['axis','brake','weight','raft'],
 ['raft','relay','peg','shoe','blade'],
 ['blade','eye','westPin','eastPin']
]
export function contacts(s){
 const ids=floors[s.home]
 return {from:ids[Math.floor(s.tapes%100/10)-1],to:ids[s.tapes%10-1],
  ghost:ids[s.sounding-1],origin:ids[s.writing-1]}
}
const flip=id=>({inlet:'sill',sill:'inlet'})[id]||id
export function destination(s){
 const {to}=contacts(s)
 return s.home===2&&+(s.pawl>0)!==Math.floor(s.tapes/100)?flip(to):to
}
const slot=(h,id)=>floors[h].indexOf(id)+1
const exits=[null,'turn','sill','catcher','heel']
export function relayPorts(s,span){
 const {home:h,pawl:q}=s,{ghost,from,to}=contacts(s)
 if(h===1){
  span('out','tab',true)
  // Either ring holds the other way in. The traveller can stay on
  // the near end, or walk around the corner and fold from the far side.
  span('tab','sideTab',true)
  span('sideTab','turn',ghost==='tab')
  span('out','turn',ghost==='sideTab')
 }else if(h===2){
  span('turn','part',q!==2)
  span('turn','sill',q===2)
  span('part','inlet',!q)
  span('part','sill',q)
 }else if(h===3){
  // The stone is a single-person throat. A stopped shadow occupies it.
  span('sill','beam',ghost!=='beam')
  span('beam','cove',true)
  span('beam','stall',ghost!=='beam')
  span('sill','stall',!q||ghost==='beam')
  span('beam','catcher',q===2&&from==='sill'&&ghost==='cove')
 }else if(h===4){
  span('catcher','knock',true)
  span('catcher','low',q!==1||to!=='low')
  span('catcher','high',q!==1||to!=='high')
  span('low','high',q===1)
  span('high','heel',q===2)
 }else if(h===5){
  span('spur','heel',!q)
  span('heel','axis',!q)
  span('heel','tooth',q!==2)
  span('tooth','axis',q>0)
 }else if(h===6){
  span('axis','brake',true)
  span('axis','weight',true)
  span('brake','raft',!q)
  span('weight','raft',q===1)
 }else if(h===7){
  span('raft','relay',true)
  span('relay','shoe',q!==1)
  span('relay','peg',!!q)
  span('peg','shoe',q!==2)
  span('shoe','blade',q===2)
 }else if(h===8){
  span('blade','eye',q<3)
  span('eye','westPin',!q&&ghost!=='eye')
  span('eye','eastPin',q>0&&q<4&&ghost!=='eye')
  span('blade','westPin',q===2||q===3)
  span('blade','hub',q===5)

 }
}
export function relayCommands(s,id,cmd,end){
 const {home:h,pawl:q,tapes:t,writing:r}=s,i=slot(h,id)
 if(!i)return
 const {ghost,from,to}=contacts(s)
 const act=(label,change,kind='switch')=>cmd(label,change,kind)
 // End platforms with a single retractable entrance only carry the exit.
 if(id===exits[h]&&h!==2){
  if(h===1&&(ghost==='tab'||ghost==='sideTab'))act('折回',{...end,return:1},'hinge')
  if(h===3&&q&&ghost==='cove')act('接住橫梁',end,'slide')
  if(h===4&&q===2)act('轉動背軸',end,'screw')
  return
 }
 if(h===7&&id==='blade'){
  if(q===2)act('翻橋',end,'hinge')
  return
 }
 if(h===6&&q===2){
  if(id==='raft')act('拉回配重',end,'slide')
  return
 }
 if(h===8&&q>=2){
  if(q===2&&id==='westPin')act('拉左索',{pawl:3,pinLeft:1,pinMiddle:1},'screw')
  // The left rope brings the recorded face back. The same take now
  // seats the left clamp, freeing the traveller to lower the carriage.
  if(q===3&&id==='blade')act('回放殘影',{pawl:4,sounding:3},'slide')
  if(q===4&&id==='blade')act('放下合流橋',{pawl:5,sounding:0,pinMiddle:0},'lift')
  if(q===2&&id!=='westPin')act('收回殘影',{pawl:1,sounding:0,pinMiddle:1,pinRight:0})
  return
 }
 if(r){
  if(i!==r)act('收錄腳步',{writing:0,tapes:10*r+i+(h===2||h===8?100*q:0)})
  act('取消錄製',{writing:0})
  return
 }
 const reset=h===8?q:h===7&&q?1:h>=4?0:q===2?1:q
 act(h===7&&q?(t?'重錄後段':'錄製後段'):t?'重錄腳步':'錄製殘影',{writing:i,tapes:0,sounding:0,pawl:reset})
 if(h===8&&id==='eye')act('轉動中銷',{pawl:1-q,sounding:0},'wheel')
 if(h===7&&q)act('收回前段',{sounding:0,pawl:0,tapes:0})
 if(h===2&&id==='part'&&q!==2)act('轉動岔橋',{pawl:1-q,sounding:0},'wheel')
 if(h===3&&id==='beam'&&q===1&&ghost==='cove'&&from==='sill')act('撥開擋桿',{pawl:2},'slide')
 if(h===3&&id==='stall')act(q?'放下橫梁':'托起橫梁',{pawl:q?0:1},'screw')
 if(h===5&&q===1&&id==='tooth')act('鎖住逆齒',{pawl:2},'screw')
 if(h===5&&q===2&&id==='axis')act('翻橋',end,'hinge')
 if(h===6&&id==='weight'&&ghost!=='weight')
  act(q?'扣上止輪':'鬆開止輪',{pawl:1-q},'screw')
 if(!t)return
 if(h===8){
  const shifted=q!==Math.floor(t/100)
  let target=shifted?({westPin:'eastPin',eastPin:'westPin'})[to]||to:to
  if(id==='eye'&&from==='blade')target='eye'
  const linked=id==='blade'&&from==='blade'&&to==='westPin'&&q&&shifted
  if(ghost)act('收回殘影',{sounding:0})
  else act('回放殘影',linked?{sounding:4,pawl:2,pinRight:1,pinMiddle:0}:{sounding:slot(h,target)},'slide')
  return
 }
 if(h===7){
  if(ghost){act('收回殘影',{sounding:0,pawl:reset});return}
  // Only a walk off the carriage to the first pin keeps the weight
  // on the front line. Its contact stays pressed while recording again.
  if(!q&&from==='raft'&&to==='relay')
   act('回放殘影',{pawl:1,tapes:0},'slide')
  else if(q&&from==='peg'&&to==='shoe'&&id!=='shoe')
   act('回放後段',{sounding:slot(h,to),pawl:2},'slide')
  else act(q?'回放後段':'回放殘影',{sounding:slot(h,to)})
  return
 }
 // The traveller must release the brake before the shadow loads it.
 // Only a rider already on the carriage can descend with the counterweight.
 if(h===6){
  if(ghost)act('收回殘影',{sounding:0})
  else if(q&&id==='raft'&&from==='brake'&&to==='weight')
   act('回放殘影',{sounding:slot(h,to),pawl:2},'lift')
  else act('回放殘影',{sounding:slot(h,to)})
  return
 }
 const stop=destination(s)
 const change={sounding:slot(h,stop)}
 if(h===2&&q===1&&id==='turn'&&to==='inlet')change.pawl=2
 if(h===4&&from==='catcher'&&['low','high'].includes(to)){
  if(!q&&id===to)change.pawl=1
  if(q===1&&id===(to==='low'?'high':'low'))change.pawl=2
 }
 // A body at the pivot sends the approaching shadow down the other
 // branch. Simply recording the tooth directly never turns the diverter.
 if(h===5&&!q&&id==='axis'&&to===id&&from!=='tooth'){
  change.sounding=slot(h,'tooth');change.pawl=1
 }
 if((!ghost||change.pawl)&&!(h===5&&q))act('回放殘影',change,change.pawl?'slide':'switch')
 if(ghost)act('收回殘影',{sounding:0,pawl:h>=4?0:q===2?1:q})
 if(h===2&&q===2&&ghost==='sill'&&to==='inlet'&&id==='sill')act('扳動遠閘',end,'slide')
}
