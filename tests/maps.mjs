import fs from 'node:fs'
fs.mkdirSync('../qa',{recursive:true})
import {install,load,ready,sharp} from './runtime.mjs'
install()
const {Passage}=await load('passage.js'),{mapState,mapView}=await load('chart.js')
let g=new Passage()
await ready();g.start(true);g.prefs={mode:1,track:true}
for(let [i,id,W,H] of [[0,null,390,844],[0,'o',390,844],[1,null,844,390],[2,null,1366,768],[3,null,430,932]]){
 if(i===3)g.visited.push('o','w','c','b','n','l','u','p','j','t')
 let m=mapState(g,i,id)
 const svg=mapView(g,m,W,H)
 await sharp(Buffer.from(svg)).png().toFile('../qa/map'+i+(id||'')+'.png')
}
