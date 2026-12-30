import {arrows,currentCourt,courts} from './xuanshi.js'

// Keep the engraving fixed in world coordinates even as the camera rolls.
// The viewer can compare the same cells before a flip and in its preview.
export function courtPanel({box,txt,ring,line,symbol,ink,cream,dim,gold,ice}){
 return (s,x,y,w,small=false,preview=false,header=0)=>{
  const b=currentCourt(s),cell=small?16:21,size=cell*5
  const [face,white,bronze]=b.target
  const xy=i=>[x+7+(i%5+.5)*cell,y+7+(Math.floor(i/5)+.5)*cell]
  const square=(i,c,fill=c)=>{
   const [u,v]=xy(i),r=cell*.37
   return box(u-r,v-r,r*2,r*2,2,fill,.96,c,1)
  }
  let svg='<g data-court="'+b.id+'">'+box(x,y-header,w,size+14+header,10,ink,.96,ice,.64)
  for(let j=0;j<=5;j++){
   const a=x+7,d=y+7,p=j*cell
   svg+=line([a+p,d],[a+p,d+size],dim,.8,'',.52)+line([a,d+p],[a+size,d+p],dim,.8,'',.52)
  }
  if(b.id==='wing'&&s.stop<5)for(const i of [1,11])svg+=square(i,ice)
  for(const i of b.walls)svg+=square(i,dim)
  if(b.shutter){
   svg+=square(b.shutter[s.stop],ice)+square(b.shutter[1-s.stop],ice,ink)
   const [u,v]=xy(b.shutter[s.stop])
   svg+=line([u-3,v],[u+3,v],ink,2)
  }
  if(b.arrow){
   const [u,v]=xy(b.arrow[0])
   svg+=txt(u,v+5,arrows[b.arrow[1]],cell,ice)
  }
  svg+=symbol(...xy(white),ice,cell*.46)
  if(bronze!=null)svg+=ring(...xy(bronze),cell*.43,ice,1.7)
  const weight=(i,c,on)=>ring(...xy(i),cell*(on ? .24 : .31),ink,1,c)
  svg+=weight(s.stone,cream,s.stone===white)
  if(s.copper>=0)svg+=weight(s.copper,gold,s.copper===bronze)
  const label=(v,t,c=cream,fs=14)=>txt(x+size+19,y+v,t,Math.min(fs,(w-size-26)/t.length),c,'start')
  const gap=small?20:26
  svg+=label(gap+1,(preview?'落點':'石槽')+' '+(s.court+1)+' / '+courts.length+'　'+b.title,cream,16)
  svg+=label(gap*2+1,'重力 '+arrows[s.tilt]+'　出口 '+arrows[face],ice,16)
  svg+=label(gap*3+1,'白石 → ◇'+(bronze!=null?'　銅石 → ○':''),cream)
  svg+=label(gap*4+1,b.hint,ice)
  return svg+'</g>'
 }
}
