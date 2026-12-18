import assert from 'node:assert/strict'
import {initial,options,bridges,area,search} from '../src/instrument.js'
import {forecast,goal,hints,observation} from '../src/navigation.js'
import {wheels} from '../src/guide.js'

const boat={...initial,roll:2,claw:1}
const game=(s,at)=>({s,at,edges:bridges(s),visited:['n']})
const west=forecast(boat,'n',2).next
const split=forecast(west,'l',0).next
const joined=forecast(split,'l',0)
assert.deepEqual(joined.next,west)
assert.match(joined.note,/同向/)
assert.match(forecast(boat,'n',1).note,/只換舟面.*水斗停在/)
assert.match(forecast(split,'n',0).note,/水斗停在底部/)
assert.match(observation({...split,water:1}),/滿斗/)
assert.match(forecast({...split,water:1,wheel:1},'u',1).blocked,/過不了/)
const reversed={...split,reverse:1,water:2}
assert.match(wheels(reversed).coupling,/輪軸分離.*逆齒/)
const rejoin=forecast(reversed,'l',0)
assert.match(rejoin.note,/反向/)
assert.equal(forecast(rejoin.next,'n',0).next.wheel,3)
assert.match(forecast(rejoin.next,'n',0).note,/逆齒/)
assert.match(forecast({...split,water:2},'d',0).note,/仍分離/)

// Sample the compass from each reachable action station, including the lower
// gate and final alignment. Only the last tier should prescribe a button.
let s=initial,seen=new Set()
for(const [at,k] of search(initial,'a').list){
 if(s.claw){
  const g=game(s,at),ob=goal(g),h=hints(g)
  seen.add(ob.id)
  assert(area(g.edges,at).has(h.id))
  const action=options(s,h.id)[h.index]
  assert(action.next)
  assert(!/[「」]|選擇|按下/.test(h.lines.slice(0,3).join('')),h.lines)
  assert(h.lines[3].includes('「'+action.label+'」'))
  if(ob.id==='x')assert.match(ob.note,/槽底在/)
  if(ob.id==='a'&&!s.sun&&ob.note)assert.match(ob.note,/6。輪軸/)
 }
 s=options(s,at)[k].next
}
for(const id of ['p','j','x','a'])assert(seen.has(id))
console.log('Wheel feedback and compass tiers through final alignment passed')
