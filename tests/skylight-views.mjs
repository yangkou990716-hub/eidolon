// SRC=../eidolon-baseline/src node tests/skylight-views.mjs <directory>
// Capture three consecutive positions on each span with a locked camera.
// Only these offline views change the camera, never the shipping game.
import {mkdirSync} from 'node:fs'
import {install,load,ready,emit,sharp,$} from './runtime.mjs'
const target=process.argv[2]
if(!target)throw Error('Supply an output directory')
mkdirSync(target,{recursive:true})
const W=720,H=405
install(W,H)
const {ui}=await load('interface.js'),{g}=ui
const {cam,ren,v}=await load('world.js')
const {journeyStart,search,options}=await load('instrument.js')
await ready()
ui.start(true)
let s=journeyStart
for(const [id,k] of search(s,'a').list){
 if(id==='room')break
 s=options(s,id)[k].next
}
g.resetTo({s,at:'i',count:18});g.intro=0;g.manual=true
ren.setPixelRatio(1);ren.setSize(W,H,false)
g.time=6;g.step(.01)
emit('keydown','KeyD')
for(const [name,x] of [['mirror',-27],['skylight',-38]]){
 const images=[]
 for(let i=0;i<3;i++){
  let n=0
  while(g.pos.x>x+.55-i*.55){if(++n>140)throw Error('stalled');g.step(1/30)}
  const aim=v(x,13.25,-98)
  cam.position.copy(aim).add(v(-6.8,-2.9,4.55))
  cam.up.set(0,-1,0);cam.lookAt(aim);cam.updateMatrixWorld()
  g.city.trim(g.foot,g.at,0,g.time,null,true)
  g.photo(true)
  console.log(name,i,g.pos.toArray(),g.at)
  images.push({input:$('view').toBuffer('image/png'),left:0,top:i*H})
 }
 await sharp({create:{width:W,height:H*3,channels:3,background:'#143142'}}).composite(images).jpeg({quality:90}).toFile(target+'/'+name+'.jpg')
}
emit('keyup','KeyD')
