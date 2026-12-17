// Compare the same two landings using ordinary analogue input, not graph costs.
import {strict as assert} from 'node:assert'
import {install,load,ready,emit,$} from './runtime.mjs'
import {initial,search,options,bridges,path} from '../src/instrument.js'
install(390,844)
const {ui}=await load('interface.js'),{v}=await load('world.js'),{g}=ui
await ready();ui.start(true)
const main='eidolon.infinite.3'
const s=search(initial,'a',s=>s.duet).list.reduce((s,[id,k])=>options(s,id)[k].next,initial)
const shortest=search(initial,'a',s=>s.duet&&s.final).list.length
assert.equal(shortest,40)
const metres=[]
for(const duet of [0,1]){
 g.resetTo({at:'v',s:{...s,duet},count:33})
 g.intro=0;g.manual=true;g.memories=[]
 const stick=$('stick'),route=path(bridges(g.s),'v','l')
 assert.deepEqual(route,duet?['v','l']:['v','arc','hub','l'])
 let frames=0
 for(const next of route.slice(1)){
  const {x,y,z}=g.p[next],end=v(x,y,z)
  while(g.pos.distanceTo(end)>.063){
   const dir=end.clone().sub(g.pos).normalize().applyQuaternion(g.frame().invert())
   stick.onpointerdown({pointerId:2,clientX:54+dir.x*37,clientY:innerHeight-64+dir.z*37})
   g.step(1/60)
   assert(++frames<1200&&g.locate(g.pos.clone())&&!g.route.length)
   if(duet&&frames===270){
    assert.equal(g.at,'l')
    assert(!g.memories.includes('duet'),'halfway is not the far dock')
    ui.openMap();ui.mapCommand('pin:l');ui.closeMap()
    assert(!g.memories.includes('duet'))
   }
  }
  stick.onlostpointercapture()
 }
 assert.equal(g.at,'l')
 assert.deepEqual(g.memories,duet?['duet']:[])
 metres.push(g.odometer)
 console.log(route.join(' → '),g.odometer.toFixed(2),'m', (frames/60).toFixed(2),'s',g.memories)
}
assert(metres[0]-metres[1]>35)
const saved=localStorage.getItem(main)
g.saved=JSON.parse(saved);ui.start();assert.deepEqual(g.memories,['duet'])
ui.menu('transfer')
const items=$('menu').children
items.find(x=>x.tagName==='TEXTAREA').value=saved
items.find(x=>x.textContent==='讀入並取代進度').click()
assert(!ui.paused);assert.deepEqual(g.memories,['duet'])
ui.start(true);assert.deepEqual(g.memories,[])
console.log('Main plus bridge',shortest,'operations. Reward persists in transfers and resets with a fresh journey.')

// On the return journey the station switches halfway. Compass and caption
// must still point to the far landing until the player actually gets there.
const {hints,goal}=await import('../src/navigation.js')
g.resetTo({at:'l',s,count:33})
g.intro=0;g.manual=true;g.memories=[];g.rehearsal=true
const far=v(g.p.v.x,g.p.v.y,g.p.v.z)
for(let i=0;g.pos.distanceTo(far)>.08;i++){
 assert(i<600)
 const dir=far.clone().sub(g.pos).normalize().applyQuaternion(g.frame().invert())
 g.stick=[dir.x,dir.z]
 g.step(1/60)
 if(i===270){
  assert.equal(g.at,'v')
  assert.equal(g.crossing,'l')
  assert.equal(goal(g).id,'v')
  assert.match(hints(g).lines[3],/下弦門/)
  assert.match($('caption').textContent,/走到下弦門/)
  assert.deepEqual(g.memories,[])
 }
}
g.stick=[0,0]
assert.deepEqual(g.memories,['duet'])
console.log('Return crossing compass, midpoint and reward passed')
