import {names,zones,regions,options,area,mod} from './instrument.js'
import {localModel,goal,directions,tools,upName,has,dist,relationships,plan,occupiedLane} from './navigation.js'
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
const hubs=['o','n','e','room','hub','end']
export function mapState(g,mode=0,selected=null,preview=null){
 return {mode,region:zones[g.at],selected,preview,tracking:false,yaw:mode===2?.22:-.53,pitch:mode===2?.82:.63,zoom:1,dx:0,dy:0,floor:0,focus:null,pan:false,pivot:null,buttons:[],points:[]}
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
 if(special>=0){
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
// This leaf of the atlas is intentionally local: only sockets touching this landing
// appear. The catalog can mark a broken edge, never make it walkable. This keeps
// the instrument independent of how many platforms or districts a chapter adds.
export function localSockets(at,poses,live,broken,visible,visited,reachable=new Set()){
 const out=new Map()
 for(const [edges,open] of [[live,true],[broken,false]])for(const [a,b,kind] of edges){
  const other=a===at?b:b===at?a:null
  if(!other||out.has(other)||!visible.has(other)||!poses[other])continue
  const h=poses[other].y-poses[at].y
  out.set(other,{id:other,open,detour:!open&&reachable.has(other),known:open||reachable.has(other)||visited.has(other),h,kind})
 }
 return [...out.values()].sort((a,b)=>Number(b.open)-Number(a.open)||Number(b.detour)-Number(a.detour)||Number(b.known)-Number(a.known)||Math.abs(a.h)-Math.abs(b.h)||a.id.localeCompare(b.id))
}
// Measure a player's walk in the support plane, separately from world height.
// Valid only for the direct live span; never infer slope through a closed gap.
export function surfaceGrade(from,to,floor){
 const world=to.y-from.y
 const rise=world*floor.co-(to.x-from.x)*floor.si
 const flat=Math.abs(rise)<.5,differ=Math.abs(world-rise)>.6
 return {world,rise,flat,differ,
  walk:flat?'平走':(rise>0?'上坡':'下坡')+' '+Math.round(Math.abs(rise))+' m',
  absolute:Math.abs(world)<.5?'世界同高':'世界高 '+(world>0?'+':'−')+Math.round(Math.abs(world))+' m'}
}
function nearbyLeaf(g,s,W,H,safe,m){
 const small=W<600,short=H<530,L=Math.max(safe[3]+10,small?13:24),R=W-Math.max(safe[1]+10,small?13:24)
 const top=Math.max(safe[0]+10,short?9:22),bottom=H-Math.max(10,safe[2]+7),cw=Math.min(R-L,620),x=(L+R-cw)/2
 const bridge=occupiedLane(g)
 const sockets=localSockets(g.at,g.p,g.edges,m.gaps,m.shown,new Set(g.visited),m.reach),items=s.onlyGaps?sockets.filter(q=>!q.open):sockets
 const u=short?52:67,y=top+(short?79:114),n=Math.max(1,Math.floor((bottom-y-61)/u)),pages=Math.max(1,Math.ceil(items.length/n)),page=clamp(s.nearPage||0,0,pages-1)
 s.nearPages=pages;s.nearPage=page
 let buttons=[],o='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" data-survey-leaf="nearby">'+box(0,0,W,H,0,ink)
 const button=(id,X,Y,w,h,label,fill=ink)=>{buttons.push([id,X,Y,w,h,label,null]);return box(X,Y,w,h,10,fill,.98,gold,.55)+txt(X+w/2,Y+h/2+5,label,15,cream)}
 o+=line([x,top],[x+cw,top],gold,1,'',.5)+line([x,top],[x+36,top],gold,2.6)
 o+=txt(x+4,top+(short?26:33),s.onlyGaps?'缺口讀數':'附近接點',short?20:24,cream,'start',true)
 o+=button('near-back',x+cw-88,top+5,88,44,'返回星圖')
 o+=txt(x+4,top+(short?51:66),(bridge?'橋上 · 近側：':'所在：')+names[g.at]+' ｜ '+upName(g.p[g.at].r)+' ｜ '+sockets.filter(q=>q.open).length+' 處接通',14,gold,'start')
 if(!short)o+=txt(x+4,top+92,s.onlyGaps?'只列眼前的斷口，不列機關解法。':g.p[g.at].r%4?'世界高度不等於腳下坡度。':'雙線可走，斷槓未接。點選只看圖。',14,ice,'start')
 function mark(cx,cy,it){if(!it.open)return line([cx-11,cy],[cx-3,cy],amber,2,'3 3')+line([cx+3,cy],[cx+11,cy],amber,2,'3 3')+line([cx-3,cy-5],[cx-3,cy+5],amber,2)+line([cx+3,cy-5],[cx+3,cy+5],amber,2)
  return line([cx-11,cy-3],[cx+11,cy-3],gold,1.9)+line([cx-11,cy+3],[cx+11,cy+3],gold,1.9)}
 for(const [i,it] of items.slice(page*n,(page+1)*n).entries()){
  const Y=y+i*u,hh=u-6,text=it.known?names[it.id]:'未踏足的接點',mid=Y+hh/2,tone=it.open?gold:amber
  const height=it.known?(Math.abs(it.h)<.5?'同高':(it.h>0?'高 ':'低 ')+Math.round(Math.abs(it.h))+' m'):'高度未測'
  const slope=it.open?surfaceGrade(g.p[g.at],g.p[it.id],g.ground[g.at]):null
  const measured=slope?.differ?'可'+slope.walk+' · '+slope.absolute:height
  const observed=g.visited.includes(it.id),opts=observed?options(g.s,it.id):[]
  const type=!observed?'未踏足':opts.length?(opts.some(a=>a.next)?'可操作':'裝置待接'):'通行平台'
  const state=it.open?'可走':it.detour?'直達未接，可繞行':'未接'
  o+=box(x,Y,cw,hh,8,'#112737',1,tone,.44)+mark(x+22,mid,it)+txt(x+45,mid-1,text,short?15:17,cream,'start')+txt(x+45,mid+16,(slope?.differ?measured+' · '+type:state+' · '+height+' · '+type),(it.detour&&cw<340)?12:13,tone,'start')
  o+=txt(x+cw-56,mid+4,String(page*n+i+1).padStart(2,'0'),13,dim,'end')
  if(opts.length)o+=symbol(x+cw-41,mid,ice,6)
  o+=txt(x+cw-19,mid+5,'›',19,tone)
  buttons.push(['near:'+it.id,x,Y,cw,hh,text+'　'+state+'　'+measured,null])
 }
 if(!items.length)o+=txt(x+6,y+30,s.onlyGaps?'這個平台沒有已辨識的斷口。':'此處沒有已辨識的接點。',15,cream,'start')
 const fy=bottom-46
 // Use spare page space for a measured local cross-section, not a decorative
 // city silhouette. X is horizontal range (not bearing); Y is true world height.
 const pageItems=items.slice(page*n,(page+1)*n),sectionY=y+pageItems.length*u+12,room=fy-sectionY-11
 if(room>=120&&pageItems.some(q=>q.known)){
  const ch=Math.min(room,short?155:244),sx=x+20,ex=x+cw-22,st=sectionY+44,sb=sectionY+ch-31
  const marks=pageItems.map((q,i)=>({...q,n:page*n+i+1,d:Math.hypot(g.p[q.id].x-g.p[g.at].x,g.p[q.id].z-g.p[g.at].z)})).filter(q=>q.known)
  const hi=Math.max(2,...marks.map(q=>q.h))+2,lo=Math.min(-2,...marks.map(q=>q.h))-2,limit=Math.max(6,...marks.map(q=>q.d))
  const X=d=>sx+17+(ex-sx-39)*d/limit,Y=h=>sb-(sb-st)*(h-lo)/(hi-lo),zero=[X(0),Y(0)]
  o+='<g data-near-section="world-y">'+box(x,sectionY,cw,ch,8,'#0b2030',1,gold,.35)+txt(sx,sectionY+23,'接點剖面',15,cream,'start',true)+txt(ex,sectionY+23,'世界高度 / 水平距離',12,dim,'end')
  for(let j=0;j<=6;j++){const xx=sx+(ex-sx)*j/6;o+=line([xx,st],[xx,sb],dim,.65,'',.24)}
  for(let j=0;j<=3;j++){const yy=st+(sb-st)*j/3;o+=line([sx,yy],[ex,yy],dim,.65,'',.24)}
  o+=line([sx,zero[1]],[ex,zero[1]],gold,.85,'3 5',.64)
  for(let q of marks){
   const dest=[X(q.d),Y(q.h)],tone=q.open?gold:dim
   o+=line(zero,dest,ink,5)+line(zero,dest,tone,2.2,q.open?'':'3 5')
  }
  const captions=[]
  for(let q of marks){
   const dest=[X(q.d),Y(q.h)],tone=q.open?gold:dim
   o+=ring(dest[0],dest[1],4.5,tone,1.5,ink)
   const label=String(q.n).padStart(2,'0')+' · '+(q.h>0?'+':'')+Math.round(q.h)+' m',tw=label.length*7.3
   for(const [dx,offset] of [[8,-8],[-tw-8,-8],[8,16],[-tw-8,16],[8,-25],[-tw-8,-25]]){
    const tx=dest[0]+dx,ty=dest[1]+offset
    if(tx<sx||tx+tw>ex||ty<st+10||ty>sb+7||captions.some(([u,v,ww])=>tx<u+ww+4&&tx+tw>u-4&&Math.abs(v-ty)<15))continue
    o+=txt(tx,ty,label,12,tone,'start');captions.push([tx,ty,tw]);break
   }
  }
  o+=symbol(zero[0],zero[1],ice,5)+txt(sx,sectionY+ch-9,'◆ 所在地',12,ice,'start')+txt(ex,sectionY+ch-9,'最大水平距離 '+Math.round(limit===6&&marks.every(q=>q.d<6)?Math.max(...marks.map(q=>q.d)):limit)+' m',12,dim,'end')+'</g>'
 }
 const prev=pages>1?48:0,controlsW=cw-prev*2-(pages>1?16:0),fw=Math.min((controlsW-8)/2,156),fx=x+prev+(pages>1?8:0)
 if(page>0)o+=button('near-prev',x,fy,48,44,'上頁')
 if(page<pages-1)o+=button('near-next',x+cw-48,fy,48,44,'下頁')
 o+=button('near-gaps',fx,fy,fw,44,s.onlyGaps?'所有接點':'只看缺口')+button('near-step',fx+fw+8,fy,fw,44,'看下一步')
 s.buttons=buttons;s.labels=[];s.points=[];return o+'</svg>'
}
// The original plan has six engraved districts. New districts are entered in
// the index only when visited or reachable *now*. Unknown boundary piers may
// still appear as an unnamed silhouette; their entire district is not revealed.
export function districtIndex(poses,zoneOf,titles,base,visits,reach){
 const seen=new Set(visits),present=new Set(Object.keys(poses)),rows=[]
 for(let n=0;n<titles.length;n++){
  const members=[...present].filter(id=>zoneOf[id]===n)
  if(!members.length)continue
  const visited=members.filter(id=>seen.has(id)),live=members.filter(id=>reach.has(id))
  if(n>=base.length&&!visited.length&&!live.length)continue
  rows.push({n,id:base[n]&&present.has(base[n])?base[n]:visited[0]||live[0]||members[0],name:titles[n],visited:visited.length,live:live.length})
 }
 return rows
}
function districtLeaf(g,s,W,H,safe,rows){
 const L=Math.max(safe[3]+10,13),R=W-Math.max(safe[1]+10,13),cw=Math.min(690,R-L),x=(L+R-cw)/2,short=H<530
 const y=Math.max(short?8:19,safe[0]+6),b=H-Math.max(9,safe[2]+5),start=y+(short?60:92),rowH=short?50:60,cols=cw>=560?2:1
 const per=Math.max(1,Math.floor((b-start-50)/rowH))*cols,pages=Math.max(1,Math.ceil(rows.length/per)),page=clamp(s.districtPage||0,0,pages-1),gap=8,w=(cw-(cols-1)*gap)/cols
 s.districtPage=page;s.districtPages=pages
 let buttons=[],o='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" data-survey-leaf="districts">'+box(0,0,W,H,0,ink)
 const key=(id,X,Y,ww,hh,label)=>{buttons.push([id,X,Y,ww,hh,label,null]);return box(X,Y,ww,hh,8,ink,.98,gold,.58)+txt(X+ww/2,Y+hh/2+5,label,14,cream)}
 o+=line([x,y],[x+cw,y],gold,.85,'',.62)+txt(x+3,y+30,'星儀分區索引',short?20:24,cream,'start',true)+key('district-back',x+cw-84,y+3,84,44,'返回星圖')
 if(!short)o+=txt(x+3,y+68,'新區只登錄已踏查或此刻真正可達的路網。',14,ice,'start')
 for(const [i,r] of rows.slice(page*per,(page+1)*per).entries()){
  const X=x+i%cols*(w+gap),Y=start+Math.floor(i/cols)*rowH,hh=rowH-5,cy=Y+hh/2,current=r.n===s.region,tone=current?gold:dim
  o+=box(X,Y,w,hh,8,'#102534',1,tone,current?1:.5)+ring(X+24,cy,13,tone,1.2)+txt(X+24,cy+4,String(r.n+1).padStart(2,'0'),11,current?cream:dim)
  if(current)o+=line([X+4,Y+8],[X+4,Y+hh-8],gold,2.4)
  o+=txt(X+46,cy-1,r.name,15,cream,'start')+txt(X+46,cy+16,r.visited?'已踏查 '+r.visited+' 處':r.live?'路網已接通，尚未踏查':'原圖記載，尚未踏查',12,current?gold:dim,'start')+txt(X+w-17,cy+5,'›',17,tone)
  buttons.push(['district:'+r.n,X,Y,w,hh,r.name,null])
 }
 const fy=b-44
 if(page>0)o+=key('district-prev',x,fy,65,44,'上一頁')
 if(page+1<pages)o+=key('district-next',x+cw-65,fy,65,44,'下一頁')
 o+=txt(x+cw/2,fy+29,(page+1)+' / '+pages,13,gold)
 s.buttons=buttons;s.labels=[];s.points=[];return o+'</svg>'
}
export function mapView(g,state,W,H,safe=[0,0,0,0]){
 const s=state,mode=s.mode,world=mode===2,mech=mode===3,mobile=W<630,short=H<530,preview=s.preview
 const headY=Math.max(short?5:14,safe[0]),left=Math.max(mobile?13:25,safe[3]+8),right=W-Math.max(mobile?13:25,safe[1]+8),bottom=H-Math.max(short?6:16,safe[2])
 let buttonList=[],points=[],hit=[]
 const inner=right-left
 // Before assembly there is no deck at the short hinge.  An authored
 // future port does not imply a visible gap in the present survey.
 const unbuiltHinge=!preview&&g.p.trussCurl&&!g.s.trussLoop
 const forecastHinge=!!preview&&!preview.applied&&g.p.trussCurl&&!g.s.trussLoop&&!!preview.next?.trussLoop&&preview.added.some(e=>e.includes('trussCurl'))
 const m=localModel(g,mode,s.region),selected=unbuiltHinge&&s.selected==='trussCurl'?null:s.selected,goalInfo=goal(g),leg=!preview&&!mech&&(g.prefs.track&&g.prefs.mode!==2||s.tracking)?directions(g):null
 if(unbuiltHinge){
  const installed=([a,b])=>a!=='trussCurl'&&b!=='trussCurl'
  m.shown.delete('trussCurl');m.known.delete('trussCurl')
  m.links=m.links.filter(installed);m.gaps=m.gaps.filter(installed);m.rel=m.rel.filter(installed)
 }
 const onSpan=!preview&&occupiedLane(g)
 const idx=districtIndex(g.p,zones,regions,hubs,g.visited,m.reach),worldAnchors=Object.fromEntries(idx.map(r=>[r.id,r.n]))
 s.districtChoices=idx.map(r=>r.n)
 if(s.districts&&!preview&&mode===1)return districtLeaf(g,s,W,H,safe,idx)
 if(s.nearby&&!preview&&!mech)return nearbyLeaf(g,s,W,H,safe,m)
 const obj=selected&&!s.tracking?null:leg?.target
 if(leg&&mode===0&&(!selected||s.tracking)){
  for(const id of leg.route)m.shown.add(id)
  m.links=g.edges.filter(([a,b])=>m.shown.has(a)&&m.shown.has(b))
 }
 if(selected&&!preview&&mode!==3){
  if(g.s.link&&mode===1&&s.fromStar===selected)m.known.add(selected)
  m.shown.add(selected)
  m.links=g.edges.filter(([a,b])=>m.shown.has(a)&&m.shown.has(b))
 }
 const inspected=(!s.tracking&&!preview&&!mech&&selected&&m.known.has(selected)&&g.p[selected])?selected:null
 const reading=inspected?plan(g,inspected):null
 const directBreak=inspected&&m.gaps.find(([a,b])=>(a===g.at&&b===inspected)||(b===g.at&&a===inspected))
 if(reading&&mode===0){
  for(const id of reading.route)m.shown.add(id)
  m.links=g.edges.filter(([a,b])=>m.shown.has(a)&&m.shown.has(b))
 }
 if(!preview&&(world||mode===1)&&regions.length>hubs.length){
  // A discovered district is not a licence to expose the shape or hit
  // targets of every sealed gallery inside it. Show at most the next
  // unknown pier across a break observed from a visited landing.
  const frontier=new Set()
  for(const [a,b] of m.gaps){if(g.visited.includes(a))frontier.add(b);if(g.visited.includes(b))frontier.add(a)}
  for(const id of m.shown)if(zones[id]>=hubs.length&&!m.known.has(id)&&!frontier.has(id))m.shown.delete(id)
  m.links=m.links.filter(([a,b])=>m.shown.has(a)&&m.shown.has(b))
  m.gaps=m.gaps.filter(([a,b])=>m.shown.has(a)&&m.shown.has(b))
 }
 if(preview)m.shown=new Set(preview.affected)
 let ids=[...m.shown],bounds=ids.map(id=>g.p[id])
 if(preview)bounds.push(...ids.flatMap(id=>[preview.old[id],preview.p[id]]))
 const low=short?headY+54:headY+105,high=bottom-(short?56:mobile?157:130),vw=right-left-(short?155:mobile?42:136),vh=high-low
 let cx=(left+right)/2-(mobile?12:0),cy=(low+high)/2
 let rot=([x,y,z])=>{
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
 // Measure only the geometry the traveller can already inspect. This inspector never
 // forecasts a control or alters the destination. Heights use world Y, not local "up".
 const dz=inspected?g.p[inspected].y-g.pos.y:0
 const signed=n=>(n>.49?'+':'')+Math.round(n)+' m'
 const unfolded=!preview&&!mech&&s.floor>.05,ref=g.pos.y
 // On the unfolded sheet, three actual elevations are easier to read than floating
 // deck icons. Drop a plumb line to the traveller's world height, not to an ordinal floor.
 if(unfolded){b+='<g data-level-bands="relative-to-player">'
  for(const id of ids)if(m.known.has(id)&&Math.abs(g.p[id].y-ref)>.6){
   const q=g.p[id],a=at(id),d=project([q.x,ref,q.z]),tone=id===inspected?ice:dim
   b+=line(a,d,tone,id===inspected?2:1,'2 4',id===inspected?.94:.48)+line([d[0]-4,d[1]],[d[0]+4,d[1]],tone,1)
  }b+='</g>'
 }

 if(!mech&&!preview){
  for(let [i,j] of m.gaps)if(!world||m.known.has(i)&&m.known.has(j))b+=line(at(i),at(j),dim,1.7,'3 7',.66)
  for(let [i,j] of m.links){
   let a=at(i),d=at(j),live=m.reach.has(i)
   let w=clamp(scale*.77,2,14)
   const lane=g.ground?.[i]?.lanes.find(l=>l.a.id===j||l.b.id===j)
   if(lane&&!world){
    const {a:o,dx,dz,co,si,start,stop,distance,rise,width}=lane
    const corner=(t,side,h)=>project([o.x+(dx*t-dz*side)*co-h*si,o.y+(dx*t-dz*side)*si+h*co,o.z+dz*t+dx*side])
    const half=width/2,end=distance-stop
    const bounds=[corner(start,-half,0),corner(end,-half,rise),corner(end,half,rise),corner(start,half,0)]
    b+='<g data-socket="'+i+':'+j+'">'+poly(bounds,live?'#aa8757':'#485d68',live?gold:dim,1.4,live?.94:.52)+line(corner(start,0,0),corner(end,0,rise),live?'#fff0b8':dim,1.3)+'</g>'
   }else b+=line(a,d,ink,w+3)+line(a,d,live?gold:dim,w,'',live?.98:.39)+line(a,d,live?'#fff4c6':'#617987',Math.max(.8,w*.24))
  }
 }
 if(reading){b+=reading.ok?'<g data-route-to="'+inspected+'">':'<g data-route-blocked="'+inspected+'">'
  // Highlight live segments only; never draw the tempting straight chord through a wall.
  for(let k=1;k<reading.route.length;k++){
   let i=reading.route[k-1],j=reading.route[k]
   if(!visible(i)||!visible(j)||!has(g.edges,i,j))continue
   const a=at(i),d=at(j),mid=[(a[0]+d[0])/2,(a[1]+d[1])/2]
   b+=line(a,d,ink,4.8)+line(a,d,ice,2)+head(a,mid,ice,8)
  }
  const breakEnds=directBreak||(!reading.ok&&reading.gap)
  if(breakEnds&&breakEnds.slice(0,2).every(visible)){
   const [a,d]=breakEnds.slice(0,2).map(at),l=hypot(d[0]-a[0],d[1]-a[1])||1,ux=(d[0]-a[0])/l,uy=(d[1]-a[1])/l
   b+='<g data-direct-gap="'+breakEnds.slice(0,2).join(':')+'">'
   for(let f of [.39,.61]){let x=a[0]+ux*l*f,y=a[1]+uy*l*f;b+=line([x-uy*5,y+ux*5],[x+uy*5,y-ux*5],amber,2)}
   b+='</g>'
  }b+='</g>'}
 if(leg&&!inspected)for(let i=1;i<leg.route.length;i++){
  const from=leg.route[i-1],to=leg.route[i]
  if(!visible(from)||!visible(to))continue
  const a=at(from),d=at(to),mid=d.map((n,j)=>(a[j]+n)/2)
  b+=line(a,d,ink,5)+line(a,d,ice,2.5)+head(a,mid,ice,10)
 }
 if(mech)for(let [i,j,,active] of m.rel)b+=ribbon(at(i),at(j),active?ice:dim,active,!g.prefs.reduce)
 let sorted=ids.sort((a,b)=>at(a)[2]-at(b)[2])
 for(let id of sorted){
  const p=preview?.old[id]||g.p[id],[x,y]=at(id),known=m.known.has(id)||!!preview
  if(y<low-80||y>high+80||x< -85||x>W+85)continue
  let hub=hubs.indexOf(id),focus=id===selected||id===obj,device=!!tools[id]&&!!options(g.s,id).length
  b+='<g opacity="'+(preview?.44:known?1:world?.46:.6)+'">'+miniature(p,project,scale,known,device,mode===0,hub,id===selected,id)+'</g>'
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
 let priority=id=>id===selected?100:id===g.at?92:id===obj?87:Object.hasOwn(worldAnchors,id)?71:m.reach.has(id)?51:m.known.has(id)?30:5
 let ordered=points.slice().sort((a,b)=>priority(b[0])-priority(a[0]))
 for(let [id,x,y,known] of ordered){
  let zh=world?(worldAnchors[id]??-1):hubs.indexOf(id)
  if(world&&zh<0&&id!==selected&&id!==g.at&&id!==obj&&s.zoom<1.65)continue
  if(!known&&!preview&&zh<0&&(world||mode===1&&s.zoom<1.3))continue
  let title=world&&zh>=0?regions[zh]:known||preview?names[id]:'未踏足'
  if(id===g.at)title=(onSpan?'近臺 · ':'你 · ')+names[id]
  if(forecastHinge&&id==='trussCurl')title='預計短鉸座'
  if(unfolded&&id===inspected&&known&&id!==g.at)title+='　'+signed(dz)
  if(id===obj&&id!==g.at)title='◇ '+(known?title:'目標區域')
  let fs=mobile||short?14:15,half=Math.max(22,fs*title.length/2+10),pad=Math.min(48,Math.max(scale*2.5,20))+12
  if(x< -12||x>W+12)continue
  for(let [dx,dy] of [[0,-pad],[0,pad],[half+17,0],[-half-17,0],[0,-pad-31],[0,pad+31]]){
   let X=clamp(x+dx,left+half+(short?62:0),right-half-49),Y=y+dy
   if(Y<low+22||Y>high-22||abs(X-x)>half+40||points.some(([other,px,py])=>other!==id&&abs(px-X)<half+9&&abs(py-Y)<21)||occupied.some(([a,d,w,h])=>abs(a-X)<w+half+5&&abs(d-Y)<h+23))continue
   let c=id===g.at?'white':id===obj?amber:mech&&known?ice:known?gold:dim
   occupied.push([X,Y,half,22]);if(!forecastHinge||id!=='trussCurl')hit.push([id,X,Y,half,22,known])
   overlay+=line([x,y],[X,Y],c,1,'',.63)+card(X,Y,title,c,fs)
   break
  }
 }
 body+='<g clip-path="url(#sky)">'+b+overlay+'</g>'
 const btn=(id,label,x,y,w,h,on=false,primary=false)=>{
  const name=({plus:'放大',minus:'縮小',home:'回正',me:'定位自己',pan:'平移',obj:'追蹤目標',nearby:'附近接點'})[id]||label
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
 body+=txt(left,headY+28,forecastHinge?'預演 · 安裝短鉸座':preview?(preview.applied?'結果 · ':'預演 · ')+preview.label:short?'星圖':'星儀地圖',short?18:22,cream,'start',true)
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
 if(preview){
  const pair=([i,j])=>names[i]+'–'+names[j]
  const face=upName(preview.old[preview.id].r)+' → '+upName(preview.p[preview.id].r)
  title=preview.label+' · '+(preview.old[preview.id].r!==preview.p[preview.id].r?face:preview.short)
  const routes=[...preview.added.map(e=>(forecastHinge&&e.includes('trussCurl')?'預計接通 ':'接通 ')+pair(e)),...preview.removed.map(e=>'斷開 '+pair(e))]
  if(preview.id==='c')note='金色點線是連動，不能走。'+(preview.next.claw?'回橋翻到倒面，倒庭才會移動。':'倒庭不再跟著橋移動。')
  else if(forecastHinge&&preview.added.some(e=>e.includes('trussCurl')))note=routes.join('　')
  else if(preview.changes?.length)note=preview.changes.map(row=>row.label).join('、')+' · '+preview.short
  else if(['n','g','m','k'].includes(preview.id))note=preview.note
  else if(routes.length)note=routes.join('　')
  else note=preview.note
 }else if(mech){
  const links=m.rel.filter(([a,b])=>!selected||a===selected||b===selected)
  title=links.length?(links[0][2]+' · '+(links[0][3]?'連動中':'已分離')):'還沒觀察到傳動關係'
  note=links.length>1?links[1][2]:'只記下你看過的機關。點選一座平台查看關聯。'
 }else if(reading){
  const used=g.visited.includes(inspected),here=inspected===g.at
  title=names[inspected]+' · '+(here?(onSpan?'近側平台':'所在平台'):directBreak&&reading.ok?'需要繞行':reading.ok?'目前可達':'尚未接通')
  const detail=options(g.s,inspected)
  const device=detail.length?(detail.some(q=>q.next)?'可操作':'裝置待接通'):'通行平台'
  const via=reading.ok?(here&&!onSpan?'此處':Math.round(reading.meters)+' m 沿路'):'中斷'
  note=via+' ｜ '+signed(dz)+' 高差 ｜ '+(used?device:'未踏足')
  if(!here){const close=s.focus===selected;act=close?'field-mark':'focus';desc=close?'看向現場':'聚焦'}
 }else if(leg&&(!selected||selected===obj||selected===leg.next)){
  title='目標 · '+names[goalInfo.id]+'　'+(leg.hint.index==null||goalInfo.stage?'前往':'操作')+' · '+names[obj]
  note=leg.next?leg.line:leg.cue
 }else if(selected){
  const known=m.known.has(selected)
  title=(known?names[selected]:'尚未踏足')+' · '+(selected===g.at?(onSpan?'近側平台':'你在這裡'):m.reach.has(selected)?'已接通':'尚未接通')
  note=known&&tools[selected]||'金線可走　灰虛線未接　青菱為機關'
  if(g.at!==selected&&known){act='focus';desc='聚焦'}
  if(!known&&m.gaps.some(([a,b])=>a===g.at&&b===selected||b===g.at&&a===selected)){act='field-mark';desc='看近岸'}
 }else{
  title=onSpan?'你在橋上 · 近側'+names[g.at]:'你在'+names[g.at]
  note='金線可走　灰虛線未接　青菱為機關'
 }
 if(!act&&!leg&&!preview&&!mech&&mode!==2){
  // A single invitation replaces a persistent legend/control stack. It only
  // appears inside the opened map and never covers the running game's HUD.
  act='nearby';desc='附近接點'
 }
 let space=inner-(act?126:28),size=mobile||short?14:16,chars=Math.floor(space/size)
 const clip=(str,n)=>str.length>n?str.slice(0,n-1)+'…':str
 body+=txt(left+14,noteY+(short?20:mobile?26:26),clip(title,chars),size,gold,'start')
 let cap=Math.floor(space/14)
 if(reading&&mobile&&!short){
  // A naïve character break turns "+12 m" into "+1" and "2 m". Keep each
  // measurement with its unit and label; Latin digits occupy less than a CJK cell.
  const width=t=>[...t].reduce((n,c)=>n+(/\s/.test(c)?4:/^[\u0021-\u007e]$/.test(c)?7.6:14),0)
  const rows=[];for(const token of note.split(' ｜ ')){
   const prev=rows.at(-1)||'',next=prev?prev+' ｜ '+token:token
   if(prev&&width(next)>space)rows.push(token);else if(rows.length)rows[rows.length-1]=next;else rows.push(next)
  }
  for(const [j,t] of rows.slice(0,2).entries())body+=txt(left+14,noteY+52+j*21,t,minText(t),cream,'start')
  function minText(t){return Math.min(14,14*space/Math.max(1,width(t)))}
 }else{
  body+=txt(left+14,noteY+(short?40:mobile?52:51),clip(note,mobile?cap*2:cap).slice(0,cap),14,cream,'start')
  if(mobile&&note.length>cap)body+=txt(left+14,noteY+73,clip(note.slice(cap),cap),14,cream,'start')
 }
 if(act)btn(act,desc,right-102,noteY+(bottom-noteY-44)/2,94,44,false,true)
 if(act!=='nearby'&&!preview&&!mech&&mode!==2)btn('nearby','接點',right-44,low+7+controls.length*49,44,44)
 s.buttons=buttonList;s.points=forecastHinge?points.filter(p=>p[0]!=='trussCurl'):points;s.labels=hit;s.known=m.known
 return body+'</svg>'
}
export function chartClick(g,s,x,y){
 for(let [k,a,b,w,h] of s.buttons)if(x>=a&&x<=a+w&&y>=b&&y<=b+h)return k
 // Give a precise tap on a physical platform centre precedence over neighbouring
 // label padding. Switching layers still separates genuinely stacked piers.
 const exact=s.points.map(([id,a,b])=>[id,hypot(x-a,y-b)]).sort((a,b)=>a[1]-b[1])[0]
 if(exact&&exact[1]<=7)return 'pin:'+exact[0]
 for(let [id,a,b,w,h,known] of s.labels)if(abs(a-x)<=w&&abs(b-y)<=h)return 'pin:'+id
 let first=s.points.map(([id,a,b])=>[id,hypot(x-a,y-b)]).sort((a,b)=>a[1]-b[1])[0]
 return first&&first[1]<Math.max(22,s.scale*2.5)?'pin:'+first[0]:null
}
export function chartAction(g,s,id){
 if(!id)return
 if(id==='close')return 'close'
 if(id==='field-mark'&&s.selected&&!s.preview&&!s.districts&&!s.nearby)return 'field-mark'
 if(id==='district-back'){s.districts=false;return}
 if(id==='district-prev'||id==='district-next'){s.districtPage=clamp(s.districtPage+(id==='district-next'?1:-1),0,(s.districtPages||1)-1);return}
 if(id.startsWith('district:')){const n=Number(id.slice(9));if(s.districtChoices?.includes(n)){s.districts=false;s.region=n;s.selected=null;s.focus=null;s.tracking=false;s.pivot=null;s.dx=s.dy=0;s.zoom=1}return}
 if(id==='nearby'){s.nearby=true;s.nearPage=0;s.onlyGaps=false;return}
 if(id==='near-gaps'){s.onlyGaps=!s.onlyGaps;s.nearPage=0;return}
 if(id==='near-step'){const target=directions(g).target;Object.assign(s,mapState(g,0,target),{nearby:false,onlyGaps:false,tracking:true});return}
 if(id==='near-back'){s.nearby=false;return}
 if(id==='near-prev'||id==='near-next'){s.nearPage=clamp(s.nearPage+(id==='near-next'?1:-1),0,(s.nearPages||1)-1);return}
 if(id.startsWith('near:')){s.nearby=false;s.tracking=false;s.selected=id.slice(5);return}
 const reset=()=>{s.dx=s.dy=0;s.focus=null;s.zoom=1;s.pivot=null}
 if(id.startsWith('mode')){
  Object.assign(s,mapState(g,+id.slice(4)));return
 }
 if(id==='home'){reset();s.pan=false;s.pitch=s.mode===2?.82:.63;s.yaw=s.mode===2?.22:-.53}
 if(id==='plus'||id==='minus')s.zoom=clamp(s.zoom*(id==='plus'?1.3:1/1.3),.42,8)
 if(id==='floor'){s.pivot=null;s.floor=s.floor>=.5?0:1}
 if(id==='pan')s.pan=!s.pan
 if(id==='region'){if(s.districtChoices?.length>hubs.length){s.districts=true;s.districtPage=0;return}reset();let choices=s.districtChoices||regions.map((_,i)=>i);s.region=choices[(choices.indexOf(s.region)+1)%choices.length];s.selected=null}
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
  if(s.mode===2&&!s.known.has(key)&&key!==goal(g).id&&s.districtChoices?.includes(zones[key])){Object.assign(s,mapState(g,1));s.region=zones[key];return}
  s.tracking=false;s.selected=s.selected===key?null:key
 }
}
export {txt,ring,box,line,poly,symbol,card,head,face,vec,ribbon,pt,ice,gold,cream,amber,ink,dim}
