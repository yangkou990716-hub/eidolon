// An unlocked district may still contain an unopened gallery behind it.
// A faint pin leaks its geometry even if it has no label. Check the real pins.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {install,load,ready,resize,$,sharp} from './runtime.mjs'
install();const {ui}=await load('interface.js'),{g}=ui,{names,journeyStart,options}=await load('instrument.js')
if(!names.echoPivot){console.log('No notch in this build, no nested-gallery result claimed.');process.exit(0)}
const old=process.env.EXPECT_OLD==='1',out=process.env.SHOTS,base={...journeyStart,water:2,echoLatch:0},rows=[]
if(out)mkdirSync(out,{recursive:true});await ready();ui.start(true)
for(const [W,H] of [[320,568],[390,844],[844,390]]){
 resize(W,H)
 for(const [tag,at,s,seen] of [
  ['before-far-bank','echoFork',base,['echoSill','echoFork']],
  ['observed-gap','echoRest',base,['echoSill','echoFork','echoGauge','echoRest']],
  ['entered-notch','echoToe',{...base,echoLatch:1},['echoSill','echoFork','echoGauge','echoRest','echoExit','echoPivot','echoToe']]
 ]){
  g.resetTo({at,s,count:19});g.visited=seen;g.prefs.mode=2;g.prefs.track=false;g.prefs.reduce=true;g.survey=false;g.intro=0
  for(const mode of [1,2]){
   ui.openMap(mode);const pins=ui.sheet.points.filter(x=>x[0].startsWith('echo')),has=id=>pins.some(x=>x[0]===id),known=id=>pins.find(x=>x[0]===id)?.[3]
   if(!old){
    if(tag==='before-far-bank'){for(const id of ['echoExit','echoPivot','echoToe','echoWall','echoFootSocket','echoSideSocket'])assert(!has(id),tag+mode+id)}
    if(tag==='observed-gap'){assert(has('echoExit')&&!known('echoExit'));for(const id of ['echoPivot','echoFootSocket','echoSideSocket'])assert(!has(id))}
    if(tag==='entered-notch'){assert(has('echoToe')&&known('echoToe'));assert(has('echoFootSocket')&&!known('echoFootSocket'));assert(!has('echoSideSocket'))}
   }
   if(out&&mode===1)await sharp(Buffer.from($('paper').innerHTML)).png().toFile(out+'/'+W+'x'+H+'-'+tag+'.png')
   rows.push({size:[W,H],tag,mode,pins:pins.map(([id,,,known])=>[id,known]),scale:ui.sheet.scale});ui.closeMap()
  }
 }
}
console.log(JSON.stringify({method:'official graph and atlas: true live floor, physically observable next socket versus unvisited parts of the same registered district; not sight/ray tests',rows},null,2))
