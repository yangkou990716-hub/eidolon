// Rebuild the illustrated field guide from the actual city, without the HUD.
import {install,load,ready,sharp,$} from './runtime.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import {initial,search,options,area,bridges} from '../src/instrument.js'
import {isWedge} from '../src/wedge-zone-rules.js'
import {tools} from '../src/navigation.js'
install(416,256)
const {ui}=await load('interface.js'),{ren}=await load('world.js'),{g}=ui
await ready()
ui.start(true);ren.setPixelRatio(1);ren.setSize(416,256,false)
const frames=[initial]
for(const [id,k] of search(initial,'a').list)frames.push(options(frames.at(-1),id)[k].next)
const poses={
 a:[.48,.56,14],o:[.36,.58,15],c:[-1.14,.51,12],n:[-.52,.68,16],u:[.66,.5,16],
 t:[.58,.48,13],g:[-.65,.57,14],m:[1,.6,14],room:[.76,.61,14],turn:[.15,.65,14]
}
const out={}
const folder=process.env.PLATES
if(folder)mkdirSync(folder,{recursive:true})
for(const id of new Set([...Object.keys(tools),'b','w','v'])){
 if(isWedge(id))continue
 let s=frames.find(s=>options(s,id).length&&area(bridges(s),id).size>1)
 if(!s)s=frames.find(s=>options(s,id).length)
 if(!s)s=frames.find(s=>area(bridges(s),id).size>1)
 if(!s)throw Error('Missing mechanism '+id)
 g.resetTo({s,at:id,count:1})
 g.intro=0;g.manual=true;g.time=8
 const [yaw,pitch,distance]=poses[id]??[-.45,.64,13]
 g.cy=g.yaw=yaw;g.pitch=g.cp=pitch;g.cz=g.zoom=distance
 for(let j=0;j<22;j++)g.step(1/12)
 g.city.detail(false,g.foot);g.photo(true)
 const jpeg=await sharp($('view').toBuffer('image/png')).resize(338,208).jpeg({quality:81}).toBuffer()
 out[id]='data:image/jpeg;base64,'+jpeg.toString('base64')
 if(folder)writeFileSync(folder+'/'+id+'.jpg',jpeg)
}
const header=`// Game views rendered by tests/plates.mjs
import {wedgePlates} from './wedgePlates.js'
export const plates={
 ...wedgePlates,`
writeFileSync('src/plates.js',header+JSON.stringify(out,null,1).slice(1)+'\n')
console.log(Object.keys(out).length,'game views')
