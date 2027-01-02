import {currentCourt} from './xuanshi.js'
import {modelScale,zones,names,regions,options,area,path,demands,sidePath} from './instrument.js'
import {goal,directions,tools,relationships,upName,intro,localModel,compactHUD,atLanding,focusCue,skylightReason,narrowHUD,workingPuzzle} from './navigation.js'
import {drawCourt,txt,ring,box,line,poly,symbol,card,head,face,vec,ribbon,pt,ice,gold,cream,amber,ink,dim,glyph} from './chart.js'
import {readout,sunDial} from './workshopView.js'
import {wheels,opening} from './guide.js'
import {cam,v,clamp} from './world.js'

const {min,max,round,sin,cos,PI}=Math
const cut=(text,n)=>text.length>n?text.slice(0,n-1)+'…':text
// A compass bearing in the same tangent plane as the stick. Projecting a
// screen-space ray here would invert it when the exit goes behind the camera.
export function bearing(g,id){
 const route=path(g.edges,g.at,id)
 if(!route)return null
 let next=route[1]||route[0]
 const point=i=>v(...vec(g.p[i])),center=point(g.at),dest=point(next)
 // On the incoming lane, reach the junction before pointing around a bend.
 if(center.distanceTo(g.pos)>2.6&&center.distanceTo(g.pos)+dest.distanceTo(g.pos)>center.distanceTo(dest)+.35)next=g.at
 const local=point(next).sub(g.pos).applyQuaternion(g.frame().invert()).applyAxisAngle(v(0,1,0),g.s.small?0:-g.cy)
 const d=Math.hypot(local.x,local.z)
 return {next,x:local.x/(d||1),y:local.z/(d||1),arrived:next===id&&d*d<=(g.ground?.[id]?.rr??2.6**2)+1e-6}
}
// Keep both quarter-turn scales fixed. A hollow dot marks the previous stop.
function wheelPanel(x,y,width,s,change,id,drag){
 const {boat,bucket,coupling}=wheels(s),mid=x+width/2
 let svg=box(x,y,width,56,9,ink,.94,drag?gold:ice,.54)
 function scale(cx,key,color){
  const dot=i=>[cx+15*sin(i*PI/2),y+28+15*cos(i*PI/2)]
  svg+=ring(cx,y+28,17,dim,1)
  for(let j=0;j<24;j++){
   const a=j*PI/12
   svg+=line([cx+18*sin(a),y+28+18*cos(a)],[cx+20*sin(a),y+28+20*cos(a)],j%6?dim:color,1)
  }
  svg+=line([cx,y+28],dot(s[key]),color,2)
  for(let i=0;i<4;i++)svg+=ring(...dot(i),1.6,dim,1,dim)
  const delta=change?.delta?.[key]
  if(delta)svg+=ring(...dot(s[key]-delta),4,color,1.7,ink)
  svg+=ring(...dot(s[key]),5,cream,1.2,color)
 }
 scale(x+26,'orbit',gold)
 scale(x+width-26,'wheel',ice)
 svg+=txt(x+51,y+20,'月舟 '+boat,13,gold,'start')
 svg+=txt(x+width-51,y+20,'水斗 '+bucket,13,ice,'end')
 if(s.gear)svg+=line([mid-14,y+15],[mid+14,y+15],gold,2,'2 5')
 const status=s.water===1?'滿斗過重，不能過頂':s.water===2?'已供水':s.orbit===1&&s.flip&&!s.wheel?'月舟已接水斗輪':'東側正面接底部'
 const action=drag?'放開確認 · 移出取消':['n','u'].includes(id)?'↔ 拖動星盤':['l','d'].includes(id)?'輕點切換':''
 const detail=drag?action:status+(action?'  '+action:'')
 return svg+txt(mid,y+42,coupling+'  '+detail,min(13,(width-92)/(coupling.length+detail.length-(drag?1:action?2:0)+1)),cream)
}
function seal([x,y]){
 return ring(x,y,11,ice,1.5,ink)+ring(x,y,6,ice,1)+ring(x,y,2,ice,1,ice)
}
function drive(A,B,gap,reduced,t){
 const at=f=>[A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f]
 const color=gap?dim:ice
 let svg='<g data-drive="mill" data-linked="'+(!gap)+'">'
 svg+=line(A,at(.43),color,2,'3 6')+line(at(.57),B,color,2,'3 6')
 if(gap){
  const [x,y]=at(.5)
  svg+=ring(x,y,10,amber,1,ink)+line([x-5,y-5],[x+5,y+5],amber,2)+line([x+5,y-5],[x-5,y+5],amber,2)
 }else svg+=line(at(.43),at(.57),ice,2,'3 6')+ring(...at(reduced?.5:(t*.64)%1),5,cream,1.7,ice)
 return svg+seal(A)+seal(B)+'</g>'
}
export function dial(g,W,H,mobile,status,caption,actions,labels,press,margin=[0,0,0,0],blocked=false,resting=false){
 const simple=compactHUD(g)
 const low=H<510,p=narrowHUD(W,H),m=g.prefs.mode,ob=goal(g),watch=g.observe,pr=g.preview
 const left=max(p?14:low?16:28,margin[3]+6),right=W-max(p?11:low?16:28,margin[1]+6)
 const y=max(low?7:p?16:22,margin[0]+5),bottom=H-max(p?23:low?12:simple?15:23,margin[2]+5)
 const boxes=[],z=g.s.final?5:zones[g.at],at=g.at
 const safe=(k,x,y,w,h)=>boxes.push([k,round(x),round(y),round(w),round(h)])
 const put=([x,y,z])=>{
  const d=v(x,y,z)
  if(g.s.small)d.sub(g.pos).multiplyScalar(modelScale).add(g.pilot.root.position)
  d.project(cam)
  return [(1+d.x)*W/2,(1-d.y)*H/2,d.z]
 }
 const loc=(id,h=.21)=>put(face(g.p[id],0,h,0))
 const visible=([x,y,d])=>Math.abs(d)<1&&x>=-100&&x<W+100&&y>0&&y<H
 const guided=g.prefs.track&&m!==2,leg=guided&&!g.anim&&!g.ending?directions(g):null
 const near=(!simple&&ob.stage!==5)||atLanding(g)
 const focused=near&&workingPuzzle(g)&&!g.survey&&!watch
 // Explicit blocking reasons replace the ordinary cue. Keep instructions
 // following the first sentence for the optional detailed view.
 const cue=simple?(blocked&&caption?{kind:'blocked',label:caption.split('。')[0]}:focusCue(g,leg,near)):null
 const reading=z===6&&near&&!watch&&!g.survey&&!pr?status:''
 const extraReading=reading&&reading!==cue?.label
 const aim=leg&&!watch&&(!cue||cue.kind==='walk')?bearing(g,cue?.target||leg.target):null
 const inspectMill=watch&&(['e','door'].includes(g.inspect||at)||(g.inspect||at)==='i'&&(!g.s.study||g.s.gate))
 const millGap=inspectMill&&skylightReason(g.s,'i','door')
 const showWheels=near&&guided&&!ob.stage&&!watch&&!g.survey&&!g.anim&&!g.ending&&['n','l','u','p','j','d'].includes(at)
 const rack=currentCourt(g.s)?.id===at&&atLanding(g)&&!g.anim&&!g.survey&&!watch
 const courtPuzzle=rack&&['fork','wing','well','wick'].includes(at)&&actions.some(a=>a.index!=null)
 const rackWidth=low?min(326,Math.max(218,W*.5-left-42)):min(326,right-left)
 const instrument=rack?drawCourt(pr?.landing||g.s,left,y+(low?99:106),rackWidth,low,!!pr?.landing):
  near&&(!simple||guided||at==='room'&&!g.s.small||at==='o'&&g.s.sun)&&g.s.study&&!g.anim&&!g.ending&&!g.survey&&!watch&&readout(pr?.next||g.s,g.prefs.reduce&&at==='c'&&g.s.claw?'o':at,left,y+(low?99:106),min(320,right-left),g.city.workshop.observatory,!!pr?.next)
 const align=z!==6&&!!g.s.link&&!g.s.final&&!g.anim&&!g.ending
 const recent=!focused&&(g.result?.id!=='c'||at==='c')&&(!simple||near&&g.result?.id===at)&&!pr&&!watch&&!g.anim&&!g.ending&&g.result&&g.time-g.result.started<7?g.result:null
 const reach=area(g.edges,g.at)
 const V=put(vec(g.pos)),reduced=g.prefs.reduce
 const t=reduced?0:g.time,beat=round((sin(t*3.3)+1)*2)/4
 const trail=(a,b,c,w,outline=false)=>line(a,b,ink,w+3,'',.42)+line(a,b,c,w,'',.78)+line(a,b,cream,outline?2:1.7,'3 14',1,reduced?'':'class="trail"')
 const loop=(id,r,c,h=.21)=>{
  let points=[]
  for(let j=0;j<25;j++)points.push(put(face(g.p[id],r*cos(j*PI/12),h,r*sin(j*PI/12))))
  if(!points.every(p=>Math.abs(p[2])<1))return ''
  return '<polyline points="'+points.map(pt).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="2.2" opacity=".95"/>'
 }
 let o='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'"><defs><linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#041321" stop-opacity=".92"/><stop offset=".64" stop-color="#061522" stop-opacity=".57"/><stop offset="1" stop-color="#08131e" stop-opacity="0"/></linearGradient></defs>'
 // Four actions must leave the rear exit visible beside the joystick.
 let count=actions.length,bar=p?min(W-128,270):mobile?min(right-left-198,simple&&count>=4?452:520):min(W-240,670)
 let rows=p&&count>=3?2:1,cols=Math.ceil(count/rows)||1
 const single=p&&count===1?clamp(actions[0].label.length*15+20,126,192):192
 let width=min(count===1?single:count>=3?135:161,Math.floor((bar-(cols-1)*7)/cols)),height=p?47:low?44:52
 let start=mobile?right-(width+7)*cols+7:W*.5-((width+7)*cols-7)*.5
 function drawActions(){
 for(let [j,a] of actions.entries()){
  let x=start+(width+7)*(j%cols),Y=bottom-(rows-Math.floor(j/cols))*(height+6)+6
  let active=press===j,bright=guided&&!focused&&!a.blocked&&a.index!==undefined&&a.index===ob.index&&!g.route.length
  if(!bright&&!a.blocked&&!a.quiet&&!intro(g)&&actions.filter(a=>!a.blocked).length===1)bright=true
  if(at==='t'&&g.s.lift===2&&ob.id==='g')bright=false
  let c=bright?ink:a.blocked?'#b7c3ca':cream
  o+='<g data-primary="'+bright+'">'
  o+=box(x,Y,width,height,12,bright?gold:active?'#296376':ink,.95,a.blocked?dim:gold,a.blocked?.2:.54)
  if(bright)o+=symbol(x+10,Y+10,ink,4)
  if(a.blocked)o+=ring(x+10,Y+10,5,dim,1.4)+line([x+7,Y+13],[x+13,Y+7],dim,1.6)
  if(active)o+=box(x+3,Y+3,width-6,height-6,9,'none',0,bright?ink:ice,1)
  let extra=a.key&&!mobile?16:0
  if(extra){o+=ring(x+23,Y+height/2,13,bright?ink:gold,1)+txt(x+23,Y+height/2+5,a.key,15,c)}
  const X=x+width/2+extra
  o+=txt(X,Y+height/2+6,a.label,min(p||low?15:17,Math.floor((width-extra*2-5)/a.label.length)),c)
  o+='</g>'
  safe('act'+j,x,Y,width,height)
 }
 }
 if(g.mapTarget&&!pr&&!g.anim&&!g.ending){
  const next=path(g.edges,at,g.mapTarget)?.[1]
  if(next){
   const start=v(...vec(g.p[at])),dir=v(...vec(g.p[next])).sub(start).normalize()
   start.add(v(0,.3,0).applyQuaternion(g.frame()))
   const A=put(start.clone().addScaledVector(dir,2.8).toArray())
   const B=put(start.clone().addScaledVector(dir,7).toArray())
   let point=B
   o+='<g data-map-direction="'+g.mapTarget+'">'
   if(Math.abs(A[2])<1&&Math.abs(B[2])<1){
    const tip=[clamp(B[0],left+10,right-10),clamp(B[1],y+158,bottom-110)]
    o+=line(A,tip,ink,7,'',.92)+line(A,tip,ice,3)+head(A,tip,ice,13)
   }else{
    const route=bearing(g,next)
    const mark=route.x<-.16?'‹':route.x>.16?'›':'↓'
    point=[W/2+route.x*(W/2-45),clamp(V[1]+route.y*74,y+176,bottom-135)]
    o+=txt(point[0],point[1]+15,mark,23,ice)
   }
   o+=card(clamp(point[0],left+44,right-44),clamp(point[1]-20,y+150,bottom-136),names[g.mapTarget],ice,14)+'</g>'
  }
 }
 if(resting){
  const x=right-22,Y=y+21
  if(courtPuzzle){
   const cx=x-48
   o+=drawCourt(g.s,left,y+44,right-left,low,false,45)
   o+=txt(left+12,y+26,names[at],16,gold,'start')
   o+=ring(cx,Y,21,'#9aa6a7',1.1,ink,.92)+txt(cx,Y+8,'?',24,cream)
   safe('help',cx-22,Y-22,44,44)
  }
  if(z===6){
   const width=right-left
   o+=box(left,y-1,width,44,10,ink,.94,gold,.54)
   o+=txt(left+12,y+16,names[at],13,gold,'start')
   o+=txt(left+12,y+35,status,min(15,Math.floor((width-60)/status.length)),cream,'start')
  }
  o+=ring(x,Y,21,'#9aa6a7',1.1,ink,.92)
  for(const dx of [-4,4])o+=line([x+dx,Y-7],[x+dx,Y+7],cream,2.5)
  safe('pause',x-22,Y-22,44,44)
  drawActions()
  return {svg:o+'</svg>',boxes}
 }
 const top=put(vec(g.pos,...v(0,2.18,0).applyQuaternion(g.frame()).toArray()))
 const avoid=clamp(Math.hypot(top[0]-V[0],top[1]-V[1]),22,H*.25)
 o+='<defs><mask id="traveller"><rect width="100%" height="100%" fill="#fff"/><ellipse cx="'+V[0]+'" cy="'+(V[1]-avoid*.5)+'" rx="'+(avoid*.43)+'" ry="'+(avoid*.71)+'" fill="black"/></mask></defs><g mask="url(#traveller)">'
 const exits=g.edges.filter(([a,b])=>a===at||b===at)
 if(!g.anim&&!g.ending){
  if(g.survey&&!pr&&!watch){
   // Draw just the immediate connections, never a route to the objective.
   o+=box(0,0,W,H,0,ink,.22)
   const from=loc(at)
   for(const [i,j] of exits){
    const id=i===at?j:i,to=loc(id)
    if(Math.abs(to[2])<1&&Math.abs(from[2])<1){
     o+=line(from,to,ink,7,'',.62)+line(from,to,gold,3.5)
     o+=loop(id,2.67,gold)
    }
   }
   for(const [i,j] of localModel(g,0).gaps){
    if(i!==at&&j!==at)continue
    const to=loc(i===at?j:i),dx=to[0]-from[0],dy=to[1]-from[1],d=Math.hypot(dx,dy)
    if(Math.abs(to[2])>=1||!visible(from)||d<40)continue
    const mark=(r,k=0)=>[from[0]+(dx*r-dy*k)/d,from[1]+(dy*r+dx*k)/d]
    const end=min(56,d*.5),color='#ff9382'
    o+=line(mark(10),mark(end),ink,5,'',.74)+line(mark(10),mark(end),color,3,'4 5')
    o+=line(mark(end,-6),mark(end,6),ink,5)+line(mark(end,-6),mark(end,6),color,3)
   }
   o+=loop(at,2.72,ice)
  }
  if(watch){
   for(let [i,j] of g.edges)if(reach.has(i)&&visible(loc(i))&&visible(loc(j)))o+=trail(loc(i),loc(j),gold,5)
   if(inspectMill){
    // A pair of ripple seals and a travelling pulse, distinct from a gold
    // walking line. Show the break even without colour or animation.
    const A=loc('e',.65),B=loc('door',.65)
    if(visible(A)&&visible(B))o+=drive(A,B,millGap,reduced,t)
    else if(visible(A))o+=seal(A)
    else if(visible(B))o+=seal(B)
   }else if(!g.s.small)for(let [a,b,,active] of relationships(g))if(visible(loc(a))&&visible(loc(b))&&(reach.has(a)||reach.has(b)))o+=ribbon(loc(a),loc(b),active?ice:dim,active,!reduced)
   for(let i of reach){
    const av=options(g.s,i)
    if(!visible(loc(i)))continue
    let c=av.length?av.some(x=>x.next)?ice:dim:gold
    o+=loop(i,2.72,c)
    if(av.length&&i!==g.at){let d=loc(i,.82);o+=symbol(d[0],d[1],c,7)}
   }
  }
  if(!g.s.small&&!pr&&aim&&!aim.arrived)o+=loop(aim.next,2+beat*.28,at==='w'&&aim.next==='c'?ice:gold)
  // A paired diamond identifies a usable dock among the brass wheels.
  // Only mark a platform when it is physically connected to the boat.
  if(!simple&&showWheels&&at==='n'&&!pr){
   for(const [a,b] of exits){
    const dock=a===at?b:a
    if(!options(g.s,dock).some(action=>action.next))continue
    const point=loc(dock,.5)
    if(visible(point))o+=symbol(point[0],point[1],ice,9)+symbol(point[0],point[1],ink,4)
   }
  }
  if(at==='w'&&aim&&intro(g)&&!pr&&!g.survey&&!watch){
   const id=g.s.claw?'o':'c',c=g.s.claw?gold:ice
   const origin=loc(at),p=loc(id)
   if(visible(origin)&&aim.next===id){
    // Use the compass vector when the actual exit is behind the camera.
    const dx=p[0]-origin[0],dy=p[1]-origin[1],d=Math.hypot(dx,dy)
    const [ux,uy]=Math.abs(p[2])<1&&d>64?[dx/d,dy/d]:[aim.x,aim.y]
    const mark=r=>[origin[0]+ux*r,origin[1]+uy*r]
    const a=mark(28),b=mark(low?54:76)
    if(b[1]<H-(low?108:150)&&b[1]>y+110)
     o+='<g data-exit="'+id+'">'+line(a,b,ink,6)+line(a,b,c,2.6)+head(a,b,c,11)+'</g>'
   }
  }
  const change=pr&&!pr.blocked?pr:recent
  if(change&&!g.s.small){
   const point=(i,old=false)=>put(face((old?change.old:change.p)[i],0,.24,0))
   const link=(a,b,c,w,dash='')=>{
    if(Math.abs(a[2])>=1||Math.abs(b[2])>=1)return ''
    return line(a,b,ink,w+2,dash,.64)+line(a,b,c,w,dash)
   }
   if(recent&&change.id!=='c'){
    for(const i of recent.affected)if(i!=='pin')o+=loop(i,2.54+.19*beat,ice)
    for(const [i,j] of recent.removed)if(j!=='pin')o+=link(point(i,true),point(j,true),'#ff917f',3,'6 7')
    for(const [i,j] of recent.added)o+=link(point(i),point(j),ice,4+beat)
   }
   // The hook has a physical chain and a close-up. Its abstract
   // dependencies (c → o → b) belong on the map, not over the controls.
   if(change.id!=='c')for(const [n,[i,j]] of change.links.entries()){
    if(recent&&!reduced&&g.time-recent.started<n*.62)continue
    const a=point(i),b=point(j)
    o+=link(a,b,gold,3,'1 8')
    for(const d of [a,b])if(visible(d))o+=symbol(d[0],d[1],gold,7)
   }
  }
  o+='</g><g>'
  if(pr){
   if(!pr.blocked&&!g.s.small){
    for(let i of pr.affected){
     if(i==='pin')continue
     const u=put(vec(pr.p[i])),f=put(vec(g.p[i]))
     if(!visible(u))continue
     let ghost=Array.from({length:12},(_,j)=>put(face(pr.p[i],cos(j*PI/6)*2.87,.27,sin(j*PI/6)*2.87)))
     if(ghost.every(p=>Math.abs(p[2])<1))o+=poly(ghost,'#49d9df',ice,2.6,.55)
     if(visible(f)&&Math.hypot(u[0]-f[0],u[1]-f[1])>12){
      let points=pr.track.map(a=>put(vec(a[i]))).filter(visible)
      if(points.length>2)o+='<polyline points="'+points.map(pt).join(' ')+'" stroke="'+ice+'" stroke-width="2.2" stroke-dasharray="6 5" fill="none"/>'+head(points.at(-2),points.at(-1),ice,12)
     }
    }
    for(let [a,b] of pr.removed)if(visible(loc(a))&&visible(loc(b)))o+=line(loc(a),loc(b),'#fd8674',4,'6 7')
    for(let [a,b] of pr.added){
     if(b==='pin')continue
     let u=put(vec(pr.p[a])),d=put(vec(pr.p[b]))
     if(Math.abs(u[2])<1&&Math.abs(d[2])<1)o+=trail(u,d,ice,5)
    }
    let center=put(vec(pr.p[at])),tip=put(face(pr.p[at],0,2.6,0))
    if(visible(center)){
     o+=line(center,tip,ice,3)+head(center,tip,ice,11)
     const x=center[0],y=center[1],d=Math.sign(pr.delta.roll||pr.delta.house||pr.delta.wheel||pr.delta.orbit||1)
     if(['hinge','orbit','house','wheel','screw','vault','final'].includes(pr.kind)){
      let a=Array.from({length:18},(_,j)=>[x+48*cos(-2.3+j*.19*d),y+36*sin(-2.3+j*.19*d)])
      o+='<polyline points="'+a.map(pt).join(' ')+'" stroke="'+gold+'" stroke-width="2" fill="none"/>'+head(a[14],a[17],gold,10)
     }
    }
   }
  }
 }
 o+='</g>'
 if(at==='wedgeSill'&&!pr&&!g.anim&&g.result?.id===at&&g.time-g.result.started<2.6){
  for(const [i,p] of g.city.wedgeGate.witnessPoints().entries()){
   const point=put(p.toArray())
   if(!visible(point))continue
   const [x,y]=point
   o+='<g data-wedge-outline="'+i+'">'
   o+=i?ring(x,y,7,ink,3)+ring(x,y,7,ice,1.7):
    box(x-8,y-4,16,8,2,'none',0,ink,1)+box(x-7,y-3,14,6,2,'none',0,ice,1)
   o+='</g>'
  }
 }
 if(g.survey&&!pr&&!watch&&!g.anim&&!g.ending)o+=ring(V[0],V[1],15,ink,4)+ring(V[0],V[1],15,ice,2)
 o+=box(0,0,W,low?121:p?127:184,0,'url(#haze)')
 const clock=g.s.water===2&&(sidePath.includes(at)||at==='y')
 const buttons=p?['map']:['undo','overview','map'],gap=p?48:53
 if(!simple||clock||courtPuzzle)buttons.push('help')
 else safe('help',-120,-80,44,44)
 buttons.push('pause')
 const edge=right-(buttons.length-1)*gap-44
 const title=regions[z]+'  ·  '+names[at]
 const fs=min(low?16:p?17:21,Math.floor((edge-left-4)/title.length))
 o+=line([left,y+26],[left+min(edge-left-9,title.length*fs+12),y+26],gold,.9,'',.66)
 o+=txt(left,y+18,title,fs,cream,'start',true)
 // World Y distinguishes stacked floors even on a vertical or inverted wall.
 const level=round(g.pos.y)
 const sub=g.anim?(g.anim.kind==='hinge'?'重力旋轉中':'機關運轉中'):upName(g.p[at].r)+(watch?'  /  觀察中':g.survey?' · 高度 '+level+' 公尺 · '+exits.length+' 個出口':g.persisted===false?'  /  暫存於本頁':g.time-g.savedAt<1.86?'  /  已存檔':'')
 o+=txt(left,y+40,sub,14,watch?ice:gold,'start')
 safe('chapter',left-3,y-2,min(edge-left-4,259),46)
 const icons={pause:'M12 9V23M20 9V23',help:'M16 23v1 M11 12a5 5 0 1 1 8 4l-3 2v1 M4 16a12 12 0 1 1 24 0a12 12 0 1 1 -24 0'}
 for(let [j,k] of buttons.entries()){
  let x=edge+22+gap*j,Y=y+21,active=k==='map'||g.survey&&k==='overview'
  o+=ring(x,Y,21,active?gold:'#9aa6a7',1.1,active?'#254351':ink,.92)
  if(k==='map'||k==='overview'||k==='undo')o+=glyph(k,x,Y,active?gold:k==='undo'&&!g.stack.length?dim:cream)
  else o+='<path transform="translate('+(x-16)+' '+(Y-16)+')" d="'+icons[k]+'" fill="none" stroke="'+(k==='undo'&&!g.stack.length?dim:cream)+'" stroke-width="'+(k==='pause'?2.5:1.75)+'" stroke-linejoin="round" stroke-linecap="round"/>'
  safe(k,x-22,Y-22,44,44)
 }
 if(p)for(let key of ['undo','overview'])safe(key,-120,-80,44,44)
 if(!g.anim&&!g.ending){
  const cueLength=Math.max(cue?.label.length||0,reading.length)
  const cueWidth=p&&cue&&!inspectMill?clamp(112+cueLength*16,216,326):340
  const cy=y+50,cardHeight=low||p?45:51,h=cardHeight+(extraReading?20:0),bw=68,w=simple?min(cueWidth,right-left-(!p&&recent?99:0)):min(p?310:326,right-left-bw-6-(!p&&recent?98:0))
  let content=guided?ob.title:'查看任務',size=min(low||p?15:17,Math.floor((w-48)/content.length))
  const concise=guided&&!ob.stage&&leg&&!g.survey
  const name=ob.stage?'新手任務 '+ob.stage+' / 7':g.rehearsal&&g.s.duet&&!g.memories.includes('duet')?'雙弦合鳴':showWheels?'長期目標':'目前任務'
  const info=!guided?'旅人手記':!ob.stage&&leg?leg.cue:
   (!aim?name+' · 尚未接通':name+(aim.arrived?' · 已抵達':' · '+names[aim.next]))
  const tint=cue?.kind==='blocked'?amber:cue?.kind==='use'?ice:gold
  o+='<g data-focus="'+(cue?.kind||'detail')+'">'
  o+=box(left,cy,w,h,9,ink,.94,tint,.64)
  o+=line([left+9,cy+1],[left+35,cy+1],tint,2.4)
  const x=left+22,Y=cy+cardHeight/2
  if(inspectMill){
   // The camera may not fit both stations. Keep the pair inside the
   // existing card even when a station is off screen or motion is reduced.
   o+=txt(left+9,Y+5,'水車',14,ice,'start')+txt(left+w-15,Y+5,'天窗',14,ice,'end')
   o+=drive([left+56,Y],[left+w-61,Y],millGap,reduced,t)
  }else{
   o+=ring(x,Y,14,tint,1)+ring(x,Y,17,tint,.65,'none',.48)
   if(aim&&!aim.arrived)o+=line([x-3,Y],[x+3,Y],gold,1.5)
   if(aim&&!aim.arrived){
    const a=[x-aim.x*8,Y-aim.y*8],b=[x+aim.x*10,Y+aim.y*10]
    o+=line(a,b,gold,2.4)+head(a,b,gold,10)
   }else if(cue?.kind==='blocked')o+=line([x-6,Y],[x+6,Y],amber,3)
   else o+=symbol(x,Y,aim?ice:tint,7)
   if(cue){
    const limit=Math.max(7,Math.floor((w-108)/14))
    const label=cut(cue.label,limit*2)
    if(reading===cue.label)o+=txt(left+45,Y+5,reading,min(16,Math.floor((w-108)/reading.length)),cream,'start')
    else if(label.length<=limit)o+=txt(left+45,Y+5,label,min(16,Math.floor((w-108)/label.length)),cream,'start')
    else{
     let split=Math.ceil(label.length/2)
     while(split<limit&&'，。！？、」） ·'.includes(label[split]))split++
     o+=txt(left+45,Y-3,label.slice(0,split),14,cream,'start')+txt(left+45,Y+14,label.slice(split),14,cream,'start')
    }
    o+=line([left+w-57,Y-10],[left+w-57,Y+10],dim,1)
    o+=txt(left+w-28,Y+5,'手記 ›',14,tint)
   }else if(concise){
    const label=leg.next||showWheels?info:content
    o+=txt(left+46,Y+5,label,min(16,Math.floor((w-59)/label.length)),cream,'start')+txt(left+w-12,Y+5,'›',17,gold)
   }else o+=txt(left+44,cy+(low?16:19),info,min(13,Math.floor((w-48)/info.length)),ice,'start')+txt(left+44,cy+cardHeight-7,content,size,cream,'start')
  }
  if(extraReading)o+=txt(left+14,cy+h-8,reading,min(15,Math.floor((w-28)/reading.length)),ice,'start')
  o+='</g>'
  safe('track',left,cy,w,h)
  const bx=left+w+6
  if(simple)safe('guidebook',-140,-80,44,44)
  else{
   o+=box(bx,cy,bw,h,12,ink,.92,ice,.45)+glyph('journal',bx+17,Y,ice,20)+txt(bx+44,Y+5,'圖鑑',15,cream)
   safe('guidebook',bx,cy,bw,h)
  }
  if(align){
   const n=demands(g.s).filter(([,on])=>on).length
   const ax=left,ay=cy+h+5+(instrument?63:0)
   o+=box(ax,ay,144,44,12,ink,.96,gold,.68)+txt(ax+72,ay+27,'✦ 合軸 '+n+' / 6  ›',16,gold)
   safe('align',ax,ay,144,44)
  }
  if(instrument){
   o+=instrument
   if(at==='room'&&!g.s.small&&!g.route.length&&!g.pending&&!pr)
    safe('wheelPad',left,y+(low?99:106),50,58)
  }else if(showWheels){
   const top=cy+h+5+(align?48:0),width=min(326,right-left)
   o+=wheelPanel(left,top,width,pr?.next||g.s,pr||recent,at,!!g.dialDrag)
   if(['n','u','l','d'].includes(at)&&!g.route.length)safe('wheelPad',left,top,width,56)
  }else if(!reading&&!simple&&!inspectMill&&!align&&!low&&!pr&&(watch||!ob.stage&&m!==2&&(zones[at]>0||m===0))){
   const info=watch?(tools[g.inspect||at]||'金線可走，青菱可操作，灰線尚未接通。'):status.split('\n')[0]
   o+=txt(left,y+122,cut(info,Math.floor((right-left)/14)),14,watch?ice:cream,'start')
  }
 }else for(const id of ['track','guidebook'])safe(id,-140,-80,44,44)
 let obsX=mobile&&!p?left+115:mobile?right-76:left,obsY=mobile&&p?bottom-rows*(height+7)-47:bottom-45
 // On a short portrait screen a two-row dock leaves no room below the
 // traveller. Show the wheel result immediately under the scales instead.
 const underScales=showWheels&&p&&H<690&&count>=3
 const capY=underScales?y+210+(align?48:0):bottom-(p?rows*(height+7)+78:low?75:87)
 if(!g.anim&&!g.ending){
  o+=box(obsX,obsY,76,45,22,watch?'#185965':ink,.9,ice,.8)+ring(obsX+19,obsY+21,7,ice,1.45)+ring(obsX+19,obsY+21,2,'none',0,ice)+txt(obsX+49,obsY+27,'觀察',14,ice)
  safe('observe',obsX,obsY,76,45)
 }else safe('observe',-120,-120,76,45)
 if(recent){
  const x=p?obsX-99:min(left+406,right-92),Y=p?obsY:y+50,h=p||low?45:51
  o+=box(x,Y,92,h,12,'#103848',.96,ice,.72)+txt(x+46,Y+h/2+5,'查看變化 ›',15,ice)
  safe('change',x,Y,92,h)
 }else safe('change',-140,-80,92,45)
 let text=pr?pr.blocked||'預演 · '+pr.note+'　／　'+upName(pr.p[at].r):watch&&g.inspect?names[g.inspect]+' · '+(tools[g.inspect]||'這裡是通行平台。'):g.offer?'需要一點方向嗎？':focused&&!blocked?'':caption
 if(!text&&!watch&&!g.survey&&!g.anim&&!g.route.length&&!rack&&guided&&intro(g))text=ob.stage===1?(mobile?'推左下搖桿走路，拖曳空白處轉頭。':'用方向鍵走路，拖曳畫面轉頭。')+(low?'':'沿金線走到大圓環下。'):ob.note
 if(!rack&&!simple&&!text&&!watch&&!g.survey&&!g.anim&&!g.route.length&&guided&&ob.note&&m===0)text=ob.note
 if(simple&&blocked)text=''
 if(inspectMill)text=millGap||'水車轉動，天窗前的橋已接上'

 const beside=low&&!p&&showWheels&&(H<380||align)&&!g.offer
 // The scales already show coupling. Keep both destinations in a narrow caption.
 if(beside&&recent?.id==='n'&&text===recent.note)text=text.slice(text.indexOf('。')+1)
 if(!caption&&!g.survey&&!g.route.length&&!g.count&&!g.s.roll&&!g.anim&&!watch&&!pr&&!g.offer&&!g.rehearsal&&['a','o'].includes(at)&&!g.visited.includes('w')){
  text=opening+(at==='a'&&guided?(mobile?'推左下搖桿走路。':'用方向鍵走路。'):'')
 }
 const captionFont=p||low?14:16
 const capacity=Math.max(12,Math.floor((beside?W/2-85:right-left-34)/captionFont))
 const captionLines=[]
 // Keep instructions intact at phone widths, including the final verb.
 for(let from=0;from<text.length;){
  let to=Math.min(text.length,from+capacity)
  if(to<text.length&&'，。！？、」）'.includes(text[to]))to--
  captionLines.push(text.slice(from,to))
  from=to
 }
 const captionHeight=37+Math.max(0,captionLines.length-1)*21
 let occupied=[[V[0],V[1]-27,p?41:45,58]]
 // Keep non-interactive portrait narration by the objective, off the return path.
 // Leave offers, previews and the short-screen wheel layout in their own slots.
 const noteTop=y+101+(extraReading?20:0)+(rack?128:instrument?68:showWheels?56:!simple?36:0)+(align?48:0)
 const above=p&&text&&!pr&&!watch&&!g.offer&&!underScales&&noteTop+captionHeight+12<Math.min(top[1],V[1])
 if(above)occupied.push([W/2,noteTop+captionHeight/2,W/2,captionHeight/2])
 for(let [id,x,Y,label,cls] of labels){
  if(inspectMill&&id!=='e'&&id!=='door'){safe('pin_'+id,-150,-70,68,44);continue}
  const isGoal=id===aim?.next,ghost=cls.includes('ghost'),here=cls.includes('here'),device=!!options(g.s,id).length
  const size=p?14:15,w=label.length*size+(device?37:21)
  const fork=at==='w'&&!g.s.final&&(id==='c'||id==='o')
  const c=ghost?dim:fork?(id==='o'?gold:ice):isGoal?gold:device?ice:cream
  x=clamp(x,left+w/2,right-w/2)
  let maxY=!above&&(text||watch)&&!underScales?capY-(beside?72:captionHeight+15):mobile&&p?obsY-28:bottom-height-33
  let valid=false
  const offsets=g.survey?[-w/2-59,w/2+59,0]:[0,-w-4,w+4]
  for(let dx of offsets)for(let shift of [0,-47,47,-94,94]){
   if(valid)break
   let a=x+dx,b=clamp(Y+shift,y+(low?117:144),maxY)
   if(instrument&&b<y+(rack?250:188)&&a-w/2<left+330)continue
   if(align&&b<y+178&&a-w/2<left+152)continue
   if(showWheels&&b<y+(align?48:0)+(underScales&&text?253:188)&&a-w/2<left+334)continue
   if(b<y+(low?116:135)||a-w/2<left||a+w/2>right||occupied.some(([u,v,r,t])=>Math.abs(u-a)<r+w/2+5&&Math.abs(v-b)<t+23))continue
   x=a;Y=b;valid=true
  }
  if(!valid||here||pr||recent?.id==='c'&&Y>capY-108){safe('pin_'+id,-150,-70,68,44);continue}
  occupied.push([x,Y,w/2,22])
  const a=loc(id)
  if(visible(a)&&Math.hypot(x-a[0],Y-a[1])<202){
   o+=line([x,Y],a,c,1.2,'',.86)+ring(a[0],a[1],4,c,1.5,ink)
  }
  o+=box(x-w/2,Y-16,w,32,14,ghost?'#10252f':ink,.86,c,.36)
  if(fork&&id==='o')o+=ring(x-w/2+11,Y,4,c,1.4)+ring(x-w/2+16,Y,4,c,1.4)
  else if(device)o+=symbol(x-w/2+13,Y,c,5)
  o+=txt(x+(device?7:0),Y+5,label,size,c)
  safe('pin_'+id,x-w/2,Y-22,w,44)
 }
 drawActions()
 if(g.anim){
  const {socket,rack,observatory}=g.city.workshop
  if(g.s.study&&at==='o'&&g.s.sun&&['miss','final'].includes(g.anim.kind)){
   const miss=g.anim.kind==='miss',t=g.anim.age
   if(miss||t<1.8){
    const fall=reduced?1:miss&&t>1.2?clamp((1.8-t)/.6):clamp(t/.72)**2
    o+=sunDial(g.s,left,y+50,min(320,right-left),fall)
   }
  }
  if(g.s.study&&!g.s.small&&((at==='room'&&['house','hinge'].includes(g.anim.kind))||
     (at==='bolt'&&g.anim.kind==='swing'))){
   o+=readout(g.s,'room',left,y+50,min(320,right-left),observatory,false,true)
  }
  if(g.at==='c'&&g.anim.next.claw&&rack.visible){
   const f=g.anim.fraction,[x,Y,z]=put(socket.toArray())
   if(f>.47&&f<.78&&Math.abs(z)<1&&x>49&&x<W-49&&Y>98&&Y<bottom-93){
    o+='<g data-socket="diamond">'+ring(x,Y,17,ice,2)+ring(x,Y,21,ink,1)+
     box(x-43,Y+26,86,26,11,ink,.94,ice,.7)+txt(x,Y+44,'菱形壓板',14,ice)+'</g>'
   }
  }
  let a=g.anim,title=a.kind==='duet'?'雙弦橋 · 下弦門與離合臺':a.duration===6.3?'鉸橋翻轉 · 牆面正在轉成地板':a.label
  if(currentCourt(g.s)?.id===at)title+='中 · 暫不接受連點'
  let w=max(174,title.length*15+32),Y=bottom-25
  o+=box(W/2-w/2,Y-20,w,40,18,ink,.89,gold)+txt(W/2,Y+5,title,15,gold)+line([W/2-w/2+14,Y+14],[W/2-w/2+14+(w-28)*a.fraction,Y+14],gold,2)
 }
 if(text&&!g.anim&&!g.ending){
  // In landscape leave the centre free for the character and keep
  // captions above the single row of controls.
  const cx=beside?W*.75+7:W/2
  const width=max(...captionLines.map(line=>line.length))*captionFont+29
  const baseline=above?noteTop+captionHeight-18:capY
  const top=baseline+18-captionHeight
  if(g.offer&&!pr&&!watch){
   let x=W/2-131
   o+=box(x,capY-23,262,46,18,ink,.96,gold)+txt(x+77,capY+5,text,15)+txt(x+180,capY+5,'看看',15,ice)+txt(x+236,capY+5,'略過',15,dim)
   safe('ask',x+149,capY-22,61,44);safe('skip',x+211,capY-22,48,44)
  }else{
   o+=box(cx-width/2,top,width,captionHeight,12,ink,.9,pr?ice:gold,.23)
   for(const [i,captionLine] of captionLines.entries())o+=txt(cx,top+24+i*21,captionLine,captionFont,pr?ice:cream)
  }
 }
 if(!g.offer||pr||watch){safe('ask',-160,-60,50,44);safe('skip',-160,-60,50,44)}
 return {svg:o+'</svg>',boxes}
}
