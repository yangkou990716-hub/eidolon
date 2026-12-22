// Unit/readability regression. The release report separately records the complete
// 171 directed approaches using actual pointer projections and normal controls.
import {install,ready,load} from './runtime.mjs'
import {levels} from '../src/atlas.js'
import {watchI,watchII} from '../src/legacyText.js'
import assert from 'node:assert/strict'
install(390,844,'#II')
const {Voyage}=await load('voyage.js'),{cam,v}=await load('world.js')
await ready()
const j=new Voyage(()=>{},true);j.chart.style??={}
assert.equal(watchI.length,4);assert.equal(watchII.length,15)
let cases=0
for(const [i,l] of levels.entries()){
 j.load(i,true)
 for(let t=0;t<160;t++){j.update(t/30,1/30,0,0,0);j.camera(1/30,0,0,.63,16)}
 const sig=()=>JSON.stringify([j.state,j.x,j.y,j.z,j.roll,j.data.total,j.at,j.stack,j.data.found,cam.matrixWorld.elements])
 const b=sig(),r=j.fieldRelation(),branch=j.fieldRelation(true)
 assert(r.length>8&&branch.length>8);assert.equal(sig(),b);assert.doesNotMatch(r+' '+branch,/按一次|向[左右]轉|走到第|左箭頭|右箭頭|平台 undefined|平臺 undefined/)
 let old=j.city.isles.map(x=>x.g.visible);j.city.isles.forEach(x=>x.g.visible=false)
 assert.match(j.fieldRelation(),/看不到/);assert.match(j.fieldRelation(true),/不標方向/);j.city.isles.forEach((x,k)=>x.g.visible=old[k]);cases+=3
}
console.log('optional field relationships: no state mutation; unseen interiors do not name a way, '+cases+' cases')
