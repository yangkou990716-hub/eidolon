import {courtPanel} from './xuanshiView.js'
import {chartCount,wedgeMark} from './wedgeMap.js'
import {isWedge} from './wedge-zone-rules.js'
import {names,zones,regions,options,area,mod} from './instrument.js'
import {localModel,goal,directions,tools,upName,has,dist,relationships} from './navigation.js'
import {T,v,cam,clamp} from './world.js'

const tau=Math.PI*2,hp=tau/4,{sin,cos,abs,hypot,round}=Math
const gold='#f7ce83',ice='#76eae7',cream='#fff5dc',amber='#ffa445',dim='#879da9',ink='#091724'
const fmt=n=>Math.round(n*10)/10
const pt=a=>fmt(a[0])+','+fmt(a[1])
const undo=(s)=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const line=(a,b,c,w=1,dash='',alpha=1,extra='')=>'<path d="M'+pt(a)+' L'+pt(b)+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" fill="none" opacity="'+alpha+'" '+(dash?'stroke-dasharray="'+dash+'" ':'')+extra+'/>'
const poly=(points,fill,stroke='none',w=1,a=1)=>'<polygon points="'+points.map(pt).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" opacity="'+a+'" stroke-linejoin="round"/>'
const ring=(x,y,r,c,w=1,fill='none',a=1,d='')=>'<circle cx="'+fmt(x)+'" cy="'+fmt(y)+'" r="'+fmt(r)+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+fill+'" opacity="'+a+'" stroke-dasharray="'+d+'"/>'
const box=(x,y,w,h,r,c,a=1,stroke='none',sa=.4)=>'<rect x="'+fmt(x)+'" y="'+fmt(y)+'" width="'+fmt(w)+'" height="'+fmt(h)+'" rx="'+r+'" fill="'+c+'" fill-opacity="'+a+'" stroke="'+stroke+'" stroke-opacity="'+sa+'"/>'
const txt=(x,y,t,size=14,c=cream,align='middle',serif=false)=>'<text x="'+fmt(x)+'" y="'+fmt(y)+'" fill="'+c+'" font-size="'+size+'" text-anchor="'+align+'" font-family="'+(serif?'Noto Serif CJK TC, Songti TC, serif':'-apple-system, PingFang TC, Noto Sans CJK TC, Microsoft JhengHei, sans-serif')+'">'+undo(t)+'</text>'
const vec=(p,x=0,y=0,z=0)=>[p.x+x,p.y+y,p.z+z]
function head(a,b,c,r=6){
 let th=Math.atan2(b[1]-a[1],b[0]-a[0])
 return poly([b,...[-.46,.46].map(q=>[b[0]-r*cos(th+q),b[1]-r*sin(th+q)])],c)
}
function face(p,u,y,z){
 let r=p.r*hp
 return [p.x+cos(r)*u-sin(r)*y,p.y+sin(r)*u+cos(r)*y,p.z+z]
}
function symbol(x,y,c,r=7,solid=ink){
 return poly([[x,y-r],[x+r,y],[x,y+r],[x-r,y]],solid,c,1.7)
}
export const drawCourt=courtPanel({box,txt,ring,line,symbol,ink,cream,dim,gold,ice})
const card=(x,y,t,c=cream,size=14)=>box(x-(t.length*size+18)/2,y-14,t.length*size+18,28,8,ink,.87,c,.28)+txt(x,y+5,t,size,c)
const icons={
 me:'M12 2v5m0 10v5M2 12h5m10 0h5M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M11 12h2',
 obj:'M5 22V3l7 1 7-1v10l-7 1-7-1',
 floor:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 home:'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M16.5 7.5l-3 6-6 3 3-6z',
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6 3V5',
 pan:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',close:'M5 5l14 14M19 5L5 19',
 overview:'M2 12Q12-3 22 12Q12 27 2 12ZM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
 journal:'M5 3h14v18H5zM9 3v18m3-13h4m-4 4h4',
 prefs:'M3 7h4m5 0h9M7 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M3 17h9m5 0h4M12 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
 undo:'M4 10a9 9 0 1 1 1 7M4 4v6h6',
 sound:'M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8m3-11q6 7 0 14',
 timing:'M3 19V9m6 10V4m6 15v-6m6 6V7',
 transfer:'M12 15V2M7 7l5-5 5 5M4 13v8h16v-8',
 back:'M21 12H3m7-7-7 7 7 7'
}
export function glyph(id,x,y,color=gold,size=22){
 return '<path transform="translate('+fmt(x-size/2)+' '+fmt(y-size/2)+') scale('+size/24+')" d="'+icons[id]+'" stroke="'+color+'" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
}
const pulse=(on)=>on?'class="trail"':''
function ribbon(a,b,c,go=true,motion=true){
 let [x,y]=a,[u,w]=b
 const d='M'+pt(a)+' Q'+pt([(x+u)/2,(y+w)/2-Math.min(46,hypot(u-x,w-y)*.24)])+' '+pt(b)
 const q=[(x+u)/2,(y+w)/2-Math.min(23,hypot(u-x,w-y)*.12)]
 return '<path fill="none" d="'+d+'" stroke="'+c+'" stroke-width="'+(go?2:1.5)+'" stroke-dasharray="'+(go?'6 7':'2 6')+'" '+pulse(go&&motion)+'/>'+head(a,q,c,10)
}
const marks=['初始鉸橋','月舟','懸河水車','雙穹室','迴流臺','日心']
const hubs=['o','n','e','room','hub','end','wedgeSill']
function homeYaw(g,mode,preview){
 // Show the long west bridge along the tall axis so the gate sockets spread out.
 if(mode===0&&g.at==='hub'&&g.s.link&&!preview)return g.cy
 if(mode===0&&g.at==='wedgeSill'&&!preview)return -1.48
 return mode===2?.22:-.53
}
export function mapState(g,mode=0,selected=null,preview=null){
 return {mode,region:zones[g.at],selected,preview,tracking:false,yaw:homeYaw(g,mode,preview),pitch:mode===2?.82:.63,zoom:1,dx:0,dy:0,floor:0,focus:null,pan:false,pivot:null,buttons:[],points:[]}
}
function miniature(p,project,scale,lit,device,local,special,selected,id){
 // 實際世界座標中的八角平台、橋面與代表性地標，沿當地重力向下擠出。
 const a=(u,h,w)=>project(face(p,u,h,w))
 let r=local?2.5:2.8,depth=local?1.52:2.3
 let top=[],foot=[],html='',parts=[]
 const col=lit?['#d6bb88','#846548','#514435','#947556','#564535','#977353','#b49b76','#e4cc99']:['#395464','#273d50','#304959','#28485e']
 for(let i=0;i<8;i++){
  let t=(i+.5)*tau/8
  top.push(a(r*cos(t),0,r*sin(t)));foot.push(a(r*.77*cos(t),-depth,r*.77*sin(t)))
 }
 html+=poly(foot,'#3f4950',lit?gold:dim,.8)
 for(let i=0;i<8;i++){
  let j=(i+1)%8
  parts.push([(top[i][2]+top[j][2])/2,poly([top[i],top[j],foot[j],foot[i]],col[i%col.length],ink,.47)])
 }
 html+=parts.sort((a,b)=>a[0]-b[0]).map(t=>t[1]).join('')
 const upper=a(0,.1,0)[2]>a(0,0,0)[2]
 html+=poly(top,lit?upper?'#f6e4bc':'#a58a60':'#426072',selected?amber:lit?gold:dim,selected?2:.86)
 let pad=Array.from({length:24},(_,i)=>a(1.78*cos(i*tau/24),.03,1.78*sin(i*tau/24)))
 html+=poly(pad,lit?'#193845':'#233c4c',device?ice:'#b39567',1.15)
 if(id==='o'){
  for(const side of [-1,1]){
   html+=poly([a(-1.28,.05,side*1.9),a(1.28,.05,side*1.9),a(1.18,.05,side*5.7),a(-1.18,.05,side*5.7)],lit?'#e2c896':'#3f5363',lit?gold:dim,.9)
   html+=line(a(0,.11,side*2),a(0,.11,side*5.6),gold,1.4)
  }
 }
 if(id==='wedgeSill')html+=wedgeMark(a,lit,{line,poly,ring,gold,ice,dim,ink})
 else if(special>=0){
  const themes=[gold,ice,'#a4dcc1','#c3a9e6','#efab79','#ffe99b'],tone=lit?themes[special]:dim
  const circle=(r,h,z,slant)=>Array.from({length:24},(_,i)=>a(r*sin(i*tau/24),h+r*cos(i*tau/24)*cos(slant),z+r*cos(i*tau/24)*sin(slant)))
  if(special===0||special===1||special===2||special===5){
   let radius=[3.5,3.5,3.75,0,0,4.4][special],h=special===1?2.4:1.9
   html+=poly(circle(radius,h,0,special===1?.85:0),'none',tone,1.55)
   html+=poly(circle(radius*.84,h,0,special===1?-.74:0),'none',tone,.9)
   if(special===2)for(let i=0;i<8;i++)html+=line(a(0,h,0),a(radius*sin(i*tau/8),h+radius*cos(i*tau/8),0),tone,1)
   if(special===5)html+=poly(circle(2,h,0,0),tone)
  }else{
   for(let j of [-1,0,1]){
    let k=j*1.65,h=j?3.3:5.9
    html+=poly([a(k-.58,0,0),a(k+.58,0,0),a(k+.58,h,0),a(k,h+1.5,0),a(k-.58,h,0)],'#253e54',tone,1)
   }
  }
 }
 if(device&&lit&&scale>3){
  let p0=a(0,.15,0),p1=a(0,1.7,0)
  html+=line(p0,p1,ice,1.6)+symbol(...p1.slice(0,2),ice,5)
 }
 return html
}
export function mapView(g,state,W,H,safe=[0,0,0,0]){
 const s=state,mode=s.mode,world=mode===2,mech=mode===3,mobile=W<630,short=H<530,preview=s.preview
 const headY=Math.max(short?5:14,safe[0]),left=Math.max(mobile?13:25,safe[3]+8),right=W-Math.max(mobile?13:25,safe[1]+8),bottom=H-Math.max(short?6:16,safe[2])
 let buttonList=[],points=[],hit=[]
 const inner=right-left
 const m=localModel(g,mode,s.region),selected=s.selected,goalInfo=goal(g),leg=!preview&&!mech&&(g.prefs.track&&g.prefs.mode!==2||s.tracking)?directions(g):null
 const obj=leg?.target
 if(leg&&mode===0){
  for(const id of leg.route)m.shown.add(id)
  m.links=g.edges.filter(([a,b])=>m.shown.has(a)&&m.shown.has(b))
 }
 if(selected&&!preview&&mode!==3){
  if(g.s.link&&mode===1&&s.fromStar===selected)m.known.add(selected)
  m.shown.add(selected)
  m.links=g.edges.filter(([a,b])=>m.shown.has(a)&&m.shown.has(b))
 }
 if(preview)m.shown=new Set(preview.affected)
 let ids=[...m.shown],bounds=ids.map(id=>g.p[id])
 if(preview)bounds.push(...ids.flatMap(id=>[preview.old[id],preview.p[id]]))
 const low=short?headY+54:headY+105,high=bottom-(short?56:mobile?157:130),vw=right-left-(short?155:mobile?42:136),vh=high-low
 let cx=(left+right)/2-(mobile?12:0),cy=(low+high)/2
 let rot=([x,y,z])=>{
  if((g.s.small||g.at==='hub'&&g.s.link)&&mode===0&&!preview){
   const r=g.p[g.s.small?'room':g.at].r*hp,u=x*cos(r)+y*sin(r)
   y=y*cos(r)-x*sin(r)
   x=u
  }
  const sx=x*cos(s.yaw)-z*sin(s.yaw),sz=x*sin(s.yaw)+z*cos(s.yaw)
  let ey=y*(1+s.floor*1.32)
  return [sx,sz*sin(s.pitch)-ey*cos(s.pitch),sz*cos(s.pitch)+ey*sin(s.pitch)]
 }
 const basis=bounds.map(p=>rot(vec(p))),limits=[0,1].map(i=>{let a=basis.map(q=>q[i]);return [Math.min(...a),Math.max(...a)]})
 let span=limits.map(([a,b])=>b-a),center=limits.map(([a,b])=>(a+b)/2)
 let fit=Math.min(vw/(span[0]+(world?11:12)),vh/(span[1]+(world?10:13)),mobile?18:25)
 // Pin the pre-drag framing to a 3-D pivot. Re-fitting a rotated bounding
 // box every frame makes the model grow, shrink and drift under the fingers.
 s.center=[cx,cy]
 if(s.focus)center=rot(s.focus==='me'?vec(g.pos):vec(g.p[s.focus]))
 if(s.pivot){
  const projected=rot(s.pivot.origin)
  fit=s.pivot.fit
  center=[projected[0]+s.pivot.x,projected[1]+s.pivot.y]
 }
 const origin=s.focus?(s.focus==='me'?vec(g.pos):vec(g.p[s.focus])):bounds.reduce((a,p)=>[a[0]+p.x/bounds.length,a[1]+p.y/bounds.length,a[2]+p.z/bounds.length],[0,0,0])
 const projected=rot(origin)
 s.view={origin,fit,x:center[0]-projected[0],y:center[1]-projected[1]}
 const scale=fit*s.zoom,project=v=>{let [x,y,z]=rot(v);return [cx+(x-center[0])*scale+s.dx,cy+(y-center[1])*scale+s.dy,z]}
 const at=i=>project(vec(preview?.p[i]||g.p[i])),you=project(vec(g.pos))
 s.scale=scale;s.player=you
 const r=Math.max(W,H)*.46
 let body='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'"><defs><radialGradient id="lake"><stop stop-color="#193b4d"/><stop offset=".7" stop-color="#0b2234"/><stop offset="1" stop-color="#061420"/></radialGradient><clipPath id="sky"><rect x="0" y="'+(low-4)+'" width="'+W+'" height="'+(high-low+7)+'"/></clipPath></defs>'+box(0,0,W,H,0,'url(#lake)')
 let b='',overlay=''
 for(let i=0;i<151;i++){let a=sin(i*5.9)*.5+.5,t=cos(i*7.83)*.5+.5;body+=ring(W*a,H*t,i%7?.6:1.07,'none',0,cream,i%7?.16:.35)}
 for(let f of [.39,.64,.66,.95])b+=ring(cx,cy,r*f,gold,.65,'none',.15)
 for(let i=0;i<96;i++){let th=tau*i/96,d=r*.64;b+=line([cx+d*cos(th),cy+d*sin(th)],[cx+(d+(i%4?4:11))*cos(th),cy+(d+(i%4?4:11))*sin(th)],gold,1,'',.22)}
 let visible=id=>m.shown.has(id)
 if(!mech&&!preview){
  for(let [i,j] of m.gaps)if(!world||m.known.has(i)&&m.known.has(j))b+=line(at(i),at(j),j==='pin'?'#ff917f':isWedge(i)||isWedge(j)?'#ff8c7d':dim,1.7,'3 7',.66)
  for(let [i,j] of m.links){
   let a=at(i),d=at(j),live=m.reach.has(i)
   let w=clamp(scale*.77,2,14)
   b+=line(a,d,ink,w+3)+line(a,d,live?gold:dim,w,'',live?.98:.39)+line(a,d,live?'#fff4c6':'#617987',Math.max(.8,w*.24))
  }
 }
 if(leg)for(let i=1;i<leg.route.length;i++){
  const from=leg.route[i-1],to=leg.route[i]
  if(!visible(from)||!visible(to))continue
  const a=at(from),d=at(to),mid=d.map((n,j)=>(a[j]+n)/2)
  const tone=g.s.small?gold:ice
  b+=line(a,d,ink,5)+line(a,d,tone,2.5)+head(a,mid,tone,10)
 }
 if(mech)for(let [i,j,,active] of m.rel)b+=ribbon(at(i),at(j),active?ice:dim,active,!g.prefs.reduce)
 let sorted=ids.sort((a,b)=>at(a)[2]-at(b)[2])
 for(let id of sorted){
  const p=preview?.old[id]||g.p[id],[x,y]=at(id),known=m.known.has(id)||!!preview
  if(y<low-80||y>high+80||x< -85||x>W+85)continue
  let hub=hubs.indexOf(id),focus=id===selected||id===obj,device=!!tools[id]&&!!options(g.s,id).length
  if(g.s.small&&mode===0&&!preview){
   b+=ring(x,y,22,known?gold:dim,2,ink)
   b+=id==='pin'?symbol(x,y,g.s.latch?dim:ice,12):ring(x,y,14,gold,2)
  }else b+='<g opacity="'+(preview?.44:known?1:world?.46:.6)+'">'+miniature(p,project,scale,known,device,mode===0,hub,id===selected,id)+'</g>'
  if(focus&&(known||id===obj))b+=ring(x,y,Math.max(12,scale*3.14),id===obj?amber:cream,1.7,'none',.98,id===selected?'':'3 5')
  if(y>low&&y<high)points.push([id,x,y,known])
 }
 if(preview){
  for(let i of ids){
   const p=preview.p[i],a=project(vec(preview.old[i])),d=project(vec(p))
   if(dist(preview.old[i],p)>.05){
    const path=preview.track.map(q=>project(vec(q[i])))
    b+='<polyline fill="none" stroke="'+ice+'" stroke-width="2.4" stroke-dasharray="4 4" points="'+path.map(pt).join(' ')+'"/>'+head(path[13],d,ice,11)
   }
   b+='<g opacity=".76">'+miniature(p,project,scale,true,true,true,-1,true,i)+'</g>'
  }
  for(let [i,j] of preview.removed)b+=line(project(vec(preview.old[i])),project(vec(preview.old[j])),'#ff8c7d',3,'5 6')
  for(let [i,j] of preview.links){
   const a=project(vec(preview.p[i])),d=project(vec(preview.p[j]))
   b+=line(a,d,gold,2.6,'2 6')+symbol(a[0],a[1],gold,5)+symbol(d[0],d[1],gold,5)
  }
  for(let [i,j] of preview.added)b+=line(project(vec(preview.p[i])),project(vec(preview.p[j])),ice,4)
  let q=preview.p[preview.id],d=project(vec(q)),f=project(face(q,0,4,0))
  b+=line(d,f,ice,3)+head(d,f,ice,12)
 }
 if(visible(g.at)){
  let [x,y]=you,d=g.p[g.at],dir=v(-sin(g.face),0,-cos(g.face)).applyQuaternion(g.frame())
  let f=project(vec(g.pos,dir.x,dir.y,dir.z)),th=Math.atan2(f[1]-y,f[0]-x)
  overlay+=ring(x,y,16,cream,1.4,'none',.65)+ring(x,y,9.6,ink,2.5,'white')+head(you,[x+23*cos(th),y+23*sin(th)],'#fff',11)
  if(!g.prefs.reduce)overlay+='<circle class="shine" cx="'+fmt(x)+'" cy="'+fmt(y)+'" r="12" stroke="white" fill="none"/>'
 }
 let occupied=[[you[0],you[1],36,34]]
 let priority=id=>id===selected?100:id===g.at?92:id===obj?87:hubs.includes(id)?71:m.reach.has(id)?51:m.known.has(id)?30:5
 let ordered=points.slice().sort((a,b)=>priority(b[0])-priority(a[0]))
 for(let [id,x,y,known] of ordered){
  let zh=hubs.indexOf(id)
  if(world&&zh<0&&id!==selected&&id!==g.at&&id!==obj&&s.zoom<1.65)continue
  if(!known&&!preview&&zh<0&&(world||mode===1&&s.zoom<1.3))continue
  let title=world&&zh>=0?regions[zh]:known||preview?names[id]:'未踏足'
  if(id===g.at)title='你 · '+names[id]
  if(id===obj&&id!==g.at)title='◇ '+(known?title:'目標區域')
  let fs=mobile||short?14:15,half=Math.max(22,fs*title.length/2+10),pad=Math.min(48,Math.max(scale*2.5,20))+12
  if(x< -12||x>W+12)continue
  for(let [dx,dy] of [[0,-pad],[0,pad],[half+17,0],[-half-17,0],[0,-pad-31],[0,pad+31]]){
   let X=clamp(x+dx,left+half+(short?62:0),right-half-49),Y=y+dy
   if(Y<low+22||Y>high-22||abs(X-x)>half+40||occupied.some(([a,d,w,h])=>abs(a-X)<w+half+5&&abs(d-Y)<h+23))continue
   let c=id===g.at?'white':id===obj?amber:mech&&known?ice:known?gold:dim
   occupied.push([X,Y,half,22]);hit.push([id,X,Y,half,22,known])
   overlay+=line([x,y],[X,Y],c,1,'',.63)+card(X,Y,title,c,fs)
   break
  }
 }
 body+='<g clip-path="url(#sky)">'+b+overlay+'</g>'
 const btn=(id,label,x,y,w,h,on=false,primary=false)=>{
  const name=({plus:'放大',minus:'縮小',home:'回正',me:'定位自己',pan:'平移',obj:'追蹤目標'})[id]||label
  buttonList.push([id,x,y,w,h,name,/^mode|^(pan|floor)$/.test(id)?on:null])
  const icon=icons[id],compact=icon&&w<70,tone=on||primary?ink:icon?gold:cream
  body+=box(x,y,w,h,compact?h/2:10,primary||on?gold:ink,.96,gold,on||primary?1:.54)
  if(primary)body+=symbol(x+10,y+10,ink,4)
  if(on){
   const mid=x+w/2
   body+=line([mid-12,y+h-5],[mid+12,y+h-5],ink,1.5)+symbol(mid,y+h-5,ink,3)
  }
  if(icon)body+=glyph(id,x+(compact?w/2:18),y+h/2,tone,compact?23:19)
  if(!compact)body+=txt(x+w/2+(icon?12:0),y+h/2+5,label,Math.min(15,Math.floor((w-(icon?33:5))/label.length)),tone)
 }
 const modeNames=mobile||short?['局部','區域','世界','機關']:['局部地圖','區域地圖','世界地圖','機關關係']
 const top=short?headY:headY+51
 body+=txt(left,headY+28,preview?(preview.applied?'結果 · ':'預演 · ')+preview.label:short?'星圖':'星儀地圖',short?18:22,cream,'start',true)
 if(preview&&(!short||inner>=674)){
  const x=short?left+Math.floor(inner/2)-132:left,y=headY+(short?24:72)
  for(const [i,[color,dash,label]] of [[ice,'','接通'],['#ff8c7d','6 6','斷開'],[gold,'1 7','連動']].entries()){
   const X=x+i*90
   body+=line([X,y],[X+29,y],color,3,dash)+txt(X+39,y+5,label,14,color,'start')
  }
 }
 if(!preview){
  let x=short?left+54:left,w=Math.min((inner-(short?246:0))/4,127)
  for(let i=0;i<4;i++)btn('mode'+i,modeNames[i],x+w*i,top,w-5,44,i===mode)
  if(!mobile&&!short)body+=txt(left+121,headY+27,regions[zones[g.at]]+'   /   '+names[g.at],15,gold,'start')
 }
 btn('close',preview?'返回':'收起',right-61,headY,61,44)
 if(!preview&&mode===1)btn('region',regions[s.region]+' ›',right-171,headY,102,44,true)
 else if(!short||preview)body+=txt(right-76,headY+27,preview?(preview.applied?'已執行':'不會執行'):'重力 · '+upName(g.p[g.at].r),14,ice,'end')
 let controls=[['plus','＋'],['minus','−'],['pan','平移'],['home','復位']]
 if(short)controls=[['pan','移'],['home','復位']]
 for(let i=0;i<controls.length;i++)btn(...controls[i],right-44,low+7+i*49,44,44,s.pan&&controls[i][0]==='pan')
 if(short){
  btn('me','自己',left,low+5,52,44)
  if(!preview)btn('obj','目標',left,low+55,52,44)
  btn('floor','分層',left,low+(preview?55:105),52,44,!!s.floor)
 }else{
  const top=high+2,n=preview?2:3,w=Math.min((inner-12)/n,116)
  let set=preview?[['floor','分層'],['me','旅人']]:[['me','定位自己'],['obj','追蹤目標'],['floor',s.floor?'合併樓層':'分開樓層']]
  for(let i=0;i<set.length;i++)btn(...set[i],left+i*(w+6),top,w,44,!!s.floor&&set[i][0]==='floor')
  if(!mobile)body+=txt(right,top+28,'拖曳旋轉   ·   雙指平移與縮放   ·   點選平台',14,dim,'end')
 }
 const noteY=short?bottom-49:high+56
 body+=box(left,noteY,inner,bottom-noteY,9,ink,.94,gold,.64)
 body+=line([left+9,noteY+1],[left+35,noteY+1],gold,2.4)
 let title='',note='',act='',desc=''
 const legend=ids.some(isWedge)?'金線可走　紅虛線未接　青菱為機關':'金線可走　灰虛線未接　青菱為機關'
 if(preview){
  const pair=([i,j])=>names[i]+'–'+names[j]
  const face=upName(preview.old[preview.id].r)+' → '+upName(preview.p[preview.id].r)
  title=preview.label+' · '+(preview.old[preview.id].r!==preview.p[preview.id].r?face:preview.short)
  const routes=[...preview.added.map(e=>'接通 '+pair(e)),...preview.removed.map(e=>'斷開 '+pair(e))]
  if(preview.id==='c')note='金色點線是連動，不能走。'+(preview.next.claw?'回橋翻到倒面，倒庭才會移動。':'倒庭不再跟著橋移動。')
  else if(preview.changes?.length)note=preview.changes.map(row=>row.label).join('、')+' · '+preview.short
  else if(['n','g','m','k'].includes(preview.id))note=preview.note
  else if(routes.length)note=routes.join('　')
  else note=preview.note
 }else if(mech){
  const links=m.rel.filter(([a,b])=>!selected||a===selected||b===selected)
  title=links.length?(links[0][2]+' · '+(links[0][3]?'連動中':'已分離')):'還沒觀察到傳動關係'
  note=links.length>1?links[1][2]:'只記下你看過的機關。點選一座平台查看關聯。'
 }else if(leg&&(!selected||selected===obj||selected===leg.next)){
  title='目標 · '+names[goalInfo.id]+'　'+(leg.hint.index==null||goalInfo.stage?'前往':'操作')+' · '+names[obj]
  note=leg.next?leg.line:leg.cue
 }else if(selected){
  const known=m.known.has(selected)
  title=(known?names[selected]:'尚未踏足')+' · '+(selected===g.at?'你在這裡':m.reach.has(selected)?'已接通':'尚未接通')
  note=known&&tools[selected]||legend
  if(g.at!==selected&&known){act='focus';desc='聚焦'}
 }else{
  title='你在'+names[g.at]
  note=legend
 }
 let space=inner-(act?126:28),size=mobile||short?14:16,chars=Math.floor(space/size)
 const clip=(str,n)=>str.length>n?str.slice(0,n-1)+'…':str
 body+=txt(left+14,noteY+(short?20:mobile?26:26),clip(title,chars),size,gold,'start')
 let cap=Math.floor(space/14)
 body+=txt(left+14,noteY+(short?40:mobile?52:51),clip(note,mobile?cap*2:cap).slice(0,cap),14,cream,'start')
 if(mobile&&note.length>cap)body+=txt(left+14,noteY+73,clip(note.slice(cap),cap),14,cream,'start')
 if(act)btn(act,desc,right-102,noteY+(bottom-noteY-44)/2,94,44,false,true)
 s.buttons=buttonList;s.points=points;s.labels=hit;s.known=m.known
 // Give crowded or occluded dots a second, full-size target. Keep labels
 // outside the tools, and reserve already-clear dots before placing them.
 if(mode===0&&!preview){
  const open=[],busy=[...hit,...buttonList.map(([id,x,y,w,h])=>[id,x+w/2,y+h/2,w/2,h/2])]
  for(const [id,x,y,known] of ordered){
   if(hit.some(a=>a[0]===id)||x<0||x>W)continue
   const clear=x>=22&&x<=W-22&&y>=22&&y<=H-22&&
    !busy.some(([,u,v,w,h])=>abs(x-u)<w+22&&abs(y-v)<h+22)&&
    !points.some(([k,u,v])=>k!==id&&abs(x-u)<44&&abs(y-v)<44)
   if(clear)busy.push([id,x,y,22,22])
   else open.push([id,x,y,known])
  }
  for(const [id,x,y,known] of open){
   const text=known?names[id]:'未踏足',w=Math.max(26,text.length*7+9)
   let best,score=Infinity
   for(let v=low+23;v<=high-22;v+=6)for(let u=left+w;u<=right-w;u+=6){
    const d=(x-u)**2+(y-v)**2
    if(d>=score||busy.some(([,a,b,c,h])=>abs(u-a)<c+w+2&&abs(v-b)<h+24))continue
    best=[u,v];score=d
   }
   if(!best)continue
   const [u,v]=best,c=known?gold:dim
   const label=[id,u,v,w,22,known]
   busy.push(label);hit.push(label)
   body+=line([x,y],best,c,1,'',.65)+card(u,v,text,c,14)
  }
 }
 if(preview?.landing)body+=drawCourt(preview.landing,left+(short?59:0),low+4,Math.min(310,inner-(short?121:55)),short,true)
 return body+'</svg>'
}
export function chartClick(g,s,x,y){
 for(let [k,a,b,w,h] of s.buttons)if(x>=a&&x<=a+w&&y>=b&&y<=b+h)return k
 for(let [id,a,b,w,h,known] of s.labels)if(abs(a-x)<=w&&abs(b-y)<=h)return 'pin:'+id
 // A CSS pixel grid needs full corners too. Resolve shared pixels by distance.
 let closest=null,distance=Infinity
 for(const [id,a,b] of s.points){
  const dx=abs(a-x),dy=abs(b-y),d=dx*dx+dy*dy
  if(dx<=22&&dy<=22&&d<distance){closest=id;distance=d}
 }
 if(closest)return 'pin:'+closest
 let first=s.points.map(([id,a,b])=>[id,hypot(x-a,y-b)]).sort((a,b)=>a[1]-b[1])[0]
 return first&&first[1]<Math.max(22,s.scale*2.5)?'pin:'+first[0]:null
}
export function chartAction(g,s,id){
 if(!id)return
 if(id==='close')return 'close'
 const reset=()=>{s.dx=s.dy=0;s.focus=null;s.zoom=1;s.pivot=null}
 if(id.startsWith('mode')){
  Object.assign(s,mapState(g,+id.slice(4)));return
 }
 if(id==='home'){reset();s.pan=false;s.pitch=s.mode===2?.82:.63;s.yaw=homeYaw(g,s.mode,s.preview)}
 if(id==='plus'||id==='minus')s.zoom=clamp(s.zoom*(id==='plus'?1.3:1/1.3),.42,8)
 if(id==='floor'){s.pivot=null;s.floor=s.floor>=.5?0:1}
 if(id==='pan')s.pan=!s.pan
 if(id==='region'){reset();s.region=(s.region+1)%chartCount(g.s);s.selected=null}
 if(s.preview&&id!=='me')return
 if(id==='me'){reset();s.focus='me';s.selected=g.at;if(s.mode===1)s.region=zones[g.at];if(s.mode===2)s.zoom=1.65}
 if(id==='obj'||id==='select'){
  s.pivot=null
  let t=directions(g).target
  Object.assign(s,mapState(g,0,t),{tracking:true})
 }
 if(id==='focus'){s.pivot=null;s.focus=s.selected;s.zoom=1.65;s.dx=s.dy=0}
 if(id.startsWith('pin:')){
  let key=id.slice(4)
  if(s.mode===2&&!s.known.has(key)&&key!==goal(g).id){Object.assign(s,mapState(g,1));s.region=zones[key];return}
  s.selected=s.selected===key?null:key
 }
}
export {txt,ring,box,line,poly,symbol,card,head,face,vec,ribbon,pt,ice,gold,cream,amber,ink,dim}
