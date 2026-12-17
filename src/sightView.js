import {ring,line,card,txt,box,ice,gold,ink,cream,head} from './chart.js'
import {cam,clamp} from './world.js'

// Project the sights with the real 3D camera, including after rotation/resize.
export function sightView(g,W,H,mobile,margin){
 const s=g.sight,bank=s.selected
 const project=p=>{const t=p.clone().project(cam);return [(1+t.x)*W*.5,(1-t.y)*H*.5]}
 const cx=W/2,cy=H/2,size=clamp(Math.min(W,H)*.078,21,42)
 let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'">'
 const y=margin[0]+9,b=H-margin[2]-18
 const panel=(cy,label,c=cream)=>{
  let w=Math.min(W-22,label.length*15+28)
  return box(cx-w/2,cy-17,w,34,12,ink,.92)+txt(cx,cy+5,label,Math.min(15,(w-22)/label.length),c)
 }
 svg+=panel(y+18,s.parallax?(s.station==='f'?'北渠高臺':'分水盤低臺')+'　／　三環斜橋':'分水盤　／　對景接橋',gold)
 const blocked=s.blocked
 const joined=b=>s.parallax?g.s.lens===2-b.index:g.s.slide===b.index
 const help=blocked||(!bank?(mobile?'左右拖曳，讓準星套住對岸的環':'拖曳或按 A、D，讓準星套住對岸的環'):
  bank.gap>.035?'三環錯開，換到另一座圓臺再看':joined(bank)?'此岸已接通':s.held?'放開後保持對準，渡槽就會移動':(s.parallax?'三環重疊 · 斜橋接向':'渡槽正在鎖定')+bank.name)
 svg+=panel(y+57,help,blocked?'#ffbba0':ice)
 for(const p of s.banks){
  let [x,h]=project(p.far),[u,v]=project(p.near)
  const connected=joined(p),c=connected?gold:ice
  if(s.parallax){
   const m=project(p.middle)
   svg+=line([x,h],m,gold,2,'4 4')+line(m,[u,v],gold,2,'4 4')+ring(...m,size*.45,gold,2)
  }
  const label=p.name+(connected?' · 已接通':'')
  const w=label.length*7+16
  if(x<0||x>W){
   const d=x<0?-1:1
   x=d<0?margin[3]+w+18:W-margin[1]-w-18
   svg+=head([x,h],[x+d*(w+12),h],c,11)+card(x,h,label,c,14)
   continue
  }
  const foot=project(p.far.clone().setY(g.p[p.id].y))
  svg+=line([x,h],foot,c,2,'2 4')+ring(x,h,size*.76,ink,6)+ring(x,h,size*.76,c,3)
  svg+=ring(u,v,size*.58,c,2,'none',.96,'4 5')
  const ly=Math.min(b-68,h+size+28)
  svg+=card(clamp(x,w+4,W-w-4),ly,label,c,14)
 }
 const c=bank?ice:cream
 svg+=ring(cx,cy,size,ink,6)+ring(cx,cy,size,c,2)
 for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const a=[cx+i*size*.86,cy+j*size*.86],b=[cx+i*size*1.25,cy+j*size*1.25]
  svg+=line(a,b,ink,5)+line(a,b,c,2)
 }
 if(s.charge)svg+='<circle cx="'+cx+'" cy="'+cy+'" r="'+(size+6)+'" fill="none" stroke="'+ice+'" stroke-width="5" pathLength="1" stroke-dasharray="'+s.charge+' 1" transform="rotate(-90 '+cx+' '+cy+')"/>'
 const x=W-margin[1]-130
 svg+=box(x,b-44,112,44,15,ink,.94,gold)+txt(x+56,b-17,'退出對景',15)
 return {svg:svg+'</svg>',boxes:[['act0',x,b-44,112,44]]}
}
