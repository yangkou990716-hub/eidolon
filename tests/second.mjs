import {install,load,ready,$} from './runtime.mjs'
import {levels} from '../src/atlas.js'
import {solve,change} from '../src/kinetics.js'
import assert from 'node:assert/strict'
install(844,390,'#II')
const {Voyage}=await load('voyage.js')
const game=new Voyage(()=>{},true)
await ready()
let frames=0
const until=fn=>{
 let n=0
 do{
  game.update(++frames/24,1/24,0,0,0)
  if(++n>=2400)throw Error('超時 '+[game.index,game.at,game.x,game.z])
 }while(!fn())
}
for(let [i,l] of levels.entries()){
 game.load(i,true,i>0)
 for(const line of [l.name,l.legend,l.clue,l.record,$('number').textContent,game.hint()].filter(Boolean)){
  assert.match(line,/[一-龥]/)
  assert.doesNotMatch(line,/[A-Za-z]{4,}/)
 }
 const {answer}=solve(l,l.initial,0,l.goal,true)
 for(let [id,dir] of answer){
  game.go(id)
  until(()=>!game.route.length)
  assert.equal(game.at,id)
  let next=change(l,game.state,id,dir)
  game.windUp(dir)
  assert(game.anim)
  until(()=>!game.anim)
  assert.deepEqual(game.state,next)
 }
 game.go(l.goal)
 if(l.final){
  until(()=>game.final===1)
  game.go(l.goal)
  until(()=>game.ending>9)
  assert(game.data.won)
 }else until(()=>game.exit===1)
 console.log(i+1,l.name,answer.length)
}
assert.equal(game.data.reached,levels.length-1)
console.log('第二章完成',game.data.total,'次操作，共',frames,'步')
