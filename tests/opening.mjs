// The HUD asks one question, while the journal still knows the full route.
import assert from 'node:assert/strict'
import {openingCue} from '../src/opening.js'
import {journeyStart,initial,options,bridges,area} from '../src/instrument.js'
import {goal,defaults} from '../src/navigation.js'

const g={s:journeyStart,at:'a',prefs:{...defaults},route:[],visited:['a']}
function see(stage,phrase){
 const task=goal(g)
 assert.equal(task.stage,stage)
 const cue=openingCue(g,task.stage,true)
 assert.match(cue,phrase)
 assert(cue.length<=16)
 assert.doesNotMatch(cue,/按「|掛鉤|切換導軌|走到/)
 for(const patch of [{survey:true},{observe:true},{offer:true},{preview:{}},{route:['o']},
  {prefs:{...defaults,mode:0}},{prefs:{...defaults,guide:false}},{prefs:{...defaults,track:false}},
  {s:initial}]){
  assert.equal(openingCue({...g,...patch},stage,true),'')
 }
}
const walk=at=>{
 assert(area(bridges(g.s),g.at).has(at))
 g.at=at
 g.result=null
}
const act=k=>{
 const next=options(g.s,g.at)[k].next
 assert(next)
 g.s=next
 g.result={id:g.at}
}
see(1,/搖桿/)
assert.match(openingCue(g,1,false),/WASD/)
walk('o');see(2,/預演/)
assert.doesNotMatch(openingCue({...g,prefs:{...defaults,preview:false}},2,true),/預演/)
act(1);see(3,/牆能走/)
act(1);see(3,/缺口/)
act(0);walk('w');see(4,/一截金線/)
walk('c');see(4,/鬆著/)
act(0);see(5,/繃緊/)
act(0);see(4,/脫鉤/)
act(0);walk('w');see(5,/圓環/)
walk('o');see(6,/哪條槽/)
act(1);see(6,/圓板/)
act(0);act(2);see(6,/落在/)
act(1);see(7,/金線/)
walk('b')
assert.equal(openingCue(g,7,true),'')
console.log('開場七步、提前翻面、脫鉤、錯槽及原引導分流通過')
