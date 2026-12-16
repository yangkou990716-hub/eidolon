import {zones,names,regions,options,area,mod} from './instrument.js'
import {goal,tools,relationships,upName,intro,has,localModel} from './navigation.js'
import {txt,ring,box,line,poly,symbol,card,head,face,vec,ribbon,pt,ice,gold,cream,amber,ink,dim,glyph} from './chart.js'
import {cam,v,clamp} from './world.js'

const {min,max,round,sin,cos,PI}=Math
const cut=(text,n)=>text.length>n?text.slice(0,n-1)+'…':text
export function dial(g,W,H,mobile,status,caption,actions,labels,press,margin=[0,0,0,0]){
 const low=H<510,p=W<625,m=g.prefs.mode,ob=goal(g),watch=g.observe,pr=g.preview
 const left=max(p?14:low?16:28,margin[3]+6),right=W-max(p?11:low?16:28,margin[1]+6)
 const y=max(low?7:p?16:22,margin[0]+5),bottom=H-max(p?23:low?12:23,margin[2]+5)
 const boxes=[],z=g.s.final?5:zones[g.at],at=g.at
 const safe=(k,x,y,w,h)=>boxes.push([k,round(x),round(y),round(w),round(h)])
 const put=([x,y,z])=>{const d=v(x,y,z).project(cam);return [(1+d.x)*W/2,(1-d.y)*H/2,d.z]}
 const loc=(id,h=.21)=>put(face(g.p[id],0,h,0))
 const visible=([x,y,d])=>Math.abs(d)<1&&x>=-100&&x<W+100&&y>0&&y<H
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
   for(let [a,b,,active] of relationships(g))if(visible(loc(a))&&visible(loc(b))&&(reach.has(a)||reach.has(b)))o+=ribbon(loc(a),loc(b),active?ice:dim,active,!reduced)
   for(let i of reach){
    const av=options(g.s,i)
    if(!visible(loc(i)))continue
    let c=av.length?av.some(x=>x.next)?ice:dim:gold
    o+=loop(i,2.72,c)
    if(av.length&&i!==g.at){let d=loc(i,.82);o+=symbol(d[0],d[1],c,7)}
   }
  }
  if(!pr&&(intro(g)&&ob.stage<5||m===0)&&g.prefs.track&&reach.has(ob.id)&&ob.id!==g.at)o+=loop(ob.id,2+beat*.28,gold)
  o+='</g><g>'
  if(pr){
   if(!pr.blocked){
    for(let i of pr.affected){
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
 if(g.survey&&!pr&&!watch&&!g.anim&&!g.ending)o+=ring(V[0],V[1],15,ink,4)+ring(V[0],V[1],15,ice,2)
 o+=box(0,0,W,low?121:p?169:184,0,'url(#haze)')
 const buttons=p?['map','help','pause']:['undo','overview','map','help','pause'],gap=p?48:53
 const edge=right-(buttons.length-1)*gap-44
 const title=regions[z]+'  ·  '+names[at]
 const fs=min(low?16:p?17:21,Math.floor((edge-left-4)/title.length))
 o+=txt(left,y+18,title,fs,cream,'start',true)
 // World Y distinguishes stacked floors even on a vertical or inverted wall.
 const level=round(g.pos.y)
 const sub=g.anim?(g.anim.kind==='hinge'?'重力旋轉中':'機關運轉中'):upName(g.p[at].r)+(watch?'  /  觀察中':g.survey?' · 高度 '+level+' m · '+exits.length+' 個出口':g.persisted===false?'  /  暫存於本頁':g.time-g.savedAt<1.86?'  /  已存檔':'')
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
  let shown=g.prefs.track&&m!==2,content=shown?ob.title:'目標',size=p||low?14:16,width=min((content.length+2)*size+33,right-left-6)
  let cy=y+53
  o+=box(left,cy,width,34,10,ink,.86,gold,.18)+symbol(left+16,cy+17,amber,6)+txt(left+32,cy+22,content,size,cream,'start')+txt(left+width-13,cy+22,shown?'−':'＋',14,gold)
  safe('track',left,cy-4,width,44)
  if(!low&&(watch||m===0||zones[at]>0&&!intro(g)&&m!==2)&&!pr){
   let info=watch?(tools[g.inspect||at]||'金線可走，青菱可操作，灰線尚未接通。'):status.split('\n')[0]
   o+=txt(left,y+109,cut(info,Math.floor((right-left)/14)),14,watch?ice:cream,'start')
  }
 }else safe('track',-80,-80,44,44)
 let count=actions.length,bar=p?min(W-128,270):mobile?min(W-184,520):min(W-240,670)
 let rows=p&&count>=3?2:1,cols=Math.ceil(count/rows)||1
 let width=min(count===1?192:count>=3?135:161,Math.floor((bar-(cols-1)*7)/cols)),height=p?47:low?44:52
 let start=mobile?right-(width+7)*cols+7:W*.5-((width+7)*cols-7)*.5
 let obsX=mobile&&!p?left+115:mobile?right-76:left,obsY=mobile&&p?bottom-rows*(height+7)-47:bottom-45
 let capY=bottom-(low?75:p?rows*(height+7)+78:87)
 if(!g.anim&&!g.ending){
  o+=box(obsX,obsY,76,45,22,watch?'#185965':ink,.9,ice,.8)+ring(obsX+19,obsY+21,7,ice,1.45)+ring(obsX+19,obsY+21,2,'none',0,ice)+txt(obsX+49,obsY+27,'觀察',14,ice)
  safe('observe',obsX,obsY,76,45)
 }else safe('observe',-120,-120,76,45)
 let text=pr?pr.blocked||'預演 · '+pr.note+'　／　'+upName(pr.p[at].r):watch&&g.inspect?names[g.inspect]+' · '+(tools[g.inspect]||'這裡是通行平台。'):g.offer?'需要一點方向嗎？':caption
 if(!text&&!watch&&!g.survey&&!g.anim&&!g.route.length&&intro(g))text=ob.note
 if(!text&&!watch&&!g.survey&&!g.anim&&!g.route.length&&m===0&&ob.note)text=ob.note
 let occupied=[[V[0],V[1]-27,p?41:45,58]]
 for(let [id,x,Y,label,cls] of labels){
  const isGoal=id===ob.id&&g.prefs.track&&m!==2,ghost=cls.includes('ghost'),here=cls.includes('here'),device=!!options(g.s,id).length
  const size=p?14:15,w=label.length*size+(device?37:21),c=ghost?dim:isGoal?gold:device?ice:cream
  x=clamp(x,left+w/2,right-w/2)
  let maxY=(text||watch)?capY-(text&&text.length>Math.floor((right-left-34)/(p||low?14:16))?72:52):mobile&&p?obsY-28:bottom-height-33
  let valid=false
  const offsets=g.survey?[-w/2-59,w/2+59,0]:[0,-w-4,w+4]
  for(let dx of offsets)for(let shift of [0,-47,47,-94,94]){
   if(valid)break
   let a=x+dx,b=clamp(Y+shift,y+(low?117:144),maxY)
   if(b<y+(low?116:135)||a-w/2<left||a+w/2>right||occupied.some(([u,v,r,t])=>Math.abs(u-a)<r+w/2+5&&Math.abs(v-b)<t+23))continue
   x=a;Y=b;valid=true
  }
  if(!valid||here||pr){safe('pin_'+id,-150,-70,68,44);continue}
  occupied.push([x,Y,w/2,22])
  const a=loc(id)
  if(visible(a)&&Math.hypot(x-a[0],Y-a[1])<202){
   o+=line([x,Y],a,c,1.2,'',.86)+ring(a[0],a[1],4,c,1.5,ink)
  }
  o+=box(x-w/2,Y-16,w,32,14,ghost?'#10252f':ink,.86,c,.36)
  if(device)o+=symbol(x-w/2+13,Y,c,5)
  o+=txt(x+(device?7:0),Y+5,label,size,c)
  safe('pin_'+id,x-w/2,Y-22,w,44)
 }
 for(let [j,a] of actions.entries()){
  let x=start+(width+7)*(j%cols),Y=bottom-(rows-Math.floor(j/cols))*(height+6)+6
  let active=press===j,bright=!a.blocked&&!!ob.stage&&ob.stage<5&&count===1&&!g.route.length
  let c=bright?ink:a.blocked?'#b7c3ca':cream
  o+=box(x,Y,width,height,12,bright?gold:active?'#296376':ink,.95,a.blocked?dim:gold,a.blocked?.2:.54)
  let extra=a.key&&!mobile?16:0
  if(extra){o+=ring(x+23,Y+height/2,13,bright?ink:gold,1)+txt(x+23,Y+height/2+5,a.key,15,c)}
  o+=txt(x+width/2+extra,Y+height/2+6,a.label,min(p||low?15:17,Math.floor((width-extra*2-5)/a.label.length)),c)
  safe('act'+j,x,Y,width,height)
 }
 if(g.anim){
  let a=g.anim,title=a.kind==='duet'?'雙弦橋 · 下弦門與離合臺':a.duration===6.3?'鉸橋翻轉 · 牆面正在轉成地板':a.label
  let w=max(174,title.length*15+32),Y=bottom-25
  o+=box(W/2-w/2,Y-20,w,40,18,ink,.89,gold)+txt(W/2,Y+5,title,15,gold)+line([W/2-w/2+14,Y+14],[W/2-w/2+14+(w-28)*a.fraction,Y+14],gold,2)
 }
 if(text&&!g.anim&&!g.ending){
  let fs=p||low?14:16,n=Math.max(12,Math.floor((right-left-34)/fs))
  const short=cut(text,n*2)
  let lines=Math.min(2,Math.ceil(short.length/n))
  if(lines===2){
   const limit=n
   n=Math.ceil(short.length/2)
   while(n<limit&&'，。！？、」） ·'.includes(short[n]))n++
  }
  let a=min(n,short.length)*fs+29
  if(g.offer&&!pr&&!watch){
   let x=W/2-131
   o+=box(x,capY-23,262,46,18,ink,.96,gold)+txt(x+77,capY+5,text,15)+txt(x+180,capY+5,'看看',15,ice)+txt(x+236,capY+5,'略過',15,dim)
   safe('ask',x+149,capY-22,61,44);safe('skip',x+211,capY-22,48,44)
  }else{
   o+=box(W/2-a/2,capY-19-(lines-1)*21,a,37+(lines-1)*21,12,ink,.9,pr?ice:gold,.23)
   for(let j=0;j<lines;j++)o+=txt(W/2,capY+5-(lines-1-j)*21,short.slice(j*n,(j+1)*n),fs,pr?ice:cream)
  }
 }
 if(!g.offer||pr||watch){safe('ask',-160,-60,50,44);safe('skip',-160,-60,50,44)}
 return {svg:o+'</svg>',boxes}
}
