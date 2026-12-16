import {zones,names,regions,titles} from './instrument.js'
// Vector layer. Every hit box is a real HTML button with the same coordinates.
// Nameplates and operating labels are rendered from the live command objects.
export function dial(g,W,H,mobile,status,caption,actions,labels,press,margin=[0,0,0,0]){
 const low=H<510,p=W<625,base=p?13:low?14:Math.min(18,Math.round(H*.024)+2)
 const left=Math.max(p?14:low?15:26,margin[3]),right=W-Math.max(p?11:low?15:26,margin[1])
 const y=Math.max(low?9:p?16:21,margin[0]),bottom=H-Math.max(p?26:low?14:23,margin[2])
 const gold='#ffdc97',paper='#fff4d9',night='#0c1925',boxes=[]
 const z=g.s.final?5:zones[g.at],num=['I','II','III','IV','V','VI'][z]
 let o='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'"><defs><linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#071522" stop-opacity=".74"/><stop offset="1" stop-color="#08131e" stop-opacity="0"/></linearGradient></defs>'
 function rect(x,y,w,h,r=5,c=night,a=.76,stroke=gold,sa=.4){
  o+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" fill-opacity="'+a+'" stroke="'+stroke+'" stroke-opacity="'+sa+'"/>'
 }
 function text(x,y,str,size=base,c=paper,align='middle',font='Noto Sans CJK TC, PingFang TC, sans-serif'){
  o+='<text fill="'+c+'" x="'+x+'" y="'+y+'" font-family="'+font+'" font-size="'+size+'" text-anchor="'+align+'">'+str+'</text>'
 }
 function box(id,x,y,w,h){boxes.push([id,Math.round(x),Math.round(y),Math.round(w),Math.round(h)])}
 rect(0,0,W,low?113:p?168:178,0,'url(#haze)',1,'none',0)
 let name=regions[z],where=names[g.at],legend=num+'   /   '+titles[z].toUpperCase()
 text(left,y+11,legend,p?10:12,gold,'start','Georgia, serif')
 text(left,y+(p?36:38),name,p?19:22,paper,'start','Noto Serif CJK TC, serif')
 text(left+(p?86:101),y+(p?35:37),where+'  ›',p?13:15,gold,'start')
 box('chapter',left-5,y-5,p?193:240,52)
 let gap=p?45:51
 for(let [i,k] of ['undo','overview','help','pause'].entries()){
  let x=right-22-(3-i)*gap,Y=y+20
  let title=['↶','◉','?','Ⅱ'][i]
  rect(x-20,Y-20,40,40,20,g.survey&&i===1?'#865e2d':night,.57,paper,.41)
  let path=['M8 14a9 9 0 1 1 1 9 M7 6v8h8','M3 16Q16 1 29 16Q16 31 3 16ZM20 16A4 4 0 1 1 12 16A4 4 0 1 1 20 16','M5 16a11 11 0 1 1 22 0a11 11 0 1 1 -22 0M10 22l4-8 8-4-4 8Z','M12 9V23M20 9V23'][i]
  o+='<path transform="translate('+(x-16)+' '+(Y-16)+')" d="'+path+'" fill="none" stroke="'+(!i&&!g.stack.length?'#a29b91':paper)+'" stroke-width="'+(i===3?2.45:1.6)+'" stroke-linejoin="round"/>'
  box(k,x-22,Y-22,44,44)
 }
 if(!g.anim&&!g.survey){
  for(let [j,l] of status.split('\n').entries())text(left,y+(low?58:63)+j*(p?17:20),l,p?12:low?13:14,paper,'start')
 }
 if(g.persisted===false||g.time-g.savedAt<2.3&&!g.anim)
  text(right,y+62,g.persisted===false?'暫存於本頁':'✓  已存檔',p?11:13,gold,'end')
 for(let [id,x,Y,txt,cls] of labels){
  let size=p?12:14,w=txt.length*size+17
  rect(x-w/2,Y-14,w,28,14,cls.includes('here')?'#6f4426':night,.72,cls.includes('ghost')?paper:gold,.52)
  text(x,Y+5,txt,size,cls.includes('ghost')?'#c0c7d0':gold)
  box('pin_'+id,x-w/2,Y-18,w,36)
 }
 let count=actions.length,bar=p?Math.min(W-137,260):mobile?Math.min(W-180,510):Math.min(W-40,640)
 let rows=p&&count>=3?2:1,cols=Math.ceil(count/rows)||1
 let width=Math.min(count===1?202:count>=3?133:162,Math.floor((bar-(cols-1)*7)/cols)),height=p?46:low?44:52
 let start=mobile?right-(width+7)*cols+7:W*.5-((width+7)*cols-7)*.5
 for(let [j,a] of actions.entries()){
  let x=start+(width+7)*(j%cols),Y=bottom-(rows-Math.floor(j/cols))*(height+6)+6
  let active=press===j
  rect(x,Y,width,height,7,active?'#945d31':night,a.blocked?.69:.88,a.blocked?'#cad0d1':gold,a.blocked?.32:.79)
  let extra=a.key&&!mobile?16:0
  if(extra){
   rect(x+10,Y+height/2-13,26,26,13,night,.15,gold,.62)
   text(x+23,Y+height/2+5,a.key,15,gold)
  }
  text(x+width/2+extra,Y+height/2+5,a.label,Math.min(base+1,Math.floor((width-extra*2-6)/a.label.length)),a.blocked?'#bbc0c1':paper)
  box('act'+j,x,Y,width,height)
 }
 if(g.anim){
  let y=bottom-17,l=g.anim.label
  rect(W/2-83,y-17,166,35,18,night,.66,gold,.3)
  text(W/2,y+5,l,14,gold)
  let w=128*g.anim.fraction
  rect(W/2-64,y+13,w,1,0,gold,1,'none',0)
 }
 if(caption&&!g.survey&&!g.anim){
  let fs=p?14:low?13:16,max=Math.floor((W-(low?400:60))/fs)
  max=Math.max(12,max)
  let rows=Math.ceil(caption.length/max),y=bottom-(low?72:mobile?116:81)
  let w=Math.min(caption.length,max)*fs+30
  rect(W/2-w/2,y-19-(rows-1)*(fs+5),w,fs+18+(rows-1)*(fs+5),6,night,.71,gold,.1)
  for(let j=0;j<rows;j++)text(W/2,y+3-(rows-j-1)*(fs+5),caption.slice(j*max,j*max+max),fs,paper)
 }
 return {svg:o+'</svg>',boxes}
}
