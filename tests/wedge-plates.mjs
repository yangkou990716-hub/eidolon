// Same source, framing and JPEG settings as tests/plates.mjs. Use the
// first live control at each site, including the two mobile platforms.
import {install,load,ready,sharp,$} from './runtime.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import {journeyStart,search,options} from '../src/instrument.js'
import {wedgeGraph} from '../src/wedge.js'
import {wedgeNames} from '../src/wedge-zone-rules.js'
import assert from 'node:assert/strict'

install(416,256)
const {ui}=await load('interface.js'),{ren}=await load('world.js'),{g}=ui
await ready()
ui.start(true);ren.setPixelRatio(1);ren.setSize(416,256,false)
let s=journeyStart
for(const [id,k] of search(s,'a',u=>u.link).list)s=options(s,id)[k].next
const plan=search(s,'wedgeSill',(u,a)=>u.wedgeStage===10&&a.has('hub'),5000,wedgeGraph)
const poses={
 wedgeSill:[-.64,.39,14],wedgeSaddle:[-.49,.55,12],wedgeLoad:[2.85,.46,15],
 wedgeNorth:[-.52,.64,13],wedgePocket:[-2.41,.58,11],wedgeJaw:[-.3,.46,12],
 wedgeLower:[1.1,.74,14],wedgeSight:[-.6,.48,10],wedgeWall:[.68,.59,13],
 wedgeAnchor:[.17,.54,14],wedgeCurl:[1.13,.45,16],wedgeUpper:[-1.14,.65,14]
}
const folder=process.env.PLATES,out={}
if(folder)mkdirSync(folder,{recursive:true})
for(const [id,k] of plan.list){
 if(!out[id]){
  g.resetTo({s,at:id,count:1})
  g.intro=0;g.manual=true;g.time=8
  const [yaw,pitch,distance]=poses[id]
  g.cy=g.yaw=yaw;g.pitch=g.cp=pitch;g.cz=g.zoom=distance
  for(let j=0;j<22;j++)g.step(1/12)
  g.city.detail(false,g.foot);g.photo(true)
  const jpeg=await sharp($('view').toBuffer('image/png')).resize(338,208).jpeg({quality:81}).toBuffer()
  out[id]='data:image/jpeg;base64,'+jpeg.toString('base64')
  if(folder)writeFileSync(folder+'/'+id+'.jpg',jpeg)
 }
 s=options(s,id)[k].next
}
assert.deepEqual(Object.keys(out).sort(),Object.keys(wedgeNames).sort())
writeFileSync('src/wedgePlates.js','// Rendered by tests/wedge-plates.mjs\nexport const wedgePlates='+JSON.stringify(out,null,1)+'\n')
