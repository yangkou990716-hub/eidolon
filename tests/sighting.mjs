import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {install,load,ready,emit,$,resize,compose} from './runtime.mjs'
import {initial,options,search,area,bridges} from '../src/instrument.js'
import {forecast,has} from '../src/navigation.js'
install()
const {ui}=await load('interface.js'),{ren,cam}=await load('world.js'),{g}=ui
await ready();ui.start(true)
const view=$('view'),out=process.env.SIGHT_GALLERY
if(out)mkdirSync(out,{recursive:true})
function draw(){
 ui.refresh();ui.pins()
 const shot=ui.paint()
 assert(!/undefined|NaN|Infinity/.test(shot.svg))
 return shot.svg
}
async function shot(label){
 const svg=draw()
 if(!out)return
 ren.setPixelRatio(1);ren.setSize(innerWidth,innerHeight,false)
 g.photo(true)
 await (await compose(svg)).jpeg({quality:91}).toFile(out+'/'+label+'.jpg')
}
const step=n=>{for(let j=0;j<n;j++)g.step(1/30)}
const key=k=>{emit('keydown',k);emit('keyup',k)}
const snapshot=()=>JSON.stringify([g.s,g.stack,g.pos,g.visited,g.count,g.saved,localStorage.getItem('eidolon.infinite.3')])
function place(s,at='g'){
 g.resetTo({s,at,count:18})
 g.intro=0;g.visited=['a','o','n','g','m','r'];g.stack=[];g.save()
 step(52);draw()
}
const reduce=(s,[id,i])=>options(s,id)[i].next
const states=search(initial,'a').list
const first=initial
place(first,'o');g.count=0;key('KeyE')
assert.equal(g.anim.duration,6.3)
const south=states.slice(0,18).reduce(reduce,initial)
assert(south.valve&&south.tank&&!south.slide&&area(bridges(south),'g').has('r'))
const north=options(south,'g')[1].next
const drag=(x,kind)=>view['onpointer'+kind]({pointerId:3,clientX:x,clientY:199})
let runs=0
for(const [w,h,control] of [[390,844,'touch'],[844,390,'stick'],[1280,720,'keys']]){
 resize(w,h)
 for(const s of [south,north]){
  const sign=s.slide?-1:1
  place(s)
  const before=snapshot(),expected=forecast(s,'g',1)
  key('KeyF');step(25)
  assert(g.sight&&!g.anim)
  assert.match(draw(),/退出對景/)
  if(!s.slide)await shot('scope-'+w)
  drag(120,'down');drag(120+58*sign,'move');step(25)
  assert(g.sight?.held&&!g.anim)
  drag(120,'cancel');step(2);assert(!g.sight&&!g.anim)
  assert.equal(snapshot(),before)
  draw();$('dock').children[2].click();step(1)
  assert(g.sight)
  drag(120,'down');drag(120-58*sign,'move');drag(120,'up');step(27)
  assert(g.sight&&!g.anim&&g.sight.selected.index===s.slide)
  key('Escape');step(1);assert.equal(snapshot(),before)
  key('KeyF');step(4)
  if(control==='touch'){
   drag(120,'down');drag(120+46*sign,'move');drag(120,'up')
  }else if(control==='stick'){
   $('stick').onpointerdown({pointerId:4,clientX:54+36*sign,clientY:innerHeight-64})
   step(9);$('stick').onlostpointercapture()
  }else{
   let k=sign===1?'KeyD':'KeyA'
   emit('keydown',k);step(11);emit('keyup',k)
  }
  step(9);assert(g.sight?.charge>0&&!g.anim)
  if(!s.slide)await shot('lock-'+w)
  step(7)
  assert(g.anim?.sight)
  assert.equal(g.anim.kind,'slide')
  assert.equal(g.s.slide,s.slide)
  step(26)
  if(!s.slide)await shot('moving-'+w)
  step(40)
  assert(!g.anim&&!g.sight&&!g.route.length)
  assert.deepEqual(g.s,expected.next);assert.deepEqual(g.edges,expected.edges)
  assert.equal(g.count,19)
  if(!s.slide){
   assert(has(g.edges,'f','m')&&!has(g.edges,'g','m'))
   await shot('opened-'+w)
  }
  key('KeyZ');step(1)
  assert.deepEqual(g.s,s);assert.equal(g.count,18)
  assert(!g.sight&&!g.anim&&Number.isFinite(cam.fov));runs++
 }
}
// Wrong water pressure must not initiate a remote command or a save.
place(states.slice(0,17).reduce(reduce,initial))
const old=snapshot()
key('KeyF');drag(120,'down');drag(178,'move');drag(178,'up');step(35)
assert(g.sight.blocked);assert(!g.anim);assert.equal(snapshot(),old)
key('Escape')
place(south)
const timings=[]
for(let i=0;i<3;i++){
 key('KeyE');timings.push(g.anim.duration);step(70)
}
assert(timings[2]<timings[0])
console.log('Sighting both banks, cancellation and undo',runs,'manual inputs. Slide times',timings)
