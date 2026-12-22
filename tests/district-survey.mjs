// Run normally against main or with SRC pointing at a private combined checkout.
// Optional well fixtures are explicitly skipped when that chapter is absent.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {install,load,ready,resize,compose,sharp,$,emit} from './runtime.mjs'
install();const {ui}=await load('interface.js'),{g}=ui;const {ren}=await load('world.js'),{districtIndex,localSockets}=await load('chart.js'),{initial,journeyStart,regions,names,zones,poses,bridges,area}=await load('instrument.js')
await ready();ui.start(true)
const v=Array.from({length:110},(_,i)=>'s'+i),pp=Object.fromEntries(v.map((id,i)=>[id,{x:i,y:i%6,z:i}])),zz=Object.fromEntries(v.map((id,i)=>[id,Math.floor(i/10)]))
const reg=Array.from({length:11},(_,i)=>'區'+i),orig=reg.slice(0,6).map((r,i)=>v[i*10])
const fake=districtIndex(pp,zz,reg,orig,['s71','s91'],new Set(['s0','s104']))
assert.deepEqual(fake.map(q=>q.n),[0,1,2,3,4,5,7,9,10])
// At 320 px each real gravity setting is inspected without automatic solving.
resize(320,568)
for(const roll of [0,1,2]){
 g.resetTo({at:'o',s:{...journeyStart,roll,claw:1},count:3});g.visited=['a','o'];g.prefs.mode=2;g.prefs.track=false;g.prefs.reduce=true
 ui.openMap(0);const frozen=JSON.stringify([g.s,g.pos,g.route]);ui.mapCommand('nearby')
 assert($('paper').innerHTML.includes(['正面','左壁','倒面'][roll]));ui.mapCommand('near-gaps')
 assert($('paper').innerHTML.includes('缺口讀數'));assert(!$('paper').innerHTML.includes('操作 ·'))
 for(const [id,x,y,w,h] of ui.sheet.buttons)assert(w>=44&&h>=44&&x>=0&&y>=0&&x+w<=320&&y+h<=568,'320 '+id)
 ui.mapCommand('near-step');assert(ui.sheet.tracking&&!ui.sheet.nearby);assert.equal(JSON.stringify([g.s,g.pos,g.route]),frozen);ui.closeMap()
}
if(!names.echoFork){console.log('110-position index stress passed; echo well not installed in this branch. No new district claimed.');process.exit(0)}
const out=process.env.SHOTS;if(out)mkdirSync(out,{recursive:true})
const save=()=>JSON.stringify([g.snapshot(),g.pos,g.route,g.stack]);let findings=[]
for(let [w,h] of [[390,844],[844,390],[320,568]]){
 resize(w,h);ren.setPixelRatio(1);ren.setSize(w,h,false)
 const state={...journeyStart,water:2,echoDeck:0,echoLatch:0}
 const set=(at,s,visited)=>{g.resetTo({at,s,count:18});g.visited=visited;g.prefs.track=false;g.prefs.mode=2;g.prefs.reduce=true;g.recent=null;g.offer=false;g.time=20;g.survey=false;g.yaw=g.cy=-.56;ui.say('',0);ui.refresh();ui.pins()}
 const img=async label=>{if(out)await sharp(Buffer.from($('paper').innerHTML)).png().toFile(out+'/'+w+'x'+h+'-'+label+'.png')}
 set('a',{...state,water:0},['a']);ui.openMap(2);assert(!ui.sheet.districtChoices.includes(zones.echoFork));assert(!ui.sheet.points.some(([k])=>k==='echoExit'));ui.closeMap()
 set('echoFork',state,['a','j','echoSill','echoFork']);ui.openMap(1)
 assert(ui.sheet.districtChoices.includes(zones.echoFork))
 ui.mapCommand('region');assert($('paper').innerHTML.includes('data-survey-leaf="districts"'));assert($('paper').innerHTML.includes('鐘芯回聲井')||ui.sheet.districtPages>1)
 // Activate the visible district key through the real keyboard-accessible map control.
 while(!ui.sheet.buttons.some(([id])=>id==='district:'+zones.echoFork)){assert(ui.sheet.buttons.some(([id])=>id==='district-next'));ui.mapCommand('district-next')}
 await img('district-index');ui.mapCommand('district:'+zones.echoFork);assert.equal(ui.sheet.region,zones.echoFork);ui.closeMap()
 ui.openMap(0);const before=save();ui.mapCommand('nearby');let page=$('paper').innerHTML;assert(page.includes('量鐘臺')&&page.includes('高 12 m'));await img('well-footstairs')
 ui.mapCommand('near:echoGauge');ui.mapCommand('floor');assert($('paper').innerHTML.includes('data-route-to="echoGauge"'));await img('well-stair-layer');ui.closeMap();assert.equal(before,save())
 set('echoFork',{...state,echoDeck:1},['j','echoSill','echoFork']);ui.openMap(0);const untouched=save();ui.mapCommand('nearby');ui.mapCommand('near-gaps')
 assert($('paper').innerHTML.includes('直達未接，可繞行'));await img('well-detour-list')
 ui.mapCommand('near:echoLift');assert($('paper').innerHTML.includes('需要繞行'));assert($('paper').innerHTML.includes('data-route-to="echoLift"'));assert($('paper').innerHTML.includes('data-direct-gap="echoFork:echoLift"'));assert.deepEqual(g.route,[]);assert($('paper').innerHTML.includes('+12 m 高差'));assert($('paper').innerHTML.includes('52 m 沿路'));await img('well-detour-map');ui.closeMap();assert.equal(untouched,save())
 set('echoLift',{...state,echoDeck:1},['j','echoFork','echoLift']);ui.openMap(0);ui.mapCommand('nearby')
 assert($('paper').innerHTML.includes('上層圍廊'));assert($('paper').innerHTML.includes('同高'))
 ui.closeMap();set('echoRest',state,['echoRest']);ui.openMap(0);ui.mapCommand('nearby')
 assert($('paper').innerHTML.includes('未接')&&!$('paper').innerHTML.includes('聲箍棧'));await img('well-unknown');ui.closeMap()
 set('echoRest',{...state,echoLatch:1},['echoRest']);ui.openMap(0);ui.mapCommand('nearby');assert($('paper').innerHTML.includes('聲箍棧'));await img('well-open');ui.closeMap()
 findings.push({size:[w,h],unknownRegionHidden:true,wellIndex:zones.echoFork,trueStairGain:g.p.echoGauge.y-g.p.echoFork.y,raisedDeck:g.p.echoBank.y-(g.p.echoLift.y+12),lockGatesTested:['closed','open']})
}
console.log(JSON.stringify({method:'CPU source integration, same synthetic checkpoint under changed mechanical state; not a blind player',findings},null,2))
